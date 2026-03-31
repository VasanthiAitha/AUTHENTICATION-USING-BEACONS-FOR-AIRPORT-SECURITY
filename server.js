const express = require('express');
const bodyParser = require('body-parser');
const mysql = require('mysql2');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(bodyParser.json());

// ✅ Connect to MySQL
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '',  // update if needed
  database: 'airportsecurity'
});

db.connect((err) => {
  if (err) {
    console.error('❌ MySQL connection failed:', err);
    return;
  }
  console.log('✅ Connected to MySQL');
});

// ✅ Send OTP route
app.post('/send-otp', (req, res) => {
  const aadhaar = req.body.aadhaar;
  const otp = Math.floor(100000 + Math.random() * 900000).toString();

  db.query(
    'INSERT INTO users (aadhaar, otp, verified) VALUES (?, ?, FALSE) ON DUPLICATE KEY UPDATE otp = ?, verified = FALSE',
    [aadhaar, otp, otp],
    (err) => {
      if (err) {
        console.error('❌ OTP insert error:', err);
        return res.status(500).send({ message: 'Database error during OTP insert.' });
      }
      res.json({ message: 'OTP sent to device. Please enter it below.' });
    }
  );
});

// ✅ Verify OTP route
app.post('/verify-otp', (req, res) => {
  const otp = req.body.otp;

  db.query('SELECT * FROM users WHERE otp = ?', [otp], (err, results) => {
    if (err) {
      console.error('❌ OTP lookup error:', err);
      return res.status(500).send({ message: 'Database error during OTP check.' });
    }

    if (results.length === 0) {
      return res.status(400).json({ message: 'Invalid OTP ❌' });
    }

    const aadhaar = results[0].aadhaar;

    db.query('UPDATE users SET verified = TRUE WHERE aadhaar = ?', [aadhaar], (err2) => {
      if (err2) {
        console.error('❌ Failed to update verified status:', err2);
        return res.status(500).send({ message: 'Verification update error.' });
      }

      res.json({ message: 'OTP verified ✅. Proceed to biometric scan.' });
    });
  });
});

// ✅ Biometric verification route
app.post('/verify-biometric', (req, res) => {
  const aadhaar = req.body.aadhaar;

  db.query('UPDATE users SET biometric_verified = TRUE WHERE aadhaar = ?', [aadhaar], (err, result) => {
    if (err) {
      console.error('❌ Biometric update error:', err);
      return res.status(500).send({ message: 'Biometric verification failed due to server error.' });
    }

    if (result.affectedRows === 0) {
      return res.status(404).send({ message: 'No user found with that Aadhaar.' });
    }

    res.json({ message: 'Biometric verified ✅. Passenger authenticated!' });
  });
});

// ✅ Start server
app.listen(3000, () => {
  console.log('🚀 Server running on http://localhost:3000');
});
