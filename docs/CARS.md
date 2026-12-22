# Cars 02 — a modern fleet, built from reference photos

**Goal:** replace the old traffic with new, modern cars, and generate reference
photos for each one before modelling it.

Status: **done** — `js/vehicles.js` (models), `js/game.js` and `js/world.js` (wiring).

![the fleet](../assets/cars/cars_preview.jpg)

---

## 1. Reference photos

Generated first, then used as the design brief for the meshes. Each is a 1024 px
studio 3/4 front shot, committed as JPEG.

| Car | Reference | What the mesh took from it |
|---|---|---|
| Saloon (EV fastback) | [`sedan_ref.jpg`](../assets/cars/sedan_ref.jpg) | full-width LED bar, blanked-off nose, flush handles, fastback roofline, aero wheels |
| Sports coupe | [`coupe_ref.jpg`](../assets/cars/coupe_ref.jpg) | low wedge, long rear haunches, big front intakes, side air intake, mesh wheels |
| Crossover SUV | [`suv_ref.jpg`](../assets/cars/suv_ref.jpg) | upright nose with a light bar, black roof, roof rails, black arch trim, turbine wheels |
| Pickup | [`pickup_ref.jpg`](../assets/cars/pickup_ref.jpg) | tall chrome-barred grille, C-clamp lamps, squared arches, black wheels, tailgate cap |
| City bus | [`bus_ref.jpg`](../assets/cars/bus_ref.jpg) | low-floor flat front, one-piece screen, full-height glazing, teal livery band, destination board |

A sixth car, the compact **hatch**, shares the saloon's design language at 4.0 m.

## 2. The specs

`SPECS[type]` is still a pair of tables — `hull: [z, half width, shoulder height]`
and `cabin: [z, base half, roof half, roof height]` — plus a few flags that pick
the details. All cars are built from them by `body(spec, paint)`.

| | length | width | height | wheels | wheelbase | cues |
|---|---|---|---|---|---|---|
| `sedan` | 5.00 | 1.96 | 1.48 | 0.36 m aero | 3.00 | EV fastback, closed grille |
| `hatch` | 4.00 | 1.82 | 1.47 | 0.315 m aero | 2.52 | compact EV, same face |
| `coupe` | 4.55 | 2.00 | 1.21 | 0.355 m mesh | 2.66 | wedge, splitter, side intake, quad pipes |
| `suv` | 5.01 | 2.00 | 1.78 | 0.395 m turbine | 3.04 | black roof, rails, tall nose |
| `pickup` | 5.41 | 2.08 | 1.85 | 0.415 m truck | 3.40 | tall grille, bed, tailgate cap |
| `bus` | 10.3 | 2.56 | 3.31 | 0.48 m | 6.6 | flat front, teal livery, roof unit |

## 3. What `body()` builds now

Shared materials live at the top of the module (`LAMP`, `BAR`, `RED`,
`RED_BAR`, `GLOSS`, `GRILLE`, `ROOF_BLACK`, `CHROME`, `GLASS`, `TRIM`). None of
them carry the `-1` "instance tint" flag, so lights and glass never take the
car's paint colour.

- **Hull** — lofted from the table, with a flatter top surface and a fuller
  shoulder than before (the old profile rounded over like a 1990s saloon), a
  rocker strip in dark trim, and wheel arches cut from the bottom edge.
- **Greenhouse** — glass with dark B-pillars, plus painted **A- and C-pillar**
  quads laid just outside the glass so the cabin is not one dark blob. The roof
  is painted (or gloss black when `blackRoof`).
- **Nose** — a dark face panel, a **full-width LED light bar**, slim lamps at the
  corners, then one of three grille treatments: `closed` (EV blank), `tall`
  (pickup: chrome bar over a deep grille), `mesh` (coupe: intakes). Splitter below.
- **Tail** — full-width red bar, corner lamps, sail lamps, diffuser, and either
  two or four exhaust tips.
- **Sides** — mirrors hung off the beltline width at their own z (they used to
  float 20 cm off the body), flush door handles as recessed strips, panel gaps at
  the door edges, and an optional side intake for the coupe.
- **Extras** — roof rails and a black roof for the crossover; a tailgate cap and
  handle bar for the pickup; front and rear number plates from the decal layer.

### Wheels

`wheel(radius, style)` keeps the tyre loft and swaps the face: `aero` (flat dish,
5 slots), `turbine` (10 spokes), `mesh` (16 thin spokes), `truck` (6 chunky
spokes on a deep dish). Alloy colour is chrome on the road cars, darker on the
performance/truck wheels.

## 4. Wiring

- `game.js` builds one batch per type, plus a `lowCar()` stand-in for distance.
- The traffic mix gained the hatch: `['sedan','sedan','hatch','suv','suv','hatch','pickup','coupe','bus']`.
- `world.js` `park()` can now spawn hatches — the `parked` map needed a `hatch`
  bucket or parking would have thrown.
- The player's taxi is still the saloon: yellow paint, a checker band across the
  doors and a lit roof sign, now placed from the spec's own roof height instead
  of hard-coded numbers.

## 5. Verifying without a GPU

```bash
node --check js/*.js
node /tmp/render_cars.js out.png     # 3/4 studio render of all six
```

`/tmp/render_cars.js` loads the real `vehicles.js`, builds
`withWheels(spec, body(spec, paint))`, rotates the mesh into a 3/4 view, auto-fits
it to the panel and rasterises with a z-buffer, interpolated normals and a
Blinn-Phong highlight (strong on `carPaint`/`carGlass`/`chrome`). Environment
variables `COLLECT`, `ROWS`, `PW`, `PH`, `YAW`, `PITCH` control the sheet.

A headless world build (`World.build()` with a fixed seed) checks that every
parked type has a spec and a valid body: sedan 88, hatch 79, suv 90, pickup 38,
coupe 45 parked cars, ~9.4 k vertices each.

## 6. Step list

- [x] **1.** Generate five reference photos (saloon, coupe, crossover, pickup, bus)
- [x] **2.** Re-table all specs to the reference proportions; add the hatch
- [x] **3.** Rebuild `body()`: light bars, three grille treatments, pillars, flush
      handles, attached mirrors, rails, black roof, splitter, diffuser, plates
- [x] **4.** Wheel styles and `withWheels(spec, mesh)` passing them through
- [x] **5.** Modernise the bus (flat front, teal livery, one-piece screen)
- [x] **6.** Wire the hatch into traffic and parking; re-anchor the taxi trim
- [x] **7.** Render, inspect, fix: floating mirrors and side intakes, blobby nose,
      small wheels, buried light bar
- [x] **8.** Docs and preview (`assets/cars/cars_preview.jpg`)
