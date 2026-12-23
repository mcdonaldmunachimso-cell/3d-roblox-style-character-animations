"""Soundtrack, captions and mouth timing for "The Angel Who Fell" (56.5 s): the four archangels and Lucifer.

Run:  .venv/bin/python tools/make_audio_fall.py
  -> renders/angel_who_fell_audio.wav, src/fall/captions.json, src/fall/talk.json
Lines: (start, who, text, latest end[, gain[, background]]). *word* = red caps caption.
Light voices only (the user's rule). No noise-burst effects (no crackle).
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sweet as S  # noqa: E402

DUR = 56.5
N = int(S.SR * DUR)
SR = S.SR
place = S.place

S.VOICES.update({"narrator": "af_heart", "hero": "af_sky", "npc_stranger": "bf_isabella", "npc_pink": "af_bella", "npc_green": "af_nicole", "npc_yellow": "af_jessica"})
S.PITCH.update({"hero": 2.0, "npc_stranger": 0.5, "npc_pink": 1.5, "npc_green": 2.0, "npc_yellow": 1.5})
S.SPEED.update({"narrator": 0.9, "npc_stranger": 0.92})
S.LP_CUT = 5200

CLASH = [35.5, 36.1, 36.7]
BEAM = [35.75, 36.4, 37.05]
STRIKE, FALL0, IMPACT = 37.8, 38.3, 42.3

LINES = [
    (0.4, "narrator", "Long ago, before the world began...", 3.3),
    (3.5, "narrator", "...there was *Heaven*.", 5.6),
    (6.0, "narrator", "Four great angels served there.", 7.9),
    (8.0, "hero", "I am *Michael*!", 9.5),
    (9.6, "npc_pink", "I am *Gabriel*.", 11.1),
    (11.2, "npc_green", "I am *Raphael*.", 12.7),
    (12.8, "npc_yellow", "...and I am *Uriel*!", 14.5),
    (14.8, "narrator", "But one angel shone brighter than them all.", 17.4),
    (17.6, "narrator", "His name was *Lucifer*...", 19.1),
    (19.2, "narrator", "...the light-bringer.", 20.4),
    (20.7, "narrator", "But his heart grew *proud*.", 22.4),
    (22.6, "npc_stranger", "Why should *I* serve?", 23.9),
    (24.0, "npc_stranger", "I will rise *above* the throne!", 25.9),
    (26.1, "narrator", "And his light... turned *dark*.", 27.9),
    (28.2, "narrator", "A third of the angels followed him.", 30.8),
    (31.6, "narrator", "Then there was *war* in Heaven.", 33.3),
    (33.5, "hero", "Who is like *God*?!", 34.9),
    (38.8, "narrator", "And Lucifer *fell*...", 40.4),
    (40.6, "narrator", "...like *lightning* from Heaven.", 42.2),
    (44.6, "npc_stranger", "This... is not *over*.", 46.3),
    (46.8, "narrator", "Pride made the brightest angel *fall*.", 49.2),
    (49.5, "narrator", "Stay humble...", 50.8),
    (51.0, "narrator", "...and your light will never go *out*.", 53.3),
    (53.7, "narrator", "Follow for *Part 2*!", 55.6),
]


def tone(f, dur, amp=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    ph = 2 * np.pi * np.cumsum(np.broadcast_to(f, n) if np.ndim(f) else np.full(n, f)) / SR
    return np.sin(ph) * np.minimum(1, t / 0.004) * np.minimum(1, (dur - t) / 0.05) * amp


def choir(midis, dur, amp=1.0, attack=1.2):
    """A soft "aah" choir: detuned saws through two vowel formants."""
    n = int(dur * SR); t = np.arange(n) / SR
    x = np.zeros(n)
    for m in midis:
        f = S.note(m)
        for dt in (-0.006, -0.002, 0.003, 0.007):
            ph = np.cumsum(f * (1 + dt) * (1 + 0.004 * np.sin(2 * np.pi * 5 * t + m + dt * 100))) / SR
            x += 2 * (ph % 1) - 1
    x /= 4 * len(midis)
    lo = S.lp_fast(x, 1100)
    band = S.lp_fast(x, 2600) - S.lp_fast(x, 700)
    y = lo * 0.8 + band * 0.9
    return y * S.env(n, attack, min(1.2, dur * 0.4)) * amp


def clang(amp=0.5):
    n = int(1.4 * SR); t = np.arange(n) / SR
    x = np.zeros(n)
    for f, d, w in ((587, 3.0, 1.0), (1480, 4.5, 0.6), (2350, 6.0, 0.4), (3700, 9.0, 0.2)):
        x += np.sin(2 * np.pi * f * t + f) * np.exp(-t * d) * w
    return S.lp_fast(x * np.minimum(1, t / 0.003), 6000) * amp * 0.35


def whoosh(dur=0.5, amp=0.25):
    n = int(dur * SR); t = np.arange(n) / SR
    return S.lp_fast(S.rng.standard_normal(n), 1400) * np.sin(np.pi * t / dur) ** 2 * amp


def zap(amp=0.4):
    """A beam of light: a bright rising shimmer."""
    n = int(0.7 * SR); t = np.arange(n) / SR
    f = 600 * np.exp(t * 1.6)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.5 * np.sin(2 * np.pi * np.cumsum(f * 1.5) / SR)
    return S.lp_fast(x, 5000) * np.exp(-t * 4) * np.minimum(1, t / 0.005) * amp * 0.4


def thunder(amp=0.5):
    n = int(2.4 * SR); t = np.arange(n) / SR
    x = S.lp_fast(S.rng.standard_normal(n), 220) * 3 * np.exp(-t * 1.6) * np.minimum(1, t / 0.05)
    return x * amp


def fall_wind(dur, amp=0.3):
    n = int(dur * SR); k = np.linspace(0, 1, n)
    w = S.rng.standard_normal(n)
    x = (S.lp_fast(w, 400) * (1 - k) + S.lp_fast(w, 2000) * k) * (0.3 + 0.7 * k)
    x += 0.4 * np.sin(2 * np.pi * np.cumsum(500 - 380 * k) / SR) * k
    return x * np.minimum(1, k / 0.1) * amp


def music():
    m = np.zeros((N, 2))
    # Heaven: shining choir and harp-like keys (D major)
    place(m, choir([62, 66, 69, 74], 7.0, attack=2.5), 0.0, 0.28)
    place(m, choir([59, 62, 66, 71], 7.0, attack=1.5), 6.8, 0.24)
    place(m, choir([55, 62, 67, 71], 7.0, attack=1.5), 13.6, 0.22)
    S.progression(m, [[50, 54, 57], [47, 50, 54], [43, 47, 50], [45, 49, 52]], 0.0, 20.5, 2.6, pad=0.08, arp=8, arp_amp=0.18, arp_oct=24, bass=0.18)
    for tt in (8.0, 9.6, 11.2, 12.8):
        S.sparkle(m, tt, 0.18, 86)
    S.sparkle(m, 17.6, 0.3, 86)
    # pride: the music bends to minor; low drone, thunder
    place(m, S.strings([38, 45, 50], 7.6, 600, attack=1.5), 20.5, 0.24)
    place(m, choir([62, 65, 69], 7.4, attack=2.0), 20.6, 0.18)
    place(m, choir([61, 64, 70], 2.2, attack=0.6), 26.0, 0.24)
    S.heartbeat(m, 22.4, 27.8, 60, 0.35, 0.99)
    place(m, S.swell(2.0, 0.45), 26.0)
    # the rebels gather, then war: drums and strings
    place(m, S.strings([34, 41, 46], 3.6, 700, attack=0.8), 28.0, 0.25)
    place(m, S.soft_boom(0.55), 31.5)
    S.drums(m, 31.6, 38.3, 132, kick=0.38, snare=0.2, shake=0.03)
    t, prog, i = 31.6, [[50, 53, 57], [46, 50, 53], [48, 52, 55], [45, 49, 52]], 0
    while t < 38.3:
        place(m, S.strings(prog[i % 4], 1.95, 1800, attack=0.08), t, 0.2)
        place(m, choir(prog[i % 4], 1.95, attack=0.2), t, 0.14)
        t += 1.818; i += 1
    place(m, choir([62, 66, 69, 74], 2.4, attack=0.3), 33.5, 0.26)          # "Who is like God?"
    # the fall: everything drops away
    place(m, S.strings([26, 33, 38], 4.0, 500, attack=0.4), FALL0, 0.3)
    # Heaven again: hopeful
    place(m, choir([62, 66, 69, 74], 10.2, attack=2.0), 46.4, 0.26)
    S.progression(m, [[50, 54, 57], [43, 47, 50], [45, 49, 52], [50, 54, 57]], 46.4, DUR, 2.5, pad=0.1, arp=8, arp_amp=0.17, arp_oct=24, bass=0.2)
    S.melody(m, [(74, 2), (76, 1), (78, 1), (81, 3), (78, 1), (79, 2), (78, 2), (74, 4)], 47.0, 0.62, S.box, 0.18)
    return m


def sfx():
    s = np.zeros((N, 2))
    place(s, whoosh(4.5, 0.2), 0.1)                                   # through the clouds
    for tt in (23.9, 26.3):
        place(s, thunder(0.45), tt)
    for j, tt in enumerate((28.3, 28.6, 29.0)):
        place(s, whoosh(0.9, 0.18), tt, 1, (-0.5, 0.5, 0.0)[j])
    for tt in CLASH:
        place(s, whoosh(0.3, 0.18), tt - 0.3)
        place(s, clang(0.6), tt)
    for j, tt in enumerate(BEAM):
        place(s, zap(0.6), tt - 0.05, 1, (-0.4, 0.4, 0.0)[j])
        place(s, whoosh(1.0, 0.15), tt + 0.1, 1, (-0.4, 0.4, 0.0)[j])
    place(s, clang(0.8), STRIKE)
    place(s, S.soft_boom(0.6), STRIKE)
    place(s, fall_wind(IMPACT - FALL0, 0.35), FALL0)
    place(s, S.soft_boom(1.0), IMPACT)
    place(s, thunder(0.6), IMPACT + 0.05)
    S.birds(s, 46.6, DUR, 0.03)
    return s


def main():
    root = S.ROOT
    print("voices:")
    vox, duck, caps, talk = S.voices(LINES, DUR)
    print("music + sfx...")
    S.finish(DUR, vox, duck, music(), sfx(), os.path.join(root, "renders", "angel_who_fell_audio.wav"), caps, talk,
             os.path.join(root, "src", "fall", "captions.json"), os.path.join(root, "src", "fall", "talk.json"))


if __name__ == "__main__":
    main()
