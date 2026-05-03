import type { SimulationCommand } from './types';
import { SIM_SENSORS } from './engine';
import { MELODIES } from './sound';

const ROBOT_PATTERNS: Array<[RegExp, (v: number) => SimulationCommand]> = [
  [/^robot\.forward\(([-\d.]+)\)$/, (d) => ({ name: 'forward', args: { distance: d } })],
  [/^robot\.backward\(([-\d.]+)\)$/, (d) => ({ name: 'backward', args: { distance: d } })],
  [/^robot\.turn_left\(([-\d.]+)\)$/, (a) => ({ name: 'turn_left', args: { angle: a } })],
  [/^robot\.turn_right\(([-\d.]+)\)$/, (a) => ({ name: 'turn_right', args: { angle: a } })],
  [/^robot\.wait\(([-\d.]+)\)$/, (s) => ({ name: 'wait', args: { seconds: s } })],
];

const MAX_COMMANDS = 500;
const MAX_WHILE_ITERS = 20;
const MAX_FOR_ITERS = 500;

interface PLine {
  indent: number;
  text: string;
}

export function parsePythonToSimulationCommands(code: string): SimulationCommand[] {
  const lines: PLine[] = code
    .split('\n')
    .map((l) => ({ indent: l.length - l.trimStart().length, text: l.trim() }))
    .filter((l) => l.text.length > 0 && !l.text.startsWith('#'));

  // Collect all top-level function definitions first
  const functions = new Map<string, PLine[]>();
  collectFunctions(lines, functions);

  const result: SimulationCommand[] = [];
  execLines(lines, 0, functions, result);
  return result;
}

function collectFunctions(lines: PLine[], functions: Map<string, PLine[]>): void {
  let i = 0;
  while (i < lines.length) {
    const defMatch = lines[i].text.match(/^def (\w+)\([^)]*\):/);
    if (defMatch) {
      const indent = lines[i].indent;
      const body: PLine[] = [];
      i++;
      while (i < lines.length && lines[i].indent > indent) {
        body.push(lines[i]);
        i++;
      }
      functions.set(defMatch[1], body);
    } else {
      i++;
    }
  }
}

// Execute an array of PLines starting at index `start`, respecting parent indent.
// Returns the number of lines consumed.
function execLines(
  lines: PLine[],
  start: number,
  functions: Map<string, PLine[]>,
  result: SimulationCommand[],
  parentIndent = -1,
): void {
  let i = start;
  while (i < lines.length && result.length < MAX_COMMANDS) {
    const line = lines[i];
    if (line.indent <= parentIndent) break;

    i += execStatement(lines, i, functions, result);
  }
}

// Execute one statement at lines[idx]. Returns how many lines to advance.
function execStatement(
  lines: PLine[],
  idx: number,
  functions: Map<string, PLine[]>,
  result: SimulationCommand[],
): number {
  if (idx >= lines.length || result.length >= MAX_COMMANDS) return 1;
  const line = lines[idx];

  // Skip def blocks (already collected)
  if (line.text.match(/^def \w+\(/)) {
    let j = idx + 1;
    while (j < lines.length && lines[j].indent > line.indent) j++;
    return j - idx;
  }

  // for <var> in range(<N>):
  const forMatch = line.text.match(/^for \w+ in range\((\d+)\):/);
  if (forMatch) {
    const count = Math.min(parseInt(forMatch[1]), MAX_FOR_ITERS);
    const body = collectBody(lines, idx + 1, line.indent);
    for (let k = 0; k < count && result.length < MAX_COMMANDS; k++) {
      execLines(body, 0, functions, result);
    }
    return 1 + body.length;
  }

  // while True: — run up to MAX_WHILE_ITERS iterations
  if (/^while\s+True\s*:/.test(line.text)) {
    const body = collectBody(lines, idx + 1, line.indent);
    for (let k = 0; k < MAX_WHILE_ITERS && result.length < MAX_COMMANDS; k++) {
      execLines(body, 0, functions, result);
    }
    return 1 + body.length;
  }

  // if <cond>: / else:
  // For sensor conditions (robot.get_distance() OP N), evaluate using the
  // fixed simulation distance so the correct branch is taken.
  if (/^if .+:$/.test(line.text)) {
    const ifBody = collectBody(lines, idx + 1, line.indent);
    const afterIf = idx + 1 + ifBody.length;
    const hasElse =
      afterIf < lines.length &&
      lines[afterIf].indent === line.indent &&
      lines[afterIf].text === 'else:';
    const elseBody = hasElse ? collectBody(lines, afterIf + 1, line.indent) : [];

    // Evaluate any robot.get_<sensor>() condition using mock values.
    // Handles both numeric comparisons (get_ultrasonic() < 10) and
    // boolean checks (get_ir(), get_sound()).
    const sensorNumCond = line.text.match(
      /^if robot\.(get_\w+)\(\)\s*(<=|>=|<|>|==|!=)\s*([-\d.]+)\s*:/,
    );
    const sensorBoolCond = !sensorNumCond && line.text.match(
      /^if robot\.(get_\w+)\(\)\s*:/,
    );
    if (sensorNumCond || sensorBoolCond) {
      const methodName = (sensorNumCond ?? sensorBoolCond)![1];
      const mockValue = SIM_SENSORS[methodName];
      if (mockValue !== undefined) {
        result.push({ name: methodName } as SimulationCommand);
        let condTrue: boolean;
        if (sensorNumCond) {
          const op = sensorNumCond[2];
          const threshold = parseFloat(sensorNumCond[3]);
          const v = Number(mockValue);
          condTrue =
            op === '<'  ? v <  threshold :
            op === '<=' ? v <= threshold :
            op === '>'  ? v >  threshold :
            op === '>=' ? v >= threshold :
            op === '==' ? v === threshold :
            /* !=   */    v !== threshold;
        } else {
          condTrue = Boolean(mockValue);
        }
        if (condTrue) {
          execLines(ifBody, 0, functions, result);
        } else if (hasElse) {
          execLines(elseBody, 0, functions, result);
        }
        return 1 + ifBody.length + (hasElse ? 1 + elseBody.length : 0);
      }
    }
    // Unknown condition — conservatively take the if-branch
    execLines(ifBody, 0, functions, result);

    return 1 + ifBody.length + (hasElse ? 1 + elseBody.length : 0);
  }

  // Function call: name()
  const callMatch = line.text.match(/^(\w+)\(\)$/);
  if (callMatch && functions.has(callMatch[1])) {
    const body = functions.get(callMatch[1])!;
    execLines(body, 0, functions, result);
    return 1;
  }

  // Variable assignment: varName = expr  e.g. dist = robot.get_ultrasonic()
  // Emit any sensor read on the RHS so it appears in the command stream;
  // the variable itself is not stored (condition evaluation stays mock-based).
  const assignMatch = line.text.match(/^[a-zA-Z_]\w*\s*=\s*(.+)$/);
  if (assignMatch) {
    const rhs = assignMatch[1].trim();
    const assignCmd = matchRobotCommand(rhs);
    if (assignCmd) result.push(assignCmd);
    return 1;
  }

  // Robot commands
  const cmd = matchRobotCommand(line.text);
  if (cmd) result.push(cmd);

  return 1;
}

function collectBody(lines: PLine[], start: number, parentIndent: number): PLine[] {
  const body: PLine[] = [];
  let i = start;
  while (i < lines.length && lines[i].indent > parentIndent) {
    body.push(lines[i]);
    i++;
  }
  return body;
}

function matchRobotCommand(text: string): SimulationCommand | null {
  if (text === 'robot.led_on()') return { name: 'led_on' } as SimulationCommand;
  if (text === 'robot.led_off()') return { name: 'led_off' } as SimulationCommand;
  if (text === 'robot.get_distance()') return { name: 'get_distance' } as SimulationCommand;
  if (text === 'robot.get_ultrasonic()') return { name: 'get_ultrasonic' } as SimulationCommand;
  if (text === 'robot.get_ir()') return { name: 'get_ir' } as SimulationCommand;
  if (text === 'robot.get_light()') return { name: 'get_light' } as SimulationCommand;
  if (text === 'robot.get_temperature()') return { name: 'get_temperature' } as SimulationCommand;
  if (text === 'robot.get_sound()') return { name: 'get_sound' } as SimulationCommand;
  if (text === 'robot.stop_sound()') return { name: 'stop_sound' } as SimulationCommand;
  if (text === 'robot.stop()') return { name: 'stop' } as SimulationCommand;
  if (text === 'robot.clear_display()') return { name: 'clear_display' } as SimulationCommand;

  // move_forward(speed) / move_backward(speed)
  let m = text.match(/^robot\.move_forward\(([-\d.]+)\)$/);
  if (m) return { name: 'move_forward', args: { speed: Number(m[1]) } };

  m = text.match(/^robot\.move_backward\(([-\d.]+)\)$/);
  if (m) return { name: 'move_backward', args: { speed: Number(m[1]) } };

  // motor_turn_left(speed) / motor_turn_right(speed)
  m = text.match(/^robot\.motor_turn_left\(([-\d.]+)\)$/);
  if (m) return { name: 'motor_turn_left', args: { speed: Number(m[1]) } };

  m = text.match(/^robot\.motor_turn_right\(([-\d.]+)\)$/);
  if (m) return { name: 'motor_turn_right', args: { speed: Number(m[1]) } };

  // set_servo(angle)
  m = text.match(/^robot\.set_servo\(([-\d.]+)\)$/);
  if (m) return { name: 'set_servo', args: { angle: Number(m[1]) } };

  // set_led_brightness(value)
  m = text.match(/^robot\.set_led_brightness\(([-\d.]+)\)$/);
  if (m) return { name: 'set_led_brightness', args: { value: Number(m[1]) } };

  // set_led_color(r, g, b)
  m = text.match(/^robot\.set_led_color\(([-\d.]+),\s*([-\d.]+),\s*([-\d.]+)\)$/);
  if (m) return { name: 'set_led_color', args: { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]) } };

  // blink_led(times, delay_ms)
  m = text.match(/^robot\.blink_led\(([-\d.]+),\s*([-\d.]+)\)$/);
  if (m) return { name: 'blink_led', args: { times: Number(m[1]), delay_ms: Number(m[2]) } };

  // fade_led(from_val, to_val)
  m = text.match(/^robot\.fade_led\(([-\d.]+),\s*([-\d.]+)\)$/);
  if (m) return { name: 'fade_led', args: { from_val: Number(m[1]), to_val: Number(m[2]) } };

  // play_tone(freq, duration)
  m = text.match(/^robot\.play_tone\(([-\d.]+),\s*([-\d.]+)\)$/);
  if (m) return { name: 'play_tone', args: { freq: Number(m[1]), duration: Number(m[2]) } };

  // play_melody('name')
  m = text.match(/^robot\.play_melody\(['"](\w+)['"]\)$/);
  if (m) {
    const melodyName = m[1];
    const notes = MELODIES[melodyName] ?? [];
    return { name: 'play_melody', args: { name: melodyName, notes } };
  }

  // display(text) — string argument (quoted or unquoted)
  m = text.match(/^robot\.display\((['"]?)(.+)\1\)$/);
  if (m) return { name: 'display', args: { text: m[2] } };

  for (const [pattern, factory] of ROBOT_PATTERNS) {
    const match = text.match(pattern);
    if (match) return factory(Number(match[1]));
  }
  return null;
}
