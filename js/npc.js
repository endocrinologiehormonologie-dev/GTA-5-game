'use strict';
// NADIA — the one hand-authored character in Sahra City.
// A 22-year-old street-style content creator who films selfies on the boulevard.
//
// Design comes from the generated reference art:
//   assets/npc/nadia_fullbody.jpg  (turnaround: outfit, silhouette, palette)
//   assets/npc/nadia_face.jpg      (face: features, hair, hat, sunglasses)
//   assets/npc/nadia_preview.png   (render of this mesh in her main poses)
//
// The mesh follows the pedestrian conventions of the renderer: the "extra"
// vertex channel carries a limb id that the walk shader swings around its
// pivot — 1,2 legs, 3,4 upper arms, 5,6 forearms (they also hinge at the elbow)
// — so anything baked next to a limb (the phone in her hand, her cargo pockets)
// travels with it. The pose tables at the bottom of the file drive it.

const Npc = (() => {
  const rgb = h => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];

  // Palette sampled from the reference sheet.
  const C = {
    skin: rgb(0xb27b53), skinDeep: rgb(0x9a6340), hair: rgb(0x1b1410), hairHi: rgb(0x2e211a),
    vest: rgb(0xb59be0), vestSeam: rgb(0x9a7fc6), tee: rgb(0xf3efe7),
    denim: rgb(0xa9bdd6), denimSeam: rgb(0x8fa6c2), lime: rgb(0xc8e472), shoe: rgb(0xf0ede6),
    hat: rgb(0xcdb99b), hatBand: rgb(0xb5a082), bag: rgb(0x1b1b1e), bagHi: rgb(0x2b2b30),
    phone: rgb(0xe87ba6), screen: rgb(0x141a20), chrome: rgb(0xc3c8ce), lens: rgb(0x1b2126),
    gold: rgb(0xd8ab48), lips: rgb(0xa8605a), brow: rgb(0x1d1612), eye: rgb(0x2a1d16),
  };

  // Colours are written either as rgb() triples or as 0xRRGGBB literals;
  // mat() stores whatever it is handed, so normalise here or a hex literal
  // ends up as NaN in the vertex buffer.
  const col3 = c => (Array.isArray(c) ? c : typeof c === 'number' ? rgb(c) : [1, 1, 1]);
  const cloth = (c, extra) => mat(L.stucco, col3(c), extra);
  const gloss = (c, extra) => mat(L.carGlass, col3(c), extra);
  const metal = (c, extra) => mat(L.chrome, col3(c), extra);

  // ---------------------------------------------------------------- geometry
  function ring(y, rx, rz, n) {
    const out = [];
    for (let k = 0; k < n; k++) {
      const a = k / n * TAU;
      out.push([Math.cos(a) * rx, y, Math.sin(a) * rz]);
    }
    return out;
  }

  // Closed loft through [y, rx, rz] rows, optionally capped at both ends.
  function loft(m, rows, mm, n, opts) {
    const rings = rows.map(([y, rx, rz]) => ring(y, rx, rz, n));
    m.loft(rings, mm, opts || {});
    if (!opts || opts.cap !== false) {
      m.cap(rings[0], [0, -1, 0], mm);
      m.cap(rings[rings.length - 1], [0, 1, 0], mm);
    }
    return rings;
  }

  // Uniform scale of a finished mesh about (0, pivotY, 0); normals survive a
  // uniform scale unchanged.
  function scaleAbout(mesh, pivotY, s) {
    const v = mesh.v;
    for (let i = 0; i < v.length; i += STRIDE) {
      v[i] *= s;
      v[i + 1] = pivotY + (v[i + 1] - pivotY) * s;
      v[i + 2] *= s;
    }
  }

  function stylePerson() {
    const m = new Mesh();
    const N = 16;

    // ---------------------------------------------------------- shoes + legs
    for (const [x, limb] of [[0.118, 1], [-0.118, 2]]) {
      const lime = cloth(C.lime, limb), upper = cloth(C.shoe, limb);
      m.box(x, 0.046, 0.035, 0.135, 0.092, 0.32, lime);      // chunky sole
      m.box(x, 0.130, 0.020, 0.125, 0.078, 0.28, upper);     // upper
      m.dome(x, 0.130, 0.140, 0.060, upper, 0.8);            // toe box
      m.box(x, 0.172, -0.066, 0.11, 0.07, 0.09, upper);      // heel counter

      const denim = cloth(C.denim, limb), seam = cloth(C.denimSeam, limb);
      m.cylinder(x, 0.150, 0, 0.128, 0.116, 0.40, 10, denim, { cap: false });
      m.cylinder(x, 0.145, 0, 0.133, 0.131, 0.055, 10, seam, { cap: false });   // cuff
      m.cylinder(x, 0.540, 0, 0.120, 0.128, 0.36, 10, denim, { cap: false });
      const out = x > 0 ? 1 : -1;
      m.box(x + out * 0.105, 0.655, 0.015, 0.05, 0.19, 0.165, seam);   // cargo pocket
      m.box(x + out * 0.105, 0.750, 0.015, 0.056, 0.028, 0.175, denim); // pocket flap
      m.box(x + out * 0.108, 0.778, 0.015, 0.02, 0.03, 0.02, metal(C.chrome, limb)); // press stud
    }

    m.box(0, 0.520, 0.122, 0.024, 0.74, 0.014, cloth(C.denimSeam));        // centre seam
    m.box(0, 0.520, -0.122, 0.024, 0.74, 0.014, cloth(C.denimSeam));       // back seam

    // ---------------------------------------------------------------- hips
    m.cylinder(0, 0.860, 0, 0.148, 0.162, 0.19, N, cloth(C.denim));
    m.cylinder(0, 1.030, 0, 0.160, 0.156, 0.05, N, cloth(C.denimSeam));   // waistband
    m.box(0, 0.985, 0.145, 0.028, 0.13, 0.02, cloth(C.denimSeam));        // fly
    m.box(0, 1.045, 0.150, 0.042, 0.032, 0.012, metal(C.chrome));         // button
    m.cylinder(0, 1.072, 0, 0.142, 0.152, 0.085, N, cloth(C.skin));       // bare midriff
    m.box(0, 1.100, 0.143, 0.014, 0.014, 0.012, cloth(C.skinDeep));       // navel

    // ---------------------------------------------------------------- tee
    loft(m, [
      [1.150, 0.150, 0.100], [1.200, 0.158, 0.108], [1.270, 0.170, 0.122],
      [1.340, 0.180, 0.120], [1.410, 0.188, 0.108], [1.450, 0.178, 0.097],
    ], cloth(C.tee), N);

    // ------------------------------------------------------- puffer vest bands
    for (let b = 0; b < 3; b++) {
      const y0 = 1.160 + b * 0.103, h = 0.108, rx = 0.196 + b * 0.002, rz = 0.132;
      const rows = [
        [y0, rx * 0.97, rz * 0.97], [y0 + h * 0.5, rx * 1.07, rz * 1.10], [y0 + h, rx * 0.98, rz * 0.99],
      ];
      loft(m, rows, cloth(C.vest), N, { color: i => (i === 0 ? C.vestSeam : C.vest) });
    }
    m.box(0, 1.320, 0.137, 0.032, 0.29, 0.02, cloth(C.vestSeam));          // zip placket
    m.cylinder(0, 1.455, 0, 0.150, 0.178, 0.085, N, cloth(C.vest), { cap: false });   // popped collar
    for (const x of [0.115, -0.115]) m.dome(x, 1.455, 0, 0.085, cloth(C.vest), 0.55); // puffy shoulders

    // ---------------------------------------------------------------- arms
    for (const [x, limb] of [[0.225, 3], [-0.225, 4]]) {
      const fore = limb === 3 ? 5 : 6;                                          // 5,6 hinge at the elbow
      const skin = cloth(C.skin, limb), tee = cloth(C.tee, limb), foreSkin = cloth(C.skin, fore);
      m.cylinder(x, 1.330, 0, 0.062, 0.056, 0.11, 10, tee);                     // cap sleeve
      m.cylinder(x, 1.140, 0, 0.043, 0.050, 0.20, 8, skin, { cap: false });     // upper arm
      m.cylinder(x, 0.930, 0, 0.035, 0.043, 0.23, 8, foreSkin, { cap: false }); // forearm
      m.box(x, 0.900, 0.008, 0.052, 0.075, 0.070, foreSkin);                    // hand
      m.box(x, 0.855, 0.040, 0.045, 0.028, 0.040, foreSkin);                    // fingers
    }

    // Phone, baked into the right hand so it follows the arm when she lifts it.
    m.box(0.228, 0.900, 0.065, 0.075, 0.155, 0.020, cloth(C.phone, 5));
    m.box(0.228, 0.900, 0.077, 0.064, 0.140, 0.004, gloss(C.screen, 5));

    // ------------------------------------------------- head, hair, hat, shades
    // Built in its own mesh so the whole assembly can be scaled up as one
    // piece: a slightly oversized head reads better at driving distance.
    const hd = new Mesh();
    hd.cylinder(0, 1.400, 0, 0.050, 0.048, 0.135, 12, cloth(C.skin));          // neck
    loft(hd, [
      [1.545, 0.040, 0.045], [1.562, 0.056, 0.060], [1.588, 0.068, 0.072],
      [1.616, 0.074, 0.078], [1.650, 0.076, 0.080], [1.686, 0.073, 0.078],
      [1.716, 0.065, 0.070], [1.740, 0.048, 0.054], [1.756, 0.024, 0.028],
    ], cloth(C.skin), N);

    hd.box(0, 1.652, 0.072, 0.024, 0.060, 0.030, cloth(C.skin));               // nose bridge
    hd.box(0, 1.625, 0.081, 0.030, 0.026, 0.026, cloth(C.skinDeep));           // nose tip
    hd.box(0, 1.602, 0.070, 0.050, 0.016, 0.022, cloth(C.lips));               // lips
    hd.box(0, 1.592, 0.068, 0.036, 0.008, 0.014, cloth(C.skinDeep));           // lower lip shadow
    for (const s of [1, -1]) {
      hd.box(s * 0.033, 1.664, 0.068, 0.027, 0.014, 0.014, gloss(C.eye));      // eye
      hd.box(s * 0.033, 1.681, 0.068, 0.034, 0.008, 0.014, cloth(C.brow));     // brow
      hd.box(s * 0.076, 1.642, 0.000, 0.014, 0.050, 0.032, cloth(C.skin));     // ear
      hd.dome(s * 0.079, 1.616, 0.006, 0.016, metal(C.gold), 0.7);             // gold stud
    }

    // ----------------------------------------------------------------- hair
    loft(hd, [
      [1.755, 0.030, 0.034], [1.744, 0.066, 0.072], [1.726, 0.082, 0.088],
      [1.708, 0.086, 0.092], [1.694, 0.086, 0.092],
    ], cloth(C.hair), N);
    hd.box(0, 1.600, -0.070, 0.160, 0.210, 0.060, cloth(C.hair));              // back of head
    hd.box(0, 1.420, -0.066, 0.155, 0.280, 0.062, cloth(C.hair));              // long hair
    hd.box(0, 1.285, -0.060, 0.120, 0.050, 0.050, cloth(C.hair));              // tapered ends
    for (const s of [1, -1]) {
      hd.box(s * 0.086, 1.520, -0.012, 0.048, 0.400, 0.085, cloth(C.hair));    // side lock
      hd.box(s * 0.078, 1.330, 0.000, 0.040, 0.100, 0.070, cloth(C.hair));
      hd.box(s * 0.062, 1.625, 0.060, 0.026, 0.120, 0.028, cloth(C.hair));     // face-framing strand
      hd.box(s * 0.090, 1.450, -0.050, 0.020, 0.240, 0.030, cloth(C.hairHi));  // highlight wisp
    }

    // ----------------------------------------------------------- bucket hat
    hd.cylinder(0, 1.735, 0, 0.170, 0.190, 0.015, 18, cloth(C.hat));
    hd.cylinder(0, 1.748, 0, 0.190, 0.205, 0.022, 18, cloth(C.hat));           // brim
    hd.cylinder(0, 1.762, 0, 0.152, 0.128, 0.072, 18, cloth(C.hat));           // crown
    hd.cylinder(0, 1.766, 0, 0.155, 0.153, 0.022, 18, cloth(C.hatBand));

    // Sunglasses pushed up onto the brim, as in the face reference.
    for (const s of [1, -1]) {
      hd.box(s * 0.052, 1.775, 0.150, 0.082, 0.046, 0.018, gloss(C.lens));
      hd.box(s * 0.100, 1.772, 0.055, 0.008, 0.011, 0.190, metal(C.chrome));   // temple arm
    }
    hd.box(0, 1.775, 0.150, 0.032, 0.013, 0.016, metal(C.chrome));            // bridge

    // Grow the head assembly about the base of the neck.
    scaleAbout(hd, 1.40, 1.18);
    m.append(hd);

    // ------------------------------------------------------ crossbody bag
    m.tube([0.160, 1.450, -0.020], [-0.120, 1.050, 0.100], 0.013, 0.013, 5, cloth(C.bag));
    m.box(-0.170, 1.000, 0.115, 0.150, 0.130, 0.060, cloth(C.bag));
    m.box(-0.170, 1.062, 0.118, 0.152, 0.028, 0.065, cloth(C.bagHi));
    m.box(-0.170, 1.020, 0.148, 0.030, 0.020, 0.012, metal(C.chrome));

    return m;
  }


  // ------------------------------------------------------------ human crowd
  // Every pedestrian shares one skeleton so a single shader rig can animate
  // them: hip 0.90, knee 0.50, shoulder 1.42, elbow 1.14, arms at ±0.225,
  // legs at ±0.105. Variation comes from the preset (body build, outfit, hair,
  // skin) and from the per-instance scale and shirt tint.

  const darken = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

  // Arc of an ellipse, used for open shells like a hijab.
  function arcRing(y, rx, rz, a0, a1, n) {
    const out = [];
    for (let k = 0; k < n; k++) {
      const a = a0 + (a1 - a0) * (k / (n - 1));
      out.push([Math.sin(a) * rx, y, Math.cos(a) * rz]);
    }
    return out;
  }

  // Cheap dome (8 segments, 3 rows) — the full dome() is 20x8 and far too
  // heavy for something instanced 120 times.
  function domeLow(m, cx, cy, cz, r, mm, squash, segs, rows) {
    segs = segs || 8;
    rows = rows || 3;
    const rings = [];
    for (let i = 0; i <= rows; i++) {
      const a = i / rows * Math.PI / 2 * 0.97;
      const rr = r * Math.cos(a), yy = cy + r * Math.sin(a) * (squash === undefined ? 1 : squash);
      const out = [];
      for (let k = 0; k < segs; k++) {
        const t = k / segs * TAU;
        out.push([cx + Math.cos(t) * rr, yy, cz + Math.sin(t) * rr]);
      }
      rings.push(out);
    }
    m.loft(rings, mm);
    m.cap(rings[rings.length - 1], [0, 1, 0], mm);
    m.cap(rings[0], [0, -1, 0], mm);
  }

  function human(p) {
    const m = new Mesh(), hd = new Mesh();
    const N = 10;
    const b = p.build || 1;
    const skinCol = p.skin, hairCol = p.hair || 0x1b1410;
    const skin = cloth(skinCol), skinD = cloth(p.skinDeep || darken(skinCol, 0.82));
    const top = cloth(p.top, 10);                    // +10: static but tinted
    const topM = limb => cloth(p.top, 10 + limb);    // tinted and rigged
    const pant = cloth(p.pant), pantD = cloth(p.pantDark || darken(p.pant, 0.85));
    const shoe = cloth(p.shoe), sole = cloth(p.sole || darken(p.shoe, 0.78));
    const hairM = cloth(hairCol), eyeM = gloss(p.eye || 0x241a14);
    const lipsM = cloth(p.lips || darken(skinCol, 0.72));
    const bagM = cloth(p.bagCol || 0x24242a);

    // ---- legs: thighs (1,2) and shins + feet (7,8) ------------------------
    for (const [x, up, low] of [[0.098, 1, 7], [-0.098, 2, 8]]) {
      const thigh = p.shorts ? cloth(skinCol, up) : cloth(p.pant, up);
      const shin = p.shorts ? cloth(skinCol, low) : cloth(p.pant, low);
      m.cylinder(x, 0.460, 0, 0.074 * b, 0.090 * b, 0.462, 9, thigh, { cap: false });   // thigh 0.460..0.922
      m.cylinder(x, 0.055, 0, 0.049, 0.078 * b, 0.455, 9, shin, { cap: false });        // shin 0.055..0.510, past the knee
      m.box(x, 0.058, 0.030, 0.100, 0.112, 0.275, shoe);                                // shoe + ankle
      m.box(x, 0.086, 0.142, 0.090, 0.046, 0.078, shoe);                                // toe box
      m.box(x, 0.020, 0.030, 0.106, 0.036, 0.292, sole);                                // sole
    }

    // ---- pelvis and torso ------------------------------------------------
    loft(m, [
      [0.850, 0.163 * b, 0.104 * b], [0.950, 0.158 * b, 0.100 * b],
      [1.030, 0.140 * b, 0.093 * b], [1.070, 0.129 * b, 0.089 * b],
    ], pant, N);
    m.box(0, 1.045, 0.086 * b, 0.058, 0.030, 0.02, pantD);                    // belt buckle
    const torso = [
      [1.050, 0.122 * b, 0.086 * b], [1.150, 0.127 * b, 0.090 * b], [1.270, 0.150 * b, 0.101 * b],
      [1.360, 0.168 * b, 0.098 * b], [1.420, 0.180 * b, 0.098 * b], [1.448, 0.164 * b, 0.084 * b],
      [1.474, 0.104 * b, 0.060 * b],
    ];
    if (p.coat) torso.unshift([0.960, 0.170 * b, 0.118 * b], [1.020, 0.162 * b, 0.110 * b]);
    loft(m, torso, top, N);
    if (p.chest) {
      domeLow(m, 0.058 * b, 1.278, 0.080 * b, 0.060 * b, top, 0.85, 8, 2);
      domeLow(m, -0.058 * b, 1.278, 0.080 * b, 0.060 * b, top, 0.85, 8, 2);
    }
    if (p.hood) domeLow(m, 0, 1.388, -0.082 * b, 0.108 * b, top, 0.85, 10, 3);                 // hood roll
    if (p.scarf) {
      m.cylinder(0, 1.400, 0, 0.075, 0.070, 0.06, 10, cloth(p.scarfCol || p.top, 10));
      m.box(0, 1.330, 0.075 * b, 0.10, 0.16, 0.02, cloth(p.scarfCol || p.top, 10));
    }

    // ---- neck and head ---------------------------------------------------
    m.cylinder(0, 1.420, 0, 0.062, 0.054, 0.100, 9, skin);
    loft(hd, [
      [1.506, 0.050, 0.054], [1.518, 0.060, 0.064], [1.536, 0.066, 0.070], [1.560, 0.069, 0.073],
      [1.590, 0.071, 0.076], [1.622, 0.070, 0.075], [1.652, 0.063, 0.069], [1.680, 0.051, 0.057],
      [1.700, 0.029, 0.033],
    ], skin, N);
    // Features sit proud of the skull surface (rz ~0.074 at face height), or
    // they disappear inside it.
    hd.box(0, 1.598, 0.079, 0.020, 0.052, 0.030, skin);                        // nose bridge
    hd.box(0, 1.577, 0.083, 0.024, 0.016, 0.018, skinD);                       // nose tip
    hd.box(0, 1.563, 0.075, 0.036, 0.013, 0.016, lipsM);                       // lips
    hd.box(0, 1.545, 0.068, 0.030, 0.010, 0.012, skinD);                       // chin crease
    for (const s of [1, -1]) {
      hd.box(s * 0.027, 1.612, 0.071, 0.033, 0.013, 0.010, cloth(0xe8e2d8));   // sclera
      hd.box(s * 0.027, 1.611, 0.078, 0.012, 0.012, 0.008, eyeM);              // iris
      hd.box(s * 0.028, 1.634, 0.073, 0.034, 0.008, 0.010, hairM);             // brow
      hd.box(s * 0.069, 1.596, 0.000, 0.012, 0.036, 0.026, skin);              // ear
      hd.box(s * 0.063, 1.628, 0.014, 0.017, 0.052, 0.050, hairM);             // sideburn
    }

    // ---- hair, caps, hijab ----------------------------------------------
    const style = p.hairStyle || 'short';
    if (style === 'buzz') {
      loft(hd, [[1.702, 0.030, 0.034], [1.690, 0.062, 0.068], [1.672, 0.072, 0.078], [1.656, 0.073, 0.079]],
        hairM, N, { cap: true });
    } else if (style === 'cap') {
      const capM = cloth(p.capCol || 0x2b3b52, 10);
      domeLow(hd, 0, 1.672, 0, 0.090, capM, 0.80, 10, 3);
      hd.box(0, 1.674, 0.106, 0.172, 0.015, 0.118, capM);                     // brim
      hd.box(0, 1.640, -0.060, 0.120, 0.048, 0.036, hairM);                   // hair under the cap
      for (const s of [1, -1]) hd.box(s * 0.062, 1.636, 0.016, 0.016, 0.045, 0.048, hairM);
    } else if (style === 'hijab') {
      const wrap = cloth(p.hijabCol || p.top, 10);
      const rows = [
        [1.448, 0.116, 0.116], [1.508, 0.108, 0.112], [1.558, 0.100, 0.106],
        [1.608, 0.096, 0.102], [1.658, 0.094, 0.100], [1.694, 0.078, 0.086], [1.712, 0.042, 0.048],
      ];
      hd.loft(rows.map(([y, rx, rz]) => arcRing(y, rx, rz, 0.92, TAU - 0.92, 11)), wrap, { closed: false });
      hd.box(0, 1.424, 0.048, 0.136, 0.120, 0.050, wrap);                     // drape on the chest
      hd.box(0, 1.660, 0.050, 0.124, 0.040, 0.045, wrap);                     // forehead edge
    } else {
      loft(hd, [
        [1.706, 0.026, 0.030], [1.696, 0.058, 0.063], [1.680, 0.073, 0.079],
        [1.664, 0.077, 0.083], [1.650, 0.077, 0.083],
      ], hairM, N);
      hd.box(0, 1.670, 0.046, 0.150, 0.032, 0.058, hairM);                    // fringe
      hd.box(0, 1.630, -0.052, 0.118, 0.080, 0.045, hairM);                   // back of the head
      if (style === 'long') {
        hd.box(0, 1.556, -0.060, 0.126, 0.200, 0.050, hairM);
        for (const s of [1, -1]) hd.box(s * 0.068, 1.572, -0.006, 0.034, 0.190, 0.062, hairM);
      } else if (style === 'bun') {
        hd.box(0, 1.674, -0.086, 0.086, 0.080, 0.064, hairM);
        hd.box(0, 1.620, -0.096, 0.064, 0.062, 0.050, hairM);
      }
    }
    if (p.beard) {
      hd.box(0, 1.532, 0.048, 0.094, 0.046, 0.078, hairM);                    // jaw
      hd.box(0, 1.512, 0.052, 0.062, 0.030, 0.062, hairM);                    // chin
      hd.box(0, 1.552, 0.078, 0.036, 0.014, 0.014, hairM);                    // moustache
    }
    scaleAbout(hd, 1.43, p.headScale || 1.24);
    m.append(hd);

    // ---- arms ------------------------------------------------------------
    for (const [x, up, fore] of [[0.215, 3, 5], [-0.215, 4, 6]]) {
      // The upper arm is one loft that swells at the deltoid and tucks back in
      // at the top, so the shoulder reads as muscle, not as a tube beside the body.
      const R = (cx, y, r) => {
        const out = [];
        for (let k = 0; k < 9; k++) {
          const a = k / 9 * TAU;
          out.push([cx + Math.cos(a) * r * b, y, Math.sin(a) * r * b]);
        }
        return out;
      };
      if (p.sleeve === 'long') {
        m.loft([
          R(x, 1.150, 0.060), R(x, 1.290, 0.074), R(x, 1.362, 0.086), R(x - 0.005, 1.404, 0.084),
          R(x - 0.014, 1.436, 0.062), R(x - 0.022, 1.458, 0.032),
        ], topM(up));
        m.cylinder(x, 0.880, 0, 0.044, 0.058 * b, 0.275, 9, topM(fore), { cap: false });    // 0.880..1.155
      } else {
        m.loft([
          R(x, 1.286, 0.080), R(x, 1.336, 0.086), R(x, 1.386, 0.088), R(x - 0.005, 1.416, 0.082),
          R(x - 0.014, 1.442, 0.060), R(x - 0.022, 1.462, 0.030),
        ], topM(up));
        m.cylinder(x, 1.080, 0, 0.048, 0.072 * b, 0.330, 9, cloth(skinCol, up), { cap: false });
        m.cylinder(x, 0.880, 0, 0.038, 0.056, 0.275, 9, cloth(skinCol, fore), { cap: false });
      }
      m.box(x, 0.872, 0.012, 0.052, 0.074, 0.064, cloth(skinCol, fore));                     // hand
      m.box(x, 0.838, 0.032, 0.048, 0.026, 0.042, cloth(skinCol, fore));                     // fingers
    }
    if (p.phone) {
      m.box(0.216, 0.866, 0.062, 0.062, 0.115, 0.016, gloss(0x1b2026, 5));                   // phone
      m.box(0.216, 0.866, 0.071, 0.050, 0.100, 0.004, gloss(0x39506a, 5));                    // screen
    }
    if (p.bag === 'backpack') {
      m.box(0, 1.230, -0.150 * b, 0.215 * b, 0.300, 0.105, bagM);
      m.box(0, 1.290, -0.205 * b, 0.120, 0.120, 0.030, bagM);                                // pocket
      for (const s of [1, -1]) m.box(s * 0.085, 1.330, 0.070, 0.035, 0.200, 0.020, bagM);    // straps
    } else if (p.bag === 'shoulder') {
      m.tube([0.150, 1.430, -0.020], [-0.130, 1.030, 0.075], 0.014, 0.014, 5, bagM);
      m.box(-0.165, 0.990, 0.090, 0.140, 0.120, 0.058, bagM);
    }

    return m;
  }

  // Eight looks, recoloured per person through the shirt tint and scale.
  const HUMAN_LOOKS = [
    { skin: rgb(0x8a5b3c), hair: 0x171009, hairStyle: 'short', top: rgb(0xece7dc), sleeve: 'short',
      pant: rgb(0x3f4f6b), shoe: rgb(0xe8e6e0), sole: rgb(0xd8d4cb), build: 1.02, beard: true },
    { skin: rgb(0xc58b62), hair: 0x2a1a12, hairStyle: 'long', top: rgb(0xf0eae0), sleeve: 'long',
      pant: rgb(0x6b5d52), shoe: rgb(0x53443a), sole: rgb(0x3d322c), build: 0.94, chest: true },
    { skin: rgb(0x6f4529), hair: 0x1a1310, hairStyle: 'cap', capCol: rgb(0x2b3b52), top: rgb(0xe4ded4),
      sleeve: 'long', hood: true, pant: rgb(0x3a3f45), shoe: rgb(0xd8d4cc), sole: rgb(0xbfbbb2),
      build: 1.05, bag: 'backpack' },
    { skin: rgb(0xb47a52), hair: 0x1b1410, hairStyle: 'hijab', hijabCol: rgb(0xf2ece2), top: rgb(0xdfd8cc),
      sleeve: 'long', coat: true, pant: rgb(0x2f3540), shoe: rgb(0x33302e), sole: rgb(0x242220),
      build: 0.95, bag: 'shoulder' },
    { skin: rgb(0xa9714b), hair: 0x241a14, hairStyle: 'buzz', top: rgb(0xece6da), sleeve: 'long',
      pant: rgb(0x6a6252), shoe: rgb(0x2e2a26), sole: rgb(0x201d1a), build: 0.99, phone: true },
    { skin: rgb(0xd19a73), hair: 0x3a2418, hairStyle: 'bun', top: rgb(0xf4efe6), sleeve: 'short',
      pant: rgb(0x4a5a74), shoe: rgb(0xf0eee8), sole: rgb(0xdad7cf), build: 0.92, chest: true },
    { skin: rgb(0x7c4a2c), hair: 0x120d0a, hairStyle: 'short', top: rgb(0xe8e3d8), sleeve: 'short',
      pant: rgb(0x565f6a), shoe: rgb(0x23201d), sole: rgb(0x171514), build: 1.06, beard: true,
      bag: 'shoulder' },
    { skin: rgb(0xa06442), hair: 0x1a1210, hairStyle: 'long', top: rgb(0xe0d9cd), sleeve: 'long',
      pant: rgb(0x4b4440), shoe: rgb(0x2a2320), sole: rgb(0x1d1917), build: 0.96, chest: true },
  ];

  // ---------------------------------------------------------------- behaviour
  // A short loop on the boulevard sidewalk of block (4,0) — the block the taxi
  // spawns beside — with three photo spots she stops at.
  const PATH = [
    { x: 4.1, z: -404, photo: true },
    { x: 4.1, z: -428 },
    { x: 4.1, z: -431.4, corner: true },
    { x: 26.0, z: -431.4, photo: true },
    { x: 4.1, z: -431.4, corner: true },
    { x: 4.1, z: -412 },
    { x: 4.1, z: -372, photo: true },
    { x: 4.1, z: -412 },
  ];

  const WALK = 1.25, JOG = 4.3;
  // pose   = [arm base side +1, arm base side -1, leg swing, arm swing]
  // spread = [lateral arm lift side +1, lateral arm lift side -1]
  // The +x arm (limb 3) uses the side -1 slots and carries the phone, so a
  // positive spread lifts it out from the body; the -x arm lifts with a
  // negative one.
  // elbow  = [elbow bend side +1, elbow bend side -1]
  const WALK_POSE = [0.02, 0.02, 0.55, 0.42], WALK_SPREAD = [-0.10, 0.10], WALK_ELBOW = [-0.25, -0.25];
  const PHONE_POSE = [0.16, -0.75, 0.02, 0.06], PHONE_SPREAD = [-0.22, 0.30], PHONE_ELBOW = [-0.45, -1.45];
  const SELFIE_POSE = [0.10, -0.90, 0.02, 0.05], SELFIE_SPREAD = [-0.32, 0.42], SELFIE_ELBOW = [-0.55, -1.60];
  const WAVE_POSE = [0.0, 0.0, 0.02, 0.26], WAVE_SPREAD = [-2.25, 0.18], WAVE_ELBOW = [-0.55, -0.35];
  const RUN_POSE = [0, 0, 0.85, 0.80], RUN_SPREAD = [-0.06, 0.06], RUN_ELBOW = [-1.00, -1.00];

  class Nadia {
    constructor(world) {
      this.world = world;
      this.name = 'NADIA';
      this.subtitle = 'ستريت ستايل · street style';
      this.path = PATH;
      this.wp = 0;
      this.x = PATH[0].x;
      this.z = PATH[0].z;
      this.y = world.groundHeight(this.x, this.z);
      this.h = -Math.PI / 2;
      this.phase = 0;
      this.state = 'pose';
      this.timer = 2.4;
      this.pose = SELFIE_POSE.slice();
      this.target = SELFIE_POSE.slice();
      this.spread = SELFIE_SPREAD.slice();
      this.spreadTarget = SELFIE_SPREAD.slice();
      this.elbow = SELFIE_ELBOW.slice();
      this.elbowTarget = SELFIE_ELBOW.slice();
      this.bob = 0.008;
      this.bobTarget = 0.008;
      this.cooldown = 0;
      this.noticeCD = 0;
      this.selfies = 0;
      this.speed = 0;
    }

    setPose(target, bob, spread, elbow) {
      this.target = target;
      this.bobTarget = bob;
      this.spreadTarget = spread;
      this.elbowTarget = elbow;
    }

    faceTo(tx, tz, dt, rate) {
      const want = Math.atan2(tx - this.x, tz - this.z);
      this.h = wrapAngle(this.h + wrapAngle(want - this.h) * damp(rate || 8, dt));
    }

    advance() {
      this.wp = (this.wp + 1) % this.path.length;
      return this.path[this.wp];
    }

    // Walk toward a point; returns the distance that was left before the step.
    walkTowards(dt, speed, goal) {
      const dx = goal.x - this.x, dz = goal.z - this.z, dist = Math.hypot(dx, dz);
      if (dist < 1e-4) return 0;
      const step = Math.min(dist, speed * dt);
      this.x += dx / dist * step;
      this.z += dz / dist * step;
      this.faceTo(goal.x, goal.z, dt, 7);
      this.phase += step * 4.6;
      this.speed = speed;
      return dist;
    }

    // 'F' at the kerb. Returns why it did or did not happen.
    greet(car, carSpeed) {
      const dist = Math.hypot(car.x - this.x, car.z - this.z);
      if (this.cooldown > 0) return 'busy';
      if (dist > 6.5) return 'far';
      if (carSpeed > 1.6) return 'moving';
      this.cooldown = 120;
      this.selfies++;
      this.state = 'selfie';
      this.timer = 3.0;
      return 'ok';
    }

    update(dt, car, carSpeed) {
      this.cooldown = Math.max(0, this.cooldown - dt);
      this.noticeCD = Math.max(0, this.noticeCD - dt);
      const dist = Math.hypot(car.x - this.x, car.z - this.z);
      this.speed = 0;

      // A car charging at her ends whatever she was doing.
      if (this.state !== 'flee' && this.state !== 'selfie' && dist < 7.5 && carSpeed > 8.5) {
        this.state = 'flee';
        this.timer = 2.8;
      } else if (this.state === 'stroll' && this.noticeCD <= 0 && dist > 4.5 && dist < 12 && carSpeed < 6) {
        this.state = 'notice';
        this.timer = 1.6;
        this.noticeCD = 12;
      }

      if (this.state === 'selfie') {
        this.timer -= dt;
        this.faceTo(car.x, car.z, dt, 9);
        this.setPose(SELFIE_POSE, 0.006, SELFIE_SPREAD, SELFIE_ELBOW);
        this.phase += dt * 2.2;
        if (this.timer <= 0) {
          this.state = 'stroll';
          this.advance();
        }
      } else if (this.state === 'flee') {
        this.timer -= dt;
        this.walkTowards(dt, JOG, this.path[this.wp]);
        this.setPose(RUN_POSE, 0.03, RUN_SPREAD, RUN_ELBOW);
        this.phase += dt * 3.4;
        if (this.timer <= 0) this.state = 'stroll';
      } else if (this.state === 'notice') {
        this.timer -= dt;
        this.faceTo(car.x, car.z, dt, 7);
        this.setPose(WAVE_POSE, 0.008, WAVE_SPREAD, WAVE_ELBOW);
        this.phase += dt * 5.2;
        if (this.timer <= 0) this.state = 'stroll';
      } else if (this.state === 'pose') {
        this.timer -= dt;
        this.faceTo(this.x - 9, this.z + 1.5, dt, 3.5);
        this.setPose(PHONE_POSE, 0.008, PHONE_SPREAD, PHONE_ELBOW);
        this.phase += dt * 1.6;
        if (this.timer <= 0) {
          this.advance();
          this.state = 'stroll';
        }
      } else {
        const goal = this.path[this.wp];
        const left = this.walkTowards(dt, WALK, goal);
        this.setPose(WALK_POSE, 0.02, WALK_SPREAD, WALK_ELBOW);
        if (left < 0.7) {
          if (goal.photo || goal.corner) {
            this.state = 'pose';
            this.timer = goal.photo ? 2.4 + (this.selfies % 3) * 0.4 : 1.4;
          } else {
            this.advance();
          }
        }
      }

      this.y = this.world.groundHeight(this.x, this.z);
      const k = damp(10, dt);
      for (let i = 0; i < 4; i++) this.pose[i] = lerp(this.pose[i], this.target[i], k);
      for (let i = 0; i < 2; i++) this.spread[i] = lerp(this.spread[i], this.spreadTarget[i], k);
      for (let i = 0; i < 2; i++) this.elbow[i] = lerp(this.elbow[i], this.elbowTarget[i], k);
      this.bob = lerp(this.bob, this.bobTarget, k);

      // Safety net: if she ever ends up off her loop, walk her back to it.
      const home = this.path[0];
      if (Math.hypot(this.x - home.x, this.z - home.z) > 90) {
        this.x = home.x;
        this.z = home.z;
        this.wp = 1;
        this.state = 'stroll';
      }
    }
  }

  return { stylePerson, human, HUMAN_LOOKS, Nadia, PATH, HOME: PATH[0] };
})();
