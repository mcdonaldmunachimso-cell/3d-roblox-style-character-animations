"""Soundtrack, captions and mouth timing for "The Pizza Man Came Back" (Part 2, 82 s, cartoon horror).

Run:  .venv/bin/python tools/make_audio_pizza2.py
  -> renders/pizza2_audio.wav, src/pizza2/captions.json, src/pizza2/talk.json
Original music only. Light voices only. Every sound is built from tones and soft filtered noise (no crackle).
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sweet as S  # noqa: E402
import make_audio_allies as AL  # noqa: E402
import make_audio_horror as H  # noqa: E402
import make_audio_pizza as PZ  # noqa: E402  (ding_dong, bleep, tv_murmur, thump)

DUR = 82.0
N = int(S.SR * DUR)
SR = S.SR
place = S.place
tone, slide, whoosh = AL.tone, AL.slide, AL.whoosh

S.VOICES.update({"narrator": "bf_emma", "ozzie": "af_aoede", "pip": "af_bella", "pizza": "bf_isabella", "operator": "af_sarah"})
S.PITCH.update({"narrator": 1.0, "ozzie": 2.0, "pip": 3.5, "pizza": -1.0, "operator": 0.5})
S.SPEED.update({"narrator": 0.95, "ozzie": 1.0, "pip": 1.05, "pizza": 0.84, "operator": 1.0})
S.PAN.update({"ozzie": -0.1, "pip": 0.2, "pizza": 0.0, "operator": 0.25})
S.LP_CUT = 7600

KNOCKS = [12.3, 12.9, 13.5]
CUT, POWER, BONK, RUN = 28.2, 66.8, 54.8, 63.6
LINES = [
    (0.3, "narrator", "Last time... the Pizza Man picked the *wrong house*.", 3.9, 0.5),
    (4.2, "narrator", "But he didn't stay down...", 6.5, 0.5),
    (6.8, "pizza", "Hehehe...", 7.9, 0.8),
    (8.3, "pip", "Do you think he's *gone*?", 10.0),
    (10.3, "ozzie", "He's gone.", 11.6),
    (14.0, "pip", "...Ozzie?", 14.9),
    (16.2, "pip", "There's... *nobody* there.", 18.7),
    (20.9, "ozzie", "Pip... don't look at the *window*.", 22.9),
    (23.3, "pizza", "Did somebody order... *DESSERT*?", 26.7, 0.8),
    (27.1, "pip", "*AAAAH*!", 28.0, 0.7),
    (29.2, "pip", "He cut the *POWER*!", 30.9, 0.8),
    (31.3, "ozzie", "Okay. Now I'm a *little* worried.", 34.0),
    (34.4, "pip", "I'm calling for *help*!", 36.6, 0.8),
    (37.4, "operator", "Emergency. What's your *emergency*?", 39.7, 0.85),
    (39.9, "pip", "A pizza man is trying to get *in*!", 42.3, 0.8),
    (42.6, "operator", "Help is on the way. *Lock* the door and stay inside.", 45.9, 0.85),
    (46.6, "pizza", "Little boy... let me *in*...", 49.8, 0.8),
    (50.2, "pip", "Not the pan *AGAIN*!", 51.8, 0.8),
    (52.0, "ozzie", "It worked last time.", 53.8),
    (55.2, "pizza", "*OWWWW*!", 56.7, 0.7),
    (57.4, "pip", "The police! They're *HERE*!", 59.8, 0.8),
    (62.6, "pizza", "Uh oh.", 63.6, 0.85),
    (67.4, "pip", "He left *something*...", 69.4),
    (70.6, "ozzie", "Free cake.", 71.7),
    (72.0, "pip", "Ozzie... *read* it.", 73.6),
    (75.8, "narrator", "He picked the wrong house... *twice*.", 78.6, 0.5),
    (79.0, "narrator", "...and he's not *done*.", 81.2, 0.55),
]


def siren(dur, amp=0.06):
    n = int(dur * SR); t = np.arange(n) / SR
    f = 720 + 230 * (np.sin(2 * np.pi * t / 0.9) > 0)
    f = S.lp_fast(f.astype(float), 30)                         # smooth the swaps so there is no click
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.25 * np.sin(2 * np.pi * np.cumsum(2 * f) / SR)
    return x * amp


def dtmf(amp=0.04):
    n = int(0.12 * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 770 * t) + np.sin(2 * np.pi * 1336 * t)) * S.env(n, 0.005, 0.02) * amp


def ring(amp=0.04):
    n = int(1.0 * SR); t = np.arange(n) / SR
    x = (np.sin(2 * np.pi * 440 * t) + np.sin(2 * np.pi * 480 * t)) * S.env(n, 0.01, 0.05)
    return x * amp


def engine(dur, amp=0.05):
    n = int(dur * SR); t = np.arange(n) / SR
    f = 55 + 25 * np.clip(t / dur, 0, 1)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.5 * np.sin(2 * np.pi * np.cumsum(2 * f) / SR)
    return S.lp_fast(x, 400) * S.env(n, 0.6, 0.8) * amp


def music():
    m = np.zeros((N, 2))
    tune = [(64, 1), (67, 1), (66, 1), (62, 1), (64, 1.5), (None, 0.5), (60, 1), (59, 1), (57, 2)]   # the Part 1 music-box tune
    place(m, H.drone(12.0, 38, 0.1), 0.0)
    S.melody(m, tune, 0.3, 0.42, S.box, 0.34, 0.2)
    S.melody(m, tune, 8.2, 0.42, S.box, 0.22, -0.2)
    place(m, H.drone(16.0, 39, 0.11), 12.0)
    S.heartbeat(m, 19.0, 46.0, 66, 0.26, 0.99)
    place(m, H.drone(18.0, 37, 0.13), 28.2)
    place(m, H.drone(10.5, 36, 0.13), 46.0)
    S.progression(m, [[57, 60, 64], [56, 59, 64], [57, 60, 64], [58, 62, 65]], 50.0, 54.6, 0.9, pad=0.06, arp=8, arp_amp=0.12, arp_oct=12, bass=0.1)
    goofy = [(72, 0.5), (76, 0.5), (79, 0.5), (76, 0.5), (74, 0.5), (77, 0.5), (81, 1), (79, 0.5), (77, 0.5), (76, 0.5), (74, 0.5), (72, 1.5)]
    S.melody(m, goofy, 63.6, 0.3, S.box, 0.26, 0.1)
    S.melody(m, goofy, 67.0, 0.32, S.keys, 0.2, -0.1)
    S.drums(m, 63.6, 72.0, 124, kick=0.09, snare=0.05, shake=0.025)
    place(m, H.drone(9.0, 35, 0.15), 73.0)
    return m


def sfx():
    s = np.zeros((N, 2))
    r = np.random.default_rng(21)
    place(s, H.wind(DUR, 0.045), 0.0)
    S.crickets(s, 0.0, 8.0, 0.02); S.crickets(s, 15.0, 19.0, 0.018); S.crickets(s, 74.0, DUR - 0.2, 0.02)
    for t in (3.0, 9.5, 19.5, 32.5, 44.0, 48.5, 70.5): place(s, H.creak(0.026, 150 + 60 * r.random(), 230 + 80 * r.random(), 0.8 + 0.6 * r.random()), t, 1, r.random() - 0.5)
    place(s, PZ.tv_murmur(4.5, 0.014), 8.0)
    for k in range(14): place(s, PZ.bleep(600 + 300 * (k % 4), 0.025), 8.2 + k * 0.17 + 0.05 * r.random(), 1, -0.1)
    place(s, whoosh(3.6, 0.09), 0.05)
    place(s, H.creak(0.05, 120, 200, 2.0), 5.2)                        # he rises, stiff as a board
    place(s, H.sting(0.26), 5.4)
    for k in KNOCKS: place(s, PZ.thump(0.45), k); place(s, tone(150, 0.07, 0.05), k + 0.01)
    place(s, H.sting(0.22), 12.35)
    place(s, H.creak(0.035, 160, 260, 0.9), 15.4)
    for k in range(6): place(s, AL.stomp(0.06), 19.0 + k * 0.23, 1, 0.2)
    place(s, H.sting(0.34), 20.5)
    place(s, H.sting(0.3), 23.3)
    place(s, PZ.thump(0.5), CUT); place(s, slide(120, 40, 0.8, 0.07), CUT)   # the power cuts out
    for k in range(4): place(s, dtmf(0.035), 35.4 + k * 0.18)
    place(s, ring(0.035), 36.2)
    place(s, H.tick(0.08), 45.2); place(s, tone(900, 0.05, 0.05), 45.22)    # click: locked
    place(s, H.creak(0.05, 200, 340, 0.6), 46.4)                       # the mail slot flap
    for k in range(8): place(s, H.creak(0.018, 260, 300, 0.25), 47.0 + k * 0.4, 1, 0.2)
    place(s, whoosh(0.3, 0.18), BONK - 0.3)
    place(s, AL.bonk(0.55), BONK); place(s, S.box(91, 1.2, 0.25), BONK); place(s, S.box(84, 1.4, 0.2), BONK + 0.01)
    place(s, slide(900, 300, 0.4, 0.06), BONK + 0.2)
    sir = siren(16.0, 0.07)
    sir *= np.clip(np.linspace(-0.1, 1.4, len(sir)), 0, 1)
    sir[-int(3 * SR):] *= np.linspace(1, 0, int(3 * SR))
    place(s, sir, 56.5)
    place(s, engine(4.5, 0.05), 59.0); place(s, slide(1800, 1200, 0.6, 0.025), 62.8)   # brakes
    place(s, H.sting(0.2), 62.6)
    for k in range(12): place(s, AL.stomp(0.14), RUN + k * 0.2, 1, 0.4)
    place(s, slide(40, 120, 0.6, 0.06), POWER); place(s, H.hum(4.0, 0.008), POWER)   # the power comes back
    place(s, PZ.tv_murmur(3.0, 0.01, 9), POWER)
    place(s, H.creak(0.05, 140, 300, 0.7), 67.0)
    place(s, S.box(79, 1.0, 0.15), 70.4); place(s, S.box(84, 1.2, 0.12), 70.55)
    place(s, H.sting(0.34), 73.6)
    place(s, H.sting(0.36), 77.6); place(s, H.drone(4.0, 33, 0.12), 77.6)
    return s


def main():
    root = S.ROOT
    vox, duck, caps, talk = S.voices(LINES, DUR)
    caps.append({"start": KNOCKS[0], "end": KNOCKS[-1] + 0.45, "text": "KNOCK. KNOCK. KNOCK.", "red": True, "who": "sfx"})
    caps.append({"start": BONK, "end": BONK + 0.4, "text": "BONK!", "red": True, "who": "sfx"})
    caps.sort(key=lambda c: c["start"])
    for i, c in enumerate(caps[:-1]):
        c["end"] = min(c["end"], caps[i + 1]["start"])
    S.finish(DUR, vox, duck, music(), sfx(), os.path.join(root, "renders", "pizza2_audio.wav"), caps, talk,
             os.path.join(root, "src", "pizza2", "captions.json"), os.path.join(root, "src", "pizza2", "talk.json"))


if __name__ == "__main__":
    main()
