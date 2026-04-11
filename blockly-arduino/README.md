# 🤖 Blockly Arduino IDE

A visual programming platform for Arduino based on Google Blockly, enabling block-based coding with Python backend and real-time Arduino communication.

## **Project Structure**

```
blockly-arduino/
├── backend/                 # Python FastAPI backend
│   ├── main.py             # FastAPI application
│   ├── config.py           # Configuration settings
│   ├── code_generator.py   # Blockly to Arduino C converter
│   └── serial_handler.py   # Serial communication handler
├── frontend/               # Web interface
│   ├── index.html          # Main HTML file
│   ├── main.js             # JavaScript logic
│   └── blocks-generator.js # Custom Blockly blocks
├── arduino-sketches/       # Example Arduino sketches
│   └── blink-led.ino       # Blinking LED example
├── requirements.txt        # Python dependencies
└── README.md               # This file
```

## **Tech Stack**

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | HTML5, Javascript, Blockly 10.2 | Visual block programming |
| **Backend** | Python 3.8+, FastAPI | Code generation & API |
| **Serial** | pyserial 3.5 | Arduino communication |
| **Server** | Uvicorn | ASGI web server |

## **Features**

✅ Visual block-based Arduino programming  
✅ Real-time code generation (Arduino C)  
✅ Serial port detection and management  
✅ drag-and-drop block interface  
✅ Pre-built Arduino blocks (digitalWrite, delay, analogRead, etc.)  
✅ Examples (Blinking LED, Serial Print)  
✅ Live code preview  
✅ CORS-enabled REST API  

## **Installation**

### **Prerequisites**

- **Python 3.8+** - [Download here](https://www.python.org/downloads/)
- **Arduino IDE** - [Download here](https://www.arduino.cc/en/software) (for compilation)
- **USB-to-Serial driver** - Usually auto-installed with Arduino IDE
- **Arduino Board** - Arduino Uno recommended

### **Step 1: Clone/Extract the project**

```bash
cd c:\Users\dell\vj\robotics\blockly-arduino
```

### **Step 2: Install Python Dependencies**

```bash
# Create virtual environment (recommended)
python -m venv venv
venv\Scripts\activate  # On Windows

# Install packages
pip install -r requirements.txt
```

### **Step 3: Start the Backend Server**

```bash
# From the blockly-arduino directory
cd backend
python main.py
```

You should see:
```
INFO:     Uvicorn running on http://127.0.0.1:8000
```

### **Step 4: Open Frontend**

```bash
# Option 1: Open in browser
start frontend/index.html

# Option 2: Use a local server (Python)
cd frontend
python -m http.server 3000
# Then open http://localhost:3000 in browser
```

## **Usage**

### **1. Connect to Arduino**

1. Connect your Arduino via USB
2. Click **🔄 Refresh** to detect ports
3. Select the port (usually `COM3`, `COM4`, etc. on Windows)
4. Click **Connect** button

### **2. Create Blocks**

- Drag blocks from the left panel into the workspace
- Available categories:
  - **Arduino Setup**: `pinMode()`
  - **Digital I/O**: `digitalWrite()`, `digitalRead()`
  - **Analog I/O**: `analogWrite()`, `analogRead()`
  - **Time**: `delay()`
  - **Control**: `if`, `for` loops
  - **Serial**: `Serial.println()`

### **3. Generate Code**

1. Click **Generate Code** to convert blocks to Arduino C
2. View the generated code in the right panel
3. Click **Copy Code** to copy to clipboard

### **4. Upload to Arduino**

1. Click **Upload to Arduino** (requires Arduino IDE/CLI installed)
2. Monitor the log panel for upload status

### **5. Try Examples**

- Click **Blinking LED** to load a pre-made example
- Click **Serial Print** for serial communication example

## **API Endpoints**

### **Serial Management**

```
GET    /api/ports                    - List available COM ports
POST   /api/serial/connect           - Connect to Arduino
POST   /api/serial/disconnect        - Disconnect from Arduino
GET    /api/serial/status            - Check connection status
POST   /api/serial/send              - Send command to Arduino
```

### **Code Generation**

```
POST   /api/generate-code            - Generate code from Blockly blocks
POST   /api/generate-blink           - Generate blinking LED sketch
```

### **Health Check**

```
GET    /api/health                   - System health status
```

## **Example: Blinking LED**

### **In Blockly:**
1. Add `pinMode(13, OUTPUT)` block
2. Add loop with:
   - `digitalWrite(13, HIGH)`
   - `delay(1000)`
   - `digitalWrite(13, LOW)`
   - `delay(1000)`

### **Generated Code:**
```cpp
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

## **Hardware Setup**

### **Arduino Uno + LED**

```
Arduino Pin 13  ---[220Ω Resistor]--- LED Anode (long leg)
                                       LED Cathode (short leg)
Arduino GND     ---────────────────--- GND
```

## **Troubleshooting**

| Issue | Solution |
|-------|----------|
| **Arduino not detected** | 1. Check USB connection<br>2. Install USB drivers<br>3. Try different USB port |
| **Port connection fails** | 1. Close Arduino IDE<br>2. Check port spelling<br>3. Restart Python server |
| **Code generation errors** | 1. Ensure blocks are valid<br>2. Check backend logs<br>3. Reload page |
| **CORS errors** | Backend CORS is enabled for all origins (dev-friendly) |

## **Configuration**

Edit [backend/config.py](backend/config.py) to customize:

```python
BAUD_RATE = 9600          # Serial communication speed
SERIAL_TIMEOUT = 2        # Read timeout (seconds)
UPLOAD_TIMEOUT = 30       # Upload timeout (seconds)
ARDUINO_BOARD = "arduino:avr:uno"  # Board type
```

## **Next Steps**

### **Future Enhancements**

- [ ] Arduino IDE CLI integration for direct uploads
- [ ] Code syntax highlighting
- [ ] Block validation
- [ ] Real-time serial monitor
- [ ] Project save/load (JSON)
- [ ] More block types (interrupts, PWM, etc.)
- [ ] Variable editor
- [ ] Project sharing

### **Development**

```bash
# Run with hot reload
uvicorn main:app --reload --host 0.0.0.0 --port 8000

# Run frontend with live server
cd frontend
python -m http.server 3000
```

## **Common Arduino Blocks**

| Block | Function | Example |
|-------|----------|---------|
| `digitalWrite(pin, value)` | Set digital pin HIGH/LOW | `digitalWrite(13, HIGH)` |
| `digitalRead(pin)` | Read digital input | `digitalRead(2)` |
| `analogWrite(pin, value)` | PWM output (0-255) | `analogWrite(3, 128)` |
| `analogRead(pin)` | Read analog input (0-1023) | `analogRead(A0)` |
| `pinMode(pin, mode)` | Set pin mode | `pinMode(13, OUTPUT)` |
| `delay(ms)` | Wait milliseconds | `delay(1000)` |
| `Serial.println()` | Print to serial monitor | `Serial.println("Hello")` |

## **Supported Arduino Boards**

Works with any Arduino-compatible board:
- Arduino Uno ✓
- Arduino Nano ✓
- Arduino Mega ✓
- Arduino Due
- Arduino Leonardo

## **License**

MIT License - Feel free to modify and distribute

## **Support**

For issues or questions:
1. Check the troubleshooting section
2. Review backend logs
3. Check browser console (F12)
4. Verify Arduino connection

---

**Happy Coding! 🚀**
