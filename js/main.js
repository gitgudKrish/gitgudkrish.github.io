/* ─────────────────────────────────────────────────────────────
   down the stack: behaviour
   content comes from js/content.js, sound from js/sound.js
   ───────────────────────────────────────────────────────────── */
(() => {
"use strict";
const S = window.SITE, SND = window.Sound;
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
const b64 = bytes => { let s = ""; bytes.forEach(b => { s += String.fromCharCode(b); }); return btoa(s); };

/* ═════════ payload ═════════ */
const PKEY = "stack-payload";
const input = $("#payload");
let payload = "";
try { payload = localStorage.getItem(PKEY) || S.defaultPayload; } catch (e) { payload = S.defaultPayload; }
input.value = payload;
const sessId = hex(Math.floor(Math.random() * 0xffff), 4);
$("#pk-sess").textContent = `id 0x${sessId} · established`;

function renderPayload() {
  const text = payload.trim() || "(empty payload)";
  const bytes = enc.encode(payload);
  const n = bytes.length;
  $("#payload-n").textContent = `${n} B`;
  $("#pk-bytes").textContent = `${n} B`;
  $("#tx-bytes").textContent = `${n} byte${n === 1 ? "" : "s"}`;
  $("#tx-msg").textContent = text;
  $("#pk-tcp").textContent = `51515 → 443 · seq 1 · len ${n} · psh ack`;
  $("#pk-fcs").textContent = `crc32 0x${hex(crc32(bytes), 8)}`;
  paintPayloadBox();
  // l6 hex grid + base64
  const grid = $("#hexgrid"); grid.textContent = "";
  const chars = [...payload];
  let bi = 0;
  chars.forEach(ch => {
    const cb = enc.encode(ch);
    cb.forEach(b => { const s = el("span"); s.textContent = hex(b); s.dataset.ch = ch === " " ? "␠" : ch; s.style.animationDelay = `${Math.min(bi++ * 12, 600)}ms`; grid.appendChild(s); });
  });
  if (!n) grid.appendChild(el("span", "", "··"));
  $("#b64").textContent = n ? b64(bytes) : "(nothing yet)";
  // bits on the wire
  const bits = [...bytes].map(b => b.toString(2).padStart(8, "0")).join(" ") || "00000000";
  const strip = (bits + "   ·   ").repeat(Math.max(2, Math.ceil(160 / bits.length)));
  $("#pk-bits").textContent = strip + strip;
  $("#wire-bits").textContent = strip + strip;
  updateMobile();
}
function paintPayloadBox() {
  const box = $("#pk-payload"), encoded = cur <= 6;
  box.classList.toggle("enc", encoded);
  box.textContent = encoded ? [...enc.encode(payload)].map(b => hex(b)).join(" ") || "··" : (payload || "…");
}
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
const ua = navigator.userAgent;
const browser = /Edg\//.test(ua) ? "edge" : /Firefox\//.test(ua) ? "firefox" : /Chrome\//.test(ua) ? "chrome" : /Safari\//.test(ua) ? "safari" : "your browser";
const localT = new Date().toLocaleTimeString([], {hour: "2-digit", minute: "2-digit"});
const host = /^(localhost|127\.|$)/.test(location.hostname) ? "krish.sh" : location.hostname;
$("#req").innerHTML = `GET / HTTP/1.1 · host: ${esc(host)} · user-agent: <b>${esc(browser)}</b> · your time: <b>${esc(localT)}</b>`;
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
      <section><h3>experience</h3><ol class="qr-exp">${S.sessions.map(s => `<li><b>${esc(s.role)}</b><span>${esc(s.org)} · ${qrDates(s)}</span></li>`).join("")}</ol></section>
      <section><h3>projects</h3><ol class="qr-exp">${S.projects.map(p => `<li><b>${esc(p.title)}</b><span>${esc(p.when)} · ${esc(p.tags.slice(0, 3).join(", "))}</span></li>`).join("")}</ol></section>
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
S.sessions.forEach((s, i) => {
  const a = ym(s.start), b = s.end ? ym(s.end) : new Date(), n = Math.max(1, months(a, b));
  const li = el("li", "rv");
  li.innerHTML = `<details${i === 0 ? " open" : ""}><summary>
      <span class="s-state ${s.end ? "closed" : "open"}">${s.end ? "CLOSED · FIN" : "ESTABLISHED"}</span>
      <span><span class="s-org">${esc(s.org)}</span><span class="s-role">${esc(s.role)}</span></span>
      <span class="s-when"><b>${fmt(a)} → ${s.end ? fmt(b) : "now"}</b>${s.end ? "held" : "open"} ${n} month${n === 1 ? "" : "s"}</span>
    </summary><ul class="s-body">${s.points.map(x => `<li>${esc(x)}</li>`).join("")}</ul></details>`;
  li.querySelector("summary").addEventListener("click", () => SND.play("tick"));
  sessUl.appendChild(li);
});

/* ═════════ L4 segments ═════════ */
const segWrap = $("#segments");
$("#seg-stat").textContent = `${S.projects.length} segments sent · ${S.projects.length} acked · 0 retransmits`;
let ackTotal = 1;
S.projects.forEach((p, i) => {
  const seq = ackTotal; ackTotal += p.len;
  const d = el("article", "seg rv");
  d.innerHTML = `
    <div class="seg-hdr" aria-hidden="true"><span><i>src</i>${p.sport}</span><span><i>dst</i>443</span><span><i>seq</i>${seq}</span><span><i>ack</i>${seq + p.len}</span><span><i>flags</i>psh ack</span><span><i>len</i>${p.len}</span></div>
    <div class="seg-t"><h3>${esc(p.title)}</h3><span class="when">${esc(p.when)}<b>${esc(p.tag)}</b></span></div>
    ${p.body.map(x => `<p>${esc(x)}</p>`).join("")}
    <ul class="chips">${p.tags.map(t => `<li>${esc(t)}</li>`).join("")}</ul>
    <button class="replay" type="button" aria-expanded="false" aria-controls="term-${p.id}">▸ replay capture</button>
    <div class="term" id="term-${p.id}"><div class="term-bar"><i></i><i></i><i></i><span>${esc(p.id)}.pcap · segment ${i + 1}/${S.projects.length}</span></div><pre></pre></div>`;
  const btn = d.querySelector(".replay"), term = d.querySelector(".term"), pre = term.querySelector("pre");
  let run = 0;
  btn.addEventListener("click", async () => {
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
  });
  segWrap.appendChild(d);
});

/* ═════════ L3 routing table ═════════ */
const rib = $("#rib"), ribOut = $("#rib-out"), sugg = $("#rib-sugg");
const words = new Set();
S.routes.forEach(([code, pfx, via, ifc]) => {
  const r = el("div", "rt");
  r.setAttribute("role", "row");
  r.dataset.s = `${pfx} ${via}`.toLowerCase();
  r.innerHTML = `<span role="cell"><span class="code c-${code}">${code}</span></span><span class="pfx" role="cell">${esc(pfx)}</span><span class="via" role="cell">${esc(via)}</span><span class="ifc" role="cell">${esc(ifc)}</span>`;
  rib.appendChild(r);
  via.split(/[,:+()]| vs /).map(w => w.trim()).filter(w => w && w.length < 24).forEach(w => words.add(w));
});
words.forEach(w => { const o = document.createElement("option"); o.value = w; sugg.appendChild(o); });
const CODE = {C: "connected, what i do at secureiq now", O: "learned via ospf, on the job", A: "via luminet, automation", S: "static, from labs & projects"};
function lookup(q) {
  q = q.trim().toLowerCase();
  const rows = $$(".rt", rib);
  rows.forEach(r => r.classList.remove("hit"));
  if (!q) { rib.classList.remove("q"); ribOut.innerHTML = "krish# show ip route"; return; }
  rib.classList.add("q");
  const hits = rows.filter(r => r.dataset.s.includes(q));
  hits.forEach(r => r.classList.add("hit"));
  if (!hits.length) { ribOut.innerHTML = `% <b>${esc(q)}</b>: network unreachable. not in the table <i>yet</i>.`; SND.play("decap"); return; }
  const best = hits[0], i = rows.indexOf(best), [code, pfx, , ifc] = S.routes[i];
  ribOut.innerHTML = `<b>${esc(q)}</b> → ${esc(pfx)} dev ${esc(ifc)} · ${CODE[code]}${hits.length > 1 ? ` · ${hits.length} matching routes` : ""}`;
  SND.play("port");
  if (!isInView(best)) best.scrollIntoView({block: "nearest", behavior: RM ? "auto" : "smooth"});
}
const isInView = n => { const r = n.getBoundingClientRect(); return r.top > 80 && r.bottom < innerHeight - 40; };
const ribIn = $("#rib-in");
$("#rib-q").addEventListener("submit", e => { e.preventDefault(); lookup(ribIn.value); });
ribIn.addEventListener("input", () => lookup(ribIn.value));
$$(".rib-try button").forEach(b => b.addEventListener("click", () => { ribIn.value = b.textContent; lookup(b.textContent); }));

/* ═════════ L2 switch ═════════ */
const byPort = new Map(S.neighbors.map(n => [String(n.port), n]));
const portsEl = $("#ports"), sfpEl = $("#sfps"), lldp = $("#lldp");
function mkPort(label, sfp) {
  const n = byPort.get(String(label));
  const p = el(n ? "button" : "span", "port" + (n ? " lit" : "") + (sfp ? " sfp" : ""));
  p.innerHTML = `<span class="led"></span><span class="pn">${sfp ? "te1/" + String(label).slice(1) : label}</span>`;
  if (n) {
    p.type = "button";
    p.setAttribute("aria-label", `port ${label}: ${n.id}`);
    p.style.setProperty("--b", (0.7 + Math.random() * 1.2).toFixed(2) + "s");
    const show = (sound) => { selectPort(p, n, label, sfp); if (sound) SND.play("port"); };
    p.addEventListener("mouseenter", () => show(true));
    p.addEventListener("focus", () => show(false));
    p.addEventListener("click", () => show(true));
  }
  return p;
}
function selectPort(p, n, label, sfp) {
  $$(".port.sel").forEach(x => x.classList.remove("sel"));
  p.classList.add("sel");
  const ifname = sfp ? `Te1/0/${String(label).slice(1)}` : `Gi0/${label}`;
  lldp.innerHTML = `<span class="k">core-sw-krish#</span> show lldp neighbors ${ifname} detail
<span class="k">local intf :</span> <span class="p">${ifname}</span>
<span class="k">system name:</span> <span class="v">${esc(n.id)}</span>
<span class="k">capability :</span> ${esc(n.cap)}
<span class="k">description:</span> <span class="v">${esc(n.info)}</span>
<span class="k">hold time  :</span> 120s · <span class="k">port state:</span> <span class="p">forwarding</span>`;
}
for (let i = 1; i <= 24; i++) portsEl.appendChild(mkPort(i));
["T1", "T2", "T3", "T4"].forEach(t => sfpEl.appendChild(mkPort(t, true)));
const firstLit = $$(".port.lit", portsEl).find(p => p.getAttribute("aria-label").startsWith("port 4:")) || $(".port.lit");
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
  [8, "#8a5a3b", false, "ground", `<span class="v">linus the cat</span>`],
];
const pins = $("#pins");
PINS.forEach(([n, c, striped, k, v]) => {
  const li = el("li");
  li.innerHTML = `<span class="n">${n}</span><span class="w${striped ? " st" : ""}" style="--w:${c}"></span><span class="k">${k}</span>${v}`;
  pins.appendChild(li);
});
$("#transmit").addEventListener("click", () => {
  SND.play("transmit");
  setTimeout(() => SND.play("cheer"), 650);
  const tx = $(".tx"); tx.classList.remove("sent"); void tx.offsetWidth; tx.classList.add("sent");
  $("#tx-note").textContent = "✓ frame on the wire. your mail app should open with it. see you on the other side.";
  const body = `${payload.trim() || "hi krish"}\n\n(sent from down the stack · crc32 0x${hex(crc32(enc.encode(payload)), 8)})`;
  const href = `mailto:${S.email}?subject=${encodeURIComponent("a packet from your site")}&body=${encodeURIComponent(body)}`;
  setTimeout(() => { location.href = href; }, SND.on ? 1300 : 150);
});

/* ═════════ つづく: every chapter ends with a link to the next one ═════════ */
const NEXT = {7: "presentation", 6: "session", 5: "transport", 4: "network", 3: "data link", 2: "physical"};
Object.entries(NEXT).forEach(([l, name]) => {
  const n = Number(l) - 1, a = el("a", "tbc", `<b class="tbc-jp" aria-hidden="true">つづく</b><span class="tbc-t mono">next · L${n} ${name}</span><span class="tbc-a" aria-hidden="true">↓</span>`);
  a.href = `#l${n}`;
  a.addEventListener("click", () => SND.play("tick"));
  $(`#l${l} .content`).appendChild(a);
});

/* ═════════ the packet, on screens too small for the side panel ═════════ */
const mpk = $("#mpk"), packet = $("#packet");
const FULLPK = matchMedia("(min-width: 1900px)");
function openPacket(v) {
  document.body.classList.toggle("pk-open", v);
  mpk.setAttribute("aria-expanded", v);
  mpk.setAttribute("aria-label", v ? "hide your packet" : "show your packet");
  if (v) SND.play("encap");
}
mpk.addEventListener("click", () => openPacket(!document.body.classList.contains("pk-open")));
$(".pk-x").addEventListener("click", () => { openPacket(false); mpk.focus(); });
addEventListener("keydown", e => { if (e.key === "Escape" && document.body.classList.contains("pk-open")) { openPacket(false); mpk.focus(); } });
addEventListener("pointerdown", e => { if (document.body.classList.contains("pk-open") && !e.target.closest("#packet, #mpk")) openPacket(false); });
const onFull = () => { if (FULLPK.matches) openPacket(false); };
FULLPK.addEventListener ? FULLPK.addEventListener("change", onFull) : FULLPK.addListener(onFull);

/* ═════════ layer tracking & encapsulation ═════════ */
const layers = $$(".layer");
const colors = {7: "--c7", 6: "--c6", 5: "--c5", 4: "--c4", 3: "--c3", 2: "--c2", 1: "--c1"};
const STATUS = {
  7: "<b>L7</b> · application · write your payload",
  6: "<b>L6</b> · presentation · encoded to utf-8 + encrypted",
  5: "<b>L5</b> · session · attached to session 0x" + sessId,
  4: "<b>L4</b> · transport · segmented, port 443",
  3: "<b>L3</b> · network · addressed to kathmandu",
  2: "<b>L2</b> · data link · framed + checksummed",
  1: "<b>L1</b> · physical · bits on copper ⚡",
};
const PDU = {7: "data", 6: "data", 5: "data", 4: "segment", 3: "packet", 2: "frame", 1: "bits"};
let cur = 7, primed = false;
function setLayer(l, quiet) {
  if (l === cur && primed) return;
  const prev = cur; cur = l; primed = true;
  const sec = $(`#l${l}`);
  document.body.dataset.tone = sec.dataset.tone;
  document.documentElement.style.setProperty("--cur", `var(${colors[l]})`);
  $$(".lnav a").forEach(a => a.classList.toggle("on", Number(a.dataset.l) === l));
  // frames: layer k is wrapped once you are at or below k
  $$("#packet .f").forEach(f => {
    const k = Number(f.dataset.l), on = l <= k, was = f.classList.contains("on");
    f.classList.toggle("on", on);
    if (on && !was && !RM) { f.classList.remove("just"); void f.offsetWidth; f.classList.add("just"); }
  });
  $("#packet").classList.toggle("onwire", l === 1);
  $("#pk-status").innerHTML = STATUS[l];
  paintPayloadBox();
  updateMobile();
  if (!quiet) SND.play(l < prev ? (l === 1 ? "arrive" : "step" + l) : "back");   // a climbing chime per layer
}
function updateMobile() {
  $$("#mpk i").forEach(i => { const on = Number(i.dataset.l) >= cur, was = i.classList.contains("on"); i.classList.toggle("on", on); if (on && !was && primed && !RM) { i.classList.remove("just"); void i.offsetWidth; i.classList.add("just"); } });
  $("#mpk-s").textContent = `${PDU[cur]} · ${enc.encode(payload).length} B`;
}
const layerIO = new IntersectionObserver(es => {
  es.forEach(e => { if (e.isIntersecting) setLayer(Number(e.target.dataset.l)); });
}, {rootMargin: "-48% 0px -51% 0px"});
layers.forEach(s => layerIO.observe(s));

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
  if (e.target.closest("input, textarea") || e.metaKey || e.ctrlKey || e.altKey) return;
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
