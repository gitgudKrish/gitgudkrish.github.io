/* ─────────────────────────────────────────────────────────────
   stickers: the margin cast.
   on screens 1400px and wider the empty space between each layer and the packet panel becomes a
   margin where a sticker gets slapped on as you arrive. on smaller screens the same
   sticker tucks under the layer's content.
   - click a sticker: it talks (and the first time, it peels off into your sticker book)
   - drag it: it lifts, tilts with your speed and slaps back down where you drop it
   - double-click: it goes home
   - collect all eight for a small ceremony
   the cast and their lines live in js/content.js (SITE.stickers).
   ───────────────────────────────────────────────────────────── */
(() => {
"use strict";
const S = window.SITE, SND = window.Sound;
const LIST = S.stickers || [];
if (!LIST.length) return;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const WIDE = matchMedia("(min-width: 1400px)");
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const play = n => { if (SND) SND.play(n); };
const KANJI = {7: "第七層", 6: "第六層", 5: "第五層", 4: "第四層", 3: "第三層", 2: "第二層", 1: "第一層", 0: "おやすみ"};
const TILT = [-5, 3, -3, 4, -4, 5, -3, 2];

/* ── the collection ── */
const KEY = "stack-stickers";
let got = new Set();
try { got = new Set(JSON.parse(localStorage.getItem(KEY) || "[]").filter(id => LIST.some(s => s.id === id))); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify([...got])); } catch (e) {} };

/* ── build one stage ── */
const stages = new Map();   // id → {st, stage, ...}
function build(st, i) {
  const stage = st.layer ? document.createElement("aside") : $(`.stage[data-stk="${st.id}"]`);
  if (!stage) return;
  stage.className = `stage ${st.kind} idle-${st.idle}${st.layer ? "" : " foot"}`;
  stage.dataset.stk = st.id;
  stage.setAttribute("aria-label", `margin sticker: ${st.name}`);
  const portrait = st.h > st.w * 1.08;
  stage.style.cssText = `--ar:${(st.w / st.h).toFixed(3)};--r:${TILT[i % TILT.length]}deg;--sw:var(${portrait ? "--sw-p" : "--sw-l"})`;
  const mask = st.kind === "cut" ? ` style="-webkit-mask-image:url(${st.src});mask-image:url(${st.src})"` : "";
  const tape = st.kind === "card" ? `<i class="tape t1"></i><i class="tape t2"></i>` : "";
  const where = st.layer ? `L${st.layer}` : "eof";
  stage.innerHTML = `
    <div class="stage-in">
      <span class="stage-kanji" aria-hidden="true">${KANJI[st.layer]}</span>
      <div class="bub${st.kind === "card" ? " box" : ""}"><p aria-live="polite"></p></div>
      <div class="stk-wrap">
        <button class="stk" type="button" aria-label="${esc(st.name)} sticker. click to hear what it says. drag to move it, double-click to send it home.">
          <span class="stk-land"><span class="stk-tilt"><span class="stk-idle">
            <img src="${st.src}" alt="" width="${st.w}" height="${st.h}" loading="lazy" decoding="async" draggable="false">
            <span class="glare"${mask}></span>${tape}
          </span></span></span>
        </button>
        <b class="stk-sfx" aria-hidden="true">${esc(st.sfx)}</b>
      </div>
      <p class="stk-cap"><span class="mono">${where} ·</span> ${esc(st.caption)}</p>
    </div>`;
  const rec = {st, stage, line: -1, typing: 0, dx: 0, dy: 0,
    bub: $(".bub p", stage), btn: $(".stk", stage), wrap: $(".stk-wrap", stage), tilt: $(".stk-tilt", stage)};
  stages.set(st.id, rec);
  wire(rec);
}

/* ── put each stage where it fits: the margin column (wide) or under the content ── */
function place() {
  stages.forEach(({st, stage}) => {
    if (!st.layer) return;
    const sec = $(`#l${st.layer}`), content = $(".content", sec);
    if (WIDE.matches) { if (stage.parentElement !== sec) sec.appendChild(stage); }
    else {
      const foot = $(":scope > .end", content) || $(":scope > .tbc", content);
      if (stage.parentElement !== content) foot ? content.insertBefore(stage, foot) : content.appendChild(stage);
    }
  });
  document.body.classList.toggle("wide-margin", WIDE.matches);
}

/* ── speech ── */
async function say(rec, idx) {
  const lines = rec.st.lines;
  rec.line = idx === undefined ? (rec.line + 1) % lines.length : idx;
  const text = lines[rec.line], me = ++rec.typing, p = rec.bub;
  const bub = p.parentElement;
  bub.classList.remove("pop"); void bub.offsetWidth; bub.classList.add("pop", "on");
  if (RM) { p.textContent = text; return; }
  p.textContent = "";
  const cur = document.createElement("span"); cur.className = "tcur"; p.appendChild(cur);
  for (const ch of text) {
    if (me !== rec.typing) return;
    cur.before(ch);
    await new Promise(r => setTimeout(r, ch === "." || ch === "," || ch === "…" ? 70 : 16));
  }
  if (me === rec.typing) cur.remove();
}

/* ── arrival: slap it on the page the first time it scrolls in ── */
const seen = new Set();
const arriveIO = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  const rec = [...stages.values()].find(r => r.wrap === e.target);
  if (!rec || seen.has(rec.st.id)) return;
  seen.add(rec.st.id);
  rec.stage.classList.add("in");
  setTimeout(() => play("slap"), RM ? 0 : 260);
  setTimeout(() => say(rec, 0), RM ? 0 : 520);
}), {threshold: .45});

/* ── pointer: tilt on hover, drag to move, click to talk ── */
function wire(rec) {
  const {btn, tilt, stage} = rec;
  let down = null, dragged = false, last = null;
  const setPos = (x, y, r) => { btn.style.setProperty("--dx", x + "px"); btn.style.setProperty("--dy", y + "px"); btn.style.setProperty("--dr", (r || 0) + "deg"); };

  btn.addEventListener("pointermove", e => {
    if (down) {
      const mx = e.clientX - down.x, my = e.clientY - down.y;
      if (!dragged && Math.hypot(mx, my) > 6) {
        dragged = true; stage.classList.add("drag"); play("peel");
        try { btn.setPointerCapture(e.pointerId); } catch (err) {}
      }
      if (dragged) {
        const vx = last ? e.clientX - last.x : 0; last = {x: e.clientX, y: e.clientY};
        const lim = Math.max(innerWidth, innerHeight);
        rec.dx = Math.max(-lim, Math.min(lim, down.dx + mx)); rec.dy = Math.max(-lim, Math.min(lim, down.dy + my));
        setPos(rec.dx, rec.dy, Math.max(-22, Math.min(22, vx * 1.6)));
      }
      return;
    }
    if (RM || e.pointerType !== "mouse") return;
    const b = tilt.getBoundingClientRect(), px = (e.clientX - b.left) / b.width - .5, py = (e.clientY - b.top) / b.height - .5;
    tilt.style.setProperty("--rx", (-py * 16).toFixed(2) + "deg");
    tilt.style.setProperty("--ry", (px * 18).toFixed(2) + "deg");
    tilt.style.setProperty("--gx", ((px + .5) * 100).toFixed(1) + "%");
    tilt.style.setProperty("--gy", ((py + .5) * 100).toFixed(1) + "%");
    stage.classList.add("hover");
  });
  btn.addEventListener("pointerleave", () => { if (!down) { stage.classList.remove("hover"); tilt.style.removeProperty("--rx"); tilt.style.removeProperty("--ry"); } });
  btn.addEventListener("pointerdown", e => {
    if (e.button !== 0) return;
    down = {x: e.clientX, y: e.clientY, dx: rec.dx, dy: rec.dy}; dragged = false; last = null;
  });
  const end = () => {
    if (!down) return;
    down = null;
    if (dragged) {
      stage.classList.remove("drag", "hover");
      setPos(rec.dx, rec.dy, 0);
      const land = $(".stk-land", stage);
      land.classList.remove("reslap"); void land.offsetWidth; land.classList.add("reslap");
      play("slap");
      collect(rec);
    }
  };
  btn.addEventListener("pointerup", end);
  btn.addEventListener("pointercancel", end);
  btn.addEventListener("click", e => {
    if (dragged) { dragged = false; e.preventDefault(); return; }
    play("tick");
    say(rec);
    wiggle(rec);
    collect(rec);
  });
  btn.addEventListener("dblclick", () => {
    if (!rec.dx && !rec.dy) return;
    rec.dx = rec.dy = 0; stage.classList.add("homing"); setPos(0, 0, 0);
    setTimeout(() => stage.classList.remove("homing"), 650);
  });
}
function wiggle(rec) {
  const idle = $(".stk-idle", rec.stage);
  idle.classList.remove("wig"); void idle.offsetWidth; idle.classList.add("wig");
}

/* ── collecting ── */
const pill = $("#stk-pill"), nEl = $("#stk-n");
$("#stk-of").textContent = LIST.length;
function collect(rec) {
  const id = rec.st.id;
  if (got.has(id)) return;
  got.add(id); save();
  setTimeout(() => play("collect"), 180);
  fly(rec);
  toast(rec.st, `peeled! <b>${esc(rec.st.name)}</b> · ${got.size}/${LIST.length}`);
  paintBook(id);
  if (got.size === LIST.length) setTimeout(celebrate, 1100);
}
function fly(rec) {
  const img = $("img", rec.stage), a = img.getBoundingClientRect(), b = pill.getBoundingClientRect();
  const bump = () => { paintCount(); pill.classList.remove("bump"); void pill.offsetWidth; pill.classList.add("bump"); };
  if (RM || !a.width || !b.width || !img.animate) { bump(); return; }
  const g = img.cloneNode(); g.className = "flyer";
  Object.assign(g.style, {left: a.left + "px", top: a.top + "px", width: a.width + "px", height: a.height + "px"});
  document.body.appendChild(g);
  const tx = b.left + b.width / 2 - (a.left + a.width / 2), ty = b.top + b.height / 2 - (a.top + a.height / 2);
  const s = 26 / Math.max(a.width, a.height);
  g.animate([
    {transform: "translate(0,0) scale(1) rotate(0)", opacity: .95},
    {transform: `translate(${tx * .35}px,${ty * .35 - 90}px) scale(${.45 + s}) rotate(-25deg)`, opacity: .95, offset: .45},
    {transform: `translate(${tx}px,${ty}px) scale(${s}) rotate(-200deg)`, opacity: .2},
  ], {duration: 900, easing: "cubic-bezier(.5,0,.3,1)"}).onfinish = () => { g.remove(); bump(); };
}
const paintCount = () => { nEl.textContent = got.size; pill.classList.toggle("full", got.size === LIST.length); };

/* ── toast ── */
const toastEl = $("#toast");
let toastT;
function toast(st, html) {
  toastEl.innerHTML = `${st ? `<img src="${st.src}" alt="">` : ""}<span>${html}</span>`;
  toastEl.classList.remove("on"); void toastEl.offsetWidth; toastEl.classList.add("on");
  clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove("on"), 2800);
}

/* ── the sticker book (L1 footer) ── */
const grid = $("#book-grid"), bookN = $("#book-n"), book = $("#book");
LIST.forEach((st, i) => {
  const li = document.createElement("li");
  li.innerHTML = `<button class="slot" type="button" data-id="${st.id}" style="--r:${TILT[(i + 3) % TILT.length] * .6}deg">
      <span class="slot-img"><img src="${st.src}" alt="" loading="lazy" decoding="async"></span>
      <span class="slot-l mono">${st.layer ? "L" + st.layer : "eof"}</span><span class="slot-n"></span></button>`;
  const b = $("button", li);
  b.addEventListener("click", () => {
    const rec = stages.get(st.id);
    play("tick");
    if (!rec) return;
    if (!got.has(st.id)) toast(null, st.layer ? `somewhere on <b>layer ${st.layer}</b>… go look.` : "it's right above you. shh, it's asleep.");
    rec.wrap.scrollIntoView({behavior: RM ? "auto" : "smooth", block: "center"});
    setTimeout(() => { wiggle(rec); if (got.has(st.id)) say(rec); }, RM ? 0 : 700);
  });
  grid.appendChild(li);
});
function paintBook(fresh) {
  $$(".slot", grid).forEach(b => {
    const st = LIST.find(s => s.id === b.dataset.id), has = got.has(st.id);
    b.classList.toggle("got", has);
    if (fresh === st.id) { b.classList.remove("new"); void b.offsetWidth; b.classList.add("new"); }
    $(".slot-n", b).textContent = has ? st.name : "???";
    b.setAttribute("aria-label", has ? `${st.name}, collected. show me` : `missing sticker on ${st.layer ? "layer " + st.layer : "the last line"}. where is it?`);
  });
  bookN.textContent = `${got.size} / ${LIST.length} peeled`;
  book.classList.toggle("done", got.size === LIST.length);
  $("#book-hint").innerHTML = got.size === LIST.length
    ? `complete. every layer, every sticker. linus is impressed (he won't show it). <button type="button" class="book-reset">peel them all back</button>`
    : got.size ? `${LIST.length - got.size} still out there. click a blank slot for a hint.`
    : "every layer hides one. click a sticker to peel it in here. drag them around, they don't mind.";
  const r = $(".book-reset", book);
  if (r) r.addEventListener("click", () => { got.clear(); save(); paintBook(); paintCount(); play("decap"); toast(null, "sticker book wiped. go again."); });
}

function celebrate() {
  toast(LIST[LIST.length - 1], `<b>sticker book complete!</b> ${LIST.length}/${LIST.length}. you read every layer.`);
  play("cheer");
  if (RM) return;
  const r = book.getBoundingClientRect(), inView = r.bottom > 0 && r.top < innerHeight;
  const ox = inView ? r.left + r.width / 2 : innerWidth / 2, oy = inView ? r.top + Math.min(r.height / 2, innerHeight / 2) : innerHeight / 2;
  for (let k = 0; k < 28; k++) {
    const st = LIST[k % LIST.length], g = document.createElement("img");
    g.src = st.src; g.alt = ""; g.className = "flyer confetti";
    const sz = 34 + Math.random() * 40;
    Object.assign(g.style, {left: ox - sz / 2 + "px", top: oy - sz / 2 + "px", width: sz + "px", height: "auto"});
    document.body.appendChild(g);
    const ang = Math.random() * Math.PI * 2, dist = 160 + Math.random() * Math.min(innerWidth, innerHeight) * .45;
    const dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist;
    g.animate([
      {transform: "translate(0,0) scale(.2) rotate(0)", opacity: 1},
      {transform: `translate(${dx}px,${dy}px) scale(1) rotate(${(Math.random() - .5) * 540}deg)`, opacity: 1, offset: .55},
      {transform: `translate(${dx * 1.1}px,${dy + 260}px) scale(.9) rotate(${(Math.random() - .5) * 720}deg)`, opacity: 0},
    ], {duration: 1700 + Math.random() * 700, easing: "cubic-bezier(.15,.7,.3,1)", delay: Math.random() * 160}).onfinish = () => g.remove();
  }
}

/* ── gentle scroll parallax in the margin (wide only) ── */
let raf = 0;
function parallax() {
  raf = 0;
  if (!WIDE.matches || RM) return;
  const vh = innerHeight;
  stages.forEach(({st, stage, wrap}) => {
    if (!st.layer || !stage.classList.contains("in")) return;
    const b = stage.getBoundingClientRect();
    if (b.bottom < 0 || b.top > vh) return;
    const p = Math.max(0, Math.min(1, (vh / 2 - b.top) / b.height)) - .5;   // -0.5 entering → +0.5 leaving
    wrap.style.setProperty("--py", (p * -46).toFixed(1) + "px");
    wrap.style.setProperty("--pr", (p * 7).toFixed(2) + "deg");
  });
}
addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(parallax); }, {passive: true});

/* ── keyboard: b opens the book ── */
addEventListener("keydown", e => {
  if (e.target.closest("input, textarea") || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key.toLowerCase() === "b") book.scrollIntoView({behavior: RM ? "auto" : "smooth", block: "center"});
});

/* ── go ── */
LIST.forEach(build);
place();
(WIDE.addEventListener ? WIDE.addEventListener("change", place) : WIDE.addListener(place));
stages.forEach(r => arriveIO.observe(r.wrap));
paintBook(); paintCount();
})();
