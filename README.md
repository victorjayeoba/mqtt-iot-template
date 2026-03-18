# Real-Time IoT Architecture Template

**ESP8266 + MQTT + Node.js + WebSockets + React**

A starter template for building real-time IoT systems where hardware devices communicate with a web dashboard — instantly.
![Architecture](./images/architecture.png)

---

## Architecture

```
Sensor → ESP8266 → MQTT Broker → Backend → Socket.IO → Dashboard
```

```
Dashboard → REST API → Backend → MQTT Broker → ESP8266 → Relay
```

Three protocols, each doing what it does best:

- **MQTT** — Device ↔ Backend (lightweight, persistent, built for IoT)
- **WebSocket** — Backend ↔ Frontend (real-time push)
- **REST** — Frontend → Backend (structured user actions)

---

## Project Structure

```
mqtt-iot-template/
├── hardware/
│   └── module_firmware.ino      # ESP8266 Arduino sketch
├── backend/
│   ├── mqtt-broker.js           # Embedded Aedes MQTT broker
│   ├── mqtt-auth.js             # Device authentication
│   ├── mqtt-handlers.js         # Telemetry & command handlers
│   ├── socket-server.js         # Socket.IO setup
│   └── server.js                # Express server entry point
├── frontend/
│   └── socket-client.js         # Socket.IO client example
└── README.md
```

---

## How It Works

### 1. Hardware (ESP8266)
- Connects to MQTT broker with module ID + API key
- Publishes sensor readings to `modules/{moduleId}/telemetry`
- Subscribes to `modules/{moduleId}/command` for switch controls

### 2. MQTT Broker (Aedes)
- Embedded in the Node.js backend — no separate service needed
- Authenticates devices via API key lookup
- Authorizes topic access per device
- Routes telemetry and commands

### 3. Backend (Node.js + Express)
- Receives telemetry → saves to DB → emits via Socket.IO
- Receives REST commands → updates DB → publishes via MQTT
- Bridges MQTT to WebSocket (frontend never touches the broker)

### 4. Frontend (React)
- Connects to Socket.IO for live updates
- Sends HTTP PATCH for control actions (switch toggles)
- Receives `energy-data` and `device-status-changed` events

---

## Quick Start

### Hardware
1. Install Arduino IDE + ESP8266 board package
2. Install libraries: `PubSubClient`, `ArduinoJson`
3. Update WiFi credentials and MQTT host in `module_firmware.ino`
4. Flash to ESP8266

### Backend
```bash
cd backend
npm install aedes express socket.io mongoose
node server.js
```

### Frontend
```bash
# Use the socket-client.js as a reference for your React app
# Connect to your backend's Socket.IO server
```

---

## Key Concepts

### Retained Messages
Commands are published with `retain: true`. When a device reconnects, it instantly gets the last known switch states.

### QoS 1
Commands use QoS 1 (at least once delivery). The broker retries until the device acknowledges.

### Disconnect Detection
When a device disconnects, the broker fires an event. Backend marks the device OFF and notifies the dashboard via Socket.IO.

### Status From Data
Device status is derived from actual sensor readings — not a manually set flag. If power > 0, it's ON. Otherwise, OFF.

---

## Adapt This Template

This is a starting point. You'll want to:

- [ ] Add your own sensor and reading fields
- [ ] Define your MQTT topic structure
- [ ] Set up MongoDB models for your use case
- [ ] Build your React dashboard components
- [ ] Add JWT authentication for the frontend

---

## Let's Connect

Built by **Victor Jayeoba**

I'm always learning and would love to hear how you approach real-time IoT systems. If you've built something similar or have ideas to improve this — let's talk.

- LinkedIn: [Victor Jayeoba](https://www.linkedin.com/in/victor-jayeoba-400b96253/)
- Twitter/X: [@VickyJay_media](https://x.com/VickyJay_media)

Drop a comment, open an issue, or DM me. Let's learn from each other.
