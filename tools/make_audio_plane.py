"""Soundtrack, captions and mouth timing for "Flight 404" (46.5 s, funny): my little brother finds the cockpit buttons.

Run:  .venv/bin/python tools/make_audio_plane.py
  -> renders/flight404_audio.wav, src/plane/captions.json, src/plane/talk.json
Light voices only. No noise-burst effects (no crackle).
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sweet as S  # noqa: E402

DUR = 46.5
N = int(S.SR * DUR)
SR = S.SR
place = S.place
PRESS, ROLL0, ROLL1, PULL, BACK0, BACK1, TOUCH, HAT = 15.5, 16.7, 19.6, 32.3, 33.2, 35.0, 36.9, 39.2

S.VOICES.update({"narrator": "af_heart", "hero": "af_sky", "npc_green": "af_river", "npc_red": "af_kore", "npc_pink": "af_bella",
                 "npc_white": "bf_emma", "npc_stranger": "bf_isabella"})
S.PITCH.update({"hero": 2.0, "npc_green": 3.5, "npc_red": 2.0, "npc_pink": 1.5, "npc_white": 0.5, "npc_stranger": 0.5})
S.SPEED.update({"narrator": 0.95, "npc_white": 0.95})
S.LP_CUT = 5200

LINES = [
    (0.4, "narrator", "This was supposed to be a *normal* flight.", 3.9),
    (4.7, "npc_pink", "Peanuts? Pretzels? ...Peanuts?", 7.0),
    (7.3, "narrator", "Then my little brother saw the cockpit...", 9.5),
    (9.7, "npc_green", "Ooooh... *BUTTONS*!", 11.3),
    (11.6, "npc_stranger", "Kid, whatever you do... don't press the *red* one.", 14.4),
    (14.6, "npc_green", "This one?", 15.4),
    (15.7, "npc_stranger", "NOOOOO!", 16.6),
    (16.9, "narrator", "The plane did a *BARREL ROLL*!", 19.4, 0.82),
    (20.1, "npc_red", "My *SANDWICH*!", 21.7),
    (21.9, "npc_white", "Wheee! Best day since 1962!", 24.3),
    (24.6, "npc_pink", "...Peanuts?", 26.0),
    (26.2, "npc_stranger", "Which button did you press?!", 27.9),
    (28.0, "npc_green", "...Yes.", 28.8),
    (29.05, "npc_stranger", "That was so *DUMB*!", 30.2),
    (30.3, "hero", "Leo! Pull the *yellow* lever!", 32.1),
    (33.1, "narrator", "And just like that... we were fine.", 35.7, 0.82),
    (36.0, "narrator", "...Mostly.", 37.6, 0.85),
    (38.0, "npc_stranger", "Kid... you're *hired*.", 39.9),
    (40.3, "npc_white", "Can we do it *AGAIN*?!", 42.0),
    (42.2, "hero", "NO!", 43.2),
    (43.7, "narrator", "Follow for *more*!", 45.6),
]

def tone(f, dur, amp=1.0, kind="sine"):
    n = int(dur * SR); t = np.arange(n) / SR
    ph = 2 * np.pi * np.cumsum(np.broadcast_to(f, n) if np.ndim(f) else np.full(n, f)) / SR
    x = np.sin(ph) if kind == "sine" else np.sign(np.sin(ph)) * 0.6 if kind == "square" else (2 * ((ph / (2 * np.pi)) % 1) - 1) * 0.7
    e = np.minimum(1, t / 0.01) * np.minimum(1, (dur - t) / 0.05)
    return x * e * amp


def slide(f0, f1, dur, amp=0.5):
    n = int(dur * SR); t = np.arange(n) / SR
    f = np.geomspace(f0, f1, n) * (1 + 0.02 * np.sin(2 * np.pi * 7 * t))
    return tone(f, dur, amp)


def honk(amp=0.4):
    a = tone(392, 0.22, amp, "square") + tone(494, 0.22, amp, "square")
    out = np.zeros(int(0.6 * SR)); out[:len(a)] += a; out[int(0.3 * SR):int(0.3 * SR) + len(a)] += a
    return S.lp_fast(out, 2500)


def peck(amp=0.6):
    # v2: a soft wooden "tok" (the old noise click crackled)
    n = int(0.12 * SR); t = np.arange(n) / SR
    y = (np.sin(2 * np.pi * 1150 * t) + 0.4 * np.sin(2 * np.pi * 1730 * t)) * np.exp(-t * 55)
    y *= np.minimum(1, t / 0.003)
    return y * amp * 0.5


def tweet(amp=0.4):
    amp *= 0.65
    out = np.zeros(int(0.5 * SR))
    for i, (a, b) in enumerate(((2600, 4200), (3000, 4800))):
        s = slide(a, b, 0.11, amp)
        out[int(i * 0.17 * SR):int(i * 0.17 * SR) + len(s)] += s
    return out


def scratch(amp=0.6):
    # v2: a smooth cartoon "brakes" slide down (the old noise scratch crackled)
    s = slide(900, 110, 0.55, amp * 0.6) + 0.3 * slide(1350, 165, 0.55, amp * 0.6)
    return S.lp_fast(s, 3000)


def wahwah(amp=0.35):
    out = np.zeros(int(2.8 * SR)); t0 = 0
    for k, (f, d) in enumerate(((196, 0.45), (185, 0.45), (175, 0.45), (165, 1.3))):
        n = int(d * SR); t = np.arange(n) / SR
        vib = 1 + (0.03 * np.sin(2 * np.pi * 6 * t) if k == 3 else 0)
        x = S.lp_fast(tone(f * vib, d, amp, "saw"), 1200)
        out[t0:t0 + n] += x; t0 += n
    return out


def whoosh(dur=0.6, amp=0.3):
    n = int(dur * SR); t = np.arange(n) / SR
    return S.lp_fast(S.rng.standard_normal(n), 1800) * np.sin(np.pi * t / dur) ** 2 * amp


def boing(amp=0.4):
    n = int(0.5 * SR); t = np.arange(n) / SR
    return tone(220 * (1 + 0.5 * np.exp(-t * 6) * np.sin(2 * np.pi * 14 * t)), 0.5, amp) * np.exp(-t * 4)


# ---------------------------------------------------------------- bouncy music (C major, 116 bpm)
BPM = 116
BEAT = 60 / BPM
Cmaj, F, G, Am = [60, 64, 67], [60, 65, 69], [59, 62, 67], [60, 64, 69]
ROOTS = {0: 48, 1: 53, 2: 55, 3: 57}
PROG = [Cmaj, F, G, Cmaj, Am, F, G, G]
TUNE = [(72, 0.5), (74, 0.5), (76, 1), (79, 0.5), (76, 0.5), (74, 1), (72, 0.5), (74, 0.5), (76, 0.5), (74, 0.5), (72, 2),
        (79, 0.5), (81, 0.5), (79, 0.5), (76, 0.5), (77, 1), (74, 1), (76, 0.5), (74, 0.5), (71, 0.5), (74, 0.5), (72, 2)]


def bounce(m, t0, t1, amp=1.0, tune=True):
    t, bar = t0, 0
    roots = [48, 53, 55, 48, 57, 53, 55, 55]
    while t < t1 - 0.05:
        ch, r = PROG[bar % 8], roots[bar % 8]
        for b in range(4):
            tb = t + b * BEAT
            if tb >= t1: break
            if b % 2 == 0:
                place(m, S.keys(r - 12 + (7 if b == 2 else 0), 0.35, 1.0), tb, 0.5 * amp)       # oom
            else:
                for n in ch: place(m, S.keys(n, 0.22, 1.0), tb, 0.13 * amp, 0.2)              # pah
            place(m, S.shaker(0.035 * amp), tb + BEAT / 2)
        t += 4 * BEAT; bar += 1
    if tune:
        tt = t0 + 4 * BEAT
        while tt < t1 - 4:
            tt = S.melody(m, [(n, b) for n, b in TUNE], tt, BEAT, S.box, 0.2 * amp, 0.15)
    S.drums(m, t0, t1, BPM, kick=0.3 * amp, snare=0.13 * amp, shake=0.0)


TRACK = os.path.join(S.ROOT, "refs", "story5", "sad_bg_music.wav")   # the user's "roblox-story-bg" track


def chime(amp=0.3):
    """The airplane "ding-dong"."""
    out = np.zeros(int(1.6 * SR))
    for k, f in enumerate((784, 622)):
        n = int(1.1 * SR); t = np.arange(n) / SR
        x = (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)) * np.exp(-t * 3.5) * np.minimum(1, t / 0.004)
        j = int(k * 0.42 * SR); out[j:j + n] += x
    return out * amp


def big_boom(amp=0.7):
    """A deep meme-style "boom" (a falling sine, no noise)."""
    n = int(1.4 * SR); t = np.arange(n) / SR
    f = 38 + 70 * np.exp(-t * 9)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.2) * np.minimum(1, t / 0.006)
    x += 0.35 * np.sin(2 * np.pi * np.cumsum(f * 2) / SR) * np.exp(-t * 4)
    return np.tanh(x * 1.6) * amp


def dun(amp=0.3):
    """Dun dun DUNNN."""
    out = np.zeros(int(2.4 * SR))
    for k, (ms, d) in enumerate(((50, 0.22), (50, 0.22), (49, 1.3))):
        s = 0
        for m in (ms, ms + 3, ms + 7):
            s = s + S.lp_fast(tone(S.note(m), d, 1.0, "saw"), 1400)
        j = int((0, 0.3, 0.6)[k] * SR); out[j:j + len(s)] += s * amp / 3
    return out


def bonk(amp=0.5):
    n = int(0.35 * SR); t = np.arange(n) / SR
    f = 520 * np.exp(-t * 3)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 16) + 0.4 * np.sin(2 * np.pi * 1310 * t) * np.exp(-t * 30)
    return x * np.minimum(1, t / 0.003) * amp


def party_horn(amp=0.25):
    s = slide(520, 700, 0.5, amp)
    return S.lp_fast(s + 0.4 * slide(1040, 1400, 0.5, amp), 3000)


def beep(f, dur=0.09, amp=0.3):
    return tone(f, dur, amp)


def alarm(t0, t1, amp=0.12):
    out = np.zeros(int((t1 - t0) * SR) + SR); t = 0.0; i = 0
    while t < t1 - t0:
        s = S.lp_fast(tone(880 if i % 2 == 0 else 660, 0.22, amp, "square"), 2400)
        j = int(t * SR); out[j:j + len(s)] += s; t += 0.25; i += 1
    return out[:int((t1 - t0) * SR)]


def engine(dur, amp=0.1):
    n = int(dur * SR); t = np.arange(n) / SR
    x = S.lp_fast(S.rng.standard_normal(n), 300) * 2 + 0.3 * np.sin(2 * np.pi * 95 * t) + 0.15 * np.sin(2 * np.pi * 190 * t)
    return x * np.minimum(1, t / 0.6) * np.minimum(1, (dur - t) / 0.6) * amp


def music():
    m = np.zeros((N, 2))
    bounce(m, 0.0, 15.4, 0.9)                                     # happy flight
    place(m, scratch(0.5), 15.5)                                  # the record stops: he pressed it
    # the roll: a spinning slide-whistle loop, then panic polka (faster, minor-ish)
    for k in range(3):
        place(m, slide(500, 1500, 0.45, 0.16), ROLL0 + k * 0.95)
        place(m, slide(1500, 500, 0.45, 0.16), ROLL0 + 0.48 + k * 0.95)
    S.drums(m, 19.6, 32.2, 150, kick=0.26, snare=0.12, shake=0.03)
    t, prog = 19.6, [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59]]
    i = 0
    while t < 32.2:
        for b in range(4):
            tb = t + b * 0.4
            if tb >= 32.2: break
            if b % 2 == 0: place(m, S.keys(prog[i % 4][0] - 24, 0.3, 1.0), tb, 0.4)
            else:
                for n_ in prog[i % 4]: place(m, S.keys(n_, 0.2, 1.0), tb, 0.1, 0.2)
        t += 1.6; i += 1
    place(m, slide(300, 1200, 0.6, 0.2), PULL)                    # the lever: everything swings back
    bounce(m, 33.0, 35.8, 0.8, tune=False)
    bounce(m, 37.6, DUR, 0.9)
    place(m, wahwah(0.3), 36.05)                                  # sad trombone: "...Mostly."
    return m


def sfx():
    s = np.zeros((N, 2))
    place(s, whoosh(3.2, 0.25), 0.05)                              # incoming!
    place(s, engine(4.4, 0.1), 0.1)
    place(s, engine(2.4, 0.06), 4.5)
    for k in range(6):                                            # wheels of the cart
        place(s, peck(0.25), 4.8 + k * 0.4, pan=0.1)
    for k in range(6):                                            # Leo's footsteps
        place(s, S.soft_kick(0.07), 7.8 + k * 0.38)
    place(s, slide(400, 300, 0.25, 0.12), 9.0)                    # the door creaks
    for j, f in enumerate((1200, 1500, 1800)):                    # boop boop boop... (the buttons sparkle)
        place(s, beep(f, 0.08, 0.12), 10.2 + j * 0.12)
    place(s, beep(1046, 0.25, 0.35), PRESS)                       # BOOP
    place(s, alarm(PRESS + 0.2, PULL), PRESS + 0.2)
    place(s, whoosh(3.0, 0.3), ROLL0)
    place(s, engine(3.0, 0.12), ROLL0)
    place(s, boing(0.35), 20.6)                                   # the sandwich floats away
    place(s, bonk(0.45), 21.15)                                   # ...and hits the ceiling
    place(s, chime(0.28), 4.35)                                   # ding-dong
    place(s, dun(0.32), 12.9)                                     # "don't press the red one" dun dun DUNNN
    place(s, slide(1400, 400, 0.6, 0.2), 19.5)                    # upside down
    place(s, party_horn(0.3), 23.2)                               # "best day since 1962!"
    place(s, big_boom(0.75), 28.85)                               # "...Yes."  BOOM
    place(s, big_boom(0.75), 42.25)                               # "NO!"  BOOM
    for k in range(5): place(s, peck(0.2), 24.7 + k * 0.08, pan=0.2)   # peanuts rattle
    place(s, S.soft_kick(0.3), PULL)
    place(s, whoosh(2.0, 0.28), BACK0)
    place(s, engine(2.8, 0.1), 33.0)
    place(s, S.soft_boom(0.5), TOUCH)                             # touch down
    place(s, boing(0.4), TOUCH + 0.05)
    place(s, boing(0.3), TOUCH + 0.62)
    place(s, boing(0.22), TOUCH + 1.2)
    place(s, slide(600, 1200, 0.25, 0.18), HAT - 0.1)             # the hat goes on
    S.sparkle(s, HAT + 0.05, 0.25, 86)
    return s


def main():
    root = S.ROOT
    print("voices:")
    vox, duck, caps, talk = S.voices(LINES, DUR)
    print("music + sfx...")
    S.finish(DUR, vox, duck, music(), sfx(), os.path.join(root, "renders", "flight404_audio.wav"), caps, talk,
             os.path.join(root, "src", "plane", "captions.json"), os.path.join(root, "src", "plane", "talk.json"))


if __name__ == "__main__":
    main()
