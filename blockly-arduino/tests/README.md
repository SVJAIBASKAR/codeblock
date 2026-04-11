# Blockly-Arduino Comprehensive Test Suite

This directory contains comprehensive unit and integration tests for the Blockly-Arduino project, organized by backend and frontend components.

## Directory Structure

```
tests/
├── __init__.py                          # Tests package marker
├── backend/                             # Backend tests (Python)
│   ├── __init__.py
│   ├── test_serial_handler.py          # SerialHandler tests
│   ├── test_code_generator.py          # ArduinoCodeGenerator tests
│   └── test_main.py                    # FastAPI endpoints tests
├── frontend/                            # Frontend tests (JavaScript)
│   ├── __init__.py
│   └── test_projectManager.test.js     # ProjectManager tests (Jest)
└── README.md                            # This file
```

## Backend Tests (Python)

All backend tests use Python's `unittest` framework with mocking for external dependencies.

### Prerequisites

```bash
pip install fastapi pytest pytest-cov
```

### Running Backend Tests

**Run all backend tests:**
```bash
cd tests/backend
python -m unittest discover -s . -p 'test_*.py'
```

**Run specific test file:**
```bash
python -m unittest test_serial_handler
python -m unittest test_code_generator
python -m unittest test_main
```

**Run specific test class:**
```bash
python -m unittest test_serial_handler.TestSerialHandler
```

**Run specific test method:**
```bash
python -m unittest test_serial_handler.TestSerialHandler.test_connect_success
```

**Run with verbose output:**
```bash
python -m unittest discover -v
```

**Run with pytest (alternative):**
```bash
pytest tests/backend/ -v
```

**Generate coverage report:**
```bash
pytest tests/backend/ --cov=backend --cov-report=html
```

## Frontend Tests (JavaScript)

Frontend tests use Jest testing framework.

### Prerequisites

```bash
npm install --save-dev jest
# or
yarn add --dev jest
```

### Running Frontend Tests

**Run all frontend tests:**
```bash
npm test
```

**Run specific test file:**
```bash
npm test -- test_projectManager.test.js
```

**Run with coverage:**
```bash
npm test -- --coverage
```

**Run in watch mode:**
```bash
npm test -- --watch
```

**Configure Jest in package.json:**
```json
{
  "jest": {
    "testEnvironment": "jsdom",
    "testMatch": ["**/tests/**/*.test.js"],
    "collectCoverageFrom": ["frontend/**/*.js"],
    "coveragePathIgnorePatterns": ["node_modules"]
  }
}
```

## Test Coverage by Component

### Backend Tests

#### SerialHandler (test_serial_handler.py)
- ✅ `get_available_ports()` - All variants and edge cases
- ✅ `connect()` - Success, failure, multiple connections
- ✅ `disconnect()` - Connected and disconnected states
- ✅ `send_command()` - Success, errors, special characters
- ✅ `read_response()` - Success, empty, timeout, Unicode
- ✅ Integration workflow tests

**Test Classes:**
- `TestSerialHandler` - 22 unit tests
- `TestSerialHandlerIntegration` - 1 integration test

#### ArduinoCodeGenerator (test_code_generator.py)
- ✅ `generate_from_json()` - Empty, valid, multiple blocks
- ✅ Block processing: Delay, Digital Read/Write, Analog Read/Write
- ✅ Serial, conditional, loop, and pin mode blocks
- ✅ Code structure validation (C and Python)
- ✅ Edge cases and error handling
- ✅ Special methods: `generate_blink_led()`

**Test Classes:**
- `TestArduinoCodeGenerator` - 52 unit tests
- `TestCodeGeneratorIntegration` - 2 integration tests

#### FastAPI Endpoints (test_main.py)
- ✅ Root and health check endpoints
- ✅ Serial port listing and management
- ✅ Code generation endpoints
- ✅ Blink LED generation
- ✅ Serial command sending
- ✅ Request validation
- ✅ Error handling and API contracts

**Test Classes:**
- `TestFastAPIEndpoints` - 31 unit tests
- `TestAPIRequestValidation` - 4 validation tests
- `TestAPIIntegration` - 2 integration tests
- `TestAPIErrorHandling` - 3 error tests

### Frontend Tests

#### ProjectManager (test_projectManager.test.js)
- ✅ `createNewProject()` - Various scenarios and defaults
- ✅ `getAllProjects()` - Empty, populated, corrupted storage
- ✅ `getProject()` - Found, not found, multiple projects
- ✅ **`saveProject()` - COMPREHENSIVE COVERAGE** (11 dedicated tests)
  - XML updates
  - Timestamp tracking
  - localStorage persistence
  - Large XML handling
  - Concurrent saves
  - Block comments preservation
- ✅ `deleteProject()` - Removal and current project handling
- ✅ `duplicateProject()` - ID generation, content copying
- ✅ `renameProject()` - Name changes and persistence
- ✅ Current project tracking
- ✅ Block comments (save, retrieve, edge cases)
- ✅ Import/Export functionality
- ✅ Special characters and edge cases
- ✅ Integration workflows

**Test Classes:**
- `ProjectManager - Project Creation Tests` - 58 tests
- `ProjectManager - Integration Tests` - 3 tests

## Special Focus: SAVE Function Testing

The `saveProject()` function has **comprehensive testing coverage** with 11 dedicated unit tests:

1. **XML Update Test** - Verifies XML content is properly saved
2. **Timestamp Test** - Confirms modified timestamp is updated
3. **Persistence Test** - Ensures data remains after save
4. **Large XML Test** - Handles 50KB+ XML content
5. **Description Update Test** - Updates description when provided
6. **Description Preservation Test** - Keeps existing description
7. **Non-existent Project Test** - Returns null for invalid IDs
8. **Block Comments Preservation Test** - Maintains comments during save
9. **Current Project Test** - Sets current project after save
10. **Concurrent Saves Test** - Handles multiple rapid saves
11. **XML Format Validation Test** - Accepts various XML formats

### SAVE Function Integration Tests

- Full workflow test with create, save, rename, duplicate, delete
- Complete project with blocks and comments
- Persistence across manager instances

## Running Tests in CI/CD

### GitHub Actions Example

```yaml
name: Run Tests

on: [push, pull_request]

jobs:
  backend-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-python@v2
        with:
          python-version: 3.9
      - run: pip install -r requirements.txt pytest pytest-cov
      - run: pytest tests/backend/ --cov=backend

  frontend-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
      - run: npm install
      - run: npm test -- --coverage
```

## Test Statistics

- **Total Tests**: 100+ tests
- **Backend Tests**: 60+ Python tests
- **Frontend Tests**: 40+ JavaScript tests
- **Code Coverage Target**: >80%
- **Special Focus Tests**: 11+ SAVE function tests

## Expected Test Results

All tests should pass with output similar to:

```
Backend (Python):
===== test session starts =====
collected 60 items
tests/backend/test_serial_handler.py ............ [20%]
tests/backend/test_code_generator.py .......................... [80%]
tests/backend/test_main.py ......................... [100%]
===== 60 passed in 2.45s =====

Frontend (JavaScript):
PASS  tests/frontend/test_projectManager.test.js
  ProjectManager - Project Creation Tests
    ✓ createNewProject should create a new project with unique ID (5ms)
    ✓ saveProject should persist to localStorage (10ms)
    ... (40+ tests)
  ProjectManager - Integration Tests
    ✓ full workflow: create -> save -> rename -> duplicate -> delete (15ms)

Test Suites: 1 passed, 1 total
Tests:       50 passed, 50 total
```

## Debugging Tests

### Enable logging in tests

Python:
```python
import logging
logging.basicConfig(level=logging.DEBUG)
```

JavaScript:
```javascript
// Add console logs in tests
console.log('Debug info:', variable);
```

### Run single test with debugging

Python:
```bash
python -m pdb -m unittest test_serial_handler.TestSerialHandler.test_connect_success
```

JavaScript:
```bash
npm test -- test_projectManager.test.js --no-coverage --verbose
```

## Contributing Tests

When adding new functions or features:

1. Create corresponding test file in `tests/backend/` or `tests/frontend/`
2. Follow the naming convention: `test_<component>.py` or `<component>.test.js`
3. Organize tests into test classes/suites
4. Include unit tests, integration tests, and edge cases
5. Maintain >80% code coverage
6. Document complex test scenarios

## Troubleshooting

**Import errors (Python):**
- Ensure backend path is added: `sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../../backend'))`

**localStorage not available (JavaScript):**
- Mock is provided in test file, ensure Jest is configured with jsdom environment

**Serial port tests fail:**
- Serial port tests use mocks, no actual hardware needed

**Timeout issues:**
- Increase test timeout: `--timeout 10000` (JavaScript)
- Adjust timeout in unittest fixtures (Python)

## Further Reading

- [unittest Documentation](https://docs.python.org/3/library/unittest.html)
- [Jest Documentation](https://jestjs.io/)
- [FastAPI Testing](https://fastapi.tiangolo.com/advanced/testing-websockets/)
