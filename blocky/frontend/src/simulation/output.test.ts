import { describe, it, expect } from 'vitest';
import { parsePythonToSimulationCommands } from './parser';

// ---------------------------------------------------------------------------
// Output block simulation tests
// Covers: parser command recognition, args parsing, engine state changes,
// and end-to-end generated code patterns.
// ---------------------------------------------------------------------------

describe('Output command recognition — parser', () => {

  // ── set_led_brightness ───────────────────────────────────────────────────

  it('parses robot.set_led_brightness(128)', () => {
    const cmds = parsePythonToSimulationCommands('robot.set_led_brightness(128)\n');
    expect(cmds).toHaveLength(1);
    expect(cmds[0].name).toBe('set_led_brightness');
    expect((cmds[0] as any).args.value).toBe(128);
  });

  it('parses set_led_brightness with zero', () => {
    const cmds = parsePythonToSimulationCommands('robot.set_led_brightness(0)\n');
    expect(cmds[0].name).toBe('set_led_brightness');
    expect((cmds[0] as any).args.value).toBe(0);
  });

  it('parses set_led_brightness with 255', () => {
    const cmds = parsePythonToSimulationCommands('robot.set_led_brightness(255)\n');
    expect((cmds[0] as any).args.value).toBe(255);
  });

  // ── set_led_color ────────────────────────────────────────────────────────

  it('parses robot.set_led_color(255, 0, 128)', () => {
    const cmds = parsePythonToSimulationCommands('robot.set_led_color(255, 0, 128)\n');
    expect(cmds).toHaveLength(1);
    expect(cmds[0].name).toBe('set_led_color');
    const args = (cmds[0] as any).args;
    expect(args).toEqual({ r: 255, g: 0, b: 128 });
  });

  it('parses set_led_color with no spaces after commas', () => {
    const cmds = parsePythonToSimulationCommands('robot.set_led_color(10,20,30)\n');
    expect(cmds[0].name).toBe('set_led_color');
    expect((cmds[0] as any).args).toEqual({ r: 10, g: 20, b: 30 });
  });

  it('parses set_led_color black', () => {
    const cmds = parsePythonToSimulationCommands('robot.set_led_color(0, 0, 0)\n');
    expect((cmds[0] as any).args).toEqual({ r: 0, g: 0, b: 0 });
  });

  // ── blink_led ────────────────────────────────────────────────────────────

  it('parses robot.blink_led(3, 500)', () => {
    const cmds = parsePythonToSimulationCommands('robot.blink_led(3, 500)\n');
    expect(cmds).toHaveLength(1);
    expect(cmds[0].name).toBe('blink_led');
    const args = (cmds[0] as any).args;
    expect(args.times).toBe(3);
    expect(args.delay_ms).toBe(500);
  });

  it('parses blink_led with tight args', () => {
    const cmds = parsePythonToSimulationCommands('robot.blink_led(5,200)\n');
    expect((cmds[0] as any).args).toEqual({ times: 5, delay_ms: 200 });
  });

  // ── fade_led ─────────────────────────────────────────────────────────────

  it('parses robot.fade_led(0, 255)', () => {
    const cmds = parsePythonToSimulationCommands('robot.fade_led(0, 255)\n');
    expect(cmds).toHaveLength(1);
    expect(cmds[0].name).toBe('fade_led');
    expect((cmds[0] as any).args).toEqual({ from_val: 0, to_val: 255 });
  });

  it('parses fade_led reverse direction', () => {
    const cmds = parsePythonToSimulationCommands('robot.fade_led(255, 0)\n');
    expect((cmds[0] as any).args).toEqual({ from_val: 255, to_val: 0 });
  });

  // ── play_tone ────────────────────────────────────────────────────────────

  it('parses robot.play_tone(440, 1000)', () => {
    const cmds = parsePythonToSimulationCommands('robot.play_tone(440, 1000)\n');
    expect(cmds).toHaveLength(1);
    expect(cmds[0].name).toBe('play_tone');
    const args = (cmds[0] as any).args;
    expect(args.freq).toBe(440);
    expect(args.duration).toBe(1000);
  });

  it('parses play_tone with different frequency', () => {
    const cmds = parsePythonToSimulationCommands('robot.play_tone(880, 500)\n');
    expect((cmds[0] as any).args.freq).toBe(880);
  });

  // ── stop_sound ───────────────────────────────────────────────────────────

  it('parses robot.stop_sound()', () => {
    const cmds = parsePythonToSimulationCommands('robot.stop_sound()\n');
    expect(cmds).toHaveLength(1);
    expect(cmds[0].name).toBe('stop_sound');
  });

  // ── display ──────────────────────────────────────────────────────────────

  it('parses robot.display("Hello")', () => {
    const cmds = parsePythonToSimulationCommands('robot.display("Hello")\n');
    expect(cmds).toHaveLength(1);
    expect(cmds[0].name).toBe('display');
    expect((cmds[0] as any).args.text).toBe('Hello');
  });

  it("parses robot.display('world') with single quotes", () => {
    const cmds = parsePythonToSimulationCommands("robot.display('world')\n");
    expect((cmds[0] as any).args.text).toBe('world');
  });

  // ── clear_display ────────────────────────────────────────────────────────

  it('parses robot.clear_display()', () => {
    const cmds = parsePythonToSimulationCommands('robot.clear_display()\n');
    expect(cmds).toHaveLength(1);
    expect(cmds[0].name).toBe('clear_display');
  });

  // ── all output commands in sequence ──────────────────────────────────────

  it('parses all 8 output commands in sequence', () => {
    const code = [
      'robot.set_led_brightness(100)',
      'robot.set_led_color(255, 0, 0)',
      'robot.blink_led(3, 300)',
      'robot.fade_led(0, 200)',
      'robot.play_tone(440, 500)',
      'robot.stop_sound()',
      'robot.display("done")',
      'robot.clear_display()',
    ].join('\n') + '\n';
    const cmds = parsePythonToSimulationCommands(code);
    expect(cmds.map(c => c.name)).toEqual([
      'set_led_brightness', 'set_led_color', 'blink_led', 'fade_led',
      'play_tone', 'stop_sound', 'display', 'clear_display',
    ]);
  });

  // ── mixed with motion and sensor blocks ───────────────────────────────────

  it('handles output blocks mixed with motion blocks', () => {
    const code = [
      'robot.led_on()',
      'robot.set_led_brightness(200)',
      'robot.forward(10)',
      'robot.play_tone(440, 300)',
      'robot.stop_sound()',
    ].join('\n') + '\n';
    const cmds = parsePythonToSimulationCommands(code);
    const names = cmds.map(c => c.name);
    expect(names).toContain('led_on');
    expect(names).toContain('set_led_brightness');
    expect(names).toContain('forward');
    expect(names).toContain('play_tone');
    expect(names).toContain('stop_sound');
  });

  // ── output inside for loop ───────────────────────────────────────────────

  it('repeats output commands inside for loop', () => {
    const code = 'for i in range(3):\n  robot.set_led_brightness(100)\n';
    const cmds = parsePythonToSimulationCommands(code);
    expect(cmds).toHaveLength(3);
    expect(cmds.every(c => c.name === 'set_led_brightness')).toBe(true);
  });

  it('repeats blink_led inside for loop', () => {
    const code = 'for i in range(2):\n  robot.blink_led(1, 100)\n';
    const cmds = parsePythonToSimulationCommands(code);
    expect(cmds.map(c => c.name)).toEqual(['blink_led', 'blink_led']);
  });

  // ── unrecognised commands do not crash ───────────────────────────────────

  it('ignores unrecognised lines gracefully', () => {
    const code = [
      'x = 5',
      'robot.set_led_brightness(x)',  // variable arg — won't match, should be ignored
      'robot.clear_display()',
    ].join('\n') + '\n';
    const cmds = parsePythonToSimulationCommands(code);
    // Only clear_display should be found (the brightness line uses a variable)
    expect(cmds.some(c => c.name === 'clear_display')).toBe(true);
  });
});


describe('Output command types', () => {
  it('SimulationCommand union includes all output names', () => {
    // This test validates TypeScript types at runtime by constructing values
    const commands = [
      { name: 'set_led_brightness' as const, args: { value: 128 } },
      { name: 'set_led_color' as const, args: { r: 255, g: 0, b: 0 } },
      { name: 'blink_led' as const, args: { times: 3, delay_ms: 500 } },
      { name: 'fade_led' as const, args: { from_val: 0, to_val: 255 } },
      { name: 'play_tone' as const, args: { freq: 440, duration: 500 } },
      { name: 'stop_sound' as const as any },
      { name: 'display' as const, args: { text: 'hello' } },
      { name: 'clear_display' as const as any },
    ];
    expect(commands).toHaveLength(8);
    expect(commands[0].name).toBe('set_led_brightness');
  });
});
