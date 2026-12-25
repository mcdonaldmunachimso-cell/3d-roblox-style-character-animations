# Blocky character shorts — Blender → Three.js → MP4

| Step | Command | What it does |
|---|---|---|
| Textures | `npm run textures` | `blender/textures.py` paints every texture with Pillow: hoodie/pants/sleeve atlases, face, beanie, ball, court, fence, siding, shingles, grass, asphalt. |
| Character | `npm run model` | `blender/build_character.py` (Blender 5.3, headless) builds the rigged avatar + basketball → `src/models/character.glb`, `blender/character.blend`. |
| Scene | `npm run scene` | `blender/build_scene.py` builds the night suburb (street, ~35 houses, cars, lamps, trees, hills, backyard court) → `src/models/scene.glb`, `blender/scene.blend`. |
| Angel | `npm run angel` | `blender/build_angel.py`: guardian angel with halo, 2 feathered wings and 2 demon wings (each wing pivots at its shoulder) → `src/models/angel.glb`. |
| All assets | `npm run assets` | All of the above. Avatars: `hero` plus `npc_red/green/white/pink/yellow/orange` (outfits in `textures.NPCS`, hair/hats in `build_character.VARIANTS`). |
| Live preview | `npm run dev`, open `/short.html?play` | Loops the short in the browser. |
| Check frames | `npm run stills -- 0.5,2.0,3.7` | Renders single 1080×1920 PNGs to `renders/check/`. |
| Final video | `npm run render` | Renders every frame (30 fps) and encodes `renders/short.mp4` with ffmpeg (H.264, CRF 17). |

## How a short is put together
- `src/short/choreo.js` — the whole film as pure functions of time: `SHOTS` (camera moves + shadow framing per shot), `CAPTIONS` (pop-in words), `posePerformer` (bone rotations, ball physics). Edit this to make a new short.
- `src/short/main.js` — renderer: ACES tone mapping, soft shadows (moon + floodlight), street-lamp point lights, sky dome with stars and moon, GTAO ambient occlusion, bloom, vignette + grain. `window.renderAt(t)` draws any frame deterministically.
- `tools/render_video.mjs` — drives headless Chromium frame by frame, then ffmpeg.

## Rig
`Root` (hips) → `Torso` → `Head`, `LeftArm`, `RightArm`; `Root` → `LeftLeg`, `RightLeg`; plus a free `Ball` node.
Bones point up with zero roll, so bone axes = model axes: X = character's left, Y = up, Z = forward.
Swing a limb forward with negative X; lean the torso forward with positive X; raise the left arm sideways with +Z.

## Coordinates
Blender (x, y, z) becomes Three.js (x, z, −y). Street runs along Z at x = 0; the court is centred at (37, 0, 0) with the hoop at x ≈ 45.

`index.html` is the older interactive clip viewer (Idle/Walk/Run/…), still using the same rig.

## The story short ("The tiny angel")
- `story.html` + `src/story/main.js` (world, lights, angels, effects) + `src/story/story.js` (cast, 8 shots, captions, acting).
- Render: `npm run build && node tools/render_video.mjs --page story.html --workers 3 --duration 20 --out renders/tiny_angel_20s.mp4`
  (3 headless browsers in parallel, then ffmpeg with light sharpening).

## Part 2 ("The tiny angel — Part 2", 62 s, morning → noon → sunset → night)
- `story2.html` + `src/story2/main.js` (world, time-of-day lighting, angels, the shadow monster, effects)
  + `src/story2/story.js` (cast, 17 shots, each with a `tod`, acting, angel theft/return, beam)
  + `src/story2/tod.js` (**the saved looks**: `morning`, `noon`, `sunset`, `night` — sky colours, sun/moon, fog, exposure, lamps, windows).
  Any new story can pick a time of day per shot with `tod: 'morning' | 'noon' | 'sunset' | 'night'`.
- Narration, crowd voices, music, SFX and the caption timing all come from one script:
  `.venv/bin/python tools/make_audio2.py` → `renders/tiny_angel_part2_audio.wav` + `src/story2/captions.json`
  (edit `NARRATION` there; `*word*` = red caps caption).
- Render: `npm run build && node tools/render_video.mjs --page story2.html --workers 4 --out renders/tiny_angel_part2_silent.mp4`,
  then `ffmpeg -i renders/tiny_angel_part2_silent.mp4 -i renders/tiny_angel_part2_audio.wav -c:v copy -c:a aac -b:a 192k -shortest share/part2/tiny_angel_part2.mp4`.

## Talking characters, faces and sweet sound (Part 2 v2 and Part 3)
- **Faces**: `.venv/bin/python blender/textures.py --faces` paints `src/models/faces/{id}_{mood}.jpg` for every character:
  base, talk, sad, sadtalk (with tears), cry, shock, angry, angrytalk, happy. `src/common/faces.js` swaps them at render time.
  Each story exports `mood(id, t)`; mouths open/close from `talk.json` (written by the audio script from each voice's loudness).
- **Voices**: `tools/sweet.py` — narrator stays `am_michael` (Part 1 voice); every character has their own voice (`VOICES`).
  Character lines get yellow captions, narrator white, `*word*` red. A 6th field `True` on a line = quiet background voice, no caption.
- **Music**: soft piano (`keys`), strings, music box (`box`), warm drums — `progression`, `melody`, `drums`; ducked under voices.
- **Acting**: `src/common/acting.js` (poses incl. talk, cry, hold, kneelHold, wave, shoulder, cheer; wings; angel flights).
- Part 3: `story3.html`, `src/story3/`, `tools/make_audio3.py` → render with `--page story3.html --workers 4 --duration 62`.

## Next: Part 4

See PART4_NOTES.md (90 s, same graphics, name and story still to come from the user).

## Not Alone (new series)

See NEXT_STORY_NOTES.md and refs/story5/ (background music).

## Setup after cloning
Some large or generated files are not in git (see `.gitignore`). To get them back:

```sh
npm install                                   # Three.js, Vite, Playwright
python3 -m venv .venv && .venv/bin/pip install kokoro-onnx soundfile numpy pillow
mkdir -p assets/tts && cd assets/tts          # Kokoro text-to-speech model (325 MB)
curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx
curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
cd ../..
npm run textures                              # regenerates blender/textures/
```

- Finished videos (`share/`), frames and audio (`renders/`) and the build (`dist/`) are outputs: make them again with the `tools/make_audio_*.py` scripts and `node tools/render_video.mjs --page <story>.html --workers 4 --duration <seconds>`.
- `refs/` (uploaded reference clips and the background track) is kept out of this public repository. Scripts that read `refs/story5/sad_bg_music.wav` need that file put back locally.

## Stories in this repo
| Page | Story |
|---|---|
| `story.html`, `story2.html`, `story3.html` | The tiny angel, Parts 1–3 |
| `notalone.html` | Not Alone, Part 1 |
| `crazy.html` | The Craziest Town |
| `war.html` | The One Who Stood |
| `fall.html` | The Angel Who Fell |
| `plane.html` | Flight 404 |
| `single.html` | Single in This Town |
| `naija.html` | Nigeria: The Road to Independence |
| `allies.html` | Side by Side: Nigeria and America vs the Iron Army (made-up action story, savanna battlefield) |
| `allies2.html` | Side by Side, Part 2: The Iron Fortress (tanks, drones, the charge, the fortress falls) |
| `horror.html` | The Night Janitor… Picked the Wrong Kid (cartoon horror, ink outlines, original cast) |
| `pizza.html` | The Pizza Man… Picked the Wrong House (horror episode 2: same cast, a house at night) |
| `pizza2.html` | The Pizza Man Came Back (Part 2: power cut, emergency call, police car, the cake) |
