/*
 * Robot Firmware — Command-Driven Execution Model
 * 
 * This firmware runs on Arduino UNO / ESP32 and executes commands
 * sent from the backend via Serial protocol.
 * 
 * No code generation needed — firmware is static and reusable.
 * 
 * Protocol:
 *   Movement: F:<speed> B:<speed> L:<speed> R:<speed> S
 *   LED:      LED:<val> RGB:<r>,<g>,<b> LED_ON LED_OFF
 *   Buzzer:   BUZZ:<freq>,<duration> BUZZ_STOP
 *   Servo:    SV:<angle>
 *   Sensors:  DIST? IR? LIGHT? TEMP? SOUND?
 *   Echo:     PING → PONG
 */

#include <Servo.h>

// ─────────────────────────────────────────────────────────────────────────
// PIN CONFIGURATION
// ─────────────────────────────────────────────────────────────────────────

const int MOTOR_L_FWD = 5;
const int MOTOR_L_BWD = 6;
const int MOTOR_R_FWD = 9;
const int MOTOR_R_BWD = 7;
const int MOTOR_L_EN  = 3;
const int MOTOR_R_EN  = 11;

const int LED_PWM_PIN = 4;
const int RGB_R_PIN   = A2;
const int RGB_G_PIN   = A3;
const int RGB_B_PIN   = A4;

const int SERVO_PIN   = 10;
const int BUZZER_PIN  = 1;

const int TRIG_PIN    = 12;
const int ECHO_PIN    = 13;
const int IR_PIN      = 2;
const int SOUND_PIN   = 8;
const int LDR_PIN     = A0;
const int TEMP_PIN    = A1;

// ─────────────────────────────────────────────────────────────────────────
// STATE
// ─────────────────────────────────────────────────────────────────────────

Servo robotServo;
bool servoInitialized = false;
unsigned long buzzerEndTime = 0;

const unsigned long ULTRASONIC_TIMEOUT_US = 30000UL;
const float DISTANCE_CALIBRATION = 0.034f / 2.0f;
const int DEFAULT_MOTOR_SPEED = 180;

// ─────────────────────────────────────────────────────────────────────────
// SETUP & LOOP
// ─────────────────────────────────────────────────────────────────────────

void setup() {
  // Motor pins
  pinMode(MOTOR_L_FWD, OUTPUT);
  pinMode(MOTOR_L_BWD, OUTPUT);
  pinMode(MOTOR_R_FWD, OUTPUT);
  pinMode(MOTOR_R_BWD, OUTPUT);
  pinMode(MOTOR_L_EN, OUTPUT);
  pinMode(MOTOR_R_EN, OUTPUT);

  // Sensor pins
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(IR_PIN, INPUT);
  pinMode(SOUND_PIN, INPUT);

  // Output pins
  pinMode(LED_BUILTIN, OUTPUT);
  pinMode(LED_PWM_PIN, OUTPUT);
  pinMode(RGB_R_PIN, OUTPUT);
  pinMode(RGB_G_PIN, OUTPUT);
  pinMode(RGB_B_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(SERVO_PIN, OUTPUT);

  // Servo
  robotServo.attach(SERVO_PIN);
  servoInitialized = true;
  robotServo.write(90);

  // Stop/reset
  motorStop();
  setRGBColor(0, 0, 0);
  ledOff();

  // Serial communication
  Serial.begin(9600);
  Serial.println("READY");
}

void loop() {
  // Update non-blocking buzzer
  updateBuzzer();

  // Read incoming commands
  if (Serial.available()) {
    String cmd = Serial.readStringUntil('\n');
    processCommand(cmd);
  }

  // Small delay to prevent overwhelming the serial buffer
  delayMicroseconds(100);
}

// ─────────────────────────────────────────────────────────────────────────
// COMMAND PROTOCOL HANDLER
// ─────────────────────────────────────────────────────────────────────────
// Command Format (all commands end with newline):
// Movement:  F:<speed>  B:<speed>  L:<speed>  R:<speed>  S
// LED:       LED:<0-255>  LED_ON  LED_OFF  RGB:<r>,<g>,<b>
// Buzzer:    BUZZ:<freq>,<duration>  BUZZ_STOP
// Servo:     SV:<0-180>
// Sensors:   DIST?  IR?  TEMP?  LIGHT?  SOUND?  PING

void processCommand(String cmd) {
  cmd.trim();
  if (cmd.length() == 0) return;

  // Parse command format: CMD:ARG or CMD
  int colonIdx = cmd.indexOf(':');
  String cmdType = (colonIdx > 0) ? cmd.substring(0, colonIdx) : cmd;
  String args = (colonIdx > 0) ? cmd.substring(colonIdx + 1) : "";

  // ─── MOVEMENT ──────────────────────────────────────────────────────────
  if (cmdType == "F") {
    int speed = constrain(args.toInt(), 0, 255);
    motorForward(speed);
    Serial.println("OK");
  }
  else if (cmdType == "B") {
    int speed = constrain(args.toInt(), 0, 255);
    motorBackward(speed);
    Serial.println("OK");
  }
  else if (cmdType == "L") {
    int speed = constrain(args.toInt(), 0, 255);
    motorTurnLeft(speed);
    Serial.println("OK");
  }
  else if (cmdType == "R") {
    int speed = constrain(args.toInt(), 0, 255);
    motorTurnRight(speed);
    Serial.println("OK");
  }
  else if (cmdType == "S") {
    motorStop();
    Serial.println("OK");
  }
  
  // ─── LED CONTROL ──────────────────────────────────────────────────────
  else if (cmdType == "LED") {
    int brightness = constrain(args.toInt(), 0, 255);
    analogWrite(LED_PWM_PIN, brightness);
    Serial.println("OK");
  }
  else if (cmdType == "LED_ON") {
    analogWrite(LED_PWM_PIN, 255);
    Serial.println("OK");
  }
  else if (cmdType == "LED_OFF") {
    analogWrite(LED_PWM_PIN, 0);
    Serial.println("OK");
  }
  else if (cmdType == "RGB") {
    // Parse: RGB:255,128,0
    int comma1 = args.indexOf(',');
    int comma2 = args.indexOf(',', comma1 + 1);
    if (comma1 > 0 && comma2 > comma1) {
      int r = constrain(args.substring(0, comma1).toInt(), 0, 255);
      int g = constrain(args.substring(comma1 + 1, comma2).toInt(), 0, 255);
      int b = constrain(args.substring(comma2 + 1).toInt(), 0, 255);
      setRGBColor(r, g, b);
      Serial.println("OK");
    } else {
      Serial.println("ERR:Invalid RGB format");
    }
  }
  
  // ─── BUZZER CONTROL ───────────────────────────────────────────────────
  else if (cmdType == "BUZZ") {
    // Parse: BUZZ:440,500
    int commaIdx = args.indexOf(',');
    if (commaIdx > 0) {
      int freq = args.substring(0, commaIdx).toInt();
      int duration = args.substring(commaIdx + 1).toInt();
      playTone(freq, duration);
      Serial.println("OK");
    } else {
      Serial.println("ERR:Invalid BUZZ format");
    }
  }
  else if (cmdType == "BUZZ_STOP") {
    noTone(BUZZER_PIN);
    buzzerEndTime = 0;
    Serial.println("OK");
  }
  
  // ─── SERVO CONTROL ────────────────────────────────────────────────────
  else if (cmdType == "SV") {
    if (servoInitialized) {
      int angle = constrain(args.toInt(), 0, 180);
      robotServo.write(angle);
      Serial.println("OK");
    } else {
      Serial.println("ERR:Servo not initialized");
    }
  }
  
  // ─── SENSOR QUERIES ───────────────────────────────────────────────────
  else if (cmdType == "DIST?") {
    float dist = getDistance();
    Serial.println(dist);
  }
  else if (cmdType == "IR?") {
    int irValue = digitalRead(IR_PIN) == LOW ? 1 : 0;
    Serial.println(irValue);
  }
  else if (cmdType == "TEMP?") {
    float tempC = getTemperature();
    Serial.println(tempC);
  }
  else if (cmdType == "LIGHT?") {
    int lightVal = analogRead(LDR_PIN);
    Serial.println(lightVal);
  }
  else if (cmdType == "SOUND?") {
    int soundVal = digitalRead(SOUND_PIN);
    Serial.println(soundVal);
  }
  
  // ─── UTILITY ─────────────────────────────────────────────────────────
  else if (cmdType == "PING") {
    Serial.println("PONG");
  }
  
  // ─── UNKNOWN COMMAND ──────────────────────────────────────────────────
  else {
    Serial.print("ERR:Unknown command: ");
    Serial.println(cmdType);
  }
}

// ─────────────────────────────────────────────────────────────────────────
// BUZZER (non-blocking)
// ─────────────────────────────────────────────────────────────────────────

void playTone(int freq, int duration) {
  tone(BUZZER_PIN, freq, duration);
  buzzerEndTime = millis() + duration;
}

void updateBuzzer() {
  if (buzzerEndTime > 0 && millis() >= buzzerEndTime) {
    noTone(BUZZER_PIN);
    buzzerEndTime = 0;
  }
}

// ─────────────────────────────────────────────────────────────────────────
// MOTOR CONTROL
// ─────────────────────────────────────────────────────────────────────────

void motorStop() {
  digitalWrite(MOTOR_L_FWD, LOW);
  digitalWrite(MOTOR_L_BWD, LOW);
  digitalWrite(MOTOR_R_FWD, LOW);
  digitalWrite(MOTOR_R_BWD, LOW);
  analogWrite(MOTOR_L_EN, 0);
  analogWrite(MOTOR_R_EN, 0);
}

void motorForward(int speed) {
  speed = constrain(speed, 0, 255);
  digitalWrite(MOTOR_L_FWD, HIGH);
  digitalWrite(MOTOR_L_BWD, LOW);
  digitalWrite(MOTOR_R_FWD, HIGH);
  digitalWrite(MOTOR_R_BWD, LOW);
  analogWrite(MOTOR_L_EN, speed);
  analogWrite(MOTOR_R_EN, speed);
}

void motorBackward(int speed) {
  speed = constrain(speed, 0, 255);
  digitalWrite(MOTOR_L_FWD, LOW);
  digitalWrite(MOTOR_L_BWD, HIGH);
  digitalWrite(MOTOR_R_FWD, LOW);
  digitalWrite(MOTOR_R_BWD, HIGH);
  analogWrite(MOTOR_L_EN, speed);
  analogWrite(MOTOR_R_EN, speed);
}

void motorTurnLeft(int speed) {
  speed = constrain(speed, 0, 255);
  // Left motor stops, right motor forward
  digitalWrite(MOTOR_L_FWD, LOW);
  digitalWrite(MOTOR_L_BWD, LOW);
  digitalWrite(MOTOR_R_FWD, HIGH);
  digitalWrite(MOTOR_R_BWD, LOW);
  analogWrite(MOTOR_L_EN, 0);
  analogWrite(MOTOR_R_EN, speed);
}

void motorTurnRight(int speed) {
  speed = constrain(speed, 0, 255);
  // Left motor forward, right motor stops
  digitalWrite(MOTOR_L_FWD, HIGH);
  digitalWrite(MOTOR_L_BWD, LOW);
  digitalWrite(MOTOR_R_FWD, LOW);
  digitalWrite(MOTOR_R_BWD, LOW);
  analogWrite(MOTOR_L_EN, speed);
  analogWrite(MOTOR_R_EN, 0);
}

// ─────────────────────────────────────────────────────────────────────────
// LED CONTROL
// ─────────────────────────────────────────────────────────────────────────

void ledOn() {
  analogWrite(LED_PWM_PIN, 255);
}

void ledOff() {
  analogWrite(LED_PWM_PIN, 0);
}

void setRGBColor(int r, int g, int b) {
  analogWrite(RGB_R_PIN, r);
  analogWrite(RGB_G_PIN, g);
  analogWrite(RGB_B_PIN, b);
}

// ─────────────────────────────────────────────────────────────────────────
// SENSOR FUNCTIONS
// ─────────────────────────────────────────────────────────────────────────

float getDistance() {
  // HC-SR04 ultrasonic sensor
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);

  unsigned long pulseLength = pulseIn(ECHO_PIN, HIGH, ULTRASONIC_TIMEOUT_US);
  
  if (pulseLength == 0) {
    return -1.0f;  // timeout
  }

  float distance = pulseLength * DISTANCE_CALIBRATION;
  return distance;
}

float getTemperature() {
  // TMP36 sensor: 10mV per °C, 500mV at 0°C
  int rawReading = analogRead(TEMP_PIN);
  float voltage = rawReading * (5.0f / 1023.0f);
  float tempC = (voltage - 0.5f) * 100.0f;
  return tempC;
}
