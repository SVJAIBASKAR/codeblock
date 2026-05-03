/**
 * robot_esp32.ino  —  ESP32 companion firmware for the Blockly Robotics platform
 *
 * Uses the Arduino-framework ESP32 core + built-in WebServer library.
 * Install via Arduino IDE: Board Manager → "esp32 by Espressif Systems".
 *
 * Supported hardware (adjust pin constants below):
 *   Motors      : L298N / TB6612 dual H-bridge
 *   Ultrasonic  : HC-SR04  (TRIG=16, ECHO=17)
 *   IR obstacle : miniature IR break-beam module  (D18, active-LOW)
 *   Light (LDR) : photoresistor + 10 kΩ divider   (GPIO34, ADC1)
 *   Temperature : TMP36 or NTC thermistor          (GPIO35, ADC1)
 *                 (optionally DHT11 — see comments below)
 *   Sound       : KY-038 / LM393 sound module      (D19, active-HIGH)
 *   LED (PWM)   : single LED on GPIO21 (LEDC PWM)
 *   RGB LED     : common-cathode RGB on GPIO22/23/32
 *   Buzzer      : passive buzzer on GPIO33 (LEDC tone)
 *
 * HTTP API served on port 80:
 *   POST /robot/forward         body: {"value": <cm>}           → {"ok": true}
 *   POST /robot/backward        body: {"value": <cm>}           → {"ok": true}
 *   POST /robot/left            body: {"value": <deg>}          → {"ok": true}
 *   POST /robot/right           body: {"value": <deg>}          → {"ok": true}
 *   POST /robot/led             body: {"value": 1|0}            → {"ok": true}
 *   POST /led/brightness        body: {"value": <0-255>}        → {"ok": true}
 *   POST /led/rgb               body: {"r":.,"g":.,"b":.}       → {"ok": true}
 *   POST /led/blink             body: {"times":.,"delay_ms":.}  → {"ok": true}
 *   POST /led/fade              body: {"from_val":.,"to_val":.} → {"ok": true}
 *   POST /robot/buzzer          body: {"freq":.,"duration":.}   → {"ok": true}
 *   POST /robot/display         body: {"text": "..."}           → {"ok": true}
 *   POST /robot/display/clear                                   → {"ok": true}
 *   POST /robot/motor/forward   body: {"speed": <0-255>}         → {"ok": true}
 *   POST /robot/motor/backward  body: {"speed": <0-255>}         → {"ok": true}
 *   POST /robot/motor/turn_left body: {"speed": <0-255>}         → {"ok": true}
 *   POST /robot/motor/turn_right body:{"speed": <0-255>}         → {"ok": true}
 *   POST /robot/motor/stop                                       → {"ok": true}
 *   POST /robot/servo           body: {"angle": <0-180>}         → {"ok": true}
 *   GET  /robot/distance                                        → {"distance": <cm>}
 *   GET  /robot/ultrasonic                                      → {"value": <cm>}
 *   GET  /robot/ir                                              → {"value": 0|1}
 *   GET  /robot/light                                           → {"value": <0-4095>}
 *   GET  /robot/temperature                                     → {"value": <°C>}
 *   GET  /robot/sound                                           → {"value": 0|1}
 *   GET  /robot/ping                                            → {"ok": true}
 *
 * To use DHT11 for temperature:
 *   1. Install "DHT sensor library" by Adafruit via Library Manager.
 *   2. Uncomment the DHT lines in the "Optional DHT11" section below.
 */

#include <WiFi.h>
#include <WebServer.h>
#include <ArduinoJson.h>   // Install "ArduinoJson" by Benoit Blanchon via Library Manager
#include <ESP32Servo.h>    // Install "ESP32Servo" by Kevin Harrington via Library Manager

// ── WiFi credentials ──────────────────────────────────────────────────────────
const char* WIFI_SSID     = "YOUR_SSID";
const char* WIFI_PASSWORD = "YOUR_PASSWORD";

// ── Optional DHT11 ────────────────────────────────────────────────────────────
// #include <DHT.h>
// #define DHT_PIN   4
// DHT dht(DHT_PIN, DHT11);

// ── Pin constants ─────────────────────────────────────────────────────────────
const int MOTOR_L_FWD = 25;
const int MOTOR_L_BWD = 26;
const int MOTOR_R_FWD = 27;
const int MOTOR_R_BWD = 14;
const int MOTOR_L_EN  = 13;   // L298N ENA — PWM speed for left motor
const int MOTOR_R_EN  = 12;   // L298N ENB — PWM speed for right motor
const int SERVO_PIN   = 15;   // servo signal wire
const int TRIG_PIN    = 16;
const int ECHO_PIN    = 17;
const int IR_PIN      = 18;   // active-LOW
const int SOUND_PIN   = 19;   // active-HIGH
const int LDR_PIN     = 34;   // ADC1 channel (input only, 12-bit: 0-4095)
const int TEMP_PIN    = 35;   // ADC1 channel
const int LED_PWM_PIN = 21;   // PWM LED
const int RGB_R_PIN   = 22;   // RGB — red
const int RGB_G_PIN   = 23;   // RGB — green
const int RGB_B_PIN   = 32;   // RGB — blue
const int BUZZER_PIN  = 33;   // passive buzzer

WebServer server(80);
Servo robotServo;

// ── setup / loop ─────────────────────────────────────────────────────────────

void setup() {
  Serial.begin(115200);

  pinMode(MOTOR_L_FWD, OUTPUT); pinMode(MOTOR_L_BWD, OUTPUT);
  pinMode(MOTOR_R_FWD, OUTPUT); pinMode(MOTOR_R_BWD, OUTPUT);
  pinMode(MOTOR_L_EN, OUTPUT);  pinMode(MOTOR_R_EN, OUTPUT);
  pinMode(TRIG_PIN, OUTPUT);    pinMode(ECHO_PIN, INPUT);
  pinMode(IR_PIN, INPUT);       pinMode(SOUND_PIN, INPUT);
  pinMode(LED_PWM_PIN, OUTPUT);
  pinMode(RGB_R_PIN, OUTPUT);   pinMode(RGB_G_PIN, OUTPUT);
  pinMode(RGB_B_PIN, OUTPUT);
  // BUZZER_PIN: do NOT call pinMode here; ledcAttach() configures it as OUTPUT
  // when initialising the LEDC peripheral further below.
  motorStop();

  // Connect to WiFi
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("Connecting to WiFi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print('.');
  }
  Serial.print("\nIP address: ");
  Serial.println(WiFi.localIP());

  // Register HTTP routes
  server.on("/robot/ping",        HTTP_GET,  handlePing);
  server.on("/robot/forward",     HTTP_POST, handleForward);
  server.on("/robot/backward",    HTTP_POST, handleBackward);
  server.on("/robot/left",        HTTP_POST, handleLeft);
  server.on("/robot/right",       HTTP_POST, handleRight);
  server.on("/robot/led",         HTTP_POST, handleLed);
  server.on("/led/brightness",    HTTP_POST, handleBrightness);
  server.on("/led/rgb",           HTTP_POST, handleRGB);
  server.on("/led/blink",         HTTP_POST, handleBlink);
  server.on("/led/fade",          HTTP_POST, handleFade);
  server.on("/robot/buzzer",      HTTP_POST, handleBuzzer);
  server.on("/robot/display",     HTTP_POST, handleDisplay);
  server.on("/robot/display/clear", HTTP_POST, handleClearDisplay);
  server.on("/robot/distance",    HTTP_GET,  handleDistance);
  server.on("/robot/ultrasonic",  HTTP_GET,  handleUltrasonic);
  server.on("/robot/ir",          HTTP_GET,  handleIR);
  server.on("/robot/light",       HTTP_GET,  handleLight);
  server.on("/robot/temperature", HTTP_GET,  handleTemperature);
  server.on("/robot/sound",       HTTP_GET,  handleSound);
  server.on("/robot/motor/forward",    HTTP_POST, handleMotorForward);
  server.on("/robot/motor/backward",   HTTP_POST, handleMotorBackward);
  server.on("/robot/motor/turn_left",  HTTP_POST, handleMotorTurnLeft);
  server.on("/robot/motor/turn_right", HTTP_POST, handleMotorTurnRight);
  server.on("/robot/motor/stop",       HTTP_POST, handleMotorStop);
  server.on("/robot/servo",            HTTP_POST, handleServo);

  // ── LEDC buzzer init (must call before ledcWriteTone) ─────────────────
  // esp32-arduino ≥ 3.x pin-based API; for 2.x replace with:
  //   ledcSetup(0, 2000, 8);  ledcAttachPin(BUZZER_PIN, 0);
  ledcAttach(BUZZER_PIN, 2000, 8);  // pin, initial freq, 8-bit resolution

  server.begin();
  Serial.println("HTTP server started");

  // Diagnostic: single tone on every boot confirms buzzer wiring.
  ledcWriteTone(BUZZER_PIN, 440);
  delay(150);
  ledcWriteTone(BUZZER_PIN, 0);  // silence

  // #if defined(DHT_PIN)
  //   dht.begin();
  // #endif
}

void loop() {
  server.handleClient();
}

// ── HTTP handlers ─────────────────────────────────────────────────────────────

void handlePing() {
  server.send(200, "application/json", "{\"ok\":true}");
}

void handleForward() {
  float cm = getBodyValue();
  digitalWrite(MOTOR_L_FWD, HIGH); digitalWrite(MOTOR_R_FWD, HIGH);
  delay((unsigned long)(cm * 10));
  motorStop();
  server.send(200, "application/json", "{\"ok\":true}");
}

void handleBackward() {
  float cm = getBodyValue();
  digitalWrite(MOTOR_L_BWD, HIGH); digitalWrite(MOTOR_R_BWD, HIGH);
  delay((unsigned long)(cm * 10));
  motorStop();
  server.send(200, "application/json", "{\"ok\":true}");
}

void handleLeft() {
  float deg = getBodyValue();
  digitalWrite(MOTOR_L_BWD, HIGH); digitalWrite(MOTOR_R_FWD, HIGH);
  delay((unsigned long)(deg * 5));
  motorStop();
  server.send(200, "application/json", "{\"ok\":true}");
}

void handleRight() {
  float deg = getBodyValue();
  digitalWrite(MOTOR_L_FWD, HIGH); digitalWrite(MOTOR_R_BWD, HIGH);
  delay((unsigned long)(deg * 5));
  motorStop();
  server.send(200, "application/json", "{\"ok\":true}");
}

void handleLed() {
  JsonDocument doc;
  deserializeJson(doc, server.arg("plain"));
  int val = doc["value"] | 0;
  digitalWrite(LED_BUILTIN, val ? HIGH : LOW);
  server.send(200, "application/json", "{\"ok\":true}");
}

void handleDistance() {
  float d = measureDistance();
  String json = "{\"distance\":" + String(d, 1) + "}";
  server.send(200, "application/json", json);
}

void handleUltrasonic() {
  float d = measureDistance();
  String json = "{\"value\":" + String(d, 1) + "}";
  server.send(200, "application/json", json);
}

void handleIR() {
  int detected = (digitalRead(IR_PIN) == LOW) ? 1 : 0;
  String json = "{\"value\":" + String(detected) + "}";
  server.send(200, "application/json", json);
}

void handleLight() {
  int raw = analogRead(LDR_PIN); // 0-4095 on ESP32 12-bit ADC
  String json = "{\"value\":" + String(raw) + "}";
  server.send(200, "application/json", json);
}

void handleTemperature() {
  // Uncomment for DHT11:
  // float tempC = dht.readTemperature();

  // TMP36: Vout = 10 mV/°C + 500 mV; 3.3 V reference, 12-bit ADC (4095)
  int raw = analogRead(TEMP_PIN);
  float voltage = raw * (3.3f / 4095.0f);
  float tempC   = (voltage - 0.5f) * 100.0f;

  String json = "{\"value\":" + String(tempC, 1) + "}";
  server.send(200, "application/json", json);
}

void handleSound() {
  int detected = (digitalRead(SOUND_PIN) == HIGH) ? 1 : 0;
  String json = "{\"value\":" + String(detected) + "}";
  server.send(200, "application/json", json);
}

void handleBrightness() {
  JsonDocument doc;
  deserializeJson(doc, server.arg("plain"));
  int val = constrain((int)(doc["value"] | 0), 0, 255);
  analogWrite(LED_PWM_PIN, val);
  server.send(200, "application/json", "{\"ok\":true}");
}

void handleRGB() {
  JsonDocument doc;
  deserializeJson(doc, server.arg("plain"));
  analogWrite(RGB_R_PIN, constrain((int)(doc["r"] | 0), 0, 255));
  analogWrite(RGB_G_PIN, constrain((int)(doc["g"] | 0), 0, 255));
  analogWrite(RGB_B_PIN, constrain((int)(doc["b"] | 0), 0, 255));
  server.send(200, "application/json", "{\"ok\":true}");
}

void handleBlink() {
  JsonDocument doc;
  deserializeJson(doc, server.arg("plain"));
  int times = doc["times"] | 3;
  int ms    = doc["delay_ms"] | 500;
  for (int i = 0; i < times; i++) {
    analogWrite(LED_PWM_PIN, 255); delay(ms);
    analogWrite(LED_PWM_PIN, 0);   delay(ms);
  }
  server.send(200, "application/json", "{\"ok\":true}");
}

void handleFade() {
  JsonDocument doc;
  deserializeJson(doc, server.arg("plain"));
  int from = constrain((int)(doc["from_val"] | 0),   0, 255);
  int to   = constrain((int)(doc["to_val"]   | 255), 0, 255);
  int step = (to >= from) ? 1 : -1;
  for (int v = from; v != to + step; v += step) {
    analogWrite(LED_PWM_PIN, constrain(v, 0, 255));
    delay(10);
  }
  server.send(200, "application/json", "{\"ok\":true}");
}

void handleBuzzer() {
  JsonDocument doc;
  deserializeJson(doc, server.arg("plain"));
  int freq = constrain((int)(doc["freq"]     | 0), 0, 3000);
  int dur  = constrain((int)(doc["duration"] | 0), 0, 10000);
  if (freq >= 100 && dur >= 100) {
    // ESP32 uses LEDC hardware timer — ledcWriteTone is reliable on all ESP32 variants.
    // tone() is not supported by the ESP32 Arduino core; always use ledcWriteTone().
    ledcWriteTone(BUZZER_PIN, (uint32_t)freq);
    delay((uint32_t)dur);
    ledcWriteTone(BUZZER_PIN, 0);  // silence
    delay(25);                     // inter-tone gap — lets the speaker cone settle
  } else {
    ledcWriteTone(BUZZER_PIN, 0);  // stop any active tone
  }
  server.send(200, "application/json", "{\"ok\":true}");
}

void handleDisplay() {
  JsonDocument doc;
  deserializeJson(doc, server.arg("plain"));
  const char* text = doc["text"] | "";
  Serial.println(text);
  server.send(200, "application/json", "{\"ok\":true}");
}

void handleClearDisplay() {
  Serial.print("\033[2J\033[H");
  server.send(200, "application/json", "{\"ok\":true}");
}

void handleMotorForward() {
  JsonDocument doc;
  deserializeJson(doc, server.arg("plain"));
  int spd = constrain((int)(doc["speed"] | 0), 0, 255);
  motorForward(spd);
  server.send(200, "application/json", "{\"ok\":true}");
}

void handleMotorBackward() {
  JsonDocument doc;
  deserializeJson(doc, server.arg("plain"));
  int spd = constrain((int)(doc["speed"] | 0), 0, 255);
  motorBackward(spd);
  server.send(200, "application/json", "{\"ok\":true}");
}

void handleMotorTurnLeft() {
  JsonDocument doc;
  deserializeJson(doc, server.arg("plain"));
  int spd = constrain((int)(doc["speed"] | 0), 0, 255);
  motorTurnLeft(spd);
  server.send(200, "application/json", "{\"ok\":true}");
}

void handleMotorTurnRight() {
  JsonDocument doc;
  deserializeJson(doc, server.arg("plain"));
  int spd = constrain((int)(doc["speed"] | 0), 0, 255);
  motorTurnRight(spd);
  server.send(200, "application/json", "{\"ok\":true}");
}

void handleMotorStop() {
  motorStop();
  server.send(200, "application/json", "{\"ok\":true}");
}

void handleServo() {
  JsonDocument doc;
  deserializeJson(doc, server.arg("plain"));
  int angle = constrain((int)(doc["angle"] | 90), 0, 180);
  robotServo.write(angle);
  server.send(200, "application/json", "{\"ok\":true}");
}

// ── Helpers ───────────────────────────────────────────────────────────────────

void motorStop() {
  analogWrite(MOTOR_L_EN, 0);  analogWrite(MOTOR_R_EN, 0);
  digitalWrite(MOTOR_L_FWD, LOW); digitalWrite(MOTOR_L_BWD, LOW);
  digitalWrite(MOTOR_R_FWD, LOW); digitalWrite(MOTOR_R_BWD, LOW);
}

void motorForward(int spd) {
  digitalWrite(MOTOR_L_FWD, HIGH); digitalWrite(MOTOR_L_BWD, LOW);
  digitalWrite(MOTOR_R_FWD, HIGH); digitalWrite(MOTOR_R_BWD, LOW);
  analogWrite(MOTOR_L_EN, spd);    analogWrite(MOTOR_R_EN, spd);
}

void motorBackward(int spd) {
  digitalWrite(MOTOR_L_FWD, LOW);  digitalWrite(MOTOR_L_BWD, HIGH);
  digitalWrite(MOTOR_R_FWD, LOW);  digitalWrite(MOTOR_R_BWD, HIGH);
  analogWrite(MOTOR_L_EN, spd);    analogWrite(MOTOR_R_EN, spd);
}

void motorTurnLeft(int spd) {
  digitalWrite(MOTOR_L_FWD, LOW);  digitalWrite(MOTOR_L_BWD, HIGH);
  digitalWrite(MOTOR_R_FWD, HIGH); digitalWrite(MOTOR_R_BWD, LOW);
  analogWrite(MOTOR_L_EN, spd);    analogWrite(MOTOR_R_EN, spd);
}

void motorTurnRight(int spd) {
  digitalWrite(MOTOR_L_FWD, HIGH); digitalWrite(MOTOR_L_BWD, LOW);
  digitalWrite(MOTOR_R_FWD, LOW);  digitalWrite(MOTOR_R_BWD, HIGH);
  analogWrite(MOTOR_L_EN, spd);    analogWrite(MOTOR_R_EN, spd);
}

float measureDistance() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  long dur = pulseIn(ECHO_PIN, HIGH, 30000UL);
  return dur == 0 ? 999.0f : dur * 0.034f / 2.0f;
}

float getBodyValue() {
  JsonDocument doc;
  deserializeJson(doc, server.arg("plain"));
  return doc["value"] | 0.0f;
}
