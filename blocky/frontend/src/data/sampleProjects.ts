export type Difficulty = 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';

export interface SampleProject {
  id: string;
  name: string;
  difficulty: Difficulty;
  description: string;
  concepts: string[];
  /** Blockly workspace JSON — pass directly to deserializeWorkspace() */
  blocks: object;
  /** Pre-generated Python code — pass directly to executeCode() */
  code: string;
  /** Optional pre-generated Arduino sketch */
  arduinoCode?: string;
}

// ─── 1. Move in Square ────────────────────────────────────────────────────────
const moveInSquare: SampleProject = {
  id: 'move-in-square',
  name: 'Move in Square',
  difficulty: 'Beginner',
  description: 'Drive the robot forward and turn right four times to trace a square path.',
  concepts: ['Loops', 'Movement'],
  blocks: {
    blocks: {
      languageVersion: 0,
      blocks: [
        {
          type: 'robot_when_start',
          id: 'sq_start',
          x: 30,
          y: 30,
          inputs: {
            DO: {
              block: {
                type: 'controls_repeat_ext',
                id: 'sq_repeat',
                inputs: {
                  TIMES: {
                    block: {
                      type: 'robot_number',
                      id: 'sq_num4',
                      fields: { NUM: 4 },
                    },
                  },
                  DO: {
                    block: {
                      type: 'robot_forward',
                      id: 'sq_fwd',
                      inputs: { DISTANCE: { block: { type: 'robot_number', id: 'sq_fwd_d', fields: { NUM: 30 } } } },
                      next: {
                        block: {
                          type: 'robot_turn_right',
                          id: 'sq_turn',
                          inputs: { ANGLE: { block: { type: 'robot_number', id: 'sq_turn_a', fields: { NUM: 90 } } } },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      ],
    },
  },
  code: `def main():
    for count in range(4):
        robot.forward(30)
        robot.turn_right(90)
main()
`,
};

// ─── 2. LED Blink ─────────────────────────────────────────────────────────────
const ledBlink: SampleProject = {
  id: 'led-blink',
  name: 'LED Blink',
  difficulty: 'Beginner',
  description: 'Toggle the robot LED on and off five times with 1-second pauses between each state.',
  concepts: ['Loops', 'Output', 'Timing'],
  blocks: {
    blocks: {
      languageVersion: 0,
      blocks: [
        {
          type: 'robot_when_start',
          id: 'blink_start',
          x: 30,
          y: 30,
          inputs: {
            DO: {
              block: {
                type: 'controls_repeat_ext',
                id: 'blink_repeat',
                inputs: {
                  TIMES: {
                    block: {
                      type: 'robot_number',
                      id: 'blink_num5',
                      fields: { NUM: 5 },
                    },
                  },
                  DO: {
                    block: {
                      type: 'robot_led_on',
                      id: 'blink_on',
                      next: {
                        block: {
                          type: 'robot_wait',
                          id: 'blink_wait1',
                          inputs: { SECONDS: { block: { type: 'robot_number', id: 'blink_wait1_s', fields: { NUM: 1 } } } },
                          next: {
                            block: {
                              type: 'robot_led_off',
                              id: 'blink_off',
                              next: {
                                block: {
                                  type: 'robot_wait',
                                  id: 'blink_wait2',
                                  inputs: { SECONDS: { block: { type: 'robot_number', id: 'blink_wait2_s', fields: { NUM: 1 } } } },
                                },
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      ],
    },
  },
  code: `def main():
    for count in range(5):
        robot.led_on()
        robot.wait(1)
        robot.led_off()
        robot.wait(1)
main()
`,
};

// ─── 3. Obstacle Avoidance ────────────────────────────────────────────────────
const obstacleAvoidance: SampleProject = {
  id: 'obstacle-avoidance',
  name: 'Obstacle Avoidance',
  difficulty: 'Intermediate',
  description:
    'Use the distance sensor to detect obstacles. Turn left when an object is closer than 20 cm, otherwise drive forward.',
  concepts: ['Sensors', 'Conditionals', 'Loops', 'Movement'],
  blocks: {
    blocks: {
      languageVersion: 0,
      blocks: [
        {
          type: 'robot_when_start',
          id: 'obs_start',
          x: 30,
          y: 30,
          inputs: {
            DO: {
              block: {
                type: 'controls_repeat_ext',
                id: 'obs_repeat',
                inputs: {
                  TIMES: {
                    block: {
                      type: 'robot_number',
                      id: 'obs_num',
                      fields: { NUM: 10 },
                    },
                  },
                  DO: {
                    block: {
                      type: 'controls_if',
                      id: 'obs_if',
                      extraState: { hasElse: true },
                      inputs: {
                        IF0: {
                          block: {
                            type: 'robot_logic_compare',
                            id: 'obs_cmp',
                            fields: { OP: 'LT' },
                            inputs: {
                              A: {
                                block: {
                                  type: 'robot_get_ultrasonic',
                                  id: 'obs_dist',
                                },
                              },
                              B: {
                                block: {
                                  type: 'robot_number',
                                  id: 'obs_thresh',
                                  fields: { NUM: 20 },
                                },
                              },
                            },
                          },
                        },
                        DO0: {
                          block: {
                            type: 'robot_turn_left',
                            id: 'obs_turn',
                            inputs: { ANGLE: { block: { type: 'robot_number', id: 'obs_turn_a', fields: { NUM: 90 } } } },
                          },
                        },
                        ELSE: {
                          block: {
                            type: 'robot_forward',
                            id: 'obs_fwd',
                            inputs: { DISTANCE: { block: { type: 'robot_number', id: 'obs_fwd_d', fields: { NUM: 10 } } } },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      ],
    },
  },
  code: `def main():
    for count in range(10):
        if robot.get_ultrasonic() < 20:
            robot.turn_left(90)
        else:
            robot.forward(10)
main()
`,
};

// ─── 4. Line Follower ─────────────────────────────────────────────────────────
const lineFollower: SampleProject = {
  id: 'line-follower',
  name: 'Line Follower',
  difficulty: 'Advanced',
  description:
    'Simulate a line-following robot using an IR reflectance sensor. A high IR reading indicates a line boundary — the robot steers right to correct course; otherwise it drives straight.',
  concepts: ['IR Sensor', 'Sensors', 'Conditionals', 'Loops'],
  blocks: {
    blocks: {
      languageVersion: 0,
      blocks: [
        {
          type: 'robot_when_start',
          id: 'lf_start',
          x: 30,
          y: 30,
          inputs: {
            DO: {
              block: {
                type: 'controls_repeat_ext',
                id: 'lf_repeat',
                inputs: {
                  TIMES: {
                    block: {
                      type: 'robot_number',
                      id: 'lf_num',
                      fields: { NUM: 20 },
                    },
                  },
                  DO: {
                    block: {
                      type: 'controls_if',
                      id: 'lf_if',
                      extraState: { hasElse: true },
                      inputs: {
                        IF0: {
                          block: {
                            type: 'robot_get_ir',
                            id: 'lf_ir',
                          },
                        },
                        DO0: {
                          block: {
                            type: 'robot_turn_right',
                            id: 'lf_turn',
                            inputs: { ANGLE: { block: { type: 'robot_number', id: 'lf_turn_a', fields: { NUM: 20 } } } },
                          },
                        },
                        ELSE: {
                          block: {
                            type: 'robot_forward',
                            id: 'lf_fwd',
                            inputs: { DISTANCE: { block: { type: 'robot_number', id: 'lf_fwd_d', fields: { NUM: 8 } } } },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      ],
    },
  },
  code: `def main():
    for count in range(20):
        if robot.get_ir():
            robot.turn_right(20)
        else:
            robot.forward(8)
main()
`,
};

// ─── 5. Smart Robot Feedback System ──────────────────────────────────────────
const smartFeedbackSystem: SampleProject = {
  id: 'smart-feedback-system',
  name: 'Smart Robot Feedback System',
  difficulty: 'Advanced',
  description:
    'A fully integrated robot that drives forward, scans for obstacles with the ultrasonic sensor, ' +
    'and triggers a rich feedback response: servo sweep, red LED warning, alarm tone, and display ' +
    'message. When the path is clear the LED glows green and the robot keeps moving.',
  concepts: ['Sensors', 'Motors', 'Servo', 'Output', 'Conditionals', 'Loops'],
  blocks: {
    blocks: {
      languageVersion: 0,
      blocks: [
        {
          type: 'robot_when_start',
          id: 'srf_start',
          x: 30,
          y: 30,
          inputs: {
            DO: {
              block: {
                type: 'controls_repeat_ext',
                id: 'srf_repeat',
                inputs: {
                  TIMES: {
                    block: { type: 'robot_number', id: 'srf_times', fields: { NUM: 10 } },
                  },
                  DO: {
                    block: {
                      type: 'robot_motor_forward',
                      id: 'srf_fwd',
                      inputs: { SPEED: { block: { type: 'robot_number', id: 'srf_fwd_spd', fields: { NUM: 200 } } } },
                      next: {
                        block: {
                          type: 'robot_wait',
                          id: 'srf_wait_settle',
                          inputs: { SECONDS: { block: { type: 'robot_number', id: 'srf_wait_settle_s', fields: { NUM: 0.2 } } } },
                          next: {
                            block: {
                              type: 'controls_if',
                              id: 'srf_if',
                              extraState: { hasElse: true },
                              inputs: {
                                IF0: {
                                  block: {
                                    type: 'robot_logic_compare',
                                    id: 'srf_cmp',
                                    fields: { OP: 'LT' },
                                    inputs: {
                                      A: { block: { type: 'robot_get_ultrasonic', id: 'srf_us' } },
                                      B: { block: { type: 'robot_number', id: 'srf_thresh', fields: { NUM: 20 } } },
                                    },
                                  },
                                },
                                DO0: {
                                  block: {
                                    type: 'robot_motor_stop',
                                    id: 'srf_stop1',
                                    next: {
                                      block: {
                                        type: 'robot_set_servo',
                                        id: 'srf_sv45',
                                        inputs: { ANGLE: { block: { type: 'robot_number', id: 'srf_sv45_a', fields: { NUM: 45 } } } },
                                        next: {
                                          block: {
                                            type: 'robot_set_led_color',
                                            id: 'srf_red',
                                            inputs: { R: { block: { type: 'robot_number', id: 'srf_red_r', fields: { NUM: 255 } } }, G: { block: { type: 'robot_number', id: 'srf_red_g', fields: { NUM: 0 } } }, B: { block: { type: 'robot_number', id: 'srf_red_b', fields: { NUM: 0 } } } },
                                            next: {
                                              block: {
                                                type: 'robot_play_tone',
                                                id: 'srf_tone',
                                                inputs: { FREQ: { block: { type: 'robot_number', id: 'srf_tone_f', fields: { NUM: 880 } } }, DURATION: { block: { type: 'robot_number', id: 'srf_tone_dur', fields: { NUM: 500 } } } },
                                                next: {
                                                  block: {
                                                    type: 'robot_display_text',
                                                    id: 'srf_disp',
                                                    inputs: {
                                                      TEXT: { block: { type: 'robot_text', id: 'srf_txt', fields: { TEXT: 'OBSTACLE!' } } },
                                                    },
                                                    next: {
                                                      block: {
                                                        type: 'robot_wait',
                                                        id: 'srf_wait_react',
                                                        inputs: { SECONDS: { block: { type: 'robot_number', id: 'srf_wait_react_s', fields: { NUM: 0.5 } } } },
                                                        next: {
                                                          block: {
                                                            type: 'robot_motor_turn_left',
                                                            id: 'srf_turn',
                                                            inputs: { SPEED: { block: { type: 'robot_number', id: 'srf_turn_spd', fields: { NUM: 180 } } } },
                                                            next: {
                                                              block: {
                                                                type: 'robot_wait',
                                                                id: 'srf_wait_turn',
                                                                inputs: { SECONDS: { block: { type: 'robot_number', id: 'srf_wait_turn_s', fields: { NUM: 0.4 } } } },
                                                                next: {
                                                                  block: {
                                                                    type: 'robot_motor_stop',
                                                                    id: 'srf_stop2',
                                                                    next: {
                                                                      block: {
                                                                        type: 'robot_set_servo',
                                                                        id: 'srf_sv90',
                                                                        inputs: { ANGLE: { block: { type: 'robot_number', id: 'srf_sv90_a', fields: { NUM: 90 } } } },
                                                                        next: {
                                                                          block: {
                                                                            type: 'robot_set_led_color',
                                                                            id: 'srf_green',
                                                                            inputs: { R: { block: { type: 'robot_number', id: 'srf_green_r', fields: { NUM: 0 } } }, G: { block: { type: 'robot_number', id: 'srf_green_g', fields: { NUM: 200 } } }, B: { block: { type: 'robot_number', id: 'srf_green_b', fields: { NUM: 0 } } } },
                                                                            next: {
                                                                              block: { type: 'robot_clear_display', id: 'srf_clr' },
                                                                            },
                                                                          },
                                                                        },
                                                                      },
                                                                    },
                                                                  },
                                                                },
                                                              },
                                                            },
                                                          },
                                                        },
                                                      },
                                                    },
                                                  },
                                                },
                                              },
                                            },
                                          },
                                        },
                                      },
                                    },
                                  },
                                },
                                ELSE: {
                                  block: {
                                    type: 'robot_set_led_brightness',
                                    id: 'srf_bright',
                                    inputs: { VALUE: { block: { type: 'robot_number', id: 'srf_bright_v', fields: { NUM: 200 } } } },
                                  },
                                },
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      ],
    },
  },
  code: `def main():
    for count in range(10):
        robot.move_forward(200)
        robot.wait(0.2)
        if robot.get_ultrasonic() < 20:
            robot.stop()
            robot.set_servo(45)
            robot.set_led_color(255, 0, 0)
            robot.play_tone(880, 500)
            robot.display('OBSTACLE!')
            robot.wait(0.5)
            robot.motor_turn_left(180)
            robot.wait(0.4)
            robot.stop()
            robot.set_servo(90)
            robot.set_led_color(0, 200, 0)
            robot.clear_display()
        else:
            robot.set_led_brightness(200)
main()
`,
  arduinoCode: `#include <Servo.h>

// ── Pin configuration (adjust to your wiring) ──────────────────────────────
const int MOTOR_L_FWD = 5;
const int MOTOR_L_BWD = 6;
const int MOTOR_R_FWD = 9;
const int MOTOR_R_BWD = 7;
const int MOTOR_L_EN  = 3;
const int MOTOR_R_EN  = 11;
const int SERVO_PIN   = 10;
const int TRIG_PIN    = 12;
const int ECHO_PIN    = 13;
const int RGB_R_PIN   = 5;
const int RGB_G_PIN   = 6;
const int RGB_B_PIN   = A3;
const int LED_PWM_PIN = 4;
const int BUZZER_PIN  = 8;

Servo robotServo;

void motorStop() {
  analogWrite(MOTOR_L_EN, 0); analogWrite(MOTOR_R_EN, 0);
  digitalWrite(MOTOR_L_FWD, LOW); digitalWrite(MOTOR_L_BWD, LOW);
  digitalWrite(MOTOR_R_FWD, LOW); digitalWrite(MOTOR_R_BWD, LOW);
}
void motorForward(int spd) {
  digitalWrite(MOTOR_L_FWD, HIGH); digitalWrite(MOTOR_L_BWD, LOW);
  digitalWrite(MOTOR_R_FWD, HIGH); digitalWrite(MOTOR_R_BWD, LOW);
  analogWrite(MOTOR_L_EN, spd);    analogWrite(MOTOR_R_EN, spd);
}
void motorTurnLeft(int spd) {
  digitalWrite(MOTOR_L_FWD, LOW);  digitalWrite(MOTOR_L_BWD, HIGH);
  digitalWrite(MOTOR_R_FWD, HIGH); digitalWrite(MOTOR_R_BWD, LOW);
  analogWrite(MOTOR_L_EN, spd);    analogWrite(MOTOR_R_EN, spd);
}
float getUltrasonic() {
  digitalWrite(TRIG_PIN, LOW);  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH); delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  long dur = pulseIn(ECHO_PIN, HIGH, 30000UL);
  return dur == 0 ? 999.0f : dur * 0.034f / 2.0f;
}
void setRGB(int r, int g, int b) {
  analogWrite(RGB_R_PIN, r);
  analogWrite(RGB_G_PIN, g);
  analogWrite(RGB_B_PIN, b);
}

void setup() {
  pinMode(MOTOR_L_FWD, OUTPUT); pinMode(MOTOR_L_BWD, OUTPUT);
  pinMode(MOTOR_R_FWD, OUTPUT); pinMode(MOTOR_R_BWD, OUTPUT);
  pinMode(MOTOR_L_EN,  OUTPUT); pinMode(MOTOR_R_EN,  OUTPUT);
  pinMode(TRIG_PIN, OUTPUT);    pinMode(ECHO_PIN, INPUT);
  pinMode(LED_PWM_PIN, OUTPUT);
  pinMode(RGB_R_PIN, OUTPUT);   pinMode(RGB_G_PIN, OUTPUT);
  pinMode(RGB_B_PIN, OUTPUT);   pinMode(BUZZER_PIN, OUTPUT);
  motorStop();
  robotServo.attach(SERVO_PIN);
  robotServo.write(90);
  Serial.begin(9600);
}

void loop() {
  for (int count = 0; count < 10; count++) {
    motorForward(200);
    delay(200);
    float dist = getUltrasonic();
    if (dist < 20.0f) {
      motorStop();
      robotServo.write(45);
      setRGB(255, 0, 0);
      tone(BUZZER_PIN, 880, 500); delay(500); noTone(BUZZER_PIN);
      Serial.println("OBSTACLE!");
      delay(500);
      motorTurnLeft(180);
      delay(400);
      motorStop();
      robotServo.write(90);
      setRGB(0, 200, 0);
      Serial.print("\\033[2J\\033[H");  // clear display
    } else {
      analogWrite(LED_PWM_PIN, 200);   // green-brightness feedback
    }
  }
  motorStop();
  while (true) {}  // halt after 10 cycles
}
`,
};

// ─── 6. Servo Wave ────────────────────────────────────────────────────────────
const servoWave: SampleProject = {
  id: 'servo-wave',
  name: 'Servo Wave',
  difficulty: 'Beginner',
  description: 'Sweep a servo from 0° to 180° and back to centre in a smooth wave. Introduces servo angle control and step-by-step sequencing.',
  concepts: ['Servo', 'Sequencing', 'Timing'],
  blocks: {
    blocks: {
      languageVersion: 0,
      blocks: [
        {
          type: 'robot_when_start',
          id: 'sw_start',
          x: 30,
          y: 30,
          inputs: {
            DO: {
              block: {
                type: 'robot_set_servo',
                id: 'sw_p0',
                inputs: { ANGLE: { block: { type: 'robot_number', id: 'sw_p0_a', fields: { NUM: 0 } } } },
                next: {
                  block: {
                    type: 'robot_wait',
                    id: 'sw_w1',
                    inputs: { SECONDS: { block: { type: 'robot_number', id: 'sw_w1_s', fields: { NUM: 0.5 } } } },
                    next: {
                      block: {
                        type: 'robot_set_servo',
                        id: 'sw_p90',
                        inputs: { ANGLE: { block: { type: 'robot_number', id: 'sw_p90_a', fields: { NUM: 90 } } } },
                        next: {
                          block: {
                            type: 'robot_wait',
                            id: 'sw_w2',
                            inputs: { SECONDS: { block: { type: 'robot_number', id: 'sw_w2_s', fields: { NUM: 0.5 } } } },
                            next: {
                              block: {
                                type: 'robot_set_servo',
                                id: 'sw_p180',
                                inputs: { ANGLE: { block: { type: 'robot_number', id: 'sw_p180_a', fields: { NUM: 180 } } } },
                                next: {
                                  block: {
                                    type: 'robot_wait',
                                    id: 'sw_w3',
                                    inputs: { SECONDS: { block: { type: 'robot_number', id: 'sw_w3_s', fields: { NUM: 0.5 } } } },
                                    next: {
                                      block: {
                                        type: 'robot_set_servo',
                                        id: 'sw_p90b',
                                        inputs: { ANGLE: { block: { type: 'robot_number', id: 'sw_p90b_a', fields: { NUM: 90 } } } },
                                        next: {
                                          block: {
                                            type: 'robot_wait',
                                            id: 'sw_w4',
                                            inputs: { SECONDS: { block: { type: 'robot_number', id: 'sw_w4_s', fields: { NUM: 0.5 } } } },
                                          },
                                        },
                                      },
                                    },
                                  },
                                },
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      ],
    },
  },
  code: `def main():
    robot.set_servo(0)
    robot.wait(0.5)
    robot.set_servo(90)
    robot.wait(0.5)
    robot.set_servo(180)
    robot.wait(0.5)
    robot.set_servo(90)
    robot.wait(0.5)
main()
`,
};

// ─── 7. Tone Melody ───────────────────────────────────────────────────────────
const toneMelody: SampleProject = {
  id: 'tone-melody',
  name: 'Tone Melody',
  difficulty: 'Beginner',
  description: 'Play a four-note ascending melody (C4-E4-G4-C5) through the buzzer. Teaches buzzer control and the link between frequency values and musical notes.',
  concepts: ['Buzzer', 'Frequency', 'Sequencing', 'Music'],
  blocks: {
    blocks: {
      languageVersion: 0,
      blocks: [
        {
          type: 'robot_when_start',
          id: 'tm_start',
          x: 30,
          y: 30,
          inputs: {
            DO: {
              block: {
                type: 'robot_play_tone',
                id: 'tm_c4',
                inputs: { FREQ: { block: { type: 'robot_number', id: 'tm_c4_f', fields: { NUM: 262 } } }, DURATION: { block: { type: 'robot_number', id: 'tm_c4_dur', fields: { NUM: 400 } } } },
                next: {
                  block: {
                    type: 'robot_wait',
                    id: 'tm_w1',
                    inputs: { SECONDS: { block: { type: 'robot_number', id: 'tm_w1_s', fields: { NUM: 0.1 } } } },
                    next: {
                      block: {
                        type: 'robot_play_tone',
                        id: 'tm_e4',
                        inputs: { FREQ: { block: { type: 'robot_number', id: 'tm_e4_f', fields: { NUM: 330 } } }, DURATION: { block: { type: 'robot_number', id: 'tm_e4_dur', fields: { NUM: 400 } } } },
                        next: {
                          block: {
                            type: 'robot_wait',
                            id: 'tm_w2',
                            inputs: { SECONDS: { block: { type: 'robot_number', id: 'tm_w2_s', fields: { NUM: 0.1 } } } },
                            next: {
                              block: {
                                type: 'robot_play_tone',
                                id: 'tm_g4',
                                inputs: { FREQ: { block: { type: 'robot_number', id: 'tm_g4_f', fields: { NUM: 392 } } }, DURATION: { block: { type: 'robot_number', id: 'tm_g4_dur', fields: { NUM: 400 } } } },
                                next: {
                                  block: {
                                    type: 'robot_wait',
                                    id: 'tm_w3',
                                    inputs: { SECONDS: { block: { type: 'robot_number', id: 'tm_w3_s', fields: { NUM: 0.1 } } } },
                                    next: {
                                      block: {
                                        type: 'robot_play_tone',
                                        id: 'tm_c5',
                                        inputs: { FREQ: { block: { type: 'robot_number', id: 'tm_c5_f', fields: { NUM: 523 } } }, DURATION: { block: { type: 'robot_number', id: 'tm_c5_dur', fields: { NUM: 600 } } } },
                                        next: {
                                          block: {
                                            type: 'robot_stop_sound',
                                            id: 'tm_stop',
                                          },
                                        },
                                      },
                                    },
                                  },
                                },
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      ],
    },
  },
  code: `def main():
    robot.play_tone(262, 400)
    robot.wait(0.1)
    robot.play_tone(330, 400)
    robot.wait(0.1)
    robot.play_tone(392, 400)
    robot.wait(0.1)
    robot.play_tone(523, 600)
    robot.stop_sound()
main()
`,
};

// ─── 8. LED Color Cycle ───────────────────────────────────────────────────────
const ledColorCycle: SampleProject = {
  id: 'led-color-cycle',
  name: 'LED Color Cycle',
  difficulty: 'Beginner',
  description: 'Cycle the RGB LED through red, green, and blue three times, then switch off. Demonstrates loops combined with color output control.',
  concepts: ['RGB LED', 'Loops', 'Output', 'Color Control'],
  blocks: {
    blocks: {
      languageVersion: 0,
      blocks: [
        {
          type: 'robot_when_start',
          id: 'lcc_start',
          x: 30,
          y: 30,
          inputs: {
            DO: {
              block: {
                type: 'controls_repeat_ext',
                id: 'lcc_repeat',
                inputs: {
                  TIMES: { block: { type: 'robot_number', id: 'lcc_n3', fields: { NUM: 3 } } },
                  DO: {
                    block: {
                      type: 'robot_set_led_color',
                      id: 'lcc_red',
                      inputs: { R: { block: { type: 'robot_number', id: 'lcc_red_r', fields: { NUM: 255 } } }, G: { block: { type: 'robot_number', id: 'lcc_red_g', fields: { NUM: 0 } } }, B: { block: { type: 'robot_number', id: 'lcc_red_b', fields: { NUM: 0 } } } },
                      next: {
                        block: {
                          type: 'robot_wait',
                          id: 'lcc_w1',
                          inputs: { SECONDS: { block: { type: 'robot_number', id: 'lcc_w1_s', fields: { NUM: 0.5 } } } },
                          next: {
                            block: {
                              type: 'robot_set_led_color',
                              id: 'lcc_grn',
                              inputs: { R: { block: { type: 'robot_number', id: 'lcc_grn_r', fields: { NUM: 0 } } }, G: { block: { type: 'robot_number', id: 'lcc_grn_g', fields: { NUM: 255 } } }, B: { block: { type: 'robot_number', id: 'lcc_grn_b', fields: { NUM: 0 } } } },
                              next: {
                                block: {
                                  type: 'robot_wait',
                                  id: 'lcc_w2',
                                  inputs: { SECONDS: { block: { type: 'robot_number', id: 'lcc_w2_s', fields: { NUM: 0.5 } } } },
                                  next: {
                                    block: {
                                      type: 'robot_set_led_color',
                                      id: 'lcc_blu',
                                      inputs: { R: { block: { type: 'robot_number', id: 'lcc_blu_r', fields: { NUM: 0 } } }, G: { block: { type: 'robot_number', id: 'lcc_blu_g', fields: { NUM: 0 } } }, B: { block: { type: 'robot_number', id: 'lcc_blu_b', fields: { NUM: 255 } } } },
                                      next: {
                                        block: {
                                          type: 'robot_wait',
                                          id: 'lcc_w3',
                                          inputs: { SECONDS: { block: { type: 'robot_number', id: 'lcc_w3_s', fields: { NUM: 0.5 } } } },
                                        },
                                      },
                                    },
                                  },
                                },
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
                next: {
                  block: {
                    type: 'robot_set_led_color',
                    id: 'lcc_off',
                    inputs: { R: { block: { type: 'robot_number', id: 'lcc_off_r', fields: { NUM: 0 } } }, G: { block: { type: 'robot_number', id: 'lcc_off_g', fields: { NUM: 0 } } }, B: { block: { type: 'robot_number', id: 'lcc_off_b', fields: { NUM: 0 } } } },
                  },
                },
              },
            },
          },
        },
      ],
    },
  },
  code: `def main():
    for count in range(3):
        robot.set_led_color(255, 0, 0)
        robot.wait(0.5)
        robot.set_led_color(0, 255, 0)
        robot.wait(0.5)
        robot.set_led_color(0, 0, 255)
        robot.wait(0.5)
    robot.set_led_color(0, 0, 0)
main()
`,
};

// ─── 9. Light Seeker ─────────────────────────────────────────────────────────
const lightSeeker: SampleProject = {
  id: 'light-seeker',
  name: 'Light Seeker',
  difficulty: 'Intermediate',
  description: 'Read the ambient light sensor and steer toward brightness. Turns right in dim conditions, drives straight in bright ones. Introduces sensor-driven navigation.',
  concepts: ['Light Sensor', 'Sensor Navigation', 'Conditionals', 'Loops'],
  blocks: {
    blocks: {
      languageVersion: 0,
      blocks: [
        {
          type: 'robot_when_start',
          id: 'ls_start',
          x: 30,
          y: 30,
          inputs: {
            DO: {
              block: {
                type: 'controls_repeat_ext',
                id: 'ls_repeat',
                inputs: {
                  TIMES: { block: { type: 'robot_number', id: 'ls_n10', fields: { NUM: 10 } } },
                  DO: {
                    block: {
                      type: 'controls_if',
                      id: 'ls_if',
                      extraState: { hasElse: true },
                      inputs: {
                        IF0: {
                          block: {
                            type: 'robot_logic_compare',
                            id: 'ls_cmp',
                            fields: { OP: 'LT' },
                            inputs: {
                              A: { block: { type: 'robot_get_light', id: 'ls_lux' } },
                              B: { block: { type: 'robot_number', id: 'ls_thresh', fields: { NUM: 400 } } },
                            },
                          },
                        },
                        DO0: {
                          block: {
                            type: 'robot_turn_right',
                            id: 'ls_turn',
                            inputs: { ANGLE: { block: { type: 'robot_number', id: 'ls_turn_a', fields: { NUM: 30 } } } },
                          },
                        },
                        ELSE: {
                          block: {
                            type: 'robot_forward',
                            id: 'ls_fwd',
                            inputs: { DISTANCE: { block: { type: 'robot_number', id: 'ls_fwd_d', fields: { NUM: 10 } } } },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      ],
    },
  },
  code: `def main():
    for count in range(10):
        if robot.get_light() < 400:
            robot.turn_right(30)
        else:
            robot.forward(10)
main()
`,
};

// ─── 10. Temperature Alert ────────────────────────────────────────────────────
const temperatureAlert: SampleProject = {
  id: 'temperature-alert',
  name: 'Temperature Alert',
  difficulty: 'Intermediate',
  description: 'Read the temperature sensor every second. Show "HOT!" with a red LED and alarm tone above 30 °C, or "OK" with a green LED when normal. Models an environmental safety monitor.',
  concepts: ['Temperature Sensor', 'Conditionals', 'Alert System', 'LED Output'],
  blocks: {
    blocks: {
      languageVersion: 0,
      blocks: [
        {
          type: 'robot_when_start',
          id: 'ta_start',
          x: 30,
          y: 30,
          inputs: {
            DO: {
              block: {
                type: 'controls_repeat_ext',
                id: 'ta_repeat',
                inputs: {
                  TIMES: { block: { type: 'robot_number', id: 'ta_n5', fields: { NUM: 5 } } },
                  DO: {
                    block: {
                      type: 'controls_if',
                      id: 'ta_if',
                      extraState: { hasElse: true },
                      inputs: {
                        IF0: {
                          block: {
                            type: 'robot_logic_compare',
                            id: 'ta_cmp',
                            fields: { OP: 'GT' },
                            inputs: {
                              A: { block: { type: 'robot_get_temperature', id: 'ta_temp' } },
                              B: { block: { type: 'robot_number', id: 'ta_thresh', fields: { NUM: 30 } } },
                            },
                          },
                        },
                        DO0: {
                          block: {
                            type: 'robot_set_led_color',
                            id: 'ta_red',
                            inputs: { R: { block: { type: 'robot_number', id: 'ta_red_r', fields: { NUM: 255 } } }, G: { block: { type: 'robot_number', id: 'ta_red_g', fields: { NUM: 0 } } }, B: { block: { type: 'robot_number', id: 'ta_red_b', fields: { NUM: 0 } } } },
                            next: {
                              block: {
                                type: 'robot_play_tone',
                                id: 'ta_tone',
                                inputs: { FREQ: { block: { type: 'robot_number', id: 'ta_tone_f', fields: { NUM: 1000 } } }, DURATION: { block: { type: 'robot_number', id: 'ta_tone_dur', fields: { NUM: 300 } } } },
                                next: {
                                  block: {
                                    type: 'robot_display_text',
                                    id: 'ta_hot',
                                    inputs: {
                                      TEXT: { block: { type: 'robot_text', id: 'ta_htxt', fields: { TEXT: 'HOT!' } } },
                                    },
                                  },
                                },
                              },
                            },
                          },
                        },
                        ELSE: {
                          block: {
                            type: 'robot_set_led_color',
                            id: 'ta_grn',
                            inputs: { R: { block: { type: 'robot_number', id: 'ta_grn_r', fields: { NUM: 0 } } }, G: { block: { type: 'robot_number', id: 'ta_grn_g', fields: { NUM: 200 } } }, B: { block: { type: 'robot_number', id: 'ta_grn_b', fields: { NUM: 0 } } } },
                            next: {
                              block: {
                                type: 'robot_display_text',
                                id: 'ta_ok',
                                inputs: {
                                  TEXT: { block: { type: 'robot_text', id: 'ta_oktxt', fields: { TEXT: 'OK' } } },
                                },
                              },
                            },
                          },
                        },
                      },
                      next: {
                        block: {
                          type: 'robot_wait',
                          id: 'ta_wait',
                          inputs: { SECONDS: { block: { type: 'robot_number', id: 'ta_wait_s', fields: { NUM: 1 } } } },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      ],
    },
  },
  code: `def main():
    for count in range(5):
        if robot.get_temperature() > 30:
            robot.set_led_color(255, 0, 0)
            robot.play_tone(1000, 300)
            robot.display('HOT!')
        else:
            robot.set_led_color(0, 200, 0)
            robot.display('OK')
        robot.wait(1)
main()
`,
};

// ─── 11. Sound-Activated Robot ────────────────────────────────────────────────
const soundActivated: SampleProject = {
  id: 'sound-activated',
  name: 'Sound-Activated Robot',
  difficulty: 'Intermediate',
  description: 'The robot listens for noise. When sound is detected it bursts forward, blinks its LED, then stops. Demonstrates event-driven logic using a digital boolean sensor.',
  concepts: ['Sound Sensor', 'Event-Driven Logic', 'Motor Control', 'Conditionals'],
  blocks: {
    blocks: {
      languageVersion: 0,
      blocks: [
        {
          type: 'robot_when_start',
          id: 'sad_start',
          x: 30,
          y: 30,
          inputs: {
            DO: {
              block: {
                type: 'controls_repeat_ext',
                id: 'sad_repeat',
                inputs: {
                  TIMES: { block: { type: 'robot_number', id: 'sad_n20', fields: { NUM: 20 } } },
                  DO: {
                    block: {
                      type: 'controls_if',
                      id: 'sad_if',
                      extraState: { hasElse: true },
                      inputs: {
                        IF0: { block: { type: 'robot_get_sound', id: 'sad_snd' } },
                        DO0: {
                          block: {
                            type: 'robot_motor_forward',
                            id: 'sad_fwd',
                            inputs: { SPEED: { block: { type: 'robot_number', id: 'sad_fwd_spd', fields: { NUM: 150 } } } },
                            next: {
                              block: {
                                type: 'robot_wait',
                                id: 'sad_wmv',
                                inputs: { SECONDS: { block: { type: 'robot_number', id: 'sad_wmv_s', fields: { NUM: 1 } } } },
                                next: {
                                  block: {
                                    type: 'robot_motor_stop',
                                    id: 'sad_stop',
                                    next: {
                                      block: {
                                        type: 'robot_blink_led',
                                        id: 'sad_blink',
                                        inputs: { TIMES: { block: { type: 'robot_number', id: 'sad_blink_t', fields: { NUM: 2 } } }, DELAY_MS: { block: { type: 'robot_number', id: 'sad_blink_dm', fields: { NUM: 200 } } } },
                                      },
                                    },
                                  },
                                },
                              },
                            },
                          },
                        },
                        ELSE: {
                          block: {
                            type: 'robot_set_led_brightness',
                            id: 'sad_dim',
                            inputs: { VALUE: { block: { type: 'robot_number', id: 'sad_dim_v', fields: { NUM: 50 } } } },
                            next: {
                              block: {
                                type: 'robot_wait',
                                id: 'sad_wlisten',
                                inputs: { SECONDS: { block: { type: 'robot_number', id: 'sad_wlisten_s', fields: { NUM: 0.5 } } } },
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      ],
    },
  },
  code: `def main():
    for count in range(20):
        if robot.get_sound():
            robot.move_forward(150)
            robot.wait(1)
            robot.stop()
            robot.blink_led(2, 200)
        else:
            robot.set_led_brightness(50)
            robot.wait(0.5)
main()
`,
};

// ─── 12. IR Fence Guard ───────────────────────────────────────────────────────
const irFenceGuard: SampleProject = {
  id: 'ir-fence-guard',
  name: 'IR Fence Guard',
  difficulty: 'Intermediate',
  description: 'Use a proximity sensor as a virtual trip wire. When an object comes within 15 cm the robot raises a servo barrier, fires an alarm tone, and lights a warning LED. Resets after 2 seconds.',
  concepts: ['Distance Sensor', 'Servo', 'Proximity', 'Alert Sequence'],
  blocks: {
    blocks: {
      languageVersion: 0,
      blocks: [
        {
          type: 'robot_when_start',
          id: 'ifg_start',
          x: 30,
          y: 30,
          inputs: {
            DO: {
              block: {
                type: 'controls_repeat_ext',
                id: 'ifg_repeat',
                inputs: {
                  TIMES: { block: { type: 'robot_number', id: 'ifg_n20', fields: { NUM: 20 } } },
                  DO: {
                    block: {
                      type: 'controls_if',
                      id: 'ifg_if',
                      extraState: { hasElse: true },
                      inputs: {
                        IF0: {
                          block: {
                            type: 'robot_logic_compare',
                            id: 'ifg_cmp',
                            fields: { OP: 'LT' },
                            inputs: {
                              A: { block: { type: 'robot_get_distance', id: 'ifg_dist' } },
                              B: { block: { type: 'robot_number', id: 'ifg_thresh', fields: { NUM: 15 } } },
                            },
                          },
                        },
                        DO0: {
                          block: {
                            type: 'robot_set_led_color',
                            id: 'ifg_red',
                            inputs: { R: { block: { type: 'robot_number', id: 'ifg_red_r', fields: { NUM: 255 } } }, G: { block: { type: 'robot_number', id: 'ifg_red_g', fields: { NUM: 0 } } }, B: { block: { type: 'robot_number', id: 'ifg_red_b', fields: { NUM: 0 } } } },
                            next: {
                              block: {
                                type: 'robot_play_tone',
                                id: 'ifg_tone',
                                inputs: { FREQ: { block: { type: 'robot_number', id: 'ifg_tone_f', fields: { NUM: 880 } } }, DURATION: { block: { type: 'robot_number', id: 'ifg_tone_dur', fields: { NUM: 500 } } } },
                                next: {
                                  block: {
                                    type: 'robot_set_servo',
                                    id: 'ifg_up',
                                    inputs: { ANGLE: { block: { type: 'robot_number', id: 'ifg_up_a', fields: { NUM: 0 } } } },
                                    next: {
                                      block: {
                                        type: 'robot_display_text',
                                        id: 'ifg_disp',
                                        inputs: {
                                          TEXT: { block: { type: 'robot_text', id: 'ifg_txt', fields: { TEXT: 'INTRUDER!' } } },
                                        },
                                        next: {
                                          block: {
                                            type: 'robot_wait',
                                            id: 'ifg_walert',
                                            inputs: { SECONDS: { block: { type: 'robot_number', id: 'ifg_walert_s', fields: { NUM: 2 } } } },
                                            next: {
                                              block: {
                                                type: 'robot_set_servo',
                                                id: 'ifg_down',
                                                inputs: { ANGLE: { block: { type: 'robot_number', id: 'ifg_down_a', fields: { NUM: 90 } } } },
                                                next: {
                                                  block: {
                                                    type: 'robot_set_led_color',
                                                    id: 'ifg_grn',
                                                    inputs: { R: { block: { type: 'robot_number', id: 'ifg_grn_r', fields: { NUM: 0 } } }, G: { block: { type: 'robot_number', id: 'ifg_grn_g', fields: { NUM: 200 } } }, B: { block: { type: 'robot_number', id: 'ifg_grn_b', fields: { NUM: 0 } } } },
                                                    next: {
                                                      block: {
                                                        type: 'robot_display_text',
                                                        id: 'ifg_clr',
                                                        inputs: {
                                                          TEXT: { block: { type: 'robot_text', id: 'ifg_clrtxt', fields: { TEXT: 'CLEAR' } } },
                                                        },
                                                      },
                                                    },
                                                  },
                                                },
                                              },
                                            },
                                          },
                                        },
                                      },
                                    },
                                  },
                                },
                              },
                            },
                          },
                        },
                        ELSE: {
                          block: {
                            type: 'robot_set_led_brightness',
                            id: 'ifg_idle',
                            inputs: { VALUE: { block: { type: 'robot_number', id: 'ifg_idle_v', fields: { NUM: 80 } } } },
                            next: {
                              block: {
                                type: 'robot_wait',
                                id: 'ifg_widle',
                                inputs: { SECONDS: { block: { type: 'robot_number', id: 'ifg_widle_s', fields: { NUM: 0.5 } } } },
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      ],
    },
  },
  code: `def main():
    for count in range(20):
        if robot.get_distance() < 15:
            robot.set_led_color(255, 0, 0)
            robot.play_tone(880, 500)
            robot.set_servo(0)
            robot.display('INTRUDER!')
            robot.wait(2)
            robot.set_servo(90)
            robot.set_led_color(0, 200, 0)
            robot.display('CLEAR')
        else:
            robot.set_led_brightness(80)
            robot.wait(0.5)
main()
`,
};

// ─── 13. Patrol and Scan ─────────────────────────────────────────────────────
const patrolAndScan: SampleProject = {
  id: 'patrol-and-scan',
  name: 'Patrol and Scan',
  difficulty: 'Advanced',
  description: 'The robot patrols a path, stops on detecting an obstacle, sweeps its servo sensor left then right to evaluate the environment, turns to find a clear route, and resumes. Combines motor control, servo scanning, and ultrasonic sensing.',
  concepts: ['Servo Scanning', 'Obstacle Detection', 'Motor Control', 'Decision Logic'],
  blocks: {
    blocks: {
      languageVersion: 0,
      blocks: [
        {
          type: 'robot_when_start',
          id: 'ps_start',
          x: 30,
          y: 30,
          inputs: {
            DO: {
              block: {
                type: 'controls_repeat_ext',
                id: 'ps_repeat',
                inputs: {
                  TIMES: { block: { type: 'robot_number', id: 'ps_n8', fields: { NUM: 8 } } },
                  DO: {
                    block: {
                      type: 'robot_motor_forward',
                      id: 'ps_fwd',
                      inputs: { SPEED: { block: { type: 'robot_number', id: 'ps_fwd_spd', fields: { NUM: 180 } } } },
                      next: {
                        block: {
                          type: 'robot_wait',
                          id: 'ps_wmv',
                          inputs: { SECONDS: { block: { type: 'robot_number', id: 'ps_wmv_s', fields: { NUM: 0.5 } } } },
                          next: {
                            block: {
                              type: 'controls_if',
                              id: 'ps_if',
                              extraState: { hasElse: true },
                              inputs: {
                                IF0: {
                                  block: {
                                    type: 'robot_logic_compare',
                                    id: 'ps_cmp',
                                    fields: { OP: 'LT' },
                                    inputs: {
                                      A: { block: { type: 'robot_get_ultrasonic', id: 'ps_us' } },
                                      B: { block: { type: 'robot_number', id: 'ps_thresh', fields: { NUM: 20 } } },
                                    },
                                  },
                                },
                                DO0: {
                                  block: {
                                    type: 'robot_motor_stop',
                                    id: 'ps_stop1',
                                    next: {
                                      block: {
                                        type: 'robot_set_servo',
                                        id: 'ps_sv30',
                                        inputs: { ANGLE: { block: { type: 'robot_number', id: 'ps_sv30_a', fields: { NUM: 30 } } } },
                                        next: {
                                          block: {
                                            type: 'robot_wait',
                                            id: 'ps_wscan1',
                                            inputs: { SECONDS: { block: { type: 'robot_number', id: 'ps_wscan1_s', fields: { NUM: 0.3 } } } },
                                            next: {
                                              block: {
                                                type: 'robot_display_text',
                                                id: 'ps_disp1',
                                                inputs: {
                                                  TEXT: { block: { type: 'robot_text', id: 'ps_txt1', fields: { TEXT: 'SCAN LEFT' } } },
                                                },
                                                next: {
                                                  block: {
                                                    type: 'robot_set_servo',
                                                    id: 'ps_sv150',
                                                    inputs: { ANGLE: { block: { type: 'robot_number', id: 'ps_sv150_a', fields: { NUM: 150 } } } },
                                                    next: {
                                                      block: {
                                                        type: 'robot_wait',
                                                        id: 'ps_wscan2',
                                                        inputs: { SECONDS: { block: { type: 'robot_number', id: 'ps_wscan2_s', fields: { NUM: 0.3 } } } },
                                                        next: {
                                                          block: {
                                                            type: 'robot_display_text',
                                                            id: 'ps_disp2',
                                                            inputs: {
                                                              TEXT: { block: { type: 'robot_text', id: 'ps_txt2', fields: { TEXT: 'SCAN RIGHT' } } },
                                                            },
                                                            next: {
                                                              block: {
                                                                type: 'robot_set_servo',
                                                                id: 'ps_sv90b',
                                                                inputs: { ANGLE: { block: { type: 'robot_number', id: 'ps_sv90b_a', fields: { NUM: 90 } } } },
                                                                next: {
                                                                  block: {
                                                                    type: 'robot_motor_turn_right',
                                                                    id: 'ps_turnr',
                                                                    inputs: { SPEED: { block: { type: 'robot_number', id: 'ps_turnr_spd', fields: { NUM: 150 } } } },
                                                                    next: {
                                                                      block: {
                                                                        type: 'robot_wait',
                                                                        id: 'ps_wturn',
                                                                        inputs: { SECONDS: { block: { type: 'robot_number', id: 'ps_wturn_s', fields: { NUM: 0.5 } } } },
                                                                        next: {
                                                                          block: {
                                                                            type: 'robot_motor_stop',
                                                                            id: 'ps_stop2',
                                                                          },
                                                                        },
                                                                      },
                                                                    },
                                                                  },
                                                                },
                                                              },
                                                            },
                                                          },
                                                        },
                                                      },
                                                    },
                                                  },
                                                },
                                              },
                                            },
                                          },
                                        },
                                      },
                                    },
                                  },
                                },
                                ELSE: {
                                  block: {
                                    type: 'robot_set_led_color',
                                    id: 'ps_grn',
                                    inputs: { R: { block: { type: 'robot_number', id: 'ps_grn_r', fields: { NUM: 0 } } }, G: { block: { type: 'robot_number', id: 'ps_grn_g', fields: { NUM: 200 } } }, B: { block: { type: 'robot_number', id: 'ps_grn_b', fields: { NUM: 0 } } } },
                                  },
                                },
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      ],
    },
  },
  code: `def main():
    for count in range(8):
        robot.move_forward(180)
        robot.wait(0.5)
        if robot.get_ultrasonic() < 20:
            robot.stop()
            robot.set_servo(30)
            robot.wait(0.3)
            robot.display('SCAN LEFT')
            robot.set_servo(150)
            robot.wait(0.3)
            robot.display('SCAN RIGHT')
            robot.set_servo(90)
            robot.motor_turn_right(150)
            robot.wait(0.5)
            robot.stop()
        else:
            robot.set_led_color(0, 200, 0)
main()
`,
};

// ─── 14. Auto Parking ─────────────────────────────────────────────────────────
const autoParking: SampleProject = {
  id: 'auto-parking',
  name: 'Auto Parking',
  difficulty: 'Advanced',
  description: 'Creep forward slowly toward a wall. While farther than 20 cm keep approaching. Once within 20 cm stop precisely, confirm with a beep, and show "PARKED" in green. Models a real-world parking assist system.',
  concepts: ['Ultrasonic Sensor', 'Threshold Stopping', 'Motor Control', 'Precision Control'],
  blocks: {
    blocks: {
      languageVersion: 0,
      blocks: [
        {
          type: 'robot_when_start',
          id: 'ap_start',
          x: 30,
          y: 30,
          inputs: {
            DO: {
              block: {
                type: 'robot_set_led_color',
                id: 'ap_blue',
                inputs: { R: { block: { type: 'robot_number', id: 'ap_blue_r', fields: { NUM: 0 } } }, G: { block: { type: 'robot_number', id: 'ap_blue_g', fields: { NUM: 0 } } }, B: { block: { type: 'robot_number', id: 'ap_blue_b', fields: { NUM: 200 } } } },
                next: {
                  block: {
                    type: 'robot_display_text',
                    id: 'ap_disp_init',
                    inputs: {
                      TEXT: { block: { type: 'robot_text', id: 'ap_itxt', fields: { TEXT: 'PARKING...' } } },
                    },
                    next: {
                      block: {
                        type: 'controls_repeat_ext',
                        id: 'ap_repeat',
                        inputs: {
                          TIMES: { block: { type: 'robot_number', id: 'ap_n20', fields: { NUM: 20 } } },
                          DO: {
                            block: {
                              type: 'controls_if',
                              id: 'ap_if',
                              extraState: { hasElse: true },
                              inputs: {
                                IF0: {
                                  block: {
                                    type: 'robot_logic_compare',
                                    id: 'ap_cmp',
                                    fields: { OP: 'GT' },
                                    inputs: {
                                      A: { block: { type: 'robot_get_ultrasonic', id: 'ap_us' } },
                                      B: { block: { type: 'robot_number', id: 'ap_thresh', fields: { NUM: 30 } } },
                                    },
                                  },
                                },
                                DO0: {
                                  block: {
                                    type: 'robot_motor_forward',
                                    id: 'ap_fwd',
                                    inputs: { SPEED: { block: { type: 'robot_number', id: 'ap_fwd_spd', fields: { NUM: 80 } } } },
                                    next: {
                                      block: {
                                        type: 'robot_wait',
                                        id: 'ap_wcreep',
                                        inputs: { SECONDS: { block: { type: 'robot_number', id: 'ap_wcreep_s', fields: { NUM: 0.2 } } } },
                                        next: {
                                          block: {
                                            type: 'robot_motor_stop',
                                            id: 'ap_stop_creep',
                                          },
                                        },
                                      },
                                    },
                                  },
                                },
                                ELSE: {
                                  block: {
                                    type: 'robot_motor_stop',
                                    id: 'ap_stop_park',
                                    next: {
                                      block: {
                                        type: 'robot_play_tone',
                                        id: 'ap_beep',
                                        inputs: { FREQ: { block: { type: 'robot_number', id: 'ap_beep_f', fields: { NUM: 440 } } }, DURATION: { block: { type: 'robot_number', id: 'ap_beep_dur', fields: { NUM: 200 } } } },
                                        next: {
                                          block: {
                                            type: 'robot_set_led_color',
                                            id: 'ap_grn',
                                            inputs: { R: { block: { type: 'robot_number', id: 'ap_grn_r', fields: { NUM: 0 } } }, G: { block: { type: 'robot_number', id: 'ap_grn_g', fields: { NUM: 200 } } }, B: { block: { type: 'robot_number', id: 'ap_grn_b', fields: { NUM: 0 } } } },
                                            next: {
                                              block: {
                                                type: 'robot_display_text',
                                                id: 'ap_disp_done',
                                                inputs: {
                                                  TEXT: { block: { type: 'robot_text', id: 'ap_dtxt', fields: { TEXT: 'PARKED' } } },
                                                },
                                              },
                                            },
                                          },
                                        },
                                      },
                                    },
                                  },
                                },
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      ],
    },
  },
  code: `def main():
    robot.set_led_color(0, 0, 200)
    robot.display('PARKING...')
    for count in range(20):
        if robot.get_ultrasonic() > 30:
            robot.move_forward(80)
            robot.wait(0.2)
            robot.stop()
        else:
            robot.stop()
            robot.play_tone(440, 200)
            robot.set_led_color(0, 200, 0)
            robot.display('PARKED')
main()
`,
};

// ─── 15. Environment Monitor ──────────────────────────────────────────────────
const environmentMonitor: SampleProject = {
  id: 'environment-monitor',
  name: 'Environment Monitor',
  difficulty: 'Advanced',
  description: 'Multiplex three sensors every second: temperature drives the LED colour (warm/cool), light level dims the LED in darkness, and sound triggers a notification tone. Demonstrates multi-sensor system coordination.',
  concepts: ['Multi-Sensor', 'System Coordination', 'LED Output', 'Conditional Logic'],
  blocks: {
    blocks: {
      languageVersion: 0,
      blocks: [
        {
          type: 'robot_when_start',
          id: 'em_start',
          x: 30,
          y: 30,
          inputs: {
            DO: {
              block: {
                type: 'controls_repeat_ext',
                id: 'em_repeat',
                inputs: {
                  TIMES: { block: { type: 'robot_number', id: 'em_n10', fields: { NUM: 10 } } },
                  DO: {
                    block: {
                      type: 'controls_if',
                      id: 'em_if_temp',
                      extraState: { hasElse: true },
                      inputs: {
                        IF0: {
                          block: {
                            type: 'robot_logic_compare',
                            id: 'em_cmp_temp',
                            fields: { OP: 'GT' },
                            inputs: {
                              A: { block: { type: 'robot_get_temperature', id: 'em_temp' } },
                              B: { block: { type: 'robot_number', id: 'em_t28', fields: { NUM: 28 } } },
                            },
                          },
                        },
                        DO0: {
                          block: {
                            type: 'robot_set_led_color',
                            id: 'em_warm',
                            inputs: { R: { block: { type: 'robot_number', id: 'em_warm_r', fields: { NUM: 255 } } }, G: { block: { type: 'robot_number', id: 'em_warm_g', fields: { NUM: 80 } } }, B: { block: { type: 'robot_number', id: 'em_warm_b', fields: { NUM: 0 } } } },
                            next: {
                              block: {
                                type: 'robot_display_text',
                                id: 'em_dwarm',
                                inputs: {
                                  TEXT: { block: { type: 'robot_text', id: 'em_twarm', fields: { TEXT: 'WARM' } } },
                                },
                              },
                            },
                          },
                        },
                        ELSE: {
                          block: {
                            type: 'robot_set_led_color',
                            id: 'em_cool',
                            inputs: { R: { block: { type: 'robot_number', id: 'em_cool_r', fields: { NUM: 0 } } }, G: { block: { type: 'robot_number', id: 'em_cool_g', fields: { NUM: 150 } } }, B: { block: { type: 'robot_number', id: 'em_cool_b', fields: { NUM: 255 } } } },
                            next: {
                              block: {
                                type: 'robot_display_text',
                                id: 'em_dcool',
                                inputs: {
                                  TEXT: { block: { type: 'robot_text', id: 'em_tcool', fields: { TEXT: 'COOL' } } },
                                },
                              },
                            },
                          },
                        },
                      },
                      next: {
                        block: {
                          type: 'controls_if',
                          id: 'em_if_light',
                          inputs: {
                            IF0: {
                              block: {
                                type: 'robot_logic_compare',
                                id: 'em_cmp_light',
                                fields: { OP: 'LT' },
                                inputs: {
                                  A: { block: { type: 'robot_get_light', id: 'em_lux' } },
                                  B: { block: { type: 'robot_number', id: 'em_l300', fields: { NUM: 300 } } },
                                },
                              },
                            },
                            DO0: {
                              block: {
                                type: 'robot_set_led_brightness',
                                id: 'em_dim',
                                inputs: { VALUE: { block: { type: 'robot_number', id: 'em_dim_v', fields: { NUM: 200 } } } },
                                next: {
                                  block: {
                                    type: 'robot_display_text',
                                    id: 'em_ddark',
                                    inputs: {
                                      TEXT: { block: { type: 'robot_text', id: 'em_tdark', fields: { TEXT: 'DARK' } } },
                                    },
                                  },
                                },
                              },
                            },
                          },
                          next: {
                            block: {
                              type: 'controls_if',
                              id: 'em_if_sound',
                              inputs: {
                                IF0: { block: { type: 'robot_get_sound', id: 'em_snd' } },
                                DO0: {
                                  block: {
                                    type: 'robot_play_tone',
                                    id: 'em_tone',
                                    inputs: { FREQ: { block: { type: 'robot_number', id: 'em_tone_f', fields: { NUM: 600 } } }, DURATION: { block: { type: 'robot_number', id: 'em_tone_dur', fields: { NUM: 200 } } } },
                                  },
                                },
                              },
                              next: {
                                block: {
                                  type: 'robot_wait',
                                  id: 'em_wait',
                                  inputs: { SECONDS: { block: { type: 'robot_number', id: 'em_wait_s', fields: { NUM: 1 } } } },
                                },
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      ],
    },
  },
  code: `def main():
    for count in range(10):
        if robot.get_temperature() > 28:
            robot.set_led_color(255, 80, 0)
            robot.display('WARM')
        else:
            robot.set_led_color(0, 150, 255)
            robot.display('COOL')
        if robot.get_light() < 300:
            robot.set_led_brightness(200)
            robot.display('DARK')
        if robot.get_sound():
            robot.play_tone(600, 200)
        robot.wait(1)
main()
`,
};

// ─── 16. Autonomous Navigator ─────────────────────────────────────────────────
const autonomousNavigator: SampleProject = {
  id: 'autonomous-navigator',
  name: 'Autonomous Navigator',
  difficulty: 'Expert',
  description: 'Fuse ultrasonic and IR sensors to make autonomous navigation decisions: sweep the servo when a frontal obstacle appears, swerve right on a detected lateral object, or accelerate forward on a clear path. Combines multi-sensor fusion with servo scanning and proportional motor control.',
  concepts: ['Sensor Fusion', 'Autonomous Navigation', 'Servo Scanning', 'Multi-Sensor', 'Motor Control'],
  blocks: {
    blocks: {
      languageVersion: 0,
      blocks: [
        {
          type: 'robot_when_start',
          id: 'an_start',
          x: 30,
          y: 30,
          inputs: {
            DO: {
              block: {
                type: 'controls_repeat_ext',
                id: 'an_repeat',
                inputs: {
                  TIMES: { block: { type: 'robot_number', id: 'an_n15', fields: { NUM: 15 } } },
                  DO: {
                    block: {
                      type: 'controls_if',
                      id: 'an_if_us',
                      extraState: { hasElse: true },
                      inputs: {
                        IF0: {
                          block: {
                            type: 'robot_logic_compare',
                            id: 'an_cmp_us',
                            fields: { OP: 'LT' },
                            inputs: {
                              A: { block: { type: 'robot_get_ultrasonic', id: 'an_us' } },
                              B: { block: { type: 'robot_number', id: 'an_us20', fields: { NUM: 20 } } },
                            },
                          },
                        },
                        DO0: {
                          block: {
                            type: 'robot_motor_stop',
                            id: 'an_stop1',
                            next: {
                              block: {
                                type: 'robot_set_servo',
                                id: 'an_sv30',
                                inputs: { ANGLE: { block: { type: 'robot_number', id: 'an_sv30_a', fields: { NUM: 30 } } } },
                                next: {
                                  block: {
                                    type: 'robot_wait',
                                    id: 'an_wscan1',
                                    inputs: { SECONDS: { block: { type: 'robot_number', id: 'an_wscan1_s', fields: { NUM: 0.2 } } } },
                                    next: {
                                      block: {
                                        type: 'robot_set_servo',
                                        id: 'an_sv150',
                                        inputs: { ANGLE: { block: { type: 'robot_number', id: 'an_sv150_a', fields: { NUM: 150 } } } },
                                        next: {
                                          block: {
                                            type: 'robot_wait',
                                            id: 'an_wscan2',
                                            inputs: { SECONDS: { block: { type: 'robot_number', id: 'an_wscan2_s', fields: { NUM: 0.2 } } } },
                                            next: {
                                              block: {
                                                type: 'robot_set_servo',
                                                id: 'an_sv90',
                                                inputs: { ANGLE: { block: { type: 'robot_number', id: 'an_sv90_a', fields: { NUM: 90 } } } },
                                                next: {
                                                  block: {
                                                    type: 'robot_set_led_color',
                                                    id: 'an_orange',
                                                    inputs: { R: { block: { type: 'robot_number', id: 'an_orange_r', fields: { NUM: 255 } } }, G: { block: { type: 'robot_number', id: 'an_orange_g', fields: { NUM: 100 } } }, B: { block: { type: 'robot_number', id: 'an_orange_b', fields: { NUM: 0 } } } },
                                                    next: {
                                                      block: {
                                                        type: 'robot_motor_turn_left',
                                                        id: 'an_turnl',
                                                        inputs: { SPEED: { block: { type: 'robot_number', id: 'an_turnl_spd', fields: { NUM: 160 } } } },
                                                        next: {
                                                          block: {
                                                            type: 'robot_wait',
                                                            id: 'an_wturn',
                                                            inputs: { SECONDS: { block: { type: 'robot_number', id: 'an_wturn_s', fields: { NUM: 0.4 } } } },
                                                            next: {
                                                              block: {
                                                                type: 'robot_motor_stop',
                                                                id: 'an_stop2',
                                                              },
                                                            },
                                                          },
                                                        },
                                                      },
                                                    },
                                                  },
                                                },
                                              },
                                            },
                                          },
                                        },
                                      },
                                    },
                                  },
                                },
                              },
                            },
                          },
                        },
                        ELSE: {
                          block: {
                            type: 'controls_if',
                            id: 'an_if_ir',
                            extraState: { hasElse: true },
                            inputs: {
                              IF0: { block: { type: 'robot_get_ir', id: 'an_ir' } },
                              DO0: {
                                block: {
                                  type: 'robot_motor_turn_right',
                                  id: 'an_swerve',
                                  inputs: { SPEED: { block: { type: 'robot_number', id: 'an_swerve_spd', fields: { NUM: 120 } } } },
                                  next: {
                                    block: {
                                      type: 'robot_wait',
                                      id: 'an_wswerve',
                                      inputs: { SECONDS: { block: { type: 'robot_number', id: 'an_wswerve_s', fields: { NUM: 0.3 } } } },
                                      next: {
                                        block: {
                                          type: 'robot_motor_stop',
                                          id: 'an_stop3',
                                        },
                                      },
                                    },
                                  },
                                },
                              },
                              ELSE: {
                                block: {
                                  type: 'robot_motor_forward',
                                  id: 'an_fwd',
                                  inputs: { SPEED: { block: { type: 'robot_number', id: 'an_fwd_spd', fields: { NUM: 200 } } } },
                                  next: {
                                    block: {
                                      type: 'robot_wait',
                                      id: 'an_wfwd',
                                      inputs: { SECONDS: { block: { type: 'robot_number', id: 'an_wfwd_s', fields: { NUM: 0.3 } } } },
                                      next: {
                                        block: {
                                          type: 'robot_motor_stop',
                                          id: 'an_stop4',
                                          next: {
                                            block: {
                                              type: 'robot_set_led_color',
                                              id: 'an_grn',
                                              inputs: { R: { block: { type: 'robot_number', id: 'an_grn_r', fields: { NUM: 0 } } }, G: { block: { type: 'robot_number', id: 'an_grn_g', fields: { NUM: 200 } } }, B: { block: { type: 'robot_number', id: 'an_grn_b', fields: { NUM: 0 } } } },
                                            },
                                          },
                                        },
                                      },
                                    },
                                  },
                                },
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      ],
    },
  },
  code: `def main():
    for count in range(15):
        if robot.get_ultrasonic() < 20:
            robot.stop()
            robot.set_servo(30)
            robot.wait(0.2)
            robot.set_servo(150)
            robot.wait(0.2)
            robot.set_servo(90)
            robot.set_led_color(255, 100, 0)
            robot.motor_turn_left(160)
            robot.wait(0.4)
            robot.stop()
        else:
            if robot.get_ir():
                robot.motor_turn_right(120)
                robot.wait(0.3)
                robot.stop()
            else:
                robot.move_forward(200)
                robot.wait(0.3)
                robot.stop()
                robot.set_led_color(0, 200, 0)
main()
`,
};

// ─── 17. Robot Alarm System ───────────────────────────────────────────────────
const robotAlarmSystem: SampleProject = {
  id: 'robot-alarm-system',
  name: 'Robot Alarm System',
  difficulty: 'Expert',
  description: 'A three-tier security monitor. IR detection raises the highest alert (red, 1200 Hz), sound raises a medium alarm (amber, 800 Hz), and close proximity triggers a low alert (magenta, 600 Hz). All-clear shows a dim green "ARMED" state. Demonstrates complex nested conditional logic.',
  concepts: ['Multi-Sensor Alarm', 'Priority Logic', 'Nested Conditionals', 'IR Sensor', 'Sound Sensor'],
  blocks: {
    blocks: {
      languageVersion: 0,
      blocks: [
        {
          type: 'robot_when_start',
          id: 'ras_start',
          x: 30,
          y: 30,
          inputs: {
            DO: {
              block: {
                type: 'controls_repeat_ext',
                id: 'ras_repeat',
                inputs: {
                  TIMES: { block: { type: 'robot_number', id: 'ras_n30', fields: { NUM: 30 } } },
                  DO: {
                    block: {
                      type: 'controls_if',
                      id: 'ras_if_ir',
                      extraState: { hasElse: true },
                      inputs: {
                        IF0: { block: { type: 'robot_get_ir', id: 'ras_ir' } },
                        DO0: {
                          block: {
                            type: 'robot_set_led_color',
                            id: 'ras_red',
                            inputs: { R: { block: { type: 'robot_number', id: 'ras_red_r', fields: { NUM: 255 } } }, G: { block: { type: 'robot_number', id: 'ras_red_g', fields: { NUM: 0 } } }, B: { block: { type: 'robot_number', id: 'ras_red_b', fields: { NUM: 0 } } } },
                            next: {
                              block: {
                                type: 'robot_play_tone',
                                id: 'ras_t1',
                                inputs: { FREQ: { block: { type: 'robot_number', id: 'ras_t1_f', fields: { NUM: 1200 } } }, DURATION: { block: { type: 'robot_number', id: 'ras_t1_dur', fields: { NUM: 200 } } } },
                                next: {
                                  block: {
                                    type: 'robot_display_text',
                                    id: 'ras_d1',
                                    inputs: {
                                      TEXT: { block: { type: 'robot_text', id: 'ras_txt1', fields: { TEXT: 'IR ALERT' } } },
                                    },
                                    next: {
                                      block: {
                                        type: 'robot_blink_led',
                                        id: 'ras_blink',
                                        inputs: { TIMES: { block: { type: 'robot_number', id: 'ras_blink_t', fields: { NUM: 3 } } }, DELAY_MS: { block: { type: 'robot_number', id: 'ras_blink_dm', fields: { NUM: 150 } } } },
                                      },
                                    },
                                  },
                                },
                              },
                            },
                          },
                        },
                        ELSE: {
                          block: {
                            type: 'controls_if',
                            id: 'ras_if_snd',
                            extraState: { hasElse: true },
                            inputs: {
                              IF0: { block: { type: 'robot_get_sound', id: 'ras_snd' } },
                              DO0: {
                                block: {
                                  type: 'robot_set_led_color',
                                  id: 'ras_amber',
                                  inputs: { R: { block: { type: 'robot_number', id: 'ras_amber_r', fields: { NUM: 255 } } }, G: { block: { type: 'robot_number', id: 'ras_amber_g', fields: { NUM: 150 } } }, B: { block: { type: 'robot_number', id: 'ras_amber_b', fields: { NUM: 0 } } } },
                                  next: {
                                    block: {
                                      type: 'robot_play_tone',
                                      id: 'ras_t2',
                                      inputs: { FREQ: { block: { type: 'robot_number', id: 'ras_t2_f', fields: { NUM: 800 } } }, DURATION: { block: { type: 'robot_number', id: 'ras_t2_dur', fields: { NUM: 300 } } } },
                                      next: {
                                        block: {
                                          type: 'robot_display_text',
                                          id: 'ras_d2',
                                          inputs: {
                                            TEXT: { block: { type: 'robot_text', id: 'ras_txt2', fields: { TEXT: 'SOUND ALERT' } } },
                                          },
                                        },
                                      },
                                    },
                                  },
                                },
                              },
                              ELSE: {
                                block: {
                                  type: 'controls_if',
                                  id: 'ras_if_prox',
                                  extraState: { hasElse: true },
                                  inputs: {
                                    IF0: {
                                      block: {
                                        type: 'robot_logic_compare',
                                        id: 'ras_cmp',
                                        fields: { OP: 'LT' },
                                        inputs: {
                                          A: { block: { type: 'robot_get_ultrasonic', id: 'ras_us' } },
                                          B: { block: { type: 'robot_number', id: 'ras_us15', fields: { NUM: 15 } } },
                                        },
                                      },
                                    },
                                    DO0: {
                                      block: {
                                        type: 'robot_set_led_color',
                                        id: 'ras_magenta',
                                        inputs: { R: { block: { type: 'robot_number', id: 'ras_magenta_r', fields: { NUM: 255 } } }, G: { block: { type: 'robot_number', id: 'ras_magenta_g', fields: { NUM: 0 } } }, B: { block: { type: 'robot_number', id: 'ras_magenta_b', fields: { NUM: 255 } } } },
                                        next: {
                                          block: {
                                            type: 'robot_play_tone',
                                            id: 'ras_t3',
                                            inputs: { FREQ: { block: { type: 'robot_number', id: 'ras_t3_f', fields: { NUM: 600 } } }, DURATION: { block: { type: 'robot_number', id: 'ras_t3_dur', fields: { NUM: 400 } } } },
                                            next: {
                                              block: {
                                                type: 'robot_display_text',
                                                id: 'ras_d3',
                                                inputs: {
                                                  TEXT: { block: { type: 'robot_text', id: 'ras_txt3', fields: { TEXT: 'PROXIMITY!' } } },
                                                },
                                              },
                                            },
                                          },
                                        },
                                      },
                                    },
                                    ELSE: {
                                      block: {
                                        type: 'robot_set_led_color',
                                        id: 'ras_armed',
                                        inputs: { R: { block: { type: 'robot_number', id: 'ras_armed_r', fields: { NUM: 0 } } }, G: { block: { type: 'robot_number', id: 'ras_armed_g', fields: { NUM: 80 } } }, B: { block: { type: 'robot_number', id: 'ras_armed_b', fields: { NUM: 0 } } } },
                                        next: {
                                          block: {
                                            type: 'robot_display_text',
                                            id: 'ras_d4',
                                            inputs: {
                                              TEXT: { block: { type: 'robot_text', id: 'ras_txt4', fields: { TEXT: 'ARMED' } } },
                                            },
                                          },
                                        },
                                      },
                                    },
                                  },
                                },
                              },
                            },
                          },
                        },
                      },
                      next: {
                        block: {
                          type: 'robot_wait',
                          id: 'ras_wait',
                          inputs: { SECONDS: { block: { type: 'robot_number', id: 'ras_wait_s', fields: { NUM: 0.5 } } } },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      ],
    },
  },
  code: `def main():
    for count in range(30):
        if robot.get_ir():
            robot.set_led_color(255, 0, 0)
            robot.play_tone(1200, 200)
            robot.display('IR ALERT')
            robot.blink_led(3, 150)
        else:
            if robot.get_sound():
                robot.set_led_color(255, 150, 0)
                robot.play_tone(800, 300)
                robot.display('SOUND ALERT')
            else:
                if robot.get_ultrasonic() < 15:
                    robot.set_led_color(255, 0, 255)
                    robot.play_tone(600, 400)
                    robot.display('PROXIMITY!')
                else:
                    robot.set_led_color(0, 80, 0)
                    robot.display('ARMED')
        robot.wait(0.5)
main()
`,
};

// ─── 18. Adaptive Speed Control ───────────────────────────────────────────────
const adaptiveSpeedControl: SampleProject = {
  id: 'adaptive-speed-control',
  name: 'Adaptive Speed Control',
  difficulty: 'Expert',
  description: 'Divide the road ahead into four distance zones and drive proportionally: stop and alarm below 10 cm, slow (80) from 10–20 cm, medium (160) from 20–40 cm, and full speed (230) beyond 40 cm. The LED colour shifts red → amber → yellow → green matching the hazard level.',
  concepts: ['Distance Zones', 'Proportional Control', 'Nested Conditionals', 'Speed Regulation', 'Ultrasonic Sensor'],
  blocks: {
    blocks: {
      languageVersion: 0,
      blocks: [
        {
          type: 'robot_when_start',
          id: 'asc_start',
          x: 30,
          y: 30,
          inputs: {
            DO: {
              block: {
                type: 'controls_repeat_ext',
                id: 'asc_repeat',
                inputs: {
                  TIMES: { block: { type: 'robot_number', id: 'asc_n20', fields: { NUM: 20 } } },
                  DO: {
                    block: {
                      type: 'controls_if',
                      id: 'asc_if_stop',
                      extraState: { hasElse: true },
                      inputs: {
                        IF0: {
                          block: {
                            type: 'robot_logic_compare',
                            id: 'asc_cmp1',
                            fields: { OP: 'LT' },
                            inputs: {
                              A: { block: { type: 'robot_get_ultrasonic', id: 'asc_us1' } },
                              B: { block: { type: 'robot_number', id: 'asc_n10', fields: { NUM: 10 } } },
                            },
                          },
                        },
                        DO0: {
                          block: {
                            type: 'robot_motor_stop',
                            id: 'asc_estop',
                            next: {
                              block: {
                                type: 'robot_set_led_color',
                                id: 'asc_redled',
                                inputs: { R: { block: { type: 'robot_number', id: 'asc_redled_r', fields: { NUM: 255 } } }, G: { block: { type: 'robot_number', id: 'asc_redled_g', fields: { NUM: 0 } } }, B: { block: { type: 'robot_number', id: 'asc_redled_b', fields: { NUM: 0 } } } },
                                next: {
                                  block: {
                                    type: 'robot_play_tone',
                                    id: 'asc_alarm',
                                    inputs: { FREQ: { block: { type: 'robot_number', id: 'asc_alarm_f', fields: { NUM: 1000 } } }, DURATION: { block: { type: 'robot_number', id: 'asc_alarm_dur', fields: { NUM: 300 } } } },
                                  },
                                },
                              },
                            },
                          },
                        },
                        ELSE: {
                          block: {
                            type: 'controls_if',
                            id: 'asc_if_slow',
                            extraState: { hasElse: true },
                            inputs: {
                              IF0: {
                                block: {
                                  type: 'robot_logic_compare',
                                  id: 'asc_cmp2',
                                  fields: { OP: 'LT' },
                                  inputs: {
                                    A: { block: { type: 'robot_get_ultrasonic', id: 'asc_us2' } },
                                    B: { block: { type: 'robot_number', id: 'asc_n20', fields: { NUM: 20 } } },
                                  },
                                },
                              },
                              DO0: {
                                block: {
                                  type: 'robot_motor_forward',
                                  id: 'asc_slow',
                                  inputs: { SPEED: { block: { type: 'robot_number', id: 'asc_slow_spd', fields: { NUM: 80 } } } },
                                  next: {
                                    block: {
                                      type: 'robot_set_led_color',
                                      id: 'asc_amberled',
                                      inputs: { R: { block: { type: 'robot_number', id: 'asc_amberled_r', fields: { NUM: 255 } } }, G: { block: { type: 'robot_number', id: 'asc_amberled_g', fields: { NUM: 150 } } }, B: { block: { type: 'robot_number', id: 'asc_amberled_b', fields: { NUM: 0 } } } },
                                      next: {
                                        block: {
                                          type: 'robot_display_text',
                                          id: 'asc_d_slow',
                                          inputs: {
                                            TEXT: { block: { type: 'robot_text', id: 'asc_tslow', fields: { TEXT: 'SLOW' } } },
                                          },
                                        },
                                      },
                                    },
                                  },
                                },
                              },
                              ELSE: {
                                block: {
                                  type: 'controls_if',
                                  id: 'asc_if_med',
                                  extraState: { hasElse: true },
                                  inputs: {
                                    IF0: {
                                      block: {
                                        type: 'robot_logic_compare',
                                        id: 'asc_cmp3',
                                        fields: { OP: 'LT' },
                                        inputs: {
                                          A: { block: { type: 'robot_get_ultrasonic', id: 'asc_us3' } },
                                          B: { block: { type: 'robot_number', id: 'asc_n40', fields: { NUM: 40 } } },
                                        },
                                      },
                                    },
                                    DO0: {
                                      block: {
                                        type: 'robot_motor_forward',
                                        id: 'asc_med',
                                        inputs: { SPEED: { block: { type: 'robot_number', id: 'asc_med_spd', fields: { NUM: 160 } } } },
                                        next: {
                                          block: {
                                            type: 'robot_set_led_color',
                                            id: 'asc_yellled',
                                            inputs: { R: { block: { type: 'robot_number', id: 'asc_yellled_r', fields: { NUM: 255 } } }, G: { block: { type: 'robot_number', id: 'asc_yellled_g', fields: { NUM: 255 } } }, B: { block: { type: 'robot_number', id: 'asc_yellled_b', fields: { NUM: 0 } } } },
                                            next: {
                                              block: {
                                                type: 'robot_display_text',
                                                id: 'asc_d_med',
                                                inputs: {
                                                  TEXT: { block: { type: 'robot_text', id: 'asc_tmed', fields: { TEXT: 'MED' } } },
                                                },
                                              },
                                            },
                                          },
                                        },
                                      },
                                    },
                                    ELSE: {
                                      block: {
                                        type: 'robot_motor_forward',
                                        id: 'asc_fast',
                                        inputs: { SPEED: { block: { type: 'robot_number', id: 'asc_fast_spd', fields: { NUM: 230 } } } },
                                        next: {
                                          block: {
                                            type: 'robot_set_led_color',
                                            id: 'asc_grnled',
                                            inputs: { R: { block: { type: 'robot_number', id: 'asc_grnled_r', fields: { NUM: 0 } } }, G: { block: { type: 'robot_number', id: 'asc_grnled_g', fields: { NUM: 200 } } }, B: { block: { type: 'robot_number', id: 'asc_grnled_b', fields: { NUM: 0 } } } },
                                            next: {
                                              block: {
                                                type: 'robot_display_text',
                                                id: 'asc_d_fast',
                                                inputs: {
                                                  TEXT: { block: { type: 'robot_text', id: 'asc_tfast', fields: { TEXT: 'FAST' } } },
                                                },
                                              },
                                            },
                                          },
                                        },
                                      },
                                    },
                                  },
                                },
                              },
                            },
                          },
                        },
                      },
                      next: {
                        block: {
                          type: 'robot_wait',
                          id: 'asc_wait',
                          inputs: { SECONDS: { block: { type: 'robot_number', id: 'asc_wait_s', fields: { NUM: 0.3 } } } },
                          next: {
                            block: {
                              type: 'robot_motor_stop',
                              id: 'asc_stepstop',
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      ],
    },
  },
  code: `def main():
    for count in range(20):
        if robot.get_ultrasonic() < 10:
            robot.stop()
            robot.set_led_color(255, 0, 0)
            robot.play_tone(1000, 300)
        else:
            if robot.get_ultrasonic() < 20:
                robot.move_forward(80)
                robot.set_led_color(255, 150, 0)
                robot.display('SLOW')
            else:
                if robot.get_ultrasonic() < 40:
                    robot.move_forward(160)
                    robot.set_led_color(255, 255, 0)
                    robot.display('MED')
                else:
                    robot.move_forward(230)
                    robot.set_led_color(0, 200, 0)
                    robot.display('FAST')
        robot.wait(0.3)
        robot.stop()
main()
`,
};

export const SAMPLE_PROJECTS: SampleProject[] = [
  // ── Beginner ────────────────────────────────────────────────────────────────
  moveInSquare,
  ledBlink,
  servoWave,
  toneMelody,
  ledColorCycle,
  // ── Intermediate ────────────────────────────────────────────────────────────
  obstacleAvoidance,
  lightSeeker,
  temperatureAlert,
  soundActivated,
  irFenceGuard,
  // ── Advanced ────────────────────────────────────────────────────────────────
  lineFollower,
  smartFeedbackSystem,
  patrolAndScan,
  autoParking,
  environmentMonitor,
  // ── Expert ──────────────────────────────────────────────────────────────────
  autonomousNavigator,
  robotAlarmSystem,
  adaptiveSpeedControl,
];
