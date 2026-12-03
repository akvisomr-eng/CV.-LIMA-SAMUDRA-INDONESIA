/* ================= CHART HELPERS (inline SVG, no deps) ================= */
const CH = {
  pal: ["#0f766e", "#2563eb", "#f0a71b", "#db2777", "#7c3aed", "#0891b2", "#16a34a", "#ea580c", "#64748b"],

  /* sparkline bars */
  bars(values, color = "#14b8a6", h = 36) {
    const max = Math.max(...values, 1);
    return `<div class="spark" style="height:${h}px">${values.map(v =>
      `<i style="height:${Math.max(3, (v / max) * h)}px;background:linear-gradient(180deg,${color},${color}55)"></i>`).join("")}</div>`;
  },

  /* donut */
  donut(data, size = 128, thick = 15, centerLabel = "", centerVal = "") {
    const total = data.reduce((a, d) => a + d.v, 0) || 1;
    const r = (size - thick) / 2, c = 2 * Math.PI * r;
    let off = 0;
    const segs = data.map((d, i) => {
      const len = (d.v / total) * c;
      const s = `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${d.c || CH.pal[i % 9]}"
        stroke-width="${thick}" stroke-dasharray="${len} ${c - len}" stroke-dashoffset="${-off}"
        transform="rotate(-90 ${size / 2} ${size / 2})" stroke-linecap="butt"/>`;
      off += len; return s;
    }).join("");
    return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="flex-shrink:0">
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#eef2f7" stroke-width="${thick}"/>
      ${segs}
      ${centerVal ? `<text x="50%" y="48%" text-anchor="middle" font-size="${size * .16}" font-weight="800" fill="#0f172a">${centerVal}</text>
      <text x="50%" y="61%" text-anchor="middle" font-size="${size * .076}" fill="#64748b">${centerLabel}</text>` : ""}
    </svg>`;
  },

  /* area + line chart with grid + labels */
  area(series, labels, opts = {}) {
    const w = opts.w || 640, h = opts.h || 190, pad = { t: 14, r: 12, b: 26, l: 44 };
    const all = series.flatMap(s => s.data);
    const max = opts.max || Math.max(...all) * 1.12 || 1;
    const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
    const x = i => pad.l + (i * iw) / Math.max(1, labels.length - 1);
    const y = v => pad.t + ih - (v / max) * ih;
    let defs = "", paths = "", dots = "";
    series.forEach((s, si) => {
      const col = s.color || CH.pal[si];
      const pts = s.data.map((v, i) => `${x(i)},${y(v)}`).join(" ");
      const areaP = `M${x(0)},${y(s.data[0])} ` + s.data.map((v, i) => `L${x(i)},${y(v)}`).join(" ") + ` L${x(s.data.length - 1)},${pad.t + ih} L${x(0)},${pad.t + ih} Z`;
      if (s.fill !== false) {
        defs += `<linearGradient id="g${si}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${col}" stop-opacity="${si === 0 ? .22 : .1}"/><stop offset="100%" stop-color="${col}" stop-opacity="0"/></linearGradient>`;
        paths += `<path d="${areaP}" fill="url(#g${si})"/>`;
      }
      paths += `<polyline points="${pts}" fill="none" stroke="${col}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" ${s.dash ? `stroke-dasharray="5 4"` : ""}/>`;
      if (s.dots !== false) dots += s.data.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="2.8" fill="#fff" stroke="${col}" stroke-width="1.8"/>`).join("");
    });
    const grid = [0, .25, .5, .75, 1].map(f => {
      const v = max * f, yy = y(v);
      return `<line x1="${pad.l}" y1="${yy}" x2="${w - pad.r}" y2="${yy}" stroke="#eef2f7" stroke-width="1"/>
        <text x="${pad.l - 7}" y="${yy + 3.5}" text-anchor="end" font-size="8.5" fill="#94a3b8">${opts.fmtY ? opts.fmtY(v) : Math.round(v / 1e6)}</text>`;
    }).join("");
    const xl = labels.map((l, i) => `<text x="${x(i)}" y="${h - 8}" text-anchor="middle" font-size="9" fill="#94a3b8">${l}</text>`).join("");
    return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" preserveAspectRatio="none" style="overflow:visible"><defs>${defs}</defs>${grid}${paths}${dots}${xl}</svg>`;
  },

  /* horizontal bar list */
  hbars(items, opts = {}) {
    const max = Math.max(...items.map(i => i.v), 1);
    return items.map((i, x) => `<div style="margin-bottom:9px">
      <div class="flex between f11" style="margin-bottom:3px"><span class="strong">${esc(i.k)}</span><span class="mono muted">${opts.fmt ? opts.fmt(i.v) : i.v}</span></div>
      <div class="bar" style="height:7px"><i style="width:${(i.v / max) * 100}%;background:linear-gradient(90deg,${i.c || CH.pal[x % 9]},${i.c || CH.pal[x % 9]}bb)"></i></div>
    </div>`).join("");
  },

  /* gauge */
  gauge(value, max = 100, label = "", color = "#0f766e", size = 118) {
    const r = size / 2 - 10, c = Math.PI * r;
    const f = Math.min(1, value / max);
    return `<svg width="${size}" height="${size * .62}" viewBox="0 0 ${size} ${size * .62}">
      <path d="M10 ${size * .55} A ${r} ${r} 0 0 1 ${size - 10} ${size * .55}" fill="none" stroke="#eef2f7" stroke-width="10" stroke-linecap="round"/>
      <path d="M10 ${size * .55} A ${r} ${r} 0 0 1 ${size - 10} ${size * .55}" fill="none" stroke="${color}" stroke-width="10" stroke-linecap="round"
        stroke-dasharray="${c * f} ${c}"/>
      <text x="${size / 2}" y="${size * .5}" text-anchor="middle" font-size="${size * .19}" font-weight="800" fill="#0f172a">${typeof value === "number" ? Math.round(value) : value}${label}</text>
    </svg>`;
  },

  /* S-curve plan vs actual */
  scurve(plan, actual, labels) {
    return CH.area([
      { data: plan, color: "#94a3b8", fill: false, dash: true, dots: false },
      { data: actual, color: "#0f766e" }
    ], labels, { fmtY: v => Math.round(v) + "%", max: 105 });
  },

  /* stacked mini column chart */
  columns(items, h = 120) {
    const max = Math.max(...items.map(i => i.v), 1);
    return `<div style="display:flex;align-items:flex-end;gap:8px;height:${h}px">${items.map((i, x) => `
      <div style="flex:1;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:4px;height:100%">
        <div class="mono f11 b7" style="color:${i.c || "#334155"}">${i.top || ""}</div>
        <div style="width:100%;background:linear-gradient(180deg,${i.c || CH.pal[x % 9]},${(i.c || CH.pal[x % 9])}88);border-radius:6px 6px 3px 3px;height:${Math.max(4, (i.v / max) * (h - 34))}px;transition:.4s"></div>
        <div class="f11 muted" style="white-space:nowrap">${i.k}</div>
      </div>`).join("")}</div>`;
  },

  /* progress ring small */
  ring(p, size = 42, color = "#0f766e", txt) {
    const r = (size - 6) / 2, c = 2 * Math.PI * r, f = Math.min(1, p / 100);
    return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="flex-shrink:0">
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#eef2f7" stroke-width="5"/>
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round"
        stroke-dasharray="${c * f} ${c}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
      <text x="50%" y="56%" text-anchor="middle" font-size="${size * .27}" font-weight="800" fill="#0f172a">${txt ?? Math.round(p) + "%"}</text>
    </svg>`;
  }
};
window.CH = CH;
