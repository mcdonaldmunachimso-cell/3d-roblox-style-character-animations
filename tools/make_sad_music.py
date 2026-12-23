"""Original sad background music for the school story (after The tiny angel Part 4).

Same feeling as the track the user sent (D minor, slow, soft rolling piano, warm low tones,
no drums, no bright highs), but our own notes, so YouTube will not flag it.

  .venv/bin/python tools/make_sad_music.py   ->  share/sad_music/sad_school_music.{wav,mp3}
"""
import os
import subprocess
import sys

import numpy as np
import soundfile as sf

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sweet as S  # noqa: E402

SR = S.SR
BPM = 76
BEAT = 60 / BPM
BAR = 4 * BEAT
DUR = 90.0

# D minor chords (MIDI): Dm, Bb, Gm, A (A major = the sad "pull" back home)
Dm, Bb, Gm, A, F, C = [50, 53, 57], [46, 50, 53], [43, 46, 50], [45, 49, 52], [41, 45, 48], [48, 52, 55]
VERSE = [Dm, Bb, Gm, A]
TURN = [Dm, F, C, A]
ROLL = [0, 1, 2, 3, 4, 3, 2, 1]          # up and down, like the piano in the reference

R, H, Q, E = 4, 2, 1, 0.5                 # beats: whole, half, quarter, eighth
TUNE_A = [(69, Q), (67, E), (65, E), (65, H), (None, Q), (62, Q), (65, Q), (67, H), (65, Q),
          (64, Q), (62, Q), (61, H), (None, H), (64, Q), (69, H + Q)]
TUNE_B = [(74, Q), (72, E), (70, E), (69, H), (None, Q), (65, Q), (69, Q), (72, H), (70, Q),
          (69, Q), (67, Q), (64, H), (None, Q), (65, Q), (62, R)]


def bars(n):
    return n * BAR


def main():
    n = int(DUR * SR)
    buf = np.zeros((n, 2))

    t = 0.0
    # 1) piano alone, quiet and lonely
    S.progression(buf, VERSE, t, t + bars(4), BAR, pad=0.0, arp=8, arp_amp=0.30, arp_oct=12, pattern=ROLL)
    t += bars(4)
    # 2) warm strings and low piano join
    S.progression(buf, VERSE, t, t + bars(4), BAR, pad=0.12, cut=900, arp=8, arp_amp=0.30, arp_oct=12, pattern=ROLL, bass=0.12)
    S.melody(buf, TUNE_A, t, BEAT, inst=S.keys, amp=0.30, pan=0.1)
    t += bars(4)
    # 3) the sad turn, music box answers
    S.progression(buf, TURN, t, t + bars(4), BAR, pad=0.15, cut=1000, arp=8, arp_amp=0.28, arp_oct=12, pattern=ROLL, bass=0.13)
    S.melody(buf, TUNE_B, t, BEAT, inst=S.box, amp=0.22, pan=-0.1)
    t += bars(4)
    # 4) fullest part, strings swell, both tunes
    S.progression(buf, VERSE, t, t + bars(4), BAR, pad=0.20, cut=1200, arp=8, arp_amp=0.30, arp_oct=12, pattern=ROLL, bass=0.15)
    S.melody(buf, TUNE_A, t, BEAT, inst=S.keys, amp=0.30, pan=0.1)
    S.melody(buf, [(m + 12 if m else None, b) for m, b in TUNE_A], t, BEAT, inst=S.box, amp=0.10, pan=-0.2)
    S.place(buf, S.swell(bars(4), 0.35), t, 0.5)
    t += bars(4)
    # 5) back to piano alone, ends on D minor and fades
    S.progression(buf, VERSE, t, DUR - 6, BAR, pad=0.06, cut=800, arp=8, arp_amp=0.26, arp_oct=12, pattern=ROLL)
    end = DUR - 6
    S.place(buf, S.strings(Dm, 6.0, 800), end, 0.12)
    for k, m in enumerate([62, 65, 69, 74]):
        S.place(buf, S.keys(m, 5.0, 1.0), end + k * 0.18, 0.28, (-0.2, 0.2)[k % 2])

    # soft room echo so the piano sounds warm, not dry
    d = int(0.23 * SR)
    for g in (0.25, 0.12, 0.06):
        buf[d:] += buf[:-d] * g
        d += int(0.19 * SR)

    fade = int(4.0 * SR)
    buf[-fade:] *= np.linspace(1, 0, fade)[:, None]
    buf[:int(0.4 * SR)] *= np.linspace(0, 1, int(0.4 * SR))[:, None]
    buf *= 0.9 / np.abs(buf).max()

    out = os.path.join(S.ROOT, "share", "sad_music")
    os.makedirs(out, exist_ok=True)
    raw = os.path.join(out, "_raw.wav")
    sf.write(raw, buf, SR)
    wav, mp3 = os.path.join(out, "sad_school_music.wav"), os.path.join(out, "sad_school_music.mp3")
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", raw, "-af", "loudnorm=I=-18:TP=-1.5:LRA=11",
                    "-ar", "48000", wav], check=True)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", wav, "-b:a", "256k", mp3], check=True)
    os.remove(raw)
    print("wrote", wav, mp3)


if __name__ == "__main__":
    main()
