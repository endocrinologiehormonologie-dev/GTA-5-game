'use strict';
// Car bodies (lofted), wheels, a city bus, pedestrians, and the AI that drives
// traffic around the grid and walks people along the pavements.

const Vehicles = (() => {
  // Five modern cars, lofted from tables:
  //   hull  : [z, half width, shoulder height]   z runs from the tail (-) to the nose (+)
  //   cabin : [z, base half, roof half, roof height]
  // Design cues come from the reference photos in assets/cars/.
  const SPECS = {
    // Sleek electric fastback saloon — silver_ref: assets/cars/sedan_ref.jpg
    sedan: {
      hull: [[-2.45, 0.83, 0.86], [-2.38, 0.93, 0.925], [-2.05, 0.968, 0.945], [-1.30, 0.975, 0.94],
        [-0.30, 0.978, 0.935], [0.70, 0.975, 0.93], [1.40, 0.968, 0.915], [1.95, 0.95, 0.88],
        [2.25, 0.918, 0.84], [2.42, 0.865, 0.79], [2.50, 0.72, 0.72]],
      cabin: [[-1.80, 0.860, 0.720, 1.02], [-1.35, 0.878, 0.700, 1.32], [-0.90, 0.882, 0.680, 1.45],
        [-0.35, 0.882, 0.680, 1.47], [0.15, 0.878, 0.690, 1.46], [0.75, 0.870, 0.710, 1.36],
        [1.30, 0.840, 0.760, 1.05]],
      grille: 'closed', wheelStyle: 'aero', bPillar: 3, wheelZ: [1.52, -1.48],
      wheelR: 0.36, track: 0.85, bottom: 0.27, length: 4.95,
    },
    // Mid-engine sports coupe — assets/cars/coupe_ref.jpg
    coupe: {
      hull: [[-2.20, 0.86, 0.84], [-2.10, 0.99, 0.89], [-1.60, 1.005, 0.90], [-0.65, 1.005, 0.875],
        [0.30, 1.00, 0.84], [1.10, 0.98, 0.78], [1.80, 0.94, 0.70], [2.15, 0.88, 0.62], [2.30, 0.70, 0.56]],
      cabin: [[-1.35, 0.860, 0.680, 0.92], [-0.88, 0.878, 0.620, 1.12], [-0.32, 0.882, 0.605, 1.20],
        [0.12, 0.878, 0.605, 1.19], [0.58, 0.860, 0.640, 1.07], [1.02, 0.838, 0.710, 0.86]],
      grille: 'mesh', splitter: true, sideIntake: true, quad: true, wheelStyle: 'mesh', bPillar: 3,
      wheelZ: [1.36, -1.30], wheelR: 0.355, track: 0.875, bottom: 0.17, length: 4.6,
    },
    // Electric crossover — assets/cars/suv_ref.jpg
    suv: {
      hull: [[-2.42, 0.87, 1.00], [-2.32, 0.99, 1.11], [-1.20, 1.01, 1.09], [0.40, 1.01, 1.05],
        [1.35, 1.00, 1.00], [2.10, 0.965, 0.90], [2.34, 0.905, 0.805], [2.44, 0.80, 0.70]],
      cabin: [[-2.28, 0.925, 0.820, 1.26], [-2.02, 0.935, 0.780, 1.68], [-1.00, 0.945, 0.790, 1.74],
        [-0.20, 0.945, 0.790, 1.75], [0.35, 0.935, 0.790, 1.70], [0.92, 0.905, 0.800, 1.54],
        [1.46, 0.875, 0.830, 1.08]],
      grille: 'closed', blackRoof: true, rails: true, wheelStyle: 'turbine', bPillar: 3,
      wheelZ: [1.54, -1.50], wheelR: 0.395, track: 0.865, bottom: 0.38, length: 4.9,
    },
    // Full-size pickup — assets/cars/pickup_ref.jpg
    pickup: {
      hull: [[-2.72, 0.93, 1.06], [-2.66, 1.03, 1.10], [-1.90, 1.04, 1.10], [-0.55, 1.045, 1.07],
        [0.85, 1.045, 1.04], [1.90, 1.025, 0.99], [2.45, 0.985, 0.91], [2.64, 0.86, 0.80]],
      cabin: [[-0.62, 0.945, 0.865, 1.24], [-0.48, 0.955, 0.820, 1.76], [0.02, 0.960, 0.830, 1.84],
        [0.42, 0.960, 0.830, 1.84], [0.80, 0.950, 0.830, 1.78], [1.34, 0.925, 0.860, 1.56],
        [1.86, 0.900, 0.880, 1.16]],
      grille: 'tall', bed: true, wheelStyle: 'truck', bPillar: 3, wheelZ: [1.72, -1.68],
      wheelR: 0.415, track: 0.895, bottom: 0.42, length: 5.6,
    },
    // Compact electric city hatch — same family as the sedan, shorter
    hatch: {
      hull: [[-1.98, 0.79, 0.80], [-1.90, 0.88, 0.88], [-1.62, 0.905, 0.92], [-1.05, 0.91, 0.91],
        [-0.25, 0.91, 0.88], [0.55, 0.905, 0.85], [1.18, 0.89, 0.80], [1.62, 0.85, 0.72],
        [1.86, 0.795, 0.625], [1.98, 0.72, 0.545]],
      cabin: [[-1.66, 0.795, 0.660, 1.00], [-1.30, 0.815, 0.640, 1.30], [-0.80, 0.820, 0.630, 1.44],
        [-0.30, 0.820, 0.630, 1.46], [0.10, 0.815, 0.635, 1.44], [0.52, 0.800, 0.660, 1.33],
        [1.02, 0.775, 0.700, 0.98]],
      grille: 'closed', wheelStyle: 'aero', bPillar: 3, wheelZ: [1.28, -1.24],
      wheelR: 0.315, track: 0.79, bottom: 0.24, length: 4.05,
    },
  };

  const TRIM = mat(L.white, [0.1, 0.1, 0.11]);
  const CHROME = mat(L.chrome, [0.8, 0.81, 0.83]);
  const GLASS = mat(L.carGlass, [0.16, 0.2, 0.25]);

  function sample(table, z, col) {
    if (z <= table[0][0]) return table[0][col];
    for (let i = 1; i < table.length; i++) {
      if (z <= table[i][0]) {
        const a = table[i - 1], b = table[i], t = (z - a[0]) / (b[0] - a[0]);
        return a[col] + (b[col] - a[col]) * t;
      }
    }
    return table[table.length - 1][col];
  }

  function hullRing(spec, z) {
    const w = sample(spec.hull, z, 1), top = sample(spec.hull, z, 2);
    const end = Math.min(z - spec.hull[0][0], spec.hull[spec.hull.length - 1][0] - z);
    let bottom = spec.bottom + Math.max(0, 0.3 - end) * 0.45;
    const arch = spec.wheelR + 0.09;
    for (const wz of spec.wheelZ) {
      const d = Math.abs(z - wz);
      if (d < arch) bottom = Math.max(bottom, spec.wheelR + Math.sqrt(arch * arch - d * d) * 0.98);
    }
    bottom = Math.min(bottom, top - 0.12);
    const h = top - bottom;
    const half = [[0, bottom], [w * 0.80, bottom], [w * 0.96, bottom + 0.05], [w, bottom + h * 0.42],
      [w * 0.995, top - Math.min(0.10, h * 0.24)], [w * 0.968, top - 0.022], [w * 0.90, top + 0.004],
      [w * 0.55, top + 0.012], [0, top + 0.014]];
    const ring = half.map(([x, y]) => [x, y, z]);
    for (let i = half.length - 2; i >= 1; i--) ring.push([-half[i][0], half[i][1], z]);
    return ring;
  }

  // Materials shared by every body. Reflections come from the layer, colour
  // from the material: lamp/glass/dark panels must NOT take the car tint, so
  // they are built without the -1 "instance tinted" flag.
  const LAMP = mat(L.white, [1.0, 0.965, 0.87], 0.6);
  const BAR = mat(L.white, [0.93, 0.97, 1.0], 0.9);
  const RED = mat(L.white, [0.86, 0.06, 0.035], 0.5);
  const RED_BAR = mat(L.white, [1.0, 0.13, 0.09], 0.85);
  const GLOSS = mat(L.carGlass, [0.07, 0.075, 0.09]);
  const GRILLE = mat(L.carDecals, [0.3, 0.3, 0.32]);
  const ROOF_BLACK = mat(L.carPaint, [0.06, 0.065, 0.08]);

  // Body without wheels. paint is a material (tinted or fixed colour).
  function body(spec, paint) {
    const m = new Mesh();
    const zs = new Set(spec.hull.map(h => h[0]));
    for (const wz of spec.wheelZ) {
      const a = spec.wheelR + 0.09;
      for (const f of [-1, -0.94, -0.75, -0.4, 0, 0.4, 0.75, 0.94, 1]) zs.add(+(wz + f * a).toFixed(3));
    }
    const stations = [...zs].filter(z => z >= spec.hull[0][0] && z <= spec.hull[spec.hull.length - 1][0]).sort((a, b) => a - b);
    const rings = stations.map(z => hullRing(spec, z));
    const K = rings[0].length;
    m.loft(rings, paint, { material: (i, k) => (k === 0 || k === K - 1 ? TRIM : paint) });
    m.cap(rings[0], [0, 0, -1], paint);
    m.cap(rings[rings.length - 1], [0, 0, 1], paint);

    // Greenhouse: glass with painted pillars, roof and windscreen.
    const roofPaint = spec.blackRoof ? ROOF_BLACK : paint;
    const cab = spec.cabin.map(([z, base, roof, y]) => {
      const belt = sample(spec.hull, z, 2) - 0.02;
      const top = Math.max(y, belt + 0.03);
      const half = [[base, belt], [lerp(base, roof, 0.55), belt + (top - belt) * 0.56], [roof + 0.015, top - 0.085],
        [roof * 0.86, top - 0.012], [0, top + 0.015]];
      const ring = half.map(([x, yy]) => [x, yy, z]);
      for (let i = half.length - 2; i >= 0; i--) ring.push([-half[i][0], half[i][1], z]);
      return ring;
    });
    const last = cab.length - 2;
    m.loft(cab, paint, {
      closed: false,
      material: (i, k) => {
        const side = k <= 1 || k >= 6;
        if (side) return i === spec.bPillar ? TRIM : GLASS;
        if (k === 2) return paint;                                        // shoulder under the roof edge
        return i === 0 || i === last ? GLASS : roofPaint;                 // screens and roof
      },
    });

    // A- and C-pillars: painted quads laid just outside the side glass, so the
    // greenhouse is not one dark blob.
    const pillarQuad = (i, k, s) => {
      const id = kk => (s > 0 ? kk : 8 - kk);
      const a = cab[i][id(k)], b = cab[i + 1][id(k)], c = cab[i + 1][id(k + 1)], d = cab[i][id(k + 1)];
      const out = q => [q[0] * 1.005, q[1], q[2]];
      m.quad(out(a), out(b), out(c), out(d), [s, 0, 0], paint);
    };
    for (const s of [1, -1]) {
      for (const k of [0, 1]) {
        if (cab.length > 3) { pillarQuad(0, k, s); pillarQuad(1, k, s); }
        pillarQuad(cab.length - 3, k, s);
      }
    }

    const tail = spec.hull[0][0], nose = spec.hull[spec.hull.length - 1][0];
    const tailTop = sample(spec.hull, tail + 0.1, 2), noseTop = sample(spec.hull, nose - 0.1, 2);
    const tailW = sample(spec.hull, tail, 1), noseW = sample(spec.hull, nose, 1);
    const w = sample(spec.hull, 0, 1);
    const belt = sample(spec.hull, 0.95, 2);

    // ---- nose: continuous light bar, slim lamps, closed grille, splitter
    const fy = noseTop - 0.095;
    m.box(0, fy - 0.045, nose + 0.001, noseW * 1.80, 0.115, 0.010, GLOSS);   // dark face panel
    m.box(0, fy, nose + 0.006, noseW * 1.74, 0.05, 0.014, BAR);
    for (const x of [-1, 1]) {
      m.box(x * noseW * 0.79, fy - 0.005, nose + 0.002, 0.17, 0.075, 0.016, LAMP);
      m.box(x * noseW * 0.72, fy - 0.14, nose - 0.01, 0.1, 0.05, 0.05, TRIM);       // parking sensor pod
    }
    if (spec.grille === 'tall') {
      m.box(0, spec.bottom + 0.42, nose + 0.002, noseW * 1.78, 0.40, 0.014, GLOSS);
      m.box(0, spec.bottom + 0.42, nose + 0.008, noseW * 1.78, 0.045, 0.012, CHROME);
      m.box(0, spec.bottom + 0.16, nose - 0.02, noseW * 1.6, 0.14, 0.06, TRIM);
    } else if (spec.grille === 'mesh') {
      m.box(0, spec.bottom + 0.19, nose + 0.001, noseW * 1.6, 0.19, 0.012, GLOSS);
      for (const x of [-1, 1]) m.box(x * noseW * 0.72, spec.bottom + 0.17, nose - 0.03, 0.14, 0.16, 0.1, GLOSS);
    } else {
      m.box(0, spec.bottom + 0.21, nose + 0.001, noseW * 1.55, 0.115, 0.012, GLOSS);
      m.box(0, spec.bottom + 0.11, nose - 0.02, noseW * 1.62, 0.06, 0.07, TRIM);
    }
    m.box(0, spec.bottom + 0.055, nose - 0.085, noseW * 1.85, 0.05, 0.2, TRIM);     // splitter

    // ---- tail: full-width red bar, diffuser, exhausts
    const ty = tailTop - 0.115;
    m.box(0, ty, tail - 0.004, tailW * 1.66, 0.038, 0.014, RED_BAR);
    for (const x of [-1, 1]) {
      m.box(x * tailW * 0.84, ty - 0.06, tail - 0.002, 0.13, 0.12, 0.014, RED);
      m.box(x * tailW * 0.9, ty + 0.09, tail + 0.06, 0.07, 0.1, 0.18, RED);        // sail lamps
    }
    m.box(0, spec.bottom + 0.11, tail - 0.008, tailW * 1.6, 0.19, 0.02, TRIM);     // diffuser
    if (spec.quad) {
      for (const s of [-1, 1]) for (const o of [0.34, 0.46]) {
        m.tube([s * o, spec.bottom + 0.14, tail + 0.16], [s * o, spec.bottom + 0.14, tail - 0.03], 0.055, 0.06, 8, CHROME);
      }
    } else {
      for (const x of [-1, 1]) {
        m.tube([x * 0.46, spec.bottom + 0.1, tail + 0.2], [x * 0.46, spec.bottom + 0.1, tail - 0.03], 0.06, 0.065, 8, CHROME);
      }
    }

    const lastCab = cab.length - 1;
    const cabFront = spec.cabin[spec.cabin.length - 1][0], cabBack = spec.cabin[0][0];
    for (const x of [-1, 1]) {
      // Mirror on a short stalk, hung off the hull width at its own z.
      const mz = cabFront - 0.26, mw = sample(spec.hull, mz, 1) * 0.90;
      m.box(x * (mw + 0.05), belt - 0.03, mz, 0.14, 0.055, 0.08, TRIM);
      m.box(x * (mw + 0.135), belt, mz - 0.01, 0.13, 0.10, 0.17, paint);
      m.box(x * (mw + 0.203), belt, mz - 0.01, 0.02, 0.08, 0.14, GLOSS);
      // Flush door handles: thin recessed strips, not chrome bars.
      for (const z of [spec.cabin[2][0], spec.cabin[4][0] + 0.2]) {
        const hw = sample(spec.hull, z, 1);
        m.box(x * (hw + 0.004), belt + 0.035, z, 0.012, 0.028, 0.15, TRIM);
      }
      // Panel gaps at the door edges.
      for (const z of [spec.cabin[1][0], spec.cabin[2][0], spec.cabin[4][0]]) {
        const hw = sample(spec.hull, z, 1);
        m.box(x * (hw - 0.004), (spec.bottom + belt) / 2 + 0.06, z, 0.012, belt - spec.bottom - 0.26, 0.012, TRIM);
      }
      // Rocker trim along the sill.
      m.box(x * (w - 0.025), spec.bottom + 0.035, (cabBack + cabFront) / 2, 0.045, 0.065,
        cabFront - cabBack + 0.55, TRIM);
      if (spec.sideIntake) {
        const sz = cabBack + 0.55, sw = sample(spec.hull, sz, 1) * 0.965;
        m.box(x * (sw + 0.008), belt - 0.26, sz, 0.02, 0.28, 0.5, GLOSS);
      }
    }

    if (spec.rails) {
      for (const x of [-0.56, 0.56]) {
        const z0 = spec.cabin[1][0], z1 = spec.cabin[4][0];
        const y = Math.min(spec.cabin[2][3], spec.cabin[3][3]) + 0.025;
        m.box(x, y, (z0 + z1) / 2, 0.05, 0.04, z1 - z0 + 0.4, TRIM);
      }
    }
    if (spec.bed) {
      const bz = spec.cabin[0][0] - 0.06;
      m.box(0, sample(spec.hull, bz, 2) + 0.03, bz, w * 1.94, 0.05, 0.08, TRIM);    // tailgate cap
      m.box(0, spec.bottom + 0.19, tail - 0.01, w * 1.7, 0.05, 0.02, CHROME);      // tailgate handle bar
    }

    // Number plates.
    const decal = mat(L.carDecals);
    const region = (u0, v0, u1, v1) => [[u0, v1], [u1, v1], [u1, v0], [u0, v0]];
    const py = spec.grille === 'tall' ? spec.bottom + 0.14 : spec.bottom + 0.10;
    m.quad([-0.24, py + 0.115, nose + 0.008], [0.24, py + 0.115, nose + 0.008], [0.24, py, nose + 0.008],
      [-0.24, py, nose + 0.008], [0, 0, 1], decal, region(0.5, 0.375, 1, 0.625));
    const qy = spec.bottom + 0.26;
    m.quad([0.24, qy, tail - 0.006], [-0.24, qy, tail - 0.006], [-0.24, qy + 0.115, tail - 0.006],
      [0.24, qy + 0.115, tail - 0.006], [0, 0, -1], decal, region(0, 0.375, 0.5, 0.625));
    return m;
  }

  // The player's car: silver modern saloon with a checker stripe and a lit roof sign.
  function taxiBody() {
    const spec = SPECS.sedan;
    const m = body(spec, mat(L.carPaint, [0.95, 0.66, 0.05]));
    const decal = mat(L.carDecals);
    const belt = sample(spec.hull, 0.95, 2);
    const w = sample(spec.hull, 0, 1);
    for (const x of [-1, 1]) {
      const xx = x * (w + 0.004);
      const y0 = belt - 0.14, y1 = belt - 0.03;
      const z0 = spec.cabin[1][0] - 0.1, z1 = spec.cabin[4][0] + 0.1;
      m.quad([xx, y0, z0], [xx, y0, z1], [xx, y1, z1], [xx, y1, z0], [x, 0, 0], decal,
        [[0, 0.375], [(z1 - z0) * 3, 0.375], [(z1 - z0) * 3, 0.25], [0, 0.25]]);
    }
    const roof = Math.max(...spec.cabin.map(c => c[3]));
    m.box(0, roof + 0.06, -0.22, 0.5, 0.05, 0.2, TRIM);
    const shell = mat(L.white, [1, 0.86, 0.45], 0.4);
    m.box(0, roof + 0.18, -0.22, 0.72, 0.2, 0.24, shell);
    const sign = mat(L.carDecals, [1, 1, 1], 0.85);
    for (const s of [-1, 1]) {
      const z = -0.22 + s * 0.124;
      m.quad([-0.35 * s, roof + 0.09, z], [0.35 * s, roof + 0.09, z], [0.35 * s, roof + 0.27, z],
        [-0.35 * s, roof + 0.27, z], [0, 0, s], sign, [[0, 0.25], [1, 0.25], [1, 0], [0, 0]]);
    }
    m.tube([0.28, roof + 0.02, -0.8], [0.28, roof + 0.26, -1.0], 0.012, 0.006, 4, TRIM);
    return m;
  }

  // Road wheel. style: 'aero' (flat dish, EV), 'turbine' (10 spokes),
  // 'mesh' (fine multi-spoke, sports) or 'truck' (6 chunky spokes).
  function wheel(radius, style) {
    const m = new Mesh();
    const tyre = mat(L.white, [0.075, 0.075, 0.08]);
    const dark = mat(L.white, [0.095, 0.095, 0.105]);
    const alloy = style === 'mesh' || style === 'truck' ? mat(L.white, [0.19, 0.195, 0.2]) : CHROME;
    const sides = 20;
    const ring = (x, r) => {
      const out = [];
      for (let k = 0; k < sides; k++) {
        const a = k / sides * TAU;
        out.push([x, Math.cos(a) * r, Math.sin(a) * r]);
      }
      return out;
    };
    const rings = [ring(-0.13, radius * 0.66), ring(-0.14, radius * 0.9), ring(-0.1, radius), ring(0.1, radius),
      ring(0.14, radius * 0.9), ring(0.13, radius * 0.66)];
    m.loft(rings, tyre);
    const spokes = style === 'turbine' ? 10 : style === 'mesh' ? 16 : style === 'truck' ? 6 : 5;
    for (const s of [-1, 1]) {
      const face = s * (style === 'truck' ? 0.118 : 0.128);
      m.cap(ring(s * 0.1, radius * 0.66), [s, 0, 0], dark);                       // inner well
      m.cap(ring(face, radius * 0.62), [s, 0, 0], dark);                          // wheel face
      for (let k = 0; k < spokes; k++) {
        const a = k / spokes * TAU;
        const half = style === 'mesh' ? 0.016 : 0.03;
        const dy = Math.cos(a), dz = Math.sin(a), px = -dz * half, pz = dy * half;
        const x = face + s * 0.008, r = radius * 0.60;
        m.quad([x, px, pz], [x, dy * r + px * 0.7, dz * r + pz * 0.7], [x, dy * r - px * 0.7, dz * r - pz * 0.7],
          [x, -px, -pz], [s, 0, 0], alloy);
      }
      const outer = ring(face + s * 0.004, radius * (style === 'truck' ? 0.64 : 0.58));
      const inner = ring(face + s * 0.004, radius * 0.5);
      for (let k = 0; k < sides; k++) {
        const k2 = (k + 1) % sides;
        m.quad(inner[k], outer[k], outer[k2], inner[k2], [s, 0, 0], alloy);
      }
      m.cap(ring(face + s * 0.012, radius * 0.17), [s, 0, 0], style === 'truck' ? dark : CHROME);
    }
    return m;
  }

  // Body plus four wheels, for parked cars.
  function withWheels(spec, mesh) {
    const out = new Mesh();
    out.append(mesh);
    const w = wheel(spec.wheelR, spec.wheelStyle);
    for (const [x, z] of wheelSpots(spec)) {
      for (let i = 0; i < w.v.length; i += STRIDE) {
        const v = w.v.slice(i, i + STRIDE);
        v[0] += x;
        v[1] += spec.wheelR;
        v[2] += z;
        for (const n of v) out.v.push(n);
      }
    }
    return out;
  }

  const wheelSpots = spec => [[spec.track, spec.wheelZ[0]], [-spec.track, spec.wheelZ[0]], [spec.track, spec.wheelZ[1]], [-spec.track, spec.wheelZ[1]]];

  // Modern low-floor electric city bus — assets/cars/bus_ref.jpg
  function bus() {
    const m = new Mesh();
    const shell = mat(L.carPaint, [1, 1, 1], -1);          // takes the instance tint
    const white = mat(L.white, [0.94, 0.95, 0.95]);
    const teal = mat(L.carPaint, [0.04, 0.60, 0.64]);
    const glass = mat(L.carGlass, [0.09, 0.12, 0.16]);
    const dark = TRIM;
    const L10 = 10.3;
    m.box(0, 0.86, 0, 2.50, 0.82, L10, white);              // lower body 0.45..1.27
    m.box(0, 1.30, 0, 2.54, 0.20, L10 + 0.01, teal);        // livery sweep
    m.box(0, 2.06, 0, 2.48, 1.16, L10 - 0.02, glass);       // window band 1.48..2.64
    for (let z = -4.4; z <= 4.4; z += 2.2) m.box(0, 2.06, z, 2.52, 1.18, 0.11, shell);
    m.box(0, 2.86, 0, 2.50, 0.44, L10 - 0.02, white);       // upper panel
    m.box(0, 3.14, 0, 2.34, 0.18, L10 - 0.24, white);       // roof cap
    m.box(0, 3.26, -0.8, 1.5, 0.1, 2.8, mat(L.white, [0.62, 0.63, 0.66]));     // roof unit
    m.box(0, 0.46, 0, 2.56, 0.14, L10 + 0.02, dark);        // skirt
    // Front: huge one-piece windscreen, destination board, light bar, teal bumper.
    m.box(0, 2.06, L10 / 2 + 0.005, 2.34, 1.20, 0.06, glass);
    m.box(0, 2.74, L10 / 2 + 0.005, 1.66, 0.26, 0.06, dark);
    m.box(0, 2.74, L10 / 2 + 0.032, 1.52, 0.18, 0.02, mat(L.white, [1, 0.62, 0.12], 0.8));
    m.box(0, 0.92, L10 / 2 + 0.005, 2.30, 0.10, 0.05, mat(L.white, [1, 0.96, 0.85], 0.6));
    m.box(0, 0.66, L10 / 2 + 0.01, 2.44, 0.22, 0.07, teal);
    m.box(0, 0.52, L10 / 2 + 0.01, 2.2, 0.12, 0.06, dark);
    // Rear.
    m.box(0, 2.10, -L10 / 2 - 0.005, 2.36, 1.10, 0.06, glass);
    for (const x of [-0.95, 0.95]) {
      m.box(x, 0.95, -L10 / 2 - 0.01, 0.3, 0.3, 0.05, mat(L.white, [0.85, 0.05, 0.03], 0.5));
      m.box(x, 0.95, L10 / 2 + 0.02, 0.26, 0.22, 0.04, mat(L.white, [1, 0.96, 0.85], 0.5));
      // Mirror arms — buses carry big ones out front.
      m.box(x * 1.28, 2.5, L10 / 2 - 0.18, 0.05, 0.55, 0.05, dark);
      m.box(x * 1.32, 2.2, L10 / 2 - 0.16, 0.1, 0.34, 0.16, dark);
    }
    m.box(0, 1.0, -L10 / 2 - 0.01, 2.2, 0.4, 0.05, teal);
    return m;
  }

  const BUS_SPEC = { wheelR: 0.48, track: 1.14, wheelZ: [3.4, -3.2], length: 10.3 };

  // ---------------------------------------------------------------- traffic
  // Signal phases: 20 s cycle. axis 0 = north/south, 1 = east/west.
  function signalState(i, j, axis, time) {
    const p = (time + i * 7 + j * 3 + (axis ? 10 : 0)) % 20;
    return p < 8 ? 'g' : p < 10 ? 'y' : 'r';
  }

  const PAINTS = [[0.82, 0.83, 0.85], [0.13, 0.13, 0.15], [0.6, 0.07, 0.05], [0.12, 0.25, 0.5], [0.93, 0.93, 0.9],
    [0.4, 0.42, 0.45], [0.18, 0.36, 0.28], [0.65, 0.5, 0.3], [0.95, 0.68, 0.05]];

  class Traffic {
    constructor(world, rnd) {
      this.world = world;
      this.rnd = rnd;
      this.cars = [];
    }

    segment(i, j, ni, nj) {
      const { roadsX, roadsZ } = this.world;
      const horizontal = ni !== i;
      const road = horizontal ? roadsZ[j] : roadsX[i];
      const ax = roadsX[i].c, az = roadsZ[j].c, bx = roadsX[ni].c, bz = roadsZ[nj].c;
      const len = Math.hypot(bx - ax, bz - az);
      const dx = (bx - ax) / len, dz = (bz - az) / len;
      return {
        road, horizontal, ax, az, dx, dz, rx: -dz, rz: dx, len,
        start: horizontal ? roadsX[i].half : roadsZ[j].half,
        end: len - (horizontal ? roadsX[ni].half : roadsZ[nj].half),
      };
    }

    point(seg, s, lane) {
      const off = seg.road.lanes[lane];
      return [seg.ax + seg.dx * s + seg.rx * off, seg.az + seg.dz * s + seg.rz * off];
    }

    add(type, i, j, ni, nj, lane, t, tint, speed) {
      const car = {
        type, i, j, ni, nj, lane, v: speed === undefined ? 8 : speed, turn: null, stuck: 0, spin: 0,
        vmax: type === 'bus' ? this.rnd.range(7, 9) : this.rnd.range(9, 13.5),
        tint: [...(tint || this.rnd.pick(PAINTS)), 0], length: type === 'bus' ? BUS_SPEC.length : SPECS[type].length,
      };
      car.seg = this.segment(i, j, ni, nj);
      car.s = lerp(car.seg.start, car.seg.end, t);
      this.place(car);
      this.cars.push(car);
      return car;
    }

    place(car) {
      const [x, z] = this.point(car.seg, car.s, car.lane);
      car.x = x;
      car.z = z;
      car.h = Math.atan2(car.seg.dx, car.seg.dz);
    }

    randomSegment() {
      const { NX, NZ } = this.world, rnd = this.rnd;
      for (;;) {
        const i = rnd.int(0, NX), j = rnd.int(0, NZ);
        const [di, dj] = rnd.pick([[1, 0], [-1, 0], [0, 1], [0, -1]]);
        if (i + di < 0 || i + di > NX || j + dj < 0 || j + dj > NZ) continue;
        return [i, j, i + di, j + dj, rnd.int(0, 1)];
      }
    }

    // Move a far-away car to a spot the player is not looking at closely.
    respawn(car, px, pz, fwdX, fwdZ) {
      for (let tries = 0; tries < 40; tries++) {
        const [i, j, ni, nj, lane] = this.randomSegment();
        const seg = this.segment(i, j, ni, nj);
        const s = this.rnd.range(seg.start, seg.end - 8);
        const [x, z] = this.point(seg, s, lane);
        const d = Math.hypot(x - px, z - pz);
        const ahead = (x - px) * fwdX + (z - pz) * fwdZ;
        if (d < 60 || d > 260 || (d < 140 && ahead > 0)) continue;
        if (this.cars.some(o => o !== car && Math.hypot(o.x - x, o.z - z) < 14)) continue;
        Object.assign(car, { i, j, ni, nj, lane, seg, s, turn: null, v: 7, stuck: 0 });
        this.place(car);
        return;
      }
    }

    startTurn(car) {
      const { NX, NZ } = this.world, rnd = this.rnd, seg = car.seg;
      const options = [];
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const a = car.ni + di, b = car.nj + dj;
        if (a < 0 || a > NX || b < 0 || b > NZ || (a === car.i && b === car.j)) continue;
        const forward = di * seg.dx + dj * seg.dz, right = di * seg.rx + dj * seg.rz;
        const weight = forward > 0.5 ? 0.6 : right > 0.5 ? 0.22 : 0.18;
        options.push({ a, b, weight, lane: forward > 0.5 ? car.lane : right > 0.5 ? 1 : 0, straight: forward > 0.5 });
      }
      let pick = rnd() * options.reduce((s, o) => s + o.weight, 0);
      const o = options.find(x => (pick -= x.weight) <= 0) || options[0];
      const next = this.segment(car.ni, car.nj, o.a, o.b);
      const p0 = this.point(seg, seg.end, car.lane), p2 = this.point(next, next.start, o.lane);
      let p1;
      if (o.straight) p1 = [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2];
      else {
        const d = (p2[0] - p0[0]) * seg.dx + (p2[1] - p0[1]) * seg.dz;
        p1 = [p0[0] + seg.dx * d, p0[1] + seg.dz * d];
      }
      const bez = t => [0, 1].map(k => (1 - t) * (1 - t) * p0[k] + 2 * (1 - t) * t * p1[k] + t * t * p2[k]);
      let len = 0, prev = p0;
      for (let k = 1; k <= 8; k++) {
        const p = bez(k / 8);
        len += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
        prev = p;
      }
      car.turn = { t: 0, len: Math.max(len, 1), bez, next, node: [car.ni, car.nj, o.a, o.b], lane: o.lane, straight: o.straight };
    }

    update(dt, time, player) {
      const { roadsX, roadsZ } = this.world;
      const pfx = Math.sin(player.h), pfz = Math.cos(player.h);
      for (const car of this.cars) {
        if (Math.hypot(car.x - player.x, car.z - player.z) > 320) this.respawn(car, player.x, player.z, pfx, pfz);
        const fx = Math.sin(car.h), fz = Math.cos(car.h);
        let target = car.turn && !car.turn.straight ? 5.5 : car.vmax;
        let waiting = false;

        // Red and amber lights.
        if (!car.turn && (roadsX[car.ni].lights || roadsZ[car.nj].lights)) {
          const state = signalState(car.ni, car.nj, car.seg.horizontal ? 1 : 0, time);
          const dist = car.seg.end - 4.9 - car.length / 2 - car.s;
          if (state !== 'g' && dist > -0.8 && (state === 'r' || dist > 7)) {
            target = Math.min(target, Math.sqrt(Math.max(0, 2 * 4.5 * dist)));
            waiting = true;
          }
        }
        // Keep a gap to whatever is ahead, the player included.
        const check = (x, z, length, wide) => {
          const dx = x - car.x, dz = z - car.z;
          const ahead = dx * fx + dz * fz, side = Math.abs(dx * -fz + dz * fx);
          if (ahead > 0 && ahead < 20 && side < wide) {
            const gap = ahead - (car.length + length) / 2;
            target = Math.min(target, Math.max(0, (gap - 2) * 1.1));
          }
        };
        for (const o of this.cars) {
          if (o === car || Math.abs(o.x - car.x) > 22 || Math.abs(o.z - car.z) > 22) continue;
          if (Math.sin(o.h) * fx + Math.cos(o.h) * fz < -0.5) continue;
          check(o.x, o.z, o.length, 1.7);
        }
        check(player.x, player.z, 4.85, 2.1);

        const dv = clamp(target - car.v, -11 * dt, 3.5 * dt);
        car.v = Math.max(0, car.v + dv);
        car.tint[3] = dv < -2 * dt || car.v < 0.3 ? 1 : 0;
        car.stuck = car.v < 0.2 && !waiting ? car.stuck + dt : 0;
        if (car.stuck > 9) this.respawn(car, player.x, player.z, pfx, pfz);

        const step = car.v * dt;
        car.spin += step;
        if (car.turn) {
          const t = car.turn;
          t.t += step / t.len;
          if (t.t >= 1) {
            [car.i, car.j, car.ni, car.nj] = t.node;
            car.seg = t.next;
            car.lane = t.lane;
            car.s = t.next.start;
            car.turn = null;
            this.place(car);
          } else {
            const [x, z] = t.bez(t.t), [x2, z2] = t.bez(Math.min(1, t.t + 0.04));
            car.x = x;
            car.z = z;
            car.h = Math.atan2(x2 - x, z2 - z);
          }
        } else {
          car.s += step;
          if (car.s >= car.seg.end) this.startTurn(car);
          if (!car.turn) this.place(car);
        }
      }
    }
  }

  // ------------------------------------------------------------ pedestrians
  const SHIRTS = [[0.85, 0.2, 0.18], [0.16, 0.35, 0.62], [0.93, 0.92, 0.88], [0.14, 0.14, 0.16], [0.2, 0.5, 0.35],
    [0.95, 0.65, 0.15], [0.55, 0.3, 0.55], [0.55, 0.6, 0.66], [0.75, 0.62, 0.48], [0.22, 0.24, 0.3],
    [0.7, 0.2, 0.32], [0.32, 0.55, 0.6], [0.9, 0.87, 0.72], [0.45, 0.42, 0.58], [0.28, 0.36, 0.28]];

  class Crowd {
    constructor(world, rnd, count, variants) {
      this.world = world;
      this.people = [];
      const V = variants || 8;
      for (let n = 0; n < count; n++) {
        const bx = n % 3 === 0 ? rnd.int(0, world.NX - 1) : rnd.int(3, 4);
        const bz = n % 3 === 0 ? rnd.int(0, world.NZ - 1) : rnd.int(0, 6);
        const r = world.blockRect(bx, bz);
        const inset = 3.1 + rnd.range(-0.5, 0.6);
        this.people.push({
          rect: { x0: r.x0 + inset, x1: r.x1 - inset, z0: r.z0 + inset, z1: r.z1 - inset },
          s: rnd() * 260, dir: rnd.chance(0.5) ? 1 : -1, speed: rnd.range(1.0, 1.6), phase: rnd() * TAU,
          tint: rnd.pick(SHIRTS), variant: n % V, scale: rnd.range(0.93, 1.07),
          ox: 0, oz: 0, panic: 0, x: 0, y: 0.15, z: 0, h: 0,
        });
      }
    }

    update(dt, player, speed) {
      for (const p of this.people) {
        const { x0, x1, z0, z1 } = p.rect, w = x1 - x0, d = z1 - z0, total = 2 * (w + d);
        const hurry = p.panic > 0 ? 3 : 1;
        p.s = (p.s + p.dir * p.speed * hurry * dt + total) % total;
        let s = p.s, x, z, h;
        if (s < w) { x = x0 + s; z = z0; h = Math.PI / 2; }
        else if ((s -= w) < d) { x = x1; z = z0 + s; h = 0; }
        else if ((s -= d) < w) { x = x1 - s; z = z1; h = -Math.PI / 2; }
        else { x = x0; z = z1 - (s - w); h = Math.PI; }
        // Jump clear of an approaching car.
        const dx = x + p.ox - player.x, dz = z + p.oz - player.z, dist = Math.hypot(dx, dz);
        if (dist < 4.2 && speed > 2.5 && dist > 0.01) {
          p.ox += dx / dist * 9 * dt;
          p.oz += dz / dist * 9 * dt;
          p.panic = 1.6;
        } else if (p.panic <= 0) {
          p.ox *= 1 - damp(0.8, dt);
          p.oz *= 1 - damp(0.8, dt);
        }
        p.panic -= dt;
        p.x = x + p.ox;
        p.z = z + p.oz;
        p.y = this.world.groundHeight(p.x, p.z);
        // Turn the corner instead of snapping round it.
        const want = p.dir > 0 ? h : h + Math.PI;
        p.h += wrapAngle(want - p.h) * damp(9, dt);
        p.phase += p.speed * hurry * dt * 4.6;
      }
    }
  }

  return {
    SPECS, BUS_SPEC, body, taxiBody, wheel, withWheels, wheelSpots, bus, signalState, Traffic, Crowd,
  };
})();
