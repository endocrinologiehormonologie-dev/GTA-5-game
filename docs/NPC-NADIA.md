# NPC 04 — NADIA: modern street-style character

**Goal:** add one hand-built, named NPC to Sahra City with a modern look, a face built
from real geometry (not the blocky crowd template) and a small behaviour brain, plus
generated human reference images used to drive the design.

Status: **done** — implemented in `js/npc.js`, wired in `js/game.js`, `js/renderer.js`
and `index.html`.

---

## 0. Design brief

| | |
|---|---|
| Name | **NADIA** (نادية) — "Nad" |
| Age / role | 22, streetwear content creator & fashion student from Sahra City |
| Silhouette | Cropped oversized lilac puffer vest, white baby tee, wide-leg cargo jeans, chunky white sneakers with lime soles, beige bucket hat, long dark hair, chrome shades pushed up on the brim, gold studs, crossbody bag, phone in a pink case |
| Height in engine | built at 1.912 m, drawn at 0.94 scale → **1.80 m** (the crowd is ~1.79 m) |
| Palette | lilac `#B59BE0`, seam `#9A7FC6`, tee `#F3EFE7`, denim `#A9BDD6`, denim seam `#8FA6C2`, lime `#C8E472`, shoe `#F0EDE6`, hat `#CDB99B`, bag `#1B1B1E`, phone `#E87BA6`, chrome `#C3C8CE`, gold `#D8AB48`, skin `#B27B53`, hair `#1B1410` |
| Voice of the character | Confident, vain, friendly. Films herself, waves at passing drivers |
| Reference art | `assets/npc/nadia_fullbody.jpg` (turnaround), `assets/npc/nadia_face.jpg` (face), `assets/npc/nadia_preview.png` (offline render of the final mesh) |

## 1. Step list — what was actually done

- [x] **1. Reference images** — generated a full-body turnaround and a face close-up,
      saved as JPEGs in `assets/npc/` (8.1 MB of PNG down to 436 KB), and sampled the
      palette and outfit details from them.
- [x] **2. Mesh builder** — `Npc.stylePerson()` in `js/npc.js` (12.9 k vertices,
      4.3 k triangles, one draw call):
      - torso lofted from elliptical rings, tapered waist → bust → shoulders
      - sculpted head: jaw/cheek/crown loft, nose bridge + tip, lips, eyes, brows,
        ears, gold studs; the whole head assembly is built separately and scaled
        1.18× about the neck for a heroic head-to-body ratio
      - outfit: three quilted puffer bands with dark seams, zip placket, popped
        collar, puffy shoulders, cap sleeves, bare midriff, wide-leg cargo jeans with
        pockets/flaps/studs and a centre seam, chunky lime-soled sneakers
      - hair in slabs + side locks + highlight wisps, beige bucket hat
        (brim/crown/band), chrome shades on the brim
      - props: phone baked into the right forearm, crossbody strap + bag
      - rig channels: legs `extra` 1/2, upper arms 3/4, forearms 5/6, so the walk
        shader can swing and hinge them
- [x] **3. Shader rig** — `js/renderer.js`: the pedestrian block of `SCENE_VS` gained
      `uPose` (arm base per side, leg swing, arm swing), `uSpread` (lateral arm lift),
      `uElbow` (forearm hinge) and `uBob` (breathing). Defaults reproduce the old
      `sin(phase) * 0.6` crowd animation exactly, so nothing else changed.
- [x] **4. Behaviour brain** — `Npc.Nadia` with `stroll / pose / notice / selfie /
      flee` states, waypoint loop, smooth yaw, pose lerping, greet cooldown, and a
      safety net that walks her back to her loop if she ever gets lost.
- [x] **5. Game wiring** — `js/game.js`: built right after the crowd, own instance
      and batch, synced every frame (transform, limb phase, pose/spread/elbow/bob),
      updated in `simulate()`, pink blip on the radar, `GAME.nadia` debug handle.
- [x] **6. HUD/UI** — projected floating nameplate (`#npc-tag`) with a *press F*
      prompt that turns green in range, selfie screen flash (`#flash`), banners for
      far/moving/busy, help-box line and a start-screen row.
- [x] **7. Reference docs** — this file + README sections.
- [x] **8. Verify** — `node --check` on all 11 modules; a headless harness that
      builds the mesh and runs 90 s of behaviour (see §4); an offline rasteriser that
      replays the vertex-shader maths and renders `nadia_preview.png`; served assets
      all return 200.

## 2. Behaviour spec (as tuned)

| Trigger | Range / condition | State |
|---|---|---|
| Player slow nearby | `dist < 12`, `speed < 6 m/s`, not during the 12 s notice cooldown | `notice` — turns to face the car and waves for 1.6 s |
| Greet key | `F`, `dist < 6.5`, `speed < 1.6 m/s`, 120 s cooldown | `selfie` (3 s) → `+$400`, flash, chime |
| Car charging | `dist < 7.5` and `speed > 8.5 m/s` | `flee` — 4.3 m/s sprint for 2.8 s |
| Photo spot | reaches a waypoint flagged `photo` | `pose` 2.4–3.2 s, phone up, faces the road |
| Corner | reaches a waypoint flagged `corner` | `pose` 1.4 s, then turns |
| Loop lost | `dist from home > 90` | snapped back to the start of the loop |

Walk speed 1.25 m/s; stride phase advances 4.6 rad/m like the crowd.

Her loop is on the sidewalk of block (4,0) — the block the taxi spawns beside — at
`x 4.1` on the boulevard side and `z -431.4` on the cross-street side, chosen to clear
the trees (x 1.3), lamps (0.75), bench (2.9) and corner bin (1.4).

## 3. Rig channels

| `extra` | Meaning |
|---|---|
| 0 | static (head, torso, hat, bag, shoes' soles are actually limb-tagged — see below) |
| 1, 2 | legs, pivot `y = 0.9` |
| 3, 4 | upper arms, pivot `y = 1.42`, lateral `±0.225` |
| 5, 6 | forearms + hand + phone, follow their upper arm, then hinge at `y = 1.13` |
| +10 | same limb, but tinted by the instance colour (the crowd uses this) |

Pose vectors: `pose = [armBase +side, armBase −side, legAmp, armAmp]`,
`spread = [lift +side, lift −side]`, `elbow = [bend +side, bend −side]`.
The +x arm is limb 3/5 (`side = −1`) and carries the phone.

## 4. Verification results

```
mesh vertices : 12858          height : 1.912 m (×0.94 → 1.80 m)
limb channels : 1:1416 2:1416 3:138 4:138 5:192 6:120
feet at y     : 0.000
90 s behaviour, car parked 12 m away:
  pose → stroll → notice → stroll → notice → pose → stroll →
  pose (far waypoint) → stroll → pose → stroll → notice → …
  x range 4.1‥25.4   z range −431.4‥−404.0   y 0.15 (sidewalk)
greet: too far → 'far', at speed → 'moving', at kerb → 'ok' + 120 s cooldown,
       second press → 'busy', then selfie pose
flee: car at 14 m/s within 5 m → 'flee' with the run pose
```

## 5. Acceptance checks

- [x] Crowd pedestrians keep their old animation (all new uniforms default to the
      previous behaviour; limbs 5/6 are unused by the crowd).
- [x] Nadia stands on the sidewalk (`World.groundHeight` → 0.15) and never sinks.
- [x] Limbs swing while walking; arms lift laterally and the elbows hinge for the
      wave and the selfie.
- [x] `F` only pays out when close and stopped; 120 s cooldown stops farming.
- [x] Radar blip; one extra draw call for the character.
- [ ] Not verified in a live browser from this sandbox (no GPU or browser here) —
      the scene preview is the place to confirm it.
