/* System figure for the "Scaling out" section of the Hall effect keyboard post.
 *
 * One AT32F405 master and five AT32F423 slaves, the five 6 Mbaud UART links
 * between them and the USB link to the host. The slaves are independent: each
 * runs its own 8 kHz tick over its own keys and streams an unsolicited report
 * frame per tick, carrying the pressed-state bitmap of all its keys plus the
 * analog value of one key, cycling through them. The master never asks for a
 * report; it applies what arrives in its UART IDLE interrupt and does the
 * filtering, the lookup table, the trigger and the HID report on its own tick.
 *
 * The layout of the 60% comes from the firmware: scripts/zellia-nexus-map.mjs
 * parses the master's keymap, the RGB table and the analog map and writes
 * scan-nexus-map.js.
 */

(() => {
  const figure = document.querySelector("figure.zellia-nexus");
  const map = window.NEXUS_MAP;
  if (!figure || !map) return;

  const SVG_NS = "http://www.w3.org/2000/svg";
  const svg = figure.querySelector("[data-nexus-diagram]");
  const liveRegion = figure.querySelector("[data-nexus-live]");
  const rateButtons = [...figure.querySelectorAll("[data-nexus-rate]")];
  const rateNote = figure.querySelector("[data-nexus-note]");
  const readout = figure.querySelector("[data-nexus-readout]");
  if (!svg) return;

  /* The rates are the real ones: the TKL board's HID rate and per-key
   * refresh, and the rate the master and the slaves actually run at. */
  const RATES = [
    { hz: 1000, label: "1 kHz", note: "slower than the TKL board managed" },
    { hz: 2000, label: "2 kHz", note: "the TKL board’s per-key refresh" },
    {
      hz: 8000,
      label: "8 kHz",
      note: "what the master and the five slaves run at",
    },
  ];

  const SLAVES = [
    { id: 0, usart: "USART6" },
    { id: 1, usart: "USART2" },
    { id: 2, usart: "USART4" },
    { id: 3, usart: "UART8" },
    { id: 4, usart: "UART7" },
  ];

  const SENSORS_PER_SLAVE = 17; // ADVANCED_KEY_NUM in the slave firmware

  /* One key is held down for the length of the figure, so the trigger has
   * something to fire on. */
  const DEMO_KEY = "KEY_F";
  const REST_VALUE = 1180; // raw 12-bit value of a key at rest
  const FULL_VALUE = 3960; // raw 12-bit value of a key fully pressed
  const TRIGGER = 0.5; // normalized actuation point
  const DEMO_MS = 1600; // one press and release

  /* Diagram geometry, in SVG user units. */
  const LAYOUT = {
    slave: { x: 8, w: 150, h: 44, gap: 40, top: 84 },
    master: { x: 548, w: 204, top: 84, h: 216 },
    host: { x: 548, w: 204, top: 14, h: 42 },
    board: { x: 80, y: 352, unit: 40, inset: 3 },
  };

  /* The keyboard, in key units. */
  const BOARD_W = Math.max(...map.rows.map((row) => row.width));
  const BOARD_H = map.rows.length * LAYOUT.board.unit;

  const state = {
    rate: RATES[2],
    masterTick: 0,
    usbCount: 0,
    packets: [],
    visible: true,
    running: true,
    report: "",
    lastReport: "",
    lastTime: null,
    demoPhase: 0,
    masterAccumulator: 0,
    usbAccumulator: 0,
    tickFlashUntil: 0,
  };

  /* The key that is held down, and the value it reports. */
  const demoCap = map.caps.find((cap) => cap.keycode === DEMO_KEY);

  function demoValue() {
    const press =
      state.demoPhase < 0.5 ? state.demoPhase * 2 : (1 - state.demoPhase) * 2;
    return REST_VALUE + (FULL_VALUE - REST_VALUE) * press;
  }

  function normalizedFor(raw) {
    const span = FULL_VALUE - REST_VALUE;
    return Math.min(1, Math.max(0, (raw - REST_VALUE) / span));
  }

  function el(name, attrs = {}) {
    const node = document.createElementNS(SVG_NS, name);
    for (const [key, value] of Object.entries(attrs)) {
      node.setAttribute(key, String(value));
    }
    return node;
  }

  function text(node, x, y, className, content, anchor) {
    node.setAttribute("x", x);
    node.setAttribute("y", y);
    node.setAttribute("class", className);
    if (anchor) node.setAttribute("text-anchor", anchor);
    node.textContent = content;
    return node;
  }

  /* Build the diagram --------------------------------------------------- */

  const links = [];
  const slaveNodes = [];
  const keyNodes = new Map();

  const host = el("g");
  host.appendChild(
    el("rect", {
      class: "zn-node",
      x: LAYOUT.host.x,
      y: LAYOUT.host.top,
      width: LAYOUT.host.w,
      height: LAYOUT.host.h,
      rx: 8,
    }),
  );
  host.appendChild(
    text(
      el("text"),
      LAYOUT.host.x + 12,
      LAYOUT.host.top + 19,
      "zn-title",
      "HOST",
    ),
  );
  host.appendChild(
    text(
      el("text"),
      LAYOUT.host.x + 12,
      LAYOUT.host.top + 33,
      "zn-sub",
      "USB HID",
    ),
  );
  svg.appendChild(host);

  const master = el("g");
  master.appendChild(
    el("rect", {
      class: "zn-node zn-node--master",
      x: LAYOUT.master.x,
      y: LAYOUT.master.top,
      width: LAYOUT.master.w,
      height: LAYOUT.master.h,
      rx: 8,
    }),
  );
  master.appendChild(
    text(
      el("text"),
      LAYOUT.master.x + 12,
      LAYOUT.master.top + 22,
      "zn-title",
      "MASTER",
    ),
  );
  master.appendChild(
    text(
      el("text"),
      LAYOUT.master.x + 12,
      LAYOUT.master.top + 36,
      "zn-sub",
      "AT32F405KCU7",
    ),
  );

  const masterBlocks = {};
  const blockLabels = [
    ["tick", "8 kHz tick"], // the label follows the rate
    ["rx", "5 × UART RX (IDLE ISR)"],
    ["filter", "keymap · filter · LUT"],
    ["hid", "trigger → HID report"],
  ];
  let blockY = LAYOUT.master.top + 52;
  for (const [name, label] of blockLabels) {
    const rect = el("rect", {
      class: "zn-node",
      x: LAYOUT.master.x + 12,
      y: blockY,
      width: LAYOUT.master.w - 24,
      height: 26,
      rx: 6,
    });
    master.appendChild(rect);
    const labelNode = text(
      el("text"),
      LAYOUT.master.x + 21,
      blockY + 17,
      "zn-block-label",
      label,
    );
    master.appendChild(labelNode);
    masterBlocks[name] = { rect, label: labelNode };
    blockY += 32;
  }

  const masterRate = text(
    el("text"),
    LAYOUT.master.x + 12,
    LAYOUT.master.top + LAYOUT.master.h - 26,
    "zn-badge",
    "",
  );
  master.appendChild(masterRate);
  const masterCount = text(
    el("text"),
    LAYOUT.master.x + 12,
    LAYOUT.master.top + LAYOUT.master.h - 11,
    "zn-count",
    "",
  );
  master.appendChild(masterCount);
  svg.appendChild(master);

  SLAVES.forEach((slave, index) => {
    const top = LAYOUT.slave.top + index * LAYOUT.slave.gap;
    const group = el("g");
    const box = el("rect", {
      class: "zn-node",
      x: LAYOUT.slave.x,
      y: top,
      width: LAYOUT.slave.w,
      height: LAYOUT.slave.h,
      rx: 8,
    });
    group.appendChild(box);
    group.appendChild(
      text(
        el("text"),
        LAYOUT.slave.x + 12,
        top + 17,
        "zn-title",
        `SLAVE ${slave.id + 1}`,
      ),
    );
    group.appendChild(
      text(el("text"), LAYOUT.slave.x + 12, top + 29, "zn-sub", "AT32F423"),
    );
    const badge = text(
      el("text"),
      LAYOUT.slave.x + LAYOUT.slave.w - 12,
      top + 17,
      "zn-badge",
      "",
      "end",
    );
    group.appendChild(badge);

    /* the region of keys this slave owns */
    const squares = [];
    const squareSize = 6;
    const squareStride = 8;
    for (let k = 0; k < SENSORS_PER_SLAVE; k += 1) {
      const square = el("rect", {
        class: "zn-key",
        x: LAYOUT.slave.x + 10 + k * squareStride,
        y: top + 33,
        width: squareSize,
        height: squareSize,
        rx: 1,
      });
      group.appendChild(square);
      squares.push(square);
    }

    svg.appendChild(group);
    slaveNodes.push({
      ...slave,
      box,
      badge,
      squares,
      top,
      index,
      accumulator: 0,
      squareIndex: 0,
      litSquare: null,
      litCap: null,
      trailCap: null,
      keys: [],
    });

    /* the UART link */
    const y = top + LAYOUT.slave.h / 2;
    const path = el("path", {
      class: "zn-link",
      d: `M ${LAYOUT.slave.x + LAYOUT.slave.w} ${y} L ${LAYOUT.master.x} ${y}`,
    });
    svg.appendChild(path);
    links.push(path);
    svg.appendChild(
      text(
        el("text"),
        LAYOUT.slave.x + LAYOUT.slave.w + 8,
        y - 5,
        "zn-link-label",
        slave.usart,
      ),
    );
  });

  /* USB link */
  const usbX = LAYOUT.master.x + LAYOUT.master.w / 2;
  svg.appendChild(
    el("path", {
      class: "zn-link zn-link--usb",
      d: `M ${usbX} ${LAYOUT.master.top} L ${usbX} ${LAYOUT.host.top + LAYOUT.host.h}`,
    }),
  );
  svg.appendChild(
    text(
      el("text"),
      usbX + 6,
      LAYOUT.master.top - 8,
      "zn-link-label",
      "USB · 1 kHz",
    ),
  );

  const packetLayer = el("g");
  svg.appendChild(packetLayer);

  /* The keyboard --------------------------------------------------------- */

  const board = el("g");
  svg.appendChild(board);

  const rowsByY = [...map.rows].sort((a, b) => a.row - b.row);
  rowsByY.forEach((row, rowIndex) => {
    const y = LAYOUT.board.y + rowIndex * LAYOUT.board.unit;
    for (const cap of map.caps) {
      if (cap.row !== row.row) continue;
      const rect = el("rect", {
        class: `zn-cap zn-r${cap.primary}`,
        x: LAYOUT.board.x + cap.left * LAYOUT.board.unit,
        y,
        width: cap.width * LAYOUT.board.unit - LAYOUT.board.inset,
        height: LAYOUT.board.unit - LAYOUT.board.inset,
        rx: 3,
      });
      board.appendChild(rect);
      keyNodes.set(cap.id, rect);
    }
  });

  svg.appendChild(
    text(
      el("text"),
      LAYOUT.board.x - 8,
      LAYOUT.board.y - 18,
      "zn-link-label",
      "THE 60% · THE LIT KEY IS THE ONE BEING REPORTED",
    ),
  );

  svg.setAttribute("viewBox", `0 0 760 ${LAYOUT.board.y + BOARD_H + 20}`);

  /* The keys each slave owns, in the order the slave cycles them. */
  for (const slave of slaveNodes) {
    slave.keys = map.slaves[slave.index].sensors;
    for (const entry of slave.keys) {
      const square = slave.squares[entry.sensor];
      if (square) square.classList.add("is-mapped");
    }
  }

  /* Animation ------------------------------------------------------------ */

  function tickInterval() {
    return 1000 / state.rate.hz;
  }

  /* The real report rate is far too fast to draw one frame per report, so
   * the figure draws a sample of the stream: one frame every sixtieth of a
   * tick, and never more than one per animation frame. The rate still shows,
   * because a faster scan is sampled more often and its frames cross the
   * link quicker. */
  const SLOW_MOTION = 60;

  function sampleMs() {
    return Math.max(tickInterval() * SLOW_MOTION, 16);
  }

  /* How long a frame takes to cross its link on screen. */
  function travelMs() {
    return Math.max(40, Math.min(260, 240000 / state.rate.hz));
  }

  function setRate(rate) {
    state.rate = rate;
    for (const button of rateButtons) {
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.nexusRate === String(rate.hz)),
      );
    }
    if (rateNote) rateNote.textContent = rate.note;
    masterRate.textContent = `${rate.label} · ${(rate.hz * SLAVES.length) / 1000} kframes/s in`;
    masterBlocks.tick.label.textContent = `${rate.label} tick`;
    for (const slave of slaveNodes) {
      slave.badge.textContent = rate.label;
    }
    for (const packet of state.packets) packet.node.remove();
    state.packets.length = 0;
    // The slaves have no shared time base, so they are spread across the tick
    // instead of firing in lockstep.
    const sample = sampleMs();
    for (const slave of slaveNodes) {
      slave.accumulator = (slave.index / SLAVES.length) * sample;
    }
    state.masterAccumulator = 0;
    state.usbAccumulator = 0;
    state.tickFlashUntil = 0;
  }

  function spawnPacket(slave, at) {
    const node = el("rect", {
      class: "zn-packet",
      x: 0,
      y: 0,
      width: 6,
      height: 6,
      rx: 2,
    });
    packetLayer.appendChild(node);
    state.packets.push({
      node,
      slave,
      start: at,
      duration: travelMs(),
      kind: "uart",
    });
  }

  function spawnUsbPacket(at) {
    const node = el("rect", {
      class: "zn-packet zn-packet--usb",
      x: 0,
      y: 0,
      width: 5,
      height: 5,
      rx: 1.5,
    });
    packetLayer.appendChild(node);
    state.packets.push({
      node,
      slave: null,
      start: at,
      duration: 140,
      kind: "usb",
    });
  }

  function flash(node, until) {
    node.classList.add("is-active");
    node.dataset.flashUntil = String(until);
  }

  function frame(now) {
    const raw = state.lastTime === null ? 0 : now - state.lastTime;
    state.lastTime = now;

    if (!state.visible || !state.running) return;

    // A tab that was in the background comes back with a huge delta. Trying to
    // catch up would fire a burst of reports that never happened.
    if (raw > 400) {
      for (const slave of slaveNodes) slave.accumulator = 0;
      state.masterAccumulator = 0;
      state.usbAccumulator = 0;
    }
    const delta = Math.min(raw, 250);

    const sample = sampleMs();
    const flashMs = Math.min(90, sample * 0.45);

    /* The key that is held down: its value crosses the trigger twice a
     * second, and the master fires on the way down and releases on the way
     * back up. */
    state.demoPhase = (state.demoPhase + delta / DEMO_MS) % 1;
    const demoRaw = demoValue();
    const demoNormalized = normalizedFor(demoRaw);
    const demoNode = demoCap ? keyNodes.get(demoCap.id) : null;
    if (demoNode) {
      demoNode.classList.toggle("is-pressed", demoNormalized >= TRIGGER);
    }

    for (const slave of slaveNodes) {
      slave.accumulator += delta;
      let guard = 0;
      while (slave.accumulator >= sample && guard < 4) {
        slave.accumulator -= sample;
        guard += 1;
        spawnPacket(slave, now);

        /* the slave cycles index through its own keys: one key's analog value
         * per report, the pressed bitmap of all of them every time */
        if (slave.litSquare) slave.litSquare.classList.remove("is-live");
        slave.squareIndex =
          (slave.squareIndex + 1) % Math.max(1, slave.keys.length);
        const entry = slave.keys[slave.squareIndex];
        if (entry) {
          const square = slave.squares[entry.sensor];
          if (square) {
            square.classList.add("is-live");
            slave.litSquare = square;
          }
          // The key it is reporting lights up, and the one before it keeps a
          // faint trail for a moment.
          if (slave.trailCap) slave.trailCap.classList.remove("is-trail");
          slave.trailCap = slave.litCap;
          if (slave.trailCap) slave.trailCap.classList.remove("is-live");
          const cap = keyNodes.get(entry.cap);
          if (cap) {
            cap.classList.remove("is-trail");
            cap.classList.add("is-live");
            slave.litCap = cap;
          }
          const keycode = map.caps[entry.cap].keycode.replace("KEY_", "");
          state.report = `slave ${slave.id + 1} · sensor ${entry.sensor} · ${keycode}`;
        }

        flash(slave.box, now + flashMs);
      }
      if (Number(slave.box.dataset.flashUntil ?? 0) < now)
        slave.box.classList.remove("is-active");
    }

    /* move the packets along their links */
    for (let i = state.packets.length - 1; i >= 0; i -= 1) {
      const packet = state.packets[i];
      const t = (now - packet.start) / packet.duration;
      if (t >= 1) {
        packet.node.remove();
        state.packets.splice(i, 1);
        if (packet.kind === "uart") {
          flash(masterBlocks.rx.rect, now + flashMs);
        } else {
          flash(masterBlocks.hid.rect, now + 160);
          state.usbCount += 1;
          masterCount.textContent = `${state.usbCount} HID reports`;
        }
        continue;
      }
      if (packet.kind === "uart") {
        const from = LAYOUT.slave.x + LAYOUT.slave.w;
        packet.node.setAttribute("x", from + t * (LAYOUT.master.x - from) - 3);
        packet.node.setAttribute(
          "y",
          packet.slave.top + LAYOUT.slave.h / 2 - 3,
        );
      } else {
        packet.node.setAttribute("x", usbX - 2.5);
        packet.node.setAttribute(
          "y",
          LAYOUT.master.top -
            t * (LAYOUT.master.top - (LAYOUT.host.top + LAYOUT.host.h)) -
            2.5,
        );
      }
    }

    /* the master's own tick, on the same rate as the scan */
    state.masterAccumulator += delta;
    if (state.masterAccumulator >= sample) {
      state.masterAccumulator -= sample;
      state.masterTick += 1;
      if (now >= state.tickFlashUntil) {
        state.tickFlashUntil = now + Math.min(120, sample * 0.3);
        flash(masterBlocks.tick.rect, state.tickFlashUntil);
      }
    }

    /* the host polls the USB link once a millisecond, whatever the scan does */
    state.usbAccumulator += delta;
    if (state.usbAccumulator >= 1000) {
      state.usbAccumulator -= 1000;
      spawnUsbPacket(now);
    }

    for (const block of Object.values(masterBlocks)) {
      if (Number(block.rect.dataset.flashUntil ?? 0) < now)
        block.rect.classList.remove("is-active");
    }

    /* the readout follows the last report, but only when it changed */
    const line = `${state.report} · held ${DEMO_KEY.replace("KEY_", "")}: ${Math.round(demoRaw)} (${Math.round(demoNormalized * 100)}%) ${demoNormalized >= TRIGGER ? "triggered" : "idle"}`;
    if (readout && line !== state.lastReport) {
      state.lastReport = line;
      readout.textContent = line;
    }
  }

  for (const button of rateButtons) {
    button.addEventListener("click", () => {
      const rate = RATES.find(
        (candidate) => candidate.hz === Number(button.dataset.nexusRate),
      );
      setRate(rate);
      if (liveRegion)
        liveRegion.textContent = `Rate set to ${rate.label}. ${rate.note}.`;
    });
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

  setRate(state.rate);
  // A timer rather than requestAnimationFrame: the scan is a fixed-rate
  // process, and a timer keeps it stepping even when the page is not
  // painting (a background tab, or a headless renderer).
  window.setInterval(() => frame(performance.now()), 16);
})();
