/*
 * IoT Module Firmware — ESP8266
 *
 * Template for connecting an ESP8266 to an MQTT broker,
 * publishing sensor readings, and receiving switch commands.
 *
 * Adapt this to your own sensor and relay setup.
 */

#include <ESP8266WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>

// ─── WiFi ────────────────────────────────────────────────────────────
const char* WIFI_SSID     = "YOUR_WIFI_SSID";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";

// ─── MQTT Broker ─────────────────────────────────────────────────────
const char* MQTT_HOST = "YOUR_SERVER_IP";
const int   MQTT_PORT = 1883;

// ─── Module Credentials ──────────────────────────────────────────────
const char* MODULE_ID  = "YOUR_MODULE_ID";
const char* API_KEY    = "YOUR_API_KEY";

// ─── Relay Pins (adapt to your wiring) ──────────────────────────────
const int RELAY_PINS[4] = { D1, D2, D5, D0 };
bool switchStates[4]    = { false, false, false, false };

// ─── MQTT Topics ─────────────────────────────────────────────────────
char topicTelemetry[64];
char topicCommand[64];

// ─── Clients ─────────────────────────────────────────────────────────
WiFiClient wifiClient;
PubSubClient mqtt(wifiClient);

// ─── Timing ──────────────────────────────────────────────────────────
unsigned long lastPublish = 0;
const unsigned long PUBLISH_INTERVAL = 10000; // 10 seconds

// =====================================================================
//  WiFi connection
// =====================================================================
void connectWiFi() {
  if (WiFi.status() == WL_CONNECTED) return;

  Serial.printf("Connecting to WiFi: %s", WIFI_SSID);
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 40) {
    delay(500);
    Serial.print(".");
    attempts++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.printf("\nWiFi connected — IP: %s\n", WiFi.localIP().toString().c_str());
  } else {
    Serial.println("\nWiFi failed, will retry...");
  }
}

// =====================================================================
//  MQTT command callback — receives switch states
// =====================================================================
void mqttCallback(char* topic, byte* payload, unsigned int length) {
  StaticJsonDocument<128> doc;
  DeserializationError err = deserializeJson(doc, payload, length);
  if (err) return;

  for (int i = 0; i < 4; i++) {
    char key[9];
    snprintf(key, sizeof(key), "switch%d", i + 1);

    if (doc.containsKey(key)) {
      bool state = doc[key].as<bool>();
      switchStates[i] = state;
      // Active LOW: LOW = ON, HIGH = OFF
      digitalWrite(RELAY_PINS[i], state ? LOW : HIGH);
      Serial.printf("%s = %s\n", key, state ? "ON" : "OFF");
    }
  }
}

// =====================================================================
//  MQTT connection
// =====================================================================
void connectMQTT() {
  if (mqtt.connected()) return;

  Serial.println("Connecting to MQTT...");

  // clientId = moduleId, username = moduleId, password = apiKey
  if (mqtt.connect(MODULE_ID, MODULE_ID, API_KEY)) {
    Serial.println("MQTT connected");
    mqtt.subscribe(topicCommand, 1);
    Serial.printf("Subscribed to: %s\n", topicCommand);
  } else {
    Serial.printf("MQTT failed, rc=%d\n", mqtt.state());
  }
}

// =====================================================================
//  Publish telemetry — adapt readings to your sensor
// =====================================================================
void publishTelemetry() {
  // Replace these with your actual sensor readings
  float reading1 = 0.0;  // e.g. voltage, temperature, humidity
  float reading2 = 0.0;  // e.g. current, pressure, light level

  StaticJsonDocument<200> doc;
  doc["reading1"]  = reading1;
  doc["reading2"]  = reading2;
  doc["switch1"]   = switchStates[0];
  doc["switch2"]   = switchStates[1];
  doc["switch3"]   = switchStates[2];
  doc["switch4"]   = switchStates[3];

  char buffer[256];
  serializeJson(doc, buffer);

  if (mqtt.publish(topicTelemetry, buffer)) {
    Serial.printf("Telemetry: %s\n", buffer);
  } else {
    Serial.println("Publish failed");
  }
}

// =====================================================================
//  Setup
// =====================================================================
void setup() {
  Serial.begin(115200);
  Serial.println("\n--- IoT Module Starting ---");

  // Build MQTT topics
  snprintf(topicTelemetry, sizeof(topicTelemetry), "modules/%s/telemetry", MODULE_ID);
  snprintf(topicCommand, sizeof(topicCommand), "modules/%s/command", MODULE_ID);

  // Init relay pins — all OFF
  for (int i = 0; i < 4; i++) {
    pinMode(RELAY_PINS[i], OUTPUT);
    digitalWrite(RELAY_PINS[i], HIGH); // HIGH = OFF for active-low relays
  }

  connectWiFi();

  mqtt.setServer(MQTT_HOST, MQTT_PORT);
  mqtt.setCallback(mqttCallback);
  mqtt.setBufferSize(512);

  connectMQTT();
}

// =====================================================================
//  Loop
// =====================================================================
void loop() {
  connectWiFi();

  if (!mqtt.connected()) {
    connectMQTT();
    delay(5000);
    return;
  }

  mqtt.loop();

  unsigned long now = millis();
  if (now - lastPublish >= PUBLISH_INTERVAL) {
    lastPublish = now;
    publishTelemetry();
  }
}
