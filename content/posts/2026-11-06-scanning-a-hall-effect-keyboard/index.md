---
title: "Scanning a Hall Effect Keyboard"
date: "2026-11-06"
slug: "scanning-a-hall-effect-keyboard"
description: "A deep dive into making a Hall effect keyboard: 87 analog sensors behind a 16-way multiplexer, what the multiplexer datasheet promises, and what the board actually delivers."
tags: ["Hall Effect", "STM32", "PCB", "Embedded"]
---

## How this started

I did not know how to design a PCB when I started this. I knew how to write firmware for one, and I had a vague sense of what a Hall effect keyboard was supposed to feel like, but nothing in between.

Two things closed that gap. The first was [rephlexzero](https://github.com/RephlexZero) on GitHub, who started me learning PCB design and who answered an unreasonable number of my questions along the way. The second was [this video](https://www.youtube.com/watch?v=aVUqaB0IMh4), which he linked me: a full KiCad 6 STM32 board design, from a blank schematic to a routed board. That video is where I learned to route — and, more usefully, what a Hall effect keyboard is actually made of.

This is the story of the two boards that came out of it, and mostly of the wall in the middle. The first is a TKL that fits on one microcontroller. The second is a 60% that stopped trying.

## What a Hall effect keyboard is made of

A mechanical switch closes a contact. A Hall effect keyboard replaces that contact with a magnet glued to the stem and a linear Hall sensor sitting on the PCB. The magnet moves closer to the sensor as the key goes down, the sensor outputs a voltage proportional to the field, and the controller compares that voltage against a threshold you chose.

Two things fall out of that. The actuation point becomes a number instead of a fixed mechanical event, so you can move it. And because the value is continuous, the controller can fire the press on the way down and the release on the way back up — which is what rapid trigger is.

That is the whole idea. Everything below is about the cost of getting 87 of those voltages out of a microcontroller quickly enough to feel like a keyboard, and about what it took to keep the readings clean.

Three components carry the design:

- a **Hall sensor** per key,
- a **microcontroller** with ADCs to read them,
- and, because 87 analog inputs is far more than any MCU has pins for, a **multiplexer** that shares one ADC across many sensors.

## The prototype

Before there was a first board, there was a prototype: an SLSS49E linear Hall sensor, an STM32F303, and a CD74HC4067 — a 16-to-1 analog multiplexer in a 24-pin package. Two layers of copper.

The 4067 has one common pin, sixteen inputs, four address lines and an enable. So one 4067 can put sixteen sensors onto a single ADC pin, and covering 87 keys means a bank of them sharing one address bus, each with its common landing on its own ADC input. Sixteen positions times eight lines is 128 slots, 87 of which hold a key.

We wanted the scan fast. Fast enough that a press lands inside a frame, fast enough that rapid trigger feels like it is tracking your finger rather than your keyboard.

And then we hit a wall: **the faster we scanned, the noisier the readings got.** Not less smooth — noisy. Keys firing that were not pressed, actuation points drifting while you held still, values jumping by counts that should not exist. We could turn the scan rate up and the keyboard up and the noise up with it.

## The multiplexer, and what its datasheet actually says

The instinct was to blame the multiplexer. Its on-resistance is the obvious suspect: every sensor's output reaches the ADC through it, so whatever it adds is added to all 87 channels.

Here is what the CD74HC4067 datasheet (TI, SCHS209D) gives you, at V<sub>CC</sub> = 4.5 V and I<sub>O</sub> = 1 mA:

| Condition                        | R<sub>ON</sub> typ | R<sub>ON</sub> max |
| -------------------------------- | ------------------ | ------------------ |
| 25 °C, V<sub>CC</sub> → GND      | 70 Ω               | 160 Ω              |
| 25 °C, GND → V<sub>CC</sub>      | 90 Ω               | 180 Ω              |
| −40…85 °C, V<sub>CC</sub> → GND  | 200 Ω              | 240 Ω              |
| −55…125 °C, V<sub>CC</sub> → GND | 240 Ω              | 270 Ω              |

plus ΔR<sub>ON</sub> between any two switches, 10 Ω typical.

Three things in that table are worth sitting with.

**The number in the middle is not a constant.** Figure 14-1 in the same datasheet plots on-resistance against the input signal voltage: at V<sub>CC</sub> = 4.5 V and 25 °C it starts near 60 Ω at 0 V, peaks around 90 Ω near 1.5 V, and falls back to about 65 Ω by 4.5 V. "70 Ω typical" is one point on a curve that moves by tens of percent across the range.

And the range matters, because a ratiometric Hall sensor does not sit politely in the middle of its supply. Its null output is at half the supply and full scale is near one rail or the other. The HAL93x on the second board, for instance, has its null at 2.5 V on a 5 V supply and swings between roughly 1.5 V and 3.5 V. The sensor walks the R<sub>ON</sub> curve while the key travels, so the gain of the measurement shifts slightly with press depth — and differently for every key, because no two keys sit at the same point on their own magnet's curve.

**The table is at 25 °C.** A keyboard on a desk is not at 25 °C, and at −40…85 °C the typical on-resistance is 200 Ω rather than 70 Ω. Everything below scales with that number.

**The switching numbers are not the number you need.** The datasheet gives these, into a 50 pF load:

| Parameter                                                              | Typ   | Max   |
| ---------------------------------------------------------------------- | ----- | ----- |
| Propagation delay, switch in to out (t<sub>PHL</sub>, t<sub>PLH</sub>) | 13 ns | 19 ns |
| Turn on, address to out (t<sub>PZH</sub>)                              | 47 ns | 69 ns |
| Turn off, address to out (t<sub>PHZ</sub>)                             | 58 ns | 73 ns |

The 13 ns is the number everyone quotes, and it is the wrong one. It is the propagation delay of a logic signal through the switch — how fast the output _starts_ to move. What matters is the other two: the address-to-out turn-on, and then the analog settling on top of it.

## The arithmetic

Here is the settling calculation I should have done before the first board rather than after the third.

The ADC is a successive-approximation register with a sample-and-hold capacitor on its input. Before a conversion can be trusted to 12 bits, that capacitor has to be charged to the new voltage. With a source resistance R and a node capacitance C, the error decays as e<sup>−t/τ</sup> with τ = R·C, so reaching half an LSB out of a full-scale step needs

t ≥ τ · ln(2 · 4096) ≈ 9 · τ

The numbers that matter are:

- the resistance in that path: the sensor's output impedance, plus the trace, plus R<sub>ON</sub>;
- the capacitance: the multiplexer's own 50 pF common capacitance (C<sub>COM</sub>, from the datasheet), plus the ADC's sample-and-hold, plus a few picofarads of board stray.

The 50 pF dominates, so the answer barely moves with the assumptions you are least sure about. Take R<sub>ON</sub> at its 25 °C maximum of 160 Ω and C = 60 pF:

τ = 160 Ω × 60 pF = 9.6 ns → 9τ ≈ 86 ns

Take it at the −40…85 °C maximum of 240 Ω:

τ = 240 Ω × 60 pF = 14.4 ns → 9τ ≈ 130 ns

Add the 47 ns typical (83 ns max) that the output needs after the address changes, and you land at roughly **100–200 ns before the ADC is allowed to sample a new position**.

The acquisition window is what that has to fit into. On the G474 the ADC clock is PCLK/4 = 42.5 MHz, and a conversion takes the sampling time plus 12.5 cycles. At the 92.5-cycle sampling time the acquisition window is

92.5 / 42.5 MHz = 2.18 µs

which is about **fifteen times** the ~150 ns the multiplexer needs. That headroom is what the second board bought.

The first board did not have it, and the knob that controlled it was the same knob that controlled the scan rate. The F3 offers sampling times from 1.5 to 239.5 cycles, and they trade directly against each other: at the fast end the acquisition window is a few tens of nanoseconds — comfortably less than the ~100–200 ns the multiplexer needs — and the ADC is sampling a value that has not finished settling. At the slow end each conversion costs about 7 µs and the sweep stops being instant. There is a narrow window in between, and it is not wide enough to also win the scan rate.

That is the wall, and no amount of firmware gets over it. Shortening the sampling window is the only way to scan faster, and shortening the sampling window is exactly what breaks the measurement. Every time we bought scan rate with sampling time, we bought noise with it.

## And then the board turned out to matter more than the chip

Here is the part I got wrong for the longest time. I spent a while convinced the noise was a firmware problem: a filter that was too slow, a sampling schedule that was too clever, a threshold that was jittering.

It was the board.

The first board was two layers. On two layers, the analog trace and its return current share the same copper, and the multiplexer's switching glitch — the common node discharging and recharging through R<sub>ON</sub> on every address change — has to return through the same ground the ADC is referencing. So every channel change pushed a step into the measurement of the other 127 channels. The faster the scan, the more often that happened.

The second board is four layers with via stitching. The analog section gets a ground plane of its own, and the stitching vias give that glitch current a low-impedance path back to the plane instead of out through the analog ground. The noise floor dropped, and the scan rate stopped being coupled to it.

None of that is in the firmware. Two extra copper layers and some vias bought more than a faster MCU did.

## The first board: Zellia TKL

|             | The prototype | Zellia TKL            |
| ----------- | ------------- | --------------------- |
| Sensor      | SLSS49E       | HAL9030SO             |
| MCU         | STM32F303     | STM32G474             |
| Layers      | 2             | 4, with via stitching |
| Multiplexer | CD74HC4067    | CD74HC4067            |

The multiplexer stayed. It was never the problem, and throwing away a part that was working is a good way to keep a bug.

The MCU moved to an STM32G474: 170 MHz from an 8 MHz crystal through the PLL, four ADCs with circular DMA, and an ADC clock of PCLK/4 = 42.5 MHz. Eight ADC lines means eight multiplexer commons, which is 128 slots.

The sensor moved to the HAL9030SO — Honeywell's HAL93x family, in the 8-pin SOIC that the "SO" order code names. Like the one before it, it is ratiometric, with its null at 2.5 V on a 5 V supply, but it is a better sensor for this job: sensitivities of 0.9–1.4 mV/G across the grades, 100 kHz of bandwidth against a 2 kHz scan, 0.1 µV/√Hz of output noise density, ±2% of full-scale linearity, and it can drive a 10 kΩ load.

## What the firmware does with it

The scan is a timer, a multiplexer, four ADCs and a DMA, and it fits in about forty lines.

A timer (TIM2) ticks at 31.99 kHz — 170 MHz divided by a period of 5313. On every tick the firmware advances the multiplexer to the next position, and the ADC conversions for that position are collected by DMA while the next tick is being set up.

The eight sensors behind a position are read together, not one after another: four ADCs, two regular channels each, one DMA block. The timer callback adds up the four samples of each channel, pushes the eight averages into their ring buffers, and only then steps the address. The multiplexer sits still for the whole conversion window, which is exactly why the settling budget in the previous section had to fit inside one tick.

The address is walked in **Gray code**. `analog.h` has

```c
#define ADDRESS BCD_TO_GRAY(g_analog_active_channel)
```

and the same transform is applied to the four GPIOs that drive S0–S3. That is not decoration. The multiplexer glitches on every address change, and in Gray order exactly one address line changes at a time, so the glitch happens once per step instead of up to four times.

It also means the physical channel order is not 0, 1, 2, 3… The counter walks 0, 1, 3, 2, 6, 7, 5, 4, 12, 13, 15, 14, 10, 11, 9, 8.

There is one more piece of timing worth naming. The timer callback only advances the multiplexer if it is still early in the timer period (`CNT < 1000`, about 5.9 µs). If the interrupt was already late, the position is skipped instead of compounding a backlog that the next tick cannot recover from. Skipping a position is a visible artefact; a falling further behind is not.

## The scan, end to end

<figure class="zellia-scan" aria-labelledby="zellia-scan-title">
  <p class="zellia-scan__eyebrow">Zellia TKL · 87 keys · 16 multiplexer positions × 8 ADC lines</p>
  <h3 class="zellia-scan__title" id="zellia-scan-title">One sweep of the analog matrix</h3>
  <p class="zellia-scan__subtitle">Every 31.2 µs the multiplexer steps to the next position, and while it sits there the eight sensors behind it are converted at once — four ADCs, four samples each. The row comes up together.</p>
  <div class="zellia-scan__controls">
    <div class="zellia-scan__segmented" role="group" aria-label="Playback">
      <button type="button" data-scan-toggle aria-pressed="false">Pause</button>
      <button type="button" data-scan-step>Step</button>
      <button type="button" data-scan-slow aria-pressed="true">Slow motion</button>
    </div>
    <div class="zellia-scan__segmented" role="group" aria-label="Scan rate">
      <button type="button" data-scan-rate="8" aria-pressed="false">8 kHz</button>
      <button type="button" data-scan-rate="16" aria-pressed="false">16 kHz</button>
      <button type="button" data-scan-rate="32" aria-pressed="true">32 kHz</button>
      <button type="button" data-scan-rate="64" aria-pressed="false">64 kHz</button>
    </div>
    <span class="zellia-scan__hint" data-scan-hint>The rate the multiplexer steps · sixteen positions in 500 µs</span>
  </div>
  <div class="zellia-scan__chain">
    <div class="zellia-scan__block" data-scan-block>
      <span class="zellia-scan__block-name">Sensors</span>
      <span class="zellia-scan__block-detail" data-block-detail>87 of 128 slots</span>
    </div>
    <span class="zellia-scan__arrow" aria-hidden="true">→</span>
    <div class="zellia-scan__block" data-scan-block>
      <span class="zellia-scan__block-name">CD74HC4067</span>
      <span class="zellia-scan__block-detail" data-block-detail>position 0 of 16</span>
    </div>
    <span class="zellia-scan__arrow" aria-hidden="true">→</span>
    <div class="zellia-scan__block" data-scan-block>
      <span class="zellia-scan__block-name">4 × ADC + DMA</span>
      <span class="zellia-scan__block-detail" data-block-detail>line 1 of 8</span>
    </div>
    <span class="zellia-scan__arrow" aria-hidden="true">→</span>
    <div class="zellia-scan__block" data-scan-block>
      <span class="zellia-scan__block-name">Average</span>
      <span class="zellia-scan__block-detail" data-block-detail>4 samples → 8 deep</span>
    </div>
    <span class="zellia-scan__arrow" aria-hidden="true">→</span>
    <div class="zellia-scan__block" data-scan-block>
      <span class="zellia-scan__block-name">LUT + trigger</span>
      <span class="zellia-scan__block-detail" data-block-detail>HID report @ 1 kHz</span>
    </div>
  </div>
  <br>
  <div class="zellia-scan__board">
    <svg data-scan-board role="img" aria-label="Top-down view of the TKL keyboard, with the keys behind the current multiplexer position highlighted"></svg>
  </div>
  <p class="zellia-scan__caption">The eight channels behind this position — converted at once by four ADCs, four samples each. The net names are the board's own: <code>&lt;row&gt;&lt;column&gt;</code>, so <code>00</code> is the top-left key and <code>10</code> the one under it. The last three readouts follow one key that is being held down.</p>
  <p class="zellia-scan__caption">The rows are drawn in the order the keyboard is read, and a whole row is sampled at once — the multiplexer sits still while all eight channels behind it are converted. The mux counter in the readout is the real one: the address lines change in Gray code, so the electrical order is scrambled even though every key is refreshed at the same rate.</p>
  <div class="zellia-scan__channels">
    <div class="zellia-scan__channel" data-channel><span class="zellia-scan__channel-label">L0 <span class="zellia-scan__channel-net" data-channel-net>—</span></span><span class="zellia-scan__channel-bar"><i data-channel-bar></i></span><span class="zellia-scan__channel-value" data-channel-value>—</span></div>
    <div class="zellia-scan__channel" data-channel><span class="zellia-scan__channel-label">L1 <span class="zellia-scan__channel-net" data-channel-net>—</span></span><span class="zellia-scan__channel-bar"><i data-channel-bar></i></span><span class="zellia-scan__channel-value" data-channel-value>—</span></div>
    <div class="zellia-scan__channel" data-channel><span class="zellia-scan__channel-label">L2 <span class="zellia-scan__channel-net" data-channel-net>—</span></span><span class="zellia-scan__channel-bar"><i data-channel-bar></i></span><span class="zellia-scan__channel-value" data-channel-value>—</span></div>
    <div class="zellia-scan__channel" data-channel><span class="zellia-scan__channel-label">L3 <span class="zellia-scan__channel-net" data-channel-net>—</span></span><span class="zellia-scan__channel-bar"><i data-channel-bar></i></span><span class="zellia-scan__channel-value" data-channel-value>—</span></div>
    <div class="zellia-scan__channel" data-channel><span class="zellia-scan__channel-label">L4 <span class="zellia-scan__channel-net" data-channel-net>—</span></span><span class="zellia-scan__channel-bar"><i data-channel-bar></i></span><span class="zellia-scan__channel-value" data-channel-value>—</span></div>
    <div class="zellia-scan__channel" data-channel><span class="zellia-scan__channel-label">L5 <span class="zellia-scan__channel-net" data-channel-net>—</span></span><span class="zellia-scan__channel-bar"><i data-channel-bar></i></span><span class="zellia-scan__channel-value" data-channel-value>—</span></div>
    <div class="zellia-scan__channel" data-channel><span class="zellia-scan__channel-label">L6 <span class="zellia-scan__channel-net" data-channel-net>—</span></span><span class="zellia-scan__channel-bar"><i data-channel-bar></i></span><span class="zellia-scan__channel-value" data-channel-value>—</span></div>
    <div class="zellia-scan__channel" data-channel><span class="zellia-scan__channel-label">L7 <span class="zellia-scan__channel-net" data-channel-net>—</span></span><span class="zellia-scan__channel-bar"><i data-channel-bar></i></span><span class="zellia-scan__channel-value" data-channel-value>—</span></div>
  </div>
  <dl class="zellia-scan__readout">
    <div class="zellia-scan__stat">
      <dt>Mux counter</dt>
      <dd data-stat="position">0 / 16</dd>
    </div>
    <div class="zellia-scan__stat">
      <dt>S3 S2 S1 S0</dt>
      <dd class="is-mono" data-stat="address">0000</dd>
    </div>
    <div class="zellia-scan__stat">
      <dt>Channel</dt>
      <dd data-stat="channel">0</dd>
    </div>
    <div class="zellia-scan__stat">
      <dt>Samples</dt>
      <dd data-stat="samples">8 at once</dd>
    </div>
    <div class="zellia-scan__stat">
      <dt>Raw value</dt>
      <dd data-stat="raw">—</dd>
    </div>
    <div class="zellia-scan__stat">
      <dt>Normalized</dt>
      <dd data-stat="normalized">—</dd>
    </div>
    <div class="zellia-scan__stat">
      <dt>Trigger</dt>
      <dd data-stat="state">idle</dd>
    </div>
  </dl>
  <div class="zellia-scan__legend" role="group" aria-label="Legend">
    <span class="zellia-scan__legend-item"><span class="zellia-scan__swatch zellia-scan__swatch--live"></span>The row the multiplexer is reading, sampled in one go</span>
    <span class="zellia-scan__legend-item"><span class="zellia-scan__swatch zellia-scan__swatch--pressed"></span>One key is held down, past its actuation point</span>
  </div>
  <p class="zellia-scan__note">The wiring is the firmware's own — generated from <code>g_analog_map</code> and the Gray-code walk in <code>analog.h</code>. The sampled values are illustrative.</p>
  <p class="zellia-scan__sr" role="status" aria-live="polite" data-scan-live></p>
  <noscript><p class="zellia-scan__note">The interactive figure needs JavaScript.</p></noscript>
</figure>
<link rel="stylesheet" href="/blog/scanning-a-hall-effect-keyboard/scan.css">
<script src="/blog/scanning-a-hall-effect-keyboard/scan-map.js"></script>
<script src="/blog/scanning-a-hall-effect-keyboard/scan.js" defer></script>

The figure above is the firmware's own wiring: sixteen positions, eight ADC lines each, and the keys that happen to sit behind each one.

The net names are the board's own, and they are the whole story: **`00` is the ESC key — row 0, column 0 — and `10` is the key under it.** The multiplexer channel selects the row; the ADC line selects the column.

So the scan is a matrix, not a list. At any one position the eight ADCs read eight keys that sit in the _same row_ of the keyboard, one from each of eight column groups. Channel 0 is the function row's even keys, channel 13 is its odd keys; channels 1 and 14 are the number row's halves, 2 and 15 are QWERTY's, 5 and 8 are the home row's. The rest carry the wide keys and the navigation cluster, which have no natural partner to be paired with.

Which is also why the order looks strange. The firmware walks the channels in Gray code, so that only one address line changes per step, and that scrambles the rows: the function row's two halves live on channels 0 and 13, and Gray order visits them nine ticks apart. The figure draws the rows in the order the keyboard is read, but the mux counter in the readout is the real one — the address bits change in Gray code, so the electrical order is scrambled even though every key is refreshed at the same 2 kHz either way.

### The timing, with numbers

- ADC clock: PCLK/4 = 42.5 MHz
- Conversion: 92.5 + 12.5 = 105 cycles = 2.47 µs
- Eight conversions per ADC per DMA block: 19.8 µs, inside the 31.2 µs timer period
- Multiplexer position advance: 31.99 kHz
- Full sweep of 16 positions: 500 µs, so **every key is refreshed at 2 kHz**
- Acquisition window: 2.18 µs, roughly 15× the ~150 ns the multiplexer needs to settle
- Scan state machine and HID report: 1 kHz (TIM7)

That ratio is the whole redesign in one line. The first board was sampling the multiplexer before it had settled. The second board settles it with an order of magnitude to spare, which is what let the scan rate come up without the noise coming back with it.

The commit history is the diary of that hunt:

```
is it stable enough?
10k 47.5cycle
8k rate to go
```

which is a timer period of 2832, then 3999, then 4249, then 5312 — the rate coming _down_ while the author kept asking whether it held together. The configuration that shipped is the slowest one in the history.

## The second board: scaling out instead of up

The idea of splitting the keyboard across several microcontrollers was Sắn's and mine, and it came out of the same wall: one controller could not keep up.

The matrix on the TKL board has a ceiling. Sixteen multiplexer positions times eight ADC lines is 128 slots, and 87 of them are already full, so a bigger layout does not fit.

The second answer was not a bigger board. It was more boards.

<figure class="zellia-nexus" aria-labelledby="zellia-nexus-title">
  <p class="zellia-nexus__eyebrow">Zellia 60% · one master, five slaves</p>
  <h3 class="zellia-nexus__title" id="zellia-nexus-title">Nobody waits for anybody</h3>
  <p class="zellia-nexus__subtitle">Five AT32F423 slaves scan their own regions at 8 kHz and stream eight-byte reports up the UART links. The AT32F405 master never polls: it applies what arrives, then filters, linearises and reports on its own tick.</p>
  <div class="zellia-nexus__controls">
    <div class="zellia-nexus__segmented" role="group" aria-label="Scan rate">
      <button type="button" data-nexus-rate="1000" aria-pressed="false">1 kHz</button>
      <button type="button" data-nexus-rate="2000" aria-pressed="false">2 kHz</button>
      <button type="button" data-nexus-rate="8000" aria-pressed="true">8 kHz</button>
    </div>
    <span class="zellia-nexus__hint" data-nexus-note>what the master and the five slaves run at</span>
  </div>
  <div class="zellia-nexus__diagram">
    <svg data-nexus-diagram role="img" aria-label="Diagram: an AT32F405 master on the right, connected by five UART links to five AT32F423 slaves on the left, each slave owning a region of Hall sensors, with a USB link from the master to the host. Below, the 60% keyboard, where the lit key is the one being reported right now."></svg>
  </div>
  <p class="zn-readout" data-nexus-readout>—</p>
  <p class="zn-caption">Each square in a slave is one of its sensors. The slave cycles the analog value through them, one key per report, and sends the pressed-state bitmap of all of them every time. On the keyboard below, the lit key is the one being reported right now, in the colour of the region it belongs to — five slaves walking five regions of the board at once, none of them waiting for the master. One key is held down: its value crosses the actuation point, and the master fires on the way down and releases on the way back up.</p>
  <p class="zn-note">The frames on the links are the real ones: eight bytes each, at 6 Mbaud, eight data bits, even parity, one stop bit. The USB link is the host's own 1 kHz polling, whatever the scan rate is.</p>
  <p class="zn-sr" role="status" aria-live="polite" data-nexus-live></p>
</figure>
<link rel="stylesheet" href="/blog/scanning-a-hall-effect-keyboard/scan-nexus.css">
<script src="/blog/scanning-a-hall-effect-keyboard/scan-nexus-map.js"></script>
<script src="/blog/scanning-a-hall-effect-keyboard/scan-nexus.js" defer></script>

The TKL board above runs its scan at 2 kHz per key and reports to the host at 1 kHz. **8 kHz was a dealbreaker** — rapid trigger is only worth having if the controller sees the key move several times while your finger travels — and one microcontroller could not hold that rate while also doing everything else.

So the second board is a 60%, and it is not one microcontroller. It is a master AT32F405 and five AT32F423 slaves, each owning a region of about a dozen keys, each with its own Hall sensors, its own ADC and its own 8 kHz timer. Five UART links at 6 Mbaud join them.

The interesting part is what the master does _not_ do. It does not poll. The master's `nexus_poll()` only ever carries configuration — a SET or GET request, matched by transaction id. The scan data flows the other way, unsolicited: every slave ticks at 8 kHz, scans its own keys, and sends one report frame per tick.

The report is small on purpose. Eight bytes: an index, a raw value, a normalised value, and three bytes of bitmap. The bitmap is every key the slave owns, pressed or not. The index selects _one_ key, and the slave cycles it through its own keys — so the pressed state of every key arrives at the full 8 kHz, while the analog value of any single key comes round once every seventeen ticks.

That is the whole trick. The master never converts 85 analog channels itself: the slaves do it, next to the sensors, and send numbers. The master applies the bitmap in its UART idle interrupt, keeps the analog value for whichever key the report happened to be about, and on its own 8 kHz tick runs the filter, the lookup table, the trigger and the HID report. Its keymap is 70 keys, spread across the five slaves.

Each microcontroller is independent — no master clock, no shared time base — and the master does not wait for anybody. If a slave stops reporting for a hundred milliseconds, the master treats it as unplugged, releases its keys, and re-sends its configuration when it comes back. The master's power-on self test goes further: it checks each slave's firmware version and flashes the ones that fail from an embedded binary, so a slave with old firmware is not a support problem.

## Where it stands

The TKL board reads all 87 keys at 2 kHz with an acquisition window that has an order of magnitude of margin over the multiplexer's settling time, and the noise is a board problem instead of a firmware problem.

Then the layout ran out of room, and the fix was horizontal: five more microcontrollers, each scanning its own region, none of them waiting for the master. Eight kilohertz stopped being a thing the single-MCU board could not do and became the default.

One thing I would fix before that. The firmware has an adaptive Schmitt filter in the library, and `keyboard_scan()` applies it — but `main.c` then recomputes the channel averages a second time on the same tick, without the filter, and updates the keys again. The last write wins, so the filter that exists on paper is not the filter that is running.

## The people

This is a team project, and the boards in this post are theirs as much as mine.

|                                            |                   |
| ------------------------------------------ | ----------------- |
| [Akahito](https://github.com/mhdimo)       | Technical Lead    |
| Sumirou                                    | Firmware Engineer |
| [Zhangqi Li](https://github.com/zhangqili) | Firmware Engineer |
| Sắn                                        | PCB Designer      |
| Lokson                                     | Cloud Engineer    |
| Taldux                                     | Software Engineer |

Sắn and I came up with the multi-microcontroller architecture described above; Zhangqi Li wrote the library and we wrote and optimized the firmwares and libraries that are built on.

---

*Thanks to rephlexzero for the push into PCB design and for the video that made routing make sense, and to the people who reviewed the schematics before they became boards.
