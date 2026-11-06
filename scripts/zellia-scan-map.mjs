#!/usr/bin/env node
/**
 * Generates the scan map used by the "Scanning a Hall Effect Keyboard" post.
 *
 * The source of truth is the firmware, not a hand-written table: this reads
 * libamp_user/keyboard_user.c and extracts
 *
 *   - g_default_keymap  -> key id -> keycode (the labels)
 *   - g_rgb_mapping     -> key id -> index into g_rgb_locations
 *   - g_rgb_locations   -> key id -> physical x/y on the board (key units)
 *   - g_analog_map      -> 128 slots, slot = mux address * 8 + ADC line
 *
 * so the animation shows the keys that are really on each multiplexer
 * position, not a drawing of what a keyboard layout probably looks like.
 *
 *   node scripts/zellia-scan-map.mjs [path-to-firmware-dir]
 *
 * Emits JSON on stdout.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const firmwareDir = resolve(process.argv[2] ?? '../zellia80-he-firmware-g474');
const sourcePath = resolve(firmwareDir, 'libamp_user/keyboard_user.c');
const source = readFileSync(sourcePath, 'utf-8');

function sliceBetween(text, start, end) {
  const from = text.indexOf(start);
  if (from < 0) throw new Error(`could not find ${start} in ${sourcePath}`);
  const to = text.indexOf(end, from + start.length);
  if (to < 0) throw new Error(`could not find ${end} after ${start}`);
  return text.slice(from + start.length, to).replace(/^\s*\{/, '');
}

/*
 * Keycap widths in key units (1u = 19.05 mm). The F-row is all 1u.
 *
 * The bottom row is Tsangan: 1.5, 1, 1.5, a 7u spacebar, then 1.5, 1, 1.5.
 * That comes to exactly 15u, so the row ends level with the backspace and
 * the enter key above it, and the firmware's LED positions land on the
 * keycap centres to within half a key. The right shift is 2.75u for the
 * same reason — it fills the gap after the slash and ends at 15u.
 */
const WIDTHS = {
  KEY_TAB: 1.5,
  KEY_BACKSLASH: 1.5,
  KEY_CAPS_LOCK: 1.75,
  KEY_LEFT_SHIFT: 2.25,
  KEY_RIGHT_SHIFT: 2.75,
  KEY_ENTER: 2.25,
  KEY_BACKSPACE: 2,
  KEY_SPACEBAR: 7,
  KEY_LEFT_CTRL: 1.5,
  KEY_LEFT_GUI: 1,
  KEY_LEFT_ALT: 1.5,
  KEY_RIGHT_ALT: 1.5,
  KEY_RIGHT_GUI: 1,
  KEY_RIGHT_CTRL: 1.5,
};

/*
 * The sensor net names, straight out of the board's routed netlist
 * (Zellia80-HE, Zellia80.kicad_pcb): 16 multiplexer channels by 8 ADC lines,
 * slot = channel * 8 + line. The net name is <keyboard row><column>, which is
 * what makes the matrix structure visible: the multiplexer channel selects
 * the row and the ADC line selects the column.
 *
 * The key column is what the firmware's g_analog_map says for the same slot.
 * It is kept here so the two sources can be checked against each other.
 */
const BOARD_NETS = [
  [
    null,
    {
      "net": "00",
      "key": "KEY_ESC"
    },
    {
      "net": "02",
      "key": "KEY_F2"
    },
    {
      "net": "04",
      "key": "KEY_F4"
    },
    {
      "net": "06",
      "key": "KEY_F6"
    },
    {
      "net": "010",
      "key": "KEY_F10"
    },
    {
      "net": "08",
      "key": "KEY_F8"
    },
    {
      "net": "012",
      "key": "KEY_F12"
    }
  ],
  [
    null,
    {
      "net": "10",
      "key": "KEY_GRAVE"
    },
    {
      "net": "12",
      "key": "KEY_2"
    },
    {
      "net": "14",
      "key": "KEY_4"
    },
    {
      "net": "16",
      "key": "KEY_6"
    },
    {
      "net": "110",
      "key": "KEY_0"
    },
    {
      "net": "18",
      "key": "KEY_8"
    },
    {
      "net": "112",
      "key": "KEY_EQUAL"
    }
  ],
  [
    {
      "net": "215",
      "key": "KEY_END"
    },
    {
      "net": "20",
      "key": "KEY_TAB"
    },
    {
      "net": "22",
      "key": "KEY_W"
    },
    {
      "net": "24",
      "key": "KEY_R"
    },
    {
      "net": "26",
      "key": "KEY_Y"
    },
    {
      "net": "210",
      "key": "KEY_P"
    },
    {
      "net": "28",
      "key": "KEY_I"
    },
    {
      "net": "212",
      "key": "KEY_RIGHT_BRACE"
    }
  ],
  [
    {
      "net": "115",
      "key": "KEY_HOME"
    },
    null,
    null,
    null,
    null,
    null,
    null,
    null
  ],
  [
    {
      "net": "015",
      "key": "KEY_SCROLL_LOCK"
    },
    null,
    null,
    null,
    null,
    null,
    null,
    null
  ],
  [
    {
      "net": "014",
      "key": "KEY_PRINT_SCREEN"
    },
    {
      "net": "30",
      "key": "KEY_CAPS_LOCK"
    },
    {
      "net": "32",
      "key": "KEY_S"
    },
    {
      "net": "34",
      "key": "KEY_F"
    },
    {
      "net": "36",
      "key": "KEY_H"
    },
    {
      "net": "310",
      "key": "KEY_SEMICOLON"
    },
    {
      "net": "38",
      "key": "KEY_K"
    },
    null
  ],
  [
    {
      "net": "114",
      "key": "KEY_INSERT"
    },
    {
      "net": "40",
      "key": "KEY_LEFT_SHIFT"
    },
    {
      "net": "52",
      "key": "KEY_LEFT_ALT"
    },
    {
      "net": "45",
      "key": "KEY_V"
    },
    {
      "net": "55",
      "key": "KEY_SPACEBAR"
    },
    {
      "net": "411",
      "key": "KEY_SLASH"
    },
    {
      "net": "49",
      "key": "KEY_COMMA"
    },
    {
      "net": "412",
      "key": "KEY_RIGHT_SHIFT"
    }
  ],
  [
    {
      "net": "214",
      "key": "KEY_DELETE"
    },
    {
      "net": "50",
      "key": "KEY_LEFT_CTRL"
    },
    {
      "net": "43",
      "key": "KEY_X"
    },
    null,
    {
      "net": "47",
      "key": "KEY_N"
    },
    {
      "net": "511",
      "key": "KEY_RIGHT_ALT"
    },
    null,
    {
      "net": "513",
      "key": "KEY_RIGHT_CTRL"
    }
  ],
  [
    null,
    {
      "net": "31",
      "key": "KEY_A"
    },
    {
      "net": "33",
      "key": "KEY_D"
    },
    {
      "net": "35",
      "key": "KEY_G"
    },
    {
      "net": "37",
      "key": "KEY_J"
    },
    {
      "net": "311",
      "key": "KEY_APOSTROPHE"
    },
    {
      "net": "39",
      "key": "KEY_L"
    },
    {
      "net": "312",
      "key": "KEY_ENTER"
    }
  ],
  [
    {
      "net": "413",
      "key": "KEY_UP_ARROW"
    },
    {
      "net": "51",
      "key": "KEY_LEFT_GUI"
    },
    {
      "net": "44",
      "key": "KEY_C"
    },
    {
      "net": "46",
      "key": "KEY_B"
    },
    {
      "net": "48",
      "key": "KEY_M"
    },
    {
      "net": "512",
      "key": "KEY_RIGHT_GUI"
    },
    {
      "net": "410",
      "key": "KEY_DOT"
    },
    null
  ],
  [
    {
      "net": "514",
      "key": "KEY_LEFT_ARROW"
    },
    {
      "net": "42",
      "key": "KEY_Z"
    },
    null,
    null,
    null,
    null,
    null,
    null
  ],
  [
    {
      "net": "515",
      "key": "KEY_DOWN_ARROW"
    },
    null,
    null,
    null,
    null,
    null,
    null,
    null
  ],
  [
    {
      "net": "516",
      "key": "KEY_RIGHT_ARROW"
    },
    null,
    null,
    null,
    null,
    null,
    null,
    null
  ],
  [
    {
      "net": "216",
      "key": "KEY_PAGE_DOWN"
    },
    {
      "net": "01",
      "key": "KEY_F1"
    },
    {
      "net": "03",
      "key": "KEY_F3"
    },
    {
      "net": "05",
      "key": "KEY_F5"
    },
    {
      "net": "07",
      "key": "KEY_F7"
    },
    {
      "net": "011",
      "key": "KEY_F11"
    },
    {
      "net": "09",
      "key": "KEY_F9"
    },
    {
      "net": "013",
      "key": "KEY_NO_EVENT"
    }
  ],
  [
    {
      "net": "016",
      "key": "KEY_PAUSE"
    },
    {
      "net": "11",
      "key": "KEY_1"
    },
    {
      "net": "13",
      "key": "KEY_3"
    },
    {
      "net": "15",
      "key": "KEY_5"
    },
    {
      "net": "17",
      "key": "KEY_7"
    },
    {
      "net": "111",
      "key": "KEY_MINUS"
    },
    {
      "net": "19",
      "key": "KEY_9"
    },
    {
      "net": "113",
      "key": "KEY_BACKSPACE"
    }
  ],
  [
    {
      "net": "116",
      "key": "KEY_PAGE_UP"
    },
    {
      "net": "21",
      "key": "KEY_Q"
    },
    {
      "net": "23",
      "key": "KEY_E"
    },
    {
      "net": "25",
      "key": "KEY_T"
    },
    {
      "net": "27",
      "key": "KEY_U"
    },
    {
      "net": "211",
      "key": "KEY_LEFT_BRACE"
    },
    {
      "net": "29",
      "key": "KEY_O"
    },
    {
      "net": "213",
      "key": "KEY_BACKSLASH"
    }
  ]
];

/*
 * The key positions come from the firmware, but the widths come from the
 * board's layout, so the two have to agree. These are the spans the layout
 * produces; if a width lookup ever misses a token and falls back to 1u, the
 * key lands in the wrong place and this catches it.
 */
const EXPECTED_SPANS = {
  KEY_TAB: [0, 1.5],
  KEY_CAPS_LOCK: [0, 1.75],
  KEY_LEFT_SHIFT: [0, 2.25],
  KEY_LEFT_CTRL: [0, 1.5],
  KEY_LEFT_GUI: [1.5, 2.5],
  KEY_LEFT_ALT: [2.5, 4],
  KEY_SPACEBAR: [4, 11],
  KEY_RIGHT_ALT: [11, 12.5],
  KEY_RIGHT_GUI: [12.5, 13.5],
  KEY_RIGHT_CTRL: [13.5, 15],
  KEY_BACKSPACE: [13, 15],
  KEY_BACKSLASH: [13.5, 15],
  KEY_ENTER: [12.75, 15],
  KEY_RIGHT_SHIFT: [12.25, 15],
};

const LABELS = {
  KEY_ESC: 'ESC',
  KEY_PRINT_SCREEN: 'PRT',
  KEY_SCROLL_LOCK: 'SCRLK',
  KEY_PAUSE: 'PAUSE',
  KEY_GRAVE: '`',
  KEY_MINUS: '-',
  KEY_EQUAL: '=',
  KEY_BACKSPACE: 'BKSP',
  KEY_INSERT: 'INS',
  KEY_HOME: 'HOME',
  KEY_PAGE_UP: 'PGUP',
  KEY_TAB: 'TAB',
  KEY_LEFT_BRACE: '[',
  KEY_RIGHT_BRACE: ']',
  KEY_BACKSLASH: '\\',
  KEY_DELETE: 'DEL',
  KEY_END: 'END',
  KEY_PAGE_DOWN: 'PGDN',
  KEY_CAPS_LOCK: 'CAPS',
  KEY_SEMICOLON: ';',
  KEY_APOSTROPHE: "'",
  KEY_ENTER: 'ENT',
  KEY_LEFT_SHIFT: 'SHIFT',
  KEY_RIGHT_SHIFT: 'RSHFT',
  KEY_COMMA: ',',
  KEY_DOT: '.',
  KEY_SLASH: '/',
  KEY_UP_ARROW: '↑',
  KEY_DOWN_ARROW: '↓',
  KEY_LEFT_ARROW: '←',
  KEY_RIGHT_ARROW: '→',
  KEY_LEFT_CTRL: 'CTRL',
  KEY_RIGHT_CTRL: 'RCTRL',
  KEY_LEFT_GUI: 'GUI',
  KEY_RIGHT_GUI: 'RGUI',
  KEY_LEFT_ALT: 'ALT',
  KEY_RIGHT_ALT: 'RALT',
  KEY_SPACEBAR: '',
  KEY_NO_EVENT: '',
};

/* Layer 0 of the keymap: one keycode per key id, in board order. */
const keymapBody = sliceBetween(
  source,
  'g_default_keymap[LAYER_NUM][ADVANCED_KEY_NUM + KEY_NUM] = {',
  '};',
);
const layer0 = keymapBody.slice(keymapBody.indexOf('{') + 1, keymapBody.indexOf('}'));
const keycodes = [...layer0.matchAll(/KEY_[A-Z0-9_]+/g)].map((match) => match[0]);

/* key id -> rgb index */
const rgbMapping = sliceBetween(source, 'g_rgb_mapping[ADVANCED_KEY_NUM] =', '};')
  .split(',')
  .map((value) => value.trim())
  .filter((value) => value.length > 0)
  .map(Number);

/* rgb index -> { x, y } in key units */
const rgbLocations = [...sliceBetween(source, 'g_rgb_locations[RGB_NUM]=', '};')
  .matchAll(/\{\s*([\d.]+)\s*,\s*([\d.]+)\s*\}/g)]
  .map((match) => ({ x: Number(match[1]), y: Number(match[2]) }));

/* 128 slots -> key id, or ANALOG_NO_MAP for an empty slot */
const analogMap = sliceBetween(source, 'g_analog_map[ANALOG_BUFFER_LENGTH] = {', '};')
  .split(',')
  .map((value) => value.trim())
  .filter((value) => value.length > 0)
  .map((value) => {
    if (value === 'ANALOG_NO_MAP') return null;
    const parsed = Number(value);
    if (Number.isNaN(parsed)) throw new Error(`unexpected g_analog_map entry: ${value}`);
    return parsed;
  });

if (keycodes.length !== 87 || rgbMapping.length !== 87 || rgbLocations.length !== 87) {
  throw new Error(
    `expected 87 keys, got keycodes=${keycodes.length} rgbMapping=${rgbMapping.length} rgbLocations=${rgbLocations.length}`,
  );
}
if (analogMap.length !== 128) {
  throw new Error(`expected 128 analog slots, got ${analogMap.length}`);
}

/* key id -> position on the board */
const keys = keycodes.map((keycode, id) => {
  const { x, y } = rgbLocations[rgbMapping[id]];
  return {
    id,
    keycode,
    label: LABELS[keycode] ?? keycode.replace(/^KEY_/, ''),
    x,
    y,
    w: WIDTHS[keycode] ?? 1,
    h: 1,
  };
});

/*
 * Lay each row out left to right. A key starts at its own centre, or at the
 * end of the previous key when that would overlap it. With the widths above,
 * every row on the board tiles exactly from x = 0.
 */
const rows = new Map();
for (const key of keys) {
  if (!rows.has(key.y)) rows.set(key.y, []);
  rows.get(key.y).push(key);
}
for (const row of rows.values()) {
  row.sort((a, b) => a.x - b.x);
  let previousRight = -Infinity;
  for (const key of row) {
    const left = Math.max(key.x - key.w / 2, previousRight);
    key.left = left;
    previousRight = left + key.w;
  }
}

/* The board's coordinates and the ANSI widths have to agree. */
for (const [keycode, [left, right]] of Object.entries(EXPECTED_SPANS)) {
  const key = keys.find((candidate) => candidate.keycode === keycode);
  if (!key) throw new Error(`expected a ${keycode} on the board`);
  const keyRight = key.left + key.w;
  if (Math.abs(key.left - left) > 0.01 || Math.abs(keyRight - right) > 0.01) {
    throw new Error(
      `${keycode} spans ${key.left}..${keyRight} but the layout expects ${left}..${right} — width lookup is wrong`,
    );
  }
}

/*
 * Cross-check the firmware against the board. The firmware says which key
 * sits in each slot; the netlist says which sensor net sits in each slot.
 * If the two ever disagree, the keyboard would report the wrong key, so the
 * generator refuses to run.
 */
for (let channel = 0; channel < 16; channel += 1) {
  for (let line = 0; line < 8; line += 1) {
    const fromBoard = BOARD_NETS[channel][line];
    const slot = channel * 8 + line;
    const keyId = analogMap[slot];
    const fromFirmware = keyId === null ? null : keycodes[keyId];
    if ((fromBoard?.key ?? null) !== (fromFirmware ?? null)) {
      throw new Error(
        `slot ${slot} (channel ${channel}, line ${line}): board says ${fromBoard?.key ?? 'nothing'}, firmware says ${fromFirmware ?? 'nothing'}`,
      );
    }
  }
}

/* mux position -> the 8 ADC lines behind it */
const mux = [];
for (let position = 0; position < 16; position += 1) {
  const lines = [];
  for (let line = 0; line < 8; line += 1) {
    lines.push(analogMap[position * 8 + line]);
  }
  mux.push(lines);
}

/*
 * The firmware drives the address lines in Gray code
 * (`#define ADDRESS BCD_TO_GRAY(g_analog_active_channel)` in analog.h), so the
 * counter walks the 16 physical channels in Gray order and only one address
 * line changes per step. The physical channel selected at counter value g is
 * the binary value of the Gray code, i.e. gray(g).
 */
const gray = (value) => value ^ (value >> 1);

const steps = [];
for (let counter = 0; counter < 16; counter += 1) {
  const address = gray(counter);
  steps.push({
    counter,
    channel: address,
    address: [3, 2, 1, 0].map((bit) => (address >> bit) & 1),
    lines: mux[address],
    nets: BOARD_NETS[address].map((entry) => entry?.net ?? null),
  });
}

const json = JSON.stringify({ keys, mux, steps }, null, 2);

/*
 * With an output path, also write the browser file the post loads:
 *   node scripts/zellia-scan-map.mjs ../zellia80-he-firmware-g474 \
 *     content/posts/2026-11-06-scanning-a-hall-effect-keyboard/scan-map.js
 */
const outputPath = process.argv[3];
if (outputPath) {
  writeFileSync(outputPath, `window.SCAN_MAP = ${json};\n`, 'utf-8');
  console.error(`[zellia] wrote ${outputPath}`);
}

process.stdout.write(`${json}\n`);
