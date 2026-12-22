# SAHRA CITY DRIVER — سائق مدينة الصحراء

A browser driving game in a GTA-style city. Take the yellow taxi down palm-lined
Sahra Boulevard, past downtown towers, shop streets, the golden mosque, the
ocean drive and the hills with the SAHRA sign. Race the checkpoint route for a
best lap, or cruise in free roam.

Plain HTML, JavaScript and WebGL 2: no dependencies, no build step.

## Run

Open `index.html` in a current Chrome, Edge, Firefox or Safari. Keep the folder
together, because the page loads `textures.js` and `js/`. Or serve it from
inside the game folder:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Controls

| Input | Action |
|---|---|
| W / S (or arrows) | Accelerate / brake and reverse |
| A / D | Steer |
| Space | Handbrake (drift) |
| Shift | Boost |
| C / V | Camera: near, far, hood, aerial |
| Mouse drag / B | Look around / look back |
| E | Horn |
| F | Selfie with Nadia (stop beside her first) |
| R | Reset the car onto the nearest road |
| T | Time trial ⇄ free roam |
| M | Mute |
| H | Show or hide the help box |
| Esc / P | Pause menu (graphics quality, sound, mode) |

## What's in the city

- **Trees from image textures.** Date, tall and fan palms built from a
  palm-frond image, leafy and round street trees from canopy images, shrubs and
  agaves, all with bark-textured trunks, wind sway, sunlight through the leaves
  and shadows.
- **Map.** A 9 × 10 block grid with a planted boulevard, a wide cross avenue,
  glass towers downtown, shop streets with awnings and English/Arabic signs,
  Spanish-style houses, parks, parking lots, a gas station, a mosque, a beach
  and ocean, and hills.
- **Street life.** Cars and buses that drive on the right and stop at traffic
  lights, pedestrians who jump out of the way, parked cars, street lamps,
  benches, hydrants and bus stops.
- **A modern fleet.** Five cars and a city bus rebuilt from generated reference
  photos: an electric fastback saloon, a compact hatch, a mid-engine coupe, a
  crossover with a black roof and rails, a pickup with a tall chrome grille, and a
  low-floor electric bus. Full-width LED light bars front and rear, blanked-off EV
  noses or deep grilles, flush door handles, painted A/C pillars, four wheel
  styles (aero, turbine, mesh, truck) and a sliding paint palette. See
  [`docs/CARS.md`](docs/CARS.md) and `assets/cars/`.
- **A crowd of real people.** Every pedestrian is a hand-built human — jaw, ears,
  nose, lips, eyes, hair (short, long, bun, buzz, cap, hijab), hands with fingers,
  shoes, coats, hoods and bags — in eight different looks and 15 outfit colours.
  They walk with knees and elbows: the vertex shader hinges the shins under the
  thighs and the forearms under the arms, adds a hip/shoulder counter-sway and a
  stride-synced bob, and the crowd damps smoothly around corners instead of
  snapping 90°. ~3.5 k vertices per person, one draw call per look. See
  [`docs/NPC-HUMANS.md`](docs/NPC-HUMANS.md).
- **Nadia (نادية).** One hand-built character among the crowd: a street-style
  content creator in a cropped lilac puffer, wide-leg cargo jeans and lime-soled
  sneakers. She strolls the boulevard sidewalk, stops at photo spots to film
  herself, waves at a car crawling past, sprints off if you charge at her, and
  poses for a selfie when you stop beside her and press <kbd>F</kbd>. She has her
  own mesh, an elbow-hinged walk rig and a small state machine — see
  [`docs/NPC-NADIA.md`](docs/NPC-NADIA.md), with reference art in `assets/npc/`.
- **GTA-style view.** Low chase camera, golden-hour sun with shadows, light haze
  and bloom, a mild unsharp mask to keep the picture crisp, and speed blur that
  only kicks in above ~115 km/h. The radar shows a GPS route and north marker, with
  bars for car condition, boost and drift, plus cash and street names.

The time trial has 8 checkpoints. Checkpoints, laps, best laps and drifts earn
cash; your cash and best lap are saved in the browser.

## Files

| Path | Contents |
|---|---|
| `index.html` | Page, HUD and menus |
| `js/world.js` | City generator |
| `js/renderer.js` | WebGL 2 renderer: textures, shadows, sky, the walk rig, post-processing |
| `js/props.js` | Tree and street-furniture meshes |
| `js/vehicles.js` | Car and bus models, wheels, crowd simulation, traffic |
| `js/npc.js` | The pedestrian mesh + eight human looks, and Nadia |
| `js/game.js` | Physics, camera, modes, input |
| `js/hud.js`, `js/audio.js` | Radar and HUD; synthesised sound |
| `js/canvas-textures.js` | Shop fronts, signs and decals drawn at load |
| `js/math.js`, `js/geometry.js` | Vector/matrix math and mesh building |
| `textures.js` | Photo textures embedded as data URIs (generated) |
| `textures/source/`, `tools/build_textures.py` | Source images and the script that builds `textures.js` |
| `assets/npc/` | Nadia's reference art and renders of Nadia and the crowd |
| `assets/cars/` | Generated reference photos for the cars, and a render of the fleet |

## Changing the tree images

The palm frond and leafy canopy are supplied images; the round crown, bark,
ground and facade images were AI-generated. To swap one, replace the file in
`textures/source/` (foliage must be on a plain white background), then run this
from inside the game folder:

```bash
pip install pillow numpy
python3 tools/build_textures.py
```

A new frond image may need `FROND_TILT` adjusted at the top of the script.
