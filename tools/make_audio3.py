"""Soundtrack, captions and mouth timing for "The tiny angel — Part 3" (62 s).

Run:  .venv/bin/python tools/make_audio3.py
  -> renders/tiny_angel_part3_audio.wav, src/story3/captions.json, src/story3/talk.json
Lines: (start, who, text, latest end[, gain[, background]]). *word* = red caps caption.
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sweet as S  # noqa: E402

DUR = 62.0
N = int(S.SR * DUR)
FLASH = 51.0
place = S.place

LINES = [
    (0.3, "narrator", "After that night...", 1.7),
    (1.8, "narrator", "everything *changed*.", 3.4),
    (4.5, "npc_green", "Yaaay!", 5.2, 1.0, True),
    (4.7, "npc_yellow", "Woo-hoo!", 5.4, 1.0, True),
    (4.9, "npc_pink", "Good morning, *hero*!", 6.3),
    (6.4, "npc_red", "Thank you for saving our angels!", 8.3),
    (8.6, "hero", "It wasn't me... it was my little buddy.", 11.2),
    (11.7, "narrator", "But one person... stayed *alone*.", 14.6),
    (16.4, "hero", "Hey! Are you okay?", 18.0),
    (18.8, "npc_stranger", "That shadow... it was *mine*.", 21.0),
    (21.2, "npc_stranger", "When I lost my angel, I was so sad... it grew.", 24.4),
    (24.8, "hero", "You're not alone *anymore*.", 26.7),
    (27.0, "npc_pink", "We're sorry we were scared of you.", 28.9),
    (29.0, "npc_green", "Come with us!", 29.95),
    (30.4, "narrator", "By sunset... he finally had *friends*.", 33.4),
    (31.2, "npc_red", "Ha ha ha!", 32.0, 1.0, True),
    (34.4, "narrator", "But that night's power... had a *price*.", 37.0),
    (37.1, "hero", "Buddy? What's wrong?", 38.4),
    (38.6, "hero", "Please... *wake up*!", 40.2),
    (40.4, "narrator", "His angel had used *all* its light.", 42.4),
    (42.9, "npc_pink", "What do we do?", 44.1),
    (44.4, "npc_stranger", "He gave us our angels back...", 46.0),
    (46.1, "npc_stranger", "Now we give him our *light*.", 47.8),
    (48.2, "narrator", "Every angel shared a little light.", 50.6),
    (51.3, "narrator", "And his little angel...", 52.6),
    (52.7, "narrator", "*woke up*!", 53.6),
    (52.9, "npc_yellow", "Yaaay!", 53.6, 1.0, True),
    (54.1, "hero", "Buddy! You're *back*!", 55.6),
    (55.9, "narrator", "This time... the town saved *him*.", 58.0),
    (58.3, "narrator", "But far away... something else woke up too.", 60.6),
    (60.8, "narrator", "Part *four*?", 61.9),
]

C, G, Am, F, Em, Dm = [48, 55, 60, 64], [43, 55, 59, 62], [45, 57, 60, 64], [41, 57, 60, 65], [40, 55, 59, 64], [38, 57, 62, 65]
E7 = [40, 56, 59, 62]


def music():
    m = np.zeros((N, 2))
    # MORNING: bright and happy
    S.progression(m, [C, G, Am, F], 0.0, 11.4, 2.5, pad=0.12, arp=8, arp_amp=0.22, bass=0.18)
    S.melody(m, [(72, 1), (76, 1), (79, 2), (77, 1), (76, 1), (74, 2), (76, 1), (79, 1), (84, 2), (83, 1), (81, 1), (79, 2),
                 (77, 1), (76, 1), (74, 4)], 3.6, 0.32, S.box, 0.3)
    S.drums(m, 3.6, 11.4, 96, kick=0.35, snare=0.15, shake=0.035)
    # one person stayed alone
    S.progression(m, [Am, F, C, Em], 11.4, 15.2, 1.9, pad=0.12, arp=4, arp_amp=0.18)
    # NOON: tender talk
    S.progression(m, [F, C, Am, G], 15.0, 24.6, 2.4, pad=0.12, arp=4, arp_amp=0.17)
    S.melody(m, [(69, 2), (72, 2), (71, 4), (69, 2), (67, 2), (64, 4)], 19.0, 0.6, S.keys, 0.22)
    # "you're not alone anymore": warm strings swell, hope
    S.progression(m, [F, G, C, Am], 24.6, 30.2, 1.4, pad=0.2, cut=1800, arp=4, arp_amp=0.18, bass=0.2)
    # SUNSET: the party
    S.progression(m, [C, Am, F, G], 30.0, 34.3, 1.07, pad=0.12, arp=4, arp_amp=0.2, bass=0.18)
    S.drums(m, 30.0, 34.2, 112, kick=0.32, snare=0.14, shake=0.04)
    # the music box slows down... and stops
    t, gap = 34.4, 0.22
    for n in (84, 81, 79, 76, 74, 72, 69, 67):
        place(m, S.box(n, 1.6, 0.7), t, 0.6, 0.2)
        t += gap
        gap *= 1.35
    place(m, S.strings([33, 45], 4.0, 500), 34.6, 0.25)
    S.progression(m, [Am, F, C, G], 38.4, 42.4, 2.0, pad=0.14, arp=4, arp_amp=0.18)
    S.melody(m, [(76, 2), (74, 2), (72, 3), (69, 5)], 38.6, 0.45, S.keys, 0.26)
    # NIGHT: sad, then rising as the angels share their light
    S.progression(m, [Am, F, Dm, E7], 42.4, 47.9, 1.4, pad=0.16, arp=2, arp_amp=0.16)
    place(m, S.strings([45, 52, 57, 64], 3.2, 900, attack=2.6), 47.9, 0.3)
    for j, n in enumerate((72, 74, 76, 79, 81, 84, 86, 88, 91)):  # bells climbing
        place(m, S.box(n, 1.4, 0.6), 48.2 + j * 0.3, 0.5, (-0.4, 0.4)[j % 2])
    place(m, S.swell(2.6, 0.35), FLASH - 2.6)
    S.heartbeat(m, 48.0, FLASH - 0.2, bpm=70, amp=0.3, faster=0.94)
    place(m, S.soft_boom(0.7), FLASH - 0.02)
    # it woke up: big, sweet, happy
    S.progression(m, [C, G, Am, F], FLASH + 0.2, 58.2, 1.75, pad=0.22, cut=2100, arp=8, arp_amp=0.2, bass=0.24)
    S.melody(m, [(79, 2), (81, 1), (79, 1), (76, 2), (72, 2), (74, 2), (76, 1), (77, 1), (79, 4),
                 (84, 2), (83, 2), (81, 2), (79, 2)], FLASH + 0.4, 0.27, S.box, 0.3)
    S.drums(m, FLASH + 0.2, 58.0, 118, kick=0.42, snare=0.18, shake=0.04)
    # far away: something woke up
    place(m, S.strings([33, 40, 45], 3.8, 450), 58.2, 0.32)
    place(m, S.soft_boom(0.6), 59.0)
    place(m, S.box(68, 2.5, 0.7), 60.8, 0.5, 0.2)
    return m


def pop(amp=0.35):
    n = int(1.2 * S.SR)
    t = np.arange(n) / S.SR
    x = S.lp_fast(S.rng.standard_normal(n), 2500) * np.exp(-t * 9) * 0.6
    crackle = S.rng.standard_normal(n) * (S.rng.random(n) > 0.997) * np.exp(-t * 2.5) * 0.6
    return (x + crackle) * amp


def sfx():
    s = np.zeros((N, 2))
    S.birds(s, 0.0, 15.0, 0.14)
    place(s, S.soft_kick(0.25), 3.95)                      # the door
    for j in range(4):
        place(s, S.soft_kick(0.12), 4.5 + j * 0.43)
    for j in range(7):                                      # he crosses the street
        place(s, S.soft_kick(0.11), 15.3 + j * 0.43)
    for j in range(5):                                      # the neighbours come over
        place(s, S.soft_kick(0.09), 24.9 + j * 0.45, pan=0.3)
    S.flaps(s, 34.4, 35.9, 3.0, 0.1)
    place(s, S.box(64, 1.4, 0.6), 36.7, 0.4)                # it lands in his hands
    S.crickets(s, 42.4, 58.2)
    for i in range(7):
        place(s, S.box(76 + i * 2, 1.2, 0.5), 48.9 + i * 0.15, 0.4, (-0.5, 0.5)[i % 2])
    S.sparkle(s, FLASH + 0.05, 0.5, 79)
    S.flaps(s, FLASH + 0.2, 54.0, 1.4, 0.3)
    for tt in (55.0, 55.7, 56.5):
        place(s, pop(), tt, 1, S.rng.uniform(-0.5, 0.5))
    return s


def main():
    root = S.ROOT
    print("voices:")
    vox, duck, caps, talk = S.voices(LINES, DUR)
    print("music + sfx...")
    S.finish(DUR, vox, duck, music(), sfx(), os.path.join(root, "renders", "tiny_angel_part3_audio.wav"), caps, talk,
             os.path.join(root, "src", "story3", "captions.json"), os.path.join(root, "src", "story3", "talk.json"))


if __name__ == "__main__":
    main()
