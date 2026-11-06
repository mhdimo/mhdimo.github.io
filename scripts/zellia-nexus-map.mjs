#!/usr/bin/env node
/**
 * Generates the 60% keyboard map used by the "Scaling out" figure of the
 * "Scanning a Hall Effect Keyboard" post.
 *
 * Source of truth: ZelliaFW-Master/project/src/keyboard_user.c
 *   - g_default_keymap  -> the 60% layout, one keycode per key
 *   - g_rgb_mapping     -> key id -> index into g_rgb_locations
 *   - g_rgb_locations   -> the LED position of every key, in key units
 *   - g_analog_map      -> which slave and which sensor each key belongs to
 *
 * The LED sits a quarter of a key unit to the left of the keycap centre on
 * this board, so the centre is LED + 0.25. The widths are then solved per row
 * so that the keys tile without gaps.
 *
 *   node scripts/zellia-nexus-map.mjs [path-to-master-firmware]
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const masterDir = resolve(process.argv[2] ?? '../ZelliaFW-Master');
const source = readFileSync(resolve(masterDir, 'project/src/keyboard_user.c'), 'utf-8');

function sliceBetween(text, start, end) {
  const from = text.indexOf(start);
  if (from < 0) throw new Error(`could not find ${start}`);
  const to = text.indexOf(end, from + start.length);
  if (to < 0) throw new Error(`could not find ${end}`);
  return text.slice(from + start.length, to);
}

/* layer 0 of the keymap: one keycode per key, in board order. The trailing
 * numbered comments carry the key index, which is what the map tables use.
 * One key is a layer toggle rather than a keycode, hence the alternation. */
const keymap = sliceBetween(source, 'g_default_keymap[LAYER_NUM][ADVANCED_KEY_NUM + KEY_NUM] = {', '};');
const layer = keymap.slice(keymap.indexOf('{') + 1, keymap.indexOf('}'));
const keycodes = new Array();
for (const match of layer.matchAll(/((?:KEY_[A-Z0-9_]+|LAYER\([^)]*\))(?:<<\s*\d+)?)\s*\/\*(\d+)\*\//g)) {
  keycodes[Number(match[2])] = match[1];
}

/* key id -> rgb index */
const rgbMapping = sliceBetween(source, 'g_rgb_mapping[RGB_NUM] =', '};')
  .replace(/^\s*\{/, '')
  .replace(/\/\/[^\n]*/g, '')
  .split(',')
  .map((value) => value.trim())
  .filter(Boolean)
  .map(Number);

/* rgb index -> LED position, in key units */
const rgbLocations = [...sliceBetween(source, 'g_rgb_locations[RGB_NUM]=', '};')
  .matchAll(/L_UNIT_TO_UM\(([\d.]+),([\d.]+)\)/g)]
  .map((match) => ({ x: Number(match[1]), y: Number(match[2]) }));

/* key id -> [slave, sensor] */
const owners = [...sliceBetween(source, 'g_analog_map[ADVANCED_KEY_NUM] =', '};')
  .matchAll(/ANALOG_CH\((\d+),(\d+)\)/g)]
  .map((match) => ({ slave: Number(match[1]), sensor: Number(match[2]) }));

if (keycodes.length !== rgbMapping.length || keycodes.length !== owners.length) {
  throw new Error(
    `length mismatch: keycodes=${keycodes.length} rgbMapping=${rgbMapping.length} owners=${owners.length}`,
  );
}

/* key id -> centre and row */
const keys = keycodes.map((keycode, id) => {
  const led = rgbLocations[rgbMapping[id]];
  if (!led) throw new Error(`no LED position for key ${id}`);
  return {
    id,
    keycode,
    centre: led.x + 0.25,
    row: led.y,
    slave: owners[id].slave,
    sensor: owners[id].sensor,
    width: 1,
  };
});

/* The physical keycaps of a standard 60%, in key units. A keycap that the
 * board cuts into pieces (the backspace, the right shift, the spacebar) is
 * drawn as one keycap here: the pieces share it, and each piece carries its
 * own Hall sensor. */
const CAPS = {
  KEY_BACKSPACE: 2,
  KEY_RIGHT_SHIFT: 2.75,
  KEY_SPACEBAR: 6.25,
  KEY_TAB: 1.5,
  KEY_BACKSLASH: 1.5,
  KEY_CAPS_LOCK: 1.75,
  KEY_LEFT_SHIFT: 2.25,
  KEY_ENTER: 2.25,
  KEY_LEFT_CTRL: 1.25,
  KEY_LEFT_GUI: 1.25,
  KEY_LEFT_ALT: 1.25,
  KEY_RIGHT_ALT: 1.25,
  KEY_RIGHT_GUI: 1.25,
  KEY_RIGHT_CTRL: 1.25,
  KEY_MENU: 1.25,
};

function capOf(keycode) {
  return keycode.replace(/<<.*$/, '');
}

/* The rows come from the LED table, the columns from the keymap: the keymap
 * is in board order. The pieces of one cut keycap are gathered together, so
 * the spacebar is one keycap even though the keymap interleaves it. */
const rows = new Map();
for (const key of keys) {
  if (!rows.has(key.row)) rows.set(key.row, []);
  rows.get(key.row).push(key);
}

const caps = [];
for (const [row, list] of [...rows.entries()].sort((a, b) => a[0] - b[0])) {
  list.sort((a, b) => a.id - b.id);

  /* group the pieces of every cut keycap */
  const groups = [];
  const byCap = new Map();
  for (const key of list) {
    const cap = capOf(key.keycode);
    // The layer toggle is a function key, not a keycap of the 60%.
    if (cap.startsWith('LAYER(')) continue;
    if (!byCap.has(cap)) {
      const group = { cap, keys: [], width: CAPS[cap] ?? 1 };
      byCap.set(cap, group);
      groups.push(group);
    }
    byCap.get(cap).keys.push(key);
  }

  let left = 0;
  for (const group of groups) {
    const sensors = group.keys.map((key) => ({ slave: key.slave, sensor: key.sensor }));
    const cap = {
      id: caps.length,
      keycode: group.cap,
      row,
      left: Math.round(left * 1000) / 1000,
      width: group.width,
      sensors,
      // The slave that owns most of this keycap, which is the one its shade
      // is drawn in.
      primary: sensors.reduce(
        (best, sensor) =>
          sensors.filter((other) => other.slave === sensor.slave).length >
          sensors.filter((other) => other.slave === best).length
            ? sensor.slave
            : best,
        sensors[0].slave,
      ),
    };
    caps.push(cap);
    left += group.width;
  }
  rows.set(row, { row, width: Math.round(left * 1000) / 1000 });
}

/* The order each slave cycles its own sensors in. A sensor without a keycap
 * (a spare slot on the board, the layer toggle) is left out. */
const slaves = [];
for (let id = 0; id < 5; id += 1) {
  const sensors = [];
  for (const cap of caps) {
    for (const sensor of cap.sensors) {
      if (sensor.slave === id) sensors.push({ sensor: sensor.sensor, cap: cap.id });
    }
  }
  sensors.sort((a, b) => a.sensor - b.sensor);
  slaves.push({ id, sensors });
}

const output = {
  caps,
  rows: [...rows.values()],
  slaves,
};

const json = JSON.stringify(output, null, 2);
const outputPath = process.argv[3];
if (outputPath) {
  writeFileSync(outputPath, `window.NEXUS_MAP = ${json};\n`, 'utf-8');
  console.error(`[nexus] wrote ${outputPath}`);
}
process.stdout.write(`${json}\n`);
