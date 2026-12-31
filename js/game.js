/* NEET. Lifestyle missions, local saves and optional $NEET cosmetics. */
(function () {
  const W = 390;
  const H = 844;
  const SAVE_KEY = "proofOfNapSaveV1";
  const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday"];
  const DAY_LABEL = { monday: "Monday", tuesday: "Tuesday", wednesday: "Wednesday", thursday: "Thursday", friday: "Friday", weekend: "Weekend", endless: "Endless", daily: "Daily" };
  const CHARS = [
    { id: "pip", name: "Pip", title: "Blanket Philosopher", blurb: "Treats a lie in like a serious craft.", perk: "Cosy Pulse", unlock: "Ready from the first nap" },
    { id: "rin", name: "Rin", title: "Night Owl", blurb: "Hears a phone ping from two rooms away and ignores it.", perk: "Late Ping", unlock: "Clear Monday or gather 60 coins" },
    { id: "biscuit", name: "Biscuit", title: "Snack Legend", blurb: "Believes noodles are a full personality.", perk: "Snack Power", unlock: "Clear Tuesday or gather 110 coins" },
    { id: "juno", name: "Juno", title: "Takeaway Poet", blurb: "Barely moves until the doorbell invents a new personality.", perk: "Slipper Dash", unlock: "Clear Wednesday or gather 170 coins" },
    { id: "moss", name: "Moss", title: "Interview Ghost", blurb: "Agrees with everyone and then vanishes.", perk: "Soft No", unlock: "Clear Thursday or gather 230 coins" },
    { id: "kite", name: "Kite", title: "Long Stay", blurb: "Has survived every family dinner and still will not sit up.", perk: "Second Wind", unlock: "Finish the week story" },
  ];
  const PREMIUM = [
    { id: "trailgrey", name: "Quiet static", rarity: "Common", price: 2500, kind: "trail", blurb: "A soft grey spark trail." },
    { id: "greenglow", name: "Green hour glow", rarity: "Rare", price: 8000, kind: "skin", blurb: "A money green aura on the napper." },
    { id: "cardnight", name: "Night in card", rarity: "Rare", price: 6000, kind: "card", blurb: "A title card for staying in." },
    { id: "hololook", name: "Holo hoodie", rarity: "Epic", price: 20000, kind: "skin", blurb: "Shine, scan light and a moving rim." },
    { id: "cardstay", name: "Staying in card", rarity: "Epic", price: 15000, kind: "card", blurb: "Bevelled staying in lettering." },
    { id: "legendnap", name: "Proof of legend", rarity: "Legendary", price: 50000, kind: "skin", blurb: "Orbiting sparks and a private sting." },
  ];
  const TIPS = [
    { amount: 1000, badge: "Supporter" },
    { amount: 10000, badge: "Patron" },
    { amount: 50000, badge: "Legend" },
  ];
  const RARITY = {
    Common: "#c8c8c8",
    Rare: "#39FF14",
    Epic: "#e8ffe0",
    Legendary: "#f4fff0",
  };

  const worldCanvas = document.getElementById("world");
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");

  const state = {
    scene: "title",
    t: 0,
    last: 0,
    buttons: [],
    pointer: { x: 0, y: 0, down: false },
    swipe: null,
    tap: false,
    hold: false,
    answer: null,
    drag: null,
    level: null,
    result: null,
    story: null,
    dayIndex: 0,
    mode: "story",
    selectIndex: 0,
    premiumIndex: 0,
    toast: "",
    toastT: 0,
    fade: 0,
    fadeDir: 0,
    pending: null,
    particles: [],
    floats: [],
    reveal: null,
    busy: "",
    shareUrl: "",
  };

  const save = loadSave();

  function defaultSave() {
    return {
      coins: 20,
      selected: "pip",
      unlocked: ["pip"],
      stars: { monday: 0, tuesday: 0, wednesday: 0, thursday: 0, friday: 0, weekend: 0 },
      best: { monday: 0, tuesday: 0, wednesday: 0, thursday: 0, friday: 0, weekend: 0, endless: 0, daily: 0 },
      achievements: [],
      storyDone: false,
      storyDay: 0,
      cosmetics: { blanket: "classic", skin: "none", trail: "none", card: "none" },
      ownedCosmetics: ["classic"],
      muted: false,
      quality: "high",
      dailyDate: "",
      dailyBest: 0,
      endlessBest: 0,
      plays: 0,
      board: [],
      holderBoard: [],
      walletUnlocks: {},
      tipBadges: {},
      upgrades: [],
    };
  }

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return defaultSave();
      const parsed = JSON.parse(raw);
      const loaded = Object.assign(defaultSave(), parsed);
      loaded.cosmetics = Object.assign(defaultSave().cosmetics, parsed.cosmetics || {});
      loaded.walletUnlocks = parsed.walletUnlocks || {};
      loaded.tipBadges = parsed.tipBadges || {};
      loaded.board = parsed.board || [];
      loaded.holderBoard = parsed.holderBoard || [];
      loaded.stars = Object.assign(defaultSave().stars, parsed.stars || {});
      loaded.best = Object.assign(defaultSave().best, parsed.best || {});
      return loaded;
    } catch (err) {
      return defaultSave();
    }
  }

  function persist() { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); }
  function toast(msg) { state.toast = msg; state.toastT = 2.2; }
  function charById(id) { return CHARS.find(function (c) { return c.id === id; }) || CHARS[0]; }

  function walletRecord() {
    const key = window.NeetWallet && NeetWallet.pubkey;
    if (!key) return { items: [], tips: [] };
    if (!save.walletUnlocks[key]) save.walletUnlocks[key] = { items: [], tips: [] };
    return save.walletUnlocks[key];
  }
  function ownsPremium(id) { return walletRecord().items.indexOf(id) >= 0; }
  function holderSkinOpen(id) {
    if (id === "bagholder") return NeetWallet.balance > 0;
    if (id === "deepvault") return NeetWallet.balance >= 100000;
    return false;
  }
  function equippedSkin() {
    const skin = save.cosmetics.skin || "none";
    if (skin === "bagholder" || skin === "deepvault") return holderSkinOpen(skin) ? skin : "none";
    if (skin !== "none" && !ownsPremium(skin)) return "none";
    return skin;
  }

  function resize() {
    const dpr = Math.min(save.quality === "low" ? 1.25 : 2, window.devicePixelRatio || 1);
    const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
    const cssW = Math.floor(W * scale);
    const cssH = Math.floor(H * scale);
    [worldCanvas, canvas].forEach(function (c) {
      c.style.width = cssW + "px";
      c.style.height = cssH + "px";
    });
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (window.World) World.resize();
  }

  function go(scene) {
    state.pending = scene;
    state.fadeDir = 1;
  }

  function startAudio() {
    AudioSys.unlock();
    AudioSys.setMuted(save.muted);
  }

  function roomFor(id) {
    if (id === "tuesday") return "hall";
    if (id === "thursday") return "door";
    if (id === "friday") return "office";
    if (id === "weekend") return "lounge";
    return "bedroom";
  }

  function beginLevel(id, mode) {
    state.mode = mode || state.mode;
    state.level = Missions.create(id, { seed: todaySeed(), twist: "" });
    state.result = null;
    AudioSys.setCalm(false);
    AudioSys.setIntensity(0.3);
    AudioSys.setMood(id === "daily" ? "daily" : id === "endless" ? "endless" : id === "weekend" ? "weekend" : DAYS.indexOf(id) >= 0 ? id : "menu");
    const playId = state.level.innerId || state.level.dailyId || id;
    World.show(roomFor(playId));
    World.setHero(save.selected, "idle", 0, 0, playId === "tuesday" || playId === "thursday" ? -1.2 : 0.2);
    World.setHeroVisible(playId !== "weekend");
    World.setSkin(equippedSkin());
    go("play");
  }

  function todaySeed() {
    const d = new Date();
    return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  }

  function checkUnlocks() {
    if (save.stars.monday > 0 || save.coins >= 60) unlockChar("rin");
    if (save.stars.tuesday > 0 || save.coins >= 110) unlockChar("biscuit");
    if (save.stars.wednesday > 0 || save.coins >= 170) unlockChar("juno");
    if (save.stars.thursday > 0 || save.coins >= 230) unlockChar("moss");
    if (save.storyDone) unlockChar("kite");
  }
  function unlockChar(id) {
    if (save.unlocked.indexOf(id) < 0) {
      save.unlocked.push(id);
      persist();
    }
  }

  function endLevel() {
    const lv = state.level;
    if (!lv || !lv.done || state.result) return;
    const win = lv.win;
    const score = Math.floor(lv.score + lv.bestCombo * 4);
    if (win) {
      const coins = 10 + Math.min(20, lv.bestCombo);
      save.coins += coins;
      save.plays += 1;
      const key = lv.id === "daily" ? "daily" : lv.id === "endless" ? "endless" : (lv.dailyId || lv.id);
      save.best[key] = Math.max(save.best[key] || 0, score);
      if (DAYS.indexOf(key) >= 0 || key === "weekend") save.stars[key] = Math.max(save.stars[key] || 0, lv.bestCombo > 16 ? 3 : lv.bestCombo > 8 ? 2 : 1);
      if (state.mode === "story" && state.dayIndex < 5) save.storyDay = Math.max(save.storyDay, state.dayIndex + 1);
      if (state.mode === "story" && state.dayIndex >= 4) save.storyDone = true;
      recordScore(key, score);
      checkUnlocks();
      persist();
      AudioSys.sfx("win");
      state.result = { win: true, score: score, combo: lv.bestCombo, coins: coins, reason: "", progress: 100, goal: 100, best: save.best[key] || score, id: lv.id };
    } else {
      AudioSys.sfx("lose");
      const key = lv.id;
      state.result = { win: false, score: score, combo: lv.bestCombo, coins: 0, reason: lv.reason, progress: Math.floor(lv.progress), goal: lv.goal, best: save.best[key] || 0, id: lv.id };
    }
    go(win ? "upgrade" : "result");
  }

  function recordScore(day, score) {
    const row = { day: day, score: score, name: charById(save.selected).name, wallet: (window.NeetWallet && NeetWallet.pubkey) || "" };
    save.board = (save.board || []).concat([row]).sort(function (a, b) { return b.score - a.score; }).slice(0, 12);
    if (window.NeetWallet && NeetWallet.tier()) save.holderBoard = (save.holderBoard || []).concat([row]).sort(function (a, b) { return b.score - a.score; }).slice(0, 12);
  }

  function addBtn(b) { state.buttons.push(b); }

  function text(str, x, y, font, color, align) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align || "left";
    ctx.textBaseline = "middle";
    ctx.fillText(str, x, y);
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = "rgba(10,10,10,0.72)";
    round(x, y, w, h, 14);
    ctx.fill();
  }

  function round(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wordmark(label, x, y, size) {
    ctx.save();
    ctx.font = "700 " + size + "px Fredoka, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 8;
    ctx.strokeStyle = "#111";
    ctx.strokeText(label, x, y + 3);
    const g = ctx.createLinearGradient(0, y - size / 2, 0, y + size / 2);
    g.addColorStop(0, "#f4f4f4");
    g.addColorStop(0.45, "#bdbdbd");
    g.addColorStop(1, "#6e6e6e");
    ctx.fillStyle = g;
    ctx.fillText(label, x, y);
    ctx.restore();
  }

  function drawButtons() {
    state.buttons.forEach(function (b) {
      ctx.fillStyle = b.fill || "#2E7D32";
      round(b.x, b.y, b.w, b.h, 12);
      ctx.fill();
      text(b.label, b.x + b.w / 2, b.y + b.h / 2, b.font || "700 16px Nunito, sans-serif", "#f5f5f5", "center");
    });
  }

  function drawTitle() {
    text("Not in Employment, Education, or Training", 195, 168, "italic 13px 'Space Mono', monospace", "#e6e6e6", "center");
    wordmark("NEET", 195, 118, 72);
    text("> when tomorrow is Monday", 195, 210, "400 14px 'Space Mono', monospace", "#39FF14", "center");
    text("> but you are unemployed", 195, 232, "400 14px 'Space Mono', monospace", "#39FF14", "center");
    text("Fan game. Not affiliated with the $NEET team.", 195, 268, "400 11px 'Space Mono', monospace", "#cfcfcf", "center");
    text("Not financial advice. Cosmetics only.", 195, 284, "400 11px 'Space Mono', monospace", "#cfcfcf", "center");
    if (window.NeetWallet && NeetWallet.tier()) text(NeetWallet.tier().label, 195, 308, "700 13px Nunito, sans-serif", "#39FF14", "center");
    addBtn({ x: 70, y: 500, w: 250, h: 44, label: save.storyDay > 0 && !save.storyDone ? "Continue" : "Start the week", action: "play" });
    addBtn({ x: 70, y: 550, w: 250, h: 36, label: "Characters", action: "select", fill: "#1e1e1e" });
    addBtn({ x: 70, y: 592, w: 120, h: 34, label: "Shop", action: "shop", fill: "#1e1e1e" });
    addBtn({ x: 200, y: 592, w: 120, h: 34, label: "Premium", action: "premium", fill: "#143016" });
    addBtn({ x: 70, y: 632, w: 120, h: 34, label: "Holders", action: "holders", fill: "#143016" });
    addBtn({ x: 200, y: 632, w: 120, h: 34, label: "Tip the dev", action: "tip", fill: "#1e1e1e" });
    addBtn({ x: 70, y: 672, w: 78, h: 32, label: "Scores", action: "scores", fill: "#1e1e1e", font: "700 13px Nunito, sans-serif" });
    addBtn({ x: 156, y: 672, w: 78, h: 32, label: "Weekend", action: "weekend", fill: "#1a3d1c", font: "700 13px Nunito, sans-serif" });
    addBtn({ x: 242, y: 672, w: 78, h: 32, label: "Daily", action: "daily", fill: "#1a3d1c", font: "700 13px Nunito, sans-serif" });
    addBtn({ x: 70, y: 710, w: 120, h: 32, label: "Endless", action: "endless", fill: "#1a3d1c", font: "700 13px Nunito, sans-serif" });
    addBtn({ x: 200, y: 710, w: 120, h: 32, label: NeetWallet.pubkey ? NeetWallet.short() : "Connect wallet", action: "wallet", fill: "#1a1a1a", font: "700 12px Nunito, sans-serif" });
    addBtn({ x: 70, y: 748, w: 120, h: 32, label: save.quality === "low" ? "Quality low" : "Quality high", action: "quality", fill: "#1e1e1e", font: "700 12px Nunito, sans-serif" });
    addBtn({ x: 200, y: 748, w: 120, h: 32, label: "Awards", action: "awards", fill: "#1e1e1e", font: "700 13px Nunito, sans-serif" });
    addBtn({ x: 330, y: 20, w: 44, h: 36, label: save.muted ? "Off" : "On", action: "mute", fill: "#1e1e1e", font: "700 12px Nunito, sans-serif" });
    text(String(save.coins), 28, 36, "700 16px Nunito, sans-serif", "#39FF14");
  }

  function drawSelect() {
    panel(24, 70, 342, 620);
    const ch = CHARS[state.selectIndex];
    const locked = save.unlocked.indexOf(ch.id) < 0;
    text(ch.name, 195, 430, "700 32px Fredoka, sans-serif", "#f5f5f5", "center");
    text(ch.title, 195, 464, "700 16px Nunito, sans-serif", "#e4e4e4", "center");
    text(ch.blurb, 195, 496, "700 14px Nunito, sans-serif", "#e3e3e3", "center");
    text(ch.perk, 195, 530, "700 18px Fredoka, sans-serif", "#39FF14", "center");
    text(locked ? ch.unlock : "Ready to nap", 195, 558, "700 13px Nunito, sans-serif", "#dddddd", "center");
    addBtn({ x: 24, y: 620, w: 70, h: 48, label: "Prev", action: "prev", fill: "#353535" });
    addBtn({ x: 296, y: 620, w: 70, h: 48, label: "Next", action: "next", fill: "#353535" });
    addBtn({ x: 110, y: 620, w: 170, h: 48, label: locked ? "Locked" : save.selected === ch.id ? "Selected" : "Pick", action: locked ? "noop" : "pick" });
    addBtn({ x: 70, y: 700, w: 250, h: 44, label: "Back", action: "title", fill: "#5d5d5d" });
    World.setHero(ch.id, "idle", 0, 0, 0.4);
  }

  function drawPlay() {
    const lv = state.level;
    panel(12, 12, 366, 52);
    text(DAY_LABEL[lv.id] || "Mission", 28, 38, "700 18px Fredoka, sans-serif", "#f5f5f5");
    text(String(Math.floor(lv.score)), 200, 38, "700 16px Nunito, sans-serif", "#f5f5f5");
    text("x" + lv.combo, 270, 38, "700 16px Nunito, sans-serif", "#39FF14");
    addBtn({ x: 330, y: 20, w: 38, h: 36, label: save.muted ? "Off" : "On", action: "mute", fill: "#313131", font: "700 12px Nunito, sans-serif" });
    ctx.fillStyle = "#333";
    round(24, 74, 342, 12, 6);
    ctx.fill();
    ctx.fillStyle = "#39FF14";
    round(24, 74, 342 * Math.min(1, lv.progress / Math.max(1, lv.goal)), 12, 6);
    ctx.fill();
    text(lv.hint || "", 195, 800, "700 14px Nunito, sans-serif", "#f2f2f2", "center");
    Missions.draw(ctx, lv, state.t);
    const kind = lv.innerId || lv.dailyId || (lv.inner && (lv.inner.innerId || lv.inner.id)) || lv.id;
    if (kind === "monday") addBtn({ x: 120, y: 740, w: 150, h: 44, label: "Hold blanket", action: "blanket", fill: "#1a3d1c" });
    if (kind === "friday" && lv.qi < lv.qs.length && !lv.looking) {
      lv.qs[lv.qi].a.forEach(function (label, i) {
        addBtn({ x: 36, y: 560 + i * 58, w: 318, h: 48, label: label, action: "answer", index: i, fill: "#2a2a2a", font: "700 14px Nunito, sans-serif" });
      });
    }
    if (lv.id === "weekend" && lv.choice) {
      lv.choice.forEach(function (c, i) {
        addBtn({ x: 40, y: 280 + i * 70, w: 310, h: 56, label: c.name, action: "levelup", pick: c.id });
      });
    }
    if (lv.id === "endless" && lv.rest) {
      addBtn({ x: 40, y: 360, w: 310, h: 52, label: "Bank the run", action: "bank" });
      addBtn({ x: 40, y: 430, w: 310, h: 52, label: "Push on", action: "push", fill: "#1a3d1c" });
    }
  }

  function drawResult() {
    const r = state.result;
    panel(28, 180, 334, 420);
    text(r.win ? "Stayed in" : "So close", 195, 220, "700 32px Fredoka, sans-serif", "#f5f5f5", "center");
    if (!r.win) text(r.reason, 195, 258, "700 14px Nunito, sans-serif", "#ddd", "center");
    text("Score " + r.score, 195, 300, "700 18px Nunito, sans-serif", "#f2f2f2", "center");
    text("Combo " + r.combo, 195, 328, "700 16px Nunito, sans-serif", "#39FF14", "center");
    ctx.fillStyle = "#333";
    round(60, 360, 270, 16, 8);
    ctx.fill();
    ctx.fillStyle = "#39FF14";
    round(60, 360, 270 * Math.min(1, r.progress / Math.max(1, r.goal)), 16, 8);
    ctx.fill();
    text("Best " + r.best + "   Goal " + r.goal, 195, 400, "700 14px Nunito, sans-serif", "#ddd", "center");
    addBtn({ x: 70, y: 440, w: 250, h: 48, label: "Play again", action: "again" });
    addBtn({ x: 70, y: 500, w: 250, h: 44, label: "Share", action: "share", fill: "#1a3d1c" });
    if (r.win && state.mode === "story") addBtn({ x: 70, y: 554, w: 250, h: 44, label: state.dayIndex >= 4 ? "Weekend" : "Next day", action: "nextday", fill: "#595959" });
    addBtn({ x: 70, y: 610, w: 250, h: 42, label: "Title", action: "title", fill: "#5d5d5d" });
  }

  function drawUpgrade() {
    panel(24, 160, 342, 500);
    text("Pick one", 195, 200, "700 28px Fredoka, sans-serif", "#f5f5f5", "center");
    const picks = [
      { id: "score", name: "Soft start", tag: "calm" },
      { id: "combo", name: "Longer combo", tag: "flow" },
      { id: "coin", name: "Snack pocket", tag: "loot" },
    ];
    picks.forEach(function (p, i) {
      addBtn({ x: 48, y: 250 + i * 80, w: 294, h: 64, label: p.name, action: "upgrade", pick: p.id });
    });
    text("A small chest is waiting after this", 195, 520, "700 14px Nunito, sans-serif", "#ccc", "center");
  }

  function drawChest() {
    panel(40, 240, 310, 280);
    text("Chest open", 195, 290, "700 28px Fredoka, sans-serif", "#f5f5f5", "center");
    text(state.chestText || "A few coins", 195, 350, "700 16px Nunito, sans-serif", "#39FF14", "center");
    addBtn({ x: 80, y: 420, w: 230, h: 48, label: "Continue", action: "chestgo" });
  }

  function drawShop() {
    text("Blanket shop", 195, 48, "700 28px Fredoka, sans-serif", "#f5f5f5", "center");
    [["classic", "Classic charcoal", 0], ["galaxy", "Green hour duvet", 40], ["pizza", "Office grey blanket", 70]].forEach(function (it, i) {
      const y = 120 + i * 110;
      panel(30, y, 330, 96);
      text(it[1], 50, y + 36, "700 18px Fredoka, sans-serif", "#f5f5f5");
      const owned = save.ownedCosmetics.indexOf(it[0]) >= 0;
      text(owned ? "Owned" : it[2] + " coins", 50, y + 64, "700 14px Nunito, sans-serif", "#dfdfdf");
      addBtn({ x: 230, y: y + 26, w: 110, h: 44, label: save.cosmetics.blanket === it[0] ? "On" : owned ? "Wear" : "Buy", action: "buy", item: { id: it[0], cost: it[2] }, fill: "#595959" });
    });
    addBtn({ x: 70, y: 740, w: 250, h: 48, label: "Back", action: "title", fill: "#5d5d5d" });
  }

  function drawPremium() {
    const item = PREMIUM[state.premiumIndex];
    const col = RARITY[item.rarity];
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    round(24, 90, 342, 520, 18);
    ctx.stroke();
    text(item.rarity, 195, 120, "700 14px Nunito, sans-serif", col, "center");
    text(item.name, 195, 430, "700 26px Fredoka, sans-serif", "#f5f5f5", "center");
    text(item.blurb, 195, 464, "700 14px Nunito, sans-serif", "#ddd", "center");
    text(item.price + " $NEET", 195, 496, "700 16px Nunito, sans-serif", "#39FF14", "center");
    World.setSkin(item.kind === "skin" ? item.id : equippedSkin());
    addBtn({ x: 24, y: 630, w: 70, h: 48, label: "Prev", action: "pprev", fill: "#353535" });
    addBtn({ x: 296, y: 630, w: 70, h: 48, label: "Next", action: "pnext", fill: "#353535" });
    const owned = ownsPremium(item.id);
    if (NeetWallet.paymentsReady()) {
      addBtn({ x: 110, y: 630, w: 170, h: 48, label: owned ? (save.cosmetics[item.kind] === item.id ? "On" : "Wear") : "Buy", action: "pbuy" });
    } else {
      text("Payments stay hidden until the wallet is set", 195, 650, "700 12px Nunito, sans-serif", "#aaa", "center");
    }
    addBtn({ x: 70, y: 700, w: 250, h: 44, label: "Back", action: "title", fill: "#5d5d5d" });
  }

  function drawHolders() {
    panel(24, 90, 342, 560);
    text("Holder perks", 195, 130, "700 28px Fredoka, sans-serif", "#f5f5f5", "center");
    text(NeetWallet.pubkey ? NeetWallet.balance.toFixed(2) + " $NEET" : "Connect a wallet to check", 195, 170, "700 14px Nunito, sans-serif", "#ddd", "center");
    text("Any amount unlocks the holder badge", 195, 210, "700 13px Nunito, sans-serif", "#ccc", "center");
    text("100k unlocks Bag holder glow", 195, 234, "700 13px Nunito, sans-serif", "#ccc", "center");
    text("1M unlocks Legend holder", 195, 258, "700 13px Nunito, sans-serif", "#ccc", "center");
    if (holderSkinOpen("bagholder")) addBtn({ x: 70, y: 300, w: 250, h: 44, label: "Wear bag holder glow", action: "hskin", skin: "bagholder" });
    if (holderSkinOpen("deepvault")) addBtn({ x: 70, y: 356, w: 250, h: 44, label: "Wear deep vault", action: "hskin", skin: "deepvault" });
    addBtn({ x: 70, y: 430, w: 250, h: 44, label: NeetWallet.pubkey ? "Refresh balance" : "Connect wallet", action: "wallet", fill: "#1a3d1c" });
    addBtn({ x: 70, y: 700, w: 250, h: 44, label: "Back", action: "title", fill: "#5d5d5d" });
  }

  function drawTip() {
    panel(24, 120, 342, 520);
    text("Tip the dev", 195, 170, "700 28px Fredoka, sans-serif", "#f5f5f5", "center");
    text("Tips are optional and unlock a badge only", 195, 210, "700 13px Nunito, sans-serif", "#ccc", "center");
    if (NeetWallet.paymentsReady()) {
      TIPS.forEach(function (tip, i) {
        addBtn({ x: 60, y: 250 + i * 70, w: 270, h: 54, label: tip.amount + " $NEET  " + tip.badge, action: "dotip", amount: tip.amount, badge: tip.badge });
      });
    }
    addBtn({ x: 70, y: 700, w: 250, h: 44, label: "Back", action: "title", fill: "#5d5d5d" });
  }

  function drawThanks() {
    panel(30, 220, 330, 300);
    text("Thank you, legend", 195, 280, "700 28px Fredoka, sans-serif", "#f5f5f5", "center");
    text(state.thanks || "Tip confirmed", 195, 340, "700 16px Nunito, sans-serif", "#39FF14", "center");
    addBtn({ x: 80, y: 420, w: 230, h: 48, label: "Back", action: "title" });
  }

  function drawReveal() {
    panel(30, 200, 330, 340);
    text(state.reveal || "Unlocked", 195, 280, "700 26px Fredoka, sans-serif", "#f5f5f5", "center");
    text("It is yours", 195, 340, "700 16px Nunito, sans-serif", "#39FF14", "center");
    addBtn({ x: 80, y: 430, w: 230, h: 48, label: "Nice", action: "premium" });
  }

  function drawScores() {
    text("Scores", 195, 48, "700 28px Fredoka, sans-serif", "#f5f5f5", "center");
    addBtn({ x: 40, y: 80, w: 150, h: 36, label: "Local", action: "scorelocal", fill: "#1e1e1e" });
    addBtn({ x: 200, y: 80, w: 150, h: 36, label: "Holders", action: "scoreholders", fill: "#143016" });
    const rows = state.scoreTab === "holders" ? save.holderBoard : save.board;
    if (state.scoreTab === "holders" && !(window.NeetWallet && NeetWallet.tier())) text("Holder scores need a wallet with $NEET", 195, 160, "700 13px Nunito, sans-serif", "#ccc", "center");
    (rows || []).slice(0, 8).forEach(function (row, i) {
      text((i + 1) + "  " + row.name + "  " + row.score, 48, 150 + i * 36, "700 16px Nunito, sans-serif", "#f2f2f2");
    });
    addBtn({ x: 70, y: 740, w: 250, h: 44, label: "Back", action: "title", fill: "#5d5d5d" });
  }

  function drawAwards() {
    text("Awards", 195, 48, "700 28px Fredoka, sans-serif", "#f5f5f5", "center");
    [["monday", "Snooze hero"], ["tuesday", "Snack run"], ["wednesday", "Inbox dodge"], ["thursday", "Takeaway secured"], ["friday", "Interview ghost"], ["weekend", "Sofa survivor"]].forEach(function (row, i) {
      text(row[1], 48, 110 + i * 48, "700 16px Nunito, sans-serif", (save.stars[row[0]] || 0) > 0 ? "#39FF14" : "#848484");
    });
    addBtn({ x: 70, y: 740, w: 250, h: 44, label: "Back", action: "title", fill: "#5d5d5d" });
  }

  function draw() {
    state.buttons = [];
    ctx.clearRect(0, 0, W, H);
    if (state.scene === "title") drawTitle();
    else if (state.scene === "select") drawSelect();
    else if (state.scene === "play") drawPlay();
    else if (state.scene === "result") drawResult();
    else if (state.scene === "upgrade") drawUpgrade();
    else if (state.scene === "chest") drawChest();
    else if (state.scene === "shop") drawShop();
    else if (state.scene === "premium") drawPremium();
    else if (state.scene === "holders") drawHolders();
    else if (state.scene === "tip") drawTip();
    else if (state.scene === "thanks") drawThanks();
    else if (state.scene === "reveal") drawReveal();
    else if (state.scene === "scores") drawScores();
    else if (state.scene === "awards") drawAwards();
    drawButtons();
    if (state.toastT > 0) {
      panel(40, 100, 310, 40);
      text(state.toast, 195, 120, "700 14px Nunito, sans-serif", "#f5f5f5", "center");
    }
    if (state.busy) {
      panel(50, 400, 290, 50);
      text(state.busy, 195, 425, "700 14px Nunito, sans-serif", "#fff", "center");
    }
    if (state.fade > 0) {
      ctx.fillStyle = "rgba(8,8,8," + state.fade + ")";
      ctx.fillRect(0, 0, W, H);
    }
  }

  async function onAction(b) {
    startAudio();
    AudioSys.sfx("tap");
    if (b.action === "mute") {
      save.muted = !save.muted;
      AudioSys.setMuted(save.muted);
      persist();
    } else if (b.action === "quality") {
      save.quality = save.quality === "low" ? "high" : "low";
      World.setQuality(save.quality);
      persist();
      resize();
    } else if (b.action === "play") {
      state.dayIndex = Math.min(save.storyDay, 4);
      state.mode = "story";
      beginLevel(DAYS[state.dayIndex], "story");
    } else if (b.action === "select") {
      state.selectIndex = Math.max(0, CHARS.findIndex(function (c) { return c.id === save.selected; }));
      World.show("bedroom");
      go("select");
    } else if (b.action === "shop") { AudioSys.setMood("shop"); World.show("shop"); go("shop"); }
    else if (b.action === "premium") { AudioSys.setMood("shop"); World.show("shop"); go("premium"); }
    else if (b.action === "holders") go("holders");
    else if (b.action === "tip") go("tip");
    else if (b.action === "scores") { state.scoreTab = "local"; go("scores"); }
    else if (b.action === "awards") go("awards");
    else if (b.action === "weekend") beginLevel("weekend", "weekend");
    else if (b.action === "endless") beginLevel("endless", "endless");
    else if (b.action === "daily") beginLevel("daily", "daily");
    else if (b.action === "title") {
      AudioSys.setMood("menu");
      AudioSys.setCalm(true);
      World.show("bedroom");
      World.setHeroVisible(true);
      World.setHero(save.selected, "sleep", 0, 0.05, 0.55);
      go("title");
    } else if (b.action === "prev") state.selectIndex = (state.selectIndex + CHARS.length - 1) % CHARS.length;
    else if (b.action === "next") state.selectIndex = (state.selectIndex + 1) % CHARS.length;
    else if (b.action === "pick") {
      save.selected = CHARS[state.selectIndex].id;
      persist();
    } else if (b.action === "again") beginLevel(state.level.id === "daily" ? "daily" : state.level.id, state.mode);
    else if (b.action === "nextday") {
      if (state.dayIndex >= 4) beginLevel("weekend", "story");
      else {
        state.dayIndex += 1;
        beginLevel(DAYS[state.dayIndex], "story");
      }
    } else if (b.action === "upgrade") {
      save.upgrades = (save.upgrades || []).concat([b.pick]).slice(-6);
      if (b.pick === "coin") save.coins += 6;
      persist();
      const roll = Math.random();
      const gain = roll > 0.92 ? 40 : roll > 0.7 ? 16 : 8;
      save.coins += gain;
      state.chestText = gain >= 40 ? "A rare pile of " + gain + " coins" : gain + " coins";
      persist();
      AudioSys.sfx("reveal");
      go("chest");
    } else if (b.action === "chestgo") go("result");
    else if (b.action === "buy") {
      const it = b.item;
      if (save.ownedCosmetics.indexOf(it.id) >= 0) save.cosmetics.blanket = it.id;
      else if (save.coins >= it.cost) {
        save.coins -= it.cost;
        save.ownedCosmetics.push(it.id);
        save.cosmetics.blanket = it.id;
      } else toast("Not enough coins");
      persist();
    } else if (b.action === "pprev") state.premiumIndex = (state.premiumIndex + PREMIUM.length - 1) % PREMIUM.length;
    else if (b.action === "pnext") state.premiumIndex = (state.premiumIndex + 1) % PREMIUM.length;
    else if (b.action === "pbuy") await buyPremium();
    else if (b.action === "wallet") await connectWallet();
    else if (b.action === "hskin") {
      save.cosmetics.skin = b.skin;
      persist();
      World.setSkin(b.skin);
      AudioSys.sfx("holder");
    } else if (b.action === "dotip") await doTip(b.amount, b.badge);
    else if (b.action === "levelup") Missions.chooseUpgrade(state.level, b.pick);
    else if (b.action === "bank") Missions.continueEndless(state.level, true);
    else if (b.action === "push") Missions.continueEndless(state.level, false);
    else if (b.action === "scorelocal") state.scoreTab = "local";
    else if (b.action === "scoreholders") state.scoreTab = "holders";
    else if (b.action === "share") shareResult();
    else if (b.action === "answer") state.answer = b.index;
  }

  async function connectWallet() {
    state.busy = "Connecting";
    const ok = await NeetWallet.connect();
    state.busy = "";
    if (!ok) toast(NeetWallet.error || "Wallet not connected");
    else {
      toast(NeetWallet.tier() ? NeetWallet.tier().label : "Wallet connected");
      if (NeetWallet.tier()) AudioSys.sfx("holder");
    }
  }

  async function buyPremium() {
    const item = PREMIUM[state.premiumIndex];
    if (ownsPremium(item.id)) {
      save.cosmetics[item.kind] = item.id;
      persist();
      World.setSkin(equippedSkin());
      AudioSys.sfx("equip");
      return;
    }
    if (!NeetWallet.pubkey) {
      toast("Connect a wallet first");
      return;
    }
    state.busy = "Approve in your wallet";
    try {
      await NeetWallet.pay(item.price);
      walletRecord().items.push(item.id);
      save.cosmetics[item.kind] = item.id;
      persist();
      state.reveal = item.name;
      AudioSys.sfx("reveal");
      if (navigator.vibrate) navigator.vibrate([20, 40, 30]);
      go("reveal");
    } catch (err) {
      toast(err.message || "Purchase not confirmed");
    }
    state.busy = "";
  }

  async function doTip(amount, badge) {
    if (!NeetWallet.pubkey) {
      toast("Connect a wallet first");
      return;
    }
    state.busy = "Approve in your wallet";
    try {
      await NeetWallet.pay(amount);
      const rec = walletRecord();
      if (rec.tips.indexOf(badge) < 0) rec.tips.push(badge);
      save.tipBadges[NeetWallet.pubkey] = rec.tips;
      persist();
      state.thanks = badge + " badge unlocked";
      AudioSys.sfx("tip");
      go("thanks");
    } catch (err) {
      toast(err.message || "Tip not confirmed");
    }
    state.busy = "";
  }

  function shareResult() {
    const r = state.result;
    const c = document.createElement("canvas");
    c.width = 720;
    c.height = 1280;
    const g = c.getContext("2d");
    g.fillStyle = "#080808";
    g.fillRect(0, 0, 720, 1280);
    g.fillStyle = "#f2f2f2";
    g.font = "700 92px sans-serif";
    g.textAlign = "center";
    g.fillText("NEET", 360, 220);
    g.fillStyle = "#39FF14";
    g.font = "700 36px sans-serif";
    g.fillText("Score " + r.score, 360, 420);
    g.fillStyle = "#ddd";
    g.fillText("Combo " + r.combo, 360, 480);
    g.fillText(charById(save.selected).name, 360, 540);
    g.font = "400 24px sans-serif";
    g.fillText(location.href, 360, 1100);
    state.shareUrl = c.toDataURL("image/png");
    if (navigator.share) {
      c.toBlob(function (blob) {
        const file = new File([blob], "neet-score.png", { type: "image/png" });
        navigator.share({ title: "NEET", text: "Score " + r.score, files: [file] }).catch(function () {});
      });
    } else {
      const a = document.createElement("a");
      a.href = state.shareUrl;
      a.download = "neet-score.png";
      a.click();
    }
  }

  function canvasPoint(ev) {
    const rect = canvas.getBoundingClientRect();
    return { x: ((ev.clientX - rect.left) / rect.width) * W, y: ((ev.clientY - rect.top) / rect.height) * H };
  }

  function hitButton(p) {
    for (let i = state.buttons.length - 1; i >= 0; i--) {
      const b = state.buttons[i];
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) return b;
    }
    return null;
  }

  function bind() {
    let start = null;
    canvas.addEventListener("pointerdown", function (ev) {
      ev.preventDefault();
      startAudio();
      const p = canvasPoint(ev);
      state.pointer.down = true;
      state.hold = true;
      start = p;
      state.drag = p;
      const b = hitButton(p);
      if (b && b.action === "blanket") state.hold = true;
    });
    canvas.addEventListener("pointermove", function (ev) {
      if (!state.pointer.down) return;
      state.drag = canvasPoint(ev);
    });
    canvas.addEventListener("pointerup", function (ev) {
      const p = canvasPoint(ev);
      const b = hitButton(p);
      state.pointer.down = false;
      state.hold = false;
      if (b) {
        onAction(b);
        start = null;
        return;
      }
      if (start && state.scene === "play") {
        const dx = p.x - start.x;
        const dy = p.y - start.y;
        if (Math.hypot(dx, dy) > 28) {
          if (Math.abs(dx) > Math.abs(dy)) state.swipe = dx > 0 ? "right" : "left";
          else state.swipe = dy > 0 ? "down" : "up";
        } else state.tap = { x: p.x, y: p.y };
      }
      start = null;
    });
    window.addEventListener("keydown", function (ev) {
      startAudio();
      if (ev.key === "ArrowLeft") state.swipe = "left";
      if (ev.key === "ArrowRight") state.swipe = "right";
      if (ev.key === "ArrowUp") state.swipe = "up";
      if (ev.key === "ArrowDown") state.swipe = "down";
      if (ev.key === " ") state.tap = { x: 195, y: 640 };
    });
    window.addEventListener("resize", resize);
  }

  function update(dt) {
    state.t += dt;
    if (state.toastT > 0) state.toastT -= dt;
    if (state.fadeDir === 1) {
      state.fade = Math.min(1, state.fade + dt * 8);
      if (state.fade >= 1) {
        state.scene = state.pending;
        state.pending = null;
        state.fadeDir = -1;
      }
    } else if (state.fadeDir === -1) {
      state.fade = Math.max(0, state.fade - dt * 8);
      if (state.fade <= 0) state.fadeDir = 0;
    }
    if (state.scene === "play" && state.level) {
      if (!state.level.done) {
        const input = {
          tap: state.tap,
          x: state.tap ? state.tap.x : (state.drag ? state.drag.x : 0),
          y: state.tap ? state.tap.y : (state.drag ? state.drag.y : 0),
          swipe: state.swipe,
          hold: state.hold,
          answer: state.answer,
          drag: state.pointer.down ? state.drag : null,
        };
        if (state.level.id === "weekend" || (state.level.inner && state.level.inner.id === "weekend")) {
          input.x = state.drag ? state.drag.x : input.x;
          input.y = state.drag ? state.drag.y : input.y;
        }
        Missions.update(state.level, dt, input);
        const room = state.level.room || (state.level.inner && state.level.inner.room);
        if (room) World.show(room);
      }
      if (state.level.done) endLevel();
    }
    state.tap = false;
    state.swipe = null;
    state.answer = null;
    World.update(dt, state.t);
  }

  function loop(ts) {
    if (!state.last) state.last = ts;
    const dt = Math.min(0.033, (ts - state.last) / 1000);
    state.last = ts;
    update(dt);
    World.render();
    draw();
    requestAnimationFrame(loop);
  }

  function boot() {
    resize();
    World.init(worldCanvas);
    World.setQuality(save.quality || "high");
    World.show("bedroom");
    World.setHero(save.selected, "sleep", 0, 0.05, 0.55);
    World.setSkin(equippedSkin());
    resize();
    bind();
    AudioSys.setMuted(save.muted);
    checkUnlocks();
    const fontsReady = document.fonts && document.fonts.load
      ? Promise.all([
          document.fonts.load("italic 13px 'Space Mono'"),
          document.fonts.load("700 16px Nunito"),
          document.fonts.load("700 28px Fredoka"),
        ]).catch(function () {})
      : Promise.resolve();
    fontsReady.then(function () { requestAnimationFrame(loop); });
  }

  window.NEET = {
    state: state,
    save: save,
    beginLevel: beginLevel,
    persist: persist,
  };
  window.ProofOfNap = window.NEET;

  if (window.THREE) boot();
  else window.addEventListener("three-ready", boot);
})();
