
require("dotenv").config();

const express = require("express");

const app = express();
const PORT = process.env.PORT || 3000;

// Allow the app to receive JSON data
app.use(express.json());

// Main homepage
app.get("/", (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>DrTyCompton AI Clip Commander</title>
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <style>
          body {
            background: #101810;
            color: #eaffea;
            font-family: Arial, sans-serif;
            text-align: center;
            padding: 50px 20px;
          }
          h1 { color: #39ff14; }
          .status {
            display: inline-block;
            padding: 12px 20px;
            border: 1px solid #39ff14;
            border-radius: 8px;
            margin-top: 20px;
          }
        </style>
      </head>
      <body>
        <h1>🐼 DrTyCompton AI Clip Commander</h1>
        <h2>Your AI clipping headquarters</h2>
        <div class="status">System online and ready for development!</div>
        <p>Commander, your highlight mission starts here.</p>
      </body>
    </html>
  `);
});

// Health check for Railway
app.get("/health", (req, res) => {
  res.json({
    status: "online",
    application: "DrTyCompton AI Clip Commander"
  });
});

// Start server
app.listen(PORT, "0.0.0.0", () => {
  console.log("🐼 DrTyCompton AI Clip Commander is running!");
  console.log(`Server listening on port ${PORT}`);
});
