/* ink: the halftone on the cover. dots swell under the pointer, and a tap sends a ring through them.
   it only draws while something is moving. */
(() => {
"use strict";
const cover = document.querySelector(".cover"), cv = cover && cover.querySelector(".ink"), c = cv && cv.getContext("2d");
if (!c) return;
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
let W = 0, H = 0, G = 13, dots = [], mx = -999, my = -999, tx = -999, ty = -999, heat = 0, want = 0, rings = [], raf = 0, t0 = 0;
function size() {
  const d = Math.min(2, devicePixelRatio || 1); W = cover.clientWidth; H = cover.clientHeight; G = W < 700 ? 11 : 13;
  cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0); dots = [];
  for (let y = G / 2, r = 0; y < H; y += G * .5, r++) for (let x = (r % 2 ? G : G / 2); x < W; x += G) {
    const u = x / W, v = y / H;   // heavy in the lower left and the upper right, like a printed cover
    dots.push([x, y, Math.max(0, (v * 1.25 - u * 1.1 - .28) * 4.6, (u * 1.15 - v * 1.5 - .42) * 4.2)]);
  }
  draw(performance.now());
}
function draw(now) {
  c.clearRect(0, 0, W, H); c.fillStyle = "rgba(21,19,15,.82)"; c.beginPath();
  const R = W < 700 ? 90 : 150;
  for (const [x, y, b] of dots) {
    let r = Math.min(b, G * .3);
    if (heat > .01) { const q = Math.hypot(x - mx, y - my); if (q < R) r += heat * 4.4 * (1 - q / R) ** 2; }
    for (const g of rings) { const a = (now - g.t) / 700, q = Math.abs(Math.hypot(x - g.x, y - g.y) - a * 460); if (q < 46) r += 5 * (1 - q / 46) * (1 - a); }
    if (r > .35) { c.moveTo(x + r, y); c.arc(x, y, Math.min(r, G * .48), 0, 6.3); }
  }
  c.fill();
}
function step(now) {
  raf = 0; const dt = Math.min(.05, (now - t0) / 1000 || .016); t0 = now;
  const k = 1 - Math.exp(-dt * 14); mx += (tx - mx) * k; my += (ty - my) * k; heat += (want - heat) * (1 - Math.exp(-dt * 7));
  rings = rings.filter(g => now - g.t < 700); draw(now);
  if (rings.length || Math.abs(want - heat) > .01 || Math.hypot(tx - mx, ty - my) > .5) go();
}
const go = () => { if (!raf) raf = requestAnimationFrame(step); };
const at = e => { const r = cover.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
if (!RM) {
  cover.addEventListener("pointermove", e => { if (e.pointerType !== "mouse") return; const [x, y] = at(e); if (heat < .02) { mx = x; my = y; } tx = x; ty = y; want = 1; go(); });
  cover.addEventListener("pointerleave", () => { want = 0; go(); });
  cover.addEventListener("pointerdown", e => { if (e.target.closest("a,input")) return; const [x, y] = at(e); rings.push({x, y, t: performance.now()}); go(); });
}
/* the letters are rubber stamps: press one and it squashes */
cover.querySelector(".name").addEventListener("pointerdown", e => {
  const l = e.target.closest(".ch"); if (!l) return;
  l.classList.add("press"); if (window.Sound) Sound.play("tick"); setTimeout(() => l.classList.remove("press"), 90);
});
new ResizeObserver(size).observe(cover);
})();
