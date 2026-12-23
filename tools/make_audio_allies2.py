"""Soundtrack, captions and mouth timing for "Side by Side, Part 2: The Iron Fortress" (38.5 s, a MADE-UP war story).
The Iron King sends tanks and drones; Nigeria and America charge together, jets bomb the tanks,
and a rocket into the fortress core brings the whole fortress down.

Run:  .venv/bin/python tools/make_audio_allies2.py
  -> renders/allies2_audio.wav, src/allies2/captions.json, src/allies2/talk.json
Light voices only. Gunfire, blasts and booms are built from tones (no noise bursts, no crackle).
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sweet as S  # noqa: E402

DUR = 38.5
N = int(S.SR * DUR)
SR = S.SR
place = S.place

S.VOICES.update({"narrator": "af_heart", "hero": "af_sky", "npc_red": "af_nova", "npc_yellow": "af_kore", "npc_white": "af_jessica"})
S.PITCH.update({"narrator": 0.5, "hero": 2.0, "npc_red": -1.0, "npc_yellow": 2.0, "npc_white": 1.0})
S.SPEED.update({"narrator": 0.97})
S.LP_CUT = 5200

LINES = [
    (0.3, "narrator", "Part 2. The Iron King was *ANGRY*!", 2.6),
    (3.0, "npc_red", "Destroy them... *ALL*!", 5.0),
    (5.4, "narrator", "He sent *tanks*... and *drones*!", 7.8),
    (8.3, "hero", "Take *cover*!", 9.6),
    (10.6, "npc_white", "Don't worry, friend. We go *together*!", 12.6),
    (12.9, "hero", "*CHARGE*!", 14.2),
    (15.2, "narrator", "Nigeria and America charged *side by side*!", 18.0),
    (18.2, "npc_white", "Air support... *NOW*!", 19.6),
    (20.6, "npc_red", "Stop them! *STOP* them!", 22.6),
    (23.2, "hero", "Together... *FIRE*!", 24.6),
    (25.9, "npc_red", "*NOOOO*!", 27.0),
    (28.8, "narrator", "The Iron Army was gone... *forever*!", 31.0),
    (31.4, "hero", "We did it, *brother*!", 32.9),
    (33.1, "npc_white", "Side by side... *always*!", 34.8),
    (35.2, "narrator", "Follow for *Part 3*!", 37.2),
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


def gun(amp=0.3):
    """One rifle shot: a deep thump plus a short bright crack (tones only)."""
    n = int(0.22 * SR); t = np.arange(n) / SR
    f = 50 + 140 * np.exp(-t * 40)
    th = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 26)
    cr = sum(np.sin(2 * np.pi * fr * t + k) for k, fr in enumerate((1210, 1730, 2390, 3100))) / 4 * np.exp(-t * 70)
    y = (th + 0.5 * cr) * np.minimum(1, t / 0.0015)
    return S.lp_fast(np.tanh(y * 1.4), 4200) * amp


def pew(amp=0.18):
    """An Iron Army laser blast."""
    s = slide(1900, 320, 0.17, amp) + 0.35 * slide(2850, 480, 0.17, amp)
    return S.lp_fast(s, 4500)


def stomp(amp=0.4):
    n = int(0.5 * SR); t = np.arange(n) / SR
    f = 32 + 40 * np.exp(-t * 12)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7) * np.minimum(1, t / 0.004) * amp


def jet(dur=2.2, amp=0.22):
    """A jet roaring past: low saw chord sliding down (doppler), swelling then fading."""
    n = int(dur * SR); t = np.arange(n) / SR
    f = 140 * (1.25 - 0.45 * t / dur)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = sum(((ph * m / (2 * np.pi)) % 1 * 2 - 1) for m in (1, 1.5, 2.02)) / 3
    env = np.sin(np.pi * t / dur) ** 1.5
    return S.lp_fast(x * env, 900) * amp


def burst(s, t0, t1, rate=0.13, amp=0.22, pan=0.0, seed=0, kind=None):
    rr = np.random.default_rng(seed); t = t0
    while t < t1:
        place(s, (kind or gun)(amp * (0.75 + 0.25 * rr.random())), t, 1, pan + (rr.random() - 0.5) * 0.5)
        t += rate * (0.8 + 0.4 * rr.random())


def action(m, t0, t1, amp=1.0):
    """Fast action score: drums, a minor bass ostinato and brass stabs (original)."""
    S.drums(m, t0, t1, 150, kick=0.34 * amp, snare=0.16 * amp, shake=0.04 * amp)
    b = 60 / 150; t = t0; i = 0
    riff = [45, 45, 48, 45, 50, 45, 48, 43]
    while t < t1 - 0.05:
        place(m, S.lp_fast(tone(S.note(riff[i % 8] - 12), b * 0.9, 1.0, "saw"), 520), t, 0.17 * amp)
        if i % 8 in (0, 3, 6):
            for n_ in ((57, 60, 64), (57, 60, 64), (55, 59, 62))[(i // 8) % 3]: place(m, S.lp_fast(tone(S.note(n_), b * 0.7, 1.0, "saw"), 1500), t, 0.05 * amp, 0.2)
        t += b / 2; i += 1


def fanfare(m, t0, amp=1.0):
    for k, (n_, d) in enumerate(((60, 0.25), (64, 0.25), (67, 0.25), (72, 0.9))):
        tt = t0 + sum(x[1] for x in ((60, 0.25), (64, 0.25), (67, 0.25), (72, 0.9))[:k])
        for o in (0, 7): place(m, S.lp_fast(tone(S.note(n_ + o), d + 0.1, 1.0, "saw"), 1700), tt, 0.07 * amp, 0)
    S.progression(m, [[60, 64, 67], [65, 69, 72], [67, 71, 74], [60, 64, 67]], t0 + 1.6, t0 + 3.6, 1.0, pad=0.1, arp=8, arp_amp=0.12, arp_oct=12, bass=0.12)


def rumble(dur, amp=0.12):
    n = int(dur * SR); t = np.arange(n) / SR
    ph = 2 * np.pi * np.cumsum(38 + 4 * np.sin(t * 9)) / SR
    x = ((ph / (2 * np.pi)) % 1 * 2 - 1) * (0.8 + 0.2 * np.sin(t * 23))
    env = np.minimum(1, t / 0.4) * np.minimum(1, (dur - t) / 0.4)
    return S.lp_fast(x * env, 260) * amp


def buzz(dur, amp=0.05):
    n = int(dur * SR); t = np.arange(n) / SR
    x = np.sin(2 * np.pi * 190 * t + 2 * np.sin(2 * np.pi * 7 * t)) * (0.7 + 0.3 * np.sin(2 * np.pi * 31 * t))
    env = np.minimum(1, t / 0.3) * np.minimum(1, (dur - t) / 0.3)
    return S.lp_fast(x * env, 1800) * amp


def music():
    m = np.zeros((N, 2))
    S.progression(m, [[57, 60, 64], [53, 57, 60], [52, 55, 59], [52, 56, 59]], 0.0, 8.0, 2.0, pad=0.13, arp=4, arp_amp=0.08, arp_oct=12, bass=0.15)
    S.progression(m, [[57, 60, 64], [53, 57, 60]], 8.0, 12.8, 2.4, pad=0.11, arp=0, arp_amp=0, arp_oct=12, bass=0.14)
    action(m, 12.8, 25.0, 1.1)
    S.progression(m, [[52, 56, 59], [57, 60, 64]], 25.0, 28.6, 1.8, pad=0.12, arp=0, arp_amp=0, arp_oct=12, bass=0.15)
    fanfare(m, 28.7, 1.0)
    S.progression(m, [[60, 64, 67], [65, 69, 72], [67, 71, 74], [60, 64, 67]], 32.4, DUR, 1.5, pad=0.1, arp=8, arp_amp=0.12, arp_oct=12, bass=0.12)
    return m


def sfx():
    s = np.zeros((N, 2))
    place(s, whoosh(2.6, 0.2), 0.05)
    place(s, rumble(5.0, 0.16), 5.2)                                    # tanks roll out
    place(s, buzz(10.0, 0.05), 5.6, 1, 0.3)                              # drones
    for tt in (8.2, 8.7, 9.3, 9.8):                                     # tank shells
        place(s, big_boom(0.3), tt); place(s, big_boom(0.42), tt + 0.22)
    burst(s, 9.0, 10.3, 0.2, 0.12, 0.4, 5, pew)
    burst(s, 13.4, 18.0, 0.1, 0.18, -0.2, 6)                             # the charge
    burst(s, 13.6, 17.6, 0.2, 0.13, 0.4, 7, pew)
    for tt in (15.6, 16.2, 16.8, 17.3, 17.8): place(s, big_boom(0.25), tt, 1, 0.3)
    place(s, jet(2.2, 0.26), 18.2)
    for tt in (19.0, 19.4, 19.8): place(s, slide(1400, 500, 0.4, 0.05), tt - 0.4); place(s, big_boom(0.55), tt)
    burst(s, 20.5, 23.1, 0.1, 0.18, 0.0, 8)
    burst(s, 20.5, 22.8, 0.2, 0.14, 0.4, 9, pew)
    for tt in (21.8, 22.6): place(s, big_boom(0.4), tt)
    place(s, whoosh(1.2, 0.2), 23.9)
    place(s, big_boom(0.8), 25.0)
    for tt in (25.6, 26.2, 26.8, 27.4): place(s, big_boom(0.5), tt); place(s, stomp(0.4), tt + 0.1)
    return s


def main():
    root = S.ROOT
    print("voices:")
    vox, duck, caps, talk = S.voices(LINES, DUR)
    print("music + sfx...")
    S.finish(DUR, vox, duck, music(), sfx(), os.path.join(root, "renders", "allies2_audio.wav"), caps, talk,
             os.path.join(root, "src", "allies2", "captions.json"), os.path.join(root, "src", "allies2", "talk.json"))


if __name__ == "__main__":
    main()
