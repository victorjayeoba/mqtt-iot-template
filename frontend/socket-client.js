/**
 * Socket.IO Client — Frontend
 *
 * Connect to the backend's Socket.IO server to receive live data.
 * Use this as a reference for your React/Next.js app.
 */

import { io } from "socket.io-client";

const SOCKET_URL = "http://localhost:5000";

// Connect with authentication
const socket = io(SOCKET_URL, {
  auth: {
    token: "YOUR_JWT_TOKEN",
  },
  reconnectionAttempts: 5,
  reconnectionDelay: 3000,
});

// ── Connection Events ─────────────────────────────────────────────

socket.on("connect", () => {
  console.log("Connected to server");
});

socket.on("disconnect", () => {
  console.log("Disconnected from server");
});

// ── Live Data Events ──────────────────────────────────────────────

// Receive real-time sensor readings
socket.on("telemetry-data", (data) => {
  console.log("Live reading:", data);
  // data = {
  //   moduleId: "abc123",
  //   reading1: 123,
  //   reading2: 456,
  //   timestamp: "2026-03-18T..."
  // }

  // Update your UI here
});

// Receive module status changes (ON/OFF)
socket.on("module-status-changed", (data) => {
  console.log("Status changed:", data);
  // data = {
  //   moduleId: "abc123",
  //   status: "OFF",
  //   timestamp: "2026-03-18T..."
  // }

  // Update your UI here
});

// ── Send Commands (use REST, not WebSocket) ───────────────────────

// Toggle a switch — send via HTTP, not Socket.IO
async function toggleSwitch(moduleId, switchStates) {
  const response = await fetch(`http://localhost:5000/api/modules/${moduleId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer YOUR_JWT_TOKEN",
    },
    body: JSON.stringify(switchStates),
    // e.g. { switch1: true, switch2: false, switch3: false, switch4: false }
  });

  return response.json();
}

export { socket, toggleSwitch };
