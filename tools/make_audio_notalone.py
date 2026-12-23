"""Soundtrack, captions and mouth timing for "Not Alone — Part 1" (47 s). Opens in the classroom.

Run:  .venv/bin/python tools/make_audio_notalone.py
  -> renders/not_alone_part1_audio.wav, src/notalone/captions.json, src/notalone/talk.json
Lines: (start, who, text, latest end[, gain[, background]]). *word* = red caps caption.
Leo = hero, Gabe = npc_orange. Music: the sad D-minor piano from make_sad_music.py, turning warm at the end.
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sweet as S  # noqa: E402

DUR = 47.0
N = int(S.SR * DUR)
FLASH1, FLASH2 = 33.4, 39.2
place = S.place

LINES = [
    (0.4, "narrator", "This is Leo.", 1.6),
    (1.7, "narrator", "Nobody wanted to be his *friend*.", 3.5),
    (4.0, "npc_green", "Look, it's *Leo*!", 5.3),
    (4.85, "npc_white", "Ha ha ha!", 5.6, 1.0, True),
    (5.3, "npc_yellow", "Nobody wants to be your friend!", 7.3),
    (7.35, "npc_white", "Ha ha! *Loser*!", 8.4),
    (8.6, "hero", "I have *no* friends...", 10.0),
    (10.1, "hero", "Why do they laugh at me?", 11.4),
    (11.6, "narrator", "Everyone had *someone*...", 13.3),
    (13.4, "narrator", "except Leo.", 14.9),
    (15.5, "narrator", "Every day... he sat *alone*.", 17.6),
    (17.8, "hero", "I'm all alone...", 19.3),
    (21.3, "npc_orange", "You're *not* alone.", 22.6),
    (22.65, "hero", "Who are you?", 23.65),
    (23.7, "npc_orange", "I'm Gabe. Your *friend*.", 25.2),
    (25.5, "narrator", "From that day... Leo was never *alone*.", 28.4),
    (27.2, "npc_green", "No way...", 28.0, 1.0, True),
    (29.5, "npc_orange", "Leo... I have to *go* now.", 31.2),
    (31.4, "hero", "Go? Go *where*?", 32.9),
    (34.0, "hero", "You're... an *angel*?!", 35.9),
    (37.2, "npc_orange", "And so are *you*, Leo.", 39.0),
    (39.9, "hero", "*Whoa*!", 40.8),
    (41.3, "narrator", "Leo was never *alone*.", 43.0),
    (43.1, "narrator", "He was an *angel* too.", 44.9),
    (45.3, "narrator", "Part *two*...", 46.8),
]

# The user asked for light, sweet, simple voices (not deep): kids sound like kids, a soft narrator.
S.VOICES["narrator"] = "af_heart"
S.VOICES["npc_orange"] = "am_echo"   # Gabe
S.PITCH.update({"hero": 4.5, "npc_orange": 4.0, "npc_green": 4.0, "npc_white": 2.0, "npc_yellow": 2.0})
S.SPEED.update({"narrator": 0.92, "hero": 0.95})
BPM = 76
BAR = 4 * 60 / BPM
Dm, Bb, Gm, A = [50, 53, 57], [46, 50, 53], [43, 46, 50], [45, 49, 52]
F, Cc = [41, 45, 48], [48, 52, 55]
D, Bm, G = [50, 54, 57], [47, 50, 54], [43, 47, 50]
ROLL = [0, 1, 2, 3, 4, 3, 2, 1]
Q, E, H = 1, 0.5, 2
BEAT = 60 / BPM
TUNE = [(69, Q), (67, E), (65, E), (65, H), (None, Q), (62, Q), (65, Q), (67, H), (65, Q), (64, Q), (62, Q), (61, H)]
HOPE = [(72, Q), (74, Q), (77, H), (76, Q), (74, Q), (72, H), (69, Q), (72, Q), (74, 3)]


def music():
    m = np.zeros((N, 2))
    # lonely: the sad rolling piano
    S.progression(m, [Dm, Bb, Gm, A], 0.0, 15.2, BAR, pad=0.08, cut=900, arp=8, arp_amp=0.26, arp_oct=12, pattern=ROLL, bass=0.1)
    S.melody(m, TUNE, 3.6, BEAT, S.keys, 0.24, 0.1)
    # alone on the bench: just a few slow notes
    S.progression(m, [Dm, Gm], 15.2, 19.4, BAR * 0.66, pad=0.1, cut=800, arp=4, arp_amp=0.22, arp_oct=12)
    S.melody(m, [(74, 2), (72, 1), (69, 3)], 16.0, BEAT, S.box, 0.16, -0.1)
    # a friend: it turns warm
    S.progression(m, [F, Cc, Dm, Bb], 19.4, 25.2, BAR * 0.5, pad=0.14, cut=1200, arp=8, arp_amp=0.24, arp_oct=12, pattern=ROLL, bass=0.12)
    S.melody(m, HOPE, 21.4, BEAT * 0.8, S.box, 0.2, -0.1)
    # together: light and sweet
    S.progression(m, [Bb, F, Cc, F], 25.2, 29.2, 1.0, pad=0.14, cut=1500, arp=4, arp_amp=0.22, arp_oct=12, bass=0.14)
    for j in range(8):
        place(m, S.shaker(0.04), 25.2 + j * 0.5)
    # night: "I have to go"
    S.progression(m, [Dm, Bb, Gm, A], 29.2, FLASH1, 1.05, pad=0.12, cut=800, arp=4, arp_amp=0.2, arp_oct=12)
    place(m, S.swell(1.6, 0.35), FLASH1 - 1.6)
    S.heartbeat(m, 31.5, FLASH1 - 0.15, bpm=70, amp=0.3)
    place(m, S.soft_boom(0.7), FLASH1 - 0.02)
    # he was an angel: D major glow
    place(m, S.strings([50, 57, 62, 66], 6.0, 1500, attack=0.4), FLASH1, 0.3)
    for j, n in enumerate((74, 78, 81, 86, 90, 93)):
        place(m, S.box(n, 1.4, 0.6), FLASH1 + 0.2 + j * 0.18, 0.4, (-0.4, 0.4)[j % 2])
    S.progression(m, [D, A], 35.0, FLASH2 - 0.3, 2.0, pad=0.12, cut=1400, arp=4, arp_amp=0.18, arp_oct=12)
    place(m, S.swell(1.6, 0.4), FLASH2 - 1.6)
    place(m, S.soft_boom(0.8), FLASH2 - 0.02)
    # and so is he: big and warm to the end
    S.progression(m, [G, D, A, D], FLASH2 + 0.2, 44.6, 1.35, pad=0.22, cut=2000, arp=8, arp_amp=0.24, arp_oct=12, bass=0.2)
    S.melody(m, [(78, 1), (81, 1), (86, 2), (85, 1), (83, 1), (81, 2), (78, 1), (79, 1), (81, 4)], FLASH2 + 0.6, 0.34, S.box, 0.26)
    place(m, S.strings([50, 57, 62, 66], 3.0, 1600, attack=0.3), 44.6, 0.24)
    for k, n in enumerate([62, 66, 69, 74]):
        place(m, S.keys(n, 3.0, 1.0), 44.6 + k * 0.15, 0.26, (-0.2, 0.2)[k % 2])
    return m


def sfx():
    s = np.zeros((N, 2))
    S.birds(s, 0.0, 15.2, 0.12)
    for j in range(6):                                      # Leo's slow steps
        place(s, S.soft_kick(0.08), 3.7 + j * 0.48)
    for j in range(4):                                      # Gabe walks up
        place(s, S.soft_kick(0.08), 19.5 + j * 0.45, pan=-0.3)
    S.birds(s, 25.2, 29.2, 0.1)
    S.crickets(s, 29.2, DUR)
    S.sparkle(s, FLASH1 + 0.05, 0.5, 81)
    S.flaps(s, FLASH1 + 0.2, 37.0, 0.9, 0.22)
    S.sparkle(s, FLASH2 + 0.05, 0.5, 86)
    S.flaps(s, FLASH2 + 0.2, 44.0, 0.9, 0.24)
    return s


def main():
    root = S.ROOT
    print("voices:")
    vox, duck, caps, talk = S.voices(LINES, DUR)
    print("music + sfx...")
    S.finish(DUR, vox, duck, music(), sfx(), os.path.join(root, "renders", "not_alone_part1_audio.wav"), caps, talk,
             os.path.join(root, "src", "notalone", "captions.json"), os.path.join(root, "src", "notalone", "talk.json"))


if __name__ == "__main__":
    main()
