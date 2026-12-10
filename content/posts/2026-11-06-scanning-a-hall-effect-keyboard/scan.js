/* Interactive scan figure for the "Scanning a Hall Effect Keyboard" post.
 *
 * The wiring and the traversal order are not drawn by hand: they are generated
 * from the firmware by scripts/zellia-scan-map.mjs, which parses
 * libamp_user/keyboard_user.c (g_analog_map, g_rgb_mapping, g_rgb_locations)
 * and the Gray-code address walk in libamp/src/analog.h. The result is
 * written next to this file as scan-map.js. The sampled values are
 * illustrative.
 *
 * The shape of the scan follows the firmware: the multiplexer sits on one
 * position while all eight sensors behind it are converted — four ADCs, two
 * regular channels each, one DMA block — and only then does the address step
 * to the next position. Nothing is read one channel at a time.
 */

(() => {
  const figure = document.querySelector("figure.zellia-scan");
  const map = window.SCAN_MAP;
  if (!figure || !map) return;

  const SVG_NS = "http://www.w3.org/2000/svg";
  const UNIT = 34; // px per key unit (19.05 mm)
  const INSET = 3; // gap between keycaps
  const BOARD_W = 18.25 * UNIT;
  const BOARD_H = 6.5 * UNIT;

  /* The figure is slow motion: the real sweep of sixteen positions takes
   * 500 µs, which is a blur. The rate shown is the rate every key is
   * refreshed at, and the animation runs that many times slower. */
  const READ_MS = 300; // one multiplexer position at 32 kHz
  const REPORT_EVERY = 16; // the report runs at 1 kHz, the scan at 31.99 kHz

  const DEMO_KEY = 55; // one key is held down to show the value crossing the trigger
  const REST_VALUE = 1180; // raw 12-bit value of a key at rest
  const FULL_VALUE = 3960; // raw 12-bit value of a key fully pressed
  const TRIGGER = 0.5; // normalized actuation point

  const svg = figure.querySelector("[data-scan-board]");
  const blocks = [...figure.querySelectorAll("[data-scan-block]")];
  const liveRegion = figure.querySelector("[data-scan-live]");
  const channelCells = [...figure.querySelectorAll("[data-channel]")];

  const stat = (name) => figure.querySelector(`[data-stat="${name}"]`);
  const stats = {
    position: stat("position"),
    address: stat("address"),
    channel: stat("channel"),
    samples: stat("samples"),
    raw: stat("raw"),
    normalized: stat("normalized"),
    state: stat("state"),
  };
  const playButton = figure.querySelector("[data-scan-toggle]");
  const stepButton = figure.querySelector("[data-scan-step]");
  const slowButton = figure.querySelector("[data-scan-slow]");
  const rateButtons = [...figure.querySelectorAll("[data-scan-rate]")];
  const rateHint = figure.querySelector("[data-scan-hint]");

  /* Build the keyboard -------------------------------------------------- */

  const keyNodes = new Map();
  for (const key of map.keys) {
    const rect = document.createElementNS(SVG_NS, "rect");
    rect.setAttribute("x", key.left * UNIT - INSET / 2);
    rect.setAttribute("y", (key.y - 0.5) * UNIT - INSET / 2);
    rect.setAttribute("width", key.w * UNIT - INSET);
    rect.setAttribute("height", key.h * UNIT - INSET);
    rect.setAttribute("rx", 3);
    rect.setAttribute("class", "zellia-scan__key");
    rect.setAttribute("aria-hidden", "true");
    svg.appendChild(rect);
    keyNodes.set(key.id, rect);
  }
  svg.setAttribute("viewBox", `-8 -8 ${BOARD_W + 16} ${BOARD_H + 16}`);

  /* The sweep ------------------------------------------------------------ */

  /* The mux walks its sixteen positions in Gray code, so the electrical
   * order is scrambled and the scan does not look like a keyboard sweep. The
   * figure draws the rows in the order the keyboard is read; the address bits
   * in the readout still show the Gray step. */
  const keysByRow = new Map();
  for (const key of map.keys) {
    if (!keysByRow.has(key.y)) keysByRow.set(key.y, []);
    keysByRow.get(key.y).push(key.id);
  }

  const sweep = map.steps
    .map((step) => {
      // The row this position mostly reads.
      const counts = new Map();
      for (const id of step.lines) {
        if (id === null) continue;
        const y = map.keys[id].y;
        counts.set(y, (counts.get(y) ?? 0) + 1);
      }
      let row = null;
      let best = 0;
      for (const [y, count] of counts) {
        if (count > best) {
          best = count;
          row = y;
        }
      }
      // The whole row is sampled at once, and the few keys that do not have a
      // partner in the row — the wide keys and the navigation cluster — light
      // up with the position that carries them.
      const live = new Set(keysByRow.get(row) ?? []);
      for (const id of step.lines) {
        if (id !== null) live.add(id);
      }
      return { step, row, live };
    })
    .sort((a, b) => a.row - b.row || a.step.counter - b.step.counter);

  /* State ---------------------------------------------------------------- */

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const state = {
    counter: 0, // index into the sweep
    ticks: 0, // ticks since the last HID report
    playing: !reducedMotion.matches,
    rate: 32, // the rate the multiplexer steps, in kHz
    accumulator: 0,
    demoPhase: 0,
    report: 0, // how long the report flash lasts
    visible: true,
    running: true,
    painted: 0,
    lastStep: -1,
    slowMotion: true,
  };

  let lastTime = null;
  let liveKeys = [];
  const trail = [];

  const step = () => sweep[state.counter].step;

  function currentDuration() {
    // The scan rate is the rate the multiplexer steps, in kHz. The figure
    // plays that back far slower — a real sweep is a blur — and the toggle
    // picks how far.
    const base = state.slowMotion ? READ_MS : READ_MS / 10;
    return (base * 32) / state.rate;
  }

  function advance() {
    state.counter = (state.counter + 1) % sweep.length;
    state.ticks += 1;
    if (state.ticks % REPORT_EVERY === 0) {
      state.report = 1;
    }
  }

  /* Values --------------------------------------------------------------- */

  function demoValue() {
    // Triangle wave: the demo key presses and releases over one cycle.
    const press =
      state.demoPhase < 0.5 ? state.demoPhase * 2 : (1 - state.demoPhase) * 2;
    return REST_VALUE + (FULL_VALUE - REST_VALUE) * press;
  }

  function rawValueFor(keyId) {
    if (keyId === DEMO_KEY) return demoValue();
    // A resting key still moves a little: sensor noise plus the magnet's
    // own sensitivity to temperature and supply.
    return REST_VALUE + Math.sin(state.demoPhase * 41 + keyId) * 6;
  }

  function normalizedFor(raw) {
    const span = FULL_VALUE - REST_VALUE;
    return Math.min(1, Math.max(0, (raw - REST_VALUE) / span));
  }

  /* Render --------------------------------------------------------------- */

  /* The keys that are up right now: the row the multiplexer is reading, and
   * the few keys that have no partner in the row. */
  function liveKeysFor() {
    return sweep[state.counter].live;
  }

  function render() {
    const current = step();
    const stepped = state.counter !== state.lastStep;

    if (stepped) {
      state.lastStep = state.counter;

      // The keys of the position just left keep a faint trail for a moment, so
      // the sweep reads as movement rather than as a blink.
      for (const entry of trail) {
        entry.node.classList.remove("is-trail");
      }
      trail.length = 0;

      for (const node of liveKeys) node.classList.remove("is-live");
      liveKeys = [...liveKeysFor()]
        .map((id) => keyNodes.get(id))
        .filter(Boolean);
      for (const node of liveKeys) node.classList.add("is-live");

      // The trail is the position we were on before this one.
      const previous = sweep[(state.counter + sweep.length - 1) % sweep.length];
      for (const id of previous.live) {
        const node = keyNodes.get(id);
        if (!node) continue;
        node.classList.add("is-trail");
        trail.push({ node });
      }

      stats.position.textContent = `${current.counter} / 16`;
      stats.address.textContent = current.address.join("");
      stats.channel.textContent = String(current.channel);
      stats.samples.textContent = "8 at once";

      blocks[0].querySelector("[data-block-detail]").textContent =
        "87 of 128 slots";
      blocks[1].querySelector("[data-block-detail]").textContent =
        `mux counter ${current.counter} of 16`;
      blocks[2].querySelector("[data-block-detail]").textContent =
        "4 ADCs, 8 channels";
      blocks[3].querySelector("[data-block-detail]").textContent =
        "4 samples → 8 deep";
      blocks[4].querySelector("[data-block-detail]").textContent =
        "HID report @ 1 kHz";
    }

    const demoRaw = demoValue();
    const demoNormalized = normalizedFor(demoRaw);
    const demoNode = keyNodes.get(DEMO_KEY);
    if (demoNode) {
      demoNode.classList.toggle("is-pressed", demoNormalized >= TRIGGER);
    }

    // The multiplexer, the ADCs and the averaging run on every tick; the
    // LUT, the trigger and the report only on the 1 kHz tick.
    blocks.forEach((block, index) => {
      const active =
        index >= 1 && index <= 3
          ? true
          : index === 4
            ? state.report > 0
            : false;
      block.classList.toggle("is-active", active);
    });

    stats.raw.textContent = String(Math.round(demoRaw));
    stats.normalized.textContent = `${Math.round(demoNormalized * 100)}%`;
    stats.state.textContent = demoNormalized >= TRIGGER ? "triggered" : "idle";
    stats.state.classList.toggle("is-live", demoNormalized >= TRIGGER);

    // The eight channels of the current position, read in parallel.
    for (let line = 0; line < channelCells.length; line += 1) {
      const cell = channelCells[line];
      const keyId = current.lines[line];
      const value = cell.querySelector("[data-channel-value]");
      const bar = cell.querySelector("[data-channel-bar]");
      const net = cell.querySelector("[data-channel-net]");
      if (stepped) net.textContent = current.nets[line] ?? "—";
      if (keyId === null) {
        cell.classList.add("is-empty");
        value.textContent = "—";
        bar.style.width = "0%";
        cell.removeAttribute("title");
        continue;
      }
      cell.classList.remove("is-empty");
      const raw = rawValueFor(keyId);
      value.textContent = String(Math.round(raw));
      bar.style.width = `${Math.round(normalizedFor(raw) * 100)}%`;
      if (stepped) {
        cell.setAttribute(
          "title",
          `${map.keys[keyId].label || "key"} — net ${current.nets[line]}, channel ${line}`,
        );
      }
    }
  }

  /* Controls ------------------------------------------------------------- */

  function setPlaying(playing) {
    state.playing = playing;
    playButton.textContent = playing ? "Pause" : "Play";
    playButton.setAttribute("aria-pressed", String(!playing));
    if (liveRegion) {
      liveRegion.textContent = playing ? "Scan running." : "Scan paused.";
    }
  }

  playButton.addEventListener("click", () => setPlaying(!state.playing));

  stepButton.addEventListener("click", () => {
    setPlaying(false);
    advance();
    render();
    if (liveRegion) {
      const current = step();
      liveRegion.textContent = `Stepped to mux counter ${current.counter}, address ${current.address.join("")}, channel ${current.channel}.`;
    }
  });

  /* The real sweep takes 500 µs; the figure plays it back slower by whatever
   * the toggle and the rate say. */
  function rateHintText() {
    const sweepMs = 16 * currentDuration();
    const realMs = (16 / (state.rate * 1000)) * 1000;
    return `The multiplexer steps at ${state.rate} kHz — a sweep of sixteen positions takes ${Math.round(realMs * 1000)} µs, so the figure runs it ${Math.round(sweepMs / realMs).toLocaleString("en-US")}× slower`;
  }

  slowButton.addEventListener("click", () => {
    state.slowMotion = !state.slowMotion;
    slowButton.setAttribute("aria-pressed", String(state.slowMotion));
    slowButton.textContent = state.slowMotion ? "Slow motion" : "Faster";
    state.accumulator = 0;
    if (rateHint) rateHint.textContent = rateHintText();
  });

  for (const button of rateButtons) {
    button.addEventListener("click", () => {
      state.rate = Number(button.dataset.scanRate);
      for (const other of rateButtons) {
        other.setAttribute("aria-pressed", String(other === button));
      }
      state.accumulator = 0;
      if (rateHint) rateHint.textContent = rateHintText();
    });
  }

  reducedMotion.addEventListener("change", (event) => {
    if (event.matches) setPlaying(false);
  });

  /* Loop ----------------------------------------------------------------- */

  function frame(now) {
    if (lastTime === null) lastTime = now;
    const delta = now - lastTime;
    lastTime = now;

    if (!state.visible || !state.running) return;

    state.demoPhase = (state.demoPhase + delta / 2800) % 1;
    state.report = Math.max(0, state.report - delta / 260);

    if (state.playing) {
      state.accumulator += delta;
      const duration = currentDuration();
      let guard = 0;
      while (state.accumulator >= duration && guard < 4096) {
        state.accumulator -= duration;
        advance();
        guard += 1;
      }
    }

    // The sampled values move continuously; the position they are read at
    // changes every step. Thirty repaints a second is plenty for either.
    if (now - state.painted >= 33) {
      state.painted = now;
      render();
    }
  }

  /* Off-screen and hidden tabs are where a page like this loses its frame
   * budget: nothing is worth drawing that nobody is looking at. */
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) state.visible = entry.isIntersecting;
      },
      { rootMargin: "120px" },
    );
    observer.observe(figure);
  }

  document.addEventListener("visibilitychange", () => {
    state.running = document.visibilityState !== "hidden";
  });

  setPlaying(state.playing);
  render();
  if (rateHint) rateHint.textContent = rateHintText();
  // A timer rather than requestAnimationFrame: the scan is a fixed-rate
  // process, and a timer keeps it stepping even when the page is not
  // painting (a background tab, or a headless renderer).
  window.setInterval(() => frame(performance.now()), 16);
})();
