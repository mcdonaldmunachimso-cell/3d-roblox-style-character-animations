"""Soundtrack, captions and mouth timing for "The Craziest Town" (60 s, funny).

Run:  .venv/bin/python tools/make_audio_crazy.py
  -> renders/craziest_town_audio.wav, src/crazy/captions.json, src/crazy/talk.json
Lines: (start, who, text, latest end[, gain[, background]]). *word* = red caps caption.
Light kid voices (the user asked for light, sweet, not deep), bouncy music, cartoon sound effects.
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sweet as S  # noqa: E402

DUR = 60.0
N = int(S.SR * DUR)
SR = S.SR
place = S.place

# v2: the user said the voices were still deep. Light, sweet kid voices for everyone (no deep male voices).
S.VOICES.update({"hero": "af_sky", "npc_green": "af_river", "npc_red": "af_kore", "npc_pink": "af_bella",
                 "npc_yellow": "af_alloy", "npc_white": "af_nova", "npc_orange": "af_jessica", "cat": "af_nicole"})
S.PITCH.update({"hero": 2.5, "npc_green": 3.0, "npc_red": 2.5, "npc_pink": 2.0, "npc_yellow": 3.5, "npc_white": 2.5,
                "npc_orange": 2.0, "cat": 5.0})
S.PAN.update({"cat": 0.0})

LINES = [
    (0.4, "hero", "Welcome to our town!", 1.9),
    (2.0, "hero", "Everybody here is *crazy*...", 3.8),
    (4.0, "hero", "...except *us*.", 5.1),
    (1.0, "npc_green", "Vroom! Vroom!", 2.0, 1.0, True),
    (3.0, "npc_green", "Vroom!", 3.6, 1.0, True),
    (6.9, "hero", "Oh, don't worry. He's my *friend*.", 8.8),
    (9.0, "hero", "*OW*!", 9.6),
    (10.1, "hero", "He's... my friend.", 11.5),
    (11.8, "npc_red", "I'm *late*! I'm *late*!", 13.4),
    (13.1, "hero", "That's Mike.", 14.2),
    (14.3, "hero", "He's been late for *three years*.", 16.5),
    (16.6, "npc_red", "I'm late!", 17.3, 1.0, True),
    (17.8, "npc_pink", "Who's a good boy? Yes you are!", 19.9),
    (19.6, "hero", "That's Lily.", 20.6),
    (20.7, "hero", "Her dog is a *rock*.", 22.3),
    (22.4, "npc_pink", "Good boy!", 23.3),
    (23.8, "npc_yellow", "It's a *car*!", 24.9),
    (25.0, "npc_white", "No! It's a *cat*!", 26.3),
    (26.4, "npc_yellow", "CAR!", 27.0),
    (27.1, "npc_white", "CAT!", 27.7),
    (27.8, "npc_yellow", "CAR!", 28.4),
    (29.5, "cat", "Meow.", 30.3),
    (30.4, "npc_yellow", "*AAAAH*!", 31.6),
    (30.5, "npc_white", "Aaaah!", 31.6, 1.0, True),
    (33.0, "hero", "Anyway... where was I?", 34.8),
    (35.8, "hero", "HEY! My *hat*!", 37.2),
    (37.6, "hero", "GIVE IT *BACK*!", 39.2),
    (39.4, "hero", "Aaaah!", 40.8, 1.0, True),
    (43.9, "npc_orange", "...See?", 44.8),
    (44.9, "npc_orange", "*HE'S* the crazy one.", 46.5),
    (46.7, "npc_green", "Yep.", 47.3),
    (47.4, "npc_pink", "Mm-hm.", 48.15),
    (48.2, "npc_red", "Totally.", 49.0),
    (50.6, "hero", "...except *us*.", 52.0),
    (54.6, "hero", "...He's my friend.", 56.2),
    (56.8, "hero", "Follow *us* for more!", 58.6),
]


# ---------------------------------------------------------------- cartoon sounds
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


def music():
    # v2: the user's own background track (labelled free to use, no credit needed)
    import soundfile as sf
    tr, sr = sf.read(TRACK)
    assert sr == SR
    if tr.ndim == 1: tr = np.stack([tr, tr], 1)
    tr = tr / np.sqrt(np.mean(tr ** 2)) * 0.11
    m = np.zeros((N, 2))
    a = int(41.0 * SR)
    m[:a] = tr[:a]
    # tape-stop at the scratch: the last 0.5 s slows down and drops in pitch
    k = int(0.5 * SR); tt = np.arange(k) / k
    pos = a + np.cumsum(1 - tt) - 1
    for ch in range(2):
        m[a:a + k, ch] = np.interp(pos, np.arange(len(tr)), tr[:, ch]) * (1 - tt) ** 1.5
    # ... silence while the whole town stares, then the music comes back
    b = int(50.4 * SR)
    rest = tr[a:a + (N - b)]
    m[b:b + len(rest)] = rest * 0.9
    f = int(0.8 * SR); m[b:b + f] *= np.linspace(0, 1, f)[:, None]
    return m


def sfx():
    s = np.zeros((N, 2))
    S.birds(s, 0.0, 23.0, 0.08)
    place(s, whoosh(2.7, 0.22), 0.05)                             # v2: incoming! the camera dives down
    place(s, slide(500, 1400, 0.9, 0.25), 5.5)                    # here comes the bird
    place(s, tweet(), 6.7, 1, 0.1)
    for p0 in (9.0, 9.35, 9.7):
        place(s, peck(), p0)
    place(s, boing(0.35), 21.0)                                   # her dog is a rock
    for j in range(14):                                           # Mike's footsteps
        place(s, S.soft_kick(0.07), 11.7 + j * 0.4, pan=0.2)
    place(s, honk(), 28.6)
    place(s, whoosh(0.9, 0.35), 29.8)
    place(s, tweet(0.45), 35.2, 1, 0.2)
    place(s, whoosh(0.5, 0.3), 35.3)
    for j in range(24):                                           # running!
        place(s, S.soft_kick(0.09), 37.5 + j * 0.23)
    place(s, scratch(), 41.0)
    place(s, wahwah(), 46.6)
    place(s, slide(1400, 500, 0.9, 0.22), 52.3)                   # it comes back
    place(s, tweet(0.45), 53.8, 1, 0.1)
    return s


def main():
    root = S.ROOT
    print("voices:")
    vox, duck, caps, talk = S.voices(LINES, DUR)
    print("music + sfx...")
    S.finish(DUR, vox, duck, music(), sfx(), os.path.join(root, "renders", "craziest_town_audio.wav"), caps, talk,
             os.path.join(root, "src", "crazy", "captions.json"), os.path.join(root, "src", "crazy", "talk.json"))


if __name__ == "__main__":
    main()
