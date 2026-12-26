
/**
 * J.K VPN API
 * Initial management API structure
 *
 * IMPORTANT:
 * This service must run on a trusted server.
 * Do not expose Xray's management API directly to the public internet.
 */

const express = require("express");
const crypto = require("crypto");

const app = express();
app.use(express.json({ limit: "32kb" }));

const PORT = process.env.PORT || 3000;
const API_KEY = process.env.JK_API_KEY;

const devices = new Map();

function authenticate(req, res, next) {
  const supplied = req.headers.authorization || "";
  const expected = `Bearer ${API_KEY || ""}`;

  if (!API_KEY || !crypto.timingSafeEqual(
    Buffer.from(supplied),
    Buffer.from(expected)
  )) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  next();
}

function safeDevice(device) {
  return {
    id: device.id,
    name: device.name,
    model: device.model || null,
    os: device.os || null,
    client: device.client || null,
    ip: device.ip || null,
    country: device.country,
    download: device.download || 0,
    upload: device.upload || 0,
    online: Boolean(device.online),
    enabled: device.enabled !== false,
    lastSeen: device.lastSeen || null
  };
}

app.get("/health", (req, res) => {
  res.json({
    service: "J.K VPN API",
    status: "running"
  });
});

app.get("/api/devices", authenticate, (req, res) => {
  res.json(Array.from(devices.values()).map(safeDevice));
});

app.get("/api/stats", authenticate, (req, res) => {
  const all = Array.from(devices.values());

  res.json({
    totalDevices: all.length,
    onlineDevices: all.filter(d => d.online && d.enabled).length,
    download: all.reduce((sum, d) => sum + (d.download || 0), 0),
    upload: all.reduce((sum, d) => sum + (d.upload || 0), 0)
  });
});

app.get("/api/servers", authenticate, (req, res) => {
  res.json({
    fra: { online: null, traffic: null },
    sin: { online: null, traffic: null },
    dal: { online: null, traffic: null }
  });
});

app.post("/api/devices", authenticate, (req, res) => {
  const { id, name, country, uuid } = req.body || {};

  if (!id || !name || !uuid ||
      !["fra", "sin", "dal"].includes(country)) {
    return res.status(400).json({
      error: "id, name, uuid and valid country are required"
    });
  }

  if (devices.has(id)) {
    return res.status(409).json({ error: "Device already exists" });
  }

  const device = {
    id: String(id),
    name: String(name),
    uuid: String(uuid),
    country,
    model: null,
    os: null,
    client: null,
    ip: null,
    download: 0,
    upload: 0,
    online: false,
    enabled: true,
    lastSeen: null
  };

  devices.set(device.id, device);

  res.status(201).json(safeDevice(device));
});

app.post("/api/devices/:id/disable", authenticate, async (req, res) => {
  const device = devices.get(req.params.id);

  if (!device) {
    return res.status(404).json({ error: "Device not found" });
  }

  /*
   * TODO:
   * Revoke this device's UUID on its actual Xray node.
   * Until the Xray management adapter is connected,
   * this endpoint must not claim that the connection was cut.
   */
  return res.status(501).json({
    error: "Xray node integration is not configured yet"
  });
});

app.post("/api/devices/:id/enable", authenticate, async (req, res) => {
  const device = devices.get(req.params.id);

  if (!device) {
    return res.status(404).json({ error: "Device not found" });
  }

  /*
   * TODO:
   * Restore this UUID on the actual Xray node.
   */
  return res.status(501).json({
    error: "Xray node integration is not configured yet"
  });
});

app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

app.listen(PORT, "127.0.0.1", () => {
  console.log(`J.K VPN API listening on ${PORT}`);
});
