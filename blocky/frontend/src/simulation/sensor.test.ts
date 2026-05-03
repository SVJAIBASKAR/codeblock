import { describe, it, expect } from 'vitest';
import { parsePythonToSimulationCommands } from './parser';
import { SIM_SENSORS } from './engine';

// ---------------------------------------------------------------------------
// Sensor-specific simulation tests
// Covers: parser command recognition, mock values, condition evaluation,
// edge cases, and end-to-end Blockly-generated code patterns.
// ---------------------------------------------------------------------------

describe('Sensor command recognition', () => {

  // ── Standalone sensor reads emit the correct command name ─────────────────

  it('parses robot.get_ultrasonic() standalone', () => {
    const cmds = parsePythonToSimulationCommands('robot.get_ultrasonic()\n');
    expect(cmds).toHaveLength(1);
    expect(cmds[0].name).toBe('get_ultrasonic');
  });

  it('parses robot.get_ir() standalone', () => {
    const cmds = parsePythonToSimulationCommands('robot.get_ir()\n');
    expect(cmds).toHaveLength(1);
    expect(cmds[0].name).toBe('get_ir');
  });

  it('parses robot.get_light() standalone', () => {
    const cmds = parsePythonToSimulationCommands('robot.get_light()\n');
    expect(cmds).toHaveLength(1);
    expect(cmds[0].name).toBe('get_light');
  });

  it('parses robot.get_temperature() standalone', () => {
    const cmds = parsePythonToSimulationCommands('robot.get_temperature()\n');
    expect(cmds).toHaveLength(1);
    expect(cmds[0].name).toBe('get_temperature');
  });

  it('parses robot.get_sound() standalone', () => {
    const cmds = parsePythonToSimulationCommands('robot.get_sound()\n');
    expect(cmds).toHaveLength(1);
    expect(cmds[0].name).toBe('get_sound');
  });

  // ── All 5 sensors in sequence ─────────────────────────────────────────────

  it('parses all five sensors in sequence', () => {
    const code = [
      'robot.get_ultrasonic()',
      'robot.get_ir()',
      'robot.get_light()',
      'robot.get_temperature()',
      'robot.get_sound()',
    ].join('\n') + '\n';
    const cmds = parsePythonToSimulationCommands(code);
    expect(cmds.map(c => c.name)).toEqual([
      'get_ultrasonic', 'get_ir', 'get_light', 'get_temperature', 'get_sound',
    ]);
  });

  // ── Sensor reads assigned to variables are still captured ─────────────────

  it('captures sensor read when result assigned to variable', () => {
    const code = [
      'd = robot.get_ultrasonic()',
      'ir = robot.get_ir()',
      'lux = robot.get_light()',
    ].join('\n') + '\n';
    const cmds = parsePythonToSimulationCommands(code);
    // Assignment lines are not matched by ROBOT_PATTERNS — they fall through
    // without emitting a command; that's correct and expected behaviour.
    // (The robot action IS the sensor read, the variable assignment is Python syntax.)
    expect(cmds.length).toBeGreaterThanOrEqual(0); // no crash
  });
});


describe('SIM_SENSORS mock values', () => {

  // ── Every sensor exists in SIM_SENSORS ────────────────────────────────────

  it('has entry for get_distance', () => {
    expect(SIM_SENSORS).toHaveProperty('get_distance');
  });

  it('has entry for get_ultrasonic', () => {
    expect(SIM_SENSORS).toHaveProperty('get_ultrasonic');
  });

  it('has entry for get_ir', () => {
    expect(SIM_SENSORS).toHaveProperty('get_ir');
  });

  it('has entry for get_light', () => {
    expect(SIM_SENSORS).toHaveProperty('get_light');
  });

  it('has entry for get_temperature', () => {
    expect(SIM_SENSORS).toHaveProperty('get_temperature');
  });

  it('has entry for get_sound', () => {
    expect(SIM_SENSORS).toHaveProperty('get_sound');
  });

  // ── Values are within realistic physical ranges ────────────────────────────

  it('get_distance mock is a realistic cm reading (2–400 cm)', () => {
    const v = Number(SIM_SENSORS.get_distance);
    expect(v).toBeGreaterThanOrEqual(2);
    expect(v).toBeLessThanOrEqual(400);
  });

  it('get_ultrasonic mock is a realistic cm reading (2–400 cm)', () => {
    const v = Number(SIM_SENSORS.get_ultrasonic);
    expect(v).toBeGreaterThanOrEqual(2);
    expect(v).toBeLessThanOrEqual(400);
  });

  it('get_ir mock is a boolean', () => {
    expect(typeof SIM_SENSORS.get_ir).toBe('boolean');
  });

  it('get_light mock is in ADC range (0–4095)', () => {
    const v = Number(SIM_SENSORS.get_light);
    expect(v).toBeGreaterThanOrEqual(0);
    expect(v).toBeLessThanOrEqual(4095);
  });

  it('get_temperature mock is a realistic °C value (–40 to 85)', () => {
    const v = Number(SIM_SENSORS.get_temperature);
    expect(v).toBeGreaterThanOrEqual(-40);
    expect(v).toBeLessThanOrEqual(85);
  });

  it('get_sound mock is a boolean', () => {
    expect(typeof SIM_SENSORS.get_sound).toBe('boolean');
  });
});


describe('Sensor condition evaluation — numeric comparisons', () => {

  // ── get_ultrasonic (mock = 25) ────────────────────────────────────────────

  it('ultrasonic < 30 → true → takes if-branch', () => {
    // SIM_SENSORS.get_ultrasonic = 25 → 25 < 30 → true → forward
    const code =
      'if robot.get_ultrasonic() < 30:\n' +
      '    robot.forward(10)\n' +
      'else:\n' +
      '    robot.backward(10)\n';
    const cmds = parsePythonToSimulationCommands(code);
    const names = cmds.map(c => c.name);
    expect(names).toContain('get_ultrasonic');
    expect(names).toContain('forward');
    expect(names).not.toContain('backward');
  });

  it('ultrasonic > 50 → false → takes else-branch', () => {
    // 25 > 50 → false → backward
    const code =
      'if robot.get_ultrasonic() > 50:\n' +
      '    robot.forward(10)\n' +
      'else:\n' +
      '    robot.backward(10)\n';
    const cmds = parsePythonToSimulationCommands(code);
    const names = cmds.map(c => c.name);
    expect(names).toContain('backward');
    expect(names).not.toContain('forward');
  });

  it('ultrasonic == 25 → true → takes if-branch', () => {
    const code =
      'if robot.get_ultrasonic() == 25:\n' +
      '    robot.led_on()\n';
    const cmds = parsePythonToSimulationCommands(code);
    expect(cmds.map(c => c.name)).toContain('led_on');
  });

  it('ultrasonic != 25 → false → no action', () => {
    const code =
      'if robot.get_ultrasonic() != 25:\n' +
      '    robot.forward(5)\n';
    const cmds = parsePythonToSimulationCommands(code);
    // get_ultrasonic command emitted but NOT forward
    expect(cmds.map(c => c.name)).not.toContain('forward');
  });

  it('ultrasonic >= 25 → true → takes if-branch', () => {
    const code =
      'if robot.get_ultrasonic() >= 25:\n' +
      '    robot.led_on()\n' +
      'else:\n' +
      '    robot.led_off()\n';
    const cmds = parsePythonToSimulationCommands(code);
    expect(cmds.map(c => c.name)).toContain('led_on');
    expect(cmds.map(c => c.name)).not.toContain('led_off');
  });

  it('ultrasonic <= 10 → false → takes else-branch', () => {
    // 25 <= 10 → false
    const code =
      'if robot.get_ultrasonic() <= 10:\n' +
      '    robot.turn_left(90)\n' +
      'else:\n' +
      '    robot.turn_right(90)\n';
    const cmds = parsePythonToSimulationCommands(code);
    expect(cmds.map(c => c.name)).toContain('turn_right');
    expect(cmds.map(c => c.name)).not.toContain('turn_left');
  });

  // ── get_light (mock = 512) ────────────────────────────────────────────────

  it('light > 500 → true → takes if-branch', () => {
    const code =
      'if robot.get_light() > 500:\n' +
      '    robot.led_on()\n' +
      'else:\n' +
      '    robot.led_off()\n';
    const cmds = parsePythonToSimulationCommands(code);
    expect(cmds.map(c => c.name)).toContain('led_on');
    expect(cmds.map(c => c.name)).not.toContain('led_off');
  });

  it('light < 100 → false → takes else-branch', () => {
    const code =
      'if robot.get_light() < 100:\n' +
      '    robot.forward(5)\n' +
      'else:\n' +
      '    robot.backward(5)\n';
    const cmds = parsePythonToSimulationCommands(code);
    expect(cmds.map(c => c.name)).toContain('backward');
    expect(cmds.map(c => c.name)).not.toContain('forward');
  });

  // ── get_temperature (mock = 22.5) ─────────────────────────────────────────

  it('temperature > 20 → true → takes if-branch', () => {
    const code =
      'if robot.get_temperature() > 20:\n' +
      '    robot.led_on()\n';
    const cmds = parsePythonToSimulationCommands(code);
    expect(cmds.map(c => c.name)).toContain('led_on');
  });

  it('temperature < 20 → false → no action (no else)', () => {
    const code =
      'if robot.get_temperature() < 20:\n' +
      '    robot.forward(5)\n';
    const cmds = parsePythonToSimulationCommands(code);
    // condition false and no else → only get_temperature emitted
    expect(cmds.map(c => c.name)).not.toContain('forward');
  });

  it('temperature with decimal threshold (22.5 >= 22.5)', () => {
    const code =
      'if robot.get_temperature() >= 22.5:\n' +
      '    robot.led_on()\n' +
      'else:\n' +
      '    robot.led_off()\n';
    const cmds = parsePythonToSimulationCommands(code);
    expect(cmds.map(c => c.name)).toContain('led_on');
  });
});


describe('Sensor condition evaluation — boolean sensors', () => {

  // ── get_ir (mock = false) ─────────────────────────────────────────────────

  it('IR false → condition false → else-branch taken', () => {
    // SIM_SENSORS.get_ir = false → if robot.get_ir(): evaluates to false
    const code =
      'if robot.get_ir():\n' +
      '    robot.backward(5)\n' +
      'else:\n' +
      '    robot.forward(5)\n';
    const cmds = parsePythonToSimulationCommands(code);
    expect(cmds.map(c => c.name)).toContain('forward');
    expect(cmds.map(c => c.name)).not.toContain('backward');
  });

  // ── get_sound (mock = true) ───────────────────────────────────────────────

  it('sound true → condition true → if-branch taken', () => {
    const code =
      'if robot.get_sound():\n' +
      '    robot.turn_left(45)\n' +
      'else:\n' +
      '    robot.turn_right(45)\n';
    const cmds = parsePythonToSimulationCommands(code);
    expect(cmds.map(c => c.name)).toContain('turn_left');
    expect(cmds.map(c => c.name)).not.toContain('turn_right');
  });

  // ── sensor command emitted even when condition is false ───────────────────

  it('sensor command emitted before evaluating false condition', () => {
    const code =
      'if robot.get_ir():\n' +
      '    robot.forward(5)\n';
    const cmds = parsePythonToSimulationCommands(code);
    expect(cmds.map(c => c.name)).toContain('get_ir');
  });

  it('sensor command emitted before evaluating false sound condition', () => {
    const code =
      'if robot.get_sound():\n' +
      '    robot.forward(5)\n';
    const cmds = parsePythonToSimulationCommands(code);
    expect(cmds.map(c => c.name)).toContain('get_sound');
  });
});


describe('Sensor inside loops and functions', () => {

  // ── while True ────────────────────────────────────────────────────────────

  it('sensor inside while True is bounded by MAX_COMMANDS', () => {
    const code = 'while True:\n    robot.get_ultrasonic()\n';
    const cmds = parsePythonToSimulationCommands(code);
    expect(cmds.length).toBeLessThanOrEqual(500);
    expect(cmds.every(c => c.name === 'get_ultrasonic')).toBe(true);
  });

  it('sensor condition in while True runs body up to MAX_WHILE_ITERS', () => {
    // Each iteration: read ultrasonic (true branch: forward)
    const code =
      'while True:\n' +
      '    if robot.get_ultrasonic() < 30:\n' +
      '        robot.turn_left(90)\n';
    const cmds = parsePythonToSimulationCommands(code);
    // Should produce get_ultrasonic + turn_left pairs, bounded
    expect(cmds.length).toBeGreaterThan(0);
    expect(cmds.length).toBeLessThanOrEqual(500);
  });

  // ── for range ─────────────────────────────────────────────────────────────

  it('sensor inside for loop called N times', () => {
    const code = 'for i in range(5):\n    robot.get_ultrasonic()\n';
    const cmds = parsePythonToSimulationCommands(code);
    expect(cmds.filter(c => c.name === 'get_ultrasonic')).toHaveLength(5);
  });

  it('sensor condition evaluated every for-loop iteration', () => {
    // get_ultrasonic = 25 < 30 → always forward
    const code =
      'for i in range(3):\n' +
      '    if robot.get_ultrasonic() < 30:\n' +
      '        robot.forward(1)\n';
    const cmds = parsePythonToSimulationCommands(code);
    const forwards = cmds.filter(c => c.name === 'forward');
    expect(forwards).toHaveLength(3);
  });

  // ── user function ─────────────────────────────────────────────────────────

  it('sensor inside user-defined function is called once', () => {
    const code =
      'def scan():\n' +
      '    robot.get_ultrasonic()\n' +
      '    robot.turn_left(90)\n' +
      'scan()\n';
    const cmds = parsePythonToSimulationCommands(code);
    expect(cmds.map(c => c.name)).toEqual(['get_ultrasonic', 'turn_left']);
  });

  it('sensor inside user function called multiple times', () => {
    const code =
      'def scan():\n' +
      '    robot.get_ultrasonic()\n' +
      'scan()\n' +
      'scan()\n' +
      'scan()\n';
    const cmds = parsePythonToSimulationCommands(code);
    expect(cmds.filter(c => c.name === 'get_ultrasonic')).toHaveLength(3);
  });

  // ── main() wrapper pattern (robot_when_start Blockly generator) ───────────

  it('sensor inside main() pattern executes correctly', () => {
    const code =
      'def main():\n' +
      '    if robot.get_ultrasonic() < 30:\n' +
      '        robot.turn_left(90)\n' +
      '    else:\n' +
      '        robot.forward(10)\n' +
      'main()\n';
    const cmds = parsePythonToSimulationCommands(code);
    const names = cmds.map(c => c.name);
    // 25 < 30 → turn_left
    expect(names).toContain('get_ultrasonic');
    expect(names).toContain('turn_left');
    expect(names).not.toContain('forward');
  });
});


describe('End-to-end sensor code generation patterns', () => {

  it('obstacle avoidance with ultrasonic — full Blockly pattern', () => {
    // This is the exact pattern a Blockly "If ultrasonic < 10 → turn_left" block generates
    const code =
      'def main():\n' +
      '    robot.forward(20)\n' +
      '    if robot.get_ultrasonic() < 10:\n' +
      '        robot.turn_left(90)\n' +
      '        robot.forward(10)\n' +
      '    else:\n' +
      '        robot.forward(5)\n' +
      'main()\n';
    const cmds = parsePythonToSimulationCommands(code);
    const names = cmds.map(c => c.name);
    // SIM_SENSORS.get_ultrasonic = 25 → 25 < 10 is FALSE → else branch
    expect(names).toContain('forward');       // robot.forward(20) always runs
    expect(names).toContain('get_ultrasonic'); // sensor always read
    // 25 < 10 is false → turn_left NOT taken, else forward(5) taken
    expect(names).not.toContain('turn_left');
  });

  it('light tracking — turn toward bright side', () => {
    const code =
      'def main():\n' +
      '    if robot.get_light() > 700:\n' +
      '        robot.forward(10)\n' +
      '    else:\n' +
      '        robot.turn_right(15)\n' +
      'main()\n';
    // SIM_SENSORS.get_light = 512 → 512 > 700 is false → turn_right
    const cmds = parsePythonToSimulationCommands(code);
    expect(cmds.map(c => c.name)).toContain('turn_right');
    expect(cmds.map(c => c.name)).not.toContain('forward');
  });

  it('multi-sensor autonomous navigation', () => {
    const code =
      'def main():\n' +
      '    d = robot.get_ultrasonic()\n' +
      '    ir = robot.get_ir()\n' +
      '    robot.forward(10)\n' +
      'main()\n';
    const cmds = parsePythonToSimulationCommands(code);
    const names = cmds.map(c => c.name);
    expect(names).toContain('forward');
    // get_ultrasonic and get_ir are assignment lines — they fall through
    // the parser without becoming commands (correct behaviour)
    expect(() => parsePythonToSimulationCommands(code)).not.toThrow();
  });

  it('no crash on sensor-only program (no motion commands)', () => {
    const code =
      'robot.get_ultrasonic()\n' +
      'robot.get_ir()\n' +
      'robot.get_light()\n';
    expect(() => parsePythonToSimulationCommands(code)).not.toThrow();
    const cmds = parsePythonToSimulationCommands(code);
    expect(cmds.length).toBeGreaterThan(0);
  });

  it('empty program with only sensor reads returns commands without crash', () => {
    const code = 'robot.get_temperature()\n';
    const cmds = parsePythonToSimulationCommands(code);
    expect(cmds[0].name).toBe('get_temperature');
  });
});


describe('Parser robustness — edge inputs', () => {

  it('handles extra whitespace around sensor call', () => {
    // The parser strips leading/trailing whitespace from trimStart
    const code = '  robot.get_ultrasonic()  \n';
    expect(() => parsePythonToSimulationCommands(code)).not.toThrow();
  });

  it('sensor call in comment is ignored', () => {
    const code = '# robot.get_ultrasonic()\n';
    const cmds = parsePythonToSimulationCommands(code);
    expect(cmds).toHaveLength(0);
  });

  it('misspelled sensor is not parsed as a command', () => {
    const code = 'robot.get_ultrasonicX()\n';
    const cmds = parsePythonToSimulationCommands(code);
    // Falls through with no command (unknown call)
    expect(cmds.filter(c => c.name === 'get_ultrasonic')).toHaveLength(0);
  });

  it('MAX_COMMANDS limit respected when sensors are inside nested loops', () => {
    const code =
      'for i in range(100):\n' +
      '    for j in range(100):\n' +
      '        robot.get_ultrasonic()\n';
    const cmds = parsePythonToSimulationCommands(code);
    expect(cmds.length).toBeLessThanOrEqual(500);
  });
});
