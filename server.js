const express = require('express');
const path = require('path');
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const nodemailer = require('nodemailer');

const app = express();
const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, 'database.sqlite');

// SMTP configuration for email forwarding
const smtpUser = process.env.SMTP_USER || '';
const smtpPass = process.env.SMTP_PASS || '';
const smtpHost = process.env.SMTP_HOST || 'smtp.gmail.com';
const smtpPort = parseInt(process.env.SMTP_PORT || '587');
const smtpSecure = process.env.SMTP_SECURE === 'true'; // Set to true for port 465

const transporter = nodemailer.createTransport({
  host: smtpHost,
  port: smtpPort,
  secure: smtpSecure,
  auth: {
    user: smtpUser,
    pass: smtpPass
  }
});

// Middleware
app.use(express.json());
app.use(express.static(__dirname));

let db;

// Initialize Database & Start Server
async function startServer() {
  try {
    // Open SQLite database
    db = await open({
      filename: DB_FILE,
      driver: sqlite3.Database
    });

    console.log('Connected to SQLite database at:', DB_FILE);

    // Create table if it doesn't exist
    await db.exec(`
      CREATE TABLE IF NOT EXISTS contacts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        subject TEXT NOT NULL,
        message TEXT NOT NULL,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('Contacts database table ready.');

    // Start Express Web Server
    app.listen(PORT, () => {
      console.log(`Server is running at http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

// POST API Endpoint: Contact Submissions
app.post('/api/contact', async (req, res) => {
  const { name, email, subject, message } = req.body;

  // Simple server-side validation
  if (!name || !email || !subject || !message) {
    return res.status(400).json({ 
      success: false, 
      error: 'All fields are required.' 
    });
  }

  // Basic email pattern check
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ 
      success: false, 
      error: 'Invalid email address format.' 
    });
  }

  try {
    // Insert contact form details into database
    await db.run(
      `INSERT INTO contacts (name, email, subject, message) VALUES (?, ?, ?, ?)`,
      [name, email, subject, message]
    );

    // Send email notification to Shubham's personal email if SMTP is configured
    if (smtpUser && smtpPass) {
      const mailOptions = {
        from: `"${name}" <${smtpUser}>`, // Send via configured SMTP user address
        to: 'chhabrashubham1508@gmail.com', // Forward destination
        replyTo: email, // Set sender email as replyTo for easy inline replies
        subject: `Portfolio Contact: ${subject}`,
        text: `You have received a new contact submission from your portfolio website.\n\n` +
              `--- SENDER INFORMATION ---\n` +
              `Name: ${name}\n` +
              `Email: ${email}\n` +
              `Subject: ${subject}\n\n` +
              `--- MESSAGE ---\n` +
              `${message}\n\n` +
              `---------------------------\n` +
              `Sent on: ${new Date().toLocaleString()}\n`
      };

      transporter.sendMail(mailOptions, (mailErr, info) => {
        if (mailErr) {
          console.error('Nodemailer forwarding error:', mailErr);
        } else {
          console.log('Submission email notification forwarded successfully:', info.response);
        }
      });
    } else {
      console.warn('SMTP credentials (SMTP_USER/SMTP_PASS) not configured. Skipping email forwarding.');
    }

    res.status(201).json({ 
      success: true, 
      message: 'Message saved successfully!' 
    });
  } catch (error) {
    console.error('Database insertion error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to save submission. Internal server error.' 
    });
  }
});

// Serve frontend home route
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Run start initialization
startServer();
