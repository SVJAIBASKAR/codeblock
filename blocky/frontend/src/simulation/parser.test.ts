import { describe, it, expect, beforeEach } from 'vitest';
import { parsePythonToSimulationCommands } from './parser';

// ---------------------------------------------------------------------------
// Simulation parser unit tests
// ---------------------------------------------------------------------------

describe('parsePythonToSimulationCommands', () => {

  // ── Basic robot commands ──────────────────────────────────────────────────

  it('parses robot.forward', () => {
    const cmds = parsePythonToSimulationCommands('robot.forward(10)\n');
    expect(cmds).toEqual([{ name: 'forward', args: { distance: 10 } }]);
  });

  it('parses robot.backward', () => {
    const cmds = parsePythonToSimulationCommands('robot.backward(5.5)\n');
    expect(cmds).toEqual([{ name: 'backward', args: { distance: 5.5 } }]);
  });

  it('parses robot.turn_left', () => {
    const cmds = parsePythonToSimulationCommands('robot.turn_left(90)\n');
    expect(cmds).toEqual([{ name: 'turn_left', args: { angle: 90 } }]);
  });

  it('parses robot.turn_right', () => {
    const cmds = parsePythonToSimulationCommands('robot.turn_right(180)\n');
    expect(cmds).toEqual([{ name: 'turn_right', args: { angle: 180 } }]);
  });

  it('parses robot.led_on and robot.led_off', () => {
    const code = 'robot.led_on()\nrobot.led_off()\n';
    const cmds = parsePythonToSimulationCommands(code);
    expect(cmds.map(c => c.name)).toEqual(['led_on', 'led_off']);
  });

  it('parses robot.wait', () => {
    const cmds = parsePythonToSimulationCommands('robot.wait(2)\n');
    expect(cmds).toEqual([{ name: 'wait', args: { seconds: 2 } }]);
  });

  it('parses robot.get_distance', () => {
    const cmds = parsePythonToSimulationCommands('robot.get_distance()\n');
    expect(cmds[0].name).toBe('get_distance');
  });

  // ── Empty workspace ───────────────────────────────────────────────────────

  it('returns empty array for empty code', () => {
    expect(parsePythonToSimulationCommands('')).toEqual([]);
  });

  it('returns empty array for comment-only code', () => {
    expect(parsePythonToSimulationCommands('# nothing\n')).toEqual([]);
  });

  it('returns empty array for pass-only code', () => {
    expect(parsePythonToSimulationCommands('pass\n')).toEqual([]);
  });

  // ── for range loop ────────────────────────────────────────────────────────

  it('expands for range(3)', () => {
    const code = 'for i in range(3):\n    robot.forward(1)\n';
    const cmds = parsePythonToSimulationCommands(code);
    expect(cmds).toHaveLength(3);
    expect(cmds.every(c => c.name === 'forward')).toBe(true);
  });

  it('caps for range at MAX_FOR_ITERS (500)', () => {
    const code = 'for i in range(9999):\n    robot.forward(1)\n';
    const cmds = parsePythonToSimulationCommands(code);
    expect(cmds.length).toBeLessThanOrEqual(500);
  });

  it('handles nested for loops', () => {
    const code =
      'for i in range(2):\n' +
      '    for j in range(3):\n' +
      '        robot.forward(1)\n';
    const cmds = parsePythonToSimulationCommands(code);
    expect(cmds).toHaveLength(6);
  });

  // ── while True ───────────────────────────────────────────────────────────

  it('limits while True to MAX_WHILE_ITERS iterations', () => {
    const code = 'while True:\n    robot.forward(1)\n';
    const cmds = parsePythonToSimulationCommands(code);
    expect(cmds.length).toBeLessThanOrEqual(500); // MAX_COMMANDS guard
    expect(cmds[0].name).toBe('forward');
  });

  // ── User functions ────────────────────────────────────────────────────────

  it('executes user-defined function body on call', () => {
    const code =
      'def spin():\n' +
      '    robot.turn_right(360)\n' +
      'spin()\n';
    const cmds = parsePythonToSimulationCommands(code);
    expect(cmds).toEqual([{ name: 'turn_right', args: { angle: 360 } }]);
  });

  it('does not execute function body without call', () => {
    const code = 'def spin():\n    robot.forward(5)\n';
    const cmds = parsePythonToSimulationCommands(code);
    expect(cmds).toHaveLength(0);
  });

  // ── if / else ─────────────────────────────────────────────────────────────

  it('takes if-branch when condition is unknown (conservative)', () => {
    const code =
      'if some_var > 5:\n' +
      '    robot.forward(10)\n' +
      'else:\n' +
      '    robot.backward(10)\n';
    const cmds = parsePythonToSimulationCommands(code);
    // Conservative: takes if-branch
    expect(cmds[0].name).toBe('forward');
  });

  it('evaluates get_distance condition with SIM_DISTANCE=10', () => {
    // SIM_DISTANCE is 10; threshold 15 → 10 < 15 is true → forward taken
    const code =
      'if robot.get_distance() < 15:\n' +
      '    robot.forward(5)\n' +
      'else:\n' +
      '    robot.backward(5)\n';
    const cmds = parsePythonToSimulationCommands(code);
    const names = cmds.map(c => c.name);
    expect(names).toContain('get_distance');
    expect(names).toContain('forward');
    expect(names).not.toContain('backward');
  });

  it('takes else branch when get_distance condition is false', () => {
    // distance=10, threshold=5 → 10 < 5 is false → else taken
    const code =
      'if robot.get_distance() < 5:\n' +
      '    robot.forward(5)\n' +
      'else:\n' +
      '    robot.backward(5)\n';
    const cmds = parsePythonToSimulationCommands(code);
    const names = cmds.map(c => c.name);
    expect(names).toContain('backward');
    expect(names).not.toContain('forward');
  });

  // ── def inside wrapper (main pattern) ────────────────────────────────────

  it('handles the main() pattern generated by robot_when_start', () => {
    const code =
      'def main():\n' +
      '    robot.forward(10)\n' +
      '    robot.turn_left(90)\n' +
      'main()\n';
    const cmds = parsePythonToSimulationCommands(code);
    expect(cmds).toHaveLength(2);
    expect(cmds[0].name).toBe('forward');
    expect(cmds[1].name).toBe('turn_left');
  });

  // ── MAX_COMMANDS guard ────────────────────────────────────────────────────

  it('never exceeds MAX_COMMANDS (500)', () => {
    // 500 forward calls
    const lines = Array.from({ length: 600 }, () => 'robot.forward(1)').join('\n');
    const cmds = parsePythonToSimulationCommands(lines);
    expect(cmds.length).toBeLessThanOrEqual(500);
  });

  // ── Negative / edge values ────────────────────────────────────────────────

  it('parses negative distance', () => {
    const cmds = parsePythonToSimulationCommands('robot.forward(-5)\n');
    expect(cmds[0]).toEqual({ name: 'forward', args: { distance: -5 } });
  });

  it('parses decimal value', () => {
    const cmds = parsePythonToSimulationCommands('robot.turn_left(22.5)\n');
    expect(cmds[0]).toEqual({ name: 'turn_left', args: { angle: 22.5 } });
  });
});
