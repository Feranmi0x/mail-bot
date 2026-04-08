require('dotenv').config();
const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');
const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static(__dirname));

// Setup the Email Transporter
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  secure: true,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// Serve the HTML UI
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// API endpoint to send emails
app.post('/send-emails', async (req, res) => {
  try {
    const emails = req.body;

    if (!Array.isArray(emails) || emails.length === 0) {
      return res.status(400).json({ message: 'No emails provided' });
    }

    let sentCount = 0;
    const errors = [];

    for (const item of emails) {
      try {
        console.log(`Preparing mail from: ${item.displayName}`);

        const mailOptions = {
          from: `"${item.displayName}" <${process.env.VERIFIED_EMAIL}>`,
          to: item.receiver,
          subject: item.subject,
        };

        if (item.content) {
          mailOptions.text = item.content;
        }
        if (item.html) {
          mailOptions.html = item.html;
        }

        await transporter.sendMail(mailOptions);
        console.log(`Successfully sent to ${item.receiver}`);
        sentCount++;
      } catch (error) {
        console.error(`Failed to send to ${item.receiver}:`, error.message);
        errors.push(`Failed to send to ${item.receiver}: ${error.message}`);
      }
    }

    if (sentCount > 0) {
      res.json({
        success: true,
        sent: sentCount,
        total: emails.length,
        errors: errors.length > 0 ? errors : null,
      });
    } else {
      res.status(500).json({
        success: false,
        message: `Failed to send emails: ${errors.join('; ')}`,
      });
    }
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ message: 'Server error: ' + error.message });
  }
});

// Optional: Keep the original file-based automation function
async function startAutomationFromFile() {
  try {
    const rawData = fs.readFileSync('data.json');
    const recipients = JSON.parse(rawData);

    for (const item of recipients) {
      console.log(`Preparing mail from: ${item.displayName}`);

      const mailOptions = {
        from: `"${item.displayName}" <${process.env.VERIFIED_EMAIL}>`,
        to: item.receiver,
        subject: item.subject,
      };

      if (item.content) {
        mailOptions.text = item.content;
      }
      if (item.html) {
        mailOptions.html = item.html;
      }

      await transporter.sendMail(mailOptions);
      console.log(`Successfully sent to ${item.receiver}`);
    }

    console.log("All tasks finished!");
  } catch (error) {
    console.error("Something went wrong:", error);
  }
}

// Start the server
app.listen(PORT, () => {
  console.log(`Mail Bot server running on http://localhost:${PORT}`);
  console.log('Open your browser and navigate to http://localhost:3000');
});