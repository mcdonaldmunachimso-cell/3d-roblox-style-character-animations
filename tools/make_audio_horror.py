"""Soundtrack, captions and mouth timing for "The Night Janitor... Picked the Wrong Kid" (54 s, cartoon horror, v2).

Run:  .venv/bin/python tools/make_audio_horror.py
  -> renders/horror_audio.wav, src/horror/captions.json, src/horror/talk.json
Original music only: a music-box tune, a low drone, stingers. Light voices only. Sounds are built from tones (no crackle).
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sweet as S  # noqa: E402
import make_audio_allies as AL  # noqa: E402  (tone, slide, whoosh, big_boom, stomp)

DUR = 54.0
N = int(S.SR * DUR)
SR = S.SR
place = S.place
tone, slide, whoosh, big_boom = AL.tone, AL.slide, AL.whoosh, AL.big_boom

S.VOICES.update({"narrator": "bf_emma", "ozzie": "af_aoede", "pip": "af_bella", "janitor": "bf_lily"})
S.PITCH.update({"narrator": 1.0, "ozzie": 2.0, "pip": 3.5, "janitor": -0.5})
S.SPEED.update({"narrator": 0.95, "janitor": 0.82, "ozzie": 1.0, "pip": 1.05})
S.PAN.update({"ozzie": -0.15, "pip": 0.25, "janitor": 0.0})
S.LP_CUT = 7600

LINES = [
    (0.3, "narrator", "They say a janitor still works at this school...", 3.1, 0.55),
    (3.4, "narrator", "He only comes out at *midnight*.", 5.9, 0.55),
    (6.2, "narrator", "And he has one rule. No mess... after *midnight*.", 8.9, 0.66),
    (9.2, "narrator", "But tonight, Ozzie stayed late.", 11.3, 0.66),
    (12.9, "pip", "Ozzie! It's midnight! We have to *GO*!", 14.8, 0.85),
    (15.0, "ozzie", "Relax. Five more chips.", 16.9),
    (18.2, "pip", "Too late... *HIDE*!", 19.5),
    (22.0, "janitor", "Who... made... this... *MESS*?", 24.5),
    (24.8, "pip", "Ozzie... *run*...", 26.5),
    (26.8, "ozzie", "A mess? You mean... *this*?", 29.1),
    (31.8, "janitor", "*NOOOO*!", 33.0),
    (33.2, "janitor", "Must... *CLEAN*!", 34.9),
    (35.2, "ozzie", "Oops. Missed a spot.", 37.2),
    (39.6, "janitor", "My *FLOOOOR*!", 40.9),
    (40.6, "pip", "Did you just beat him... with *CHIPS*?", 43.4, 0.85),
    (43.8, "ozzie", "He started it.", 45.0),
    (45.2, "ozzie", "Want a chip?", 46.4),
    (46.7, "pip", "...*Yes*.", 47.8),
    (48.4, "narrator", "He picked the *wrong kid*...", 50.5, 0.55),
    (50.8, "narrator", "...but he'll be *back*.", 52.6, 0.66),
]


def drone(dur, root=38, amp=0.1):
    n = int(dur * SR); t = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * S.note(root + o) * (1 + 0.002 * np.sin(t * 0.7 + o)) * t) * w for o, w in ((0, 1), (7, 0.4), (13, 0.25)))
    return S.lp_fast(x, 700) * S.env(n, 1.2, 1.2) * amp


def sting(amp=0.2):
    s = sum(S.strings([m], 1.6, 2600, 1.0, 0.02) for m in (61, 62, 67)) / 3
    return s * amp


def crunch(amp=0.12, seed=0):
    """A crunchy bite: a cluster of tiny bright clicks (tones, soft attack)."""
    r = np.random.default_rng(seed); n = int(0.18 * SR); out = np.zeros(n)
    for k in range(9):
        i = int(r.random() * 0.14 * SR); m = int(0.012 * SR); t = np.arange(m) / SR
        f = 1800 + r.random() * 2600
        c = np.sin(2 * np.pi * f * t) * np.exp(-t * 400) * np.minimum(1, t / 0.0008)
        out[i:i + m] += c * (0.6 + 0.4 * r.random())
    return S.lp_fast(out, 5000) * amp


def hum(dur, amp=0.012):
    n = int(dur * SR); t = np.arange(n) / SR
    x = np.sin(2 * np.pi * 120 * t) + 0.5 * np.sin(2 * np.pi * 240 * t) + 0.2 * np.sin(2 * np.pi * 360 * t)
    return x * S.env(n, 0.3, 0.05) * amp


def wind(dur, amp=0.05, seed=3):
    n = int(dur * SR); t = np.arange(n) / SR
    r = np.random.default_rng(seed)
    x = S.lp_fast(S.lp_fast(r.standard_normal(n), 500), 500)
    x /= np.max(np.abs(x)) + 1e-9
    swell = 0.55 + 0.45 * np.sin(2 * np.pi * t / 7.3) * np.sin(2 * np.pi * t / 3.1 + 1)
    whistle = np.sin(2 * np.pi * np.cumsum(420 + 90 * np.sin(2 * np.pi * t / 5.7)) / SR) * 0.08 * (swell ** 3)
    return (x * swell + whistle) * S.env(n, 2.0, 2.0) * amp


def drip(amp=0.05, f=1500):
    n = int(0.3 * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * np.cumsum(f * (1 + 0.6 * np.exp(-t * 30))) / SR) * np.exp(-t * 18) * np.minimum(1, t / 0.002) * amp


def tick(amp=0.04):
    n = int(0.03 * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * 3200 * t) * np.exp(-t * 300) * np.minimum(1, t / 0.0005) * amp


def creak(amp=0.035, f0=180, f1=260, dur=0.9):
    n = int(dur * SR); t = np.arange(n) / SR
    f = f0 + (f1 - f0) * t / dur + 12 * np.sin(2 * np.pi * 23 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = ((ph / (2 * np.pi)) % 1 * 2 - 1) * (0.6 + 0.4 * np.sin(2 * np.pi * 31 * t))
    return S.lp_fast(x, 1400) * S.env(n, 0.08, 0.2) * amp


def bell(amp=0.3):
    return S.box(48, 4.0, 1.0) * amp * 2 + S.box(55, 4.0, 1.0) * amp


def music():
    m = np.zeros((N, 2))
    tune = [(69, 1), (72, 1), (71, 1), (67, 1), (69, 1.5), (None, 0.5), (65, 1), (64, 1), (62, 2)]   # original music-box tune
    place(m, drone(17.0, 38, 0.1), 0.0)
    S.melody(m, tune, 0.3, 0.44, S.box, 0.42, 0.2)
    S.melody(m, tune, 9.0, 0.44, S.box, 0.34, -0.2)
    place(m, drone(14.0, 37, 0.13), 17.0)
    S.heartbeat(m, 19.6, 29.0, 68, 0.3, 0.985)
    S.progression(m, [[62, 65, 69], [61, 64, 67], [62, 65, 69], [64, 67, 70]], 31.6, 39.4, 1.2, pad=0.06, arp=8, arp_amp=0.15, arp_oct=12, bass=0.12)
    S.drums(m, 31.6, 39.4, 170, kick=0.2, snare=0.09, shake=0.03)
    place(m, drone(8.0, 36, 0.09), 39.6)
    S.melody(m, [(69, 1), (72, 1), (71, 1), (67, 1), (65, 1.5), (64, 2)], 43.6, 0.44, S.box, 0.4, 0.1)
    place(m, drone(6.5, 35, 0.14), 47.5)
    return m


def sfx():
    s = np.zeros((N, 2))
    # ---- creepy bed for the whole film
    place(s, wind(DUR, 0.05), 0.0)
    place(s, hum(17.4, 0.014), 0.0); place(s, hum(4.2, 0.012), 47.8)
    r = np.random.default_rng(8)
    for t in np.arange(1.0, DUR - 1, 2.6): place(s, drip(0.035 + 0.02 * r.random(), 1200 + 900 * r.random()), t + r.random() * 1.2, 1, (r.random() - 0.5) * 1.2)
    for t in (5.0, 13.5, 27.5, 44.5, 49.5): place(s, creak(0.03, 150 + 60 * r.random(), 230 + 80 * r.random(), 0.8 + 0.6 * r.random()), t, 1, (r.random() - 0.5))
    for k in range(int(2.8 / 0.5)): place(s, tick(0.05), 3.3 + k * 0.5)            # the clock
    # ---- story sounds
    place(s, whoosh(3.0, 0.1), 0.05)
    for k, t in enumerate((9.6, 10.4, 11.2, 15.6, 16.3)): place(s, crunch(0.14, k), t, 1, -0.1)
    for k in range(10): place(s, AL.stomp(0.08), 11.5 + k * 0.14, 1, 0.2)                # Pip runs in
    place(s, bell(0.25), 17.05); place(s, bell(0.22), 17.95)                             # midnight
    place(s, sting(0.3), 17.6)
    for k in range(5): place(s, tone(140, 0.06, 0.05), 17.5 + k * 0.25)                   # lights click off
    for k in range(8): place(s, AL.stomp(0.07), 19.7 + k * 0.13, 1, 0.3)                 # Pip runs to the locker
    place(s, slide(500, 900, 0.25, 0.05), 20.3, 1, 0.3); place(s, tone(110, 0.12, 0.08), 21.0, 1, 0.3)   # locker creak + slam
    for k in range(4): place(s, AL.stomp(0.3), 21.8 + k * 0.85)
    place(s, sting(0.26), 22.0)
    place(s, slide(500, 820, 0.3, 0.04), 24.6, 1, 0.3)
    for k in range(30): place(s, crunch(0.09, 10 + k), 29.8 + k * 0.05, 1, (k % 5 - 2) * 0.15)
    place(s, sting(0.3), 31.7)
    for k in range(30): place(s, slide(320, 520 if k % 2 else 260, 0.14, 0.05), 32.3 + k * 0.17, 1, (k % 2 - 0.5) * 0.6)
    for k in range(10): place(s, crunch(0.08, 60 + k), 35.5 + k * 0.08, 1, -0.2)
    place(s, slide(600, 2400, 1.9, 0.04), 37.5)
    place(s, big_boom(0.45), 39.4)
    for k in range(6): place(s, crunch(0.1, 80 + k), 39.45 + k * 0.03, 1, (k - 3) * 0.2)
    for k in range(6): place(s, AL.stomp(0.2), 39.7 + k * 0.2)
    place(s, crunch(0.12, 99), 45.0)
    for k in range(4): place(s, tone(140, 0.05, 0.05), 50.2 + k * 0.15)                  # the bulb flickers back on
    place(s, sting(0.34), 50.6)
    return s


def main():
    root = S.ROOT
    vox, duck, caps, talk = S.voices(LINES, DUR)
    S.finish(DUR, vox, duck, music(), sfx(), os.path.join(root, "renders", "horror_audio.wav"), caps, talk,
             os.path.join(root, "src", "horror", "captions.json"), os.path.join(root, "src", "horror", "talk.json"))


if __name__ == "__main__":
    main()
