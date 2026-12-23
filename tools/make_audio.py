"""Soundtrack for "The tiny angel": narration (Kokoro TTS, offline) + synthesized music and SFX.

Run:  .venv/bin/python tools/make_audio.py  ->  renders/tiny_angel_audio.wav (48 kHz stereo, 20 s)
Everything is generated here: no downloaded music, so no licensing questions.
"""
import os

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000
DUR = 20.0
N = int(SR * DUR)
REVEAL = 13.2
rng = np.random.default_rng(7)

# start time, text, voice, latest end (the line is sped up if it would run past it), gain
NARRATION = [
    (0.15, "In this town... everyone", "am_michael", 2.45, 1.0),
    (2.45, "has an angel. With two wings.", "am_michael", 5.95, 1.0),
    (6.05, "Except him.", "am_michael", 7.15, 1.0),
    (7.25, "His angel... was tiny.", "am_michael", 9.55, 1.0),
    (9.65, "They laughed.", "am_michael", 10.5, 1.0),
    (11.05, "But nobody knew...", "am_michael", 12.55, 1.0),
    (12.58, "it had...", "am_michael", 13.2, 1.0),
    (13.45, "four wings.", "am_michael", 15.0, 1.1),
    (15.85, "Half angel.", "am_michael", 17.5, 1.0),
    (17.65, "Half... demon.", "am_michael", 19.6, 1.15),
]
CROWD = [  # background voices, quieter and panned
    (10.2, "Ha ha! Tiny angel!", "am_puck", 11.5, 0.45, -0.5),
    (10.5, "Ha ha ha ha!", "af_bella", 11.3, 0.35, 0.5),
    (14.35, "W-what is that?!", "af_nicole", 15.75, 0.5, 0.4),
]


# ---------------------------------------------------------------- helpers
def t2i(t):
    return int(round(t * SR))


def place(buf, sig, t, gain=1.0, pan=0.0):
    i = t2i(t)
    if i >= buf.shape[0]:
        return
    sig = sig[: buf.shape[0] - i]
    l, r = np.sqrt(0.5 * (1 - pan)), np.sqrt(0.5 * (1 + pan))
    buf[i:i + len(sig), 0] += sig * gain * l * 1.414
    buf[i:i + len(sig), 1] += sig * gain * r * 1.414


def env(n, a=0.005, r=0.1):
    e = np.ones(n)
    na, nr = max(1, int(a * SR)), max(1, int(r * SR))
    e[:na] = np.linspace(0, 1, na)
    e[-nr:] *= np.linspace(1, 0, nr)
    return e


def lowpass(x, cutoff):
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):  # one-pole; fine for these short buffers
        acc = (1 - a) * x[i] + a * acc
        y[i] = acc
    return y


def lp_fast(x, cutoff):
    """FFT brick-ish lowpass for long buffers."""
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (f / cutoff) ** 4)
    return np.fft.irfft(X, len(x))


def reverb(x, seconds=2.2, mix=0.25):
    n = int(seconds * SR)
    ir = rng.standard_normal(n) * np.exp(-np.linspace(0, 7, n))
    ir = lp_fast(ir, 5000)
    ir /= np.sqrt(np.sum(ir ** 2))
    wet = np.fft.irfft(np.fft.rfft(x, len(x) + n) * np.fft.rfft(ir, len(x) + n))[: len(x)]
    return x * (1 - mix) + wet * mix


def note(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def saw(freq, n, detune=0.0):
    t = np.arange(n) / SR
    out = np.zeros(n)
    for d in (-detune, 0, detune):
        ph = (t * freq * (1 + d)) % 1.0
        out += 2 * ph - 1
    return out / 3


# ---------------------------------------------------------------- voice
def voices():
    k = Kokoro(os.path.join(ROOT, "assets/tts/kokoro-v1.0.onnx"), os.path.join(ROOT, "assets/tts/voices-v1.0.bin"))
    vox = np.zeros((N, 2))
    vox_env = np.zeros(N)

    def say(text, voice, start, end, speed=1.0):
        audio, sr = k.create(text, voice=voice, speed=speed, lang="en-us")
        audio = np.asarray(audio, dtype=np.float64)
        idx = np.linspace(0, len(audio) - 1, int(len(audio) * SR / sr))  # resample to 48k
        audio = np.interp(idx, np.arange(len(audio)), audio)
        nz = np.nonzero(np.abs(audio) > 0.01)[0]  # trim silence
        audio = audio[max(0, nz[0] - 200): nz[-1] + 2400] if len(nz) else audio
        if len(audio) / SR > end - start and speed < 1.5:
            return say(text, voice, start, end, speed * (len(audio) / SR) / (end - start) * 1.03)
        return audio / (np.max(np.abs(audio)) + 1e-9), speed

    for start, text, voice, end, gain in NARRATION:
        a, sp = say(text, voice, start, end)
        print(f"  {start:5.2f}s  {len(a) / SR:4.2f}s  x{sp:.2f}  {text}")
        a = a * 0.9 * gain
        place(vox, a, start)
        vox_env[t2i(start): t2i(start) + len(a)] = 1.0
    for start, text, voice, end, gain, pan in CROWD:
        a, sp = say(text, voice, start, end)
        print(f"  {start:5.2f}s  {len(a) / SR:4.2f}s  x{sp:.2f}  (crowd) {text}")
        place(vox, reverb(a, 0.8, 0.2), start, gain, pan)
    # narrator presence: a little warmth and room
    for ch in range(2):
        vox[:, ch] = reverb(vox[:, ch], 0.9, 0.08)
    return vox, vox_env


# ---------------------------------------------------------------- music + sfx
def kick(n=int(0.35 * SR), f0=150, f1=45, amp=1.0):
    t = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-t * 30)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9) * amp


def bass808(freq, n):
    t = np.arange(n) / SR
    f = freq * (1 + 1.5 * np.exp(-t * 40))
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.6)
    return np.tanh(s * 2.2) * 0.7


def hat(n=int(0.06 * SR), amp=0.25):
    x = rng.standard_normal(n)
    x = x - lp_fast(x, 7000)
    return x * np.exp(-np.arange(n) / SR * 70) * amp


def snare(n=int(0.25 * SR)):
    t = np.arange(n) / SR
    x = rng.standard_normal(n) * np.exp(-t * 18) * 0.6 + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 25) * 0.5
    return lp_fast(x, 6000)


def pluck(freq, n=int(0.9 * SR)):
    p = max(2, int(SR / freq))
    buf = rng.uniform(-1, 1, p)
    out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % p]
        buf[i % p] = 0.5 * (buf[i % p] + buf[(i + 1) % p]) * 0.996
    return out * 0.5


def pad(midis, n, cutoff=1800, detune=0.006):
    x = sum(saw(note(m), n, detune) for m in midis) / len(midis)
    return lp_fast(x, cutoff) * env(n, 0.4, 0.6)


def whoosh(n=int(0.5 * SR), amp=0.5):
    x = rng.standard_normal(n)
    e = np.sin(np.linspace(0, np.pi, n)) ** 2
    lo = lp_fast(x, 1200)
    return (lo * e) * amp


def riser(n):
    t = np.linspace(0, 1, n)
    x = rng.standard_normal(n)
    out = np.zeros(n)
    seg = n // 16
    for i in range(16):  # noise that gets brighter
        a, b = i * seg, (i + 1) * seg if i < 15 else n
        out[a:b] = lp_fast(x[a:b], 300 + 9000 * (i / 15) ** 2)
    tone = np.sin(2 * np.pi * np.cumsum(200 + 900 * t ** 2) / SR) * 0.3
    return (out * 0.6 + tone) * t ** 2


def boom():
    n = int(3.0 * SR)
    t = np.arange(n) / SR
    sub = np.sin(2 * np.pi * np.cumsum(30 + 90 * np.exp(-t * 6)) / SR) * np.exp(-t * 1.3)
    crack = lp_fast(rng.standard_normal(n), 3000) * np.exp(-t * 6) * 0.8
    return np.tanh((sub + crack) * 1.8) * 0.9


def heartbeat(t0, t1, bpm=70, buf=None):
    beat = 60 / bpm
    t = t0
    while t < t1:
        place(buf, kick(f0=90, f1=40, amp=0.7), t)
        place(buf, kick(f0=80, f1=38, amp=0.45), t + 0.22)
        t += beat
        beat *= 0.9  # speeds up


def flaps(buf, t0, t1, rate, amp, pan):
    t = t0
    while t < t1:
        n = int(0.12 * SR)
        x = lp_fast(rng.standard_normal(n), 900) * np.sin(np.linspace(0, np.pi, n)) * amp
        place(buf, x, t, pan=pan)
        t += 1 / rate


def music():
    m = np.zeros((N, 2))
    # A minor: Am - F - C - G (mysterious, playful) until the tension
    prog = [[57, 60, 64], [53, 57, 60], [48, 52, 55, 60], [55, 59, 62]]
    bar = 60 / 90 * 4 / 2  # two chords per 4/4 bar at 90 bpm -> 1.333 s per chord
    t, i = 0.0, 0
    while t < 11.0:
        n = int(min(bar, 11.0 - t) * SR) + int(0.6 * SR)
        place(m, pad(prog[i % 4], n, 1400), t, 0.22, -0.2)
        place(m, pad([c + 12 for c in prog[i % 4]], n, 2600, 0.01), t, 0.08, 0.3)
        arp = prog[i % 4] + [prog[i % 4][1] + 12]
        for j in range(4):  # pluck arpeggio
            if t > 2.3:
                place(m, pluck(note(arp[j] + 12)), t + j * bar / 4, 0.28, (-0.4, 0.4)[j % 2])
        t += bar
        i += 1
    # soft beat while the crowd is introduced and laughing
    b = 60 / 90
    t = 2.4
    while t < 11.0:
        place(m, kick(amp=0.55), t)
        place(m, hat(amp=0.12), t + b / 2, pan=0.3)
        if int(round((t - 2.4) / b)) % 2 == 1:
            place(m, snare() * 0.35, t)
        t += b
    # tension: low drone, heartbeat, riser into the flash
    n = t2i(REVEAL - 10.8)
    place(m, pad([33, 40, 45], n, 500, 0.003), 10.8, 0.5)
    heartbeat(11.05, REVEAL - 0.15, buf=m)
    place(m, riser(t2i(REVEAL - 11.4)), 11.4, 0.55)
    # the reveal: boom, then a heavy dark beat with a choir-ish pad
    place(m, boom(), REVEAL - 0.02, 1.0)
    dark = [[45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 58], [40, 47, 52, 56]]  # Am F Gm E (phrygian bite)
    bar = 60 / 140 * 4
    t, i = REVEAL + 0.5, 0
    while t < DUR:
        n = int(min(bar, DUR - t) * SR) + int(0.8 * SR)
        place(m, pad(dark[i % 4], n, 1100, 0.008), t, 0.3, -0.25)
        place(m, pad([c + 12 for c in dark[i % 4]], n, 2200, 0.012), t, 0.12, 0.25)
        place(m, bass808(note(dark[i % 4][0] - 12), n), t, 0.55)
        t += bar
        i += 1
    b = 60 / 140
    t = REVEAL + 0.5
    k = 0
    while t < DUR - 0.05:
        if k % 8 in (0, 3, 6):
            place(m, kick(amp=0.8), t)
        if k % 4 == 2:
            place(m, snare() * 0.6, t)
        for h in range(2 if k % 8 < 6 else 4):  # trap hats with rolls
            place(m, hat(amp=0.16), t + h * b / (2 if k % 8 < 6 else 4), pan=0.25)
        t += b
        k += 1
    for ch in range(2):
        m[:, ch] = reverb(m[:, ch], 2.4, 0.22)
    # sfx (dry): whooshes on cuts, wing flaps, ember crackle
    sfx = np.zeros((N, 2))
    for cut in (2.4, 6.0, 7.2, 9.6, 11.0, 15.8):
        place(sfx, whoosh(), cut - 0.25, 0.35, rng.uniform(-0.3, 0.3))
    flaps(sfx, 7.25, 9.5, 4.5, 0.25, 0.3)      # tiny angel: fast little flaps
    flaps(sfx, 14.0, 19.8, 0.9, 0.9, 0.0)      # giant wings: slow heavy flaps
    crackle = rng.standard_normal(N) * (rng.random(N) > 0.9993) * 0.5
    crackle[: t2i(11.0)] = 0
    sfx[:, 0] += crackle
    sfx[:, 1] += np.roll(crackle, 300)
    return m, sfx


def main():
    print("narration:")
    vox, vox_env = voices()
    print("music + sfx...")
    mus, sfx = music()
    # duck the music under the voice
    duck = lp_fast(vox_env, 6)
    duck = 1 - 0.55 * np.clip(duck, 0, 1)
    mix = mus * duck[:, None] + sfx + vox * 1.0
    # gentle master: soft clip + normalise to -1 dBFS, short fades
    mix = np.tanh(mix * 1.1) / np.tanh(1.1)
    mix *= 0.89 / np.max(np.abs(mix))
    f = int(0.03 * SR)
    mix[:f] *= np.linspace(0, 1, f)[:, None]
    mix[-int(0.4 * SR):] *= np.linspace(1, 0, int(0.4 * SR))[:, None]
    out = os.path.join(ROOT, "renders", "tiny_angel_audio.wav")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    sf.write(out, mix.astype(np.float32), SR)
    print("wrote", out)


if __name__ == "__main__":
    main()
