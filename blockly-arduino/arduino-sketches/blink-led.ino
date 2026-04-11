// Blinking LED Example
// This sketch makes an LED on pin 13 blink every second

void setup() {
  // Set pin 13 as output
  pinMode(13, OUTPUT);
}

void loop() {
  // Turn LED on
  digitalWrite(13, HIGH);
  delay(1000);  // Wait 1 second
  
  // Turn LED off
  digitalWrite(13, LOW);
  delay(1000);  // Wait 1 second
}
