/* ─────────────────────────────────────────────────────────────
   stickers: one per layer, each with its own spot (SPOT below).
   naruto and alphonse ride along in the right margin, the rest sit on something in the layer:
   the whoami rule, the handshake, the routing table, the switch, the transmit button.
   - hover, focus or tap: it talks, then goes quiet again after a few seconds
   - click: the next line (and the first time, it goes into your sticker book)
   - drag: it peels off like paper (js/peel.js), then slaps down where you drop it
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
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const play = n => { if (SND) SND.play(n); };
const TILT = [-5, 0, -3, 4, 0, 0, -3, 2];
/* where each one lives */
const SPOT = {
  "naruto": "#l7 .deck",              // standing on the message box
  "shikamaru-nap": "#l6 .whoami",     // on the line
  "edward": "#line",                  // in the free corner of the timeline
  "alphonse": "#l4 .volumes",         // standing on the shelf
  "shikamaru": "#rib",                // crouching on the last line of the map
  "asta-training": ".patch",          // beside the patch card
  "asta": ".tx-go",                   // fist at the transmit button
};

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
  stage.setAttribute("aria-label", `sticker: ${st.name}`);
  stage.style.cssText = `--ar:${(st.w / st.h).toFixed(3)};--r:${TILT[i % TILT.length]}deg`;
  const tape = st.kind === "card" ? `<i class="tape t1"></i><i class="tape t2"></i>` : "";
  stage.innerHTML = `
    <div class="stage-in">
      <div class="stk-wrap">
        <button class="stk" type="button" aria-label="${esc(st.name)} sticker. it talks. drag to move it, double-click to send it home.">
          <span class="stk-land"><span class="stk-tilt"><span class="stk-idle">
            <img src="${st.src}" alt="" width="${st.w}" height="${st.h}" loading="${st.id === "naruto" ? "eager" : "lazy"}" decoding="async" draggable="false">
            <span class="glare"></span>${tape}
          </span></span></span>
        </button>
        <b class="stk-sfx" aria-hidden="true">${esc(st.sfx)}</b>
        <div class="bub${st.kind === "card" ? " box" : ""}"><p aria-live="polite"></p></div>
      </div>
    </div>`;
  const rec = {st, stage, line: -1, hush: 0, dx: 0, dy: 0,
    bub: $(".bub p", stage), btn: $(".stk", stage), img: $(".stk img", stage), busy: false, wrap: $(".stk-wrap", stage), tilt: $(".stk-tilt", stage)};
  stages.set(st.id, rec);
  wire(rec);
}

/* ── put each stage in its spot (the footer one is already in the page) ── */
const place = () => stages.forEach(({st, stage}) => { if (SPOT[st.id]) $(SPOT[st.id]).appendChild(stage); });

/* ── speech: quiet until you touch it, the whole line at once, then it fades ── */
function say(rec, idx) {
  const lines = rec.st.lines, bub = rec.bub.parentElement;
  rec.line = idx === undefined ? (rec.line + 1) % lines.length : idx;
  rec.bub.textContent = lines[rec.line];
  aim(rec, bub);
  bub.classList.remove("pop"); void bub.offsetWidth; bub.classList.add("pop", "on"); rec.stage.classList.add("talk");
  clearTimeout(rec.hush); rec.hush = setTimeout(() => hush(rec), 4200);
}
function hush(rec) { clearTimeout(rec.hush); rec.bub.parentElement.classList.remove("on"); rec.stage.classList.remove("talk"); }
const greet = rec => { if (!rec.bub.parentElement.classList.contains("on")) say(rec, Math.max(0, rec.line)); };
function aim(rec, bub) {   // keep the bubble on screen: slide it sideways, or hang it below if there's no room above
  const r = rec.btn.getBoundingClientRect(), w = bub.offsetWidth, h = bub.offsetHeight, mid = r.left + r.width / 2;
  const right = document.documentElement.clientWidth - 10;
  const x = Math.max(10, Math.min(right - w, mid - w / 2)) - (mid - w / 2);
  bub.style.setProperty("--bx", x.toFixed(0) + "px");
  bub.classList.toggle("under", r.top - h - 24 < 64);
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
  if (rec.st.layer === 7 && innerWidth > 375) setTimeout(() => say(rec, 0), RM ? 0 : 520);   // the only one that speaks first
}), {threshold: .45});

/* ── the peel: while you touch a sticker, a bending sheet stands in for its image ── */
const spring = (hz, damp, x = 0) => ({x, v: 0, to: x, hz, damp});
const SPR = ["depth", "lift", "bend", "shine"];
let sheet = null, sheetRaf = 0, sheetT = 0;
function shape(rec) {   // the sticker's outline as points, so it peels from its real edge
  if (rec.pts) return rec.pts;
  const n = 40, c = document.createElement("canvas"), x = c.getContext("2d", {willReadFrequently: true}), pts = []; c.width = c.height = n;
  x.drawImage(rec.img, 0, 0, n, n); const d = x.getImageData(0, 0, n, n).data;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (d[(j * n + i) * 4 + 3] > 120) pts.push([(i + .5) / n - .5, (j + .5) / n - .5]);
  return rec.pts = pts;
}
function reach(rec) {   // how far the outline goes in the peel direction, and how wide it is that way
  let hi = -1e9, lo = 1e9; for (const [a, b] of rec.pts) { const v = a * rec.w * rec.dir[0] + b * rec.h * rec.dir[1]; hi = Math.max(hi, v); lo = Math.min(lo, v); }
  return [hi, hi - lo];
}
function wake(rec) {
  if (RM || rec.flat || !window.Peel || !Peel.init() || !rec.img.naturalWidth) return false;
  if (sheet && sheet !== rec) rest(sheet);
  if (sheet !== rec) {
    try {
      const box = $(".stk-idle", rec.stage); shape(rec);
      rec.w = box.offsetWidth; rec.h = box.offsetHeight; rec.view = Math.ceil(Math.hypot(rec.w, rec.h) * 1.7);
      rec.depth = spring(3.4, .62); rec.lift = spring(3.2, .6); rec.bend = spring(2.6, .45); rec.shine = spring(3, 1); rec.dir = [.7, .7]; rec.light = [.5, .3];
      if (!rec.hooked) { rec.hooked = true; Peel.canvas.addEventListener("webglcontextlost", () => rest(rec)); }
      sheet = rec; box.append(Peel.canvas); paint(rec); rec.stage.classList.add("sheet");
    } catch (e) { rec.flat = true; sheet = null; Peel.canvas.remove(); return false; }   // opened from disk: plain stickers
  }
  if (!sheetRaf) { sheetT = performance.now(); sheetRaf = requestAnimationFrame(frame); }
  return true;
}
function rest(rec) { if (sheet !== rec) return; sheet = null; rec.stage.classList.remove("sheet"); Peel.canvas.remove(); }
function paint(rec) {
  const d = Math.max(0, rec.depth.x);
  Peel.draw(rec.img, {w: rec.w, h: rec.h, view: rec.view, origin: [0, 0], dir: rec.dir, at: reach(rec)[0] - d, radius: Math.max(5, Math.min(d * .3, Math.min(rec.w, rec.h) * .085)),
    lift: Math.max(0, rec.lift.x), spin: 0, scale: 1, bend: rec.bend.x, shine: rec.shine.x, light: rec.light});
}
function frame(now) {
  sheetRaf = 0; const rec = sheet; if (!rec) return;
  const dt = Math.min(.034, (now - sheetT) / 1000) / 3; sheetT = now;
  for (let i = 0; i < 3; i++) for (const k of SPR) { const s = rec[k], w = 6.283 * s.hz; s.v += (w * w * (s.to - s.x) - 2 * s.damp * w * s.v) * dt; s.x += s.v * dt; }
  paint(rec);
  if (!rec.busy && SPR.every(k => !rec[k].to && Math.abs(rec[k].x) < .05 && Math.abs(rec[k].v) < .5)) return rest(rec);
  sheetRaf = requestAnimationFrame(frame);
}
function flick(rec) { if (wake(rec)) { rec.depth.v = reach(rec)[1] * 5; rec.depth.to = rec.busy ? rec.depth.to : 0; rec.shine.x = .8; } }

/* ── pointer: tilt and lift on hover, drag to peel and move, click to talk ── */
function wire(rec) {
  const {btn, tilt, stage, wrap} = rec;
  let down = null, dragged = false, peeling = false, skip = false, last = null;
  const settle = () => { rec.busy = false; if (sheet === rec) { SPR.forEach(k => rec[k].to = 0); rec.depth.hz = 4; } };
  const setPos = (x, y, r) => { wrap.style.setProperty("--dx", x + "px"); wrap.style.setProperty("--dy", y + "px"); btn.style.setProperty("--dr", (r || 0) + "deg"); };

  const lift = () => {   // off the page: hush, and ride above everything it is carried over
    stage.classList.add("drag"); hush(rec); play("peel");
    $$(".layer.over").forEach(l => l.classList.remove("over")); stage.closest(".layer").classList.add("over");
  };
  btn.addEventListener("pointerenter", () => { const g = $(".glare", stage).style; g.webkitMaskImage = g.maskImage = `url(${rec.st.src})`; }, {once: true});   // on first touch: a css mask would fetch all eight images at load
  btn.addEventListener("pointerenter", e => { if (e.pointerType === "mouse" && !down) greet(rec); });
  btn.addEventListener("focus", () => { if (btn.matches(":focus-visible")) greet(rec); });

  btn.addEventListener("pointermove", e => {
    if (down) {
      const mx = e.clientX - down.x, my = e.clientY - down.y;
      const dist = Math.hypot(mx, my);
      if (!dragged && !peeling && dist > 6) {
        if (e.pointerType !== "mouse" && Math.abs(my) > Math.abs(mx)) { down = null; rec.busy = false; return; }   // that's a scroll
        try { btn.setPointerCapture(e.pointerId); } catch (err) {}
        if (wake(rec)) { peeling = rec.busy = true; stage.classList.remove("hover"); } else { dragged = true; lift(); }
      }
      if (peeling && !dragged) {
        const a = rec.dir[0] * .7 - mx / dist * .3, b = rec.dir[1] * .7 - my / dist * .3, m = Math.hypot(a, b) || 1;
        rec.dir = [a / m, b / m]; rec.depth.hz = 7;
        const wide = reach(rec)[1]; rec.depth.to = dist * .85 + wide * .05;
        if (rec.depth.to > wide * .4) { dragged = true; lift(); rec.depth.to = 0; rec.depth.hz = 5; rec.lift.to = 16; rec.shine.to = .5; }
      }
      if (dragged) {
        const vx = last ? e.clientX - last.x : 0; if (peeling) rec.bend.to = Math.min(1, .12 + Math.abs(vx) * .03); last = {x: e.clientX, y: e.clientY};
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
    if (wake(rec)) {   // the corner nearest the pointer comes up
      const l = Math.hypot(px, py) * 2, m = Math.hypot(px * rec.w, py * rec.h) || 1; rec.busy = true; rec.light = [px + .5, py + .5];
      if (l > .2) { const a = rec.dir[0] * .8 + px * rec.w / m * .2, b2 = rec.dir[1] * .8 + py * rec.h / m * .2, q = Math.hypot(a, b2) || 1; rec.dir = [a / q, b2 / q]; }
      rec.depth.to = reach(rec)[1] * Math.max(.03, Math.min(.15, l * .17 - .02)); rec.shine.to = .5;
    }
  });
  btn.addEventListener("pointerleave", () => { if (!down) { settle(); stage.classList.remove("hover"); tilt.style.removeProperty("--rx"); tilt.style.removeProperty("--ry"); } });
  btn.addEventListener("pointerdown", e => {
    if (e.button !== 0) return;
    down = {x: e.clientX, y: e.clientY, dx: rec.dx, dy: rec.dy}; dragged = false; last = null;
  });
  const end = e => {
    if (!down) return;
    down = null; const half = peeling && !dragged; peeling = false; settle();
    if (half) { skip = true; setTimeout(() => { skip = false; }, 50); if (e.type === "pointerup") setTimeout(() => play("slap"), 90); return; }   // let go too early: it sticks back
    if (dragged) {
      stage.classList.remove("drag", "hover");
      rec.dy -= clear(rec);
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
    if (skip) { skip = false; return; }
    if (dragged) { dragged = false; e.preventDefault(); return; }
    play("tick");
    say(rec);
    wiggle(rec); flick(rec);
    collect(rec);
  });
  btn.addEventListener("dblclick", () => {
    if (!rec.dx && !rec.dy) return;
    rec.dx = rec.dy = 0; stage.classList.add("homing"); setPos(0, 0, 0);
    setTimeout(() => stage.classList.remove("homing"), 650);
  });
}
/* a narrower window must not leave one stranded outside it */
let lastW = innerWidth;
addEventListener("resize", () => { if (innerWidth === lastW) return; lastW = innerWidth; stages.forEach(r => { if (!r.dx && !r.dy) return; r.dx = r.dy = 0; const w = $(".stk-wrap", r.stage); w.style.setProperty("--dx", "0px"); w.style.setProperty("--dy", "0px"); $(".stk", w).style.setProperty("--dr", "0deg"); }); });
/* never let one settle on top of something you need: it lands standing on its upper edge instead */
function clear(rec) {
  const a = rec.img.getBoundingClientRect(); let up = 0;
  $$(".deck .composer, .deck a, #transmit, .hero-cta .btn, .pins a, .rib-q").forEach(n => {
    const b = n.getBoundingClientRect();
    if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 14 && a.bottom - 10 > b.top && a.top < b.bottom) up = Math.max(up, a.bottom - 6 - b.top);
  });
  return up;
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
    const st = LIST.find(s => s.id === b.dataset.id), has = got.has(st.id), tag = st.layer ? "L" + st.layer : "eof";
    b.classList.toggle("got", has);
    if (fresh === st.id) { b.classList.remove("new"); void b.offsetWidth; b.classList.add("new"); }
    $(".slot-n", b).textContent = has ? st.name : "???";
    b.setAttribute("aria-label", has ? `${tag} ${st.name}, collected. show me` : `${tag} ???, missing sticker on ${st.layer ? "layer " + st.layer : "the last line"}. where is it?`);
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

/* ── keyboard: b opens the book ── */
addEventListener("keydown", e => {
  if (document.querySelector("dialog[open]") || e.target.closest("input, textarea") || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key.toLowerCase() === "b") book.scrollIntoView({behavior: RM ? "auto" : "smooth", block: "center"});
});

/* ── go ── */
LIST.forEach(build);
place();
stages.forEach(r => arriveIO.observe(r.wrap));
paintBook(); paintCount();
})();
