#include <Arduino.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <PubSubClient.h>
#include <Adafruit_BME280.h>
#include <ArduinoJson.h>
#include <NextTM1637.h>
#include <WiFiManager.h>

// ===== MQTT =====
const char* mqtt_server = "d9398e59045e40d2b63f3ffe28bf500c.s1.eu.hivemq.cloud";
const int mqtt_port = 8883;
const char* mqtt_user = "sabiressaad";
const char* mqtt_pass = "Essaad4121@@";
const char* topic = "3SMS";

// ===== PINS =====
#define LED_VERTE 32
#define LED_ROUGE 33
#define BUZZER 26
#define BUTTON 35

// ===== TM1637 =====
NextTM1637 display(18, 5);

// ===== CAPTEUR =====
Adafruit_BME280 bme;

// ===== MQTT =====
WiFiClientSecure net;
PubSubClient client(net);

// ===== VARIABLES =====
bool alarmeActive = false;

// ===== WIFI =====
void setupWiFi() {
  WiFiManager wm;
  Serial.println("Initialisation WiFi...");

  if (digitalRead(BUTTON) == LOW) {
    Serial.println("RESET WIFI DEMANDE");
    wm.resetSettings();
    delay(1000);
    wm.startConfigPortal("ESP32_Config");
    Serial.println("Portail actif");
    return;
  }

  bool res = wm.autoConnect("ESP32_Config");
  if (res) {
    Serial.println("WiFi OK");
    Serial.print("IP: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("ECHEC → portail");
    wm.startConfigPortal("ESP32_Config");
  }
}

// ===== MQTT =====
void reconnectMQTT() {
  while (!client.connected()) {
    if (client.connect("ESP32_STORAGE", mqtt_user, mqtt_pass)) {
      Serial.println("MQTT OK");
    } else {
      Serial.println(client.state());
      delay(3000);
    }
  }
}

// ===== AFFICHAGE ALERTE =====
void afficherAlerte(bool alerte, float t) {
  static bool etat = false;
  static unsigned long timer = 0;

  if (alerte) {
    if (millis() - timer > 500) {
      timer = millis();
      etat = !etat;
      if (etat) {
        display.showNumber(505); // "SOS" ou alerte
      } else {
        display.clear();
      }
    }
  } else {
    // AFFICHAGE TEMPERATURE FORMAT 4 CHIFFRES (ex: 21.25)
    if (!isnan(t)) {
      int valeurAffiche = (int)(t * 100);
      display.showNumber(valeurAffiche, true);
      display.setColon(true); // true active les points/zéro de remplissage
    }
    etat = false;
  }
}

// ===== LOGIQUE =====
void verifierConditions(float t, float h, bool bouton) {
  // Conditions de danger
  bool danger = (t < 15 || t > 25 || h < 30 || h > 60);

  if (danger) {
    alarmeActive = true;
  } else {
    // CORRECTION : L'alarme s'arrête automatiquement si les conditions sont normales
    alarmeActive = false;
  }

  // Le bouton permet de forcer l'arrêt manuel même en cas de danger
  if (bouton) {
    alarmeActive = false;
  }

  if (alarmeActive) {
    digitalWrite(LED_VERTE, LOW);
    digitalWrite(LED_ROUGE, HIGH);
    digitalWrite(BUZZER, HIGH);
  } else {
    digitalWrite(LED_VERTE, HIGH);
    digitalWrite(LED_ROUGE, LOW);
    digitalWrite(BUZZER, LOW);
  }
}

// ===== MQTT JSON =====
void envoyerMQTT(const char* s, float t, float h, float p, bool bouton) {
  JsonDocument doc;
  doc["Stock_id"] = s;
  doc["temperature"] = t;
  doc["humidite"] = h;
  doc["pression"] = p;
  doc["alarme"] = alarmeActive;
  doc["button"] = bouton;
  // Données WiFi — mises à jour à chaque envoi
  doc["ssid"] = WiFi.SSID().c_str();
  doc["ip"]   = WiFi.localIP().toString().c_str();
  doc["rssi"] = WiFi.RSSI();

  String payload;
  serializeJson(doc, payload);
  client.publish(topic, payload.c_str());
  Serial.println(payload);
}

// ===== SETUP =====
void setup() {
  Serial.begin(115200);
  pinMode(LED_VERTE, OUTPUT);
  pinMode(LED_ROUGE, OUTPUT);
  pinMode(BUZZER, OUTPUT);
  pinMode(BUTTON, INPUT);

  display.begin();
  display.setBrightness(4);

  if (!bme.begin(0x76) && !bme.begin(0x77)) {
    Serial.println("BME280 ERROR");
    while (1);
  }

  setupWiFi();
  net.setInsecure();
  client.setServer(mqtt_server, mqtt_port);
}

// ===== LOOP =====
void loop() {
  if (!client.connected()) reconnectMQTT();
  client.loop();
  const char* s = STOCK_ID;
  float t = bme.readTemperature();
  float h = bme.readHumidity();
  float p = bme.readPressure() / 100.0;
  bool bouton = (digitalRead(BUTTON) == LOW);

  verifierConditions(t, h, bouton);

  // Affiche soit l'alerte clignotante, soit la température précise
  afficherAlerte(alarmeActive, t);

  envoyerMQTT(s,t, h, p, bouton);

  delay(1000);
}