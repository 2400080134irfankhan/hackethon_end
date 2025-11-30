const express = require("express");
const cors = require("cors");
const path = require("path");
const twilio = require("twilio");

const app = express();
const PORT = 4000;

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

/* ---------- TWILIO CONFIG ---------- */
/* GET YOUR CREDENTIALS FROM: https://www.twilio.com/console */

// STEP 1: Get your Account SID from https://www.twilio.com/console
// Put your real credentials in a local `.env` file or set environment variables.
const ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID || "REPLACE_WITH_ACCOUNT_SID";

// STEP 2: Get your Auth Token from https://www.twilio.com/console
const AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN || "REPLACE_WITH_AUTH_TOKEN";

// STEP 3: Get your WhatsApp Number from https://www.twilio.com/console/sms/whatsapp/sandbox
const WHATSAPP_FROM = process.env.WHATSAPP_FROM || "whatsapp:+14155238886";

// Check if real credentials are set (only enabled when environment variables are present)
const REAL_MODE = Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN);

console.log(`\n🎯 SafePath Server Starting...`);
console.log(`Mode: ${REAL_MODE ? "✅ REAL TWILIO" : "⚠️ DEMO MODE (Replace credentials above)"}\n`);

// Only create client if we have real credentials
let client = null;
if (REAL_MODE) {
  client = twilio(ACCOUNT_SID, AUTH_TOKEN);
  console.log(`📱 Twilio Client: ✅ Initialized\n`);
}

/* ---------- OTP MEMORY (TEMP) ---------- */
const otpStore = {};
const userStore = {}; // Store user profiles

/* ---------- STREET DATA - AROUND KONERU LAKSHMAIAH UNIVERSITY ---------- */
const streets = [
  {
    id: "st1",
    name: "KLU Main Gate Road",
    city: "Vijayawada",
    lat: 16.5160,
    lng: 80.6100,
    ratings: [5, 4, 5, 4, 5]
  },
  {
    id: "st2",
    name: "Campus Inner Road",
    city: "Vijayawada",
    lat: 16.5145,
    lng: 80.6085,
    ratings: [4, 4, 5, 4]
  },
  {
    id: "st3",
    name: "University Boulevard",
    city: "Vijayawada",
    lat: 16.5170,
    lng: 80.6120,
    ratings: [3, 3, 4, 2, 3]
  },
  {
    id: "st4",
    name: "East Gate Street",
    city: "Vijayawada",
    lat: 16.5140,
    lng: 80.6150,
    ratings: [5, 4, 4, 5, 5]
  },
  {
    id: "st5",
    name: "Parking Area Road",
    city: "Vijayawada",
    lat: 16.5155,
    lng: 80.6070,
    ratings: [2, 3, 3, 2]
  },
  {
    id: "st6",
    name: "Library Street",
    city: "Vijayawada",
    lat: 16.5165,
    lng: 80.6110,
    ratings: [5, 5, 4, 5, 5, 4]
  },
  {
    id: "st7",
    name: "Sports Complex Road",
    city: "Vijayawada",
    lat: 16.5150,
    lng: 80.6130,
    ratings: [4, 4, 4, 3, 4]
  },
  {
    id: "st8",
    name: "Hostel Area Path",
    city: "Vijayawada",
    lat: 16.5135,
    lng: 80.6095,
    ratings: [3, 4, 3, 4, 3]
  },
  {
    id: "st9",
    name: "Cafeteria Lane",
    city: "Vijayawada",
    lat: 16.5155,
    lng: 80.6105,
    ratings: [4, 5, 4, 5]
  },
  {
    id: "st10",
    name: "West Exit Road",
    city: "Vijayawada",
    lat: 16.5160,
    lng: 80.6070,
    ratings: [2, 2, 3, 2, 3]
  },
  {
    id: "st11",
    name: "Lab Building Way",
    city: "Vijayawada",
    lat: 16.5145,
    lng: 80.6115,
    ratings: [5, 4, 5, 5]
  },
  {
    id: "st12",
    name: "Admin Block Avenue",
    city: "Vijayawada",
    lat: 16.5170,
    lng: 80.6100,
    ratings: [4, 4, 4, 4, 4]
  }
];

function avg(arr) {
  return Math.round(arr.reduce((a, b) => a + b, 0) / arr.length);
}

/* ---------- MAP APIs ---------- */
app.get("/api/streets", (req, res) => {
  res.json(
    streets.map(s => ({
      ...s,
      avgRating: avg(s.ratings)
    }))
  );
});

app.post("/api/rate", (req, res) => {
  const { streetId, rating } = req.body;
  const street = streets.find(s => s.id === streetId);

  if (!street) {
    return res.json({ success: false });
  }

  street.ratings.push(Number(rating));
  res.json({
    success: true,
    avgRating: avg(street.ratings)
  });
});

/* ---------- LOGIN OTP APIs ---------- */
app.post("/api/send-otp", async (req, res) => {
  const { phone } = req.body;

  if (!phone || phone.length < 10) {
    return res.json({ success: false, message: "Invalid phone number" });
  }

  const otp = Math.floor(100000 + Math.random() * 900000);
  otpStore[phone] = { otp, timestamp: Date.now() };

  console.log(`\n✅ OTP Generated for +91${phone}: ${otp}`);

  if (!REAL_MODE) {
    // Demo mode: Always succeed without SMS
    console.log(`⚠️ Demo Mode: OTP will auto-accept any 6-digit code`);
    res.json({ success: true, message: `OTP: ${otp} (Demo Mode - Check Console)` });
  } else {
    // Real mode with Twilio
    try {
      await client.messages.create({
        from: WHATSAPP_FROM,
        to: `whatsapp:+91${phone}`,
        body: `Your SafePath OTP is: ${otp}\nValid for 10 minutes. Don't share!`
      });
      console.log(`✅ WhatsApp OTP sent successfully`);
      res.json({ success: true, message: "✅ OTP sent via WhatsApp" });
    } catch (err) {
      console.error("❌ WhatsApp error:", err.message);
      res.json({ success: false, message: `Failed to send: ${err.message}` });
    }
  }
});

app.post("/api/verify-otp", (req, res) => {
  const { phone, otp } = req.body;

  if (!otpStore[phone]) {
    return res.json({ success: false, message: "OTP expired or not found" });
  }

  const { otp: storedOtp, timestamp } = otpStore[phone];
  const isExpired = Date.now() - timestamp > 10 * 60 * 1000; // 10 minutes

  if (isExpired) {
    delete otpStore[phone];
    return res.json({ success: false, message: "OTP expired" });
  }

  // In DEMO MODE, accept ANY 6-digit code
  // In REAL MODE, verify exact match
  const isValidOtp = !REAL_MODE 
    ? (otp.length === 6 && !isNaN(otp)) // Accept any 6-digit code in demo
    : (Number(storedOtp) === Number(otp)); // Exact match in real mode

  if (isValidOtp) {
    delete otpStore[phone];
    userStore[phone] = { phone, loggedInAt: new Date().toISOString() };
    console.log(`✅ User ${phone} logged in successfully\n`);
    res.json({ success: true, message: "Login successful", token: phone });
  } else {
    res.json({ success: false, message: "Invalid OTP" });
  }
});

/* ---------- RAKSHA SOS API ---------- */
app.post("/api/raksha-alert", async (req, res) => {
  const { phone, emergencyContact, message, location } = req.body;

  if (!emergencyContact || !message) {
    return res.json({ success: false, message: "Missing required fields" });
  }

  const fullMessage = `🚨 RAKSHA EMERGENCY ALERT\n\nFrom: ${phone}\n\nMessage: ${message}\n\nLocation: ${location || "Unknown"}`;

  console.log(`\n🚨 EMERGENCY ALERT TRIGGERED\n${fullMessage}\n➡️ Recipient: +91${emergencyContact}\n`);

  if (!REAL_MODE) {
    console.log("✅ Alert saved in DEMO MODE");
    res.json({ success: true, message: "🚨 Alert triggered (DEMO MODE)" });
  } else {
    try {
      await client.messages.create({
        from: WHATSAPP_FROM,
        to: `whatsapp:+91${emergencyContact}`,
        body: fullMessage
      });
      console.log(`✅ Emergency alert sent to +91${emergencyContact}`);
      res.json({ success: true, message: "🚨 Alert sent successfully" });
    } catch (err) {
      console.error("❌ Alert error:", err.message);
      res.json({ success: false, message: `Failed: ${err.message}` });
    }
  }
});

/* ---------- USER PROFILE API ---------- */
app.post("/api/save-profile", (req, res) => {
  const { phone, emergencyContact, name } = req.body;

  if (!userStore[phone]) {
    return res.json({ success: false, message: "User not logged in" });
  }

  userStore[phone] = { ...userStore[phone], emergencyContact, name };
  res.json({ success: true, message: "Profile saved" });
});

app.get("/api/profile/:phone", (req, res) => {
  const { phone } = req.params;
  const profile = userStore[phone];

  if (!profile) {
    return res.json({ success: false, message: "User not found" });
  }

  res.json({ success: true, profile });
});

/* ---------- START SERVER ---------- */
app.listen(PORT, () => {
  console.log(`✅ Server running at http://localhost:${PORT}`);
});
