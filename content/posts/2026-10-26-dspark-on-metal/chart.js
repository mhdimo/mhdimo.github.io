/* Interactive benchmark figure for "Bringing DSpark to vLLM Metal".
   Ratios come from the Qwen3-4B Speculators benchmark; the chart normalizes
   each metric so a positive bar always means "better than the async baseline". */

(() => {
  "use strict";

  const NS = "http://www.w3.org/2000/svg";

  const SETTINGS = [
    {
      key: "bf16-short",
      label: "BF16 · short · C1",
      shortLabel: "BF16 short C1",
      eal: 4.0,
    },
    {
      key: "q4-short",
      label: "Q4 · short · C1",
      shortLabel: "Q4 short C1",
      eal: 3.82,
    },
    {
      key: "bf16-long",
      label: "BF16 · long · C4",
      shortLabel: "BF16 long C4",
      eal: 3.43,
    },
    {
      key: "q4-long",
      label: "Q4 · long · C4",
      shortLabel: "Q4 long C4",
      eal: 3.31,
    },
  ];

  const METRICS = {
    throughput: {
      label: "Output throughput",
      better: "higher",
      ratios: {
        "bf16-short": 2.29,
        "q4-short": 1.16,
        "bf16-long": 1.06,
        "q4-long": 0.79,
      },
      domain: [-70, 200],
      ticks: [-40, 0, 40, 80, 120, 160, 200],
      compactTicks: [-40, 0, 40, 120, 200],
      headline: "bf16-short",
    },
    ttft: {
      label: "p95 first token",
      better: "lower",
      ratios: {
        "bf16-short": 1.45,
        "q4-short": 1.0,
        "bf16-long": 0.91,
        "q4-long": 0.85,
      },
      domain: [-80, 45],
      ticks: [-60, -40, -20, 0, 20, 40],
      compactTicks: [-60, -20, 0, 20, 40],
      headline: "bf16-short",
    },
    tpot: {
      label: "Mean token time",
      better: "lower",
      ratios: {
        "bf16-short": 0.42,
        "q4-short": 0.83,
        "bf16-long": 1.03,
        "q4-long": 1.6,
      },
      domain: [-100, 100],
      ticks: [-80, -40, 0, 40, 80],
      compactTicks: [-80, -40, 0, 40, 80],
      headline: "bf16-short",
    },
    completion: {
      label: "p95 completion",
      better: "lower",
      ratios: {
        "bf16-short": 0.63,
        "q4-short": 1.06,
        "bf16-long": 0.93,
        "q4-long": 1.07,
      },
      domain: [-45, 70],
      ticks: [-40, -20, 0, 20, 40, 60],
      compactTicks: [-40, 0, 20, 40, 60],
      headline: "bf16-short",
    },
  };

  const LEGEND = [
    { label: "Better than baseline", color: "--viz-better" },
    { label: "Worse than baseline", color: "--viz-worse" },
  ];

  const state = { metric: "throughput" };

  function init() {
    const root = document.querySelector(".dspark-viz");
    if (!root) return;

    const chartEl = root.querySelector(".dspark-viz__chart");
    const plotEl = root.querySelector(".dspark-viz__plot");
    const tooltipEl = root.querySelector(".dspark-viz__tooltip");
    const tooltipValueEl = root.querySelector(".dspark-viz__tooltip-value");
    const tooltipLabelEl = root.querySelector(".dspark-viz__tooltip-label");
    const tooltipDetailEl = root.querySelector(".dspark-viz__tooltip-detail");
    const legendEl = root.querySelector(".dspark-viz__legend");
    const subtitleEl = root.querySelector(".dspark-viz__subtitle");
    const srEl = root.querySelector(".dspark-viz__sr");
    const metricButtons = Array.from(root.querySelectorAll("[data-metric]"));

    if (!chartEl || !plotEl || !tooltipEl) return;

    let lastMeasuredWidth = 0;

    function el(tag, attrs) {
      const node = document.createElementNS(NS, tag);
      if (attrs) {
        Object.keys(attrs).forEach((name) =>
          node.setAttribute(name, attrs[name]),
        );
      }
      return node;
    }

    function changeFor(metric, ratio) {
      return metric.better === "higher" ? (ratio - 1) * 100 : (1 - ratio) * 100;
    }

    function signedPct(value) {
      const rounded = Math.round(value);
      return rounded > 0 ? `+${rounded}%` : `${rounded}%`;
    }

    function ratioLabel(ratio) {
      return `${ratio.toFixed(2)}×`;
    }

    /* Horizontal bar: square at the zero baseline, 4px round at the data end. */
    function hBarPath(x0, x1, y, height) {
      const left = Math.min(x0, x1);
      const right = Math.max(x0, x1);
      const radius = Math.min(4, height / 2, (right - left) / 2);

      if (x1 >= x0) {
        return [
          `M${left},${y}`,
          `L${right - radius},${y}`,
          `Q${right},${y} ${right},${y + radius}`,
          `L${right},${y + height - radius}`,
          `Q${right},${y + height} ${right - radius},${y + height}`,
          `L${left},${y + height}`,
          "Z",
        ].join(" ");
      }

      return [
        `M${right},${y}`,
        `L${left + radius},${y}`,
        `Q${left},${y} ${left},${y + radius}`,
        `L${left},${y + height - radius}`,
        `Q${left},${y + height} ${left + radius},${y + height}`,
        `L${right},${y + height}`,
        "Z",
      ].join(" ");
    }

    function updateChrome(metric) {
      subtitleEl.textContent = `${metric.label} · change vs DSpark-off async baseline · positive is better`;
      srEl.textContent = `Showing ${metric.label}; positive is better.`;
    }

    function hideTooltip() {
      tooltipEl.hidden = true;
      root.classList.remove("has-hover");
      plotEl
        .querySelectorAll(".viz-bar.is-hovered")
        .forEach((bar) => bar.classList.remove("is-hovered"));
    }

    function showTooltip(data) {
      const {
        setting,
        metric,
        ratio,
        change,
        bar,
        anchorX,
        rowTop,
        rowHeight,
        barEls,
      } = data;
      const rounded = Math.round(change);
      const direction =
        rounded === 0
          ? "Same as baseline"
          : `${signedPct(change)} ${change > 0 ? "better" : "worse"} than baseline`;

      root.classList.add("has-hover");
      barEls.forEach((node) => node.classList.remove("is-hovered"));
      if (bar) bar.classList.add("is-hovered");

      tooltipValueEl.textContent = direction;
      tooltipLabelEl.textContent = `${setting.label} · ${metric.label}`;
      tooltipDetailEl.textContent = `${ratioLabel(ratio)} baseline · EAL ${setting.eal.toFixed(2)}`;

      tooltipEl.hidden = false;

      const tooltipWidth = tooltipEl.offsetWidth;
      const tooltipHeight = tooltipEl.offsetHeight;
      const chartWidth = chartEl.clientWidth;
      const chartHeight = chartEl.clientHeight;
      const gap = 12;

      let left = anchorX + gap;
      if (left + tooltipWidth > chartWidth - 8) {
        left = anchorX - tooltipWidth - gap;
      }
      left = Math.max(8, Math.min(left, chartWidth - tooltipWidth - 8));

      let top = rowTop - tooltipHeight - 10;
      if (top < 8) {
        top = rowTop + rowHeight + 10;
      }
      top = Math.max(8, Math.min(top, chartHeight - tooltipHeight - 8));

      tooltipEl.style.left = `${left}px`;
      tooltipEl.style.top = `${top}px`;
    }

    function render() {
      hideTooltip();

      const metric = METRICS[state.metric];
      const measuredWidth = Math.round(chartEl.clientWidth || 640);
      lastMeasuredWidth = measuredWidth;
      const width = Math.max(260, measuredWidth);
      const compact = width < 560;
      const rowHeight = compact ? 52 : 58;
      const barHeight = compact ? 18 : 20;
      const margin = {
        top: compact ? 18 : 22,
        right: compact ? 16 : 20,
        bottom: compact ? 38 : 44,
        left: compact ? 96 : 118,
      };
      const plotWidth = Math.max(120, width - margin.left - margin.right);
      const height = margin.top + SETTINGS.length * rowHeight + margin.bottom;
      const [domainMin, domainMax] = metric.domain;
      const x = (value) =>
        margin.left +
        ((value - domainMin) / (domainMax - domainMin)) * plotWidth;
      const x0 = x(0);
      const rowsTop = margin.top;
      const rowsBottom = rowsTop + SETTINGS.length * rowHeight;
      const ticks = compact ? metric.compactTicks : metric.ticks;

      const svg = el("svg", {
        viewBox: `0 0 ${width} ${height}`,
        width: "100%",
        role: "group",
        "aria-label": `${metric.label}: DSpark change versus the async no-DSpark baseline, by setting. Positive is better.`,
      });
      if (compact) svg.classList.add("viz-compact");

      ticks.forEach((tick) => {
        const tickX = x(tick);

        svg.appendChild(
          el("line", {
            x1: tickX,
            x2: tickX,
            y1: rowsTop,
            y2: rowsBottom,
            class: tick === 0 ? "viz-axis-line" : "viz-grid-line",
          }),
        );

        const label = el("text", {
          x: tickX,
          y: rowsBottom + 18,
          class: "viz-tick",
          "text-anchor": "middle",
        });
        label.textContent = tick === 0 ? "0" : `${tick > 0 ? "+" : ""}${tick}%`;
        svg.appendChild(label);
      });

      const barEls = [];

      SETTINGS.forEach((setting, index) => {
        const ratio = metric.ratios[setting.key];
        const change = changeFor(metric, ratio);
        const rowTop = rowsTop + index * rowHeight;
        const centerY = rowTop + rowHeight / 2;
        const barY = centerY - barHeight / 2;
        const tipX = x(change);

        const rowLabel = el("text", {
          x: margin.left - 12,
          y: centerY + 4,
          class: `viz-row-label${setting.key === metric.headline ? " is-headline" : ""}`,
          "text-anchor": "end",
        });
        rowLabel.textContent = compact ? setting.shortLabel : setting.label;
        svg.appendChild(rowLabel);

        let bar = null;
        if (Math.abs(tipX - x0) >= 0.5) {
          bar = el("path", {
            d: hBarPath(x0, tipX, barY, barHeight),
            class: `viz-bar ${change >= 0 ? "viz-bar--better" : "viz-bar--worse"}`,
          });
          svg.appendChild(bar);
          barEls.push(bar);
        } else {
          svg.appendChild(
            el("rect", {
              x: x0 - 1,
              y: barY,
              width: 2,
              height: barHeight,
              class: "viz-zero",
            }),
          );
        }

        if (setting.key === metric.headline) {
          const valueLabel = el("text", {
            x: change >= 0 ? tipX + 8 : tipX - 8,
            y: centerY + 4,
            class: "viz-value-label",
            "text-anchor": change >= 0 ? "start" : "end",
          });
          valueLabel.textContent = signedPct(change);
          svg.appendChild(valueLabel);
        }

        const rounded = Math.round(change);
        const changeText =
          rounded === 0
            ? "the same as the async no-DSpark baseline"
            : `${signedPct(change)} ${
                change > 0 ? "better" : "worse"
              } than the async no-DSpark baseline`;

        const hit = el("rect", {
          x: margin.left,
          y: rowTop,
          width: plotWidth,
          height: rowHeight,
          class: "viz-hit",
          tabindex: "0",
          focusable: "true",
          role: "img",
          "aria-label": `${setting.label}, ${metric.label}: ${changeText} (${ratioLabel(
            ratio,
          )} baseline). EAL ${setting.eal.toFixed(2)}.`,
        });

        const show = () =>
          showTooltip({
            setting,
            metric,
            ratio,
            change,
            bar,
            anchorX: tipX,
            rowTop,
            rowHeight,
            barEls,
          });

        hit.addEventListener("pointerenter", (event) => {
          if (event.pointerType !== "touch") show();
        });
        hit.addEventListener("pointerleave", (event) => {
          if (event.pointerType !== "touch") hideTooltip();
        });
        hit.addEventListener("click", show);
        hit.addEventListener("focus", show);
        hit.addEventListener("blur", hideTooltip);
        hit.addEventListener("keydown", (event) => {
          if (event.key === "Escape") hit.blur();
        });

        svg.appendChild(hit);
      });

      plotEl.replaceChildren(svg);
      updateChrome(metric);
    }

    function buildLegend() {
      legendEl.replaceChildren();
      LEGEND.forEach((entry) => {
        const item = document.createElement("span");
        item.className = "dspark-viz__legend-item";

        const swatch = document.createElement("span");
        swatch.className = "dspark-viz__swatch";
        swatch.style.background = `var(${entry.color})`;

        item.appendChild(swatch);
        item.appendChild(document.createTextNode(entry.label));
        legendEl.appendChild(item);
      });
    }

    metricButtons.forEach((button) => {
      button.addEventListener("click", () => {
        if (state.metric === button.dataset.metric) return;
        state.metric = button.dataset.metric;
        metricButtons.forEach((item) =>
          item.setAttribute("aria-pressed", String(item === button)),
        );
        render();
      });
    });

    buildLegend();
    render();

    document.addEventListener("pointerdown", (event) => {
      if (!root.contains(event.target)) hideTooltip();
    });

    if ("ResizeObserver" in window) {
      const observer = new ResizeObserver(() => {
        const width = Math.round(chartEl.clientWidth);
        if (!width || Math.abs(width - lastMeasuredWidth) < 12) return;
        render();
      });
      observer.observe(chartEl);
    } else {
      window.addEventListener("resize", () => {
        const width = Math.round(chartEl.clientWidth);
        if (width && Math.abs(width - lastMeasuredWidth) >= 12) render();
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
