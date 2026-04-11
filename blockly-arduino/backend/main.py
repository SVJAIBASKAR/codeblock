"""FastAPI backend for Blockly-Arduino integration"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from typing import Optional, List
import json
import os

from code_generator import generator
from serial_handler import handler

app = FastAPI(title="Blockly-Arduino API", version="1.0.0")

# Enable CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Request/Response Models
class BlocksRequest(BaseModel):
    blocks: List[dict]


class CodeRequest(BaseModel):
    code: str


class SerialConnectRequest(BaseModel):
    port: str


class StatusResponse(BaseModel):
    success: bool
    message: str
    data: Optional[dict] = None


# ============== API Endpoints ==============

@app.get("/")
async def root():
    """Serve the frontend index.html"""
    frontend_path = os.path.join(os.path.dirname(__file__), '..', 'frontend', 'index.html')
    return FileResponse(os.path.abspath(frontend_path))


@app.get("/projects.html")
async def projects_page():
    """Serve the projects page"""
    frontend_path = os.path.join(os.path.dirname(__file__), '..', 'frontend', 'projects.html')
    return FileResponse(os.path.abspath(frontend_path))


@app.get("/api/ports")
async def get_available_ports():
    """Get list of available serial ports"""
    try:
        ports = handler.get_available_ports()
        return {
            "success": True,
            "ports": ports,
            "message": f"Found {len(ports)} port(s)"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/serial/connect")
async def connect_serial(request: SerialConnectRequest):
    """Connect to Arduino on specified port"""
    try:
        if handler.connect(request.port):
            return {
                "success": True,
                "message": f"Connected to {request.port}",
                "port": request.port
            }
        else:
            raise HTTPException(status_code=400, detail=f"Failed to connect to {request.port}")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/serial/disconnect")
async def disconnect_serial():
    """Disconnect from Arduino"""
    try:
        handler.disconnect()
        return {
            "success": True,
            "message": "Disconnected from Arduino"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/serial/status")
async def get_serial_status():
    """Get serial connection status"""
    return {
        "connected": handler.ser is not None and handler.ser.is_open,
        "port": handler.port
    }


@app.post("/api/generate-code")
async def generate_code(request: BlocksRequest):
    """Generate Arduino C and Python code from Blockly blocks"""
    try:
        blocks_json = {'blocks': request.blocks}
        codes = generator.generate_from_json(blocks_json)
        return {
            "success": True,
            "c_code": codes['c'],
            "python_code": codes['python'],
            "message": "Code generated successfully"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/generate-blink")
async def generate_blink_code(pin: int = 13, interval: int = 1000):
    """Generate blinking LED sketch in both C and Python"""
    try:
        codes = generator.generate_blink_led(pin, interval)
        return {
            "success": True,
            "c_code": codes['c'],
            "python_code": codes['python'],
            "pin": pin,
            "interval": interval
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/serial/send")
async def send_command(request: CodeRequest):
    """Send command to Arduino"""
    try:
        if not handler.ser or not handler.ser.is_open:
            raise HTTPException(status_code=400, detail="Not connected to Arduino")
        
        success = handler.send_command(request.code)
        response = handler.read_response()
        
        return {
            "success": success,
            "response": response,
            "message": "Command sent"
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "serial_connected": handler.ser is not None and handler.ser.is_open
    }


# Mount frontend directory at root LAST so API routes take priority
_frontend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'frontend'))
app.mount("/", StaticFiles(directory=_frontend_dir, html=True), name="frontend")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
