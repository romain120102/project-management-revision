// PM Revision — builds the top bar, Gantt progress rail, table of contents, pager and "done" tracking.
const CHAPTERS = [
  {n:1, file:"chapter-1.html", short:"Foundations",  title:"Introduction & foundations"},
  {n:2, file:"chapter-2.html", short:"Scope",        title:"Scoping & structuring"},
  {n:3, file:"chapter-3.html", short:"Planning",     title:"Planning: Gantt & critical path"},
  {n:4, file:"chapter-4.html", short:"Cost & EV",    title:"Cost & performance (Earned Value)"},
  {n:5, file:"chapter-5.html", short:"Risk",         title:"Risk management"},
  {n:6, file:"chapter-6.html", short:"Stakeholders", title:"Stakeholders & communication"},
  {n:7, file:"chapter-7.html", short:"Team",         title:"Execution & team management"},
  {n:8, file:"chapter-8.html", short:"Agile",        title:"Agile, Scrum & maturity"},
];
const KEY = "pmrev-done";
const getDone = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const setDone = (arr) => localStorage.setItem(KEY, JSON.stringify(arr));

const current = Number(document.body.dataset.chap || 0);
const page = document.body.dataset.page || "";

// ---------- top bar ----------
const bar = document.createElement("header");
bar.className = "topbar";
const done = getDone();
bar.innerHTML = `
  <div class="topbar-inner">
    <a class="brand" href="index.html">PM<span>/</span>Revision</a>
    <nav class="chap-pills" aria-label="Chapters">
      ${CHAPTERS.map(c => `<a href="${c.file}" class="${c.n===current?'on':''} ${done.includes(c.n)?'done':''}" title="${c.title}">S${c.n} · ${c.short}</a>`).join("")}
      <a href="qcm.html${current ? '?s='+current : ''}" class="${page==='qcm'?'on':''}">☑ QCM</a>
      <a href="cheatsheet.html" class="${page==='cheat'?'on':''}">★ Cheat sheet</a>
    </nav>
  </div>
  <div class="rail" aria-hidden="true"><div class="rail-fill"></div></div>`;
document.body.prepend(bar);
const activePill = bar.querySelector(".chap-pills a.on");
if (activePill) activePill.scrollIntoView({block:"nearest", inline:"center"});

// ---------- table of contents + milestones ----------
const main = document.querySelector("main");
const toc = document.querySelector(".toc");
const sections = main ? [...main.querySelectorAll("h2[id]")] : [];
if (toc && sections.length) {
  toc.innerHTML = `<div class="toc-title">On this page</div><ol>${sections.map(h => `<li><a href="#${h.id}">${h.textContent}</a></li>`).join("")}</ol>`;
}
const rail = bar.querySelector(".rail");
const fill = bar.querySelector(".rail-fill");
const msEls = sections.map(h => {
  const b = document.createElement("button");
  b.className = "rail-ms"; b.dataset.t = h.textContent; b.tabIndex = -1;
  b.addEventListener("click", () => h.scrollIntoView());
  rail.appendChild(b);
  return b;
});
function layoutMilestones(){
  const max = document.documentElement.scrollHeight - innerHeight;
  sections.forEach((h,i) => {
    const y = h.getBoundingClientRect().top + scrollY - 90;
    msEls[i].style.left = Math.min(98.5, Math.max(1, (y / max) * 100)) + "%";
  });
}
function onScroll(){
  const max = document.documentElement.scrollHeight - innerHeight;
  const pct = max > 0 ? (scrollY / max) * 100 : 0;
  fill.style.width = pct + "%";
  let active = -1;
  sections.forEach((h,i) => { if (h.getBoundingClientRect().top < 140) active = i; });
  msEls.forEach((m,i) => m.classList.toggle("passed", i <= active));
  if (toc) toc.querySelectorAll("a").forEach((a,i) => a.classList.toggle("on", i === active));
}
addEventListener("scroll", onScroll, {passive:true});
addEventListener("resize", () => { layoutMilestones(); onScroll(); });
addEventListener("load", () => { layoutMilestones(); onScroll(); });
layoutMilestones(); onScroll();

// ---------- done checkbox + pager ----------
if (current && main) {
  const box = document.createElement("label");
  box.className = "done-box";
  box.innerHTML = `<input type="checkbox" ${done.includes(current)?"checked":""}> I've learned this chapter (saved on this device)`;
  box.querySelector("input").addEventListener("change", e => {
    let d = getDone().filter(x => x !== current);
    if (e.target.checked) d.push(current);
    setDone(d);
    bar.querySelector(".chap-pills a.on")?.classList.toggle("done", e.target.checked);
  });
  main.appendChild(box);
  const prev = CHAPTERS[current-2], next = CHAPTERS[current];
  const pager = document.createElement("nav");
  pager.className = "pager";
  pager.innerHTML =
    (prev ? `<a href="${prev.file}"><small>← Session ${prev.n}</small>${prev.title}</a>` : `<a href="index.html"><small>←</small>Home</a>`) +
    (next ? `<a class="next" href="${next.file}"><small>Session ${next.n} →</small>${next.title}</a>` : `<a class="next" href="cheatsheet.html"><small>Final revision →</small>Cheat sheet</a>`);
  main.appendChild(pager);
}

// ---------- home page: colour done bars ----------
document.querySelectorAll(".cg-bar[data-n]").forEach(b => {
  if (done.includes(Number(b.dataset.n))) b.classList.add("done");
});
const countEl = document.getElementById("done-count");
if (countEl) countEl.textContent = `${done.length} / 8 chapters learned`;
