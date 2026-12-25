"""Soundtrack, captions and mouth timing for "The Night Janitor... Picked the Wrong Kid" (29.5 s, cartoon horror).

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

DUR = 29.5
N = int(S.SR * DUR)
SR = S.SR
place = S.place
tone, slide, whoosh, big_boom = AL.tone, AL.slide, AL.whoosh, AL.big_boom

S.VOICES.update({"narrator": "af_heart", "ozzie": "af_sky", "pip": "af_kore", "janitor": "bf_isabella"})
S.PITCH.update({"narrator": 0.0, "ozzie": 0.5, "pip": 3.0, "janitor": -1.5})
S.SPEED.update({"narrator": 0.93, "janitor": 0.8, "ozzie": 0.95})
S.PAN.update({"ozzie": -0.1, "pip": 0.3, "janitor": 0.0})
S.LP_CUT = 6000

LINES = [
    (0.3, "narrator", "The Night Janitor had *one* rule...", 2.8, 0.8),
    (3.0, "narrator", "No mess... after *midnight*.", 5.0),
    (5.2, "narrator", "But Ozzie was still at school.", 7.4),
    (7.9, "janitor", "You... made... a *MESS*.", 10.2),
    (10.4, "pip", "Ozzie! *RUN*!", 12.2),
    (12.6, "ozzie", "A mess? You mean... *this*?", 14.6),
    (17.1, "janitor", "*NOOOO*!", 18.4),
    (20.6, "janitor", "My *FLOOR*!", 21.7),
    (22.6, "pip", "Did you just beat him... with *CHIPS*?", 25.0),
    (25.3, "ozzie", "He started it.", 26.6),
    (26.8, "narrator", "He picked the *wrong kid*.", 28.4),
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


def music():
    m = np.zeros((N, 2))
    place(m, drone(12.6, 38, 0.12), 0.0)
    tune = [(69, 1), (72, 1), (71, 1), (67, 1), (69, 1.5), (None, 0.5), (65, 1), (64, 1), (62, 2)]   # original music-box tune
    S.melody(m, tune, 0.2, 0.42, S.box, 0.5, 0.2)
    S.melody(m, tune, 4.4, 0.42, S.box, 0.42, -0.2)
    S.heartbeat(m, 7.8, 12.4, 70, 0.32, 0.97)
    place(m, drone(4.6, 37, 0.13), 12.4)
    # silly panic music for the chips chaos
    S.progression(m, [[62, 65, 69], [61, 64, 67], [62, 65, 69], [64, 67, 70]], 16.8, 21.8, 1.2, pad=0.06, arp=8, arp_amp=0.16, arp_oct=12, bass=0.12)
    S.drums(m, 16.8, 21.8, 170, kick=0.22, snare=0.1, shake=0.03)
    place(m, drone(5.0, 36, 0.1), 21.9)
    S.melody(m, [(69, 1), (72, 1), (71, 1), (67, 1), (65, 1.5), (64, 2)], 25.3, 0.42, S.box, 0.45, 0.1)
    return m


def sfx():
    s = np.zeros((N, 2))
    place(s, whoosh(2.6, 0.12), 0.05)
    for k, t in enumerate((5.4, 6.2, 7.0)): place(s, crunch(0.14, k), t, 1, -0.1)       # Ozzie eats chips
    for k in range(5): place(s, tone(140, 0.06, 0.05), 7.6 + k * 0.28)                     # lights click off, one by one
    place(s, sting(0.28), 7.75)
    place(s, AL.stomp(0.3), 8.6); place(s, AL.stomp(0.3), 9.5); place(s, AL.stomp(0.3), 10.4); place(s, AL.stomp(0.3), 11.3)
    place(s, slide(500, 900, 0.25, 0.05), 10.3, 1, 0.3)                                     # locker creak
    for k in range(30): place(s, crunch(0.09, 10 + k), 15.0 + k * 0.05, 1, (k % 5 - 2) * 0.15)   # the chips pour out
    place(s, sting(0.3), 17.0)
    for k in range(16): place(s, slide(320, 520 if k % 2 else 260, 0.14, 0.05), 17.6 + k * 0.17, 1, (k % 2 - 0.5) * 0.6)  # frantic mopping
    place(s, slide(600, 2400, 1.6, 0.04), 20.0)                                              # the bulb heats up (rising whine)
    place(s, big_boom(0.45), 21.8)                                                           # POP!
    for k in range(6): place(s, crunch(0.1, 50 + k), 21.85 + k * 0.03, 1, (k - 3) * 0.2)     # glass tinkle
    for k in range(6): place(s, AL.stomp(0.2), 22.0 + k * 0.22)                              # he runs away
    place(s, crunch(0.12, 99), 25.0)
    return s


def main():
    root = S.ROOT
    vox, duck, caps, talk = S.voices(LINES, DUR)
    S.finish(DUR, vox, duck, music(), sfx(), os.path.join(root, "renders", "horror_audio.wav"), caps, talk,
             os.path.join(root, "src", "horror", "captions.json"), os.path.join(root, "src", "horror", "talk.json"))


if __name__ == "__main__":
    main()
