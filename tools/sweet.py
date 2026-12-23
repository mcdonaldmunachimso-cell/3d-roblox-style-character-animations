"""Shared sound kit for the story shorts: voices (narrator + every character), captions,
mouth timing for the faces, and a soft, sweet instrument set (piano, strings, music box, warm drums).

Used by make_audio2.py (Part 2) and make_audio3.py (Part 3).
"""
import json
import os
import re
import sys

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import make_audio as A  # noqa: E402

ROOT = A.ROOT
SR = A.SR
lp_fast, env, note = A.lp_fast, A.env, A.note
rng = np.random.default_rng(21)

NARRATOR = "am_michael"   # the same narrator voice as Part 1
VOICES = {
    "narrator": NARRATOR,
    "hero": "am_liam",
    "npc_red": "am_eric",
    "npc_green": "am_puck",
    "npc_pink": "af_bella",
    "npc_yellow": "af_jessica",
    "npc_white": "af_sarah",
    "npc_orange": "am_echo",
    "npc_stranger": "am_onyx",
}
PAN = {"narrator": 0.0, "hero": 0.1, "npc_red": -0.35, "npc_green": -0.25, "npc_pink": -0.3, "npc_yellow": -0.4,
       "npc_white": 0.35, "npc_orange": -0.2, "npc_stranger": 0.0}
PITCH = {}   # who -> semitones up (lighter voice); set per story
SPEED = {}   # who -> speaking speed; set per story
SWAP = {"four": "4", "three": "3", "two": "2"}
TALK_FPS = 15
LP_CUT = 9000   # voice top cut; lower = softer "s" sounds


def t2i(t):
    return int(round(t * SR))


def place(buf, sig, t, gain=1.0, pan=0.0):
    i = t2i(t)
    if i >= buf.shape[0] or i < 0:
        return
    sig = sig[: buf.shape[0] - i]
    l, r = np.sqrt(0.5 * (1 - pan)), np.sqrt(0.5 * (1 + pan))
    buf[i:i + len(sig), 0] += sig * gain * l * 1.414
    buf[i:i + len(sig), 1] += sig * gain * r * 1.414


# ---------------------------------------------------------------- voices, captions, mouths
def _chunks(text):
    words, out, cur = text.split(), [], []
    for w in words:
        cur.append(w)
        clean = w.strip("*")
        brk = re.search(r"[.,?!]$", clean) or len(cur) == 3 or (len(cur) == 2 and len(" ".join(cur)) > 10)
        if w.startswith("*") and len(cur) > 1:
            out.append(cur[:-1])
            cur = [w]
            brk = re.search(r"[.,?!]$", clean)
        if brk:
            out.append(cur)
            cur = []
    if cur:
        out.append(cur)
    return out


def _cap_text(ws):
    red = any(w.startswith("*") for w in ws)
    parts = []
    for w in ws:
        c = w.replace("*", "")
        key = re.sub(r"[^a-z]", "", c.lower())
        if key in SWAP:
            c = c.lower().replace(key, SWAP[key])
        parts.append(c.upper() if w.startswith("*") else c.lower())
    return " ".join(parts), red


def voices(lines, dur):
    """lines: (start, who, text, latest_end[, gain]). Returns stereo voice track, ducking envelope, captions, talk."""
    k = Kokoro(os.path.join(ROOT, "assets/tts/kokoro-v1.0.onnx"), os.path.join(ROOT, "assets/tts/voices-v1.0.bin"))
    n = int(SR * dur)
    vox, duck = np.zeros((n, 2)), np.zeros(n)
    caps, talk = [], []

    def say(text, voice, start, end, speed=1.0, semis=0.0):
        # semis > 0: a lighter, younger voice. Spoken slower, then played faster (clean, no warble).
        ratio = 2 ** (semis / 12)
        audio, sr = k.create(text, voice=voice, speed=speed / ratio, lang="en-us")
        audio = np.asarray(audio, dtype=np.float64)
        idx = np.linspace(0, len(audio) - 1, int(len(audio) * SR / (sr * ratio)))
        audio = np.interp(idx, np.arange(len(audio)), audio)
        nz = np.nonzero(np.abs(audio) > 0.01)[0]
        audio = audio[max(0, nz[0] - 200): nz[-1] + 2400] if len(nz) else audio
        if len(audio) / SR > end - start and speed < 1.4:
            return say(text, voice, start, end, speed * (len(audio) / SR) / (end - start) * 1.03, semis)
        # soft edges: no click at the start or end of a line
        fi, fo = int(0.008 * SR), int(0.06 * SR)
        audio[:fi] *= np.linspace(0, 1, fi)
        audio[-fo:] *= np.linspace(1, 0, fo)
        return audio / (np.max(np.abs(audio)) + 1e-9), speed

    for line in lines:
        start, who, text, end = line[:4]
        gain = line[4] if len(line) > 4 else 1.0
        bg = len(line) > 5 and line[5]          # background voice: quieter, no caption
        spoken = text.replace("*", "")
        a, sp = say(spoken, VOICES[who], start, end, SPEED.get(who, 1.0), PITCH.get(who, 0.0))
        d = len(a) / SR
        print(f"  {start:5.2f}s {d:4.2f}s x{sp:.2f} {who:>12}: {spoken}")
        # a touch of warmth: gentle low-pass on the very top, small room
        a = lp_fast(a, LP_CUT)
        if bg:
            place(vox, A.reverb(a, 0.8, 0.2) * 0.45 * gain, start, 1.0, PAN.get(who, 0))
        elif who == "narrator":
            place(vox, a * 0.9 * gain, start)
        else:
            place(vox, A.reverb(a, 0.6, 0.12) * 0.82 * gain, start, 1.0, PAN.get(who, 0) * 0.5)
        if not bg:
            duck[t2i(start): t2i(start) + len(a)] = 1.0
        # captions, timed to where the voiced sound actually is
        e = np.convolve(np.abs(a), np.ones(480) / 480, mode="same")
        frac = np.cumsum((e > 0.04 * e.max()).astype(float))
        frac /= max(frac[-1], 1)
        cs = _chunks(text)
        letters = [sum(len(re.sub(r"[^A-Za-z0-9]", "", w)) + 1 for w in c) for c in cs]
        total, acc = sum(letters), 0
        for c, nl in zip([] if bg else cs, letters):
            i0 = int(np.searchsorted(frac, acc / total + 1e-6))
            txt, red = _cap_text(c)
            caps.append({"start": round(start + i0 / SR - 0.05, 3), "text": txt, "red": red, "who": who, "line_end": start + d})
            acc += nl
        # mouth: open on the louder parts of each syllable
        if who != "narrator":
            hop = SR // TALK_FPS
            rms = np.array([np.sqrt(np.mean(a[i:i + hop] ** 2)) for i in range(0, len(a), hop)])
            thr = 0.75 * rms[rms > 0.02].mean() if np.any(rms > 0.02) else 1
            bits = "".join("1" if r > thr else "0" for r in rms)
            talk.append({"who": who, "start": round(start, 3), "fps": TALK_FPS, "env": bits})
    for ch in range(2):
        vox[:, ch] = A.reverb(vox[:, ch], 0.9, 0.06)
    caps.sort(key=lambda c: c["start"])
    out = []
    for i, c in enumerate(caps):
        nxt = caps[i + 1]["start"] if i + 1 < len(caps) else dur
        end = min(nxt, max(c["line_end"] + 0.35, c["start"] + 0.45))
        out.append({"start": max(0.0, c["start"]), "end": round(end, 3), "text": c["text"], "red": c["red"], "who": c["who"]})
    out[-1]["end"] = dur + 0.01
    return vox, duck, out, talk


# ---------------------------------------------------------------- sweet instruments
def keys(midi, dur=1.6, amp=1.0):
    """Soft electric-piano / music-box-ish tone."""
    f = note(midi)
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = np.zeros(n)
    for h, w in ((1, 1.0), (2, 0.38), (3, 0.12), (4, 0.05)):
        x += np.sin(2 * np.pi * f * h * t + h) * w * np.exp(-t * (1.6 + h * 1.4))
    x *= np.minimum(1, t / 0.004)
    x[-int(0.05 * SR):] *= np.linspace(1, 0, int(0.05 * SR))
    return x * 0.5 * amp


def box(midi, dur=2.0, amp=1.0):
    """Music box / bell."""
    f = note(midi)
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * f * t) * np.exp(-t * 2.2) + 0.35 * np.sin(2 * np.pi * f * 3.01 * t) * np.exp(-t * 4) \
        + 0.15 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 7)
    x *= np.minimum(1, t / 0.002)
    return x * 0.3 * amp


def strings(midis, dur, cut=1300, amp=1.0, attack=0.7):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = np.zeros(n)
    for m in midis:
        f = note(m)
        vib = 1 + 0.003 * np.sin(2 * np.pi * 5.2 * t + m)
        for dt in (-0.004, 0.0, 0.004):
            ph = np.cumsum(f * (1 + dt) * vib) / SR
            x += (2 * (ph % 1) - 1)
    x = lp_fast(x / (3 * len(midis)), cut)
    return x * env(n, attack, min(0.9, dur * 0.4)) * amp


def soft_kick(amp=0.5):
    return A.kick(f0=95, f1=42, amp=amp) * np.exp(-np.arange(int(0.35 * SR)) / SR * 4)


def soft_snare(amp=0.25):
    n = int(0.3 * SR)
    t = np.arange(n) / SR
    x = lp_fast(rng.standard_normal(n), 3500) * np.exp(-t * 14) * 0.5 + np.sin(2 * np.pi * 180 * t) * np.exp(-t * 20) * 0.4
    return x * amp


def shaker(amp=0.06):
    n = int(0.08 * SR)
    x = rng.standard_normal(n)
    x = lp_fast(x - lp_fast(x, 5000), 11000)
    return x * np.sin(np.linspace(0, np.pi, n)) * amp


def soft_boom(amp=0.8):
    n = int(3.2 * SR)
    t = np.arange(n) / SR
    sub = np.sin(2 * np.pi * np.cumsum(32 + 70 * np.exp(-t * 5)) / SR) * np.exp(-t * 1.2)
    body = lp_fast(rng.standard_normal(n), 900) * np.exp(-t * 5) * 0.5
    return np.tanh((sub + body) * 1.4) * amp


def swell(dur, amp=0.5):
    n = int(dur * SR)
    k = np.linspace(0, 1, n)
    x = lp_fast(rng.standard_normal(n), 1800) * 0.25 + np.sin(2 * np.pi * np.cumsum(40 + 25 * k) / SR) * 0.6
    return x * k ** 2.5 * amp


def heartbeat(buf, t0, t1, bpm=66, amp=0.5, faster=0.95):
    beat, t = 60 / bpm, t0
    while t < t1:
        place(buf, soft_kick(amp), t)
        place(buf, soft_kick(amp * 0.6), t + 0.24)
        t += beat
        beat *= faster


def birds(buf, t0, t1, amp=0.2):
    t = t0
    while t < t1:
        for j in range(rng.integers(2, 4)):
            m = rng.uniform(2600, 3800)
            n = int(0.08 * SR)
            tt = np.arange(n) / SR
            ch = np.sin(2 * np.pi * np.cumsum(m + rng.uniform(-900, 900) * tt / tt[-1]) / SR) * np.sin(np.pi * tt / tt[-1]) ** 2
            place(buf, ch * amp, t + j * 0.1, 1, rng.uniform(-0.8, 0.8))
        t += rng.uniform(0.9, 2.0)


def crickets(buf, t0, t1, amp=0.025):
    n = t2i(t1 - t0)
    t = np.arange(n) / SR
    for f, ph, pan in ((4300, 0, -0.6), (4700, 1.7, 0.6)):
        am = (np.sin(2 * np.pi * 30 * t) > 0.2) * (np.sin(2 * np.pi * 1.1 * t + ph) > 0.3)
        place(buf, np.sin(2 * np.pi * f * t) * lp_fast(am.astype(float), 200) * amp, t0, 1, pan)


def flaps(buf, t0, t1, rate, amp, pan=0.0):
    t = t0
    while t < t1:
        n = int(0.12 * SR)
        place(buf, lp_fast(rng.standard_normal(n), 700) * np.sin(np.linspace(0, np.pi, n)) * amp, t, pan=pan)
        t += 1 / rate


def sparkle(buf, t, amp=0.4, root=84):
    for j, m in enumerate((0, 4, 7, 12, 16)):
        place(buf, box(root + m, 1.6, amp), t + j * 0.07, 1, (-0.4, 0.4)[j % 2])


def progression(buf, chords, t0, t1, bar, *, pad=0.16, cut=1300, arp=None, arp_amp=0.35, arp_oct=12, bass=0.0, pattern=None):
    """Chords under a time range: strings pad, optional piano arpeggio, optional soft bass notes."""
    t, i = t0, 0
    while t < t1 - 0.05:
        ch = chords[i % len(chords)]
        d = min(bar, t1 - t)
        place(buf, strings(ch, d + 0.8, cut), t, pad, -0.15)
        if bass:
            place(buf, keys(ch[0] - 12, min(bar, 2.5), 1.0), t, bass)
        if arp:
            notes = ch + [ch[1] + 12, ch[2] + 12]
            pat = pattern or list(range(arp))
            for j in range(arp):
                tj = t + j * bar / arp
                if tj < t1:
                    place(buf, keys(notes[pat[j % len(pat)] % len(notes)] + arp_oct, 1.4, 1.0), tj, arp_amp, (-0.3, 0.3)[j % 2])
        t += bar
        i += 1


def melody(buf, notes, t0, beat, inst=keys, amp=0.35, pan=0.15):
    """notes: list of (midi or None, beats)."""
    t = t0
    for m, b in notes:
        if m is not None:
            place(buf, inst(m, max(1.2, b * beat + 0.6), 1.0), t, amp, pan)
        t += b * beat
    return t


def drums(buf, t0, t1, bpm, kick=0.45, snare=0.2, shake=0.05):
    b, t, k = 60 / bpm, t0, 0
    while t < t1 - 0.05:
        if k % 2 == 0:
            place(buf, soft_kick(kick), t)
        else:
            place(buf, soft_snare(snare), t)
        place(buf, shaker(shake), t + b / 2, pan=0.3)
        t += b
        k += 1


# ---------------------------------------------------------------- mix + write
def finish(dur, vox, duck, music, sfx, out_wav, caps, talk, cap_path, talk_path):
    d = lp_fast(duck, 5)
    d = 1 - 0.62 * np.clip(d, 0, 1)
    for ch in range(2):
        music[:, ch] = A.reverb(music[:, ch], 2.6, 0.28)
    mix = music * 0.85 * d[:, None] + sfx * (0.6 + 0.4 * d[:, None]) + vox
    mix = np.tanh(mix * 1.05) / np.tanh(1.05)
    mix *= 0.89 / np.max(np.abs(mix))
    f = int(0.03 * SR)
    mix[:f] *= np.linspace(0, 1, f)[:, None]
    mix[-int(0.6 * SR):] *= np.linspace(1, 0, int(0.6 * SR))[:, None]
    sf.write(out_wav, mix.astype(np.float32), SR)
    with open(cap_path, "w") as fh:
        json.dump(caps, fh, indent=1)
    with open(talk_path, "w") as fh:
        json.dump(talk, fh)
    print("wrote", out_wav, f"({len(caps)} captions, {len(talk)} spoken lines)")
