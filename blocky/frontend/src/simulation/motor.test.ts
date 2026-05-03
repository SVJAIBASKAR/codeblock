import { describe, it, expect, beforeEach } from 'vitest';
import { parsePythonToSimulationCommands } from './parser';

// ---------------------------------------------------------------------------
// Motor & Servo simulation tests
// Covers: parser command recognition and args parsing for all 6 Motion blocks.
// ---------------------------------------------------------------------------

// ── Helper type assertions ────────────────────────────────────────────────────

type AnyCmd = { name: string; args?: Record<string, unknown> };

function cmd0(code: string): AnyCmd {
  const cmds = parsePythonToSimulationCommands(code);
  expect(cmds).toHaveLength(1);
  return cmds[0] as AnyCmd;
}

// ---------------------------------------------------------------------------
// Parser: move_forward
// ---------------------------------------------------------------------------

describe('Parser: move_forward', () => {

  it('recognises robot.move_forward(200)', () => {
    const c = cmd0('robot.move_forward(200)\n');
    expect(c.name).toBe('move_forward');
    expect(c.args?.speed).toBe(200);
  });

  it('parses speed = 0', () => {
    const c = cmd0('robot.move_forward(0)\n');
    expect(c.args?.speed).toBe(0);
  });

  it('parses speed = 255', () => {
    const c = cmd0('robot.move_forward(255)\n');
    expect(c.args?.speed).toBe(255);
  });

  it('parses float speed', () => {
    const c = cmd0('robot.move_forward(128.5)\n');
    expect(c.args?.speed).toBe(128.5);
  });
});

// ---------------------------------------------------------------------------
// Parser: move_backward
// ---------------------------------------------------------------------------

describe('Parser: move_backward', () => {

  it('recognises robot.move_backward(150)', () => {
    const c = cmd0('robot.move_backward(150)\n');
    expect(c.name).toBe('move_backward');
    expect(c.args?.speed).toBe(150);
  });

  it('parses speed = 0', () => {
    const c = cmd0('robot.move_backward(0)\n');
    expect(c.args?.speed).toBe(0);
  });

  it('parses speed = 255', () => {
    const c = cmd0('robot.move_backward(255)\n');
    expect(c.args?.speed).toBe(255);
  });
});

// ---------------------------------------------------------------------------
// Parser: motor_turn_left
// ---------------------------------------------------------------------------

describe('Parser: motor_turn_left', () => {

  it('recognises robot.motor_turn_left(128)', () => {
    const c = cmd0('robot.motor_turn_left(128)\n');
    expect(c.name).toBe('motor_turn_left');
    expect(c.args?.speed).toBe(128);
  });

  it('parses speed = 0', () => {
    const c = cmd0('robot.motor_turn_left(0)\n');
    expect(c.args?.speed).toBe(0);
  });

  it('parses speed = 255', () => {
    const c = cmd0('robot.motor_turn_left(255)\n');
    expect(c.args?.speed).toBe(255);
  });
});

// ---------------------------------------------------------------------------
// Parser: motor_turn_right
// ---------------------------------------------------------------------------

describe('Parser: motor_turn_right', () => {

  it('recognises robot.motor_turn_right(100)', () => {
    const c = cmd0('robot.motor_turn_right(100)\n');
    expect(c.name).toBe('motor_turn_right');
    expect(c.args?.speed).toBe(100);
  });

  it('parses speed = 0', () => {
    const c = cmd0('robot.motor_turn_right(0)\n');
    expect(c.args?.speed).toBe(0);
  });

  it('parses speed = 255', () => {
    const c = cmd0('robot.motor_turn_right(255)\n');
    expect(c.args?.speed).toBe(255);
  });
});

// ---------------------------------------------------------------------------
// Parser: stop
// ---------------------------------------------------------------------------

describe('Parser: stop', () => {

  it('recognises robot.stop()', () => {
    const c = cmd0('robot.stop()\n');
    expect(c.name).toBe('stop');
  });

  it('stop has no args (or empty args)', () => {
    const c = cmd0('robot.stop()\n');
    const args = c.args ?? {};
    expect(Object.keys(args)).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------
// Parser: set_servo
// ---------------------------------------------------------------------------

describe('Parser: set_servo', () => {

  it('recognises robot.set_servo(90)', () => {
    const c = cmd0('robot.set_servo(90)\n');
    expect(c.name).toBe('set_servo');
    expect(c.args?.angle).toBe(90);
  });

  it('parses angle = 0', () => {
    const c = cmd0('robot.set_servo(0)\n');
    expect(c.args?.angle).toBe(0);
  });

  it('parses angle = 180', () => {
    const c = cmd0('robot.set_servo(180)\n');
    expect(c.args?.angle).toBe(180);
  });

  it('parses angle = 45', () => {
    const c = cmd0('robot.set_servo(45)\n');
    expect(c.args?.angle).toBe(45);
  });

  it('parses float angle', () => {
    const c = cmd0('robot.set_servo(90.5)\n');
    expect(c.args?.angle).toBe(90.5);
  });
});

// ---------------------------------------------------------------------------
// Parser: mixed sequences
// ---------------------------------------------------------------------------

describe('Parser: motion sequences', () => {

  it('parses all 6 motion commands in sequence', () => {
    const code = [
      'robot.move_forward(200)',
      'robot.move_backward(100)',
      'robot.motor_turn_left(128)',
      'robot.motor_turn_right(128)',
      'robot.stop()',
      'robot.set_servo(90)',
    ].join('\n') + '\n';

    const cmds = parsePythonToSimulationCommands(code) as AnyCmd[];
    expect(cmds).toHaveLength(6);
    expect(cmds.map(c => c.name)).toEqual([
      'move_forward',
      'move_backward',
      'motor_turn_left',
      'motor_turn_right',
      'stop',
      'set_servo',
    ]);
  });

  it('preserves speeds correctly across multiple commands', () => {
    const code = [
      'robot.move_forward(200)',
      'robot.motor_turn_left(64)',
      'robot.move_backward(128)',
      'robot.motor_turn_right(192)',
    ].join('\n') + '\n';

    const cmds = parsePythonToSimulationCommands(code) as AnyCmd[];
    expect((cmds[0] as any).args.speed).toBe(200);
    expect((cmds[1] as any).args.speed).toBe(64);
    expect((cmds[2] as any).args.speed).toBe(128);
    expect((cmds[3] as any).args.speed).toBe(192);
  });

  it('interleaves motion with movement commands', () => {
    const code = [
      'robot.forward(50)',
      'robot.move_forward(200)',
      'robot.turn_left(90)',
      'robot.motor_turn_left(128)',
      'robot.stop()',
    ].join('\n') + '\n';

    const cmds = parsePythonToSimulationCommands(code) as AnyCmd[];
    const names = cmds.map(c => c.name);
    expect(names).toContain('forward');
    expect(names).toContain('move_forward');
    expect(names).toContain('turn_left');
    expect(names).toContain('motor_turn_left');
    expect(names).toContain('stop');
  });

  it('does not confuse stop with stop_sound', () => {
    const code = 'robot.stop()\nrobot.stop_sound()\n';
    const cmds = parsePythonToSimulationCommands(code) as AnyCmd[];
    expect(cmds).toHaveLength(2);
    expect(cmds[0].name).toBe('stop');
    expect(cmds[1].name).toBe('stop_sound');
  });

  it('does not confuse motor_turn_left with turn_left', () => {
    const code = 'robot.turn_left(90)\nrobot.motor_turn_left(128)\n';
    const cmds = parsePythonToSimulationCommands(code) as AnyCmd[];
    expect(cmds).toHaveLength(2);
    expect(cmds[0].name).toBe('turn_left');
    expect(cmds[1].name).toBe('motor_turn_left');
  });

  it('servo after stop in sequence', () => {
    const code = 'robot.stop()\nrobot.set_servo(45)\n';
    const cmds = parsePythonToSimulationCommands(code) as AnyCmd[];
    expect(cmds).toHaveLength(2);
    expect(cmds[0].name).toBe('stop');
    expect(cmds[1].name).toBe('set_servo');
    expect((cmds[1] as any).args.angle).toBe(45);
  });
});

// ---------------------------------------------------------------------------
// Parser: edge cases
// ---------------------------------------------------------------------------

describe('Parser: motion edge cases', () => {

  it('ignores unknown lines mixed in with motor commands', () => {
    const code = 'x = 1\nrobot.move_forward(100)\ny = 2\n';
    const cmds = parsePythonToSimulationCommands(code) as AnyCmd[];
    expect(cmds.some(c => c.name === 'move_forward')).toBe(true);
  });

  it('parses motor command inside a for loop pattern', () => {
    const code = [
      'for i in range(3):',
      '    robot.move_forward(200)',
      '    robot.stop()',
    ].join('\n') + '\n';
    // Parser uses line-by-line; stripped lines should still be found
    const cmds = parsePythonToSimulationCommands(code) as AnyCmd[];
    const names = cmds.map(c => c.name);
    expect(names).toContain('move_forward');
    expect(names).toContain('stop');
  });
});
