import type { RobotPose, SimulationCommand } from './types';
import { playTone, playMelody, stopSound } from './sound';

const INITIAL_POSE: RobotPose = {
  x: 310, y: 180, heading: 0, led: false,
  brightness: 0, rgb: [0, 0, 0], buzzerActive: false, displayText: '',
  servoAngle: 90,
};

/** Fixed simulated distance sensor reading (cm). Lower = obstacle closer. */
export const SIM_DISTANCE = 10;

/** Mock values returned by the simulation for every sensor type. */
export const SIM_SENSORS: Record<string, number | boolean> = {
  get_distance:    10,
  get_ultrasonic:  25,
  get_ir:          false,
  get_light:       512,
  get_temperature: 22.5,
  get_sound:       true,   // true → Sound-Activated & Alarm System alert tiers are visible in simulation
};

export class SimulationEngine {
  private readonly context: CanvasRenderingContext2D;
  private pose: RobotPose = { ...INITIAL_POSE };
  private path: Array<{ x: number; y: number }> = [{ x: INITIAL_POSE.x, y: INITIAL_POSE.y }];
  private commands: SimulationCommand[] = [];
  private frameHandle: number | null = null;
  private commandIndex = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Canvas 2D context is unavailable.');
    }
    this.context = context;
  }

  load(commands: SimulationCommand[]) {
    this.commands = commands;
    this.commandIndex = 0;
    this.render();
  }

  run(onComplete?: () => void) {
    this.stop();
    const step = () => {
      if (this.commandIndex >= this.commands.length) {
        this.frameHandle = null;
        onComplete?.();
        return;
      }

      this.applyCommand(this.commands[this.commandIndex]);
      this.commandIndex += 1;
      this.render();
      this.frameHandle = window.setTimeout(step, 420) as unknown as number;
    };
    step();
  }

  stop() {
    if (this.frameHandle !== null) {
      window.clearTimeout(this.frameHandle);
      this.frameHandle = null;
    }
  }

  reset() {
    this.stop();
    stopSound();
    this.pose = { ...INITIAL_POSE };
    this.path = [{ x: INITIAL_POSE.x, y: INITIAL_POSE.y }];
    this.commandIndex = 0;
    this.render();
  }

  render() {
    this.drawGrid();
    this.drawPath();
    this.drawRobot();
    this.drawTelemetry();
  }

  private applyCommand(command: SimulationCommand) {
    switch (command.name) {
      case 'forward':
        this.move(command.args.distance);
        break;
      case 'backward':
        this.move(-command.args.distance);
        break;
      case 'turn_left':
        this.pose.heading -= command.args.angle;
        break;
      case 'turn_right':
        this.pose.heading += command.args.angle;
        break;
      case 'led_on':
        this.pose.led = true;
        break;
      case 'led_off':
        this.pose.led = false;
        break;
      case 'set_led_brightness':
        this.pose.brightness = Math.max(0, Math.min(255, command.args.value));
        this.pose.led = this.pose.brightness > 0;
        break;
      case 'set_led_color':
        this.pose.rgb = [command.args.r, command.args.g, command.args.b];
        this.pose.led = (command.args.r + command.args.g + command.args.b) > 0;
        break;
      case 'blink_led':
        // Simulate as led toggled on
        this.pose.led = true;
        break;
      case 'fade_led':
        // Simulate as brightness set to to_val
        this.pose.brightness = command.args.to_val;
        this.pose.led = command.args.to_val > 0;
        break;
      case 'play_tone':
        this.pose.buzzerActive = true;
        playTone(command.args.freq, command.args.duration);
        break;
      case 'play_melody':
        this.pose.buzzerActive = true;
        this.pose.displayText = `♪ ${command.args.name ?? ''}`;
        playMelody(command.args.notes);
        break;
      case 'stop_sound':
        this.pose.buzzerActive = false;
        stopSound();
        break;
      case 'display':
        this.pose.displayText = command.args.text;
        break;
      case 'clear_display':
        this.pose.displayText = '';
        break;
      case 'move_forward':
        // speed 0-255 mapped to 0-15 simulated pixels per step
        // (divide by 4 because move() scales by ×4 internally for cm-based commands)
        this.move((command.args.speed / 255) * 3.75);
        break;
      case 'move_backward':
        this.move(-((command.args.speed / 255) * 3.75));
        break;
      case 'motor_turn_left':
        this.pose.heading -= (command.args.speed / 255) * 90;
        break;
      case 'motor_turn_right':
        this.pose.heading += (command.args.speed / 255) * 90;
        break;
      case 'stop':
        // no movement — visual state unchanged
        break;
      case 'set_servo':
        this.pose.servoAngle = Math.max(0, Math.min(180, command.args.angle));
        break;
      case 'wait':
      case 'get_distance':
      case 'get_ultrasonic':
      case 'get_ir':
      case 'get_light':
      case 'get_temperature':
      case 'get_sound':
        break;
    }
  }

  private move(distance: number) {
    const radians = (this.pose.heading * Math.PI) / 180;
    this.pose.x += Math.cos(radians) * distance * 4;
    this.pose.y += Math.sin(radians) * distance * 4;
    this.pose.x = Math.max(18, Math.min(this.canvas.width - 18, this.pose.x));
    this.pose.y = Math.max(18, Math.min(this.canvas.height - 18, this.pose.y));
    this.path.push({ x: this.pose.x, y: this.pose.y });
  }

  private drawGrid() {
    this.context.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.context.fillStyle = '#f8fafc';
    this.context.fillRect(0, 0, this.canvas.width, this.canvas.height);
    this.context.strokeStyle = '#e2e8f0';
    this.context.lineWidth = 1;

    for (let x = 0; x < this.canvas.width; x += 24) {
      this.context.beginPath();
      this.context.moveTo(x, 0);
      this.context.lineTo(x, this.canvas.height);
      this.context.stroke();
    }

    for (let y = 0; y < this.canvas.height; y += 24) {
      this.context.beginPath();
      this.context.moveTo(0, y);
      this.context.lineTo(this.canvas.width, y);
      this.context.stroke();
    }
  }

  private drawPath() {
    if (this.path.length < 2) return;
    this.context.strokeStyle = '#0f766e';
    this.context.lineWidth = 3;
    this.context.beginPath();
    this.context.moveTo(this.path[0].x, this.path[0].y);
    for (const point of this.path.slice(1)) {
      this.context.lineTo(point.x, point.y);
    }
    this.context.stroke();
  }

  private drawRobot() {
    const { x, y, heading, led, brightness, rgb } = this.pose;
    this.context.save();
    this.context.translate(x, y);
    this.context.rotate((heading * Math.PI) / 180);

    this.context.fillStyle = '#111827';
    this.context.beginPath();
    this.context.moveTo(22, 0);
    this.context.lineTo(-16, -16);
    this.context.lineTo(-10, 0);
    this.context.lineTo(-16, 16);
    this.context.closePath();
    this.context.fill();

    // LED dot: use RGB color if set, brightness if set, or green/gray for on/off
    let ledColor: string;
    if (rgb[0] + rgb[1] + rgb[2] > 0) {
      ledColor = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
    } else if (brightness > 0) {
      const b = Math.round((brightness / 255) * 200 + 55);
      ledColor = `rgb(${b},${b},0)`;
    } else {
      ledColor = led ? '#22c55e' : '#64748b';
    }
    this.context.fillStyle = ledColor;
    this.context.beginPath();
    this.context.arc(-2, 0, 5, 0, Math.PI * 2);
    this.context.fill();
    this.context.restore();
  }

  private drawTelemetry() {
    const normHeading = ((Math.round(this.pose.heading) % 360) + 360) % 360;
    this.context.fillStyle = '#0f172a';
    this.context.font = '13px system-ui, sans-serif';
    this.context.fillText(`x ${Math.round(this.pose.x)}  y ${Math.round(this.pose.y)}`, 16, 24);
    this.context.fillText(`heading ${normHeading} deg`, 16, 44);
    this.context.fillText(`US=${SIM_SENSORS.get_ultrasonic}cm  IR=${SIM_SENSORS.get_ir}  Light=${SIM_SENSORS.get_light}  Temp=${SIM_SENSORS.get_temperature}°C`, 16, 64);
    // Output panel
    const { brightness, rgb, buzzerActive, displayText } = this.pose;
    this.context.fillText(`Brightness: ${brightness}  Buzzer: ${buzzerActive ? 'ON' : 'OFF'}`, 16, 84);
    // RGB swatch
    this.context.fillStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
    this.context.fillRect(16, 92, 18, 12);
    this.context.strokeStyle = '#94a3b8';
    this.context.lineWidth = 1;
    this.context.strokeRect(16, 92, 18, 12);
    this.context.fillStyle = '#0f172a';
    this.context.fillText(`RGB(${rgb[0]},${rgb[1]},${rgb[2]})`, 40, 102);
    if (displayText) {
      this.context.fillText(`Display: ${displayText.slice(0, 28)}`, 16, 120);
    }
    // Servo indicator
    this.context.fillText(`Servo: ${this.pose.servoAngle}°`, 16, 140);
    // Draw small servo arc
    const sx = 140, sy = 148, sr = 14;
    this.context.strokeStyle = '#64748b';
    this.context.lineWidth = 2;
    this.context.beginPath();
    this.context.arc(sx, sy, sr, Math.PI, 0);
    this.context.stroke();
    const rad = Math.PI - (this.pose.servoAngle / 180) * Math.PI;
    this.context.strokeStyle = '#e67e22';
    this.context.lineWidth = 2;
    this.context.beginPath();
    this.context.moveTo(sx, sy);
    this.context.lineTo(sx + Math.cos(rad) * sr, sy + Math.sin(rad) * sr);
    this.context.stroke();
  }
}
