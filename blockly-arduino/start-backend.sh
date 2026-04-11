#!/bin/bash
# Quick startup script for Blockly-Arduino IDE (Linux/Mac)

echo ""
echo "=================================="
echo "Blockly Arduino IDE - Startup"
echo "=================================="
echo ""

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    echo "ERROR: Python 3 is not installed"
    echo "Please install Python from https://www.python.org/downloads/"
    exit 1
fi

# Create venv if it doesn't exist
if [ ! -d "venv" ]; then
    echo "Creating virtual environment..."
    python3 -m venv venv
    source venv/bin/activate
    echo "Installing dependencies..."
    pip install -r requirements.txt
else
    echo "Activating virtual environment..."
    source venv/bin/activate
fi

# Start backend
echo ""
echo "Starting FastAPI backend on http://127.0.0.1:8000..."
echo ""
cd backend
python main.py
