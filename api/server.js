const express = require("express");
const cors = require("cors");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.JK_API_KEY;

app.use(cors());
app.use(express.json({ limit: "100kb" }));

// Temporary storage (will be replaced with a database)
const devices = new Map();

function authenticate(req, res, next) {
  if (!API_KEY) {
    return res.status(503).json({ error: "API key not configured" });
  }

  const supplied = req.headers["x-api-key"] || "";
  const a = Buffer.from(supplied);
  const b = Buffer.from(API_KEY);

  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  next();
}

app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "J.K VPN API" });
});

app.use("/api", authenticate);

app.get("/api/devices", (req, res) => {
  res.json([...devices.values()]);
});

app.get("/api/stats", (req, res) => {
  const list = [...devices.values()];

  res.json({
    totalDevices: list.length,
    activeDevices: list.filter(d => d.enabled).length,
    onlineDevices: 0,
    upload: 0,
    download: 0,
    note: "Live Xray statistics are not connected yet"
  });
});

app.get("/api/servers", (req, res) => {
  res.json([
    { id: "fra", country: "Germany", status: "not_connected" },
    { id: "sin", country: "Singapore", status: "not_connected" },
    { id: "dal", country: "USA", status: "not_connected" }
  ]);
});

app.post("/api/devices", (req, res) => {
  const { name, country } = req.body || {};

  if (!name || !["fra", "sin", "dal"].includes(country)) {
    return res.status(400).json({ error: "Invalid device name or country" });
  }

  const device = {
    id: crypto.randomUUID(),
    name,
    country,
    uuid: crypto.randomUUID(),
    enabled: true,
    createdAt: new Date().toISOString()
  };

  devices.set(device.id, device);
  res.status(201).json(device);
});

app.post("/api/devices/:id/disable", (req, res) => {
  const device = devices.get(req.params.id);
  if (!device) return res.status(404).json({ error: "Device not found" });

  device.enabled = false;
  res.json({ success: true, device });
});

app.post("/api/devices/:id/enable", (req, res) => {
  const device = devices.get(req.params.id);
  if (!device) return res.status(404).json({ error: "Device not found" });

  device.enabled = true;
  res.json({ success: true, device });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`J.K VPN API listening on port ${PORT}`);
});

