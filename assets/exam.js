// PM Revision — exam tools: "exam focus" banner, open/close all exercise answers, QCM (single-choice quiz).
//
// QCM usage, inside a chapter page:
// <section class="qcm" id="qcm-box">
//   <script type="application/json" class="qcm-data">[
//     {"q":"Question text (HTML allowed)","o":["option A","option B","option C","option D"],"a":0,"e":"Explication en français (HTML allowed)"}
//   ]</script>
// </section>
// "a" = index (0-3) of the right option in "o". Options are shuffled at display time.
(function () {
  const main = document.querySelector("main");
  if (!main) return;

  // ---------- 1. exam-focus banner under the chapter header ----------
  const head = main.querySelector(".chap-head");
  const exo = document.getElementById("exercises");
  const qcmH = document.getElementById("qcm");
  if (head && (exo || qcmH)) {
    const nExo = main.querySelectorAll("div.exo").length;
    const nCalc = main.querySelectorAll("div.exo.calc").length;
    let nQ = 0;
    main.querySelectorAll("script.qcm-data").forEach((s) => { try { nQ += JSON.parse(s.textContent).length; } catch (e) {} });
    const b = document.createElement("div");
    b.className = "exam-banner";
    b.innerHTML =
      `<div><b>🎯 Exam focus</b><span>The exam is built on the in-class case exercises of the slides. Learn the course, then train on them.</span></div>` +
      `<div class="exam-links">` +
      (exo ? `<a href="#exercises">✎ ${nExo} case exercises<small>statement · answer · method${nCalc ? ` · 🧮 ${nCalc} with calculations` : ""}</small></a>` : "") +
      (qcmH ? `<a href="qcm.html?s=${document.body.dataset.chap || 1}">☑ QCM · 15 questions<small>full screen · explained</small></a>` : "") +
      `</div>`;
    head.after(b);
  }

  // ---------- 2. open / close all exercise answers ----------
  if (exo) {
    const bar = document.createElement("div");
    bar.className = "exo-tools";
    bar.innerHTML = `<button type="button" data-open="1">▼ Open all answers</button><button type="button" data-open="0">▶ Close all answers</button>`;
    bar.addEventListener("click", (e) => {
      const btn = e.target.closest("button"); if (!btn) return;
      const open = btn.dataset.open === "1";
      main.querySelectorAll(".exo details").forEach((d) => (d.open = open));
    });
    const intro = exo.nextElementSibling && exo.nextElementSibling.classList.contains("exo-intro") ? exo.nextElementSibling : exo;
    intro.after(bar);
  }

  // ---------- 3. QCM ----------
  const LET = ["A", "B", "C", "D", "E"];
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  document.querySelectorAll("script.qcm-data").forEach((script) => {
    let data;
    try { data = JSON.parse(script.textContent); } catch (e) { console.error("QCM JSON error", e); return; }
    const box = document.createElement("div");
    box.className = "qcm-wrap";
    const score = document.createElement("div");
    score.className = "qcm-score";
    const list = document.createElement("ol");
    list.className = "qcm-list";
    let answered = 0, right = 0;

    function updateScore() {
      score.innerHTML =
        `<span><b>${answered}</b> / ${data.length} answered</span>` +
        `<span class="ok"><b>${right}</b> correct</span>` +
        (answered === data.length ? `<span class="final">Score: ${Math.round((right / data.length) * 100)}%${right / data.length >= 0.8 ? " · well done 👏" : " · redo the red ones"}</span>` : "") +
        `<button type="button" class="qcm-reset">↻ Restart (new order)</button>`;
      score.querySelector(".qcm-reset").onclick = build;
    }

    function build() {
      answered = 0; right = 0;
      list.innerHTML = "";
      data.forEach((item, qi) => {
        const li = document.createElement("li");
        li.className = "qcm-q";
        const opts = shuffle(item.o.map((t, i) => ({ t, ok: i === item.a })));
        li.innerHTML =
          `<p class="qcm-stem"><span class="qcm-n">Q${qi + 1}</span>${item.q}</p>` +
          `<div class="qcm-opts">${opts.map((o, i) => `<button type="button" data-ok="${o.ok ? 1 : 0}"><span class="l">${LET[i]}</span><span class="t">${o.t}</span></button>`).join("")}</div>` +
          `<div class="qcm-exp" hidden></div>`;
        li.querySelector(".qcm-opts").addEventListener("click", (e) => {
          const btn = e.target.closest("button");
          if (!btn || li.classList.contains("done")) return;
          li.classList.add("done");
          const ok = btn.dataset.ok === "1";
          answered++; if (ok) right++;
          li.classList.add(ok ? "good" : "bad");
          li.querySelectorAll(".qcm-opts button").forEach((b) => {
            b.disabled = true;
            if (b.dataset.ok === "1") b.classList.add("right");
          });
          if (!ok) btn.classList.add("wrong");
          const exp = li.querySelector(".qcm-exp");
          exp.innerHTML = `<b>${ok ? "✓ Correct." : "✗ Not quite."}</b> ${item.e}`;
          exp.hidden = false;
          updateScore();
        });
        list.appendChild(li);
      });
      updateScore();
    }

    box.appendChild(score);
    box.appendChild(list);
    script.after(box);
    build();
  });
})();
