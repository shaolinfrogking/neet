/* Original procedural synth pop and sound effects. No sampled commercial music. */
(function (global) {
  const AudioSys = {
    ctx: null,
    master: null,
    musicGain: null,
    sfxGain: null,
    muted: false,
    started: false,
    nextNote: 0,
    step: 0,
    mood: "menu",
    pendingMood: null,
    timer: null,
    buses: null,
    activeBus: 0,
    noiseBuf: null,
    intensity: 0.25,
    calm: false,
    stealth: 0,
  };

  function midi(n) {
    return 440 * Math.pow(2, (n - 69) / 12);
  }

  // Each track is original. Hooks, bass lines and drum maps are written here
  // and do not quote any existing song.
  const TRACKS = {
    menu: {
      bpm: 112,
      root: 53,
      swing: 0,
      bright: 0.72,
      chords: [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]],
      bass: [0, null, 0, 7, 0, null, 12, 7, 0, null, 0, 7, 5, null, 7, 10],
      drums: "K.h.S.h.K.h.S.hhK.h.S.h.K.hhS.h.",
      arp: [0, 1, 2, 1, 0, 2, 1, 2],
      hook: [7, null, 9, 12, null, 9, 7, 4, 5, null, 7, 9, 7, 4, 2, null, 7, null, 9, 12, 14, 12, 9, 7, 5, 4, 2, 4, 0, null, 4, 7],
    },
    monday: {
      bpm: 104,
      root: 50,
      swing: 0.08,
      bright: 0.58,
      chords: [[0, 3, 7], [8, 12, 15], [3, 7, 10], [10, 14, 17]],
      bass: [0, null, null, 0, 7, null, 0, null, 0, null, 3, null, 7, null, 5, 3],
      drums: "K...S...K..kS.h.K...S...K.h.S..h",
      arp: [0, 2, 1, 2, 0, 1, 2, 1],
      hook: [3, null, 7, null, 10, 7, 3, null, 5, null, 3, 0, null, 3, 7, null, 8, null, 7, 3, null, 5, 7, 10, 7, null, 3, null, 0, 3, 5, null],
    },
    tuesday: {
      bpm: 98,
      root: 45,
      swing: 0.12,
      bright: 0.42,
      chords: [[0, 3, 7], [5, 8, 12], [7, 10, 14], [3, 7, 10]],
      bass: [0, null, 0, null, 3, null, 0, 7, 0, null, null, 0, 5, null, 3, null],
      drums: "K.....S...K...S.h.K.....S...K.h.S...",
      arp: [0, 1, 2, 0, 1, 2, 1, 0],
      hook: [7, null, null, 10, 7, null, 3, null, 5, 7, null, 3, null, 0, null, 3, 7, null, 10, null, 12, 10, 7, null, 5, null, 3, 5, 7, null, null, 0],
    },
    wednesday: {
      bpm: 124,
      root: 55,
      swing: 0,
      bright: 0.86,
      chords: [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]],
      bass: [0, 0, 7, null, 0, 12, 7, null, 0, 0, 7, 4, 0, null, 10, 7],
      drums: "K.h.S.hhK.h.S.h.K.hhS.h.K.h.S.hh",
      arp: [0, 1, 2, 3, 2, 1, 0, 2],
      hook: [12, 11, 12, null, 16, null, 14, 12, 11, null, 9, 11, 12, null, 7, null, 12, 14, 16, null, 19, 16, 14, 12, 11, 9, 7, 9, 11, null, 12, null],
    },
    thursday: {
      bpm: 130,
      root: 52,
      swing: 0,
      bright: 0.8,
      chords: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [9, 12, 16]],
      bass: [0, null, 0, 0, 7, null, 0, 5, 0, null, 0, 0, 9, 7, 5, 4],
      drums: "K.hKS.h.K.h.S.hhK.hKS.h.K.hhS.hK",
      arp: [0, 2, 1, 2, 0, 1, 2, 0],
      hook: [4, 7, 9, 7, 4, null, 2, 4, 7, null, 9, 11, 9, 7, 4, null, 4, 7, 9, 12, 11, 9, 7, 4, 2, 4, 7, null, 0, 2, 4, null],
    },
    friday: {
      bpm: 116,
      root: 52,
      swing: 0.04,
      bright: 0.64,
      chords: [[0, 3, 7], [8, 12, 15], [5, 8, 12], [7, 11, 14]],
      bass: [0, null, 7, null, 0, 3, null, 7, 0, null, 7, null, 5, null, 3, 2],
      drums: "K.h.S.h.K.h.S.hhK.h.S.h.K.hHS.h.",
      arp: [0, 2, 1, 2, 2, 1, 0, 1],
      hook: [7, null, 8, 7, 3, null, 0, 3, 7, null, 10, null, 8, 7, 5, null, 7, 8, 10, 12, null, 10, 8, 7, 5, null, 3, 5, 7, null, 3, null],
    },
    win: {
      bpm: 120,
      root: 57,
      swing: 0,
      bright: 0.95,
      chords: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]],
      bass: [0, null, 0, 7, 12, null, 7, 0, 0, null, 5, 7, 9, null, 7, 4],
      drums: "K.h.S.h.K.h.S.hhK.h.S.h.K.hhS.hh",
      arp: [0, 1, 2, 1, 2, 1, 0, 2],
      hook: [12, null, 16, 19, null, 16, 12, 9, 11, null, 12, 16, 14, 12, 11, null, 12, 16, 19, 21, 19, 16, 12, null, 9, 11, 12, 16, 12, null, 7, 12],
    },
    weekend: {
      bpm: 122,
      root: 48,
      swing: 0.02,
      bright: 0.84,
      chords: [[0, 3, 7], [5, 8, 12], [7, 10, 14], [3, 7, 10]],
      bass: [0, null, 0, 7, 0, 3, null, 7, 0, null, 5, null, 7, 5, 3, null],
      drums: "K.h.S.h.K.h.S.hhK.hhS.h.K.h.S.hK",
      arp: [0, 2, 1, 2, 0, 1, 2, 1],
      hook: [7, null, 10, 12, null, 10, 7, 5, 3, null, 5, 7, null, 10, 7, null, 12, 10, 7, null, 5, 7, 10, 12, 10, null, 7, 5, 3, null, 7, null],
    },
    endless: {
      bpm: 128,
      root: 50,
      swing: 0,
      bright: 0.9,
      chords: [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]],
      bass: [0, 0, null, 7, 0, null, 12, 7, 0, 4, null, 7, 9, null, 7, 5],
      drums: "K.hKS.hhK.h.S.h.K.hKS.hhK.hhS.hh",
      arp: [0, 1, 2, 1, 2, 0, 1, 2],
      hook: [4, 7, 9, null, 12, 9, 7, 4, 5, 7, 9, 12, null, 9, 7, null, 4, 7, 12, 14, 12, 9, 7, null, 5, 4, 2, 4, 7, null, 9, 12],
    },
    daily: {
      bpm: 118,
      root: 55,
      swing: 0.05,
      bright: 0.76,
      chords: [[0, 4, 7], [7, 11, 14], [4, 7, 11], [5, 9, 12]],
      bass: [0, null, 7, null, 0, 4, null, 7, 0, null, 5, 4, 0, null, 7, null],
      drums: "K.h.S.h.K..kS.h.K.h.S.hhK.h.S.h.",
      arp: [0, 1, 2, 0, 2, 1, 0, 1],
      hook: [9, null, 7, 4, null, 7, 9, 12, null, 9, 7, null, 4, 2, 4, null, 9, 12, null, 14, 12, 9, 7, 4, 7, null, 9, null, 12, 9, 7, null],
    },
    shop: {
      bpm: 108,
      root: 58,
      swing: 0.06,
      bright: 0.78,
      chords: [[0, 4, 7], [4, 7, 11], [9, 12, 16], [5, 9, 12]],
      bass: [0, null, 4, null, 0, null, 7, 4, 0, null, 4, null, 9, null, 7, 5],
      drums: "K.h.S.h.K..hS.h.K.h.S.h.K.h.S.hh",
      arp: [0, 1, 2, 1, 0, 2, 1, 0],
      hook: [9, null, 12, null, 16, 12, 9, null, 7, 9, null, 12, null, 9, 7, 4, 9, null, 12, 16, null, 19, 16, 12, 9, 7, 4, 7, 9, null, 12, null],
    },
  };

  function ensure() {
    if (AudioSys.ctx) return;
    const Ctx = global.AudioContext || global.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const master = ctx.createGain();
    const musicGain = ctx.createGain();
    const sfxGain = ctx.createGain();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.knee.value = 12;
    comp.ratio.value = 3;
    comp.attack.value = 0.01;
    comp.release.value = 0.18;
    master.gain.value = AudioSys.muted ? 0 : 0.92;
    musicGain.gain.value = 0.9;
    sfxGain.gain.value = 0.7;
    musicGain.connect(comp);
    sfxGain.connect(comp);
    comp.connect(master);
    master.connect(ctx.destination);

    const delay = ctx.createDelay(0.6);
    delay.delayTime.value = 0.27;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.22;
    const wet = ctx.createGain();
    wet.gain.value = 0.16;
    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = "lowpass";
    delayFilter.frequency.value = 2400;
    delay.connect(delayFilter);
    delayFilter.connect(feedback);
    feedback.connect(delay);
    delayFilter.connect(wet);
    wet.connect(musicGain);

    const buses = [0, 1].map(function (i) {
      const g = ctx.createGain();
      g.gain.value = i === 0 ? 1 : 0.0001;
      const dry = ctx.createGain();
      dry.gain.value = 1;
      g.connect(dry);
      dry.connect(musicGain);
      g.connect(delay);
      return g;
    });

    const noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const noise = noiseBuf.getChannelData(0);
    for (let i = 0; i < noise.length; i++) noise[i] = Math.random() * 2 - 1;

    AudioSys.ctx = ctx;
    AudioSys.master = master;
    AudioSys.musicGain = musicGain;
    AudioSys.sfxGain = sfxGain;
    AudioSys.buses = buses;
    AudioSys.noiseBuf = noiseBuf;
  }

  function envGain(ctx, dest, t, a, d, peak) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    g.connect(dest);
    return g;
  }

  function tone(freq, t, dur, type, peak, dest, slide) {
    const ctx = AudioSys.ctx;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, slide), t + dur);
    const g = envGain(ctx, dest, t, 0.008, dur, peak);
    o.connect(g);
    o.start(t);
    o.stop(t + dur + 0.04);
  }

  function noiseBurst(t, dur, peak, hp, dest) {
    const ctx = AudioSys.ctx;
    const src = ctx.createBufferSource();
    src.buffer = AudioSys.noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = hp || 800;
    const g = envGain(ctx, dest || AudioSys.sfxGain, t, 0.004, dur, peak);
    src.connect(filter);
    filter.connect(g);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  function kick(t, dest) {
    const ctx = AudioSys.ctx;
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(148, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    const g = envGain(ctx, dest, t, 0.004, 0.16, 0.42);
    o.connect(g);
    o.start(t);
    o.stop(t + 0.2);
    noiseBurst(t, 0.02, 0.08, 1800, dest);
  }

  function snare(t, dest) {
    const ctx = AudioSys.ctx;
    noiseBurst(t, 0.12, 0.16, 1400, dest);
    const o = ctx.createOscillator();
    o.type = "triangle";
    o.frequency.setValueAtTime(196, t);
    o.frequency.exponentialRampToValueAtTime(120, t + 0.08);
    const g = envGain(ctx, dest, t, 0.003, 0.09, 0.12);
    o.connect(g);
    o.start(t);
    o.stop(t + 0.12);
  }

  function hat(t, dest, open) {
    noiseBurst(t, open ? 0.12 : 0.035, open ? 0.05 : 0.035, open ? 5000 : 7000, dest);
  }

  function bassNote(freq, t, dur, dest) {
    const ctx = AudioSys.ctx;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(520, t);
    filter.frequency.exponentialRampToValueAtTime(180, t + dur);
    filter.Q.value = 2.2;
    const g = envGain(ctx, dest, t, 0.01, dur, 0.2);
    filter.connect(g);
    const saw = ctx.createOscillator();
    saw.type = "sawtooth";
    saw.frequency.value = freq;
    const sub = ctx.createOscillator();
    sub.type = "sine";
    sub.frequency.value = freq;
    const subGain = ctx.createGain();
    subGain.gain.value = 0.7;
    saw.connect(filter);
    sub.connect(subGain);
    subGain.connect(filter);
    saw.start(t);
    sub.start(t);
    saw.stop(t + dur + 0.04);
    sub.stop(t + dur + 0.04);
  }

  function leadNote(freq, t, dur, dest, bright) {
    const ctx = AudioSys.ctx;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.Q.value = 3.4;
    filter.frequency.setValueAtTime(700, t);
    filter.frequency.exponentialRampToValueAtTime(1800 + bright * 1600, t + 0.05);
    filter.frequency.exponentialRampToValueAtTime(900, t + dur);
    const g = envGain(ctx, dest, t, 0.02, dur, 0.055 + bright * 0.02);
    filter.connect(g);
    [-7, 8].forEach(function (cents) {
      const o = ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = freq;
      o.detune.value = cents;
      o.connect(filter);
      o.start(t);
      o.stop(t + dur + 0.05);
    });
  }

  function arpNote(freq, t, dest, bright) {
    const ctx = AudioSys.ctx;
    const o = ctx.createOscillator();
    o.type = "triangle";
    o.frequency.value = freq;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 1400 + bright * 1800;
    const g = envGain(ctx, dest, t, 0.006, 0.12, 0.035 + bright * 0.015);
    o.connect(filter);
    filter.connect(g);
    o.start(t);
    o.stop(t + 0.16);
  }

  function padChord(freqs, t, dur, dest) {
    const ctx = AudioSys.ctx;
    freqs.forEach(function (freq) {
      const o = ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = freq;
      o.detune.value = (Math.random() - 0.5) * 8;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 700;
      const g = envGain(ctx, dest, t, 0.08, dur, 0.018);
      o.connect(filter);
      filter.connect(g);
      o.start(t);
      o.stop(t + dur + 0.1);
    });
  }

  function currentTrack() {
    return TRACKS[AudioSys.mood] || TRACKS.menu;
  }

  function scheduleMusic() {
    if (!AudioSys.ctx || AudioSys.muted || !AudioSys.buses) return;
    const ctx = AudioSys.ctx;
    const track = currentTrack();
    const stepDur = 60 / track.bpm / 4;
    const dest = AudioSys.buses[AudioSys.activeBus];
    const loop = track.hook.length;
    while (AudioSys.nextNote < ctx.currentTime + 0.2) {
      const step = AudioSys.step % loop;
      const swing = step % 2 === 1 ? track.swing * stepDur : 0;
      const t = AudioSys.nextNote + swing;
      const bar = Math.floor(step / 8) % track.chords.length;
      const chord = track.chords[bar];
      const drum = track.drums[step % track.drums.length];

      if (drum === "K" || drum === "k") kick(t, dest);
      if (drum === "S") snare(t, dest);
      if (drum === "h") hat(t, dest, false);
      if (drum === "H") hat(t, dest, true);

      const bass = track.bass[step % track.bass.length];
      if (bass != null) bassNote(midi(track.root - 12 + bass), t, stepDur * 0.9, dest);

      const heat = AudioSys.calm ? 0.15 : Math.min(1, AudioSys.intensity + AudioSys.stealth * 0.55);
      if (AudioSys.stealth > 0.2 && step % 4 === 0) {
        tone(midi(track.root - 5), t, stepDur * 1.6, "sawtooth", 0.03 + AudioSys.stealth * 0.04, dest, midi(track.root - 8));
      }
      if (heat > 0.2 && step % 2 === 0) {
        const toneIndex = track.arp[(step / 2) % track.arp.length] % chord.length;
        arpNote(midi(track.root + 12 + chord[toneIndex]), t, dest, track.bright + heat * 0.2);
      }
      if (heat > 0.55 && step % 2 === 1) hat(t, dest, false);
      if (heat > 0.75 && step % 4 === 2) {
        arpNote(midi(track.root + 24 + chord[step % chord.length]), t, dest, 1);
      }

      const hook = track.hook[step];
      if (hook != null && heat > 0.12) leadNote(midi(track.root + 12 + hook), t, stepDur * 1.7, dest, track.bright + heat * 0.15);

      if (step % 8 === 0) {
        padChord(chord.map(function (iv) { return midi(track.root + iv); }), t, stepDur * 7.4, dest);
      }

      AudioSys.nextNote += stepDur;
      AudioSys.step += 1;
    }
  }

  function crossfadeTo(mood) {
    const ctx = AudioSys.ctx;
    const now = ctx.currentTime;
    const next = AudioSys.activeBus === 0 ? 1 : 0;
    const prevBus = AudioSys.buses[AudioSys.activeBus];
    const nextBus = AudioSys.buses[next];
    prevBus.gain.cancelScheduledValues(now);
    nextBus.gain.cancelScheduledValues(now);
    prevBus.gain.setValueAtTime(Math.max(0.0001, prevBus.gain.value), now);
    nextBus.gain.setValueAtTime(0.0001, now);
    prevBus.gain.linearRampToValueAtTime(0.0001, now + 0.85);
    nextBus.gain.linearRampToValueAtTime(1, now + 0.85);
    AudioSys.activeBus = next;
    AudioSys.mood = mood;
    AudioSys.step = 0;
    AudioSys.nextNote = now + 0.03;
  }

  AudioSys.unlock = function () {
    ensure();
    if (!AudioSys.ctx) return;
    if (AudioSys.ctx.state === "suspended") AudioSys.ctx.resume();
    if (!AudioSys.started) {
      const buf = AudioSys.ctx.createBuffer(1, 1, AudioSys.ctx.sampleRate);
      const src = AudioSys.ctx.createBufferSource();
      src.buffer = buf;
      src.connect(AudioSys.ctx.destination);
      src.start(0);
      AudioSys.started = true;
      AudioSys.nextNote = AudioSys.ctx.currentTime + 0.05;
      AudioSys.timer = setInterval(scheduleMusic, 30);
    }
  };

  AudioSys.setMuted = function (muted) {
    AudioSys.muted = !!muted;
    if (AudioSys.master) AudioSys.master.gain.value = AudioSys.muted ? 0 : 0.92;
    if (!AudioSys.muted && AudioSys.ctx) AudioSys.nextNote = AudioSys.ctx.currentTime + 0.04;
  };

  AudioSys.setIntensity = function (value) {
    AudioSys.intensity = Math.max(0, Math.min(1, value));
  };

  AudioSys.setCalm = function (calm) {
    AudioSys.calm = !!calm;
  };

  AudioSys.setStealth = function (amount) {
    AudioSys.stealth = Math.max(0, Math.min(1, amount || 0));
  };

  AudioSys.beatInfo = function () {
    const track = currentTrack();
    return {
      bpm: track.bpm,
      step: AudioSys.step,
      stepDur: 60 / track.bpm / 4,
      time: AudioSys.ctx ? AudioSys.ctx.currentTime : 0,
    };
  };

  AudioSys.setMood = function (mood) {
    const next = TRACKS[mood] ? mood : "menu";
    if (!AudioSys.started || !AudioSys.ctx) {
      AudioSys.mood = next;
      return;
    }
    if (next === AudioSys.mood) return;
    crossfadeTo(next);
  };

  AudioSys.sfx = function (name) {
    if (!AudioSys.ctx || AudioSys.muted) return;
    const t = AudioSys.ctx.currentTime;
    const dest = AudioSys.sfxGain;
    if (name === "tap") tone(620, t, 0.08, "triangle", 0.16, dest, 420);
    else if (name === "bonk") {
      tone(180, t, 0.12, "square", 0.18, dest, 90);
      noiseBurst(t, 0.08, 0.14, 400);
    } else if (name === "coin") {
      tone(880, t, 0.08, "sine", 0.14, dest);
      tone(1320, t + 0.06, 0.12, "sine", 0.12, dest);
    } else if (name === "swipe") {
      tone(420, t, 0.1, "sawtooth", 0.07, dest, 180);
      noiseBurst(t, 0.08, 0.08, 1200);
    } else if (name === "good") {
      tone(523, t, 0.1, "triangle", 0.14, dest);
      tone(784, t + 0.08, 0.14, "triangle", 0.12, dest);
    } else if (name === "bad") {
      tone(220, t, 0.18, "sawtooth", 0.1, dest, 110);
    } else if (name === "win") {
      [523, 659, 784, 1046].forEach(function (f, i) { tone(f, t + i * 0.09, 0.18, "triangle", 0.14, dest); });
    } else if (name === "lose") {
      tone(300, t, 0.2, "sine", 0.14, dest, 140);
      tone(180, t + 0.16, 0.28, "sine", 0.12, dest, 80);
    } else if (name === "ability") {
      tone(400, t, 0.2, "sine", 0.12, dest, 900);
      tone(800, t + 0.05, 0.18, "triangle", 0.09, dest);
    } else if (name === "step") noiseBurst(t, 0.04, 0.05, 600);
    else if (name === "door") {
      tone(140, t, 0.16, "square", 0.09, dest, 90);
      noiseBurst(t, 0.1, 0.07, 300);
    } else if (name === "combo") tone(700 + Math.random() * 200, t, 0.07, "square", 0.07, dest);
    else if (name === "sting") {
      leadNote(midi(72), t, 0.18, dest, 0.9);
      leadNote(midi(76), t + 0.1, 0.2, dest, 0.9);
      leadNote(midi(79), t + 0.2, 0.28, dest, 1);
      kick(t, dest);
    } else if (name === "reveal") {
      [64, 67, 71, 76, 79].forEach(function (n, i) {
        leadNote(midi(n), t + i * 0.07, 0.22, dest, 1);
      });
      snare(t + 0.28, dest);
      kick(t + 0.28, dest);
    } else if (name === "tip") {
      leadNote(midi(67), t, 0.16, dest, 0.8);
      leadNote(midi(71), t + 0.12, 0.16, dest, 0.8);
      leadNote(midi(74), t + 0.24, 0.3, dest, 0.9);
    } else if (name === "holder") {
      leadNote(midi(69), t, 0.2, dest, 0.85);
      leadNote(midi(76), t + 0.14, 0.28, dest, 0.95);
    } else if (name === "equip") {
      arpNote(midi(72), t, dest, 1);
      arpNote(midi(79), t + 0.06, dest, 1);
    }
  };

  AudioSys.trackNames = Object.keys(TRACKS);
  global.AudioSys = AudioSys;
})(window);
