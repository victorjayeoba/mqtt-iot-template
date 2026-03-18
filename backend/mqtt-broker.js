/**
 * Embedded MQTT Broker using Aedes
 *
 * Runs inside your Node.js backend — no separate broker service needed.
 * Handles device connections, authentication, and message routing.
 */

const Aedes = require("aedes");
const { createServer } = require("net");
const { authenticateDevice } = require("./mqtt-auth");
const { handleTelemetry, handleDisconnect } = require("./mqtt-handlers");

const MQTT_PORT = 1883;

// Track connected devices
const clientDeviceMap = new Map();

function startMqttBroker() {
  const aedes = new Aedes();
  const server = createServer(aedes.handle);

  // ── Authentication ──────────────────────────────────────────────
  // Device connects with: clientId = moduleId, password = apiKey
  aedes.authenticate = (client, username, password, callback) => {
    const apiKey = password?.toString();
    if (!apiKey) return callback(null, false);

    authenticateDevice(apiKey)
      .then((device) => {
        if (!device) return callback(null, false);

        // Store device info for later use
        clientDeviceMap.set(client.id, {
          _id: device._id,
          userId: device.userId,
        });

        callback(null, true);
      })
      .catch(() => callback(null, false));
  };

  // ── Authorization (Publish) ─────────────────────────────────────
  // Devices can only publish to their own telemetry topic
  aedes.authorizePublish = (client, packet, callback) => {
    if (!client) return callback(null);

    const meta = clientDeviceMap.get(client.id);
    if (!meta) return callback(new Error("Unknown device"));

    const allowed = packet.topic === `modules/${meta._id}/telemetry`;
    callback(allowed ? null : new Error("Unauthorized topic"));
  };

  // ── Authorization (Subscribe) ───────────────────────────────────
  // Devices can only subscribe to their own command topic
  aedes.authorizeSubscribe = (client, sub, callback) => {
    const meta = clientDeviceMap.get(client.id);
    if (!meta) return callback(new Error("Unknown device"));

    const allowed = sub.topic === `modules/${meta._id}/command`;
    callback(allowed ? null : new Error("Unauthorized topic"), allowed ? sub : null);
  };

  // ── Telemetry Handler ───────────────────────────────────────────
  aedes.on("publish", (packet, client) => {
    if (!client) return;

    const match = packet.topic.match(/^modules\/(.+)\/telemetry$/);
    if (!match) return;

    const meta = clientDeviceMap.get(client.id);
    if (!meta || meta._id !== match[1]) return;

    handleTelemetry(meta, packet.payload);
  });

  // ── Disconnect Handler ──────────────────────────────────────────
  aedes.on("clientDisconnect", (client) => {
    const meta = clientDeviceMap.get(client.id);
    if (!meta) return;

    clientDeviceMap.delete(client.id);
    handleDisconnect(meta);
  });

  // ── Start Listening ─────────────────────────────────────────────
  server.listen(MQTT_PORT, () => {
    console.log(`MQTT broker running on port ${MQTT_PORT}`);
  });

  return aedes;
}

/**
 * Publish switch states to a module's command topic
 * Called when a user toggles a switch from the dashboard
 */
function publishCommand(aedes, moduleId, switches) {
  const topic = `modules/${moduleId}/command`;
  const payload = JSON.stringify(switches);

  aedes.publish({
    topic,
    payload: Buffer.from(payload),
    qos: 1,
    retain: true, // Device gets latest state on reconnect
    cmd: "publish",
    dup: false,
  });
}

module.exports = { startMqttBroker, publishCommand };
