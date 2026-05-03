# 🚀 Local Setup Guide - Robotics Blockly Platform

Complete step-by-step instructions to run the project locally.

---

## Prerequisites

### Required Software
- **Python 3.8+** - [Download](https://www.python.org/downloads/)
- **Node.js 16+** - [Download](https://nodejs.org/)
- **npm** (comes with Node.js)
- **Git** (optional, for version control)

### System Requirements
- **OS:** Windows, macOS, or Linux
- **RAM:** 4GB minimum
- **Storage:** 2GB for dependencies

---

## Quick Start (5 minutes)

### Step 1: Open Two Terminals

Open your project in VS Code. You'll need **2 terminal windows** - one for backend, one for frontend.

### Step 2: Terminal 1 - Start Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate  # Windows
# or: source .venv/bin/activate  # macOS/Linux

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

**Expected output:**
```
INFO:     Uvicorn running on http://127.0.0.1:8000
INFO:     Application startup complete
```

✅ Backend is now running at `http://localhost:8000`

### Step 3: Terminal 2 - Start Frontend

In a **new terminal window**:

```bash
cd frontend
npm install
npm run dev
```

**Expected output:**
```
  VITE v5.4.11  ready in 245 ms

  ➜  Local:   http://localhost:5173/
  ➜  press h to show help
```

✅ Frontend is now running at `http://localhost:5173`

### Step 4: Open in Browser

Click on `http://localhost:5173/` or open it in your browser.

✅ **You're ready to go!** The platform is now running locally.

---

## Detailed Setup Instructions

### Backend Setup (Python)

#### 1. Navigate to Backend Directory
```bash
cd backend
```

#### 2. Create Python Virtual Environment
```bash
# Windows
python -m venv .venv

# macOS/Linux
python3 -m venv .venv
```

#### 3. Activate Virtual Environment
```bash
# Windows
.venv\Scripts\activate

# macOS/Linux
source .venv/bin/activate
```

You should see `(.venv)` at the start of your terminal prompt.

#### 4. Install Dependencies
```bash
pip install -r requirements.txt
```

This installs:
- **fastapi** - Web framework
- **uvicorn** - ASGI server
- **pydantic** - Data validation
- **pyserial** - Arduino support (optional)
- **pytest** - Testing framework

#### 5. Run Backend Server
```bash
uvicorn app.main:app --reload --port 8000
```

**Options:**
- `--reload` - Auto-restart on file changes
- `--port 8000` - Run on port 8000 (default)
- `--host 0.0.0.0` - Listen on all interfaces

**Verify it's working:**
- Open `http://localhost:8000/docs` in your browser
- You should see the interactive API documentation (Swagger UI)

---

### Frontend Setup (React + Vite)

#### 1. Navigate to Frontend Directory
```bash
cd frontend
```

#### 2. Install Dependencies
```bash
npm install
```

This installs:
- **react** - UI library
- **react-dom** - React DOM rendering
- **blockly** - Block programming library
- **vite** - Build tool
- **typescript** - Type safety

#### 3. Start Development Server
```bash
npm run dev
```

**Verify it's working:**
- Terminal shows: `http://localhost:5173/`
- Open that URL in your browser
- You should see the Blockly editor interface

---

## Verify Everything Works

### ✅ Backend Check
```bash
# In Terminal 1 (Backend)
# Should see:
# INFO:     Uvicorn running on http://127.0.0.1:8000
# INFO:     Application startup complete
```

Test the API:
```bash
# In a new terminal
curl http://localhost:8000/docs
```

### ✅ Frontend Check
```bash
# In Terminal 2 (Frontend)
# Should see:
# ➜  Local:   http://localhost:5173/
```

Open `http://localhost:5173/` in browser and you should see:
- Blockly editor on the left
- Code panel on the right
- Simulation panel below
- Project controls at top

### ✅ Connection Check
1. Open `http://localhost:5173/` in your browser
2. Create a simple program (e.g., move forward)
3. Click "Run" or "Simulate"
4. You should see the robot move in the simulation panel

---

## Available Commands

### Backend Commands

```bash
# Run with hot reload (development)
uvicorn app.main:app --reload --port 8000

# Run without hot reload (production)
uvicorn app.main:app --port 8000

# Run tests
pytest

# Run specific test
pytest tests/test_robot.py -v

# Run tests with coverage
pytest --cov=app tests/
```

### Frontend Commands

```bash
# Start development server
npm run dev

# Build for production
npm run build

# Preview production build locally
npm run preview

# Run tests
npm test

# Run tests in watch mode
npm run test:watch
```

---

## Project Structure

```
blocky/
├── backend/
│   ├── .venv/                 # Virtual environment (created)
│   ├── requirements.txt       # Python dependencies
│   ├── app/
│   │   ├── main.py           # FastAPI app entry point
│   │   ├── robot.py          # Robot abstraction layer
│   │   ├── executor.py       # Code executor
│   │   ├── config.py         # Configuration
│   │   ├── schemas.py        # Pydantic models
│   │   ├── routes/
│   │   │   ├── execution.py  # /execute endpoint
│   │   │   └── projects.py   # /projects endpoints
│   │   ├── services/
│   │   │   └── project_store.py # Project persistence
│   │   └── hal/              # Hardware abstraction
│   └── tests/                # Test suite
│
├── frontend/
│   ├── node_modules/         # npm packages (created)
│   ├── package.json          # npm dependencies
│   ├── tsconfig.json         # TypeScript config
│   ├── vite.config.ts        # Vite config
│   ├── index.html            # Entry HTML file
│   └── src/
│       ├── App.tsx           # Main app component
│       ├── main.tsx          # Entry point
│       ├── components/       # React components
│       ├── blocks/           # Custom Blockly blocks
│       ├── simulation/       # Browser simulator
│       └── services/         # API communication
│
└── firmware/                 # Arduino firmware (optional)
    ├── arduino/
    │   └── robot_firmware/
    │       └── robot_firmware.ino
    └── esp32/
        └── robot_esp32/
            └── robot_esp32.ino
```

---

## Environment Configuration

### Backend Configuration
Edit `backend/app/config.py` to customize:
- API host and port
- CORS settings
- Project storage location
- Execution timeouts

### Frontend Configuration
Edit `frontend/vite.config.ts` to customize:
- Vite server settings
- Build output directory
- API proxy settings (if needed)

### API Connection
By default:
- **Frontend** expects backend at `http://localhost:8000`
- If you change the port, update `frontend/src/services/api.ts` line:
  ```typescript
  const API_BASE = 'http://localhost:8000';
  ```

---

## Troubleshooting

### Backend Issues

**Problem: "Port 8000 already in use"**
```bash
# Use a different port
uvicorn app.main:app --reload --port 8001

# Then update frontend API URL to http://localhost:8001
```

**Problem: "ModuleNotFoundError: No module named 'fastapi'"**
```bash
# Make sure virtual environment is activated
.venv\Scripts\activate  # Windows
source .venv/bin/activate  # macOS/Linux

# Reinstall dependencies
pip install -r requirements.txt
```

**Problem: Python not found**
```bash
# Use python3 instead on macOS/Linux
python3 -m venv .venv
python3 -m pip install -r requirements.txt
```

### Frontend Issues

**Problem: "npm: command not found"**
- Install Node.js from https://nodejs.org/
- Close and reopen terminal after installation

**Problem: "React not found" / vite build errors**
```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install
npm run dev
```

**Problem: "Cannot connect to backend"**
- Verify backend is running: `http://localhost:8000/docs` should load
- Check that frontend API URL matches backend URL
- Check browser console for CORS errors

### Connection Issues

**Problem: "Failed to fetch from API"**

Check:
1. Backend is running on `http://localhost:8000`
2. Frontend can reach backend URL
3. No CORS errors in browser console
4. Firewall isn't blocking port 8000

**Solution:**
```bash
# Test backend directly
curl http://localhost:8000/docs

# If it works, restart frontend
npm run dev
```

---

## Development Workflow

### File Editing

**Backend changes:**
- Files in `backend/app/` auto-reload with `--reload` flag
- Changes to routes, robot logic, etc. are reflected immediately

**Frontend changes:**
- Files in `frontend/src/` hot-reload automatically
- Browser updates in real-time as you edit

### Testing

**Run backend tests:**
```bash
cd backend
pytest
```

**Run frontend tests:**
```bash
cd frontend
npm test
```

### Debugging

**Backend debugging:**
```bash
# Check logs in terminal running uvicorn
# Go to http://localhost:8000/docs for API docs
```

**Frontend debugging:**
- Open browser DevTools (F12 or right-click → Inspect)
- Check Console for errors
- Network tab to see API requests

---

## Performance Tips

### Backend
- Backend auto-reloads only in development
- For production, remove `--reload`:
  ```bash
  uvicorn app.main:app --port 8000
  ```

### Frontend
- Vite provides instant HMR (Hot Module Replacement)
- Production build is optimized:
  ```bash
  npm run build
  ```
- Build output is in `frontend/dist/`

---

## Next Steps

### 1. Create Your First Program
1. Open `http://localhost:5173/`
2. Drag blocks from left panel
3. Click "Run" to execute
4. See results in simulation panel

### 2. Explore the Code
- **Blocks:** `frontend/src/blocks/roboticsBlocks.ts`
- **Simulator:** `frontend/src/simulation/engine.ts`
- **Robot:** `backend/app/robot.py`
- **Executor:** `backend/app/executor.py`

### 3. Try the Examples
Check `EXAMPLES.md` for:
- Sample programs
- Block usage guide
- Simulation examples

### 4. Run Tests
```bash
# Backend E2E tests
cd backend
python test_e2e_complete.py

# Frontend tests
cd frontend
npm test
```

---

## Hardware Integration (Optional)

To use with real Arduino:

1. **Upload firmware:**
   - Open `firmware/arduino/robot_firmware/robot_firmware.ino`
   - Upload to Arduino via Arduino IDE

2. **Update backend config:**
   - Edit `backend/app/config.py`
   - Set connection port (COM3, /dev/ttyUSB0, etc.)

3. **See:** `HARDWARE_TESTING_GUIDE.md` for detailed instructions

---

## Additional Resources

- **API Docs:** `http://localhost:8000/docs` (when backend running)
- **Blockly Docs:** https://developers.google.com/blockly
- **React Docs:** https://react.dev/
- **FastAPI Docs:** https://fastapi.tiangolo.com/
- **Vite Docs:** https://vitejs.dev/

---

## Summary

```bash
# Terminal 1 - Backend
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# Terminal 2 - Frontend
cd frontend
npm install
npm run dev

# Then open browser to http://localhost:5173/
```

**Status: ✅ Ready to develop!**

---

**Last Updated:** 2024
**Platform:** Windows / macOS / Linux
**Python Version:** 3.8+
**Node Version:** 16+
