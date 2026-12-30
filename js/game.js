/* NEET. Fictional NEET coins only. No wallets and no real money. */
(function () {
  const W = 390;
  const H = 844;
  const SAVE_KEY = "proofOfNapSaveV1";
  const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday"];
  const DAY_LABEL = {
    monday: "Monday",
    tuesday: "Tuesday",
    wednesday: "Wednesday",
    thursday: "Thursday",
    friday: "Friday",
  };

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");

  const state = {
    scene: "title",
    t: 0,
    last: 0,
    charId: "pip",
    dayIndex: 0,
    mode: "story",
    paused: false,
    buttons: [],
    hover: null,
    pointer: { x: 0, y: 0, down: false, id: null },
    drag: null,
    particles: [],
    floats: [],
    shake: 0,
    flash: 0,
    hitPause: 0,
    squash: 0,
    fade: 0,
    fadeDir: 0,
    pending: null,
    toast: "",
    toastT: 0,
    story: null,
    level: null,
    result: null,
    selectIndex: 0,
    shopTab: "chars",
    keys: {},
    usedDiamond: false,
    abilityCd: 0,
    abilityMax: 8,
    chartSlow: 0,
    snackFreeze: 0,
    dashIframes: 0,
  };

  const save = loadSave();

  function defaultSave() {
    return {
      coins: 20,
      selected: "pip",
      unlocked: ["pip"],
      stars: { monday: 0, tuesday: 0, wednesday: 0, thursday: 0, friday: 0 },
      best: { monday: 0, tuesday: 0, wednesday: 0, thursday: 0, friday: 0, endless: 0, daily: 0 },
      achievements: [],
      storyDone: false,
      storyDay: 0,
      cosmetics: { blanket: "classic" },
      ownedCosmetics: ["classic"],
      muted: false,
      dailyDate: "",
      dailyBest: 0,
      endlessBest: 0,
      plays: 0,
    };
  }

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return defaultSave();
      return Object.assign(defaultSave(), JSON.parse(raw));
    } catch (err) {
      return defaultSave();
    }
  }

  function persist() {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  }

  function unlockChar(id) {
    if (!save.unlocked.includes(id)) {
      save.unlocked.push(id);
      persist();
      toast(Art.charById(id).name + " joined the nap");
      AudioSys.sfx("win");
    }
  }

  function checkUnlocks() {
    if (save.stars.monday > 0 || save.coins >= 60) unlockChar("rin");
    if (save.stars.tuesday > 0 || save.coins >= 110) unlockChar("biscuit");
    if (save.stars.wednesday > 0 || save.coins >= 170) unlockChar("juno");
    if (save.stars.thursday > 0 || save.coins >= 230) unlockChar("moss");
    if (save.storyDone) unlockChar("kite");
  }

  function toast(msg) {
    state.toast = msg;
    state.toastT = 2.2;
  }

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const scale = Math.min(vw / W, vh / H);
    canvas.style.width = Math.floor(W * scale) + "px";
    canvas.style.height = Math.floor(H * scale) + "px";
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function canvasPoint(ev) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - r.left) / r.width) * W,
      y: ((ev.clientY - r.top) / r.height) * H,
    };
  }

  function hit(b, x, y) {
    return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
  }

  function addBtn(b) {
    state.buttons.push(b);
    return b;
  }

  function burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 40 + Math.random() * 140;
      state.particles.push({
        x, y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 30,
        life: 0.4 + Math.random() * 0.4,
        max: 0.8,
        color,
        r: 2 + Math.random() * 3,
      });
    }
  }

  function coinBurst(x, y, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 50 + Math.random() * 150;
      state.particles.push({
        kind: "coin",
        x, y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 50,
        life: 0.55 + Math.random() * 0.35,
        max: 0.9,
        r: 5 + Math.random() * 4,
        spin: Math.random() * 6,
      });
    }
  }

  function hitPause(n) {
    state.hitPause = Math.max(state.hitPause, n);
    state.squash = 1;
  }

  function floatText(x, y, text, color) {
    state.floats.push({ x, y, text, color, life: 0.9 });
  }

  function shake(n) {
    state.shake = Math.max(state.shake, n);
  }

  function go(scene) {
    if (state.scene === scene && state.fadeDir === 0) {
      state.buttons = [];
      return;
    }
    state.fadeDir = 1;
    state.pending = scene;
  }

  function startAudio() {
    AudioSys.unlock();
    AudioSys.setMuted(save.muted);
  }

  const STORIES = {
    intro: {
      title: "When tomorrow is Monday",
      lines: [
        "> be me",
        "> unemployed",
        "> tomorrow is Monday",
        "> snuggle back under the red blanket",
        "> the alarm can cope",
      ],
      next: "play",
    },
    afterMonday: {
      title: "Still Monday",
      lines: [
        "> alarm deleted",
        "> blanket secured",
        "> proof of no work is live",
        "> diamond hands on the duvet",
      ],
      next: "storyDay",
    },
    tuesday: {
      title: "Tuesday",
      lines: [
        "> be me at midnight",
        "> fridge humming like a tiny server",
        "> Mum is asleep",
        "> noodles to the moon",
      ],
      next: "play",
    },
    wednesday: {
      title: "Wednesday",
      lines: [
        "> phone lights up like a cursed candle",
        "> job centre ping",
        "> recruiter wants a thrilling rota",
        "> swipe the chart and stay unemployed",
      ],
      next: "play",
    },
    thursday: {
      title: "Thursday",
      lines: [
        "> doorbell about to ring",
        "> takeaway waiting outside",
        "> nobody can see me",
        "> stealth mission with chips",
      ],
      next: "play",
    },
    friday: {
      title: "Friday",
      lines: [
        "> family booked an interview",
        "> wear the shirt",
        "> hide the pyjama bottoms",
        "> leave before anyone says career",
      ],
      next: "play",
    },
    ending: {
      title: "Weekend",
      lines: [
        "> survived the week",
        "> nothing productive happened",
        "> the NEET did not rug me",
        "> proof of no work is complete",
        "> Saturday is mine",
      ],
      next: "title",
    },
  };

  function showStory(key) {
    state.story = Object.assign({ key, i: 0 }, STORIES[key]);
    go("story");
  }

  function startStoryDay(index) {
    state.mode = "story";
    state.dayIndex = index;
    const keys = ["intro", "tuesday", "wednesday", "thursday", "friday"];
    showStory(index === 0 ? "intro" : keys[index]);
  }

  function beginLevel(day, mode) {
    state.mode = mode || state.mode;
    state.dayIndex = DAYS.indexOf(day);
    state.usedDiamond = false;
    state.abilityCd = 0;
    state.chartSlow = 0;
    state.snackFreeze = 0;
    state.dashIframes = 0;
    state.level = makeLevel(day);
    AudioSys.setMood(day);
    go("play");
  }

  function rng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function todaySeed() {
    const d = new Date();
    return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  }

  function makeLevel(day) {
    const seed = state.mode === "daily" ? todaySeed() + state.dayIndex * 17 : (Math.random() * 1e9) | 0;
    const rand = rng(seed);
    if (day === "monday") return mondayLevel(rand);
    if (day === "tuesday") return tuesdayLevel(rand);
    if (day === "wednesday") return wednesdayLevel(rand);
    if (day === "thursday") return thursdayLevel(rand);
    return fridayLevel(rand);
  }

  function mondayLevel(rand) {
    const lv = {
      day: "monday",
      time: 0,
      limit: 36,
      warmth: 78,
      score: 0,
      combo: 0,
      comboT: 0,
      alarms: [],
      spawn: 0.15,
      blanket: 0.7,
      holding: false,
      event: "",
      eventT: 0,
      rand,
    };
    for (let i = 0; i < 3; i++) {
      lv.alarms.push({
        x: 50 + i * 110,
        y: 170 + (i % 2) * 40,
        vx: (i - 1) * 16,
        vy: 26 + i * 6,
        kind: i === 2 ? "gold" : "alarm",
        r: 20,
      });
    }
    return lv;
  }

  function tuesdayLevel(rand) {
    const creaks = [];
    for (let i = 0; i < 5; i++) {
      creaks.push({
        x: 40 + rand() * 240,
        y: 220 + rand() * 380,
        w: 36 + rand() * 28,
        h: 18 + rand() * 16,
      });
    }
    return {
      day: "tuesday",
      time: 0,
      limit: 42,
      noise: 8,
      score: 0,
      combo: 0,
      px: 64,
      py: 640,
      tx: 64,
      ty: 640,
      holding: false,
      open: 0,
      gotSnack: false,
      layout: {
        creaks,
        furniture: [],
        cat: { x: 200, y: 500, vx: 30 },
      },
      fridge: { x: 262, y: 168, w: 96, h: 130 },
      rand,
    };
  }

  function wednesdayLevel(rand) {
    return {
      day: "wednesday",
      time: 0,
      limit: 34,
      score: 0,
      combo: 0,
      comboT: 0,
      cards: [],
      spawn: 0.4,
      productivity: 0,
      dragX: 0,
      dragging: false,
      rand,
      hint: 0,
    };
  }

  function thursdayLevel(rand) {
    const obstacles = [];
    for (let i = 0; i < 4; i++) {
      obstacles.push({
        x: 120 + i * 48 + rand() * 16,
        kind: rand() > 0.5 ? "laundry" : "slipper",
        hit: false,
      });
    }
    return {
      day: "thursday",
      time: 0,
      limit: 28,
      score: 0,
      combo: 0,
      px: 64,
      py: 560,
      vx: 0,
      scroll: 0,
      hidden: false,
      mum: 0,
      mumLook: false,
      seen: 0,
      bagX: 318,
      got: false,
      obstacles,
      rand,
    };
  }

  function fridayLevel(rand) {
    const qs = [
      { q: "Where do you see yourself in five years?", a: ["In a nicer blanket", "On a very quiet chart", "At a desk by choice"], good: 0 },
      { q: "What is your greatest strength?", a: ["Diamond hands at nap time", "Answering emails early", "Loving Monday meetings"], good: 0 },
      { q: "Why do you want this job?", a: ["I heard there is a kettle", "I miss alarms", "I collect unpaid overtime"], good: 0 },
      { q: "Can you start on Monday?", a: ["Monday is a lifestyle", "Yes with a smile", "I already printed a badge"], good: 0 },
    ];
    return {
      day: "friday",
      time: 0,
      limit: 50,
      score: 0,
      combo: 0,
      suspicion: 12,
      escape: 0,
      qi: 0,
      qs,
      lookingDown: false,
      lookT: 2.4,
      answered: false,
      rand,
      spots: [
        { id: "window", x: 28, y: 112, w: 112, h: 88, label: "Window" },
        { id: "plant", x: 292, y: 228, w: 60, h: 56, label: "Plant" },
        { id: "tea", x: 52, y: 384, w: 76, h: 40, label: "Kettle" },
      ],
    };
  }

  const CARD_TYPES = [
    { kind: "job", title: "Job Centre", body: "Please confirm you are seeking work", keep: false, color: "#969696" },
    { kind: "recruiter", title: "Keen Recruiter", body: "Quick call about a thrilling rota", keep: false, color: "#a6a6a6" },
    { kind: "wen", title: "Group Chat", body: "Wen job though", keep: false, color: "#bcbcbc" },
    { kind: "rug", title: "Mystery DM", body: "Send coins and we will double them", keep: false, color: "#959595" },
    { kind: "meme", title: "Best Mate", body: "Look at this sleepy chart", keep: true, color: "#39FF14" },
    { kind: "pizza", title: "Deal Drop", body: "Two for one slices tonight", keep: true, color: "#c2c2c2" },
    { kind: "mum", title: "Mum", body: "Tea is on if you are awake", keep: true, color: "#bbbbbb" },
  ];

  function useAbility() {
    if (state.abilityCd > 0 || state.scene !== "play" || !state.level) return;
    const id = save.selected;
    state.abilityCd = state.abilityMax;
    AudioSys.sfx("ability");
    burst(W / 2, H - 120, "#dfdfdf", 16);
    const lv = state.level;
    if (id === "pip") {
      if (lv.day === "monday") lv.warmth = Math.min(100, lv.warmth + 22);
      if (lv.day === "tuesday") lv.noise = Math.max(0, lv.noise - 24);
      if (lv.day === "wednesday") lv.productivity = Math.max(0, lv.productivity - 18);
      if (lv.day === "thursday") lv.seen = Math.max(0, lv.seen - 1);
      if (lv.day === "friday") lv.suspicion = Math.max(0, lv.suspicion - 16);
      if (lv.alarms) lv.alarms.pop();
      floatText(W / 2, H / 2, "Cosy Pulse", "#dfdfdf");
    } else if (id === "rin") {
      state.chartSlow = 3.2;
      if (lv.day === "wednesday") lv.hint = 3;
      floatText(W / 2, H / 2, "Chart Read", "#39FF14");
    } else if (id === "biscuit") {
      state.snackFreeze = 2.8;
      if (lv.day === "tuesday") lv.noise = Math.max(0, lv.noise - 16);
      floatText(W / 2, H / 2, "Snack Power", "#c2c2c2");
    } else if (id === "juno") {
      state.dashIframes = 1.6;
      if (lv.day === "thursday") lv.vx = 260;
      floatText(W / 2, H / 2, "Slipper Dash", "#b5b5b5");
    } else if (id === "moss") {
      if (lv.day === "friday") {
        lv.suspicion = Math.max(0, lv.suspicion - 20);
        lv.lookT = 3.4;
        lv.lookingDown = true;
      } else if (lv.day === "monday") lv.warmth = Math.min(100, lv.warmth + 12);
      else if (lv.day === "tuesday") lv.noise = Math.max(0, lv.noise - 14);
      floatText(W / 2, H / 2, "Soft No", "#d5d5d5");
    } else if (id === "kite") {
      state.dashIframes = 2;
      floatText(W / 2, H / 2, "Diamond Hands", "#d0d0d0");
    }
  }

  function tryDiamond() {
    if (save.selected !== "kite" || state.usedDiamond) return false;
    state.usedDiamond = true;
    toast("Diamond hands. The nap continues");
    hitPause(0.08);
    coinBurst(W / 2, H / 2, 8);
    AudioSys.sfx("good");
    return true;
  }

  function failLevel(reason) {
    if (tryDiamond()) {
      const lv = state.level;
      if (lv.day === "monday") lv.warmth = 40;
      if (lv.day === "tuesday") lv.noise = 40;
      if (lv.day === "wednesday") lv.productivity = 40;
      if (lv.day === "thursday") {
        lv.seen = 0;
        lv.px = Math.max(70, lv.px - 40);
      }
      if (lv.day === "friday") lv.suspicion = 40;
      return;
    }
    AudioSys.sfx("lose");
    hitPause(0.1);
    shake(8);
    state.result = {
      win: false,
      day: state.level.day,
      score: Math.floor(state.level.score),
      stars: 0,
      coins: 0,
      reason,
    };
    go("result");
  }

  function winLevel() {
    const lv = state.level;
    let stars = 1;
    if (lv.day === "monday") {
      if (lv.warmth > 45) stars++;
      if (lv.warmth > 70 && lv.score > 400) stars++;
    } else if (lv.day === "tuesday") {
      if (lv.noise < 55) stars++;
      if (lv.noise < 30 && lv.time < 28) stars++;
    } else if (lv.day === "wednesday") {
      if (lv.productivity < 40) stars++;
      if (lv.combo >= 6 && lv.productivity < 25) stars++;
    } else if (lv.day === "thursday") {
      if (lv.seen === 0) stars++;
      if (lv.time < 16 && lv.seen === 0) stars++;
    } else {
      if (lv.suspicion < 50) stars++;
      if (lv.suspicion < 30 && lv.time < 36) stars++;
    }
    stars = Math.max(1, Math.min(3, stars));
    const score = Math.floor(lv.score + stars * 120 + Math.max(0, lv.limit - lv.time) * 8);
    const coins = 8 + stars * 6 + Math.floor(lv.combo || 0);
    save.coins += coins;
    save.plays += 1;
    if (state.mode === "story" || state.mode === "replay") {
      save.stars[lv.day] = Math.max(save.stars[lv.day] || 0, stars);
      save.best[lv.day] = Math.max(save.best[lv.day] || 0, score);
      if (state.mode === "story") save.storyDay = Math.max(save.storyDay, state.dayIndex + 1);
    }
    if (state.mode === "endless") {
      save.endlessBest = Math.max(save.endlessBest, score);
      save.best.endless = save.endlessBest;
    }
    if (state.mode === "daily") {
      const key = String(todaySeed());
      if (save.dailyDate !== key) {
        save.dailyDate = key;
        save.dailyBest = 0;
      }
      save.dailyBest = Math.max(save.dailyBest, score);
      save.best.daily = save.dailyBest;
    }
    if (state.mode === "story" && state.dayIndex === 4) {
      save.storyDone = true;
    }
    grantAchievements(lv, stars);
    checkUnlocks();
    persist();
    AudioSys.sfx("win");
    AudioSys.setMood("win");
    hitPause(0.08);
    coinBurst(W / 2, 280, 14);
    state.result = { win: true, day: lv.day, score, stars, coins, reason: "" };
    go("result");
  }

  function grantAchievements(lv, stars) {
    const add = (id) => {
      if (!save.achievements.includes(id)) save.achievements.push(id);
    };
    add("firstnap");
    if (lv.day === "monday") add("alarmhero");
    if (lv.day === "tuesday" && lv.noise < 30) add("silentfridge");
    if (lv.day === "wednesday") add("swiped");
    if (lv.day === "thursday") add("bagsecured");
    if (lv.day === "friday") add("ghosted");
    if (stars === 3) add("threestar");
    if ((lv.combo || 0) >= 8) add("combo");
    if (save.storyDone) add("fullweek");
    if (save.coins >= 200) add("stack");
  }

  function updateMonday(lv, dt) {
    const slow = state.chartSlow > 0 ? 0.55 : 1;
    const freeze = state.snackFreeze > 0;
    lv.time += dt;
    if (lv.comboT > 0) lv.comboT -= dt;
    else lv.combo = 0;
    if (!freeze) lv.warmth -= dt * (lv.holding ? 1.2 : 4.2) * slow;
    if (lv.holding) {
      lv.blanket = Math.min(1, lv.blanket + dt * 0.8);
      lv.warmth = Math.min(100, lv.warmth + dt * 10);
      lv.score += dt * 8;
    } else {
      lv.blanket = Math.max(0.25, lv.blanket - dt * 0.15);
    }
    if (lv.eventT > 0) lv.eventT -= dt;
    else if (lv.rand() < dt * 0.12) {
      lv.event = lv.rand() > 0.66 ? "To the moon" : lv.rand() > 0.5 ? "Diamond hands" : "Dip in the duvet";
      lv.eventT = 2.4;
    }
    lv.spawn -= dt * slow;
    if (lv.spawn <= 0 && !freeze) {
      const kind = lv.rand() > 0.86 ? "gold" : lv.rand() > 0.8 ? "rug" : "alarm";
      lv.alarms.push({
        x: 30 + lv.rand() * 330,
        y: 150 + lv.rand() * 80,
        vx: (lv.rand() - 0.5) * 30,
        vy: 28 + lv.rand() * 24 + lv.time,
        kind,
        r: 20,
      });
      lv.spawn = Math.max(0.38, 1.05 - lv.time * 0.015);
    }
    lv.alarms.forEach((a) => {
      a.x += a.vx * dt * slow;
      a.y += a.vy * dt * slow;
      if (a.x < 24 || a.x > 366) a.vx *= -1;
    });
    lv.alarms = lv.alarms.filter((a) => {
      if (a.y > 620) {
        if (state.dashIframes <= 0) {
          lv.warmth -= a.kind === "gold" ? 6 : 12;
          lv.combo = 0;
          shake(6);
          AudioSys.sfx("bad");
        }
        return false;
      }
      return true;
    });
    if (lv.warmth <= 0) failLevel("The alarm won the duvet");
    else if (lv.time >= lv.limit) {
      lv.score += lv.warmth * 4;
      winLevel();
    }
  }

  function updateTuesday(lv, dt) {
    const slow = state.chartSlow > 0 ? 0.6 : 1;
    lv.time += dt;
    const dx = lv.tx - lv.px;
    const dy = lv.ty - lv.py;
    const dist = Math.hypot(dx, dy);
    const speed = (lv.holding ? 70 : 130) * (state.snackFreeze > 0 ? 0.7 : 1);
    if (dist > 2) {
      lv.px += (dx / dist) * speed * dt;
      lv.py += (dy / dist) * speed * dt;
      if (!lv.holding && state.snackFreeze <= 0) lv.noise += dt * 7 * slow;
      if (Math.random() < dt * 4) AudioSys.sfx("step");
    }
    lv.layout.creaks.forEach((c) => {
      if (lv.px > c.x && lv.px < c.x + c.w && lv.py > c.y && lv.py < c.y + c.h) {
        if (state.snackFreeze <= 0) lv.noise += dt * 18 * slow;
      }
    });
    const cat = lv.layout.cat;
    cat.x += cat.vx * dt;
    if (cat.x < 80 || cat.x > 300) cat.vx *= -1;
    if (Math.hypot(lv.px - cat.x, lv.py - cat.y) < 22 && state.snackFreeze <= 0) {
      lv.noise += dt * 22;
    }
    const nearFridge = lv.px > lv.fridge.x - 24 && lv.px < lv.fridge.x + lv.fridge.w && lv.py > lv.fridge.y - 10 && lv.py < lv.fridge.y + lv.fridge.h + 36;
    if (nearFridge && lv.holding) {
      lv.open += dt * (save.selected === "biscuit" ? 0.7 : 0.45);
      lv.noise += dt * 4;
      if (lv.open >= 1) {
        lv.gotSnack = true;
        lv.score += 500 + Math.max(0, 100 - lv.noise) * 4;
        AudioSys.sfx("coin");
        winLevel();
        return;
      }
    } else {
      lv.open = Math.max(0, lv.open - dt * 0.3);
    }
    lv.noise = Math.max(0, lv.noise - dt * 2.5);
    lv.score += dt * 6;
    if (lv.noise >= 100) failLevel("Mum woke up and asked about careers");
    else if (lv.time >= lv.limit) failLevel("The noodles got lonely");
  }

  function updateWednesday(lv, dt) {
    const slow = state.chartSlow > 0 ? 0.55 : 1;
    lv.time += dt;
    if (lv.comboT > 0) lv.comboT -= dt;
    else lv.combo = 0;
    lv.spawn -= dt * slow;
    if (lv.spawn <= 0 && state.snackFreeze <= 0) {
      const type = CARD_TYPES[(lv.rand() * CARD_TYPES.length) | 0];
      lv.cards.push({
        type,
        x: 0,
        y: 250,
        life: 3.4,
      });
      lv.spawn = Math.max(0.55, 1.15 - lv.time * 0.012);
    }
    lv.cards.forEach((c) => {
      c.life -= dt * slow;
      if (!lv.dragging) c.x *= 0.9;
    });
    const missed = lv.cards.filter((c) => c.life <= 0);
    missed.forEach((c) => {
      if (!c.type.keep) {
        lv.productivity += 16;
        lv.combo = 0;
        AudioSys.sfx("bad");
        shake(5);
      }
    });
    lv.cards = lv.cards.filter((c) => c.life > 0 && Math.abs(c.x) < 220);
    if (lv.productivity >= 100) failLevel("Productivity got into the group chat");
    else if (lv.time >= lv.limit) {
      lv.score += Math.max(0, 100 - lv.productivity) * 5;
      winLevel();
    }
  }

  function resolveSwipe(lv, dir) {
    const card = lv.cards[0];
    if (!card) return;
    const keep = dir > 0;
    const good = keep === card.type.keep;
    if (good) {
      lv.combo += 1;
      lv.comboT = 1.6;
      lv.score += 40 + lv.combo * 12;
      AudioSys.sfx("good");
      AudioSys.sfx("swipe");
      burst(W / 2, 320, card.type.color, 10);
      floatText(W / 2, 280, lv.combo > 1 ? "Combo " + lv.combo : "Clean swipe", "#f3f3f3");
      hitPause(0.04);
    } else {
      lv.productivity += 18;
      lv.combo = 0;
      AudioSys.sfx("bad");
      shake(6);
      hitPause(0.06);
    }
    lv.cards.shift();
    lv.dragX = 0;
  }

  function updateThursday(lv, dt) {
    const slow = state.chartSlow > 0 ? 0.6 : 1;
    lv.time += dt;
    lv.mum += dt;
    lv.mumLook = Math.sin(lv.mum * 1.3) > 0.25;
    const moving = !lv.hidden;
    if (moving) {
      lv.vx = Math.min(180, lv.vx + 220 * dt);
      lv.px += lv.vx * dt * slow;
      lv.scroll = Math.max(0, lv.px - 90);
    } else {
      lv.vx *= 0.8;
    }
    lv.obstacles.forEach((o) => {
      if (!o.hit && Math.abs(o.x - lv.px) < 24 && !lv.hidden && state.dashIframes <= 0) {
        o.hit = true;
        lv.vx = 40;
        lv.score = Math.max(0, lv.score - 20);
        shake(5);
        AudioSys.sfx("bad");
      }
    });
    if (lv.mumLook && !lv.hidden && state.dashIframes <= 0 && state.snackFreeze <= 0) {
      lv.seen += dt * 0.8;
      if (lv.seen > 2.2) failLevel("Mum spotted the takeaway dash");
    }
    lv.score += dt * 10;
    if (lv.px >= lv.bagX) {
      lv.got = true;
      lv.score += 400;
      AudioSys.sfx("coin");
      winLevel();
    } else if (lv.time >= lv.limit) failLevel("The driver left with the chips");
  }

  function updateFriday(lv, dt) {
    lv.time += dt;
    lv.lookT -= dt * (state.chartSlow > 0 ? 0.6 : 1);
    if (lv.lookT <= 0) {
      lv.lookingDown = !lv.lookingDown;
      lv.lookT = lv.lookingDown ? 2.2 + (save.selected === "moss" ? 0.8 : 0) : 2.6;
    }
    if (!lv.lookingDown && state.snackFreeze <= 0) lv.suspicion += dt * 1.4;
    else lv.suspicion = Math.max(0, lv.suspicion - dt * 0.6);
    if (lv.suspicion >= 100) failLevel("The interview became a career");
    else if (lv.escape >= 100) {
      lv.score += 500;
      winLevel();
    } else if (lv.time >= lv.limit) failLevel("They offered you a start date");
  }

  function updateLevel(dt) {
    const lv = state.level;
    if (!lv) return;
    if (state.abilityCd > 0) state.abilityCd -= dt;
    if (state.chartSlow > 0) state.chartSlow -= dt;
    if (state.snackFreeze > 0) state.snackFreeze -= dt;
    if (state.dashIframes > 0) state.dashIframes -= dt;
    if (lv.day === "monday") updateMonday(lv, dt);
    else if (lv.day === "tuesday") updateTuesday(lv, dt);
    else if (lv.day === "wednesday") updateWednesday(lv, dt);
    else if (lv.day === "thursday") updateThursday(lv, dt);
    else updateFriday(lv, dt);
  }

  function drawHud() {
    Art.panel(ctx, 12, 12, 366, 52, "rgba(15,15,15,0.72)");
    Art.text(ctx, DAY_LABEL[state.level.day], 28, 38, "700 18px Fredoka, sans-serif", "#f5f5f5");
    Art.coin(ctx, 168, 38, 10, state.t, true);
    Art.text(ctx, String(save.coins), 184, 38, "700 16px Nunito, sans-serif", "#dfdfdf");
    Art.text(ctx, String(Math.floor(state.level.score)), 250, 38, "700 16px Nunito, sans-serif", "#f5f5f5");
    addBtn({ x: 330, y: 20, w: 38, h: 36, label: save.muted ? "Off" : "On", action: "mute", fill: "#313131", font: "700 12px Nunito, sans-serif" });
  }

  function drawAbility() {
    const ch = Art.charById(save.selected);
    const ready = state.abilityCd <= 0;
    addBtn({
      x: 268, y: 768, w: 108, h: 56,
      label: ready ? ch.perk : Math.ceil(state.abilityCd) + "s",
      action: "ability",
      fill: ready ? "#2E7D32" : "#2a2a2a",
      font: "700 14px Fredoka, sans-serif",
    });
  }

  function drawMonday() {
    const lv = state.level;
    Art.mondayRoom(ctx, W, H, state.t, lv.warmth);
    const blanketColor = save.cosmetics.blanket === "galaxy" ? "#1f3d24" : save.cosmetics.blanket === "pizza" ? "#6a6a6a" : "#292929";
    Art.drawSleeper(ctx, save.selected, 196, 600, 1.18, state.t, blanketColor, lv.holding ? "bliss" : "sleep");
    lv.alarms.forEach((a) => Art.drawAlarm(ctx, a, state.t));
    Art.panel(ctx, 16, 74, 358, 28, "rgba(15,15,15,0.55)");
    Art.fillRound(ctx, 24, 82, 250, 12, 6, "#292929");
    Art.fillRound(ctx, 24, 82, 250 * (lv.warmth / 100), 12, 6, lv.warmth > 35 ? "#a9a9a9" : "#808080");
    Art.text(ctx, "Warmth", 286, 88, "700 13px Nunito, sans-serif", "#f5f5f5");
    if (lv.eventT > 0) {
      Art.panel(ctx, 70, 120, 250, 36, "rgba(24,24,24,0.8)");
      Art.text(ctx, lv.event, 195, 138, "700 14px Fredoka, sans-serif", "#dfdfdf", "center");
    }
    Art.text(ctx, "Tap alarms and hold the blanket", 195, 730, "700 14px Nunito, sans-serif", "#f5f5f5", "center");
    drawHud();
    drawAbility();
  }

  function drawTuesday() {
    const lv = state.level;
    Art.tuesdayHouse(ctx, W, H, lv.layout, state.t, { x: lv.px, y: lv.py, r: 150 });
    Art.drawChar(ctx, save.selected, lv.px, lv.py - 28, 1.05, lv.holding ? "sneak" : "idle", state.t, { expr: lv.holding ? "smug" : "idle", coin: true, squash: state.squash });
    if (lv.open > 0) {
      Art.text(ctx, "Opening", lv.fridge.x + 20, lv.fridge.y - 8, "700 12px Nunito, sans-serif", "#ececec");
    }
    Art.panel(ctx, 16, 74, 250, 28, "rgba(11,11,11,0.7)");
    Art.fillRound(ctx, 24, 82, 234, 12, 6, "#2c2c2c");
    Art.fillRound(ctx, 24, 82, 234 * (lv.noise / 100), 12, 6, lv.noise > 70 ? "#969696" : "#c2c2c2");
    Art.text(ctx, "Noise", 280, 88, "700 14px Nunito, sans-serif", "#e5e5e5");
    Art.text(ctx, "Drag to sneak. Hold at the fridge", 195, 730, "700 14px Nunito, sans-serif", "#e5e5e5", "center");
    drawHud();
    drawAbility();
  }

  function drawWednesday() {
    const lv = state.level;
    Art.wednesdayRoom(ctx, W, H, state.t);
    Art.drawChar(ctx, save.selected, 58, 700, 1.15, "phone", state.t, { expr: "smug", coin: true, squash: state.squash });
    const card = lv.cards[0];
    if (card) {
      const x = lv.dragging ? lv.dragX : card.x;
      ctx.save();
      ctx.translate(x, 0);
      Art.panel(ctx, 68, 268, 254, 168, "rgba(17,17,17,0.94)");
      Art.fillRound(ctx, 84, 284, 222, 8, 4, card.type.color);
      Art.text(ctx, card.type.title, 195, 322, "700 22px Fredoka, sans-serif", "#f5f5f5", "center");
      Art.wrap(ctx, card.type.body, 195, 348, 210, 20, "700 15px Nunito, sans-serif", "#e3e3e3", "center");
      const hint = lv.hint > 0 || (save.selected === "rin" && state.chartSlow > 0);
      Art.text(ctx, hint ? (card.type.keep ? "Swipe right to keep" : "Swipe left to bin") : "Left bin    Right keep", 195, 408, "700 13px Nunito, sans-serif", "#d7d7d7", "center");
      ctx.restore();
    } else {
      Art.text(ctx, "Waiting for the next ping", 195, 330, "700 16px Nunito, sans-serif", "#d9d9d9", "center");
    }
    Art.panel(ctx, 16, 74, 250, 28, "rgba(10,10,10,0.7)");
    Art.fillRound(ctx, 24, 82, 234, 12, 6, "#282828");
    Art.fillRound(ctx, 24, 82, 234 * (lv.productivity / 100), 12, 6, "#9d9d9d");
    Art.text(ctx, "Jobs", 280, 88, "700 14px Nunito, sans-serif", "#e3e3e3");
    drawHud();
    drawAbility();
  }

  function drawThursday() {
    const lv = state.level;
    Art.thursdayHall(ctx, W, H, state.t, lv.scroll);
    lv.obstacles.forEach((o) => {
      const x = o.x;
      if (o.kind === "laundry") {
        Art.fillRound(ctx, x, 548, 34, 26, 8, "#eeeeee");
        Art.ellipse(ctx, x + 16, 548, 14, 6, "#d9d9d9");
      } else {
        Art.fillRound(ctx, x, 562, 26, 12, 6, "#848484");
      }
    });
    Art.drawDoor(ctx, 292, 358, lv.px > lv.bagX - 40);
    Art.drawBag(ctx, 300, 500, state.t);
    if (lv.mumLook) Art.drawMum(ctx, 230, 470, 0.95, state.t, "alert");
    if (lv.hidden) Art.fillRound(ctx, 28, 500, 78, 70, 10, "rgba(229,229,229,0.92)");
    Art.drawChar(ctx, save.selected, lv.px, lv.hidden ? 575 : 530, 1.2, lv.hidden ? "sneak" : "run", state.t, { expr: lv.mumLook && !lv.hidden ? "panic" : "smug", coin: true, squash: state.squash });
    Art.text(ctx, lv.mumLook ? "Mum is looking. Hold to hide" : "Tap to dash. Hold to hide", 195, 730, "700 14px Nunito, sans-serif", "#f5f5f5", "center");
    Art.text(ctx, "Seen " + lv.seen.toFixed(1), 24, 88, "700 14px Nunito, sans-serif", "#f5f5f5");
    drawHud();
    drawAbility();
  }

  function drawFriday() {
    const lv = state.level;
    Art.fridayOffice(ctx, W, H, state.t);
    Art.drawInterviewer(ctx, 268, 455, 1.15, state.t, !lv.lookingDown);
    Art.text(ctx, lv.lookingDown ? "They are reading notes" : "They are watching", 268, 400, "700 12px Nunito, sans-serif", "#323232", "center");
    Art.drawChar(ctx, save.selected, 118, 500, 1.25, "idle", state.t, { expr: lv.suspicion > 60 ? "panic" : "smug", coin: true, squash: state.squash });
    lv.spots.forEach((s) => {
      if (!lv.lookingDown) return;
      Art.fillRound(ctx, s.x, s.y, s.w, s.h, 8, "rgba(219,219,219,0.42)");
      Art.text(ctx, s.label, s.x + s.w / 2, s.y + s.h + 12, "700 12px Nunito, sans-serif", "#323232", "center");
    });
    const q = lv.qs[lv.qi % lv.qs.length];
    Art.panel(ctx, 16, 612, 250, 150, "rgba(23,23,23,0.88)");
    Art.wrap(ctx, q.q, 141, 622, 226, 16, "700 13px Nunito, sans-serif", "#f5f5f5", "center");
    q.a.forEach((ans, i) => {
      addBtn({
        x: 28,
        y: 658 + i * 32,
        w: 226,
        h: 28,
        label: ans,
        action: "answer",
        index: i,
        fill: "#4c4c4c",
        font: "700 12px Nunito, sans-serif",
      });
    });
    Art.panel(ctx, 16, 74, 250, 28, "rgba(16,16,16,0.55)");
    Art.fillRound(ctx, 24, 82, 110, 12, 6, "#333333");
    Art.fillRound(ctx, 24, 82, 110 * (lv.suspicion / 100), 12, 6, "#969696");
    Art.fillRound(ctx, 146, 82, 110, 12, 6, "#333333");
    Art.fillRound(ctx, 146, 82, 110 * (lv.escape / 100), 12, 6, "#39FF14");
    drawHud();
    drawAbility();
  }

  function drawTitle() {
    ctx.fillStyle = "#040404";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(255,255,255,0.03)";
    for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);
    const bob = Math.sin(state.t * 1.6) * 2;
    Art.wordmark(ctx, "NEET", 195, 168 + bob, 78);
    Art.text(ctx, "Not in Employment, Education, or Training", 195, 236, "italic 13px 'Space Mono', monospace", "#d0d0d0", "center");
    Art.text(ctx, "> when tomorrow is Monday", 195, 286, "400 14px 'Space Mono', monospace", "#39FF14", "center");
    Art.text(ctx, "> but you are unemployed", 195, 308, "400 14px 'Space Mono', monospace", "#39FF14", "center");
    Art.text(ctx, "a fan game inspired by NEET culture", 195, 352, "italic 12px 'Space Mono', monospace", "#9a9a9a", "center");
    Art.text(ctx, "Fictional coins. No wallets and no real money.", 195, 378, "400 11px 'Space Mono', monospace", "#8a8a8a", "center");
    Art.text(ctx, "Not official and not endorsed by any project.", 195, 396, "400 11px 'Space Mono', monospace", "#8a8a8a", "center");
    addBtn({ x: 70, y: 470, w: 250, h: 52, label: save.storyDay > 0 && !save.storyDone ? "Continue" : "Start the week", action: "play", fill: "#2E7D32" });
    addBtn({ x: 70, y: 536, w: 250, h: 46, label: "Characters", action: "select", fill: "#1e1e1e" });
    addBtn({ x: 70, y: 596, w: 120, h: 42, label: "Shop", action: "shop", fill: "#1e1e1e" });
    addBtn({ x: 200, y: 596, w: 120, h: 42, label: "Awards", action: "awards", fill: "#1e1e1e" });
    if (save.storyDone) {
      addBtn({ x: 70, y: 652, w: 120, h: 42, label: "Endless", action: "endless", fill: "#1a3d1c" });
      addBtn({ x: 200, y: 652, w: 120, h: 42, label: "Daily", action: "daily", fill: "#1a3d1c" });
    } else {
      addBtn({ x: 70, y: 652, w: 250, h: 42, label: "Replay a day", action: "replaymenu", fill: "#1a3d1c" });
    }
    addBtn({ x: 330, y: 20, w: 44, h: 36, label: save.muted ? "Off" : "On", action: "mute", fill: "#1e1e1e", font: "700 12px Nunito, sans-serif" });
    Art.coin(ctx, 28, 36, 12, state.t, true);
    Art.text(ctx, String(save.coins), 46, 36, "700 16px Nunito, sans-serif", "#39FF14");
  }

  function drawSelect() {
    ctx.fillStyle = Art.grad(ctx, 0, 0, 0, H, [
      [0, "#2c2c2c"],
      [0.55, "#171717"],
      [1, "#0e0e0e"],
    ]);
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = Art.radial(ctx, 195, 250, 180, [[0, "rgba(205,205,205,0.2)"], [1, "rgba(205,205,205,0)"]]);
    ctx.fillRect(0, 70, W, 360);
    for (let i = 0; i < 7; i++) {
      Art.ellipse(ctx, 36 + i * 52, 78 + Math.sin(state.t * 2 + i) * 3, 5, 5, i % 2 ? "#b1b1b1" : "#dfdfdf");
    }
    Art.text(ctx, "Choose your napper", 195, 48, "700 28px Fredoka, sans-serif", "#f5f5f5", "center");
    const ch = Art.CHARS[state.selectIndex];
    const locked = !save.unlocked.includes(ch.id);
    Art.panel(ctx, 24, 78, 342, 530, "rgba(22,22,22,0.9)");
    ctx.fillStyle = Art.radial(ctx, 195, 250, 150, [[0, "rgba(215,215,215,0.22)"], [1, "rgba(215,215,215,0)"]]);
    ctx.fillRect(40, 90, 310, 280);
    ctx.save();
    if (locked) ctx.globalAlpha = 0.42;
    Art.drawChar(ctx, ch.id, 195, 228, 1.95, "idle", state.t, { expr: "smug", coin: true });
    ctx.restore();
    Art.text(ctx, ch.name, 195, 430, "700 32px Fredoka, sans-serif", "#f5f5f5", "center");
    Art.text(ctx, ch.title, 195, 462, "700 16px Nunito, sans-serif", "#e4e4e4", "center");
    Art.wrap(ctx, ch.blurb, 195, 484, 300, 20, "700 14px Nunito, sans-serif", "#e3e3e3", "center");
    Art.text(ctx, ch.perk, 195, 540, "700 18px Fredoka, sans-serif", "#39FF14", "center");
    Art.wrap(ctx, locked ? ch.unlock : ch.perkText, 195, 564, 300, 18, "700 13px Nunito, sans-serif", "#dddddd", "center");
    addBtn({ x: 24, y: 620, w: 70, h: 48, label: "Prev", action: "prev", fill: "#353535" });
    addBtn({ x: 296, y: 620, w: 70, h: 48, label: "Next", action: "next", fill: "#353535" });
    if (!locked) addBtn({ x: 110, y: 620, w: 170, h: 48, label: save.selected === ch.id ? "Selected" : "Pick", action: "pick" });
    else addBtn({ x: 110, y: 620, w: 170, h: 48, label: "Locked", action: "noop", fill: "#343434" });
    addBtn({ x: 70, y: 688, w: 250, h: 44, label: "Back", action: "title", fill: "#5d5d5d" });
    Art.CHARS.forEach((c, i) => {
      const x = 28 + i * 58;
      ctx.globalAlpha = save.unlocked.includes(c.id) ? 1 : 0.38;
      Art.drawChar(ctx, c.id, x + 20, 752, 0.62, "idle", state.t, { expr: "smug" });
      ctx.globalAlpha = 1;
      if (i === state.selectIndex) {
        ctx.strokeStyle = "#dfdfdf";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x + 20, 768, 24, 0, Math.PI * 2);
        ctx.stroke();
      }
    });
  }

  function drawStory() {
    const s = state.story;
    Art.mondayRoom(ctx, W, H, state.t, 80);
    ctx.fillStyle = "rgba(11,11,11,0.28)";
    ctx.fillRect(0, 0, W, H);
    Art.drawSleeper(ctx, save.selected, 196, 430, 1.15, state.t, "#292929", "bliss");
    Art.panel(ctx, 24, 548, 342, 220, "rgba(15,15,15,0.92)");
    Art.text(ctx, s.title, 195, 576, "700 20px Fredoka, sans-serif", "#dfdfdf", "center");
    s.lines.slice(0, s.i + 1).forEach((line, i) => {
      Art.text(ctx, line, 48, 608 + i * 22, "700 16px Nunito, sans-serif", i === s.i ? "#39FF14" : "#39FF14", "left");
    });
    addBtn({ x: 90, y: 700, w: 210, h: 44, label: s.i < s.lines.length - 1 ? "Next" : "Go", action: "storynext" });
  }

  function drawResult() {
    const r = state.result;
    ctx.fillStyle = r.win ? "#202020" : "#131313";
    ctx.fillRect(0, 0, W, H);
    Art.drawChar(ctx, save.selected, 195, 268, 2.05, r.win ? "cheer" : "idle", state.t, { expr: r.win ? "smug" : "panic", coin: true });
    Art.text(ctx, r.win ? "To the moon" : "Paper hands", 195, 400, "700 32px Fredoka, sans-serif", "#f5f5f5", "center");
    if (r.win) Art.text(ctx, "Proof of no work", 195, 432, "700 16px Nunito, sans-serif", "#39FF14", "center");
    if (!r.win) Art.wrap(ctx, r.reason, 195, 436, 300, 20, "700 15px Nunito, sans-serif", "#d7d7d7", "center");
    Art.text(ctx, "Score " + r.score, 195, 480, "700 18px Nunito, sans-serif", "#dfdfdf", "center");
    if (r.win) {
      for (let i = 0; i < 3; i++) {
        Art.star(ctx, 155 + i * 40, 520, 14, i < r.stars);
      }
      Art.text(ctx, "NEET +" + r.coins, 195, 560, "700 16px Nunito, sans-serif", "#39FF14", "center");
    }
    addBtn({ x: 70, y: 600, w: 250, h: 50, label: "Play again", action: "again" });
    if (r.win && (state.mode === "story" || state.mode === "replay")) addBtn({ x: 70, y: 662, w: 250, h: 48, label: state.dayIndex >= 4 ? "See the ending" : "Next day", action: "nextday", fill: "#595959" });
    addBtn({ x: 70, y: 724, w: 250, h: 44, label: "Title", action: "title", fill: "#5d5d5d" });
  }

  function drawShop() {
    ctx.fillStyle = "#161616";
    ctx.fillRect(0, 0, W, H);
    Art.text(ctx, "NEET shop", 195, 48, "700 30px Fredoka, sans-serif", "#f2f2f2", "center");
    Art.coin(ctx, 160, 86, 12, state.t, true);
    Art.text(ctx, String(save.coins), 180, 86, "700 16px Nunito, sans-serif", "#dfdfdf");
    const items = [
      { id: "classic", name: "Classic charcoal", cost: 0 },
      { id: "galaxy", name: "Green hour duvet", cost: 40 },
      { id: "pizza", name: "Office grey blanket", cost: 70 },
    ];
    items.forEach((it, i) => {
      const y = 130 + i * 110;
      Art.panel(ctx, 30, y, 330, 96);
      Art.text(ctx, it.name, 50, y + 36, "700 20px Fredoka, sans-serif", "#f5f5f5");
      const owned = save.ownedCosmetics.includes(it.id);
      Art.text(ctx, owned ? "Owned" : it.cost + " coins", 50, y + 64, "700 14px Nunito, sans-serif", "#dfdfdf");
      addBtn({
        x: 230, y: y + 26, w: 110, h: 44,
        label: save.cosmetics.blanket === it.id ? "On" : owned ? "Wear" : "Buy",
        action: "buy",
        item: it,
        fill: "#595959",
      });
    });
    addBtn({ x: 70, y: 740, w: 250, h: 48, label: "Back", action: "title", fill: "#5d5d5d" });
  }

  function drawAwards() {
    ctx.fillStyle = "#131313";
    ctx.fillRect(0, 0, W, H);
    Art.text(ctx, "Awards", 195, 48, "700 30px Fredoka, sans-serif", "#f5f5f5", "center");
    const list = [
      ["firstnap", "First heroic nap"],
      ["alarmhero", "Beat the Monday alarm"],
      ["silentfridge", "Silent noodle raid"],
      ["swiped", "Inbox dodger"],
      ["bagsecured", "Takeaway secured"],
      ["ghosted", "Interview ghost"],
      ["threestar", "Three star day"],
      ["combo", "Combo napper"],
      ["fullweek", "Proof of no work"],
      ["stack", "Coin stack"],
    ];
    list.forEach((row, i) => {
      const y = 90 + i * 52;
      const got = save.achievements.includes(row[0]);
      Art.panel(ctx, 28, y, 334, 44, got ? "rgba(58,58,58,0.9)" : "rgba(27,27,27,0.9)");
      Art.text(ctx, row[1], 48, y + 22, "700 15px Nunito, sans-serif", got ? "#39FF14" : "#848484");
    });
    addBtn({ x: 70, y: 760, w: 250, h: 48, label: "Back", action: "title", fill: "#5d5d5d" });
  }

  function draw() {
    state.buttons = [];
    ctx.save();
    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    }
    if (state.scene === "title") drawTitle();
    else if (state.scene === "select") drawSelect();
    else if (state.scene === "story") drawStory();
    else if (state.scene === "result") drawResult();
    else if (state.scene === "shop") drawShop();
    else if (state.scene === "awards") drawAwards();
    else if (state.scene === "play") {
      const d = state.level.day;
      if (d === "monday") drawMonday();
      else if (d === "tuesday") drawTuesday();
      else if (d === "wednesday") drawWednesday();
      else if (d === "thursday") drawThursday();
      else drawFriday();
    }
    state.buttons.forEach((b) => {
      if (b.w > 0) Art.button(ctx, b, state.hover === b);
    });
    state.particles.forEach((p) => {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      if (p.kind === "coin") {
        Art.coin(ctx, p.x, p.y, p.r, (p.spin || 0) + state.t);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    });
    state.floats.forEach((f) => {
      ctx.globalAlpha = Math.max(0, f.life);
      Art.text(ctx, f.text, f.x, f.y, "700 18px Fredoka, sans-serif", f.color, "center");
      ctx.globalAlpha = 1;
    });
    if (state.toastT > 0) {
      Art.panel(ctx, 40, 100, 310, 40, "rgba(15,15,15,0.9)");
      Art.text(ctx, state.toast, 195, 120, "700 14px Nunito, sans-serif", "#f5f5f5", "center");
    }
    Art.grain(ctx, W, H, 0.05);
    Art.vignette(ctx, W, H, "rgba(6,6,6,0.35)");
    if (state.fade > 0) {
      ctx.fillStyle = "rgba(8,8,8," + state.fade + ")";
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }

  function onAction(b) {
    startAudio();
    AudioSys.sfx("tap");
    if (b.action === "mute") {
      save.muted = !save.muted;
      AudioSys.setMuted(save.muted);
      persist();
    } else if (b.action === "play") {
      if (save.storyDone) startStoryDay(0);
      else startStoryDay(Math.min(save.storyDay, 4));
    } else if (b.action === "select") {
      state.selectIndex = Math.max(0, Art.CHARS.findIndex((c) => c.id === save.selected));
      go("select");
    } else if (b.action === "shop") go("shop");
    else if (b.action === "awards") go("awards");
    else if (b.action === "title") {
      AudioSys.setMood("menu");
      go("title");
    } else if (b.action === "prev") state.selectIndex = (state.selectIndex + Art.CHARS.length - 1) % Art.CHARS.length;
    else if (b.action === "next") state.selectIndex = (state.selectIndex + 1) % Art.CHARS.length;
    else if (b.action === "pick") {
      const ch = Art.CHARS[state.selectIndex];
      if (save.unlocked.includes(ch.id)) {
        save.selected = ch.id;
        persist();
        toast(ch.name + " is ready to nap");
      }
    } else if (b.action === "storynext") {
      const s = state.story;
      if (s.i < s.lines.length - 1) s.i += 1;
      else if (s.next === "play") beginLevel(DAYS[state.dayIndex], state.mode);
      else if (s.next === "title") go("title");
      else if (s.next === "storyDay") {
        if (state.dayIndex >= 4) showStory("ending");
        else startStoryDay(state.dayIndex + 1);
      }
    } else if (b.action === "again") beginLevel(state.result.day, state.mode === "story" ? "replay" : state.mode);
    else if (b.action === "nextday") {
      if (state.dayIndex >= 4) showStory("ending");
      else startStoryDay(state.dayIndex + 1);
    } else if (b.action === "ability") useAbility();
    else if (b.action === "endless") {
      state.mode = "endless";
      state.dayIndex = (Math.random() * 5) | 0;
      beginLevel(DAYS[state.dayIndex], "endless");
    } else if (b.action === "daily") {
      state.mode = "daily";
      state.dayIndex = todaySeed() % 5;
      beginLevel(DAYS[state.dayIndex], "daily");
    } else if (b.action === "replaymenu") {
      state.mode = "replay";
      state.dayIndex = 0;
      beginLevel("monday", "replay");
    } else if (b.action === "buy") {
      const it = b.item;
      if (save.ownedCosmetics.includes(it.id)) {
        save.cosmetics.blanket = it.id;
        persist();
      } else if (save.coins >= it.cost) {
        save.coins -= it.cost;
        save.ownedCosmetics.push(it.id);
        save.cosmetics.blanket = it.id;
        persist();
        AudioSys.sfx("coin");
      } else toast("Not enough NEET");
    } else if (b.action === "answer") {
      const lv = state.level;
      const q = lv.qs[lv.qi % lv.qs.length];
      if (b.index === q.good || (save.selected === "moss" && b.index === 1 && lv.rand() > 0.4)) {
        lv.score += 60;
        lv.suspicion = Math.max(0, lv.suspicion - 6);
        lv.escape += 8;
        AudioSys.sfx("good");
      } else {
        lv.suspicion += 14;
        AudioSys.sfx("bad");
      }
      lv.qi += 1;
    }
  }

  function pointerDown(p) {
    startAudio();
    state.pointer.down = true;
    state.pointer.x = p.x;
    state.pointer.y = p.y;
    const btn = [...state.buttons].reverse().find((b) => b.w > 0 && hit(b, p.x, p.y));
    if (btn) {
      onAction(btn);
      return;
    }
    if (state.scene !== "play" || !state.level) return;
    const lv = state.level;
    if (lv.day === "monday") {
      const alarm = lv.alarms.find((a) => Math.hypot(a.x - p.x, a.y - p.y) < 28);
      if (alarm) {
        lv.alarms = lv.alarms.filter((a) => a !== alarm);
        lv.combo += 1;
        lv.comboT = 1.4;
        const gain = alarm.kind === "gold" ? 90 : alarm.kind === "rug" ? 20 : 40;
        lv.score += gain + lv.combo * 8;
        if (alarm.kind === "gold") {
          save.coins += 1;
          persist();
          AudioSys.sfx("coin");
        }
        if (alarm.kind === "rug") lv.warmth -= 4;
        else lv.warmth = Math.min(100, lv.warmth + 3);
        burst(alarm.x, alarm.y, "#dfdfdf", 12);
        if (alarm.kind === "gold") coinBurst(alarm.x, alarm.y, 6);
        floatText(alarm.x, alarm.y - 20, alarm.kind === "gold" ? "To the moon" : "+" + gain, "#f3f3f3");
        AudioSys.sfx("bonk");
        shake(3);
        hitPause(0.045);
      } else       if (p.y > 430) {
        lv.holding = true;
      }
    } else if (lv.day === "tuesday") {
      lv.tx = p.x;
      lv.ty = p.y;
      lv.holding = true;
    } else if (lv.day === "wednesday") {
      lv.dragging = true;
      lv.dragX = 0;
      state.drag = { x: p.x };
    } else if (lv.day === "thursday") {
      if (p.y > 500) lv.hidden = true;
      else lv.vx += 80;
    } else if (lv.day === "friday") {
      if (lv.lookingDown) {
        const spot = lv.spots.find((s) => hit(s, p.x, p.y));
        if (spot) {
          lv.escape += save.selected === "moss" ? 16 : 12;
          lv.score += 30;
          AudioSys.sfx("good");
          burst(p.x, p.y, "#dfdfdf", 8);
          hitPause(0.04);
        }
      }
    }
  }

  function pointerMove(p) {
    state.pointer.x = p.x;
    state.pointer.y = p.y;
    state.hover = state.buttons.find((b) => b.w > 0 && hit(b, p.x, p.y)) || null;
    if (!state.pointer.down || state.scene !== "play" || !state.level) return;
    const lv = state.level;
    if (lv.day === "tuesday") {
      lv.tx = p.x;
      lv.ty = p.y;
    } else if (lv.day === "wednesday" && lv.dragging && state.drag) {
      lv.dragX = p.x - state.drag.x;
    }
  }

  function pointerUp(p) {
    state.pointer.down = false;
    if (state.scene === "play" && state.level) {
      const lv = state.level;
      lv.holding = false;
      if (lv.day === "thursday") lv.hidden = false;
      if (lv.day === "wednesday" && lv.dragging) {
        if (lv.dragX < -50) resolveSwipe(lv, -1);
        else if (lv.dragX > 50) resolveSwipe(lv, 1);
        lv.dragging = false;
        lv.dragX = 0;
      }
    }
    state.drag = null;
  }

  function bind() {
    canvas.addEventListener("pointerdown", (ev) => {
      ev.preventDefault();
      canvas.setPointerCapture(ev.pointerId);
      pointerDown(canvasPoint(ev));
    });
    canvas.addEventListener("pointermove", (ev) => {
      pointerMove(canvasPoint(ev));
    });
    canvas.addEventListener("pointerup", (ev) => {
      pointerUp(canvasPoint(ev));
    });
    canvas.addEventListener("pointercancel", (ev) => pointerUp(canvasPoint(ev)));
    window.addEventListener("keydown", (ev) => {
      state.keys[ev.key] = true;
      startAudio();
      if (state.scene === "play" && state.level && state.level.day === "wednesday") {
        if (ev.key === "ArrowLeft") resolveSwipe(state.level, -1);
        if (ev.key === "ArrowRight") resolveSwipe(state.level, 1);
      }
      if (state.scene === "play" && (ev.key === " " || ev.key === "Shift")) useAbility();
      if (state.scene === "story" && (ev.key === "Enter" || ev.key === " ")) {
        onAction({ action: "storynext" });
      }
    });
    window.addEventListener("keyup", (ev) => {
      state.keys[ev.key] = false;
    });
    window.addEventListener("resize", resize);
  }

  function update(dt) {
    state.t += dt;
    if (state.toastT > 0) state.toastT -= dt;
    state.shake = Math.max(0, state.shake - dt * 18);
    state.squash = Math.max(0, state.squash - dt * 6);
    if (state.hitPause > 0) {
      state.hitPause -= dt;
      state.t -= dt;
    }
    state.particles.forEach((p) => {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 180 * dt;
    });
    state.particles = state.particles.filter((p) => p.life > 0).slice(-80);
    state.floats.forEach((f) => {
      f.life -= dt;
      f.y -= 28 * dt;
    });
    state.floats = state.floats.filter((f) => f.life > 0);
    if (state.fadeDir === 1) {
      state.fade = Math.min(1, state.fade + dt * 7);
      if (state.fade >= 1) {
        state.scene = state.pending;
        state.pending = null;
        state.fadeDir = -1;
      }
    } else if (state.fadeDir === -1) {
      state.fade = Math.max(0, state.fade - dt * 7);
      if (state.fade <= 0) state.fadeDir = 0;
    }
    if (state.scene === "play" && state.hitPause <= 0) {
      if (state.level && state.level.day === "thursday") {
        if (state.keys.ArrowRight || state.keys.d) state.level.vx += 200 * dt;
        if (state.keys.ArrowDown || state.keys.s) state.level.hidden = true;
      }
      if (state.level && state.level.day === "tuesday") {
        const sp = 140 * dt;
        if (state.keys.ArrowLeft || state.keys.a) state.level.tx -= sp * 8;
        if (state.keys.ArrowRight || state.keys.d) state.level.tx += sp * 8;
        if (state.keys.ArrowUp || state.keys.w) state.level.ty -= sp * 8;
        if (state.keys.ArrowDown || state.keys.s) state.level.ty += sp * 8;
      }
      if (state.level && state.level.day === "monday" && (state.keys[" "] || state.keys.ArrowUp)) {
        state.level.holding = true;
      }
      updateLevel(dt);
    }
  }

  function loop(ts) {
    if (!state.last) state.last = ts;
    const dt = Math.min(0.033, (ts - state.last) / 1000);
    state.last = ts;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  resize();
  bind();
  AudioSys.setMuted(save.muted);
  checkUnlocks();
  const fontsReady = document.fonts && document.fonts.load
    ? Promise.all([
        document.fonts.load("italic 13px 'Space Mono'"),
        document.fonts.load("400 14px 'Space Mono'"),
        document.fonts.load("700 16px Nunito"),
        document.fonts.load("700 28px Fredoka"),
      ]).catch(function () {})
    : Promise.resolve();
  fontsReady.then(function () {
    requestAnimationFrame(loop);
  });

  window.ProofOfNap = {
    state,
    save,
    beginLevel,
    winLevel,
    failLevel,
    showStory,
    persist,
    DAYS,
  };
})();
