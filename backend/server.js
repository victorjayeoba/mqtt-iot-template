/**
 * Server Entry Point
 *
 * Boots everything in order:
 *   1. Connect to database
 *   2. Start MQTT broker
 *   3. Start HTTP + Socket.IO server
 */

const express = require("express");
const http = require("http");
const { startMqttBroker, publishCommand } = require("./mqtt-broker");
const { initSocketServer } = require("./socket-server");

const app = express();
const server = http.createServer(app);
const PORT = 5000;

app.use(express.json());

// ── Initialize Socket.IO ──────────────────────────────────────────
const io = initSocketServer(server);

// ── Start MQTT Broker ─────────────────────────────────────────────
const aedes = startMqttBroker();

// ── Example REST Endpoint: Toggle a switch ────────────────────────
app.patch("/api/modules/:id", (req, res) => {
  const moduleId = req.params.id;
  const switches = req.body; // { switch1: true, switch2: false, ... }

  // 1. Update database
  // await Module.findByIdAndUpdate(moduleId, switches);

  // 2. Send command to device via MQTT
  publishCommand(aedes, moduleId, switches);

  res.json({ success: true });
});

// ── Start Server ──────────────────────────────────────────────────
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Socket.IO ready`);
});
