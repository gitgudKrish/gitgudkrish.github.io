/* doodles: the small bits of motion for the hand-drawn layer (see css/doodles.css) */
(() => {
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // L4: throw the shuriken into the heading the first time the layer comes into view
  const thrown = document.querySelector(".thrown");
  if (thrown && !RM) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { thrown.classList.add("go"); io.disconnect(); }
    }), {threshold: .6});
    io.observe(thrown.parentElement.querySelector("h2"));
  }

  // L7: hand seals. ram → snake → tiger casts the shadow clone jutsu (on the sticker from the cover)
  const SND = window.Sound;
  const play = n => { if (SND) SND.play(n); };
  const ORDER = ["ram", "snake", "tiger"];
  const seals = [...document.querySelectorAll(".seal")];
  const out = document.getElementById("seal-out");
  const panel = document.querySelector(".manga");
  let got = [], busy = false;

  const LINES = {
    fizzle: ["the chakra fizzles. <b>ram → snake → tiger</b>", "wrong seal. even naruto needed a few tries.", "packet dropped. retransmit: <b>ram → snake → tiger</b>"],
  };
  const pick = a => a[Math.floor(Math.random() * a.length)];

  function poofAt(x, y, word) {
    const p = document.createElement("div");
    p.className = "poof";
    p.style.left = x + "px"; p.style.top = y + "px";
    p.innerHTML = `<svg viewBox="0 0 200 140" aria-hidden="true">${
      [[60,70,34],[100,52,42],[140,72,34],[82,96,30],[122,98,30],[100,80,36]]
        .map(([cx, cy, r], i) => `<circle cx="${cx}" cy="${cy}" r="${r}" style="animation-delay:${i * 30}ms"/>`).join("")
    }</svg><b>${word || "ボン"}</b>`;
    panel.appendChild(p);
    setTimeout(() => p.remove(), 1000);
  }

  function jutsu() {
    busy = true;
    play("poof");
    const W = panel.offsetWidth, n = W < 700 ? 3 : 5, w = W < 700 ? 92 : 128;
    const clones = Array.from({length: n}, (_, i) => {
      const k = document.createElement("img"), x = W * (i + .5) / n, y = 40 + (i % 2) * 46;
      k.src = "assets/stickers/naruto.webp"; k.alt = ""; k.className = "clone";
      k.style.cssText = `left:${x - w / 2}px;top:${y - 90}px;width:${w}px;--r:${(i % 2 ? 1 : -1) * (4 + i * 2)}deg;animation-delay:${i * 90}ms`;
      if (!RM) setTimeout(() => poofAt(x, y), i * 90);
      panel.appendChild(k);
      return k;
    });
    out.innerHTML = `多重 <b>network clone jutsu!</b><br>${n} / ${n} nodes up · redundancy achieved`;
    setTimeout(() => {
      clones.forEach((k, i) => { k.classList.add("out"); if (!RM) poofAt(k.offsetLeft + w / 2, k.offsetTop + w * .8, i ? "" : "ポン"); });
      play("poof");
      setTimeout(() => {
        clones.forEach(k => k.remove());
        seals.forEach(b => b.classList.remove("lit"));
        got = []; busy = false;
        out.innerHTML = "nice. three of me, no single point of failure. again? <b>ram → snake → tiger</b>";
      }, 420);
    }, 3200);
  }

  seals.forEach(b => b.addEventListener("click", () => {
    if (busy || !panel) return;
    const s = b.dataset.seal;
    play("seal");
    if (s === ORDER[got.length]) {
      got.push(s);
      b.classList.add("lit");
      out.innerHTML = got.length < ORDER.length
        ? `${got.map(g => `<b>${g}</b>`).join(" → ")} → …`
        : `${got.map(g => `<b>${g}</b>`).join(" → ")}!`;
      if (got.length === ORDER.length) setTimeout(jutsu, 220);
    } else {
      got = [];
      seals.forEach(x => x.classList.remove("lit"));
      b.classList.remove("bad"); void b.offsetWidth; b.classList.add("bad");
      out.innerHTML = pick(LINES.fizzle);
    }
  }));
})();

