"""Soundtrack, captions and mouth timing for "The tiny angel — Part 2" (62 s).

Run:  .venv/bin/python tools/make_audio2.py
  -> renders/tiny_angel_part2_audio.wav, src/story2/captions.json, src/story2/talk.json
Lines are (start, who, text, latest end). *word* = red caps caption. Characters talk; the narrator keeps the Part 1 voice.
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sweet as S  # noqa: E402

DUR = 62.0
N = int(S.SR * DUR)
FLASH = 44.0
place = S.place

LINES = [
    (0.3, "narrator", "The next morning...", 1.9),
    (2.0, "narrator", "everyone acted like *nothing* happened.", 4.4),
    (5.0, "hero", "Good morning, everyone!", 6.7),
    (8.1, "npc_pink", "Don't look at him.", 9.35),
    (9.4, "narrator", "Nobody would *look* at him.", 10.6),
    (10.7, "narrator", "And his angel... was *tiny* again.", 12.6),
    (12.7, "hero", "It's okay, little buddy.", 14.1),
    (14.5, "narrator", "At noon... a *stranger* came to town.", 17.4),
    (18.2, "narrator", "He had no angel.", 19.4),
    (19.6, "npc_green", "W-what is *that*?!", 20.6),
    (20.7, "narrator", "Only a *shadow*.", 21.9),
    (22.1, "narrator", "And it was *hungry*.", 23.2),
    (23.3, "npc_red", "Hey! That's *my* angel!", 24.75),
    (24.85, "narrator", "One by one...", 25.95),
    (26.0, "npc_pink", "No... please... not my angel!", 28.3),
    (28.4, "narrator", "By sunset... every angel was *gone*.", 30.8),
    (31.0, "npc_pink", "Why would it take them?", 32.4),
    (32.6, "npc_yellow", "I miss my angel...", 33.9),
    (34.7, "narrator", "Except...", 35.8),
    (36.3, "narrator", "*one*.", 37.2),
    (37.5, "hero", "Stay behind me, little buddy.", 39.7),
    (40.3, "narrator", "That night... it came for *him*.", 42.0),
    (42.1, "npc_yellow", "Run!", 42.6),
    (42.75, "narrator", "*Big* mistake.", 43.9),
    (44.6, "narrator", "*Four* wings.", 45.8),
    (45.9, "narrator", "Half angel.", 47.0),
    (47.1, "narrator", "Half *demon*.", 48.7),
    (49.3, "narrator", "And every stolen angel... came *home*.", 51.6),
    (51.7, "npc_red", "My angel's back!", 52.9),
    (53.0, "narrator", "Even one nobody expected.", 54.7),
    (54.9, "npc_stranger", "...thank you.", 55.9),
    (56.0, "narrator", "The stranger's angel...", 57.4),
    (57.5, "narrator", "was the *first* one taken.", 59.5),
    (59.9, "narrator", "Part *three*?", 61.4),
]

C, G, Am, F, Em, Dm = [48, 55, 60, 64], [43, 55, 59, 62], [45, 57, 60, 64], [41, 57, 60, 65], [40, 55, 59, 64], [38, 57, 62, 65]
Bb, Gm, A_ = [46, 58, 62, 65], [43, 58, 62, 67], [45, 57, 61, 64]


def music():
    m = np.zeros((N, 2))
    # MORNING: warm C major, soft piano arpeggio, music-box melody
    bar = 3.0  # 80 bpm, 4 beats
    S.progression(m, [C, G, Am, F], 0.0, 8.7, bar, pad=0.12, arp=8, arp_amp=0.22)
    S.melody(m, [(76, 2), (79, 2), (77, 1), (76, 1), (74, 2), (72, 2), (74, 2), (76, 4)], 1.5, 0.75, S.box, 0.35)
    # they turn away: the same tune goes minor and thin
    S.progression(m, [Am, F, C, Em], 8.7, 14.2, 2.75, pad=0.12, arp=4, arp_amp=0.2)
    S.melody(m, [(72, 2), (71, 2), (69, 4)], 10.6, 0.7, S.box, 0.25)
    place(m, S.box(80, 2.0, 0.6), 13.1, 1, 0.3)  # the halo flicker: one odd, sweet-sad bell
    # NOON: gentle tension: low strings, a slow piano ostinato
    t = 14.0
    while t < 22.0:
        for j, n in enumerate((50, 57, 62, 57)):
            place(m, S.keys(n, 1.2), t + j * 0.5, 0.22, (-0.3, 0.3)[j % 2])
        t += 2.0
    place(m, S.strings([38, 45, 50], 8.4, 700), 14.0, 0.22)
    place(m, S.swell(2.0, 0.5), 17.8)
    place(m, S.soft_boom(0.55), 19.75)
    S.progression(m, [Dm, Bb, Gm, A_], 20.0, 28.2, 2.0, pad=0.16, cut=1000, arp=4, arp_amp=0.18, bass=0.22)
    S.heartbeat(m, 22.0, 28.0, bpm=72, amp=0.32, faster=1.0)
    # SUNSET: sad piano
    S.progression(m, [Am, F, C, G], 28.0, 34.6, 3.3, pad=0.14, arp=6, arp_amp=0.2)
    S.melody(m, [(76, 3), (74, 1), (72, 2), (69, 2), (72, 3), (71, 1), (69, 4)], 28.6, 0.55, S.keys, 0.32)
    # except one: hush, a low string note and a heartbeat
    place(m, S.strings([33, 45], 5.8, 500), 34.4, 0.3)
    S.heartbeat(m, 37.0, 40.0, bpm=62, amp=0.35)
    # NIGHT: strings rise, heartbeat speeds up, a soft swell into the flash
    place(m, S.strings([45, 52, 57], 4.1, 900, attack=3.5), 40.0, 0.3)
    S.heartbeat(m, 40.2, FLASH - 0.15, bpm=80, amp=0.42, faster=0.92)
    place(m, S.swell(2.4, 0.45), FLASH - 2.4)
    place(m, S.soft_boom(0.85), FLASH - 0.02)
    # the four wings: big, warm, heroic
    S.progression(m, [Am, F, C, G], FLASH + 0.4, 49.2, 2.2, pad=0.22, cut=1800, arp=8, arp_amp=0.16, bass=0.3)
    S.drums(m, FLASH + 0.4, 49.2, 108, kick=0.5, snare=0.22, shake=0.04)
    # the angels come home: sweet and bright
    S.progression(m, [C, G, Am, F], 49.2, 59.6, 2.4, pad=0.18, cut=2000, arp=8, arp_amp=0.2, bass=0.22)
    S.melody(m, [(79, 2), (81, 1), (79, 1), (76, 2), (72, 2), (74, 2), (76, 1), (77, 1), (76, 4),
                 (72, 2), (74, 2), (76, 2), (79, 2), (77, 2), (76, 2), (74, 4)], 49.4, 0.3, S.box, 0.3)
    S.drums(m, 49.2, 59.2, 100, kick=0.38, snare=0.16, shake=0.035)
    # cliffhanger: soft low chord and one bell
    place(m, S.strings([33, 45, 52], 2.4, 700), 59.7, 0.3)
    place(m, S.box(69, 2.0, 0.8), 59.9, 1, 0.2)
    return m


def sfx():
    s = np.zeros((N, 2))
    S.birds(s, 0.0, 13.8, 0.14)
    place(s, S.soft_kick(0.25), 4.4)                       # the door
    for j in range(8):                                     # his footsteps
        place(s, S.soft_kick(0.12), 5.0 + j * 0.43)
    t = 14.2
    while t < 22.0:                                        # the stranger's slow steps
        place(s, S.soft_kick(0.18), t)
        t += 0.53
    for T in (22.5, 23.1, 23.7, 24.3, 25.5, 26.4):         # each angel is taken: a falling bell
        for j, n in enumerate((88, 84, 81, 76)):
            place(s, S.box(n, 0.9, 0.5), T + j * 0.18, 1, S.rng.uniform(-0.4, 0.4))
    S.flaps(s, 10.6, 14.0, 4.5, 0.12, 0.3)
    S.flaps(s, 37.0, 40.0, 6.5, 0.12, 0.2)
    S.flaps(s, 44.4, 59.0, 0.9, 0.45)
    S.crickets(s, 40.0, 44.0)
    S.crickets(s, 52.0, DUR)
    place(s, S.strings([76, 83], 1.9, 3000, amp=0.5, attack=0.1), 46.15, 0.5)  # the beam: a bright chord
    place(s, S.soft_boom(0.5), 47.35)
    for i, R in enumerate((49.5, 49.75, 50.0, 50.25, 50.5, 50.75)):
        place(s, S.box(76 + (0, 2, 4, 7, 9, 12)[i], 1.6, 0.6), R + 1.5, 1, (-0.5, 0.5)[i % 2])
    S.sparkle(s, 55.0, 0.35)
    return s


def main():
    root = S.ROOT
    print("voices:")
    vox, duck, caps, talk = S.voices(LINES, DUR)
    print("music + sfx...")
    S.finish(DUR, vox, duck, music(), sfx(), os.path.join(root, "renders", "tiny_angel_part2_audio.wav"), caps, talk,
             os.path.join(root, "src", "story2", "captions.json"), os.path.join(root, "src", "story2", "talk.json"))


if __name__ == "__main__":
    main()
