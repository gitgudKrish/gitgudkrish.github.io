#!/usr/bin/env python3
"""
Generates every sound on the site from scratch (no samples, no licences).

    python3 tools/make_audio.py          # writes audio/*.wav

  surface.wav   the theme, "unplugged": koto melody, wood blocks, shaker, soft taiko (L7-L5)
  deep.wav      the same theme, "plugged in": synth arpeggio, bell melody, light beat (L3-L1)
                both are 8 bars at 96 bpm (20 s), same chords, so the crossfade is musical
  step1..7.wav  a two-note chime per layer, climbing as you go deeper
  seal.wav      wooden clack for a hand seal
  poof.wav      smoke puff when a jutsu lands
  cheer.wav     taiko roll + applause + festival whistle (after transmit)
  encap.wav     the "chunk" when a header is added to your packet
  decap.wav     lighter click when a header is stripped (scrolling back up)
  tick.wav      ui click
  port.wav      switch-port blip
  arrive.wav    reaching L1: a soft wind swell + two koto-style plucks
  transmit.wav  pressing "transmit": taiko thump, rising whoosh, koto arpeggio, bell
  slap.wav      a sticker slapped onto the page (paper snap + soft thud)
  peel.wav      a sticker peeled off its backing (a short crackly rip)
  collect.wav   a sticker added to the book: two bright koto notes + a bell

    python3 tools/make_audio.py slap peel collect   # only regenerate the named ones
"""
import sys
import os
import wave

import numpy as np

SR = 22050
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "audio")
rng = np.random.default_rng(7)


def t(sec):
    return np.arange(int(sec * SR)) / SR


def lowpass(x, cutoff):
    """one-pole low-pass, good enough for ambience."""
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i, v in enumerate(x):
        acc = (1 - a) * v + a * acc
        y[i] = acc
    return y


def seamless(x, fade_sec=0.6):
    """crossfade the tail into the head so the loop has no seam."""
    n = int(fade_sec * SR)
    body, tail = x[:-n].copy(), x[-n:]
    ramp = np.linspace(0, 1, n)
    body[:n] = body[:n] * ramp + tail * (1 - ramp)
    return body


def norm(x, peak):
    return x / (np.max(np.abs(x)) + 1e-9) * peak


def save(name, x):
    x = np.clip(x, -1, 1)
    pcm = (x * 32767).astype(np.int16)
    with wave.open(os.path.join(OUT, name), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print(f"  {name:13s} {len(x) / SR:5.2f}s")


def env(n, attack=0.005, decay=0.2):
    tt = np.arange(n) / SR
    return np.minimum(tt / attack, 1) * np.exp(-tt / decay)


def encap():
    n = int(0.38 * SR)
    tt = t(0.38)
    f = 60 + 90 * np.exp(-tt / 0.04)                   # 150 → 60 Hz drop
    thump = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.002, 0.11) * 0.8
    click = np.zeros(n)
    m = int(0.006 * SR)
    click[:m] = np.diff(rng.standard_normal(m + 1)) * 0.35
    ping = np.sin(2 * np.pi * 2400 * tt) * env(n, 0.001, 0.03) * 0.12
    return norm(thump + click + ping, 0.8)


def decap():
    n = int(0.18 * SR)
    tt = t(0.18)
    f = 300 + 500 * (tt / 0.18)                        # rising: unwrapping
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.002, 0.05)
    return norm(s, 0.45)


def tick():
    n = int(0.06 * SR)
    tt = t(0.06)
    s = np.sin(2 * np.pi * 3100 * tt) * env(n, 0.0005, 0.012)
    s[:60] += np.diff(rng.standard_normal(61)) * 0.3
    return norm(s, 0.45)


def port():
    out = []
    for f in (880, 1320):
        n = int(0.07 * SR)
        out.append(np.sin(2 * np.pi * f * t(0.07)) * env(n, 0.002, 0.03))
    return norm(np.concatenate(out), 0.4)


def pluck(freq, sec=1.6, bright=0.5):
    """karplus-strong string: sounds like a koto / shamisen pluck."""
    n = int(sec * SR)
    period = int(SR / freq)
    buf = rng.uniform(-1, 1, period)
    buf = lowpass(buf, 1500 + 5000 * bright)          # softer attack
    out = np.empty(n)
    for i in range(n):
        j = i % period
        v = buf[j]
        out[i] = v
        buf[j] = 0.996 * 0.5 * (v + buf[(j + 1) % period])
    return out * np.minimum(np.arange(n) / (0.002 * SR), 1)


def whoosh(sec, rise=True):
    n = int(sec * SR)
    x = rng.standard_normal(n)
    shape = np.sin(np.linspace(0, np.pi, n)) ** 2
    lo = lowpass(x, 700 if rise else 1200)
    hi = lowpass(x, 2600) - lo
    mix = np.linspace(0, 1, n) if rise else np.linspace(1, 0, n)
    return norm((lo * (1 - mix) + hi * mix) * shape, 1)


def place(dst, src, at, gain=1.0):
    i = int(at * SR)
    m = min(len(src), len(dst) - i)
    dst[i:i + m] += src[:m] * gain


def arrive():
    """soft: you have reached the wire."""
    out = np.zeros(int(1.9 * SR))
    place(out, whoosh(0.7), 0.0, 0.10)
    place(out, pluck(293.66, 1.6, 0.4), 0.18, 0.32)     # D4
    place(out, pluck(440.00, 1.5, 0.4), 0.30, 0.24)     # A4
    fade = int(0.3 * SR)
    out[-fade:] *= np.linspace(1, 0, fade)
    return norm(out, 0.42)


def transmit():
    """the payload leaves: taiko thump, whoosh, rising koto arpeggio, a small bell."""
    out = np.zeros(int(2.6 * SR))
    n = int(0.5 * SR)
    tt = t(0.5)
    f = 55 + 70 * np.exp(-tt / 0.05)
    taiko = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.003, 0.16)
    place(out, taiko, 0.0, 0.55)
    place(out, whoosh(0.9), 0.05, 0.14)
    # d minor pentatonic run upward (D E A C D) — warm, a little heroic
    for k, fr in enumerate([293.66, 329.63, 440.0, 523.25, 587.33]):
        place(out, pluck(fr, 1.6, 0.45), 0.22 + k * 0.085, 0.30)
    m = int(1.6 * SR)
    bell = (np.sin(2 * np.pi * 1174.66 * t(1.6)) + 0.35 * np.sin(2 * np.pi * 2349.3 * t(1.6) * 1.002)) * env(m, 0.004, 0.45)
    place(out, bell, 0.68, 0.09)
    fade = int(0.4 * SR)
    out[-fade:] *= np.linspace(1, 0, fade)
    return norm(out, 0.55)



# ───────────────────────── music ─────────────────────────
BPM = 96
BEAT = 60 / BPM
BAR = 4 * BEAT
BARS = 8
LOOP = BARS * BAR                                   # 20 s
CHORDS = [(50, [62, 66, 69]), (47, [59, 62, 66]), (43, [55, 59, 62]), (45, [57, 61, 64])] * 2   # D Bm G A
MELODY = [  # (bar, eighth, midi, eighths long)
    (0, 0, 69, 2), (0, 2, 71, 1), (0, 3, 69, 1), (0, 4, 66, 2), (0, 6, 64, 2),
    (1, 0, 62, 2), (1, 2, 66, 2), (1, 4, 71, 2), (1, 6, 69, 2),
    (2, 0, 71, 1), (2, 1, 69, 1), (2, 2, 71, 2), (2, 4, 74, 2), (2, 6, 71, 2),
    (3, 0, 69, 2), (3, 2, 64, 2), (3, 4, 66, 1), (3, 5, 64, 1), (3, 6, 64, 2),
    (4, 0, 69, 2), (4, 2, 71, 1), (4, 3, 69, 1), (4, 4, 66, 2), (4, 6, 69, 1), (4, 7, 71, 1),
    (5, 0, 74, 2), (5, 2, 71, 2), (5, 4, 66, 2), (5, 6, 69, 2),
    (6, 0, 71, 2), (6, 2, 74, 1), (6, 3, 76, 1), (6, 4, 74, 2), (6, 6, 71, 2),
    (7, 0, 69, 2), (7, 2, 66, 1), (7, 3, 64, 1), (7, 4, 62, 4),
]


def mf(m):
    return 440 * 2 ** ((m - 69) / 12)


def at(bar, eighth=0):
    return bar * BAR + eighth * BEAT / 2


def loop_buf():
    return np.zeros(int((LOOP + 3) * SR))


def wrap(buf):
    """fold the tail back onto the head: a seamless loop with nothing cut off."""
    n = int(LOOP * SR)
    out = buf[:n].copy()
    out[:len(buf) - n] += buf[n:]
    return out


def tone(freq, sec, harm=((1, 1),), attack=0.005, decay=0.4, vib=0.0):
    tt = t(sec)
    ph = 2 * np.pi * freq * tt
    if vib:
        ph += vib * np.sin(2 * np.pi * 5.2 * tt) * np.minimum(tt / 0.3, 1)
    x = sum(a * np.sin(k * ph) for k, a in harm)
    return x * env(len(tt), attack, decay)


def woodblock(f=900):
    n = int(0.09 * SR)
    return np.sin(2 * np.pi * f * t(0.09)) * env(n, 0.0008, 0.018) + 0.4 * np.sin(2 * np.pi * f * 2.7 * t(0.09)) * env(n, 0.0005, 0.008)


def shaker():
    n = int(0.06 * SR)
    x = rng.standard_normal(n)
    x = x - lowpass(x, 5000)
    return x * env(n, 0.012, 0.018)


def kick(f0=110, f1=48, dec=0.18):
    n = int(0.4 * SR)
    tt = t(0.4)
    f = f1 + (f0 - f1) * np.exp(-tt / 0.035)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.002, dec)


def clap():
    n = int(0.18 * SR)
    x = rng.standard_normal(n)
    x = lowpass(x, 2600) - lowpass(x, 900)
    e = np.zeros(n)
    for d in (0, 0.011, 0.022):
        i = int(d * SR)
        e[i:] += env(n - i, 0.001, 0.012 if d < 0.02 else 0.06)
    return x * e


def surface():
    out = loop_buf()
    for bar, (root, triad) in enumerate(CHORDS):
        place(out, pluck(mf(root), 1.4, 0.15), at(bar, 0), 0.30)            # bass koto
        place(out, pluck(mf(root + 7), 1.0, 0.15), at(bar, 4), 0.18)
        for k, m in enumerate(triad):                                         # soft chord pad
            place(out, tone(mf(m), BAR + 0.4, ((1, 1), (2, .2)), 0.35, 1.4), at(bar, 0), 0.025)
        place(out, kick(95, 50, 0.22), at(bar, 0), 0.30)                     # soft taiko
        place(out, kick(95, 50, 0.22), at(bar, 4), 0.20)
        for e8 in range(8):
            place(out, shaker(), at(bar, e8) + (0.02 if e8 % 2 else 0), 0.05 if e8 % 2 else 0.03)
        place(out, woodblock(950), at(bar, 2), 0.10)
        place(out, woodblock(700), at(bar, 6), 0.10)
        if bar % 2 == 1:
            place(out, woodblock(1150), at(bar, 7), 0.07)
    for bar, e8, m, ln in MELODY:                                             # koto melody
        place(out, pluck(mf(m), 1.2 + ln * 0.15, 0.55), at(bar, e8), 0.30)
    return norm(wrap(out), 0.6)


def deep():
    out = loop_buf()
    for bar, (root, triad) in enumerate(CHORDS):
        place(out, tone(mf(root - 12), BAR, ((1, 1), (2, .35)), 0.01, 1.2), at(bar, 0), 0.32)   # bass
        place(out, tone(mf(root - 12), BEAT, ((1, 1), (2, .35)), 0.01, 0.3), at(bar, 5), 0.18)
        arp = [triad[0], triad[1], triad[2], triad[1] + 12 if False else triad[0] + 12]
        for i in range(16):                                                    # 16th arpeggio
            m = arp[i % 4] + (12 if i >= 8 and i % 4 == 3 else 0)
            x = tone(mf(m), 0.25, ((1, 1), (3, .28), (5, .1)), 0.003, 0.07)
            place(out, lowpass(x, 3200), at(bar) + i * BEAT / 4, 0.07)
        place(out, kick(120, 45, 0.16), at(bar, 0), 0.42)
        place(out, kick(120, 45, 0.16), at(bar, 5), 0.25)
        place(out, clap(), at(bar, 2), 0.16)
        place(out, clap(), at(bar, 6), 0.16)
        for e8 in range(8):
            place(out, shaker(), at(bar, e8), 0.035 if e8 % 2 else 0.02)
    for bar, e8, m, ln in MELODY:                                              # bell melody
        bell = tone(mf(m + 12), 1.4, ((1, 1), (2.01, .25), (3.98, .08)), 0.004, 0.35)
        place(out, bell, at(bar, e8), 0.11)
    return norm(wrap(out), 0.6)


# ───────────────────────── navigation sfx ─────────────────────────
STEP_NOTES = {6: (62, 69), 5: (64, 71), 4: (66, 74), 3: (69, 76), 2: (71, 78), 1: (74, 81)}


def step(l):
    a, b = STEP_NOTES[l]
    out = np.zeros(int(1.0 * SR))
    for k, m in enumerate((a, b)):
        x = tone(mf(m), 0.8, ((1, 1), (4, .12), (10, .03)), 0.002, 0.18)   # marimba-ish
        place(out, x, k * 0.075, 0.5 if k else 0.4)
    return norm(out, 0.42)


def back():
    out = np.zeros(int(0.5 * SR))
    for k, m in enumerate((74, 69)):
        place(out, tone(mf(m), 0.4, ((1, 1), (4, .1)), 0.002, 0.08), k * 0.06, 0.4)
    return norm(out, 0.3)


def seal():
    n = int(0.16 * SR)
    x = tone(1700, 0.16, ((1, 1), (2.3, .5)), 0.0005, 0.02)
    x[:80] += np.diff(rng.standard_normal(81)) * 0.4
    return norm(x * env(n, 0.0005, 0.05) + x * 0.3, 0.5)


def poof():
    n = int(0.9 * SR)
    x = rng.standard_normal(n)
    cut = np.linspace(4000, 300, n)
    y = np.empty(n)
    acc = 0.0
    for i in range(n):
        a = np.exp(-2 * np.pi * cut[i] / SR)
        acc = (1 - a) * x[i] + a * acc
        y[i] = acc
    y = y * env(n, 0.01, 0.22)
    out = np.zeros(int(1.3 * SR))
    place(out, y, 0, 1)
    place(out, kick(160, 60, 0.12), 0, 0.5)
    place(out, pluck(mf(81), 0.8, 0.8), 0.18, 0.25)
    return norm(out, 0.55)


def applause(sec, claps=650):
    n = int(sec * SR)
    out = np.zeros(n + SR)
    shape = np.minimum(np.linspace(0, 1, n) / 0.15, 1) * np.linspace(1, 0, n) ** 1.3
    times = rng.choice(n, claps, p=shape / shape.sum())
    m = int(0.012 * SR)
    for ti in times:
        x = rng.standard_normal(m)
        x = x - lowpass(x, rng.uniform(700, 1600))
        out[ti:ti + m] += x * np.exp(-np.arange(m) / (0.003 * SR)) * rng.uniform(.3, 1)
    return lowpass(out[:n], 6000)


def whistle(sec=0.7):
    tt = t(sec)
    f = 1400 + 1300 * (tt / sec) ** 0.6
    x = np.sin(2 * np.pi * np.cumsum(f) / SR + 0.6 * np.sin(2 * np.pi * 9 * tt))
    return x * np.minimum(tt / 0.05, 1) * np.minimum((sec - tt) / 0.15, 1)


def arrive():
    """reaching L1: a quick festival fanfare."""
    out = np.zeros(int(2.4 * SR))
    place(out, kick(100, 50, 0.2), 0.0, 0.5)
    place(out, kick(100, 50, 0.2), 0.16, 0.4)
    for k, m in enumerate((62, 66, 69, 74)):
        place(out, pluck(mf(m), 1.4, 0.6), 0.16 + k * 0.08, 0.32)
    place(out, tone(mf(78), 1.2, ((1, 1), (2, .2)), 0.03, 0.5, vib=0.02), 0.5, 0.12)   # flute-ish note
    place(out, applause(1.4, 160), 0.45, 0.08)
    fade = int(0.3 * SR)
    out[-fade:] *= np.linspace(1, 0, fade)
    return norm(out, 0.5)


def cheer():
    """after transmit: the crowd goes wild (politely)."""
    out = np.zeros(int(3.4 * SR))
    for k in range(6):                                                          # taiko roll
        place(out, kick(105, 50, 0.18), k * 0.09, 0.25 + k * 0.05)
    place(out, applause(2.8, 900), 0.4, 0.35)
    place(out, whistle(0.7), 0.7, 0.06)
    place(out, whistle(0.5), 1.5, 0.045)
    for k, m in enumerate((74, 78, 81, 86)):
        place(out, pluck(mf(m), 1.4, 0.7), 0.5 + k * 0.07, 0.25)
    fade = int(0.5 * SR)
    out[-fade:] *= np.linspace(1, 0, fade)
    return norm(out, 0.55)


def slap():
    """a sticker hitting paper: band-passed noise snap over a soft low thud."""
    n = int(0.22 * SR)
    x = rng.standard_normal(n)
    snap = (lowpass(x, 3800) - lowpass(x, 900)) * env(n, 0.0008, 0.018)
    out = np.zeros(int(0.32 * SR))
    place(out, snap, 0, 1)
    place(out, kick(140, 70, 0.07), 0, 0.55)
    return norm(out, 0.55)


def peel():
    """peeling: a rising crackle of tiny paper clicks."""
    sec = 0.34
    n = int(sec * SR)
    out = np.zeros(n + SR // 10)
    times = np.sort(rng.uniform(0, 1, 70) ** 0.7) * sec
    m = int(0.004 * SR)
    for k, ti in enumerate(times):
        c = np.diff(rng.standard_normal(m + 1)) * np.exp(-np.arange(m) / (0.0012 * SR))
        place(out, c, ti, 0.25 + 0.75 * k / len(times))
    out = out - lowpass(out, 600)
    return norm(out * np.linspace(1, 0.4, len(out)), 0.4)


def collect():
    """into the sticker book: a quick rising fifth and a bell (d major, like the theme)."""
    out = np.zeros(int(1.3 * SR))
    place(out, pluck(mf(81), 1.0, 0.8), 0.0, 0.4)
    place(out, pluck(mf(86), 1.1, 0.8), 0.07, 0.45)
    place(out, tone(mf(93), 0.9, ((1, 1), (2.76, .25), (5.4, .08)), 0.002, 0.35), 0.07, 0.18)
    fade = int(0.25 * SR)
    out[-fade:] *= np.linspace(1, 0, fade)
    return norm(out, 0.5)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    print("generating audio →", os.path.normpath(OUT))
    jobs = [("surface.wav", surface), ("deep.wav", deep), ("encap.wav", encap), ("decap.wav", decap),
            ("tick.wav", tick), ("port.wav", port), ("arrive.wav", arrive), ("transmit.wav", transmit),
            ("back.wav", back), ("seal.wav", seal), ("poof.wav", poof), ("cheer.wav", cheer)]
    jobs += [(f"step{l}.wav", (lambda l=l: step(l))) for l in STEP_NOTES]
    jobs += [("slap.wav", slap), ("peel.wav", peel), ("collect.wav", collect)]
    only = set(a if a.endswith(".wav") else a + ".wav" for a in sys.argv[1:])
    for name, fn in jobs:
        if only and name not in only:
            continue
        save(name, fn())
