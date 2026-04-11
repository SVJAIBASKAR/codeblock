# 🎯 Dual Code Generation: C & Python

## What's New

The Blockly Arduino IDE now generates **both Arduino C and Python code** from the same blocks!

### **Use Cases**

| Language | Use Case |
|----------|----------|
| **C Code** | Load directly into Arduino IDE, compile, upload to hardware |
| **Python Code** | Test logic on PC, simulate behavior, debug before hardware upload |

---

## **Generated Code Examples**

### **Example: Blinking LED**

#### **Input Blocks**
```
1. Set pin 13 to OUTPUT
2. Set pin 13 to HIGH
3. Delay 1000ms
4. Set pin 13 to LOW
5. Delay 1000ms
```

#### **Output: Arduino C**
```cpp
// Generated Arduino Sketch from Blockly

void setup() {
  pinMode(13, OUTPUT);
}

void loop() {
  digitalWrite(13, HIGH);
  delay(1000);
  digitalWrite(13, LOW);
  delay(1000);
}
```

#### **Output: Python**
```python
# Generated Python Script from Blockly
# This is a simulation/testing version
# For real Arduino, use the C code

import time

# Setup phase
def setup():
    # pinMode(13, OUTPUT)
    pin_13_mode = 'OUTPUT'  # OUTPUT or INPUT

# Main loop phase
def loop():
    # digitalWrite(13, 1)
    pin_13 = 1  # HIGH=1, LOW=0
    time.sleep(1.0)
    # digitalWrite(13, 0)
    pin_13 = 0  # HIGH=1, LOW=0
    time.sleep(1.0)

# Main execution
if __name__ == '__main__':
    setup()
    try:
        while True:
            loop()
    except KeyboardInterrupt:
        print('Program terminated')
```

---

## **How to Use**

### **In the Web Interface**

1. **Create blocks** in the Blockly workspace
2. Click **"Generate Code"**
3. **Two tabs appear:**
   - **C Code** tab → Arduino sketch (ready to upload)
   - **Python** tab → Python script (ready to run on PC)
4. Click **"Copy Code"** to copy whichever tab is active
5. Use Python code for testing, C code for hardware

### **API Endpoints**

#### **Generate Code from Blocks**
```http
POST /api/generate-code
Content-Type: application/json

{
  "blocks": [
    {
      "type": "arduino_pin_mode",
      "fields": {"pin": "13", "mode": "OUTPUT"}
    }
  ]
}
```

**Response:**
```json
{
  "success": true,
  "c_code": "// Generated Arduino Sketch...",
  "python_code": "# Generated Python Script...",
  "message": "Code generated successfully"
}
```

#### **Generate Blinking LED**
```http
POST /api/generate-blink?pin=13&interval=1000
```

**Response includes both `c_code` and `python_code`**

---

## **Block Support** (Both Languages)

| Block Type | C Output | Python Output |
|-----------|----------|---------------|
| `digitalWrite(pin, value)` | ✅ `digitalWrite(13, HIGH);` | ✅ `pin_13 = 1` |
| `digitalRead(pin)` | ✅ `int val = digitalRead(2);` | ✅ `val = 0  # 0 or 1` |
| `analogWrite(pin, val)` | ✅ `analogWrite(3, 128);` | ✅ `pwm_pin_3 = 128` |
| `analogRead(pin)` | ✅ `int val = analogRead(A0);` | ✅ `val = 512  # 0-1023` |
| `delay(ms)` | ✅ `delay(1000);` | ✅ `time.sleep(1.0)` |
| `Serial.println()` | ✅ `Serial.println("text");` | ✅ `print("text")` |
| `if statement` | ✅ `if (condition) { }` | ✅ `if condition:` |
| `for loop` | ✅ `for (...)` | ✅ `for ... in range(...)` |
| `pinMode()` | ✅ `pinMode(13, OUTPUT);` | ✅ `pin_13_mode = 'OUTPUT'` |

---

## **Workflow Examples**

### **Scenario 1: Test Before Hardware**

```
1. Create blocks in Blockly
2. Generate Code
3. Copy Python code to PC
4. Run: python generated_script.py
5. Verify logic works
6. Stop the script
7. Copy C code to Arduino IDE
8. Upload to Arduino hardware
9. Done! ✅
```

### **Scenario 2: Debug Complex Logic**

```
1. Visual block design
2. Generate both codes
3. Add Python debugging (print statements, breakpoints)
4. Test Python script - find issues
5. Fix block configuration
6. Re-generate
7. Test again
8. When working, use C code for hardware
```

### **Scenario 3: Quick Hardware Deploy**

```
1. Use example (e.g., Blinking LED)
2. Generate Code
3. Copy C code
4. Paste into Arduino IDE
5. Upload
6. Done! ✅
```

---

## **Technical Details**

### **Backend Changes**
- `code_generator.py`: Dual language code generation
  - `_process_block()`: Generates both C and Python for each block type
  - `_build_c_sketch()`: Constructs Arduino sketch
  - `_build_python_script()`: Constructs Python simulation
  
- `main.py`: Updated endpoints
  - `/api/generate-code`: Returns `c_code` and `python_code`
  - `/api/generate-blink`: Returns both code types

### **Frontend Changes**
- `index.html`: Added C/Python tabs in code display
- `main.js`:
  - `generateCode()`: Calls API, displays both codes
  - `switchTab()`: Toggle between C and Python tabs
  - `copyCode()`: Copies currently active tab

---

## **Python Code Notes**

⚠️ **Python code is for testing/simulation:**
- Digital I/O operations are simulated in variables
- `time.sleep()` replaces Arduino `delay()`
- No actual hardware connections required
- Can run on any PC with Python 3.8+

**To run Python scripts:**
```bash
python generated_script.py
```

**Press Ctrl+C to stop**

---

## **Future Enhancements**

- [ ] Real hardware simulation with PyFirmata
- [ ] MicroPython support for Arduino boards
- [ ] Debugging breakpoints in Python
- [ ] Code side-by-side comparison (C vs Python)
- [ ] Custom block templates in multiple languages
- [ ] Save generated code to files (.ino, .py)

---

## **Quick Reference**

```
🎨 Create blocks → 🔧 Generate Code → 📋 Get C & Python

C Code ─→ Arduino IDE ─→ Upload ─→ Hardware
             ✅

Python Code ─→ PC Python ─→ Test ─→ Debug
             ✅                    ✅
```

**Enjoy dual-language code generation! 🚀**
