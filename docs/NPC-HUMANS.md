# NPC 05 — the crowd is human now

**Goal:** replace every pedestrian in Sahra City with a real human being — real
proportions, faces, hair, clothes, hands and a walk cycle with knees — and give the
walk rig enough joints to move like a person instead of a swinging plank.

Status: **done** — `js/npc.js` (mesh), `js/renderer.js` (rig), `js/vehicles.js`
(crowd simulation), `js/game.js` (wiring).

Five pedestrians at full height, then all eight looks with the walk cycle, then the faces:

![showcase](../assets/npc/crowd_showcase.jpg)
![crowd](../assets/npc/crowd_preview.png)
![faces](../assets/npc/crowd_faces.jpg)

---

## 1. What was wrong before

The old pedestrian was ~200 boxes: a tinted capsule for a body, a sphere for a
head, no hands, no feet, and a two-segment rig (thigh + upper arm) that rotated
the whole leg from the hip. Knees and elbows did not exist, so the walk read as a
pendulum, and everyone was a recoloured copy of the same block.

## 2. The rig — four extra joints in the vertex shader

The crowd is instanced: one mesh per look, one `drawArraysInstanced` for a whole
Batch. All motion therefore has to happen in the vertex shader, driven by uniform
channels plus the per-instance phase.

`SCENE_VS` in `js/renderer.js` now understands eight rigged limbs, encoded in the
`aExtra` vertex attribute (`paint = extra > 9.5` marks a channel that also takes
the per-instance tint):

| `aExtra` | Part | Pivot | Hinge |
|---|---|---|---|
| 1, 2 | thigh | hip `y = 0.90`, `x = ±0.105` | — |
| 7, 8 | shin **+ foot** | knee `y = 0.50` | knee, rides the thigh's swing |
| 3, 4 | upper arm | shoulder `y = 1.42`, `x = ±0.225` | — |
| 5, 6 | forearm **+ hand** | elbow `y = 1.14` | elbow, rides the arm's swing |

Uniforms per batch:

| Uniform | Layout | Meaning |
|---|---|---|
| `uPose` | `vec4` | `[arm base +x, arm base −x, leg amplitude, arm amplitude]` |
| `uSpread` | `vec2` | lateral arm lift per side (wave, selfie, phone) |
| `uElbow` | `vec2` | elbow bend per side, radians |
| `uKnee` | `vec2` | knee flex: `base` and `amplitude` |
| `uBob` | `float` | vertical bob, applied at twice the stride frequency |

How a joint is solved, per vertex:

1. Take the limb id, strip the `+10` tint flag.
2. Distal parts (`fore`, `lower`) inherit the rotation of the limb above: the
   shader re-projects the elbow/knee position through the same swing angle before
   rotating the part around it, so the lower leg never detaches.
3. Arms first rotate laterally about the shoulder (`uSpread`), then swing in the
   sagittal plane (`uPose`), then bend at the elbow (`uElbow`).
4. Legs are special-cased in the phase: knee flex is
   `uKnee.y − uKnee.x · (0.5 + 0.5·cos(phase) · side)`, so the shin tucks under
   while the leg swings forward and straightens as the foot plants.

A body sway of `0.35 · uBob · sin(phase)` in `x` is added on top, so the hips lead
the shoulders instead of the figure sliding sideways like a wardrobe.

Nadia keeps using the same shader; her mesh simply has no limb 7/8 channels, so
the new knee path is a no-op for her, and `uKnee` defaults to `(0, 0)`.

## 3. The mesh — one skeleton, eight people

`Npc.human(look)` in `js/npc.js` builds a 1.75 m figure at **~3.3 k vertices /
~1.1 k triangles**, one draw call per look. Everything below is parameterised:

| Part | Detail |
|---|---|
| Skeleton | hip 0.90, knee 0.50, shoulder 1.42, elbow 1.14; legs `x ±0.105`, arms `x ±0.245`; shoulders rounded off with an extra loft ring |
| Torso | 7 elliptical rings, waist → chest → shoulder, `build` scale per person; coats add a skirted hem, hoodies a hood roll, jackets a collar |
| Head | 9-ring skull with a real jaw; separate head mesh scaled 1.18× about the neck |
| Face | nose bridge + tip, lips, chin crease, sclera + iris, brows, ears, sideburns — all sitting **proud of the skull surface** (this was the bug: features placed inside the head are invisible) |
| Hair | `short`, `long`, `bun`, `buzz`, `cap`, `hijab` — fringe, back slab, sideburns, length-dependent drape |
| Arms | **one loft per upper arm** that swells at the deltoid (r 0.06 → 0.086) and tucks back in at the top (r 0.03, shifted 2 cm inward), so the shoulder is muscle blending into the trapezius instead of a tube beside the body; cap sleeves or full sleeves; bare or sleeved forearms overlap the elbow by 7 cm; hands with a separate finger block, phone baked into the right hand |
| Legs | thighs (0.46–0.92) and shins (0.055–0.51) **overlap across the knee** so the joint never opens when it flexes, chunky shoes with a toe box and a sole that swallow the ankle |
| Accessories | backpack, shoulder bag, scarf, chest, phone, shorts |

People are 1.72–1.79 m before the per-person `scale` of 0.93–1.07 applied at
draw time, so the crowd is 1.60–1.90 m tall.

### The eight looks (`Npc.HUMAN_LOOKS`)

| # | Person |
|---|---|
| 0 | white tee, blue jeans, short beard |
| 1 | long dark hair, cream long-sleeve, wide brown trousers |
| 2 | hoodie, baseball cap, backpack |
| 3 | hijab, long coat, shoulder bag |
| 4 | buzz cut, olive trousers, phone in hand |
| 5 | hair bun, shorts, chunky white sneakers |
| 6 | beard, shoulder bag, grey trousers |
| 7 | long hair, dark trousers, long sleeves |

Shirt and accessory colours are painted channels (`cloth(colour, 10 + limb)`), so
the per-person `tint` from the 15-colour `SHIRTS` palette recolours the outfit
only — skin, hair and trousers keep their own material.

## 4. Movement

`WALK_CYCLE` in `js/game.js`:

```js
{ walk: 1, drawDist: 190, bob: 0.022,
  pose: [0, 0, 0.52, 0.42],          // leg swing, arm swing
  spread: [-0.07, 0.07],             // arms hang a little away from the body
  elbow: [-0.55, -0.55],             // constant relaxed elbow bend
  knee: [0.62, 0.03] }               // knee flex: base, amplitude
```

In `js/vehicles.js` the crowd also got:

- **smooth cornering** — the heading damps toward the segment direction
  (`wrapAngle(want − h) · damp(9, dt)`) instead of snapping 90° at each corner;
- **stride follows speed** — the phase advances with the actual velocity, so a
  hurrying pedestrian takes shorter, faster steps rather than moonwalking;
- **per-person scale** and a random look, so no two neighbours are the same figure.

Panic (a car bearing down) still multiplies speed by 3, which the same rig shows
as a fast, short-strided jog.

## 5. Two bugs the previews caught

- **Face features buried in the skull.** The eyes, nose and lips were placed at
  `z ≈ 0.06` while the skull surface at face height is at `z ≈ 0.074`, so they were
  inside the head and the face rendered blank. They now sit proud of the surface.
- **`NaN` colours on hair, beards, brows and sclera.** `HUMAN_LOOKS` writes colours
  as `0xRRGGBB` literals in places, and `mat()` stores whatever it is handed, so
  `colour[0]` was `undefined` → `NaN` in the vertex buffer. It *looked* like black
  hair. `cloth()`/`gloss()`/`metal()` now normalise through `col3()`, and all eight
  looks plus Nadia verify at **0 non-finite components**.

## 6. Checking it without a GPU

This sandbox has no GL context, so the crowd was verified three ways:

```bash
node --check js/*.js                    # syntax of every module
node /tmp/test_crowd.js                 # mesh counts, heights, 600 simulated frames
node /tmp/render_humans.js out.png      # offline rasteriser of the same shader maths
```

`/tmp/render_humans.js` replays the shader by hand — hips, knees, elbows, spread,
bob, sway — with a z-buffer and 2× supersampling, so the images above are the
actual geometry under the actual rig. A pixel-based check beats a guess when the
shader cannot run.

Two traps in that harness, both hit and fixed:

1. It first shaded **per triangle (flat)** while the game interpolates the mesh's
   smooth vertex normals, so the preview looked like faceted pixel-art that the
   game never shows. It now interpolates the normals per pixel (Gouraud).
2. Size is set from the environment (`MODE=strip|faces|showcase`, `PW`, `PH`,
   `SCALE`, `CY0`), and `CY0` is measured in *supersampled* pixels — passing an
   output-space offset silently renders an empty frame.

## 7. Step list

- [x] **1.** Extend `SCENE_VS` with `uKnee`, limbs 7/8, joint re-projection and body sway
- [x] **2.** Write `Npc.human()` — skeleton, body presets, face, hair, hands, feet, bags
- [x] **3.** Add `HUMAN_LOOKS` (8 people) and a cheap `domeLow()` (the full dome is 20×8)
- [x] **4.** Delete the old `Vehicles.person()` block; give `Crowd` variants, per-person
      scale and damped turning
- [x] **5.** Rebuild `buildPeople()` on `Npc.human` + `WALK_CYCLE`; apply `p.scale` at draw
- [x] **6.** Render, inspect, fix: tint applied to bare skin (harness bug), buried face
      features, heads too small, shoulders too narrow, arms too short, 7.6 k → 3.3 k vertices
- [x] **7.** Fix what the big renders exposed: knee and ankle gaps, tube-like
      shoulders (one deltoid loft instead of a dome pad), hip bulge, `NaN` colours,
      flat-shaded preview harness, head scale 1.06 → 1.24
- [x] **8.** Docs and previews (`crowd_showcase.jpg`, `crowd_preview.png`, `crowd_faces.jpg`)
