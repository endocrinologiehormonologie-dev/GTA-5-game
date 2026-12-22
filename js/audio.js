'use strict';
// GTA-5-style audio, built live with the Web Audio API (no audio files):
//   - engine: three RPM-banded voices (low / mid / high), each a harmonic-stack
//     wavetable through a soft-clip shaper and an RPM-tracked lowpass, with
//     mechanical noise, crossfaded by revs, dipping on gear changes
//   - skid: dual resonant squeal bands with sweeping LFOs, hard-clipped
//   - horn: brassy sustained dual tone with vibrato
//   - crash: metal-clang one-shots (inharmonic partials + sub thump + debris)
//   - checkpoint / cash / lap / ui: GTA-style UI jingles and money sounds
//   - boost, ambient: filtered-noise beds gated by gameplay state

const Sound = (() => {
  let ctx = null, master = null, muted = false, lastGear = -1, lastPaused = false;
  let driftTime = 0, driftPaid = true, driftTimer = null;
  let engine = null, skid = null, horn = null, boost = null;

  function noiseBuf(seconds) {
    const b = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }

  function shaper(amount) {
    const s = ctx.createWaveShaper(), n = 1024, curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = i / (n - 1) * 2 - 1;
      curve[i] = Math.tanh(x * amount);
    }
    s.curve = curve;
    s.oversample = '2x';
    return s;
  }

  // harmonic-stack wavetable, like a real engine firing pattern
  function engineWave(amps) {
    const n = 512, real = new Float32Array(n), imag = new Float32Array(n);
    amps.forEach((a, k) => { imag[k + 1] = a; });
    return ctx.createPeriodicWave(real, imag, { disableNormalization: false });
  }

  function filter(type, freq, q) {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    if (q) f.Q.value = q;
    return f;
  }

  function lfo(rate, depth, target) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = rate;
    g.gain.value = depth;
    o.connect(g);
    g.connect(target);
    o.start();
    return o;
  }

  // one engine band: two detuned wavetable oscillators + sub sine + noise
  function engineBand(f0, wave, noiseFreq) {
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), sub = ctx.createOscillator();
    o1.setPeriodicWave(wave);
    o2.setPeriodicWave(wave);
    o1.frequency.value = f0;
    o2.frequency.value = f0 * 1.006;
    sub.type = 'sine';
    sub.frequency.value = f0 / 2;
    const mix = ctx.createGain();
    mix.gain.value = 0.5;
    o1.connect(mix);
    o2.connect(mix);
    const subg = ctx.createGain();
    subg.gain.value = 0.5;
    sub.connect(subg);
    subg.connect(mix);
    const sh = shaper(2.2);
    const lp = filter('lowpass', 600, 1.2);
    mix.connect(sh);
    sh.connect(lp);
    const nz = ctx.createBufferSource();
    nz.buffer = noiseBuf(1.5);
    nz.loop = true;
    const nbf = filter('bandpass', noiseFreq, 1.4);
    const ng = ctx.createGain();
    ng.gain.value = 0.09;
    nz.connect(nbf);
    nbf.connect(ng);
    ng.connect(lp);
    const out = ctx.createGain();
    out.gain.value = 0;
    lp.connect(out);
    out.connect(master);
    o1.start();
    o2.start();
    sub.start();
    nz.start();
    return { o1, o2, sub, lp, out };
  }

  function buildEngine() {
    const wave = engineWave([1, 0.62, 0.48, 0.3, 0.2, 0.13, 0.08, 0.06]);
    const low = engineBand(52, wave, 500);
    const mid = engineBand(112, wave, 1400);
    const high = engineBand(178, wave, 2600);
    engine = { low, mid, high };
  }

  function buildSkid() {
    const nz = ctx.createBufferSource();
    nz.buffer = noiseBuf(2);
    nz.loop = true;
    const b1 = filter('bandpass', 2100, 8), b2 = filter('bandpass', 3200, 6);
    lfo(7.3, 300, b1.frequency);
    lfo(5.1, 380, b2.frequency);
    const sh = shaper(2.6);
    nz.connect(b1);
    nz.connect(b2);
    b1.connect(sh);
    b2.connect(sh);
    const out = ctx.createGain();
    out.gain.value = 0;
    sh.connect(out);
    out.connect(master);
    nz.start();
    skid = { out, src: nz };
  }

  function buildHorn() {
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator();
    o1.type = o2.type = 'square';
    o1.frequency.value = 415;
    o2.frequency.value = 523;
    lfo(6, 3, o1.frequency);
    lfo(6, 3, o2.frequency);
    const mix = ctx.createGain();
    mix.gain.value = 0.4;
    o1.connect(mix);
    o2.connect(mix);
    const sh = shaper(3);
    const lp = filter('lowpass', 2500);
    mix.connect(sh);
    sh.connect(lp);
    const out = ctx.createGain();
    out.gain.value = 0;
    lp.connect(out);
    out.connect(master);
    o1.start();
    o2.start();
    horn = { out };
  }

  function buildBoost() {
    const nz = ctx.createBufferSource();
    nz.buffer = noiseBuf(2);
    nz.loop = true;
    const bp = filter('bandpass', 900, 0.8);
    lfo(3.3, 200, bp.frequency);
    const rumble = filter('lowpass', 260);
    nz.connect(bp);
    nz.connect(rumble);
    const out = ctx.createGain();
    out.gain.value = 0;
    bp.connect(out);
    rumble.connect(out);
    out.connect(master);
    nz.start();
    boost = { out };
  }

  function buildAmbient() {
    const nz = ctx.createBufferSource();
    nz.buffer = noiseBuf(4);
    nz.loop = true;
    const hum = filter('lowpass', 300);
    const wind = filter('bandpass', 600, 1.5);
    lfo(0.4, 180, wind.frequency);
    const wg = ctx.createGain();
    wg.gain.value = 0.3;
    nz.connect(hum);
    nz.connect(wind);
    wind.connect(wg);
    const out = ctx.createGain();
    out.gain.value = 0.045;
    hum.connect(out);
    wg.connect(out);
    out.connect(master);
    nz.start();
  }

  function init() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 1;
    master.connect(ctx.destination);
    buildEngine();
    buildSkid();
    buildHorn();
    buildBoost();
    buildAmbient();
  }

  const ramp = (param, value, rate) => param.setTargetAtTime(value, ctx.currentTime, rate || 0.05);
  const smooth = (x, a, b) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };

  // speed in m/s, throttle -1..1, slip in m/s of sideways motion.
  function update(speed, throttle, slip, boosting, paused, honking) {
    if (!ctx) return;
    const v = Math.abs(speed);
    const gear = Math.min(5, Math.floor(v / 9));
    const rev = v / 9 - gear;
    const rpm = gear + Math.min(rev, 1.6);          // 0 .. ~6.6
    const load = 0.35 + Math.max(0, throttle) * 0.65;
    const e = engine;

    // crossfade the three engine bands by revs
    const wHigh = smooth(rpm, 2.6, 4.8);
    const wMid = smooth(rpm, 0.7, 2.4) * (1 - wHigh);
    const wLow = (1 - smooth(rpm, 0.5, 1.6)) * (1 - wHigh);
    const base = paused ? 0 : 0.05 + load * 0.045 + Math.min(v / 40, 1) * 0.012;
    ramp(e.low.out.gain, base * wLow * 1.1, 0.06);
    ramp(e.mid.out.gain, base * wMid, 0.06);
    ramp(e.high.out.gain, base * wHigh * 1.15, 0.06);

    // rev detail: pitch rises with the in-gear rev fraction, cutoff with load
    e.low.o1.frequency.value = 52 * (0.9 + Math.min(rev, 1.6) * 0.14);
    e.low.o2.frequency.value = e.low.o1.frequency.value * 1.006;
    e.mid.o1.frequency.value = 112 * (0.94 + Math.min(rev, 1.6) * 0.1 + Math.max(0, throttle) * 0.06);
    e.mid.o2.frequency.value = e.mid.o1.frequency.value * 1.006;
    e.high.o1.frequency.value = 178 * (0.92 + Math.min(rev, 1.6) * 0.16);
    e.high.o2.frequency.value = e.high.o1.frequency.value * 1.006;
    for (const b of [e.low, e.mid, e.high]) {
      ramp(b.lp.frequency, 300 + Math.max(0, throttle) * 500 + v * 12, 0.08);
    }

    // gear shift: brief throttle-off dip, like a lift between gears
    if (gear !== lastGear) {
      if (lastGear >= 0 && gear > lastGear) {
        const g = e.mid.out.gain;
        g.cancelScheduledValues(ctx.currentTime);
        g.setValueAtTime(g.value, ctx.currentTime);
        g.linearRampToValueAtTime(g.value * 0.35, ctx.currentTime + 0.05);
        g.linearRampToValueAtTime(g.value, ctx.currentTime + 0.22);
      }
      lastGear = gear;
    }

    // tyre screech: louder and faster with slip
    const skidOn = clamp((Math.abs(slip) - 3) / 14, 0, 1);
    ramp(skid.out.gain, paused ? 0 : skidOn * 0.15, 0.04);
    skid.src.playbackRate.value = 0.8 + Math.min(v / 45, 1) * 0.55;

    // horn: sustained while E is held
    ramp(horn.out.gain, !paused && honking ? 0.16 : 0, 0.015);

    // boost rush
    ramp(boost.out.gain, !paused && boosting ? 0.13 : 0, 0.08);

    // UI click on pause / resume
    if (paused !== lastPaused) {
      lastPaused = paused;
      if (!muted) ui();
    }

    // drifting pays: ka-ching shortly after a real drift ends
    if (!paused && Math.abs(slip) > 4 && v > 8) {
      driftTime += 1 / 60;
      driftPaid = false;
    } else if (driftTime > 0 && Math.abs(slip) <= 3 && !driftPaid) {
      driftPaid = true;
      const bonus = driftTime;
      driftTime = 0;
      clearTimeout(driftTimer);
      driftTimer = setTimeout(() => { if (bonus > 0.7) cash(); }, 850);
    }
  }

  // ------------------------------------------------------------ one-shots
  function ping(freq, at, dur, level, type) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(level, at + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g);
    g.connect(master);
    o.start(at);
    o.stop(at + dur + 0.05);
    return o;
  }

  function noiseBurst(at, dur, level, cutoff, q) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf(Math.max(dur, 0.1));
    const f = filter(q ? 'bandpass' : 'lowpass', cutoff, q);
    const g = ctx.createGain();
    g.gain.setValueAtTime(level, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start(at);
    src.stop(at + dur + 0.05);
  }

  function crash(strength) {
    if (!ctx || muted) return;
    const s = clamp(strength / 20, 0.15, 1);
    const t0 = ctx.currentTime;
    // sub thump with pitch drop
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(75, t0);
    o.frequency.exponentialRampToValueAtTime(34, t0 + 0.2);
    g.gain.setValueAtTime(s * 0.9, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.25);
    o.connect(g);
    g.connect(master);
    o.start(t0);
    o.stop(t0 + 0.3);
    // metal clang: inharmonic partials, randomly detuned per hit
    [186, 274, 431, 624, 905, 1287].forEach((f, i) => {
      const det = 1 + (Math.random() - 0.5) * 0.06;
      ping(f * det, t0, 0.45 + Math.random() * 0.3, s * (0.5 - i * 0.06));
    });
    // debris
    noiseBurst(t0 + 0.02, 0.3 + s * 0.25, s * 0.5, 900 + s * 900);
  }

  function chime(notes) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime;
    if (notes && notes.length >= 3) {
      // lap complete: bright fanfare with an echo tail
      [523, 659, 784, 1047].forEach((f, i) => {
        const at = t0 + i * 0.16;
        ping(f, at, i === 3 ? 0.9 : 0.25, 0.28, 'triangle');
        ping(f * 2, at, i === 3 ? 0.7 : 0.18, 0.1, 'sine');
      });
      cash(0.1);
    } else {
      // checkpoint: quick up-sweep blip
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(760, t0);
      o.frequency.exponentialRampToValueAtTime(1500, t0 + 0.06);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
      o.connect(g);
      g.connect(master);
      o.start(t0);
      o.stop(t0 + 0.25);
      ping(1320, t0 + 0.05, 0.3, 0.16);
      ping(1980, t0 + 0.05, 0.22, 0.05);
      cash(0.12);
    }
  }

  function cash(delay) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + (delay || 0);
    // register bell
    ping(1245, t0, 0.45, 0.22);
    ping(1867, t0, 0.3, 0.1);
    ping(2490, t0, 0.22, 0.05);
    // coin jingle
    for (let i = 0; i < 6; i++) {
      ping(2800 + Math.random() * 2400, t0 + 0.04 + Math.random() * 0.45, 0.09, 0.09);
    }
    noiseBurst(t0, 0.06, 0.12, 3000, 1);
  }

  function ui() {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime;
    ping(1150, t0, 0.05, 0.2);
    ping(2400, t0, 0.03, 0.08);
  }

  function setMuted(m) {
    muted = m;
    if (master) master.gain.value = m ? 0 : 1;
  }

  return { init, update, crash, chime, cash, ui, setMuted };
})();
