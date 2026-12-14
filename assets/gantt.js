// PM Revision — Gantt renderer.
// Usage: put <script type="application/json" class="gantt-data">{...}</script> inside a <figure class="fig">.
// It draws an SVG Gantt (same colour code as the course slides) + an automatic legend.
//
// Data:
// { "units":20, "step":2, "unit":"W", "mode":"ws"|"cp", "title":"…",
//   "golive":{"w":19,"label":"Go-live W19"},
//   "markers":[{"w":3,"label":"Day 15","color":"#2F5DD3"}],
//   "groups":[{"name":"Legal + onboarding","ws":"legal","rows":[
//       {"id":"elig","label":"Client eligibility approval","s":0,"d":4,
//        "cp":true, "float":1, "ghost":8, "color":"green", "text":"4w",
//        "risks":[{"id":"R3","c":"crit"}], "note":"…" }]}],
//   "links":[["elig","legal"]],
//   "milestones":[{"row":"elig","w":4,"label":"W4"}] }
(function () {
  const WS = {
    legal:  { fill: "#5E1A3A", txt: "#fff",    name: "Legal + onboarding" },
    exec:   { fill: "#12A983", txt: "#fff",    name: "Execution + controls" },
    clear:  { fill: "#F2B705", txt: "#3A2A00", name: "Clearing + capital" },
    settle: { fill: "#EC94C0", txt: "#4A1030", name: "Settlement, finance + reports" },
    plan:   { fill: "#3D348B", txt: "#fff" },
    green:  { fill: "#2FA84F", txt: "#fff",    name: "On track" },
    amber:  { fill: "#F2B705", txt: "#3A2A00", name: "At risk" },
    red:    { fill: "#C8372D", txt: "#fff",    name: "Off track" },
    blue:   { fill: "#2F5DD3", txt: "#fff" },
    grey:   { fill: "#D9D6D6", txt: "#6B6B6B" },
  };
  const CRIT = "#D7263D", INK = "#14213D", MUTED = "#6B7280";
  const NS = "http://www.w3.org/2000/svg";
  let uid = 0;

  function el(tag, attrs, parent, text) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }

  function render(script) {
    let d;
    try { d = JSON.parse(script.textContent); } catch (e) { console.error("Gantt JSON error", e); return; }
    const id = "g" + (++uid);
    const units = d.units || 20, step = d.step || 2, U = d.unit || "W", start = d.start || 0;
    const LW = d.labelWidth || 240, CW = d.chartWidth || 500, PX = CW / units;
    const RH = 28, GH = 26, TOP = d.golive || (d.markers && d.markers.length) ? 50 : 34, BAR = 18;
    const mode = d.mode || "ws";
    const xs = (w) => LW + (w - start) * PX;

    // ---- layout
    const rows = [], byId = {};
    let y = TOP;
    d.groups.forEach((g) => {
      if (g.name) { rows.push({ type: "group", g, y }); y += GH; }
      g.rows.forEach((r) => {
        const row = { type: "row", r, g, y, yc: y + RH / 2 };
        rows.push(row);
        if (r.id) byId[r.id] = row;
        y += RH;
      });
    });
    const H = y + 8;
    const W = LW + CW + (d.right || 70);

    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": d.title || "Gantt chart", class: "gsvg" });
    const defs = el("defs", {}, svg);
    const mk = el("marker", { id: id + "a", viewBox: "0 0 10 10", refX: "9", refY: "5", markerWidth: "7", markerHeight: "7", orient: "auto-start-reverse" }, defs);
    el("path", { d: "M0,0 L10,5 L0,10 z", fill: INK }, mk);
    const hatch = el("pattern", { id: id + "h", width: "6", height: "6", patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }, defs);
    el("rect", { width: "6", height: "6", fill: "#fff" }, hatch);
    el("line", { x1: "0", y1: "0", x2: "0", y2: "6", stroke: "#B8BDC6", "stroke-width": "3" }, hatch);

    // ---- zebra bands + grid
    let zebra = 0;
    rows.forEach((row) => {
      if (row.type === "row") { if (zebra++ % 2) el("rect", { x: 0, y: row.y, width: LW + CW, height: RH, fill: "#F5F3EF" }, svg); }
      else zebra = 0;
    });
    for (let w = start; w <= start + units; w++) {
      const major = (w - start) % step === 0;
      el("line", { x1: xs(w), y1: TOP - 6, x2: xs(w), y2: H - 6, stroke: major ? "#DCE1EA" : "#EEF0F4", "stroke-width": 1 }, svg);
      if (major) el("text", { x: xs(w), y: TOP - 12, "text-anchor": "middle", class: "g-ax" }, svg, U + w);
    }

    // ---- markers (e.g. "today" / Day 15)
    (d.markers || []).forEach((m) => {
      const c = m.color || "#2F5DD3";
      el("line", { x1: xs(m.w), y1: TOP - 4, x2: xs(m.w), y2: H - 6, stroke: c, "stroke-width": 2, "stroke-dasharray": "5 4" }, svg);
      el("text", { x: xs(m.w), y: TOP - 30, "text-anchor": "middle", class: "g-mk", fill: c }, svg, m.label);
    });

    // ---- go-live line
    if (d.golive) {
      const x = xs(d.golive.w);
      el("line", { x1: x, y1: TOP - 8, x2: x, y2: H - 6, stroke: CRIT, "stroke-width": 2.5 }, svg);
      el("rect", { x: x - 6, y: TOP - 20, width: 12, height: 12, fill: CRIT, transform: `rotate(45 ${x} ${TOP - 14})` }, svg);
      el("text", { x: x, y: TOP - 30, "text-anchor": "middle", class: "g-golive" }, svg, d.golive.label || "Go-live");
    }

    // ---- rows
    const used = { ws: new Set(), cp: false, float: false, ghost: false, risksCrit: false, risksFloat: false, links: false, ms: false, colors: new Set() };
    rows.forEach((row) => {
      if (row.type === "group") {
        const c = (WS[row.g.ws] || WS.plan).fill;
        el("circle", { cx: 8, cy: row.y + GH / 2 + 1, r: 6, fill: c }, svg);
        el("text", { x: 22, y: row.y + GH / 2 + 5, class: "g-grp" }, svg, row.g.name.toUpperCase());
        return;
      }
      const r = row.r;
      const dim = mode === "cp" && !r.cp;
      el("text", { x: 22, y: row.yc + 4.5, class: "g-lbl" + (dim ? " dim" : "") + (r.hl ? " hl" : "") }, svg, r.label);
      if (r.d == null) return;

      const style = r.color ? WS[r.color] : dim ? WS.grey : WS[row.g.ws] || WS.plan;
      if (r.color) used.colors.add(r.color); else if (!dim) used.ws.add(row.g.ws);
      const x = xs(r.s), w = Math.max(r.d * PX, 3), by = row.yc - BAR / 2;

      if (r.ghost != null) {
        used.ghost = true;
        el("rect", { x: xs(r.ghost), y: by, width: w, height: BAR, rx: 4, fill: "none", stroke: style.fill === WS.grey.fill ? "#9CA3AF" : style.fill, "stroke-width": 1.5, "stroke-dasharray": "4 3", opacity: 0.8 }, svg);
      }
      if (r.float) {
        used.float = true;
        const fx = x + w, fw = r.float * PX;
        el("rect", { x: fx + 1, y: by + 3, width: fw - 2, height: BAR - 6, rx: 3, fill: `url(#${id}h)`, stroke: "#B8BDC6", "stroke-width": 1 }, svg);
        el("text", { x: fx + fw + 5, y: row.yc + 3.5, class: "g-flt" }, svg, `float ${r.float}${U.toLowerCase()}`);
      }
      const rect = el("rect", { x, y: by, width: w, height: BAR, rx: 4, fill: style.fill }, svg);
      if (mode === "cp" && r.cp) {
        used.cp = true;
        rect.setAttribute("stroke", CRIT); rect.setAttribute("stroke-width", 3);
      }
      const label = r.text != null ? r.text : r.d + U.toLowerCase();
      if (label && w >= 22) el("text", { x: x + w / 2, y: row.yc + 4, "text-anchor": "middle", class: "g-bt", fill: style.txt }, svg, label);
      row.x0 = x; row.x1 = x + w;

      // risk tags
      let rx = x + w + (r.float ? r.float * PX + 48 : 0) + 6;
      (r.risks || []).forEach((rk) => {
        const o = typeof rk === "string" ? { id: rk } : rk;
        const c = o.c === "crit" ? CRIT : o.c === "exist" ? "#5E1A3A" : "#C27803";
        if (o.c === "crit") used.risksCrit = true; else if (o.c === "exist") used.risksExist = true; else used.risksFloat = true;
        el("rect", { x: rx, y: row.yc - 9, width: 30, height: 18, rx: 9, fill: c }, svg);
        el("text", { x: rx + 15, y: row.yc + 4, "text-anchor": "middle", class: "g-rk" }, svg, o.id);
        rx += 34;
      });
      if (r.note) el("text", { x: rx + 2, y: row.yc + 4, class: "g-note" }, svg, r.note);
    });

    // ---- dependency arrows (finish → start)
    (d.links || []).forEach(([a, b], i) => {
      const p = byId[a], s = byId[b];
      if (!p || !s || p.x1 == null) return;
      used.links = true;
      const down = s.yc > p.yc, off = (i % 3) * 3;
      const xe = p.x1 + off - 1;
      let path;
      if (Math.abs(s.x0 - p.x1) < 2) {
        path = `M${xe},${p.yc + (down ? BAR / 2 : -BAR / 2)} V${s.yc + (down ? -BAR / 2 - 1 : BAR / 2 + 1)}`;
      } else {
        path = `M${xe},${p.yc + (down ? BAR / 2 : -BAR / 2)} V${s.yc} H${s.x0 - 1}`;
      }
      el("path", { d: path, fill: "none", stroke: INK, "stroke-width": 1.8, "marker-end": `url(#${id}a)` }, svg);
    });

    // ---- milestones
    (d.milestones || []).forEach((m) => {
      const row = byId[m.row]; if (!row) return;
      used.ms = true;
      const x = xs(m.w), yc = row.yc;
      el("rect", { x: x - 7, y: yc - 7, width: 14, height: 14, fill: INK, stroke: "#fff", "stroke-width": 2, transform: `rotate(45 ${x} ${yc})` }, svg);
      if (m.label) el("text", { x: x + 12, y: yc + 4, class: "g-msl" }, svg, m.label);
    });

    // ---- legend (HTML)
    const lg = document.createElement("div");
    lg.className = "g-legend";
    const item = (sw, txt) => `<span><i style="${sw}"></i>${txt}</span>`;
    let html = "";
    if (mode === "ws") used.ws.forEach((k) => { if (WS[k] && WS[k].name) html += item(`background:${WS[k].fill}`, WS[k].name); });
    used.colors.forEach((k) => { if (WS[k] && WS[k].name) html += item(`background:${WS[k].fill}`, WS[k].name); });
    if (used.cp) html += item(`background:#fff;border:3px solid ${CRIT}`, "Critical path (zero float)") + item("background:#D9D6D6", "Other tasks (they have float)");
    if (used.float) html += item("background:repeating-linear-gradient(45deg,#fff 0 3px,#B8BDC6 3px 5px);border:1px solid #B8BDC6", "Float = how late it can be without moving go-live");
    if (used.ghost) html += item("border:1.5px dashed #6B7280;background:transparent", "Where the bar was before");
    if (used.links) html += `<span><b class="g-arrow">→</b>Dependency (finish → start)</span>`;
    if (used.ms) html += item(`background:${INK};transform:rotate(45deg) scale(.8)`, "Milestone");
    if (d.golive) html += item(`background:${CRIT};width:3px`, d.golive.label || "Go-live");
    if (used.risksCrit) html += item(`background:${CRIT};border-radius:9px`, "Risk on the critical path → moves go-live");
    if (used.risksExist) html += item("background:#5E1A3A;border-radius:9px", "Existential risk → go / no-go gate");
    if (used.risksFloat) html += item("background:#C27803;border-radius:9px", "Risk on a task with float → absorbed (up to the float)");
    lg.innerHTML = html;

    const wrap = document.createElement("div");
    wrap.className = "gantt-scroll";
    wrap.appendChild(svg);
    script.after(wrap);
    wrap.after(lg);
  }

  document.querySelectorAll("script.gantt-data").forEach(render);
})();
