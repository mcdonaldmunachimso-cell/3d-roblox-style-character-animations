"""Soundtrack, captions and mouth timing for "Single in This Town" (41.5 s, funny):
everybody in town has a girlfriend or boyfriend (even grandma and grandpa) except me.

Run:  .venv/bin/python tools/make_audio_single.py
  -> renders/single_audio.wav, src/single/captions.json, src/single/talk.json
Light voices only. No noise-burst effects (no crackle). "Me" narrates in my own voice.
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sweet as S  # noqa: E402

DUR = 56.0
N = int(S.SR * DUR)
SR = S.SR
place = S.place

S.VOICES.update({"narrator": "af_sky", "hero": "af_sky", "npc_red": "af_kore", "npc_white": "bf_emma", "npc_stranger": "bf_isabella",
                 "npc_orange": "bf_lily", "npc_yellow": "af_nova", "npc_pink": "af_bella", "npc_green": "af_river", "msg": "af_heart"})
S.PITCH.update({"narrator": 2.0, "hero": 2.0, "npc_red": 2.0, "npc_white": 0.5, "npc_stranger": 0.0, "npc_orange": 0.0,
                "npc_yellow": 2.5, "npc_pink": 1.0, "npc_green": 1.0, "msg": 0.5})
S.SPEED.update({"narrator": 0.98, "npc_white": 0.92, "npc_orange": 0.92, "msg": 0.9})
S.LP_CUT = 5200

LINES = [
    (0.4, "narrator", "In this town... *everybody* has a girlfriend.", 3.6),
    (3.9, "narrator", "Everybody... except *me*.", 5.9),
    (6.2, "narrator", "Everybody goes to the party...", 8.0),
    (8.3, "narrator", "...and I stay in the house. *Studying*.", 10.9),
    (11.2, "npc_red", "Bro! Come to the *party*!", 12.8),
    (13.0, "hero", "I can't. I'm *working*.", 14.7),
    (15.0, "narrator", "Life was not easy.", 16.8),
    (17.2, "narrator", "Even my *grandma* has a boyfriend.", 19.4),
    (19.6, "npc_white", "Isn't he *handsome*?", 21.0, 0.85),
    (21.2, "npc_stranger", "Hey there, kiddo!", 22.5),
    (22.8, "narrator", "My *grandpa* has a girlfriend!", 24.6),
    (24.8, "npc_orange", "Still got it!", 26.0),
    (26.1, "npc_yellow", "Hee hee!", 26.9),
    (27.3, "narrator", "My mom? *Married*.", 29.0),
    (29.2, "npc_pink", "Hi sweetie!", 30.2),
    (30.3, "npc_green", "Study hard, son!", 31.7),
    (32.0, "narrator", "I'm the *only* single person in this town.", 35.2),
    (36.2, "hero", "Even the *BIRDS*?!", 37.8),
    (38.4, "msg", "Even if you're single... you still have *God*.", 41.3),
    (41.6, "msg", "If love hasn't found you yet...", 43.6),
    (43.9, "msg", "...God wants you to focus on your *hard work*.", 46.6),
    (46.9, "msg", "*Believe* in yourself.", 48.5),
    (48.8, "msg", "Don't worry... you will still *marry*!", 51.1),
    (51.5, "hero", "Okay! Back to *work*!", 53.0),
    (53.4, "narrator", "Follow if you're single too!", 55.6),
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


def chime_kiss(amp=0.3):
    """A sparkly "mwah" for the hearts."""
    s = slide(900, 1500, 0.18, amp) + 0.5 * slide(1800, 3000, 0.18, amp)
    return S.lp_fast(s, 5000)


def big_boom(amp=0.7):
    n = int(1.4 * SR); t = np.arange(n) / SR
    f = 38 + 70 * np.exp(-t * 9)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.2) * np.minimum(1, t / 0.006)
    x += 0.35 * np.sin(2 * np.pi * np.cumsum(f * 2) / SR) * np.exp(-t * 4)
    return np.tanh(x * 1.6) * amp


def rain(dur, amp=0.05):
    """Soft rain on my little cloud: many tiny smooth drips."""
    out = np.zeros(int(dur * SR))
    for k in range(int(dur * 9)):
        f = 2000 + S.rng.random() * 1800
        n = int(0.05 * SR); t = np.arange(n) / SR
        d = np.sin(2 * np.pi * f * t) * np.exp(-t * 90) * np.minimum(1, t / 0.002)
        j = int(S.rng.random() * (len(out) - n)); out[j:j + n] += d
    return out * amp


def muffled_party(m, t0, t1, amp=1.0):
    """The party heard through my window: thumping kick and a muffled bass."""
    t = t0
    while t < t1:
        place(m, S.soft_kick(0.22 * amp), t)
        place(m, S.lp_fast(tone(S.note(36 + (0, 0, 3, 5)[int((t - t0) / 0.5) % 4]), 0.4, 1.0, "saw"), 300), t, 0.18 * amp)
        t += 0.5


def party_music(m, t0, t1, amp=1.0):
    """Loud party music in the street: four-on-the-floor, offbeat chords, a catchy lead."""
    S.drums(m, t0, t1, 120, kick=0.36 * amp, snare=0.16 * amp, shake=0.05 * amp)
    prog = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]
    t, i = t0, 0
    while t < t1 - 0.1:
        for b in range(4):
            tb = t + b * 0.5 + 0.25
            if tb >= t1: break
            for n_ in prog[i % 4]: place(m, S.keys(n_, 0.18, 1.0), tb, 0.08 * amp, 0.2)
            place(m, S.lp_fast(tone(S.note(prog[i % 4][0] - 24), 0.45, 1.0, "saw"), 500), t + b * 0.5, 0.2 * amp)
        t += 2.0; i += 1
    S.melody(m, [(76, 1), (79, 1), (81, 2), (79, 1), (76, 1), (74, 2), (76, 1), (79, 1), (84, 2), (81, 4)], t0 + 0.0, 0.25, S.box, 0.14 * amp)


def sad_piano(m, t0, t1, amp=1.0):
    S.progression(m, [[57, 60, 64], [53, 57, 60], [48, 52, 55], [52, 55, 59]], t0, t1, 2.4, pad=0.1, arp=6, arp_amp=0.16 * amp, arp_oct=12, bass=0.12)


def music():
    m = np.zeros((N, 2))
    party_music(m, 0.0, 6.2, 0.7)                       # the town at night: the party is on
    party_music(m, 6.2, 8.2, 1.0)                       # at the party
    muffled_party(m, 8.2, 17.0, 0.8)                    # in my room: muffled through the window
    sad_piano(m, 8.2, 17.0, 0.8)
    place(m, wahwah(0.28), 15.1)                        # "Life was not easy."
    party_music(m, 17.0, 31.9, 0.85)                    # grandma, grandpa, mom: all dancing
    place(m, scratch(0.45), 31.9)                       # record stops
    sad_piano(m, 32.0, 38.2, 1.0)
    S.progression(m, [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]], 38.2, 53.3, 2.5, pad=0.12, arp=8, arp_amp=0.13, arp_oct=12, bass=0.12)   # warm, hopeful
    party_music(m, 53.3, DUR, 0.55)
    return m


def sfx():
    s = np.zeros((N, 2))
    place(s, whoosh(3.0, 0.25), 0.05)                   # incoming!
    for tt in (1.6, 2.6, 4.3, 5.2, 18.6, 23.6, 28.2, 34.8):
        place(s, chime_kiss(0.22), tt, 1, 0.2)          # hearts pop
    place(s, big_boom(0.6), 5.0)                         # "...except ME."  BOOM
    place(s, slide(500, 300, 0.25, 0.12), 11.0)          # door creak
    place(s, boing(0.3), 20.5)                           # "Isn't he handsome?" (the boyfriend flexes)
    place(s, honk(0.25), 25.2)                           # "Still got it!"
    place(s, wahwah(0.16), 32.4)                         # the little rain cloud over my head
    place(s, tweet(0.4), 35.4, 1, -0.3)
    place(s, tweet(0.35), 35.8, 1, -0.2)
    place(s, chime_kiss(0.2), 36.0)                      # the birds kiss
    place(s, big_boom(0.7), 36.25)                       # "Even the BIRDS?!"
    place(s, slide(600, 1500, 1.2, 0.12), 38.7)           # the cloud goes away, warm light comes in
    for k, f in enumerate((1047, 1319, 1568, 2093)): place(s, S.lp_fast(tone(f, 0.9, 0.07) * np.exp(-np.arange(int(0.9 * SR)) / SR * 4), 5000), 39.0 + k * 0.14)
    place(s, boing(0.25), 51.5)                          # "Okay! Back to work!"
    return s


def main():
    root = S.ROOT
    print("voices:")
    vox, duck, caps, talk = S.voices(LINES, DUR)
    print("music + sfx...")
    S.finish(DUR, vox, duck, music(), sfx(), os.path.join(root, "renders", "single_audio.wav"), caps, talk,
             os.path.join(root, "src", "single", "captions.json"), os.path.join(root, "src", "single", "talk.json"))


if __name__ == "__main__":
    main()
