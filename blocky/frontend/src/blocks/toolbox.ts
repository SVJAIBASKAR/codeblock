export const toolbox = {
  kind: 'categoryToolbox',
  contents: [
    {
      kind: 'category',
      name: 'Events',
      colour: '#5b6ee1',
      contents: [{ kind: 'block', type: 'robot_when_start' }]
    },
    {
      kind: 'category',
      name: 'Variables',
      colour: '#f97316',
      contents: [
        { kind: 'block', type: 'robot_set_variable' },
        { kind: 'block', type: 'robot_change_variable' },
        { kind: 'block', type: 'robot_get_variable' }
      ]
    },
    {
      kind: 'category',
      name: 'Functions',
      colour: '#8b5cf6',
      contents: [
        { kind: 'block', type: 'robot_function_def' },
        { kind: 'block', type: 'robot_function_call' }
      ]
    },
    {
      kind: 'category',
      name: 'Movement',
      colour: '#009688',
      contents: [
        { kind: 'block', type: 'robot_forward', inputs: { DISTANCE: { shadow: { kind: 'block', type: 'robot_number', fields: { NUM: 10 } } } } },
        { kind: 'block', type: 'robot_backward', inputs: { DISTANCE: { shadow: { kind: 'block', type: 'robot_number', fields: { NUM: 10 } } } } },
        { kind: 'block', type: 'robot_turn_left', inputs: { ANGLE: { shadow: { kind: 'block', type: 'robot_number', fields: { NUM: 90 } } } } },
        { kind: 'block', type: 'robot_turn_right', inputs: { ANGLE: { shadow: { kind: 'block', type: 'robot_number', fields: { NUM: 90 } } } } }
      ]
    },
    {
      kind: 'category',
      name: 'Sensors',
      colour: '#3f7cac',
      contents: [
        { kind: 'block', type: 'robot_get_distance' },
        { kind: 'block', type: 'robot_get_ultrasonic' },
        { kind: 'block', type: 'robot_get_ir' },
        { kind: 'block', type: 'robot_get_light' },
        { kind: 'block', type: 'robot_get_temperature' },
        { kind: 'block', type: 'robot_get_sound' },
      ]
    },
    {
      kind: 'category',
      name: 'Control Flow',
      colour: '#d97706',
      contents: [
        { kind: 'block', type: 'controls_if' },
        { kind: 'block', type: 'controls_repeat_ext', inputs: { TIMES: { shadow: { kind: 'block', type: 'robot_number', fields: { NUM: 10 } } } } },
        { kind: 'block', type: 'robot_wait', inputs: { SECONDS: { shadow: { kind: 'block', type: 'robot_number', fields: { NUM: 1 } } } } }
      ]
    },
    {
      kind: 'category',
      name: 'Operators',
      colour: '#ec4899',
      contents: [
        { kind: 'block', type: 'robot_math_arithmetic', inputs: { A: { shadow: { kind: 'block', type: 'robot_number', fields: { NUM: 0 } } }, B: { shadow: { kind: 'block', type: 'robot_number', fields: { NUM: 0 } } } } },
        { kind: 'block', type: 'robot_logic_compare', inputs: { A: { shadow: { kind: 'block', type: 'robot_number', fields: { NUM: 0 } } }, B: { shadow: { kind: 'block', type: 'robot_number', fields: { NUM: 0 } } } } },
        { kind: 'block', type: 'robot_logic_operation', inputs: { A: { shadow: { kind: 'block', type: 'robot_false' } }, B: { shadow: { kind: 'block', type: 'robot_false' } } } },
        { kind: 'block', type: 'robot_logic_not', inputs: { BOOL: { shadow: { kind: 'block', type: 'robot_false' } } } }
      ]
    },
    {
      kind: 'category',
      name: 'Values',
      colour: '#fbbf24',
      contents: [
        { kind: 'block', type: 'robot_number' },
        { kind: 'block', type: 'math_number' },
        { kind: 'block', type: 'robot_text' },
        { kind: 'block', type: 'robot_true' },
        { kind: 'block', type: 'robot_false' }
      ]
    },
    {
      kind: 'category',
      name: 'Output',
      colour: '#c026d3',
      contents: [
        { kind: 'block', type: 'robot_led_on' },
        { kind: 'block', type: 'robot_led_off' },
        { kind: 'block', type: 'robot_set_led_brightness', inputs: { VALUE: { shadow: { kind: 'block', type: 'robot_number', fields: { NUM: 128 } } } } },
        { kind: 'block', type: 'robot_set_led_color', inputs: { R: { shadow: { kind: 'block', type: 'robot_number', fields: { NUM: 255 } } }, G: { shadow: { kind: 'block', type: 'robot_number', fields: { NUM: 0 } } }, B: { shadow: { kind: 'block', type: 'robot_number', fields: { NUM: 0 } } } } },
        { kind: 'block', type: 'robot_blink_led', inputs: { TIMES: { shadow: { kind: 'block', type: 'robot_number', fields: { NUM: 3 } } }, DELAY_MS: { shadow: { kind: 'block', type: 'robot_number', fields: { NUM: 500 } } } } },
        { kind: 'block', type: 'robot_fade_led', inputs: { FROM_VAL: { shadow: { kind: 'block', type: 'robot_number', fields: { NUM: 0 } } }, TO_VAL: { shadow: { kind: 'block', type: 'robot_number', fields: { NUM: 255 } } } } },
        { kind: 'block', type: 'robot_play_tone', inputs: { FREQ: { shadow: { kind: 'block', type: 'robot_number', fields: { NUM: 440 } } }, DURATION: { shadow: { kind: 'block', type: 'robot_number', fields: { NUM: 500 } } } } },
        { kind: 'block', type: 'robot_stop_sound' },
        { kind: 'block', type: 'robot_play_melody' },
        {
          kind: 'block',
          type: 'robot_display_text',
          inputs: {
            TEXT: {
              shadow: {
                kind: 'block',
                type: 'robot_text',
                fields: { TEXT: 'Hello' },
              },
            },
          },
        },
        { kind: 'block', type: 'robot_clear_display' },
      ]
    },
    {
      kind: 'category',
      name: 'Motion',
      colour: '#e67e22',
      contents: [
        { kind: 'block', type: 'robot_motor_forward', inputs: { SPEED: { shadow: { kind: 'block', type: 'robot_number', fields: { NUM: 128 } } } } },
        { kind: 'block', type: 'robot_motor_backward', inputs: { SPEED: { shadow: { kind: 'block', type: 'robot_number', fields: { NUM: 128 } } } } },
        { kind: 'block', type: 'robot_motor_turn_left', inputs: { SPEED: { shadow: { kind: 'block', type: 'robot_number', fields: { NUM: 128 } } } } },
        { kind: 'block', type: 'robot_motor_turn_right', inputs: { SPEED: { shadow: { kind: 'block', type: 'robot_number', fields: { NUM: 128 } } } } },
        { kind: 'block', type: 'robot_motor_stop' },
        { kind: 'block', type: 'robot_set_servo', inputs: { ANGLE: { shadow: { kind: 'block', type: 'robot_number', fields: { NUM: 90 } } } } },
      ]
    }
  ]
};
