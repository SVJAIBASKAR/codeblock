// Traffic Light Sequence Example
// Cycles through Red -> Yellow -> Green LEDs connected to pins 11, 10, 9
// Red LED    -> Pin 11
// Yellow LED -> Pin 10
// Green LED  -> Pin 9

#define LED_PIN_1 11  // Red
#define LED_PIN_2 10  // Yellow
#define LED_PIN_3 9   // Green

void setup()
{
  pinMode(LED_PIN_1, OUTPUT);
  pinMode(LED_PIN_2, OUTPUT);
  pinMode(LED_PIN_3, OUTPUT);
}

void loop()
{
  // Red ON
  digitalWrite(LED_PIN_1, HIGH);
  digitalWrite(LED_PIN_2, LOW);
  digitalWrite(LED_PIN_3, LOW);
  delay(1000);

  // Yellow ON
  digitalWrite(LED_PIN_1, LOW);
  digitalWrite(LED_PIN_2, HIGH);
  digitalWrite(LED_PIN_3, LOW);
  delay(1000);

  // Green ON
  digitalWrite(LED_PIN_1, LOW);
  digitalWrite(LED_PIN_2, LOW);
  digitalWrite(LED_PIN_3, HIGH);
  delay(1000);
}
