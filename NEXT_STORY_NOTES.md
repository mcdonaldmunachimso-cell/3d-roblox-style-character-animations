# New Roblox story (after Part 4 of The tiny angel)

Notes from the user, 17 Dec 2026. Do this only after Part 4 is finished.

## Order
1. Finish "The tiny angel" Part 4 (see PART4_NOTES.md).
2. Then make this new Roblox video.

## Story idea (the user's words, cleaned up)
- A sad story.
- Everyone has a girlfriend except the main character ("me").
- When he goes to school, people laugh at him.
- Name and full story still to come from the user. Ask about length
  (Part 4 is 90 s) and the ending they want.

## Music
- The user sent a TikTok screen recording of a track called
  "roblox-story-bg.mp3", labelled "free to use, no need to credit".
- Saved here: refs/story5/reference.mp4 (the original upload)
  and refs/story5/sad_bg_music.wav (the music only, 77.5 s, TikTok
  ending cut off, fades in and out, -28 LUFS so it needs boosting).
- It is a screen recording, so quality is lower than a real file.
  Ask the user for the original mp3 if they have it.
- Use it as the background music, quieter under the voices.

## Keep from the angel videos
- Same graphics (Blender town and Roblox-style characters), tall
  1080x1920 for YouTube, the narrator voice, every character
  talking, sad and crying faces, captions.
- A school building will be needed (the town has no school yet).

## Our own music (made 17 Dec 2026)
- The user asked me to make a sound like theirs. tools/make_sad_music.py
  makes share/sad_music/sad_school_music.{wav,mp3}: 90 s, D minor, 76 BPM,
  rolling piano, soft strings, music-box tune, no drums. It is new music
  with the same feeling as the TikTok track (same key and speed), so it is
  safe for YouTube. Use this by default; use the TikTok track only if the
  user asks.

## DONE: "Not Alone — Part 1" (made 17 Dec 2026, 47 s)
The user gave the story: the boy has no friends, people insult him, he meets
a friend his size who says "you're not alone"; the friend is an angel but the
boy only finds out at the end; then the boy is an angel too. "Next part we go
Part 2."
- Leo = hero model (am_liam). Gabe = npc_orange (am_echo), the hidden angel.
  Bullies: npc_green, npc_yellow, npc_white. Couple: npc_red + npc_pink.
- New school in the town: "Maple Hill School", Blender school() in
  build_scene.py, east side of the street, Three.js x 15, z -146..-192.
  Bench at (12.6, -150).
- Code: src/notalone/ (story.js, main.js), notalone.html,
  tools/make_audio_notalone.py. Video: share/notalone/not_alone_part1.mp4.
- Part 2 of Not Alone: still to come from the user (and Angel Part 4).

## Fixes after the user's review (17 Dec 2026)
- "Bodies joined / glitching": kids side by side now stay >= 4 apart (a body with
  arms is 4 wide); bench is 7 long; nobody walks through the camera.
- New classroom set (blender classroom(), a closed room at Three y = -40 under
  the town) with desks, chalkboard, posters, ceiling lights; Leo says
  "I have no friends..." there; cameras move around (orbits / glides).
- Voices lighter (user: "not deep, light, sweet, sad"): narrator af_heart,
  kids pitched up a few semitones (sweet.PITCH), soft fades on every line so
  there are no clicks. Checked: no clicks, no clipping, -15.8 LUFS.

## The Craziest Town (funny short, 60 s) — done
- Files: `src/crazy/story.js`, `src/crazy/main.js`, `crazy.html`, `tools/make_audio_crazy.py`.
- Output: `share/crazy/craziest_town.mp4`, web copy in `share/crazy_web/`.
- Story: hero shows "our town" where everybody is crazy "…except us": bird on his head, Mike late for 3 years,
  Lily's pet rock, car-or-cat argument, bird steals the beanie, chase, crowd says "HE'S the crazy one", bird returns wearing the hat.
- Possible Part 2: the bird gets its own friends / the cat car race.
- v2 fixes (user feedback 18 Dec): houses were smaller than the people (doors 3 tall vs 5.4-tall
  characters) -> every street house now built at k=2 like the hero house (build_scene.py; backup
  renders/scene_before_bigtown.glb). Crackling came from the noise "peck" and "record scratch" sound
  effects -> replaced with a soft wood "tok" and a smooth slide. Voices: all light female Kokoro voices
  pitched +2..3.5 (about 190-235 Hz). Music: the user's own "roblox-story-bg" track
  (refs/story5/sad_bg_music.wav), with a tape-stop at 41 s and back at 50.4 s.
- RULE for all next videos: houses at k=2 scale, light voices only (no am_* voices), no noise-burst SFX,
  check the soundtrack for sample jumps > 0.3 before muxing.
- v3 (user feedback 18 Dec): the bird was as big as his head -> bird scaled to 0.55 (its hat 0.5 of that).
  New opening: the camera dives from high over the town down to him while he says "Welcome to our town!"
  (+ whoosh). RULE: start the next videos with this kind of "incoming" fly-down shot.

## The One Who Stood (life/history story, 50.5 s) — made 20 Dec 2026
- User: "AI video about life and history, one man who fights a war and wins, ~46-50 s."
- Original story (no real person): sunset town -> night army with torches -> everyone runs -> hero stays
  ("This is my home. I will not run.") -> captain (npc_stranger in armour) "One man? Against all of us?" -> CHARGE,
  5 waves knocked away (no blood, they fall and later run away) -> morning, army gone -> town cheers ->
  narrator: "Life will send you battles. You don't have to be the biggest... you just have to stand."
- Files: src/war/{main.js,story.js}, war.html, tools/make_audio_war.py -> renders/one_who_stood_audio.wav.
- Army = 10 SkeletonUtils clones of the neighbour models in dark armour + helmets + spears, 4 torches.
- Hero gear: sword (RightArm, pitch via fx.sword.rotation.x), round shield (LeftArm), cloth cape (Torso).
- sweet.py now has LP_CUT (voice top cut); war uses 5200 to soften harsh "s" sounds.
- Output: share/war/one_who_stood.mp4 (+ _phone.mp4), share/war_web/.

## The Angel Who Fell (56.5 s), done
- Michael, Gabriel, Raphael and Uriel, plus Lucifer, who ends with 4 wings (charred angel wings + devil wings). Each archangel says "I am ___".
- Files: src/fall/{main.js,story.js}, fall.html, tools/make_audio_fall.py (run with .venv/bin/python) -> renders/angel_who_fell_audio.wav.
- Heaven lighting: keep the throne light small and far away (core r 4.5 at z -110, halo 46 at opacity 0.2, light 55). A big core washes out every shot.
- Don't use a big beam cylinder for the fall streak; it looked odd. Embers only.
- Outputs: share/fall/angel_who_fell.mp4, share/fall_web/.

## Flight 404 (46.5 s, funny), done
- An original plane comedy, made after the user shared someone else's plane TikTok as a style reference (nothing copied from it). Leo presses the red button, the plane does a barrel roll and flies upside down, he saves it with the yellow lever, and the pilot hires him.
- Files: src/plane/{main.js,story.js}, plane.html, tools/make_audio_plane.py -> renders/flight404_audio.wav.
- The cabin set sits at y 300 and the outside plane is a separate group; each is hidden in the other's shots. The sky sphere follows the camera (otherwise it goes black far from the origin).
- Upside down = camera roll π, with loose things and people on the ceiling: rotation (π, π - yaw, 0).
- Seat backs must stay low (top about 4.5) or they hide faces.
- The user said "make it funny": every line is a joke beat.

## Single in This Town (41.5 s, funny), made
- Files: src/single/main.js, src/single/story.js, single.html, tools/make_audio_single.py
- Night town plus a block party in the street (dance floor at z -50), my bedroom set at y 300 (desk faces the window at x -8; I sit at (-3.8, 1.32, 0) facing -x).
- Narrator = me (af_sky +2). Kokoro says "house" as /haʊs/ (checked with the phonemizer).
- Bedroom cameras must sit at about x -7.7, y 6.4, z 1.2–2.2 looking down at y about 4.4, or the desk hides my face.

## Nigeria: The Road to Independence (34.5 s, true history), made
- Files: src/naija/main.js, src/naija/story.js, naija.html, tools/make_audio_naija.py
- The user asked for "America versus Nigeria" as history: they never fought. Nigeria became independent from Britain, through talks, on 1 Oct 1960. America appears as a friend welcoming the new nation.
- Flags are canvas textures (Nigeria, UK, US with 50 stars) on waving cloth planes; the hand flags stay upright by undoing the arm's rotation.
- Bug to avoid: `group.add(mesh).position.set(...)` moves the GROUP (add returns the parent).
- Do not replace an actor's Skin material: the face is drawn on it.

## Side by Side (Nigeria + America vs the Iron Army), done
- 37.5 s made-up war story on a savanna battlefield (no town). src/allies, tools/make_audio_allies.py.
- Part 1: Nigeria holds the sandbag line and wins. Part 2: the Iron Army returns with a giant; America answers the radio; jets; side by side they win.
- Ends with "Follow for Part 2!": the user may want a Part 2 (who they team up with next).
- Rifles with muzzle flashes and tracers, explosions (opaque instanced balls), jets. Enemy is a made-up robot army, not a real country.
- Part 2 done: "The Iron Fortress" (38.5 s), src/allies2, tools/make_audio_allies2.py. Ends with "Follow for Part 3!".

## Horror channel, episode 1: The Night Janitor (done; v2 is 54 s with new voices, creepy ambience, bigger locker)
- Cartoon horror style: src/horror (own toon renderer with ink outlines from a normal+depth pass). tools/make_audio_horror.py.
- Original cast: Ozzie (calm kid, curly hair, glasses, orange vest), Pip (purple bob, yellow raincoat), the Night Janitor (tall, light-bulb head, mop).
- The user wants more episodes in this style; never copy other creators characters.

## Horror channel, episode 2: The Pizza Man (done, 56 s)
- src/pizza (copy of the horror renderer with a house set: living room, front door with peephole on a hinge, window, porch, lawn). tools/make_audio_pizza.py.
- Kids are scaled 0.68 so they fit the house (door 2.35 high). The Pizza Man is ~3.1 tall: he bends with legs splayed (pm(..., { splay })) to reach the window and the door.
- aimHead(a, x, z) places a character so its head lands at x, z (used for the peephole, window and lean-in).
- Ending hook: he wakes up on the lawn with red eyes. Part 2 idea: he comes back with "dessert".

## Pizza Man Part 2 (done, 82 s)
- src/pizza2 (the pizza house plus a street, a police car with flashing lights, a mail slot with fingers, Pip's phone, the dessert box and cake). tools/make_audio_pizza2.py (siren, phone tones, operator voice af_sarah).
- Ends on "SEE YOU SOON" and red eyes in the trees: Part 3 hook.
