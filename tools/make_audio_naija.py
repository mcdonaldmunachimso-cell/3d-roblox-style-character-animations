"""Soundtrack, captions and mouth timing for "Nigeria: The Road to Independence" (34.5 s, true history).
1914: Britain joins North and South into one colony. Nigerian leaders win freedom through talks, not war.
Midnight, 1 October 1960: the British flag comes down and the green-white-green goes up. America welcomes the new nation.

Run:  .venv/bin/python tools/make_audio_naija.py
  -> renders/naija_audio.wav, src/naija/captions.json, src/naija/talk.json
Light voices only. No noise-burst effects (no crackle). All music is original (no anthem melodies).
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sweet as S  # noqa: E402

DUR = 34.5
N = int(S.SR * DUR)
SR = S.SR
place = S.place

S.VOICES.update({"narrator": "af_heart", "hero": "af_sky", "npc_green": "af_river", "npc_red": "bf_alice", "npc_white": "af_jessica"})
S.PITCH.update({"narrator": 0.5, "hero": 2.0, "npc_green": 1.0, "npc_red": 0.5, "npc_white": 1.0})
S.SPEED.update({"narrator": 0.95, "npc_red": 0.92})
S.LP_CUT = 5200

LINES = [
    (0.4, "narrator", "Nigeria... *1914*.", 2.4),
    (2.6, "narrator", "Britain joined the North and the South... into one colony.", 6.2),
    (6.6, "narrator", "But Nigerians wanted to rule themselves.", 9.0),
    (9.2, "npc_green", "Nigeria must be *free*!", 10.9),
    (11.1, "narrator", "No war. They won it with *talks*.", 13.6, 0.85),
    (13.8, "npc_red", "Very well. You shall have it.", 15.7),
    (16.0, "narrator", "Midnight. October first, *1960*.", 18.6),
    (18.8, "narrator", "Down came the British flag...", 20.6),
    (20.8, "narrator", "...and up went the *green-white-green*!", 23.2),
    (23.4, "hero", "NIGERIA is *FREE*!", 25.0),
    (25.4, "narrator", "And America came to say...", 27.0, 0.85),
    (27.1, "npc_white", "Welcome, *friend*!", 28.4),
    (28.6, "hero", "Thank you!", 29.6),
    (29.9, "narrator", "Happy Independence, *Nigeria*!", 32.0),
    (32.3, "narrator", "Follow for more history!", 34.2),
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


def snare_roll(dur, amp=0.12):
    """A soft military drum roll made of tiny tuned taps (no noise)."""
    out = np.zeros(int(dur * SR)); k = 0
    while k * 0.055 < dur - 0.06:
        n = int(0.05 * SR); t = np.arange(n) / SR
        y = (np.sin(2 * np.pi * 330 * t) + 0.5 * np.sin(2 * np.pi * 517 * t)) * np.exp(-t * 60) * np.minimum(1, t / 0.003)
        j = int(k * 0.055 * SR); out[j:j + n] += y * amp * (0.6 + 0.4 * k * 0.055 / dur); k += 1
    return S.lp_fast(out, 3500)


def bugle(notes, amp=0.16):
    """A soft bugle call: short brass-like notes (square + saw, low-passed)."""
    out = np.zeros(int(sum(d for _, d in notes) * SR + SR)); t0 = 0
    for f, d in notes:
        n = int(d * SR); t = np.arange(n) / SR
        env = np.minimum(1, t / 0.03) * np.minimum(1, (d - t) / 0.08)
        x = (0.6 * np.sign(np.sin(2 * np.pi * f * t)) + 0.4 * (2 * ((f * t) % 1) - 1)) * env
        out[t0:t0 + n] += S.lp_fast(x, 1800) * amp; t0 += n
    return out


def whistle(amp=0.08):
    return S.lp_fast(slide(700, 1900, 0.7, amp), 4000)


def march(m, t0, t1, amp=1.0, bpm=104):
    """A proud march: bass drum on the beats, snare taps, brass-ish chords and an original tune."""
    b = 60 / bpm; t = t0; i = 0
    prog = [[55, 59, 62], [60, 64, 67], [62, 66, 69], [55, 59, 62]]
    while t < t1 - 0.05:
        place(m, S.soft_kick(0.3 * amp), t)
        if i % 2: place(m, snare_roll(0.12, 0.1 * amp), t)
        if i % 4 == 0:
            for n_ in prog[(i // 4) % 4]: place(m, S.lp_fast(tone(S.note(n_), b * 3.6, 1.0, "saw"), 1400), t, 0.045 * amp, 0.15)
            place(m, S.lp_fast(tone(S.note(prog[(i // 4) % 4][0] - 12), b * 3.6, 1.0, "saw"), 500), t, 0.14 * amp)
        t += b; i += 1
    tune = [(67, 1), (67, 0.5), (69, 0.5), (71, 1), (67, 1), (72, 1.5), (71, 0.5), (69, 2), (67, 1), (71, 1), (74, 1.5), (72, 0.5), (71, 1), (69, 1), (67, 2)]
    S.melody(m, tune, t0, b, S.box, 0.11 * amp)


def highlife(m, t0, t1, amp=1.0):
    """Bright celebration: a highlife-style guitar pattern over drums (original)."""
    S.drums(m, t0, t1, 120, kick=0.32 * amp, snare=0.14 * amp, shake=0.05 * amp)
    prog = [[60, 64, 67], [65, 69, 72], [67, 71, 74], [60, 64, 67]]
    pat = [0, 2, 1, 2, 0, 2, 1, 2]
    t, i = t0, 0
    while t < t1 - 0.1:
        ch = prog[(i // 8) % 4]
        place(m, S.keys(ch[pat[i % 8]] + 12, 0.22, 1.0), t, 0.11 * amp, 0.25 if i % 2 else -0.25)
        if i % 4 == 0: place(m, S.lp_fast(tone(S.note(ch[0] - 24), 0.45, 1.0, "saw"), 500), t, 0.18 * amp)
        t += 0.25; i += 1
    S.melody(m, [(79, 1), (81, 1), (84, 2), (81, 1), (79, 1), (76, 2), (79, 1), (81, 1), (79, 1), (76, 1), (72, 4)], t0 + 0.25, 0.25, S.box, 0.12 * amp)


def music():
    m = np.zeros((N, 2))
    march(m, 0.0, 11.0, 0.85)                            # 1914, the colony, "Nigeria must be free!"
    S.progression(m, [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 55, 59]], 11.0, 15.8, 2.4, pad=0.1, arp=6, arp_amp=0.12, arp_oct=12, bass=0.1)   # the talks
    S.progression(m, [[57, 60, 64], [55, 59, 62]], 15.8, 20.8, 2.5, pad=0.12, arp=0, arp_amp=0, arp_oct=12, bass=0.12)                     # midnight
    place(m, snare_roll(2.0, 0.14), 20.8)                # the flag goes up
    highlife(m, 22.8, DUR, 0.9)                          # NIGERIA IS FREE!
    return m


def sfx():
    s = np.zeros((N, 2))
    place(s, whoosh(2.4, 0.22), 0.05)                    # incoming!
    place(s, big_boom(0.35), 4.6)                        # North and South click together
    for k in range(3): place(s, S.soft_kick(0.25), 9.25 + k * 0.12)   # the leader's fist on the podium
    place(s, bugle([(392, 0.5), (523, 0.5), (659, 1.0), (523, 0.5), (392, 1.2)], 0.12), 18.7)   # the British flag comes down (original call)
    for tt, p in ((22.8, 0.0), (23.6, -0.4), (24.4, 0.4), (25.6, -0.2), (30.0, 0.3), (31.0, -0.3)):
        place(s, whistle(0.07), tt - 0.7, 1, p); place(s, big_boom(0.3), tt, 1, p)   # fireworks
    place(s, boing(0.2), 28.4)                           # the handshake
    return s


def main():
    root = S.ROOT
    print("voices:")
    vox, duck, caps, talk = S.voices(LINES, DUR)
    print("music + sfx...")
    S.finish(DUR, vox, duck, music(), sfx(), os.path.join(root, "renders", "naija_audio.wav"), caps, talk,
             os.path.join(root, "src", "naija", "captions.json"), os.path.join(root, "src", "naija", "talk.json"))


if __name__ == "__main__":
    main()
