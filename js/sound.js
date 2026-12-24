/* ─────────────────────────────────────────────────────────────
   sound engine
   - browsers only allow audio after a click/tap, so nothing plays until
     the visitor turns it on (the choice is remembered for next time).
   - served over http(s): web audio, gapless loops + a low-pass filter
     that closes as you go deeper down the stack.
   - opened from disk (file://): browsers block fetch(), so it falls back
     to plain <audio> elements and a volume crossfade.
   ───────────────────────────────────────────────────────────── */
window.Sound = (() => {
  const FILES = {
    surface: "audio/surface.wav", deep: "audio/deep.wav",
    encap: "audio/encap.wav", decap: "audio/decap.wav", tick: "audio/tick.wav",
    port: "audio/port.wav", arrive: "audio/arrive.wav", transmit: "audio/transmit.wav",
    back: "audio/back.wav", seal: "audio/seal.wav", poof: "audio/poof.wav", cheer: "audio/cheer.wav",
    step6: "audio/step6.wav", step5: "audio/step5.wav", step4: "audio/step4.wav",
    step3: "audio/step3.wav", step2: "audio/step2.wav", step1: "audio/step1.wav",
    slap: "audio/slap.wav", peel: "audio/peel.wav", collect: "audio/collect.wav",
  };
  // the background is music now (same tune, two arrangements), so it sits a bit lower than the old bed
  const AMBIENT_VOL = 0.3, SFX_VOL = 0.75;
  const KEY = "stack-sound";
  let on = false, mode = null, depth = 0, ready = null;
  let ctx, master, sfxBus, surfGain, deepGain, deepLP, surfLP;
  const buffers = {}, els = {};
  const listeners = new Set();

  const emit = () => listeners.forEach(fn => fn(on));

  async function initWebAudio() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") await ctx.resume();
    const entries = await Promise.all(Object.entries(FILES).map(async ([k, url]) => {
      const res = await fetch(url);
      if (!res.ok) throw new Error(url + " " + res.status);
      return [k, await ctx.decodeAudioData(await res.arrayBuffer())];
    }));
    entries.forEach(([k, b]) => { buffers[k] = b; });
    master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = SFX_VOL; sfxBus.connect(master);
    surfLP = ctx.createBiquadFilter(); surfLP.type = "lowpass"; surfLP.frequency.value = 9000;
    deepLP = ctx.createBiquadFilter(); deepLP.type = "lowpass"; deepLP.frequency.value = 2500;
    surfGain = ctx.createGain(); deepGain = ctx.createGain();
    surfLP.connect(surfGain).connect(master);
    deepLP.connect(deepGain).connect(master);
    const t0 = ctx.currentTime + 0.05;   // same start for both, so the two arrangements stay in time
    for (const [name, dest] of [["surface", surfLP], ["deep", deepLP]]) {
      const src = ctx.createBufferSource(); src.buffer = buffers[name]; src.loop = true; src.connect(dest); src.start(t0);
    }
    mode = "webaudio";
  }

  function initElements() {
    for (const [k, url] of Object.entries(FILES)) {
      const a = new Audio(url); a.preload = "auto";
      if (k === "surface" || k === "deep") a.loop = true;
      els[k] = a;
    }
    mode = "element";
    return Promise.all(["surface", "deep"].map(k => els[k].play().catch(() => {})));
  }

  function ensure() {
    if (!ready) {
      ready = (location.protocol === "file:" ? Promise.reject(new Error("file://")) : initWebAudio())
        .catch(() => { if (ctx) { try { ctx.close(); } catch (e) {} ctx = null; } return initElements(); });
    }
    return ready;
  }

  function applyDepth() {
    const d = depth, s = Math.cos(d * Math.PI / 2), g = Math.sin(d * Math.PI / 2);  // equal-power crossfade
    if (mode === "webaudio") {
      const now = ctx.currentTime;
      surfGain.gain.setTargetAtTime(s * AMBIENT_VOL, now, 0.4);
      deepGain.gain.setTargetAtTime(g * AMBIENT_VOL, now, 0.4);
      surfLP.frequency.setTargetAtTime(9000 - d * 6500, now, 0.4);   // the acoustic band fades into the distance
      deepLP.frequency.setTargetAtTime(2500 + d * 6500, now, 0.4);   // the electric one opens up as you go down
    } else if (mode === "element") {
      els.surface.volume = on ? s * AMBIENT_VOL : 0;
      els.deep.volume = on ? g * AMBIENT_VOL : 0;
    }
  }

  async function set(v) {
    on = v;
    try { localStorage.setItem(KEY, v ? "1" : "0"); } catch (e) {}
    emit();
    if (v) {
      await ensure(); if (!on) return;   // switched off again while it was loading
      if (mode === "webaudio") {
        if (ctx.state === "suspended") await ctx.resume();
        master.gain.setTargetAtTime(1, ctx.currentTime, 0.3);
      } else {
        els.surface.play().catch(() => {}); els.deep.play().catch(() => {});
      }
      applyDepth();
    } else if (mode === "webaudio") {
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
    } else if (mode === "element") {
      els.surface.pause(); els.deep.pause();
    }
  }

  function play(name) {
    if (!on || !mode) return;
    if (mode === "webaudio") {
      const b = buffers[name]; if (!b) return;
      const s = ctx.createBufferSource(); s.buffer = b; s.connect(sfxBus); s.start();
    } else {
      const a = els[name]; if (!a) return;
      const c = a.cloneNode(); c.volume = SFX_VOL; c.play().catch(() => {});
    }
  }

  document.addEventListener("visibilitychange", () => {   // no music from a tab nobody is looking at
    if (!on || !mode) return;
    if (mode === "webaudio") document.hidden ? ctx.suspend() : ctx.resume();
    else ["surface", "deep"].forEach(k => document.hidden ? els[k].pause() : els[k].play().catch(() => {}));
  });

  return {
    get on() { return on; },
    get mode() { return mode; },
    wanted() { try { return localStorage.getItem(KEY) === "1"; } catch (e) { return false; } },
    toggle() { return set(!on); },
    enable() { return set(true); },
    setDepth(d) { depth = Math.max(0, Math.min(1, d)); if (on) applyDepth(); },
    play,
    onChange(fn) { listeners.add(fn); },
  };
})();
