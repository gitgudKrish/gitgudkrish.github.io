/* ─────────────────────────────────────────────────────────────
   down the stack: behaviour
   content comes from js/content.js, sound from js/sound.js
   ───────────────────────────────────────────────────────────── */
(() => {
"use strict";
const S = window.SITE; S.projects = window.PROJECTS;
const SND = window.Sound;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const enc = new TextEncoder();
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* crc32: the real ethernet fcs polynomial, so the trailer is honest */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = bytes => { let c = 0xffffffff; for (const b of bytes) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const hex = (n, w = 2) => n.toString(16).padStart(w, "0");

/* ═════════ payload ═════════ */
const PKEY = "stack-payload";
const input = $("#payload");
let payload = "";
try { payload = localStorage.getItem(PKEY) ?? S.defaultPayload; } catch (e) { payload = S.defaultPayload; }
input.value = payload;
let cur = 7, primed = false;

function renderPayload() {
  const text = payload.trim() || "(empty payload)";
  const bytes = enc.encode(payload);
  const n = bytes.length;
  $("#payload-n").textContent = `${n} B`;
  $("#tx-bytes").textContent = `${n} byte${n === 1 ? "" : "s"}`;
  $("#tx-msg").textContent = text;
  paintCodec();
  // bits on the wire
  const bits = [...bytes].map(b => b.toString(2).padStart(8, "0")).join(" ") || "00000000";
  const strip = (bits + "   ·   ").repeat(Math.max(2, Math.ceil(260 / bits.length)));
  $("#wire-bits").textContent = strip + strip;
  paintSeams(text);
}
/* L6: the same message twice, as letters and as the bytes it really is. the line between them moves */
const codec = $("#codec"), codecX = $("#codec-x");
const letters = window.Intl && Intl.Segmenter ? (seg => t => [...seg.segment(t)].map(x => x.segment))(new Intl.Segmenter()) : t => [...t];   // नेपाल and 👨‍👩‍👧 stay whole
function paintCodec() {
  let chars = letters(payload || "…");
  codec.dataset.size = chars.length > 90 ? "s" : chars.length > 40 ? "m" : "l";
  // words don't break: a word that won't fit starts on the next row
  const cols = getComputedStyle($(".cx-a", codec)).gridTemplateColumns.split(" ").length, out = [];
  chars.forEach((c, i) => {
    if (c !== " " && (i === 0 || chars[i - 1] === " ")) { let n = 1; while (i + n < chars.length && chars[i + n] !== " ") n++; const at = out.length % cols; if (at && n <= cols && at + n > cols) for (let k = at; k < cols; k++) out.push(""); }
    out.push(c);
  });
  chars = out;
  $(".cx-a", codec).innerHTML = chars.map(c => `<span>${c === " " ? "&nbsp;" : esc(c)}</span>`).join("");
  $(".cx-b", codec).innerHTML = chars.map(c => { const b = [...enc.encode(c)].map(x => hex(x)); return `<span${b.length > 1 ? ' class="multi"' : ""}>${b.join(" ")}</span>`; }).join("");
}
let codecW = 0; new ResizeObserver(() => { if (codec.offsetWidth !== codecW) { codecW = codec.offsetWidth; paintCodec(); } }).observe(codec);
const setCodec = v => { codec.style.setProperty("--x", v + "%"); codecX.value = v; codecX.setAttribute("aria-valuetext", v > 95 ? "all letters" : v < 5 ? "all bytes" : `${Math.round(v)}% letters`); };
let codecTouched = RM;
["input", "pointerdown"].forEach(t => codecX.addEventListener(t, () => { codecTouched = true; setCodec(Number(codecX.value)); }));
codecX.addEventListener("change", () => SND.play("tick"));
setCodec(RM ? 50 : 100);
new IntersectionObserver((es, io) => es.forEach(e => {   // it slides open once, to show that it moves
  if (!e.isIntersecting) return;
  io.disconnect(); if (codecTouched) return;
  const t0 = performance.now();
  (function go(t) { if (codecTouched) return; const k = Math.min(1, Math.max(0, (t - t0 - 500) / 1300)), q = 1 - (1 - k) ** 3; setCodec(100 - 52 * q); if (k < 1) requestAnimationFrame(go); })(t0);
}), {threshold: .7}).observe(codec);

input.addEventListener("input", () => {
  payload = input.value;
  try { localStorage.setItem(PKEY, payload); } catch (e) {}
  renderPayload();
});

/* ═════════ L7 hero ═════════ */
$$(".name .drop").forEach((w, wi) => {
  const txt = w.textContent; w.textContent = "";
  [...txt].forEach((c, i) => { const s = el("span", "ch"); s.textContent = c; s.style.setProperty("--i", i + wi * 6); w.appendChild(s); });
});
const npt = new Intl.DateTimeFormat("en-GB", {timeZone: "Asia/Kathmandu", hour: "2-digit", minute: "2-digit"});
const tickClock = () => { const t = npt.format(new Date()); $("#npt").textContent = t; const c = $("#pin-clock"); if (c) c.textContent = `${t} npt`; };

/* ═════════ contact links (hero + quick read) ═════════ */
const ICON = {
  mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18v12H3z M3 7l9 6 9-6"/></svg>',
  phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/></svg>',
  in: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 10v7 M8 7v.01 M12 17v-7 M12 13a3 3 0 0 1 6 0v4"/></svg>',
  gh: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 19c-4 1.5-4-2-6-2.5m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12 12 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/></svg>',
  cv: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2h8l4 4v16H6z M14 2v4h4 M12 10v7 M9 14l3 3 3-3"/></svg>',
};
const LINKS = [
  ["in", "linkedin", S.linkedin, true],
  ["gh", "github", S.github, true],
  ["mail", "email", "mailto:" + S.email, false],
  ["phone", S.phone, "tel:" + S.tel, false],
];
const linkHTML = (cls) => LINKS.map(([ic, label, href, ext]) =>
  `<a class="${cls}" href="${esc(href)}"${ext ? ' target="_blank" rel="noopener"' : ""}>${ICON[ic]}<span>${esc(label)}</span></a>`).join("")
  + `<a class="${cls} cv" href="${esc(S.cv)}" download>${ICON.cv}<span>cv (pdf)</span></a>`;
$("#hero-links").innerHTML = linkHTML("hl");
$("#bar-in").innerHTML = ICON.in; $("#bar-in").href = S.linkedin;
$("#bar-gh").innerHTML = ICON.gh; $("#bar-gh").href = S.github;

/* ═════════ the 30-second version ═════════ */
const qr = $("#qr"), P = S.profile;
const qrDates = s => { const a = ym(s.start), b = s.end ? ym(s.end) : null; return `${fmt(a)} – ${b ? fmt(b) : "now"}`; };
function buildQR() {
  $(".qr-body", qr).innerHTML = `
    <header class="qr-top">
      <div><p class="qr-k mono">the 30-second version</p><h2 id="qr-h">${esc(S.name)}</h2>
        <p class="qr-t">${esc(P.title)} · ${esc(P.location)}</p></div>
      <p class="qr-status"><i></i>${esc(P.status)}</p>
    </header>
    <p class="qr-sum"><b>${esc(P.now)}.</b> ${esc(P.summary)}</p>
    <div class="qr-links">${linkHTML("ql")}</div>
    <div class="qr-grid">
      <section><h3>experience</h3><ol class="qr-exp">${S.sessions.map(s => `<li><b>${esc(s.role)}</b><span>${esc(s.org)} · ${qrDates(s)}</span><em>${esc(s.points[0])}</em></li>`).join("")}</ol></section>
      <section><h3>projects</h3><ol class="qr-exp">${S.projects.slice(0, 4).map(p => `<li><b><a href="${esc(p.id)}/">${esc(p.title)}</a></b><span>${esc(p.when)}</span><em>${esc(p.summary)}</em></li>`).join("")}</ol></section>
      <section class="qr-wide"><h3>skills</h3><dl class="qr-skills">${P.skills.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl></section>
      <section class="qr-wide"><h3>education &amp; training</h3><p>${esc(P.education)}</p><p>${esc(P.training)}</p></section>
    </div>
    <p class="qr-foot mono">rather take the scenic route? close this and scroll down the stack ↓</p>`;
}
function openQR() {
  if (!qr.dataset.built) { buildQR(); qr.dataset.built = 1; }
  if (qr.showModal) qr.showModal(); else qr.setAttribute("open", "");
  SND.play("encap");
}
addEventListener("beforeprint", () => { if (!qr.dataset.built) { buildQR(); qr.dataset.built = 1; } });   // paper gets the short version
$$("[data-qr]").forEach(b => b.addEventListener("click", e => { e.preventDefault(); openQR(); }));
$(".qr-x", qr).addEventListener("click", () => qr.close());
qr.addEventListener("click", e => { if (e.target === qr) qr.close(); });

/* ═════════ L6 whoami ═════════ */
const dl = $("#whoami");
S.whoami.forEach(([k, v]) => { dl.appendChild(el("dt", "", esc(k))); dl.appendChild(el("dd", "", esc(v))); });

/* ═════════ L5 sessions ═════════ */
const ym = s => { const [y, m] = s.split("-").map(Number); return new Date(y, m - 1, 1); };
const MON = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const fmt = d => `${MON[d.getMonth()]} ${d.getFullYear()}`;
const months = (a, b) => (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth() + 1;
const sessUl = $("#sessions");
{ // a timeline to scale: each bar is as long as the job was. the open one runs off the page
  const list = S.sessions.map(s => ({...s, a: ym(s.start), b: s.end ? ym(s.end) : new Date()})).sort((x, y) => x.a - y.a);
  const first = list[0].a, now = new Date(), span = months(first, now);
  const at = d => (months(first, d) - 1) / span * 100;
  const ticks = [`<span style="left:0">${fmt(first)}</span>`];
  for (let y = first.getFullYear() + 1; y <= now.getFullYear(); y++) ticks.push(`<span style="left:${at(new Date(y, 0, 1)).toFixed(2)}%">${y}</span>`);
  sessUl.before(el("div", "axis mono", ticks.join("")));
  $(".axis").setAttribute("aria-hidden", "true");
  list.reverse().forEach(s => {   // newest first
    const n = Math.max(1, months(s.a, s.b)), from = at(s.a), to = s.end ? at(s.b) + 100 / span : 100;
    const li = el("li", "job rv" + (s.end ? "" : " open") + (from > 50 ? " flip" : ""));
    li.style.cssText = `--from:${from.toFixed(2)}%;--len:${(to - from).toFixed(2)}%;--to:${to.toFixed(2)}%`;
    li.innerHTML = `<div class="bar"><span class="mono">${n} month${n === 1 ? "" : "s"}${s.end ? "" : " and counting"}</span></div>
      <details open><summary><span class="s-org">${esc(s.org)}</span><span class="s-role">${esc(s.role)}</span>
        <span class="s-when mono">${fmt(s.a)} → ${s.end ? fmt(s.b) : "now"} · <b class="s-state ${s.end ? "closed" : "open"}">${s.end ? "closed" : "ESTABLISHED"}</b></span></summary>
        <ul class="s-body">${s.points.map(x => `<li>${esc(x)}</li>`).join("")}</ul></details>`;
    li.querySelector("summary").addEventListener("click", () => SND.play("tick"));
    sessUl.appendChild(li);
  });
}

/* ═════════ L4 segments ═════════ */
const segWrap = $("#segments");
$("#seg-stat").textContent = `${S.projects.length} segment${S.projects.length === 1 ? "" : "s"} sent · ${S.projects.length} acked · 0 retransmits`;
/* what each panel shows behind its words. all of it comes from the project itself */
const ART = {
  luminet: `<svg class="art" viewBox="0 0 560 250" aria-hidden="true"><g class="ln">
      <path d="M150,112 H230 L290,46 H372"/><path d="M150,125 H372"/><path d="M150,138 H230 L290,204 H372"/></g>
      <g class="bx"><rect x="10" y="66" width="140" height="118" rx="4"/><path d="M10,92 H150"/><circle cx="24" cy="79" r="3.5"/><circle cx="37" cy="79" r="3.5"/><rect class="on" x="26" y="108" width="62" height="12"/><rect x="26" y="130" width="108" height="12"/><rect x="26" y="152" width="84" height="12"/></g>
      <g class="bx"><rect x="372" y="22" width="176" height="48" rx="4"/><rect x="372" y="101" width="176" height="48" rx="4"/><rect x="372" y="180" width="176" height="48" rx="4"/></g>
      <g class="tx"><text x="392" y="53">cisco</text><text x="392" y="132">arista</text><text x="392" y="211">mikrotik</text></g>
      <g class="pk"><circle r="7"><animateMotion dur="2.6s" repeatCount="indefinite" path="M150,112 H230 L290,46 H372"/></circle><circle r="7"><animateMotion dur="2.6s" begin=".5s" repeatCount="indefinite" path="M150,125 H372"/></circle><circle r="7"><animateMotion dur="2.6s" begin="1s" repeatCount="indefinite" path="M150,138 H230 L290,204 H372"/></circle></g></svg>`,
  "memory-forensics": `<p class="art hexart mono" aria-hidden="true">${"00 1f 8b 00 c3 90 90 e8 00 00 41 b9 04 00 00 ff d5 48 31 c9 ".repeat(6)}</p><p class="art who mz" aria-hidden="true">4d 5a</p>`,
  "arp-spoofing": `<p class="art who" aria-hidden="true">who has <br>10.0.10.1?</p>`,
};
const SLOT = ["one", "two", "three"];
let ackTotal = 1;
segWrap.dataset.n = Math.min(3, S.projects.length);
S.projects.slice(0, 3).forEach((p, i) => {   // the first three get a panel, all of them are on the shelf
  const seq = ackTotal; ackTotal += p.len;
  const d = el("article", `seg rv ${SLOT[i] || "more"}`);
  d.innerHTML = `${ART[p.id] || `<p class="art who" aria-hidden="true">vol. ${i + 1}</p>`}
    <p class="seg-hdr mono">seq ${seq} · len ${p.len} · ${esc(p.when)}</p>
    <h3>${esc(p.title)}</h3>
    <p>${esc(p.summary)}</p>
    <p class="tools mono">${p.tags.slice(0, 5).map(esc).join(" / ")}</p>
    <p class="seg-go"><a class="case" href="${p.id}/">read the whole story<span class="sr"> of ${esc(p.title)}</span> <span aria-hidden="true">→</span></a>
    ${p.log.length ? `<button class="replay" type="button" aria-expanded="false" aria-controls="term-${p.id}">▸ replay capture</button>` : ""}</p>
    <div class="term" id="term-${p.id}"><div class="term-bar"><i></i><i></i><i></i><span>${esc(p.id)} · example output</span></div><pre></pre></div>`;
  const btn = d.querySelector(".replay"), term = d.querySelector(".term"), pre = term.querySelector("pre");
  let run = 0;
  if (btn) btn.addEventListener("click", async () => {
    const open = btn.getAttribute("aria-expanded") !== "true";
    btn.setAttribute("aria-expanded", open); term.classList.toggle("open", open);
    btn.textContent = open ? "■ stop capture" : "▸ replay capture";
    SND.play("tick");
    const me = ++run;
    if (!open) return;
    pre.textContent = "";
    for (const [k, line] of p.log) {
      if (me !== run) return;
      const row = el("div", k === "cmd" ? "cmd" : k);
      pre.appendChild(row);
      if (k === "cmd" && !RM) {
        const cursor = el("span", "cur"); row.appendChild(cursor);
        for (const ch of line) { if (me !== run) return; cursor.before(ch); await sleep(18 + Math.random() * 26); }
        cursor.remove(); await sleep(260);
      } else { row.textContent = line; if (!RM) await sleep(90); }
    }
    btn.textContent = "× close capture";
  });
  segWrap.appendChild(d);
});

/* ═════════ L3 routing table ═════════ */
const rib = $("#rib"), ribOut = $("#rib-out"), sugg = $("#rib-sugg");
const words = new Set();
const CODE = {C: "connected, what i do at secureiq now", O: "learned via ospf, on the job", A: "via luminet, automation", S: "static, from labs & projects"};
const LINES = [["C", "connected", "what i do at secureiq now"], ["O", "ospf", "learned on the job"], ["A", "automation", "what luminet runs on"], ["S", "static", "labs & projects"]];
const stops = [];   // same order as S.routes
LINES.forEach(([code, name, sub]) => {
  const g = el("section", "ml rv", `<h3><b>${code}</b> ${name}<small>${sub}</small></h3>`), ol = el("ol");
  g.style.setProperty("--lc", `var(--m${code})`); g.dataset.code = code;
  S.routes.forEach(([c, pfx, via], i) => {
    if (c !== code) return;
    const [zone, station] = pfx.split("/");
    const li = el("li", "rt", `<button type="button"><i aria-hidden="true"></i><span class="pfx"><small>${esc(zone)}/</small>${esc(station)}</span></button><span class="via">${esc(via)}</span>`);
    li.dataset.s = `${pfx} ${via}`.toLowerCase();
    li.firstChild.addEventListener("click", () => { ribIn.value = station; lookup(station); });
    ol.appendChild(li); stops[i] = li;
    via.split(/[,:+()]| vs /).map(w => w.trim()).filter(w => w && w.length < 24).forEach(w => words.add(w));
  });
  g.appendChild(ol); rib.appendChild(g);
});
/* a packet leaves "you", takes the right line and stops at the skill */
let ride;
function travel(li) {
  const pk = $(".map-pkt", rib), m = rib.getBoundingClientRect(), hub = $(".map-you", rib).getBoundingClientRect(), dot = $("i", li).getBoundingClientRect(), grp = li.closest(".ml").getBoundingClientRect();
  const X = dot.left + dot.width / 2 - m.left, Y = dot.top + dot.height / 2 - m.top, hx = hub.left + hub.width / 2 - m.left, hy = hub.top + hub.height / 2 - m.top;
  const wide = innerWidth > 1000, w = grp.left - m.left, pts = wide ? [[hx, hy], [w * .3, hy], [w * .7, Y], [X, Y]] : [[X, hy], [X, Y]];
  const d = [0]; for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  if (ride) ride.cancel();
  pk.style.setProperty("--lc", getComputedStyle(li).getPropertyValue("--lc"));
  ride = pk.animate(pts.map(([x, y], i) => ({transform: `translate(${x}px,${y}px)`, opacity: 1, offset: d[i] / d.at(-1) || 0})), {duration: RM ? 1 : 750, easing: "cubic-bezier(.5,.1,.3,1)", fill: "forwards"});
  ride.onfinish = () => { li.classList.remove("ping"); void li.offsetWidth; li.classList.add("ping"); };
}
words.forEach(w => { const o = document.createElement("option"); o.value = w; sugg.appendChild(o); });
function lookup(q) {
  q = q.trim().toLowerCase();
  const rows = stops;
  rows.forEach(r => r.classList.remove("hit"));
  if (!q) { rib.classList.remove("q"); if (ride) ride.cancel(); ribOut.textContent = `${S.routes.length} routes in the table`; return; }
  rib.classList.add("q");
  const hits = rows.filter(r => r.dataset.s.includes(q));
  hits.forEach(r => r.classList.add("hit"));
  if (!hits.length) { if (ride) ride.cancel(); ribOut.innerHTML = `% <b>${esc(q)}</b>: network unreachable. not in the table <i>yet</i>.`; SND.play("decap"); return; }
  const best = hits[0], i = rows.indexOf(best), [code, pfx, , ifc] = S.routes[i];
  ribOut.innerHTML = `<b>${esc(q)}</b> → ${esc(pfx)} dev ${esc(ifc)} · ${CODE[code]}${hits.length > 1 ? ` · ${hits.length} matching routes` : ""}`;
  SND.play("port"); travel(best);
  if (!isInView(best)) best.scrollIntoView({block: "nearest", behavior: RM ? "auto" : "smooth"});
}
const isInView = n => { const r = n.getBoundingClientRect(); return r.top > 80 && r.bottom < innerHeight - 40; };
const ribIn = $("#rib-in");
lookup("");
$("#rib-q").addEventListener("submit", e => { e.preventDefault(); lookup(ribIn.value); });
ribIn.addEventListener("input", () => lookup(ribIn.value));
$$(".rib-try button").forEach(b => b.addEventListener("click", () => { ribIn.value = b.textContent; lookup(b.textContent); }));

/* ═════════ L2 switch ═════════ */
const byPort = new Map(S.neighbors.map(n => [String(n.port), n]));
const portsEl = $("#ports"), sfpEl = $("#sfps"), lldp = $("#lldp");
function mkPort(label, sfp) {
  const n = byPort.get(String(label));
  const p = el(n ? "button" : "span", "port" + (n ? " lit" : "") + (sfp ? " sfp" : ""));
  p.innerHTML = `<span class="led"></span><span class="pn">${sfp ? "Te1/" + String(label).slice(1) : label}</span>`;
  if (n) {
    p.type = "button";
    p.setAttribute("aria-label", `port ${sfp ? "Te1/" + String(label).slice(1) : label}: ${n.id}`);
    p.style.setProperty("--b", (0.7 + Math.random() * 1.2).toFixed(2) + "s");
    const show = (sound) => { selectPort(p, n, label, sfp); if (sound) SND.play("port"); };
    p.addEventListener("focus", () => show(false));
    p.addEventListener("click", () => show(true));
  }
  return p;
}
let curPort;
function selectPort(p, n, label, sfp) {
  $$(".port.sel").forEach(x => x.classList.remove("sel"));
  p.classList.add("sel"); curPort = p;
  const ifname = sfp ? `Te1/${String(label).slice(1)}` : `Gi0/${label}`;
  lldp.innerHTML = `<i class="jack" aria-hidden="true"></i><p class="mono">${ifname} · ${esc(n.cap.replace(/^\w+ /, "").replace(/[()]/g, ""))}</p><h3>${esc(n.id)}</h3><p>${esc(n.info)}</p>`;
  drawCable(true);
}
/* the patch cable from the chosen port down to the card */
const rack = $("#rack"), cable = $("#cable");
function drawCable(plug) {
  if (!curPort) return;
  const r = rack.getBoundingClientRect(), a = curPort.getBoundingClientRect(), b = $(".jack", lldp).getBoundingClientRect();
  if (!r.width) return;
  const x1 = a.left + a.width / 2 - r.left, y1 = a.bottom - r.top - 6, x2 = b.left + b.width / 2 - r.left, y2 = b.top - r.top + 6, k = Math.max(60, (y2 - y1) * .75);
  cable.setAttribute("viewBox", `0 0 ${r.width} ${r.height}`);
  $$("path", cable).forEach(c => {
    c.setAttribute("d", `M${x1},${y1} C${x1},${y1 + k} ${x2},${y2 - k} ${x2},${y2}`);
    if (plug && !RM) { const L = c.getTotalLength(); c.animate([{strokeDasharray: L, strokeDashoffset: L}, {strokeDasharray: L, strokeDashoffset: 0}], {duration: 420, easing: "cubic-bezier(.4,0,.2,1)"}); }
  });
}
new ResizeObserver(() => drawCable()).observe(rack);
for (let i = 1; i <= 24; i++) portsEl.appendChild(mkPort(i));
["T1", "T2", "T3", "T4"].forEach(t => sfpEl.appendChild(mkPort(t, true)));
const firstLit = $$(".port.lit", portsEl).find(p => p.getAttribute("aria-label").startsWith("port 1:")) || $(".port.lit");
if (firstLit) firstLit.dispatchEvent(new Event("focus"));

/* ═════════ L1 pins + transmit ═════════ */
const PINS = [
  [1, "#e8834a", true, "email", `<a class="v" href="mailto:${esc(S.email)}">${esc(S.email)}</a>`],
  [2, "#e8834a", false, "phone", `<a class="v" href="tel:${esc(S.tel)}">${esc(S.phone)}</a>`],
  [3, "#3ba776", true, "linkedin", `<a class="v" href="${esc(S.linkedin)}" target="_blank" rel="noopener">${esc(S.linkedin.replace(/^https?:\/\/(www\.)?linkedin\.com\//, "").replace(/\/$/, ""))}</a>`],
  [4, "#3d6fe0", false, "github", `<a class="v" href="${esc(S.github)}" target="_blank" rel="noopener">${esc(S.github.replace(/^https?:\/\//, ""))}</a>`],
  [5, "#3d6fe0", true, "résumé", `<a class="v" href="${esc(S.cv)}" download>download cv (pdf)</a>`],
  [6, "#3ba776", false, "location", `<span class="v">kathmandu, nepal · <span id="pin-clock">--:-- npt</span></span>`],
  [7, "#8a5a3b", true, "status", `<span class="v">${esc(S.profile.status)}</span>`],
  [8, "#8a5a3b", false, "spare", `<span class="v">linus the cat</span>`],
];
const pins = $("#pins");
PINS.forEach(([n, c, striped, k, v]) => {
  const li = el("li");
  li.innerHTML = `<span class="n">${n}</span><span class="w${striped ? " st" : ""}" style="--w:${c}"></span><span class="k">${k}</span>${v}`;
  pins.appendChild(li);
});
/* transmit: every wrapping bursts off, outermost first, and only your message is left. then your mail app */
const finale = $("#finale");
let mailT, endT;
const endFinale = () => { clearTimeout(endT); finale.classList.remove("on"); };
let busyTill = 0;
$("#transmit").addEventListener("click", () => {
  if (Date.now() < busyTill) return; busyTill = Date.now() + 4300;
  const body = `${payload.trim() || "hi krish"}\n\n(sent from down the stack · crc32 0x${hex(crc32(enc.encode(payload)), 8)})`;
  const href = `mailto:${S.email}?subject=${encodeURIComponent("a packet from your site")}&body=${encodeURIComponent(body)}`;
  const mail = () => { clearTimeout(mailT); mailT = 0; location.href = href; };
  SND.play("transmit"); setTimeout(() => SND.play("cheer"), 650);
  $("#tx-note").firstChild.textContent = "your mail app should open now. press send there. if it doesn't, just call: ";
  finale.innerHTML = `<div class="fin-msg"><b aria-hidden="true">ドン!</b><p></p><span class="mono">over to your mail app →</span></div>` + (RM ? "" : [7, 6, 5, 4, 3, 2].map((l, i) => `<i style="--c:var(--c${l});--d:${(5 - i) * 110 + 160}ms;--k:${l % 2 ? 1 : -1}"><b>${l}</b></i>`).join(""));
  const msg = payload.trim() || "hi krish", p = $("p", finale);
  p.textContent = msg; p.style.fontSize = fit(msg);
  finale.classList.add("on");
  clearTimeout(endT); clearTimeout(mailT);
  mailT = setTimeout(mail, RM ? 500 : 1500);
  endT = setTimeout(endFinale, 4200);
  finale.onclick = () => { if (mailT) mail(); endFinale(); };
});
addEventListener("keydown", e => { if (e.key === "Escape" && finale.classList.contains("on")) { clearTimeout(mailT); mailT = 0; busyTill = 0; endFinale(); } });   // escape means don't

/* ═════════ from one layer to the next ═════════
   after the cover your message is folded into an envelope, once, in full view. the envelope shrinks into a small packet.
   the other five borders are cuts: one slanted manga panel each, with its own bit of action. the packet flies through
   every one of them, comes out with one more wrapping, and lands on the wire in L1. it is all a function of scroll. */
const NAMES = {6: "presentation", 5: "session", 4: "transport", 3: "network", 2: "data link", 1: "physical"};
const fit = t => { const n = [...t].length; return n <= 12 ? "clamp(44px,10vw,170px)" : n <= 28 ? "clamp(34px,6.4vw,112px)" : n <= 64 ? "clamp(28px,4.4vw,76px)" : "clamp(21px,2.9vw,50px)"; };
const fitIn = t => { const n = [...t].length; return n <= 12 ? "13cqw" : n <= 28 ? "8.4cqw" : n <= 64 ? "5.6cqw" : n <= 100 ? "4cqw" : "3cqw"; };
const clamp01 = v => Math.max(0, Math.min(1, v)), soft = v => v * v * (3 - 2 * v), mix = (a, b, k) => a + (b - a) * k;

/* the one fold */
const seam = el("div", "seam", `<a class="seam-stage" href="#l6"><span class="env">
    <span class="letter"><span class="letter-msg"></span></span>
    <svg class="flaps" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${"<polygon/>".repeat(4)}</svg>
    <span class="stampcard"><b>7</b><span class="mono"><i>data</i><em></em></span></span></span></a>`);
$("#l7").after(seam);
const seamLink = $("a", seam), env = $(".env", seam), flaps = $$("polygon", seam), stamp = $(".stampcard", seam);
const FLAP = {   // each flap as a triangle from its edge, f = how far it has folded in
  t: f => `0,0 100,0 50,${56 * f}`, b: f => `0,100 100,100 50,${100 - 56 * f}`, l: f => `0,0 0,100 ${51 * f},50`, r: f => `100,0 100,100 ${100 - 51 * f},50`,
};
let folded = -1, slapped = false;
function fold(p, cx, cy) {   // 0 → .63 fold and stamp, .72 → 1 shrink into the packet
  if (Math.abs(p - folded) < .0005 && (p <= .72 || p >= 1)) return;
  folded = p;
  [..."lrtb"].forEach((side, i) => { flaps[i].setAttribute("points", FLAP[side](mix(.16, 1, soft(clamp01((p - .1 - i * .07) / .26))))); flaps[i].setAttribute("class", "f-" + side); });
  const k = clamp01((p - .56) / .07), z = soft(clamp01((p - .72) / .28));
  stamp.style.opacity = k ? 1 : 0; stamp.style.transform = `translate(-50%,-50%) rotate(${-8 + (1 - k) * 14}deg) scale(${1 + (1 - k) * .8})`;
  if (k === 1 && !slapped) { slapped = true; if (primed) SND.play("slap"); } else if (k < .5) slapped = false;
  seam.classList.toggle("gone", p >= 1);
  const d = z ? dock() : 0;
  env.style.transform = z ? `translate(-50%,-50%) translate(${(d.x - cx) * z}px,${(d.y - cy) * z}px) rotate(${-1.2 + Math.sin(z * Math.PI) * -9}deg) scale(${mix(1, 58 / env.offsetWidth, z)})` : "";
}

/* the five cuts */
const stupa = $(".stupa").outerHTML.replace(/ filter="[^"]*"/, "");
const shuriken = '<svg class="dd" viewBox="-50 -50 100 100" aria-hidden="true"><use href="#d-shuriken" x="-50" y="-50" width="100" height="100"/></svg>';
let seq = 1; const seqs = S.projects.map(p => { const n = seq; seq += p.len; return n; });
const SCENE = {
  6: `<span class="say a">you still there?</span><i class="spot"></i><span class="say b">still here.</span>`,
  5: seqs.slice(0, 3).map((n, i) => `<span class="slice s${i}"><b>${i + 1}</b><small class="mono">seq ${n}</small></span>`).join("") + `<i class="spot"></i><span class="star">${shuriken}</span>`,
  4: `<svg class="hop" viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M0,150 C180,20 300,190 480,110 S760,30 1000,96"/></svg><i class="spot"></i>${stupa}<span class="hanko"><b>kathmandu</b><small class="mono">27.7172°N 85.3240°E</small></span>`,
  3: `<span class="jaw l"><b>header</b><small class="mono">who it's from, who it's for</small></span><i class="spot"></i><span class="jaw r"><b>checksum</b><small class="mono" id="cut-crc"></small></span>`,
  2: `<i class="spot"></i><span class="tiles mono"></span>`,
};
const cuts = [6, 5, 4, 3, 2].map(l => {
  const cut = el("div", `crossing crossing-${l}`, `<span class="band" aria-hidden="true"><span class="ink-in">${SCENE[l]}</span></span><a class="crossing-go" href="#l${l - 1}" aria-label="next layer: L${l - 1} ${NAMES[l - 1]}"></a>`);
  cut.dataset.l = l;
  cut.style.cssText = `--c:var(--c${l});--bg:var(--bg${l});--next:var(--bg${l - 1})`;
  $(`#l${l}`).after(cut);
  return {l, cut, spot: $(".spot", cut), p: -1};
});
[seamLink, ...$$(".crossing-go")].forEach(a => a.addEventListener("click", () => SND.play("tick")));
const TILES = 96, tiles = $(".crossing-2 .tiles");
for (let i = 0; i < TILES; i++) { const t = el("i"), a = Math.abs(Math.sin(i * 127.1) * 43758.5) % 1, b = Math.abs(Math.sin(i * 311.7) * 9631.3) % 1; t.style.cssText = `--a:${a.toFixed(2)};--b:${(b * 2 - 1).toFixed(2)};--w:${(.25 + a * .5 - Math.floor(i / 24) * .08).toFixed(2)}`; tiles.appendChild(t); }

function paintSeams(text) {
  const bytes = enc.encode(payload), msg = $(".letter-msg", seam);
  msg.textContent = text; msg.style.fontSize = fitIn(text);
  $("em", stamp).textContent = `${bytes.length} bytes, typed by you`;
  seamLink.setAttribute("aria-label", `next layer: L6 presentation. your message: ${text}`);
  $("#cut-crc").textContent = `crc32 0x${hex(crc32(bytes), 8)}`;
  const bits = [...(bytes.length ? bytes : [0])].map(b => b.toString(2).padStart(8, "0")).join("");
  [...tiles.children].forEach((t, i) => { t.textContent = bits[i % bits.length]; });   // the real first bits of your message
}

/* the packet: rides in the rail between borders. on small screens it only shows up for the cuts */
const pkt = el("a", "pkt", `<span class="pkt-in"><svg viewBox="0 0 58 36" aria-hidden="true"><path d="M1.5,1.5H56.5V34.5H1.5Z M1.5,1.5L29,20L56.5,1.5 M1.5,34.5L22,15.500 M56.5,34.5L36,15.500"/></svg></span><span class="pkt-go mono">send it ↓</span>`);
pkt.href = "#tx-msg"; pkt.setAttribute("aria-label", "your packet. skip to sending it");
const wide = () => innerWidth > 900 && innerHeight > 620;
const dock = () => wide() ? {x: 72, y: innerHeight - 84} : {x: innerWidth + 70, y: innerHeight + 60};
const wire = $(".wire"), landing = $(".wire-parcel");
let rings = -1;
function setRings(n) {
  if (n === rings) return;
  const up = n > rings && rings >= 0; rings = n;
  const sh = []; for (let k = 1; k <= n; k++) sh.push(`0 0 0 ${k * 5 - 1}px var(--c${7 - k})`, `0 0 0 ${k * 5}px var(--ink)`);
  $(".pkt-in", pkt).style.boxShadow = sh.join(",") || "none";
  if (up && !RM) { pkt.firstChild.animate([{scale: 1.35, rotate: "-9deg"}, {scale: .92, rotate: "3deg"}, {scale: 1, rotate: "0deg"}], {duration: 380, easing: "cubic-bezier(.2,.9,.3,1)"}); if (primed) SND.play("tick"); }
}
function flow() {
  const vh = innerHeight, sr = seam.getBoundingClientRect(), d = dock(), cy = sr.top + sr.height / 2;
  fold(clamp01((.92 - cy / vh) / .72), sr.width / 2, cy);
  const big = wide(); let {x, y} = d, on = folded >= 1, n = 0, tilt = 0;
  for (const c of cuts) {
    const r = c.cut.getBoundingClientRect(), m = (r.top + r.height / 2) / vh;
    if (m < .52) n++;
    if (r.top > vh * 1.2 || r.bottom < -vh * .2) continue;
    const p = clamp01((1.02 - m) / .6); if (Math.abs(p - c.p) > .001) { c.p = p; c.cut.style.setProperty("--p", p.toFixed(3)); }
    // it only ever travels inside the panel or down the rail, never across what you are reading
    const s = c.spot.getBoundingClientRect(), wx = soft(clamp01((.92 - m) / .24)) * soft(clamp01((m - .2) / .18)), back = big ? soft(clamp01((.2 - m) / .2)) : 0;
    if (m > 0 && s.top < d.y) { x = mix(d.x, s.left, wx); y = mix(s.top + Math.sin(wx * Math.PI) * r.height * .3, d.y, back); tilt = Math.sin(wx * Math.PI) * (m > .5 ? 14 : -14); }
  }
  const lr = landing.getBoundingClientRect(), lm = (lr.top + lr.height / 2) / vh, ly = lr.top + lr.height / 2, lw = soft(clamp01((.9 - lm) / .22));
  if (ly < d.y) { x = mix(d.x, lr.left + lr.width / 2, lw); y = ly; tilt = Math.sin(lw * Math.PI) * 10; }
  wire.classList.toggle("landed", lw >= 1); if (lw >= 1) on = false;
  setRings(n);
  pkt.classList.toggle("on", on); pkt.classList.toggle("docked", on && wide() && Math.hypot(x - d.x, y - d.y) < 4);
  pkt.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${tilt.toFixed(1)}deg)${big ? "" : " scale(.72)"}`;
}
if (RM) { cuts.forEach(c => c.cut.style.setProperty("--p", 1)); fold(.12); stamp.style.opacity = 1; stamp.style.transform = "translate(-50%,-50%) rotate(-8deg)"; wire.classList.add("landed"); }
else {
  document.body.appendChild(pkt);
  let raf = 0; const ask = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; flow(); }); };
  addEventListener("scroll", ask, {passive: true}); new ResizeObserver(ask).observe(document.body); addEventListener("resize", () => { folded = -1; ask(); }); ask();
}

/* ═════════ layer tracking & encapsulation ═════════ */
const layers = $$(".layer");
const colors = {7: "--c7", 6: "--c6", 5: "--c5", 4: "--c4", 3: "--c3", 2: "--c2", 1: "--c1"};
function setLayer(l, quiet) {
  if (l === cur && primed) return;
  const prev = cur; cur = l; primed = true;
  const sec = $(`#l${l}`);
  document.body.dataset.tone = sec.dataset.tone;
  document.documentElement.style.setProperty("--cur", `var(${colors[l]})`);
  $$(".lnav a").forEach(a => a.classList.toggle("on", Number(a.dataset.l) === l));
  if (!quiet) SND.play(l < prev ? (l === 1 ? "arrive" : "step" + l) : "back");   // a climbing chime per layer
}
const onLine = new Set();
const layerIO = new IntersectionObserver(es => {
  es.forEach(e => { if (e.isIntersecting) onLine.add(e.target); else onLine.delete(e.target); });
  const ls = [...onLine].map(n => Number(n.dataset.l)); if (ls.length) setLayer(Math.min(...ls));   // two can touch the line at once: the lower one wins
}, {rootMargin: "-48% 0px -51% 0px"});
layers.forEach(s => layerIO.observe(s));
cuts.forEach(c => layerIO.observe(c.cut));   // on a border you are still on the upper layer

/* audio depth follows scroll */
function onScroll() {
  const max = document.documentElement.scrollHeight - innerHeight;
  SND.setDepth(max > 0 ? scrollY / max : 0);
}
addEventListener("scroll", onScroll, {passive: true});

/* reveals */
const rvIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); rvIO.unobserve(e.target); } }), {threshold: .12});
$$(".rv").forEach(n => rvIO.observe(n));

/* ═════════ sound ui ═════════ */
const sndBtns = [$("#snd"), $("#snd-cta")];
function paintSound(on) {
  document.body.classList.toggle("sound-on", on);
  sndBtns.forEach(b => b.setAttribute("aria-pressed", on));
  $("#snd .lbl").textContent = on ? "sound on" : "sound off";
  $("#snd-cta .lbl").textContent = on ? "sound is on" : "turn on sound";
}
SND.onChange(paintSound);
sndBtns.forEach(b => b.addEventListener("click", () => { SND.toggle().then(() => { onScroll(); if (SND.on) SND.play("encap"); }); }));
if (SND.wanted()) {
  // they had sound on last time; browsers still need one gesture before audio can start
  $("#snd .lbl").textContent = "tap to resume ♪";
  const resume = e => {
    if (e.target.closest && e.target.closest("#snd, #snd-cta")) return;
    removeEventListener("pointerdown", resume); removeEventListener("keydown", resume);
    if (!SND.on) SND.enable().then(onScroll);
  };
  addEventListener("pointerdown", resume); addEventListener("keydown", resume);
}

/* ═════════ keyboard ═════════ */
addEventListener("keydown", e => {
  if (qr.open || e.target.closest("input, textarea") || e.metaKey || e.ctrlKey || e.altKey) return;
  if (/^[1-7]$/.test(e.key)) { $(`#l${e.key}`).scrollIntoView({behavior: RM ? "auto" : "smooth"}); }
  else if (e.key.toLowerCase() === "s") { SND.toggle().then(onScroll); }
  else if (e.key.toLowerCase() === "q") { openQR(); }
});

/* ═════════ go ═════════ */
$("#yr").textContent = new Date().getFullYear();
tickClock(); setInterval(tickClock, 15000);
renderPayload();
setLayer(7, true);
console.log("%c down the stack %c\n  /\\_/\\\n ( o.o )  linus says: try typing in the payload box, then scroll.\n  > ^ <", "background:#ff5a1f;color:#111;font-weight:700;padding:2px 6px", "color:#e8a317;font-family:monospace");
})();
