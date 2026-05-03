export type SimulationCommand =
  | { name: 'forward'; args: { distance: number } }
  | { name: 'backward'; args: { distance: number } }
  | { name: 'turn_left'; args: { angle: number } }
  | { name: 'turn_right'; args: { angle: number } }
  | { name: 'wait'; args: { seconds: number } }
  | { name: 'led_on'; args?: Record<string, never> }
  | { name: 'led_off'; args?: Record<string, never> }
  | { name: 'get_distance'; args?: Record<string, never> }
  | { name: 'get_ultrasonic'; args?: Record<string, never> }
  | { name: 'get_ir'; args?: Record<string, never> }
  | { name: 'get_light'; args?: Record<string, never> }
  | { name: 'get_temperature'; args?: Record<string, never> }
  | { name: 'get_sound'; args?: Record<string, never> }
  | { name: 'set_led_brightness'; args: { value: number } }
  | { name: 'set_led_color'; args: { r: number; g: number; b: number } }
  | { name: 'blink_led'; args: { times: number; delay_ms: number } }
  | { name: 'fade_led'; args: { from_val: number; to_val: number } }
  | { name: 'play_tone'; args: { freq: number; duration: number } }
  | { name: 'stop_sound'; args?: Record<string, never> }
  | { name: 'play_melody'; args: { name: string; notes: Array<[number, number]> } }
  | { name: 'display'; args: { text: string } }
  | { name: 'clear_display'; args?: Record<string, never> }
  | { name: 'move_forward'; args: { speed: number } }
  | { name: 'move_backward'; args: { speed: number } }
  | { name: 'motor_turn_left'; args: { speed: number } }
  | { name: 'motor_turn_right'; args: { speed: number } }
  | { name: 'stop'; args?: Record<string, never> }
  | { name: 'set_servo'; args: { angle: number } };

export type RobotPose = {
  x: number;
  y: number;
  heading: number;
  led: boolean;
  brightness: number;
  rgb: [number, number, number];
  buzzerActive: boolean;
  displayText: string;
  servoAngle: number;
};
