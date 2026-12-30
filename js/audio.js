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
    timer: null,
  };

  const MOODS = {
    menu: { bpm: 108, root: 57, bright: 0.55 },
    monday: { bpm: 112, root: 60, bright: 0.7 },
    tuesday: { bpm: 100, root: 55, bright: 0.35 },
    wednesday: { bpm: 118, root: 62, bright: 0.8 },
    thursday: { bpm: 122, root: 59, bright: 0.75 },
    friday: { bpm: 114, root: 58, bright: 0.6 },
    win: { bpm: 116, root: 64, bright: 0.9 },
  };

  const PROG = [
    [0, 4, 7],
    [7, 11, 14],
    [9, 12, 16],
    [5, 9, 12],
  ];

  function midi(n) {
    return 440 * Math.pow(2, (n - 69) / 12);
  }

  function ensure() {
    if (AudioSys.ctx) return;
    const Ctx = global.AudioContext || global.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const master = ctx.createGain();
    const musicGain = ctx.createGain();
    const sfxGain = ctx.createGain();
    master.gain.value = AudioSys.muted ? 0 : 0.9;
    musicGain.gain.value = 0.22;
    sfxGain.gain.value = 0.55;
    musicGain.connect(master);
    sfxGain.connect(master);
    master.connect(ctx.destination);
    AudioSys.ctx = ctx;
    AudioSys.master = master;
    AudioSys.musicGain = musicGain;
    AudioSys.sfxGain = sfxGain;
  }

  function envGain(ctx, dest, t, a, d, peak) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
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
    const g = envGain(ctx, dest, t, 0.01, dur, peak);
    o.connect(g);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  function noiseBurst(t, dur, peak, hp) {
    const ctx = AudioSys.ctx;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = hp || 800;
    const g = envGain(ctx, AudioSys.sfxGain, t, 0.005, dur, peak);
    src.connect(filter);
    filter.connect(g);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  function scheduleMusic() {
    if (!AudioSys.ctx || AudioSys.muted) return;
    const ctx = AudioSys.ctx;
    const mood = MOODS[AudioSys.mood] || MOODS.menu;
    const stepDur = 60 / mood.bpm / 2;
    while (AudioSys.nextNote < ctx.currentTime + 0.18) {
      const t = AudioSys.nextNote;
      const step = AudioSys.step;
      const bar = Math.floor(step / 8) % 4;
      const chord = PROG[bar];
      const beat = step % 8;

      if (beat % 2 === 0) {
        tone(midi(mood.root - 24 + chord[0]), t, 0.18, "sine", 0.22, AudioSys.musicGain);
      }
      if (beat === 0 || beat === 4) {
        tone(90, t, 0.12, "sine", 0.28, AudioSys.musicGain, 40);
      }
      if (beat === 2 || beat === 6) {
        noiseBurstMusic(t, 0.06, 0.08);
      }
      if (beat % 2 === 1) {
        noiseBurstMusic(t, 0.03, 0.03);
      }

      const arp = chord[step % 3] + 12;
      tone(midi(mood.root + arp), t, 0.16, "triangle", 0.07 + mood.bright * 0.04, AudioSys.musicGain);

      if (beat === 0 || beat === 3 || beat === 6) {
        const lead = [0, 4, 7, 9, 7, 4, 2, 0][(step + bar) % 8];
        tone(midi(mood.root + 12 + lead), t, 0.22, "square", 0.035, AudioSys.musicGain);
      }

      if (beat === 0) {
        chord.forEach((iv) => {
          tone(midi(mood.root + iv), t, stepDur * 7, "sine", 0.03, AudioSys.musicGain);
        });
      }

      AudioSys.nextNote += stepDur;
      AudioSys.step += 1;
    }
  }

  function noiseBurstMusic(t, dur, peak) {
    const ctx = AudioSys.ctx;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 4000;
    const g = envGain(ctx, AudioSys.musicGain, t, 0.002, dur, peak);
    src.connect(filter);
    filter.connect(g);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  AudioSys.unlock = function () {
    ensure();
    if (!AudioSys.ctx) return;
    if (AudioSys.ctx.state === "suspended") AudioSys.ctx.resume();
    if (!AudioSys.started) {
      AudioSys.started = true;
      AudioSys.nextNote = AudioSys.ctx.currentTime + 0.05;
      AudioSys.timer = setInterval(scheduleMusic, 40);
    }
  };

  AudioSys.setMuted = function (muted) {
    AudioSys.muted = !!muted;
    if (AudioSys.master) AudioSys.master.gain.value = AudioSys.muted ? 0 : 0.9;
  };

  AudioSys.setMood = function (mood) {
    AudioSys.mood = mood;
  };

  AudioSys.sfx = function (name) {
    if (!AudioSys.ctx || AudioSys.muted) return;
    const t = AudioSys.ctx.currentTime;
    if (name === "tap") tone(620, t, 0.08, "triangle", 0.18, AudioSys.sfxGain, 420);
    else if (name === "bonk") {
      tone(180, t, 0.12, "square", 0.2, AudioSys.sfxGain, 90);
      noiseBurst(t, 0.08, 0.16, 400);
    } else if (name === "coin") {
      tone(880, t, 0.08, "sine", 0.16, AudioSys.sfxGain);
      tone(1320, t + 0.06, 0.12, "sine", 0.14, AudioSys.sfxGain);
    } else if (name === "swipe") {
      tone(420, t, 0.1, "sawtooth", 0.08, AudioSys.sfxGain, 180);
      noiseBurst(t, 0.08, 0.1, 1200);
    } else if (name === "good") {
      tone(523, t, 0.1, "triangle", 0.16, AudioSys.sfxGain);
      tone(784, t + 0.08, 0.14, "triangle", 0.14, AudioSys.sfxGain);
    } else if (name === "bad") {
      tone(220, t, 0.18, "sawtooth", 0.12, AudioSys.sfxGain, 110);
    } else if (name === "win") {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, t + i * 0.09, 0.18, "triangle", 0.16, AudioSys.sfxGain));
    } else if (name === "lose") {
      tone(300, t, 0.2, "sine", 0.16, AudioSys.sfxGain, 140);
      tone(180, t + 0.16, 0.28, "sine", 0.14, AudioSys.sfxGain, 80);
    } else if (name === "ability") {
      tone(400, t, 0.2, "sine", 0.14, AudioSys.sfxGain, 900);
      tone(800, t + 0.05, 0.18, "triangle", 0.1, AudioSys.sfxGain);
    } else if (name === "step") noiseBurst(t, 0.04, 0.06, 600);
    else if (name === "door") {
      tone(140, t, 0.16, "square", 0.1, AudioSys.sfxGain, 90);
      noiseBurst(t, 0.1, 0.08, 300);
    } else if (name === "combo") tone(700 + Math.random() * 200, t, 0.07, "square", 0.08, AudioSys.sfxGain);
  };

  global.AudioSys = AudioSys;
})(window);
