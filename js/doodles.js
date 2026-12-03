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

  // L1: transmit → full-screen manga impact panel
  const impact = document.getElementById("impact");
  const tx = document.getElementById("transmit");
  if (impact && tx && !RM) {
    tx.addEventListener("click", () => {
      impact.classList.remove("on"); void impact.offsetWidth; impact.classList.add("on");
      setTimeout(() => impact.classList.remove("on"), 1150);
    });
  }

  // L7: hand seals. snake → ram → tiger casts the network clone jutsu
  const SND = window.Sound;
  const play = n => { if (SND) SND.play(n); };
  const ORDER = ["snake", "ram", "tiger"];
  const seals = [...document.querySelectorAll(".seal")];
  const out = document.getElementById("seal-out");
  const panel = document.querySelector(".p-title");
  const name = panel && panel.querySelector(".name");
  let got = [], busy = false;

  const LINES = {
    fizzle: ["the chakra fizzles. <b>snake → ram → tiger</b>", "wrong seal. even naruto needed a few tries.", "packet dropped. retransmit: <b>snake → ram → tiger</b>"],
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
    const r = name.getBoundingClientRect(), pr = panel.getBoundingClientRect();
    const cx = r.left - pr.left + r.width * 0.45, cy = r.top - pr.top + r.height * 0.5;
    if (!RM) { poofAt(cx - 120, cy - 10); poofAt(cx + 140, cy + 20); }
    const clones = ["c1", "c2"].map(c => {
      const k = name.cloneNode(true);
      k.removeAttribute("aria-label"); k.setAttribute("aria-hidden", "true");
      k.classList.add("clone", c);
      k.style.left = name.offsetLeft + "px"; k.style.top = name.offsetTop + "px"; k.style.width = name.offsetWidth + "px";
      panel.insertBefore(k, name);
      return k;
    });
    out.innerHTML = "多重 <b>network clone jutsu!</b><br>3 / 3 nodes up · redundancy achieved";
    setTimeout(() => {
      clones.forEach(k => k.classList.add("out"));
      if (!RM) poofAt(cx, cy, "ポン");
      play("poof");
      setTimeout(() => {
        clones.forEach(k => k.remove());
        seals.forEach(b => b.classList.remove("lit"));
        got = []; busy = false;
        out.innerHTML = "nice. (that one's real failover, by the way.) again? <b>snake → ram → tiger</b>";
      }, 420);
    }, 3600);
  }

  seals.forEach(b => b.addEventListener("click", () => {
    if (busy || !name) return;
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

