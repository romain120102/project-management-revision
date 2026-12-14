// PM Revision — full-screen QCM: one question at a time, per session.
// Data: window.QCM_DATA = { "1": [ {q, o:[4], a, e}, … ], … }  (assets/qcm-data.js)
(function () {
  const DATA = window.QCM_DATA || {};
  const CH = (typeof CHAPTERS !== "undefined" ? CHAPTERS : []);
  const tabs = document.getElementById("qz-tabs");
  const stage = document.getElementById("qz-stage");
  const LET = ["A", "B", "C", "D"];
  const BEST = "pmrev-qcm-best";
  const getBest = () => { try { return JSON.parse(localStorage.getItem(BEST)) || {}; } catch { return {}; } };
  const setBest = (s, pct) => { const b = getBest(); if (!(s in b) || pct > b[s]) { b[s] = pct; localStorage.setItem(BEST, JSON.stringify(b)); } };
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const esc = (t) => String(t);

  let session = null, order = [], idx = 0, score = 0, missed = [], answered = false, opts = [];

  function sessionFromUrl() {
    const p = new URLSearchParams(location.search).get("s") || (location.hash.match(/s(\d)/) || [])[1];
    return DATA[p] ? p : null;
  }

  function renderTabs() {
    const best = getBest();
    tabs.innerHTML = Object.keys(DATA).sort().map((s) => {
      const c = CH.find((x) => String(x.n) === s);
      const b = best[s] != null ? `<i class="${best[s] >= 80 ? "ok" : ""}">${best[s]}%</i>` : "";
      return `<a href="?s=${s}" data-s="${s}" class="${s === session ? "on" : ""}"><b>S${s}</b><span>${c ? c.short : ""}</span>${b}</a>`;
    }).join("");
    tabs.querySelectorAll("a").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); open(a.dataset.s); }));
  }

  function open(s) {
    session = s;
    history.replaceState(null, "", "?s=" + s);
    renderTabs();
    intro();
  }

  function intro() {
    const c = CH.find((x) => String(x.n) === session) || {};
    const n = DATA[session].length, best = getBest()[session];
    stage.innerHTML = `
      <div class="qz-card qz-intro">
        <div class="qz-eyebrow">Session ${session} · QCM</div>
        <h1>${c.title || "Session " + session}</h1>
        <p class="qz-lede">${n} questions · one right answer out of four · an explanation in French after each answer · no calculation.</p>
        ${best != null ? `<p class="qz-best">Your best score: <b>${best}%</b></p>` : ""}
        <div class="qz-actions">
          <button class="qz-btn primary" id="qz-go">Start ▶</button>
          <a class="qz-btn ghost" href="chapter-${session}.html">← Revise the chapter first</a>
        </div>
        <p class="qz-keys">Tip: answer with keys <kbd>1</kbd>–<kbd>4</kbd> (or A–D), next question with <kbd>Enter</kbd>.</p>
      </div>`;
    document.getElementById("qz-go").onclick = () => start(shuffle(DATA[session].map((_, i) => i)));
  }

  function start(list) {
    order = list; idx = 0; score = 0; missed = [];
    question();
  }

  function question() {
    const item = DATA[session][order[idx]];
    answered = false;
    opts = shuffle(item.o.map((t, i) => ({ t, ok: i === item.a })));
    const pct = (idx / order.length) * 100;
    stage.innerHTML = `
      <div class="qz-card">
        <div class="qz-top">
          <span class="qz-count">Question <b>${idx + 1}</b> / ${order.length}</span>
          <span class="qz-score">✓ ${score}</span>
          <button class="qz-quit" id="qz-quit" title="Back to start">✕ Quit</button>
        </div>
        <div class="qz-bar"><i style="width:${pct}%"></i></div>
        <h2 class="qz-q">${esc(item.q)}</h2>
        <div class="qz-opts">${opts.map((o, i) => `<button data-i="${i}"><span class="l">${LET[i]}</span><span class="t">${esc(o.t)}</span></button>`).join("")}</div>
        <div class="qz-exp" id="qz-exp" hidden></div>
        <div class="qz-next" id="qz-next" hidden><button class="qz-btn primary" id="qz-nextbtn">${idx + 1 < order.length ? "Next question ▶" : "See my score ▶"}</button></div>
      </div>`;
    stage.querySelectorAll(".qz-opts button").forEach((b) => b.addEventListener("click", () => choose(Number(b.dataset.i))));
    document.getElementById("qz-quit").onclick = intro;
    document.getElementById("qz-nextbtn").onclick = next;
    stage.querySelector(".qz-opts button").focus({ preventScroll: true });
  }

  function choose(i) {
    if (answered) return;
    answered = true;
    const item = DATA[session][order[idx]];
    const ok = opts[i].ok;
    if (ok) score++; else missed.push(order[idx]);
    stage.querySelectorAll(".qz-opts button").forEach((b, k) => {
      b.disabled = true;
      if (opts[k].ok) b.classList.add("right");
      else if (k === i) b.classList.add("wrong");
    });
    const exp = document.getElementById("qz-exp");
    exp.className = "qz-exp " + (ok ? "good" : "bad");
    exp.innerHTML = `<b>${ok ? "✓ Correct !" : "✗ Not quite."}</b> ${esc(item.e)}`;
    exp.hidden = false;
    stage.querySelector(".qz-score").textContent = "✓ " + score;
    document.getElementById("qz-next").hidden = false;
    document.getElementById("qz-nextbtn").focus({ preventScroll: true });
  }

  function next() {
    idx++;
    if (idx < order.length) question(); else end();
  }

  function end() {
    const n = order.length, pct = Math.round((score / n) * 100);
    setBest(session, pct);
    renderTabs();
    const msg = pct >= 80 ? "Great, this session is solid. 👏" : pct >= 50 ? "Not bad: revise the questions below, then try again." : "Go back over the chapter, then try again.";
    const nextS = String(Number(session) + 1);
    stage.innerHTML = `
      <div class="qz-card qz-end">
        <div class="qz-eyebrow">Session ${session} · result</div>
        <div class="qz-big ${pct >= 80 ? "ok" : pct >= 50 ? "mid" : "ko"}">${score} / ${n}<small>${pct}%</small></div>
        <p class="qz-lede">${msg}</p>
        <div class="qz-actions">
          ${missed.length ? `<button class="qz-btn primary" id="qz-redo">↻ Redo my ${missed.length} mistake${missed.length > 1 ? "s" : ""}</button>` : ""}
          <button class="qz-btn ${missed.length ? "ghost" : "primary"}" id="qz-again">↻ Restart all</button>
          ${DATA[nextS] ? `<button class="qz-btn ghost" id="qz-nexts">Session ${nextS} ▶</button>` : ""}
        </div>
        ${missed.length ? `<h3>To review</h3><ol class="qz-review">${missed.map((k) => { const it = DATA[session][k]; return `<li><p class="q">${esc(it.q)}</p><p class="a">✓ ${esc(it.o[it.a])}</p><p class="e">${esc(it.e)}</p></li>`; }).join("")}</ol>` : ""}
      </div>`;
    const redo = document.getElementById("qz-redo"); if (redo) redo.onclick = () => start(shuffle(missed));
    document.getElementById("qz-again").onclick = () => start(shuffle(DATA[session].map((_, i) => i)));
    const ns = document.getElementById("qz-nexts"); if (ns) ns.onclick = () => open(nextS);
  }

  document.addEventListener("keydown", (e) => {
    if (!stage.querySelector(".qz-opts")) return;
    const k = e.key.toUpperCase();
    const map = { "1": 0, "2": 1, "3": 2, "4": 3, A: 0, B: 1, C: 2, D: 3 };
    if (!answered && k in map) { e.preventDefault(); choose(map[k]); }
    else if (answered && e.key === "Enter") { e.preventDefault(); next(); }
  });

  session = sessionFromUrl() || "1";
  renderTabs();
  intro();
})();
