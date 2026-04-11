# Quick Start Guide

## **5-Minute Setup**

### **Windows**

1. **Install Python** (if not already installed)
   - Download from https://www.python.org/downloads/
   - During installation, check "Add Python to PATH"

2. **Open PowerShell in the project directory**
   ```powershell
   cd c:\Users\dell\vj\robotics\blockly-arduino
   ```

3. **Run the startup script**
   ```powershell
   .\start-backend.bat
   ```
   
   This will:
   - Create a virtual environment
   - Install dependencies
   - Start the FastAPI server on `http://localhost:8000`

4. **Open Frontend** (in another terminal)
   ```powershell
   cd frontend
   python -m http.server 3000
   ```
   
   Then open: `http://localhost:3000`

---

### **Linux/Mac**

```bash
cd ~/path/to/blockly-arduino
chmod +x start-backend.sh
./start-backend.sh
```

Then in another terminal:
```bash
cd frontend
python3 -m http.server 3000
```

---

## **Connect Your Arduino**

1. **Plug Arduino into USB**
2. **In the IDE:**
   - Click 🔄 to refresh ports
   - Select your COM port
   - Click **Connect**

---

## **Try the Blinking LED Example**

1. Click "Blinking LED" button
2. Click "Generate Code"
3. View generated Arduino C code
4. Click "Upload to Arduino" (requires Arduino IDE installed)
5. Watch your LED blink! 🎉

---

## **Ports Not Showing?**

- **Windows**: Install CH340 driver if using cheap clones
- **Mac/Linux**: Try `ls /dev/tty.usbserial*` in terminal
- Restart Arduino IDE (if running)
- Try different USB cables

---

## **Next: Create Your Own Program**

1. Drag blocks from left panel
2. Configure each block with your settings
3. Click "Generate Code"
4. Copy code to Arduino IDE or upload directly

---

## **Block Categories**

| Category | Blocks |
|----------|--------|
| 🔧 Arduino Setup | pinMode() |
| ⚡ Digital I/O | digitalWrite(), digitalRead() |
| 📊 Analog I/O | analogWrite(), analogRead() |
| ⏱️ Time | delay() |
| 🎛️ Control | if, for loop |
| 💬 Serial | Serial.println() |

**Enjoy! 🚀**
