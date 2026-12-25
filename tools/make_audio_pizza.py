"""Soundtrack, captions and mouth timing for "The Pizza Man... Picked the Wrong House" (56 s, cartoon horror, episode 2).

Run:  .venv/bin/python tools/make_audio_pizza.py
  -> renders/pizza_audio.wav, src/pizza/captions.json, src/pizza/talk.json
Original music only. Light voices only. Every sound is built from tones and soft filtered noise (no crackle).
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sweet as S  # noqa: E402
import make_audio_allies as AL  # noqa: E402
import make_audio_horror as H  # noqa: E402  (drone, sting, crunch, hum, wind, creak, tick)

DUR = 56.0
N = int(S.SR * DUR)
SR = S.SR
place = S.place
tone, slide, whoosh = AL.tone, AL.slide, AL.whoosh

S.VOICES.update({"narrator": "bf_emma", "ozzie": "af_aoede", "pip": "af_bella", "pizza": "bf_isabella"})
S.PITCH.update({"narrator": 1.0, "ozzie": 2.0, "pip": 3.5, "pizza": -1.0})
S.SPEED.update({"narrator": 0.95, "ozzie": 1.0, "pip": 1.05, "pizza": 0.84})
S.PAN.update({"ozzie": -0.1, "pip": 0.2, "pizza": 0.0})
S.LP_CUT = 7600

BONK = 38.45
LINES = [
    (0.3, "narrator", "Mom and Dad went out on a *date* tonight...", 3.5, 0.55),
    (3.8, "narrator", "They left one rule... *don't* open the door.", 6.5, 0.5),
    (6.8, "narrator", "Pip watched TV. Ozzie played games.", 9.5, 0.55),
    (10.6, "pip", "Who's *that*?", 11.8),
    (12.3, "pizza", "Pizza *delivery*...", 14.6),
    (15.0, "pip", "We didn't order *pizza*.", 17.2),
    (17.6, "pizza", "It's free... just open... the *door*.", 20.3),
    (20.5, "pip", "Ozzie... there's a *man* outside!", 22.0, 0.85),
    (22.1, "ozzie", "Tell him we don't want any.", 23.3),
    (23.9, "pip", "*AAAAH*!", 24.8, 0.75),
    (25.0, "pizza", "Open... the... *DOOR*!", 26.3, 0.8),
    (28.0, "pip", "Ozzie, *do* something!", 29.5, 0.85),
    (29.8, "ozzie", "Ugh. I was about to *win*.", 31.9),
    (32.3, "pip", "What are you *doing*?!", 33.6, 0.85),
    (33.8, "ozzie", "Getting the door.", 34.9),
    (36.4, "pizza", "Hello... little *boy*...", 38.1, 0.85),
    (39.6, "pizza", "Ooooh... pretty *stars*...", 41.4, 0.85),
    (42.8, "ozzie", "Thanks for the *pizza*.", 44.5),
    (45.8, "ozzie", "Want a slice?", 46.9),
    (47.2, "pip", "...Is it *pepperoni*?", 48.8),
    (49.5, "pip", "Best. Brother. *Ever*.", 50.9),
    (51.3, "narrator", "He picked the *wrong house*...", 53.3, 0.55),
    (53.6, "narrator", "...but he's still *out there*.", 55.6, 0.6),
]


def ding_dong(amp=0.3):
    return np.concatenate([S.box(76, 0.55, 1.0)[: int(0.5 * SR)], S.box(72, 1.6, 1.0)]) * amp


def bleep(f, amp=0.03):
    n = int(0.07 * SR); t = np.arange(n) / SR
    return np.sign(np.sin(2 * np.pi * f * t)) * S.env(n, 0.003, 0.02) * amp * 0.6


def tv_murmur(dur, amp=0.012, seed=5):
    n = int(dur * SR); t = np.arange(n) / SR; r = np.random.default_rng(seed)
    x = S.lp_fast(S.lp_fast(r.standard_normal(n), 900), 900); x /= np.max(np.abs(x)) + 1e-9
    syll = 0.5 + 0.5 * np.sin(2 * np.pi * 4.3 * t) * np.sin(2 * np.pi * 1.1 * t + 2)
    return x * syll * S.env(n, 0.3, 0.3) * amp


def thump(amp=0.4):
    n = int(0.5 * SR); t = np.arange(n) / SR
    f = 95 * np.exp(-t * 6) + 45
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9) * np.minimum(1, t / 0.004) * amp


def music():
    m = np.zeros((N, 2))
    tune = [(64, 1), (67, 1), (66, 1), (62, 1), (64, 1.5), (None, 0.5), (60, 1), (59, 1), (57, 2)]   # original music-box tune
    place(m, H.drone(12.0, 40, 0.08), 0.0)
    S.melody(m, tune, 0.3, 0.42, S.box, 0.36, 0.2)
    place(m, H.drone(11.0, 39, 0.11), 9.6)
    S.melody(m, tune, 12.2, 0.5, S.box, 0.22, -0.2)
    S.heartbeat(m, 20.4, 35.0, 66, 0.28, 0.985)
    place(m, H.drone(16.0, 38, 0.13), 20.4)
    S.progression(m, [[57, 60, 64], [56, 59, 64], [57, 60, 64], [58, 62, 65]], 35.0, 38.4, 0.85, pad=0.07, arp=8, arp_amp=0.12, arp_oct=12, bass=0.1)
    # after the bonk: a silly, bouncy tune
    goofy = [(72, 0.5), (76, 0.5), (79, 0.5), (76, 0.5), (74, 0.5), (77, 0.5), (81, 1), (79, 0.5), (77, 0.5), (76, 0.5), (74, 0.5), (72, 1.5)]
    S.melody(m, goofy, 42.6, 0.32, S.box, 0.32, 0.1)
    S.melody(m, goofy, 46.4, 0.32, S.keys, 0.22, -0.1)
    S.drums(m, 42.6, 50.8, 120, kick=0.1, snare=0.05, shake=0.025)
    place(m, H.drone(5.5, 37, 0.15), 50.5)
    return m


def sfx():
    s = np.zeros((N, 2))
    r = np.random.default_rng(11)
    # ---- the creepy bed: wind, crickets, a creaky old house
    place(s, H.wind(DUR, 0.045), 0.0)
    S.crickets(s, 0.0, 6.0, 0.02); S.crickets(s, 17.4, 20.4, 0.02); S.crickets(s, 50.8, DUR - 0.2, 0.02)
    for t in (2.0, 8.5, 14.0, 22.8, 31.0, 47.5): place(s, H.creak(0.028, 150 + 60 * r.random(), 230 + 80 * r.random(), 0.8 + 0.6 * r.random()), t, 1, (r.random() - 0.5))
    place(s, H.hum(12.0, 0.006), 3.6)
    place(s, tv_murmur(5.0, 0.014), 6.6); place(s, tv_murmur(4.0, 0.01, 7), 45.6)
    for k in range(18): place(s, bleep(600 + 300 * (k % 4), 0.025), 6.8 + k * 0.17 + 0.05 * r.random(), 1, -0.1)   # Ozzie's game
    for k in range(6): place(s, bleep(500 + 200 * (k % 3), 0.02), 20.6 + k * 0.3, 1, -0.1)
    # ---- story sounds
    place(s, whoosh(3.2, 0.09), 0.05)
    place(s, ding_dong(0.32), 9.8)
    place(s, H.sting(0.22), 9.9)
    place(s, H.sting(0.26), 12.1)
    for k in range(6): place(s, AL.stomp(0.06), 20.5 + k * 0.24, 1, 0.2)
    place(s, H.sting(0.34), 23.85)
    for b in (26.5, 27.1, 27.7, 28.5): place(s, thump(0.5), b); place(s, tone(140, 0.08, 0.06), b + 0.01)
    place(s, H.tick(0.08), 30.0)                                      # the console clicks off
    for k in range(4): place(s, AL.stomp(0.05), 31.0 + k * 0.25)
    place(s, tone(1200, 0.12, 0.05), 32.6); place(s, tone(900, 0.2, 0.04), 32.62)   # pan clink
    for k in range(4): place(s, AL.stomp(0.05), 34.9 + k * 0.1)
    place(s, H.creak(0.06, 140, 300, 0.7), OPEN := 35.3)
    place(s, H.sting(0.24), 36.2)
    place(s, whoosh(0.35, 0.18), BONK - 0.35)
    place(s, AL.bonk(0.55), BONK); place(s, S.box(91, 1.2, 0.25), BONK); place(s, S.box(84, 1.4, 0.2), BONK + 0.01)
    for k in range(6): place(s, AL.tweet(0.12), BONK + 0.4 + k * 0.45, 1, (k % 2 - 0.5) * 0.8)   # cartoon birds around his head
    place(s, slide(500, 180, 0.6, 0.08), 41.4)
    place(s, thump(0.55), 41.95); place(s, AL.stomp(0.25), 41.97)
    place(s, AL.stomp(0.12), 42.3)                                    # catch
    place(s, thump(0.5), 45.28); place(s, tone(120, 0.1, 0.06), 45.29)   # slam
    for k in range(5): place(s, H.crunch(0.1, k), 49.7 + k * 0.32, 1, -0.1)
    for k in range(5): place(s, AL.tweet(0.06), 51.2 + k * 0.5, 1, 0.3)
    place(s, H.sting(0.36), 52.6)
    place(s, H.drone(3.0, 33, 0.12), 52.6)
    return s


def main():
    root = S.ROOT
    vox, duck, caps, talk = S.voices(LINES, DUR)
    caps.append({"start": BONK, "end": BONK + 0.95, "text": "BONK!", "red": True, "who": "sfx"})
    caps.sort(key=lambda c: c["start"])
    for i, c in enumerate(caps[:-1]):                                 # no overlaps around the BONK caption
        c["end"] = min(c["end"], caps[i + 1]["start"])
    S.finish(DUR, vox, duck, music(), sfx(), os.path.join(root, "renders", "pizza_audio.wav"), caps, talk,
             os.path.join(root, "src", "pizza", "captions.json"), os.path.join(root, "src", "pizza", "talk.json"))


if __name__ == "__main__":
    main()
