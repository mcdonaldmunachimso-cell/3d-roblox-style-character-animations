"""Soundtrack, captions and mouth timing for "The One Who Stood" (50.5 s, a story about life).

Run:  .venv/bin/python tools/make_audio_war.py
  -> renders/one_who_stood_audio.wav, src/war/captions.json, src/war/talk.json
Lines: (start, who, text, latest end[, gain[, background]]). *word* = red caps caption.
Light voices only (the user's rule): a warm soft narrator, light kid voices. No noise-burst effects (no crackle).
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sweet as S  # noqa: E402

DUR = 50.5
N = int(S.SR * DUR)
SR = S.SR
place = S.place

S.VOICES.update({"narrator": "af_heart", "hero": "af_sky", "npc_green": "af_river", "npc_red": "af_kore", "npc_pink": "af_bella",
                 "npc_yellow": "af_alloy", "npc_white": "af_nova", "npc_orange": "af_jessica", "npc_stranger": "bf_isabella",
                 "soldier": "af_nova"})
S.PITCH.update({"hero": 2.5, "npc_green": 3.0, "npc_red": 2.5, "npc_pink": 2.0, "npc_yellow": 3.5, "npc_white": 2.5,
                "npc_orange": 2.0, "npc_stranger": 0.5, "soldier": 1.0})
S.SPEED.update({"narrator": 0.92})
S.LP_CUT = 5200     # soft "s" sounds (no harsh hiss on phones)
S.PAN.update({"soldier": 0.0})

HITS = [30.38, 31.09, 31.80, 32.51, 33.21]
CAP_HIT = 34.25

LINES = [
    (0.4, "narrator", "This is the story of one man...", 2.9),
    (3.0, "narrator", "...who fought a *war*. And *won*.", 5.5),
    (5.9, "narrator", "He was not a soldier.", 7.4),
    (7.5, "narrator", "Just a kind man, in a small, happy town.", 9.9),
    (10.4, "narrator", "Then one night...", 11.9),
    (12.2, "narrator", "...an *army* came.", 14.2),
    (15.2, "npc_pink", "*RUN*!", 15.9),
    (16.0, "npc_green", "They're coming! Run!", 17.5),
    (17.6, "npc_red", "Hide! Everybody hide!", 18.9),
    (19.4, "narrator", "Everyone ran...", 20.7),
    (20.9, "narrator", "...except *one* man.", 22.2),
    (22.3, "hero", "This is my *home*.", 23.65),
    (23.75, "hero", "I will *not* run.", 24.95),
    (25.0, "npc_stranger", "One man? Against *all* of us?", 26.75),
    (26.8, "soldier", "Ha ha ha ha!", 27.8, 1.0, True),
    (27.9, "npc_stranger", "*CHARGE*!", 28.8),
    (29.7, "narrator", "He was not the *biggest*.", 31.4),
    (31.6, "narrator", "He was not the *strongest*.", 33.2),
    (33.4, "narrator", "But he *never*...", 34.6),
    (34.9, "narrator", "...gave *up*.", 36.0),
    (36.4, "narrator", "By morning...", 37.6),
    (37.8, "narrator", "...the army was *gone*.", 39.6),
    (40.4, "npc_yellow", "Hooray!", 41.2, 1.0, True),
    (40.6, "npc_white", "Yay!", 41.3, 1.0, True),
    (40.9, "npc_green", "You did it!", 41.9),
    (42.0, "npc_pink", "You saved us!", 43.2),
    (43.4, "hero", "We're *safe* now.", 44.5),
    (44.7, "narrator", "Life will send you *battles*.", 46.5),
    (46.6, "narrator", "You don't have to be the biggest...", 48.4),
    (48.5, "narrator", "...you just have to *stand*.", 50.3),
]


# ---------------------------------------------------------------- sounds (all smooth: no noise clicks)
def tone(f, dur, amp=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    ph = 2 * np.pi * np.cumsum(np.broadcast_to(f, n) if np.ndim(f) else np.full(n, f)) / SR
    return np.sin(ph) * np.minimum(1, t / 0.004) * np.minimum(1, (dur - t) / 0.05) * amp


def clang(amp=0.5):
    """A sword on a shield: bright metal ring with a soft start."""
    n = int(1.4 * SR); t = np.arange(n) / SR
    x = np.zeros(n)
    for f, d, w in ((523, 3.0, 1.0), (1318, 4.5, 0.6), (2210, 6.0, 0.4), (3480, 9.0, 0.25), (785, 3.5, 0.5)):
        x += np.sin(2 * np.pi * f * t + f) * np.exp(-t * d) * w
    x *= np.minimum(1, t / 0.003)
    return S.lp_fast(x, 6000) * amp * 0.35


def whoosh(dur=0.5, amp=0.25):
    n = int(dur * SR); t = np.arange(n) / SR
    return S.lp_fast(S.rng.standard_normal(n), 1500) * np.sin(np.pi * t / dur) ** 2 * amp


def taiko(amp=0.5):
    n = int(0.9 * SR); t = np.arange(n) / SR
    x = np.sin(2 * np.pi * np.cumsum(70 + 60 * np.exp(-t * 18)) / SR) * np.exp(-t * 5)
    return x * np.minimum(1, t / 0.003) * amp


def wind(dur, amp=0.05):
    n = int(dur * SR); t = np.arange(n) / SR
    x = S.lp_fast(S.rng.standard_normal(n), 500) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.23 * t))
    return x * np.minimum(1, t / 1.0) * np.minimum(1, (dur - t) / 1.0) * amp


# ---------------------------------------------------------------- music
def ch(root, minor=False):
    return [root, root + (3 if minor else 4), root + 7]


def music():
    m = np.zeros((N, 2))
    # peace: warm C major piano and strings
    S.progression(m, [ch(48), ch(45, True), ch(41), ch(43)], 0.0, 10.2, 2.5, pad=0.14, arp=8, arp_amp=0.22, bass=0.25)
    # night: low D minor drone, war drums marching in
    place(m, S.strings([38, 45, 50], 9.6, 700, attack=1.5), 10.0, 0.22)
    place(m, S.strings([50, 53, 57], 9.0, 900, attack=3.0), 10.6, 0.12)
    t = 10.2
    while t < 19.0:
        place(m, taiko(0.45 + 0.3 * (t - 10) / 9), t)
        place(m, taiko(0.25), t + 0.33)
        t += 0.667
    # standing alone: heartbeat and a held chord
    place(m, S.soft_boom(0.6), 19.1)
    S.heartbeat(m, 19.3, 24.6, 64, 0.45, 0.99)
    place(m, S.strings([38, 50, 53, 57], 9.4, 1000, attack=2.5), 19.2, 0.2)
    place(m, S.strings([62, 65, 69], 4.0, 1400, attack=2.0), 24.6, 0.1)
    place(m, S.swell(1.4, 0.5), 27.0)
    # the battle: fast drums and strings, D minor -> Bb -> C -> A
    S.drums(m, 28.4, 36.0, 140, kick=0.4, snare=0.22, shake=0.03)
    t, prog = 28.4, [ch(50, True), ch(46), ch(48), ch(45)]
    i = 0
    while t < 36.0:
        place(m, S.strings(prog[i % 4], 1.9, 1800, attack=0.08), t, 0.22)
        place(m, S.strings([prog[i % 4][0] - 12], 1.9, 600, attack=0.05), t, 0.25)
        t += 1.714; i += 1
    S.melody(m, [(74, 1), (77, 1), (76, 2), (72, 1), (74, 1), (69, 2), (74, 1), (77, 1), (81, 2), (79, 1), (77, 1), (76, 2)],
             28.6, 60 / 140 * 1.0, lambda mi, d, a: S.strings([mi], d, 2400, attack=0.04) * a, 0.16)
    place(m, S.strings([50, 57, 62, 66, 69], 3.0, 2400, attack=0.05), 34.9, 0.22)       # he raises the sword: D major!
    S.sparkle(m, 35.0, 0.3, 86)
    # sunrise
    place(m, S.strings([50, 54, 57, 62], 4.6, 1300, attack=1.5), 36.2, 0.2)
    S.melody(m, [(74, 2), (78, 2), (81, 4)], 36.6, 0.5, S.box, 0.18)
    # the town is safe: triumphant D major
    S.progression(m, [ch(50), ch(43), ch(45), ch(50)], 40.4, DUR, 2.4, pad=0.17, arp=8, arp_amp=0.2, bass=0.3)
    S.drums(m, 40.4, 47.6, 100, kick=0.22, snare=0.1, shake=0.03)
    S.melody(m, [(74, 1), (78, 1), (81, 2), (79, 1), (78, 1), (76, 2), (74, 1), (78, 1), (81, 1), (86, 3)], 40.6, 0.6, S.box, 0.2)
    place(m, S.strings([50, 57, 62, 66], 3.6, 1600, attack=1.2), 46.8, 0.16)
    return m


def sfx():
    s = np.zeros((N, 2))
    S.birds(s, 0.0, 10.0, 0.05)
    place(s, whoosh(2.7, 0.2), 0.05)                         # incoming: the camera dives down
    S.crickets(s, 10.0, 28.0, 0.012)
    place(s, wind(26.0, 0.05), 10.0)
    t, k = 10.0, 0
    while t < 19.0:                                          # marching boots
        place(s, S.soft_kick(0.05), t, pan=(-0.3, 0.3)[k % 2]); t += 0.333; k += 1
    for j in range(16):                                      # running feet
        place(s, S.soft_kick(0.06), 15.0 + j * 0.24, pan=(-0.5, 0.5)[j % 2])
    for j in range(20):                                      # the charge
        place(s, S.soft_kick(0.08), 28.6 + j * 0.2, pan=(-0.2, 0.2)[j % 2])
    for th in HITS:
        place(s, whoosh(0.35, 0.2), th - 0.32)
        place(s, clang(0.55), th, 1, -0.2)
        place(s, clang(0.4), th + 0.03, 1, 0.25)
        place(s, taiko(0.35), th)
    place(s, whoosh(0.4, 0.25), CAP_HIT - 0.35)
    place(s, clang(0.7), CAP_HIT)
    place(s, S.soft_boom(0.55), CAP_HIT)
    for j in range(14):                                      # the army runs away
        place(s, S.soft_kick(0.04), 37.2 + j * 0.2, pan=(-0.3, 0.3)[j % 2])
    S.birds(s, 36.2, DUR, 0.06)
    for j in range(10):                                      # the town runs back
        place(s, S.soft_kick(0.05), 40.5 + j * 0.18, pan=(-0.4, 0.4)[j % 2])
    return s


def main():
    root = S.ROOT
    print("voices:")
    vox, duck, caps, talk = S.voices(LINES, DUR)
    print("music + sfx...")
    S.finish(DUR, vox, duck, music(), sfx(), os.path.join(root, "renders", "one_who_stood_audio.wav"), caps, talk,
             os.path.join(root, "src", "war", "captions.json"), os.path.join(root, "src", "war", "talk.json"))


if __name__ == "__main__":
    main()
