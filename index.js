
require("dotenv").config();

const express = require("express");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;

const REDIRECT_URI =
  "https://drtycompton-ai-clip-commander-production.up.railway.app/auth/callback";

const TWITCH_AUTH_URL = "https://id.twitch.tv/oauth2/authorize";
const TWITCH_TOKEN_URL = "https://id.twitch.tv/oauth2/token";
const TWITCH_VALIDATE_URL = "https://id.twitch.tv/oauth2/validate";

app.use(express.json());

// Temporary authentication storage.
// We will add persistent secure token storage later.
const pendingStates = new Map();
let twitchAccessToken = null;
let twitchUser = null;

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
        a {
          display: inline-block;
          background: #39ff14;
          color: #101810;
          padding: 15px 25px;
          border-radius: 8px;
          text-decoration: none;
          font-weight: bold;
          margin-top: 20px;
        }
      </style>
    </head>
    <body>
      <h1>🐼 DrTyCompton AI Clip Commander</h1>
      <h2>Your AI clipping headquarters</h2>
      <p>Connect your Twitch account to begin.</p>
      <a href="/auth/twitch">CONNECT WITH TWITCH</a>
      <p><a href="/connection-status">Check Connection Status</a></p>
    </body>
    </html>
  `);
});

// Begin Twitch authentication
app.get("/auth/twitch", (req, res) => {
  if (!process.env.TWITCH_CLIENT_ID ||
      !process.env.TWITCH_CLIENT_SECRET) {
    return res.status(500).send("Twitch credentials are missing.");
  }

  const state = crypto.randomBytes(32).toString("hex");

  pendingStates.set(state, Date.now() + 10 * 60 * 1000);

  const params = new URLSearchParams({
    client_id: process.env.TWITCH_CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    response_type: "code",
    scope: "clips:edit",
    state: state
  });

  res.redirect(`${TWITCH_AUTH_URL}?${params.toString()}`);
});

// Twitch sends the user back here
app.get("/auth/callback", async (req, res) => {
  try {
    const { code, state, error } = req.query;

    if (error) {
      return res.status(400).send("Twitch authorization was declined.");
    }

    const expiry = pendingStates.get(state);

    if (!state || !expiry || expiry < Date.now()) {
      return res.status(400).send("Invalid or expired security state.");
    }

    pendingStates.delete(state);

    if (!code) {
      return res.status(400).send("Authorization code is missing.");
    }

    const tokenParams = new URLSearchParams({
      client_id: process.env.TWITCH_CLIENT_ID,
      client_secret: process.env.TWITCH_CLIENT_SECRET,
      code: code,
      grant_type: "authorization_code",
      redirect_uri: REDIRECT_URI
    });

    const tokenResponse = await fetch(TWITCH_TOKEN_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: tokenParams
    });

    const tokenData = await tokenResponse.json();

    if (!tokenResponse.ok || !tokenData.access_token) {
      console.error("Twitch token exchange failed:", tokenData);
      return res.status(500).send("Could not complete Twitch authentication.");
    }

    twitchAccessToken = tokenData.access_token;

    const validateResponse = await fetch(TWITCH_VALIDATE_URL, {
      headers: {
        Authorization: `OAuth ${twitchAccessToken}`
      }
    });

    const userData = await validateResponse.json();

    if (!validateResponse.ok) {
      twitchAccessToken = null;
      console.error("Twitch validation failed:", userData);
      return res.status(500).send("Twitch account validation failed.");
    }

    twitchUser = {
      id: userData.user_id,
      login: userData.login
    };

    res.send(`
      <h1>🐼 Twitch Connected Successfully!</h1>
      <p>Welcome, Commander ${twitchUser.login}!</p>
      <p>Your AI Clip Commander is authorized.</p>
      <a href="/">Return to Headquarters</a>
    `);

  } catch (err) {
    console.error("Authentication error:", err.message);
    res.status(500).send("Something went wrong during Twitch authentication.");
  }
});

// Check whether Twitch is connected
app.get("/connection-status", (req, res) => {
  res.json({
    connected: Boolean(twitchAccessToken),
    username: twitchUser ? twitchUser.login : null,
    application: "DrTyCompton AI Clip Commander"
  });
});

// Health check
app.get("/health", (req, res) => {
  res.json({
    status: "online",
    application: "DrTyCompton AI Clip Commander"
  });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log("🐼 DrTyCompton AI Clip Commander is running!");
  console.log(`Server listening on port ${PORT}`);
});
