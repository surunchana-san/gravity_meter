#include <WiFi.h>
#include <PubSubClient.h>

// Update these with your network credentials
const char* ssid = "YOUR_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";

// HiveMQ Cloud details (or your own broker)
const char* mqtt_server = "YOUR_HIVEMQ_HOST"; 
const int mqtt_port = 8883; // Secure MQTT port
const char* mqtt_user = "YOUR_MQTT_USERNAME";
const char* mqtt_password = "YOUR_MQTT_PASSWORD";

// Topics
const char* topic_moisture = "gravity/moisture";
const char* topic_pump = "gravity/pump";

WiFiClientSecure espClient;
PubSubClient client(espClient);

// Pin Definitions
const int LED_PIN = 2; // Built-in LED usually

// Variables
float moistureLevel = 100.0;
unsigned long lastMsg = 0;

void setup_wifi() {
  delay(10);
  Serial.println();
  Serial.print("Connecting to ");
  Serial.println(ssid);

  WiFi.begin(ssid, password);

  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  Serial.println("");
  Serial.println("WiFi connected");
  Serial.println("IP address: ");
  Serial.println(WiFi.localIP());
}

void callback(char* topic, byte* payload, unsigned int length) {
  Serial.print("Message arrived [");
  Serial.print(topic);
  Serial.print("] ");
  
  String message;
  for (int i = 0; i < length; i++) {
    message += (char)payload[i];
  }
  Serial.println(message);

  if (String(topic) == topic_pump) {
    if (message == "ON") {
      restoreGravity();
    }
  }
}

void restoreGravity() {
  Serial.println("RESTORING GRAVITY/MOISTURE...");
  digitalWrite(LED_PIN, HIGH); // Pump ON
  
  // Simulate pumping time
  delay(2000); 
  
  digitalWrite(LED_PIN, LOW); // Pump OFF
  moistureLevel = 100.0; // Reset moisture
  
  // Immediately publish new level
  char msg[10];
  dtostrf(moistureLevel, 1, 2, msg);
  client.publish(topic_moisture, msg);
}

void reconnect() {
  while (!client.connected()) {
    Serial.print("Attempting MQTT connection...");
    String clientId = "ESP32Client-";
    clientId += String(random(0xffff), HEX);
    
    if (client.connect(clientId.c_str(), mqtt_user, mqtt_password)) {
      Serial.println("connected");
      client.subscribe(topic_pump);
    } else {
      Serial.print("failed, rc=");
      Serial.print(client.state());
      Serial.println(" try again in 5 seconds");
      delay(5000);
    }
  }
}

void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(115200);
  
  setup_wifi();
  
  espClient.setInsecure(); // For HiveMQ/Self-signed certs (easiest for testing)
  client.setServer(mqtt_server, mqtt_port);
  client.setCallback(callback);
}

void loop() {
  if (!client.connected()) {
    reconnect();
  }
  client.loop();

  // Simulate drying out (Gravity pulling down)
  unsigned long now = millis();
  if (now - lastMsg > 2000) { // Every 2 seconds
    lastMsg = now;
    
    // Decrease moisture
    if (moistureLevel > 0) {
      moistureLevel -= 2.5; // Dry out rate
      if (moistureLevel < 0) moistureLevel = 0;
    }
    
    Serial.print("Publishing moisture: ");
    Serial.println(moistureLevel);
    
    char msg[10];
    dtostrf(moistureLevel, 1, 2, msg);
    client.publish(topic_moisture, msg);
  }
}
