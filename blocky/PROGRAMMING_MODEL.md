# Advanced Blockly Programming Model - Technical Documentation

## Overview

This document describes the extended programming model for the Blockly-based robotics platform, including variables, functions, and advanced control flow.

---

## Architecture

### Block System
Blocks are organized into type categories:
- **Statement Blocks**: Have previous/next connections (e.g., movement commands, set variable)
- **Expression Blocks**: Have output connections (e.g., arithmetic, variables, comparisons)
- **Top-level Blocks**: Can only appear at the top level (e.g., When Start, Function definitions)

### Code Generation Pipeline
1. **Blockly Workspace** → User arranges visual blocks
2. **Python Generator** → Converts blocks to Python statements/expressions
3. **Validation** → AST-based safety checks
4. **Execution** → Code runs in sandboxed process with robot API access

### Execution Model
```
Blockly Blocks → Python Generator → Validation → Execution
                                         ↓
                                   Robot Commands
                                   (movement, sensors, LEDs)
```

---

## Block Reference

### Events Category

#### "When Start" Block
- **Type**: `robot_when_start`
- **Statement**: Top-level block (typically one per program)
- **Output**: Wraps following blocks in a `main()` function
- **Color**: #5b6ee1 (Blue)

```python
# Generated code wraps blocks in main()
def main():
    # blocks from "When Start"
    
main()
```

---

### Variables Category

#### "Set variable" Block
- **Type**: `robot_set_variable`
- **Statement**: Yes (previous/next connections)
- **Inputs**: VAR (field), VALUE (value input)
- **Color**: #f97316 (Orange)
- **Python**: `variable_name = value`

#### "Change variable" Block
- **Type**: `robot_change_variable`
- **Statement**: Yes
- **Inputs**: VAR (field), DELTA (number input)
- **Color**: #f97316 (Orange)
- **Python**: `variable_name += delta`

#### "Get variable" Block
- **Type**: `robot_get_variable`
- **Expression**: Yes (output connection)
- **Inputs**: VAR (field)
- **Color**: #f97316 (Orange)
- **Python**: `variable_name`

---

### Functions Category

#### "Function" Definition Block
- **Type**: `robot_function_def`
- **Statement**: Top-level (not stackable with other blocks)
- **Inputs**: NAME (text field), BODY (statement input)
- **Color**: #8b5cf6 (Purple)
- **Python**: 
```python
def function_name():
    # function body
```

#### "Call function" Block
- **Type**: `robot_function_call`
- **Statement**: Yes
- **Inputs**: NAME (text field)
- **Color**: #8b5cf6 (Purple)
- **Python**: `function_name()`

---

### Control Flow Category

#### "If/Else" Block
- **Type**: `controls_if`
- **Statement**: Yes
- **Inputs**: IF0 (boolean), DO0 (statement), [optional: ELSE (statement)]
- **Color**: #d97706 (Amber)
- **Python**: 
```python
if condition:
    # do block
[else:
    # else block]
```

#### "Repeat" Block
- **Type**: `controls_repeat_ext`
- **Statement**: Yes
- **Inputs**: TIMES (number), DO (statement)
- **Color**: #d97706 (Amber)
- **Python**: `for _ in range(times):`

#### "Wait" Block
- **Type**: `robot_wait`
- **Statement**: Yes
- **Inputs**: SECONDS (number field)
- **Color**: #d97706 (Amber)
- **Python**: `robot.wait(seconds)`

---

### Operators Category

#### Arithmetic Block
- **Type**: `robot_math_arithmetic`
- **Expression**: Yes
- **Inputs**: A (number), OP (dropdown: +, -, *, /), B (number)
- **Color**: #ec4899 (Pink)
- **Outputs**: Number
- **Python**: `a + b` | `a - b` | `a * b` | `a / b`

#### Comparison Block
- **Type**: `robot_logic_compare`
- **Expression**: Yes
- **Inputs**: A, OP (dropdown: =, ≠, <, ≤, >, ≥), B
- **Color**: #06b6d4 (Cyan)
- **Output**: Boolean
- **Python**: `a == b` | `a != b` | `a < b` etc.

#### Logical AND/OR Block
- **Type**: `robot_logic_operation`
- **Expression**: Yes
- **Inputs**: A (boolean), OP (dropdown: AND/OR), B (boolean)
- **Color**: #06b6d4 (Cyan)
- **Output**: Boolean
- **Python**: `a and b` | `a or b`

#### Logical NOT Block
- **Type**: `robot_logic_not`
- **Expression**: Yes
- **Inputs**: BOOL (boolean)
- **Color**: #06b6d4 (Cyan)
- **Output**: Boolean
- **Python**: `not bool_value`

---

### Values Category

#### Number Block
- **Type**: `robot_number`
- **Expression**: Yes
- **Inputs**: NUM (number field)
- **Color**: #fbbf24 (Yellow)
- **Output**: Number
- **Python**: `10` (or any numeric value)

#### Text Block
- **Type**: `robot_text`
- **Expression**: Yes
- **Inputs**: TEXT (text field)
- **Color**: #fbbf24 (Yellow)
- **Output**: String
- **Python**: `'text'` (escaped quotes)

#### True/False Blocks
- **Type**: `robot_true` / `robot_false`
- **Expression**: Yes
- **Color**: #06b6d4 (Cyan)
- **Output**: Boolean
- **Python**: `True` / `False`

---

### Robot Commands Category

#### Movement Blocks
- **Forward**: `robot_forward` → `robot.forward(distance)`
- **Backward**: `robot_backward` → `robot.backward(distance)`
- **Turn Left**: `robot_turn_left` → `robot.turn_left(angle)`
- **Turn Right**: `robot_turn_right` → `robot.turn_right(angle)`

#### Sensors
- **Get Distance**: `robot_get_distance` → `robot.get_distance()`
  - Returns: Integer distance reading
  - Output type: Number

#### Output
- **LED On**: `robot_led_on` → `robot.led_on()`
- **LED Off**: `robot_led_off` → `robot.led_off()`

---

## Validation & Safety

### AST-Based Validation
All generated code is validated before execution:

1. **Blocked Node Types** (rejected):
   - `Import`, `ImportFrom` - No external modules
   - `Global`, `Nonlocal` - Prevents scope manipulation
   - `Lambda` - No lambda functions
   - `ClassDef` - No class definitions
   - `AsyncFunctionDef` - No async functions
   - `With`, `AsyncWith` - No context managers
   - `Try`, `Raise` - No exception handling
   - `Delete` - No object deletion

2. **Allowed Node Types**:
   - `FunctionDef` - User-defined functions from Blockly
   - `If`, `For`, `While` - Control flow
   - `Assign`, `AugAssign` - Variable assignment
   - `Call` - Function calls (validated)

3. **Call Validation**:
   - Allowed builtins: `abs`, `min`, `max`, `round`, `range`
   - Allowed robot methods: All documented robot API methods
   - User-defined functions: Any functions defined in the code
   - All other calls: Rejected

4. **Naming Restrictions**:
   - No private attributes (starting with `_`)
   - No dunder names (starting with `__`)

---

## Generator Implementation

### Python Code Generator

The `pythonGenerator` from Blockly's Python generator creates Python code from blocks.

#### Key Features:
- **Automatic Indentation**: Handles nested blocks correctly
- **Expression Handling**: Returns `[code, precedence]` pairs
- **Statement Handling**: Returns code strings with newlines
- **Definitions**: Function definitions collected and prepended to output

#### Code Generation Order:
1. Function definitions from blocks
2. Event handler (When Start → main() function)
3. Main execution code

#### Example Flow:
```
Block → generator function → Python code
↓
pythonGenerator.forBlock['robot_set_variable'] 
  → 'var_name = value\n'
↓
pythonGenerator.workspaceToCode()
  → Aggregated Python code
```

---

## Execution Sandbox

### Process Isolation
- Each execution runs in a separate subprocess
- Timeout protection (default: 30 seconds)
- Memory isolation

### Available Globals
```python
{
    "__builtins__": {
        "abs": abs,
        "min": min,
        "max": max,
        "round": round,
        "range": range,
    }
}
```

### Available in Locals
```python
{
    "robot": Robot(),  # Robot instance
    # + any user variables and functions
}
```

### Robot Instance API
```python
robot.forward(distance: float)      # Move forward
robot.backward(distance: float)     # Move backward
robot.turn_left(angle: float)       # Turn left (degrees)
robot.turn_right(angle: float)      # Turn right (degrees)
robot.wait(seconds: float)          # Wait/sleep
robot.get_distance() -> float       # Read distance sensor
robot.led_on()                       # Turn LED on
robot.led_off()                      # Turn LED off
robot.as_log() -> list              # Get execution log
```

---

## Blockly Workspace Configuration

### Toolbox Structure
```
Events
  └─ When Start

Variables
  ├─ Set variable
  ├─ Change variable
  └─ Get variable

Functions
  ├─ Define function
  └─ Call function

Movement
  ├─ Forward
  ├─ Backward
  ├─ Turn Left
  └─ Turn Right

Sensors
  └─ Get Distance

Control Flow
  ├─ If/Else
  ├─ Repeat
  └─ Wait

Operators
  ├─ Arithmetic (+, -, *, /)
  ├─ Compare (=, ≠, <, ≤, >, ≥)
  ├─ Logic (AND, OR, NOT)
  └─ Not

Values
  ├─ Number
  ├─ Text
  ├─ True
  └─ False

Output
  ├─ LED On
  └─ LED Off
```

### Workspace Options
```javascript
{
  toolbox: toolbox,              // Defined categories
  grid: {                        // Grid configuration
    spacing: 24,
    length: 3,
    colour: '#d6dde7',
    snap: true
  },
  trashcan: true,                // Trash/delete area
  renderer: 'zelos',             // Render engine
  zoom: {                        // Zoom controls
    controls: true,
    wheel: true,
    startScale: 0.9,
    maxScale: 1.4,
    minScale: 0.5
  }
}
```

---

## Type System

### Blockly Type Checking
Blocks have input/output type specifications that prevent invalid connections:

- **Number**: Numeric expressions, distances, angles
- **String**: Text values
- **Boolean**: Comparison and logic results
- **Null**: Generic (any type)

### Type Validation at Connection
- Dropdown fields showing only compatible blocks
- Visual feedback when blocks can't connect
- Prevents invalid programs at design time

---

## Limitations & Considerations

1. **Variables**: Global scope within functions (simplified model)
2. **Functions**: No parameters or return values (generated from Blockly blocks)
3. **Error Handling**: Try/catch not supported (safety constraint)
4. **Import**: No external modules (safety constraint)
5. **Async**: No async/await (simplified execution model)
6. **Classes**: No custom classes (safety constraint)

---

## Future Extensions

Possible enhancements:
- Function parameters and return values
- Custom events (sensor triggers, timers)
- Local variable scope
- Error handling blocks
- Data structures (lists, dictionaries)
- Custom block definitions via JavaScript
- Performance monitoring and optimization

