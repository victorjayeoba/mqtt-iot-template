/**
 * Socket.IO Server
 *
 * Bridges MQTT data to the frontend via WebSocket.
 * The dashboard connects here — not to the MQTT broker directly.
 */

const { Server } = require("socket.io");

let io;

/**
 * Initialize Socket.IO on your HTTP server
 */
function initSocketServer(httpServer) {
  io = new Server(httpServer, {
    cors: { origin: "*" },
  });

  io.on("connection", (socket) => {
    // Authenticate the user (e.g., verify JWT token)
    // const token = socket.handshake.auth.token;
    // const user = verifyToken(token);

    // Join a room scoped to the user
    // socket.join(`user:${user._id}`);

    console.log(`Dashboard connected: ${socket.id}`);

    socket.on("disconnect", () => {
      console.log(`Dashboard disconnected: ${socket.id}`);
    });
  });

  return io;
}

/**
 * Emit an event to a specific user's dashboard
 * Only the device owner sees their data
 */
function emitToUser(userId, event, data) {
  if (!io) return;
  io.to(`user:${userId}`).emit(event, data);
}

module.exports = { initSocketServer, emitToUser };
