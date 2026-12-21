// Procedural piano. No samples are loaded. Every key is synthesized once, on demand.
window.makePiano = function makePiano(ctx) {
  const sr = ctx.sampleRate, TAU = 2 * Math.PI, voices = new Set(), keys = new Map();
  const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
  function random(seed) {
    return () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 2147483648 - 1;
    };
  }
  function gain(value, dest) {
    const g = ctx.createGain();
    g.gain.value = value;
    g.connect(dest);
    return g;
  }

  // One decaying, phase-continuous vibration. Solve its recurrence directly.
  // Excitations never loop, and their small tuning differences remain audible.
  function mode(d, rate, hz, amplitude, phase, life, isBoard = false) {
    if ((!isBoard && Math.abs(amplitude) < 0.0019) || hz > 0.44 * rate) return;
    const w = TAU * hz / rate, r = Math.exp(-1 / (life * rate));
    const a = 2 * r * Math.cos(w), b = r * r;
    const end = Math.min(d.length, Math.ceil(life * rate * (isBoard ? 4.5 : Math.log(1 + Math.abs(amplitude) * 2800))));
    let x = amplitude * Math.sin(phase - w) / r, y = amplitude * Math.sin(phase - 2 * w) / b;
    for (let j = 0; j < end; ++j) {
      const z = a * x - b * y;
      d[j] += z;
      y = x;
      x = z;
    }
  }
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -11;
  limiter.knee.value = 9;
  limiter.ratio.value = 10;
  limiter.attack.value = 0.003;
  limiter.release.value = 0.2;
  limiter.connect(gain(0.72, ctx.destination));
  const bus = gain(1, limiter);
  const room = ctx.createConvolver();
  room.normalize = false;
  const ir = ctx.createBuffer(2, Math.ceil(sr * 2.55), sr);
  for (let ch = 0; ch < 2; ++ch) {
    const d = ir.getChannelData(ch), rand = random(117435 + ch);
    // Short, irregular soundboard resonances share a body across all 88 keys.
    const board = random(87135);
    for (let j = 0; j < 80; ++j) {
      const f = 83 * 2 ** ((j + board() * 0.33) / 12.7);
      const life = (0.012 + 0.005 * board()) * (220 / f) ** 0.38;
      mode(d, sr, f, (0.53 + 0.18 * rand()) / (sr * life), Math.PI * board() + 0.45 * rand(), life, true);
    }
    // Lid, case, and first reflections, followed by a darker, diffuse tail.
    for (let j = 0; j < 30; ++j) {
      const t = 0.00065 + 0.00145 * j + 0.00056 * rand();
      d[Math.round(t * sr)] += Math.exp(-45 * t) * rand() * 0.21;
    }
    // A faint sympathetic response from the other string courses.
    for (let n = 39; n < 102; n++) {
      const hz = 440 * 2 ** ((n - 69) / 12);
      const life = 0.115 + 0.025 * rand();
      mode(d, sr, hz, 1.67 / (sr * life), Math.PI / 2 + 0.30 * rand(), life, true);
    }
    const decay = Math.exp(-2.5 / sr), scale = Math.sqrt(17.7 / sr);
    const low = 1 - Math.exp(-TAU * 2400 / sr), high = 1 - Math.exp(-TAU * 7600 / sr);
    let e = 1, a = 0, b = 0;
    for (let i = Math.floor(0.014 * sr); i < d.length; ++i) {
      const n = rand();
      a += low * (n - a);
      b += high * (n - b);
      d[i] += scale * e * (0.72 * a + 0.28 * b * e);
      e *= decay;
    }
  }
  room.buffer = ir;
  const roomLevel = 0.80, wet = gain(roomLevel, limiter);
  let mutedAt = null;
  room.connect(wet);
  bus.connect(room);

  // The speaking string and the extra brilliance of a hard strike use separate
  // layers. Velocity continuously blends their spectra without discrete steps.
  function buildKey(key) {
    const rand = random(492134 + key * 7831);
    const low = clamp((58 - key) / 37), high = clamp((key - 69) / 39);
    const stretch = 28 * high ** 2.4 - 19 * low ** 2.6 + 0.42 * rand();
    const f = 440 * 2 ** ((key - 69 + stretch / 100) / 12);
    const B = (0.000145 + 0.00021 * low ** 2 + 0.00022 * 2 ** ((key - 69) / 7.5)) * (1 + 0.105 * rand());
    const ring = 1.45 * (260 / f) ** 0.59 / (1 + (f / 3600) ** 1.3);
    // The string model rolls off at 6.6 kHz. The shared body and room run
    // at the device rate. Cache one pair of layers per played pitch.
    const rate = 16000;
    const core = ctx.createBuffer(1, Math.ceil(rate * Math.min(14, 7.7 * ring + 0.65)), rate);
    const edge = ctx.createBuffer(1, Math.ceil(rate * Math.min(3.6, 1.65 * ring + 0.36)), rate);
    const dry = core.getChannelData(0), bright = edge.getChannelData(0);
    const position = Math.PI / (7.8 + 2.8 * high + 0.23 * rand());
    const parts = [];
    let power = 0;
    for (let n = 1; n <= 26 + 23 * low; ++n) {
      const hz = n * f * Math.sqrt((1 + B * n * n) / (1 + B));
      if (hz > rate * 0.41) break;
      const body = (1 + 0.19 * Math.sin(hz * 0.027) + 0.16 * Math.cos(hz * 0.0157))
        / Math.sqrt(1 + (94 / hz) ** 4);
      const hammer = Math.sin(n * position) * (1 + 0.28 * rand());
      const voicing = n === 2 ? 0.71 : n === 3 ? 0.62 : n > 5 ? 1.13 : 1;
      const h = voicing * body * hammer / n ** (1.87 + 0.25 * low + 0.54 * high);
      const base = h / Math.sqrt(1 + ((hz - f) / 1360) ** 2.6) / n ** 0.14;
      const hard = h / Math.sqrt(1 + ((hz - f) / 6400) ** 3) * n ** (0.57 - low * 0.25);
      parts.push({hz, n, base, hard});
      power += base * base;
    }
    const norm = Math.sqrt(power);
    for (const {hz, n, base, hard} of parts) {
      const amp = base / norm, over = (hard - 0.8 * base) / norm;
      const life = ring * (1 + rand() * 0.18) / (n ** 0.69 * (1 + (hz / 4700) ** 1.6));
      const phase = Math.PI * rand();
      const split = hz * (0.00083 + rand() * 0.00034 + 0.000058 * n);
      const strike = 0.55 + 0.08 * rand();
      const triple = key >= 43 && n < 6;
      // Direct vibration builds quickly. The remaining strings in each
      // course drift slightly apart and carry the longer second decay.
      mode(dry, rate, hz + 0.06 * split, amp * strike, phase, life * 0.64);
      mode(dry, rate, hz, -amp * strike, phase, (0.012 + 0.009 * rand()) / Math.sqrt(n));
      for (let j = 0; j < 3; ++j) {
        const detune = 1 + (0.019 + rand() * 0.015) * (j === 0 ? -1 : 1);
        mode(bright, rate, hz * detune, hard / norm * 0.092, Math.PI * rand(), (0.061 + rand() * 0.028) / n ** 0.25);
      }
      mode(dry, rate, hz - split, amp * (1 - strike) * (triple ? 0.63 : 1), phase + rand() * 1.02, life * 1.33);
      if (triple) mode(dry, rate, hz + split, amp * (1 - strike) * 0.37, phase + rand() * 1.12, life * 1.33);
      // A harder hammer contact briefly excites much higher, stiffer modes.
      mode(bright, rate, hz + split * 0.5, over * 1.06, phase, Math.min(0.58, life * 0.37));
      mode(bright, rate, hz * (1.045 + rand() * 0.034), hard / norm * 0.29, phase, 0.012 + rand() * 0.008);
    }
    // A felt impact excites the bridge before the sustained tone emerges.
    for (let j = 0; j < 45; ++j) {
      const hz = 86 * 2 ** ((j + rand() * 0.38) / 7.5);
      mode(dry, rate, hz, 0.104 * (405 / hz) ** 0.31, Math.PI * rand(), 0.032 + 0.015 * rand());
      mode(bright, rate, hz, 0.11, Math.PI * rand(), 0.009 + 0.006 * rand());
    }
    for (let n = 0; n < 19; ++n) {
      const hz = 1100 + 200 * n + 100 * rand();
      mode(bright, rate, hz, 0.017, Math.PI * rand(), 0.077 + 0.038 * rand());
    }
    for (let n = 1; n < 7; ++n) {
      const hz = f * n * Math.sqrt(1 + B * n * n);
      mode(bright, rate, hz * 2.005, 0.09 / n ** 1.08, Math.PI * rand(), 0.17 + 0.08 * rand());
    }
    const onset = 1 / (rate * (0.008 + 0.004 * low - 0.0028 * high));
    for (const layer of [dry, bright]) {
      const fade = Math.min(Math.floor(layer.length / 3), Math.ceil(rate * 0.32));
      for (let i = 0; i < fade; ++i) layer[layer.length - 1 - i] *= i / fade;
      for (let i = 0; i * onset < 1; ++i) layer[i] *= Math.sin(i * onset * Math.PI / 2);
    }
    let smooth = 0;
    for (let i = 0; i < rate * 0.25; ++i) {
      const t = i / rate;
      const contact = (1 - Math.exp(-t * 185)) * Math.exp(-t * 26);
      const fluct = Math.sin(480 * t) + Math.sin(741 * t) + Math.sin(893 * t) + Math.sin(1241 * t);
      dry[i] += 0.109 * contact * fluct;
    }
    for (let j = 0; j < 0.072 * rate; ++j) {
      const t = j / rate, n = rand();
      smooth += 0.13 * (n - smooth);
      dry[j] += Math.min(1, t * 1400) * smooth * 1.08 * Math.exp(-87 * t);
      bright[j] += Math.min(1, t * 2500) * n * 0.096 * Math.exp(-180 * t);
    }
    return { core, edge, low, high };
  }

  // The quiet mechanical action is heard when a damper returns.
  const motion = random(19937);
  const action = ctx.createBuffer(1, Math.ceil(0.095 * sr), sr);
  {
    const d = action.getChannelData(0), cutoff = 1 - Math.exp(-TAU * 770 / sr);
    let low = 0;
    for (let i = 0; i < d.length; ++i) {
      const t = i / sr, n = motion();
      low += (n - low) * cutoff;
      d[i] = Math.min(1, t * 1600) * (1.9 * low + 0.27 * Math.sin(t * TAU * 169)) * Math.exp(-60 * t);
    }
  }
  function note(midi, velocity = 0.72, when = ctx.currentTime) {
    const key = clamp(Math.round(midi), 21, 108), v = clamp(velocity);
    if (!v || !Number.isFinite(key) || !Number.isFinite(when)) return () => {};
    if (!keys.has(key)) keys.set(key, buildKey(key));
    const {core, edge, low, high} = keys.get(key), start = Math.max(ctx.currentTime, when);
    if (mutedAt !== null) {
      wet.gain.setTargetAtTime(roomLevel, Math.max(mutedAt + 0.025, start), 0.15);
      mutedAt = null;
    }
    let oldest, count = 0;
    for (const item of voices) {
      if (item.start > start || item.end <= start) continue;
      if (item.key === key) item.damp(start, 0.052);
      else if (item.release > start) {
        ++count;
        if (!oldest || item.start < oldest.start) oldest = item;
      }
    }
    if (count >= 56) oldest.damp(start, 0.04);
    const pan = ctx.createStereoPanner();
    pan.pan.value = clamp((key - 62) * 0.009, -0.36, 0.39);
    pan.connect(bus);
    const gate = gain(1, pan);
    const level = (0.005 + 0.142 * v ** 1.48) * (1 + 0.1 * low - 0.24 * high);
    const drift = motion() * 0.4;
    function play(buffer, amount) {
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.detune.setValueAtTime(drift + 5 * v, start);
      source.detune.setTargetAtTime(drift, start + 0.001, 0.032);
      source.connect(gain(level * amount, gate));
      source.start(start);
      return source;
    }
    const body = play(core, 1), attack = play(edge, v ** 1.71 * (1 + motion() * 0.045));
    const voice = {key, start, release: Infinity, end: start + core.duration, damp};
    voices.add(voice);
    let lift;
    function damp(at, time, force = false, mechanical = false) {
      if (at >= voice.end || (!force && at >= voice.release)) return;
      if (lift) lift.stop(at);
      if (mechanical && at > start) {
        lift = ctx.createBufferSource();
        lift.buffer = action;
        lift.playbackRate.value = 1 + motion() * 0.09;
        lift.connect(gain(0.0011 + 0.0027 * v, gate));
        lift.start(at);
      }
      voice.release = Math.min(voice.release, at);
      gate.gain.cancelScheduledValues(at);
      if (at <= start) gate.gain.setValueAtTime(0, at);
      else gate.gain.setTargetAtTime(0, at, time);
      const end = at <= start ? at : at + 7 * time;
      if (end < voice.end) {
        body.stop(end);
        if (end < start + edge.duration) attack.stop(end);
        voice.end = end;
      }
    }
    body.onended = () => {
      voices.delete(voice);
      pan.disconnect();
    };
    return (at = ctx.currentTime) => {
      // The high treble has no dampers. For pedal sustain, defer this
      // callback until the pedal is released.
      if (key < 89) damp(Math.max(at, start + 0.028, ctx.currentTime), 0.064 + 0.054 * low, false, true);
    };
  }
  function stopAll() {
    const now = ctx.currentTime;
    for (const voice of voices) voice.damp(now, 0.003, true);
    wet.gain.cancelScheduledValues(now);
    wet.gain.setTargetAtTime(0, now, 0.004);
    mutedAt = now;
  }
  return {note, stopAll};
};
