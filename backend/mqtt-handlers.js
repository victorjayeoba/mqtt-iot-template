/**
 * MQTT Event Handlers
 *
 * Processes telemetry from devices and handles disconnections.
 * Replace database and Socket.IO calls with your own implementation.
 */

const { emitToUser } = require("./socket-server");

/**
 * Handle incoming telemetry from a device
 * Called every time a device publishes to modules/{moduleId}/telemetry
 */
async function handleTelemetry(meta, rawPayload) {
  let data;
  try {
    data = JSON.parse(rawPayload.toString());
  } catch {
    return;
  }

  // 1. Save reading to database
  // await Reading.create({
  //   moduleId: meta._id,
  //   userId: meta.userId,
  //   reading1: data.reading1,
  //   reading2: data.reading2,
  // });

  // 2. Update module status
  // await Module.findByIdAndUpdate(meta._id, {
  //   status: data.reading1 > 0 ? "ON" : "OFF",
  //   lastUpdated: new Date(),
  // });

  // 3. Push live data to dashboard via Socket.IO
  emitToUser(meta.userId, "telemetry-data", {
    moduleId: meta._id,
    reading1: data.reading1,
    reading2: data.reading2,
    timestamp: new Date().toISOString(),
  });

  // 4. (Optional) Send current switch states back to device
  // This keeps hardware and DB in sync
  // publishCommand(aedes, meta._id, { switch1, switch2, switch3, switch4 });

  console.log(`Telemetry from ${meta._id}:`, data);
}

/**
 * Handle device disconnection
 * Called when the broker detects a device has disconnected
 */
async function handleDisconnect(meta) {
  // Mark module as OFF in database
  // await Module.findByIdAndUpdate(meta._id, {
  //   status: "OFF",
  //   lastUpdated: new Date(),
  // });

  // Notify dashboard
  emitToUser(meta.userId, "module-status-changed", {
    moduleId: meta._id,
    status: "OFF",
    timestamp: new Date().toISOString(),
  });

  console.log(`Module disconnected: ${meta._id}`);
}

module.exports = { handleTelemetry, handleDisconnect };
