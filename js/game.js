/* NEET title, menus and the in level HUD. */
(function () {
  const SAVE_KEY = "proofOfNapSaveV1";
  const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday"];
  const DAY_SHORT = { monday: "Mon", tuesday: "Tue", wednesday: "Wed", thursday: "Thu", friday: "Fri" };
  const DAY_LABEL = { monday: "Monday", tuesday: "Tuesday", wednesday: "Wednesday", thursday: "Thursday", friday: "Friday" };
  const CHARS = [
    { id: "pip", name: "Pip", title: "Blanket Philosopher", hoodie: 0x4a4e55, pants: 0x2a2e34, hair: 0x1a120e, style: "curtains", sleeves: "long", unlock: "Ready from the start" },
    { id: "rin", name: "Rin", title: "Night Owl", hoodie: 0x243044, pants: 0x1c222c, hair: 0x121214, style: "crop", sleeves: "long", unlock: "Clear Monday" },
    { id: "biscuit", name: "Biscuit", title: "Snack Legend", hoodie: 0x3d5c48, pants: 0x243028, hair: 0x2a1b12, style: "fringe", sleeves: "long", unlock: "Clear Tuesday" },
    { id: "juno", name: "Juno", title: "Takeaway Poet", hoodie: 0xd8c7b0, pants: 0x3a3e46, hair: 0x3a2a1c, style: "curtains", sleeves: "short", unlock: "Clear Wednesday" },
    { id: "moss", name: "Moss", title: "Interview Ghost", hoodie: 0x2c3a52, pants: 0x22262e, hair: 0x0f0f10, style: "crop", sleeves: "short", unlock: "Clear Thursday" },
    { id: "kite", name: "Kite", title: "Long Stay", hoodie: 0x2a2a2a, pants: 0x1a1a1a, hair: 0x24180f, style: "fringe", sleeves: "long", unlock: "Finish Friday" },
  ];
  const SHOP = [
    { id: "plant", name: "Bedroom plant", price: 40, blurb: "A bit of green by the wardrobe." },
    { id: "lamp", name: "Floor lamp", price: 55, blurb: "Warmer light beside the desk." },
  ];
  const PREMIUM = [
    { id: "trailgrey", name: "Quiet static", rarity: "Common", price: 2500, kind: "trail", blurb: "A soft grey spark trail." },
    { id: "greenglow", name: "Green hour glow", rarity: "Rare", price: 8000, kind: "skin", blurb: "A money green aura on the napper." },
    { id: "hololook", name: "Holo hoodie", rarity: "Epic", price: 20000, kind: "skin", blurb: "A moving rim of light." },
    { id: "legendnap", name: "Proof of legend", rarity: "Legendary", price: 50000, kind: "skin", blurb: "Orbiting sparks and a private sting." },
  ];
  const TIPS = [
    { amount: 1000, badge: "Supporter" },
    { amount: 10000, badge: "Patron" },
    { amount: 50000, badge: "Legend" },
  ];

  const worldCanvas = document.getElementById("world");
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");

  const STICK_BASE = 56;
  const STICK_KNOB = 22;
  const STICK_TRAVEL = 32;

  const state = {
    scene: "loading",
    menu: "",
    t: 0,
    last: 0,
    buttons: [],
    toast: "",
    toastT: 0,
    busy: "",
    result: null,
    stick: { active: false, pointerId: null, ox: 0, oy: 0, x: 0, y: 0, tx: 0, tz: 0, sx: 0, sz: 0, stamp: 0, spring: 0, springAt: 0, springX: 0, springY: 0 },
    look: { pointerId: null, x: 0, y: 0 },
    actPointer: null,
    pointersDown: {},
    keys: {},
    lookX: 0,
    lookY: 0,
    actionQueued: false,
    width: 390,
    height: 844,
  };

  const save = loadSave();

  function defaultSave() {
    return {
      coins: 20,
      selected: "pip",
      unlocked: ["pip"],
      stars: { monday: 0, tuesday: 0, wednesday: 0, thursday: 0, friday: 0 },
      cosmetics: { skin: "none", trail: "none" },
      owned: [],
      muted: false,
      quality: "high",
      storyDay: 0,
      walletUnlocks: {},
      tipBadges: {},
    };
  }

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return defaultSave();
      const parsed = JSON.parse(raw);
      const loaded = Object.assign(defaultSave(), parsed);
      loaded.stars = Object.assign(defaultSave().stars, parsed.stars || {});
      loaded.walletUnlocks = parsed.walletUnlocks || {};
      loaded.tipBadges = parsed.tipBadges || {};
      loaded.owned = parsed.owned || [];
      loaded.unlocked = parsed.unlocked || ["pip"];
      return loaded;
    } catch (err) {
      return defaultSave();
    }
  }

  function persist() { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); }
  function toast(msg) {
    if (state.scene === "play") return;
    state.toast = msg;
    state.toastT = 2.4;
  }
  function charById(id) { return CHARS.find(function (c) { return c.id === id; }) || CHARS[0]; }

  function walletRecord() {
    const key = window.NeetWallet && NeetWallet.pubkey;
    if (!key) return { items: [], tips: [] };
    if (!save.walletUnlocks[key]) save.walletUnlocks[key] = { items: [], tips: [] };
    return save.walletUnlocks[key];
  }
  function ownsPremium(id) { return walletRecord().items.indexOf(id) >= 0; }

  function nextDay() {
    for (let i = 0; i < DAYS.length; i++) {
      if ((save.stars[DAYS[i]] || 0) < 1) return DAYS[i];
    }
    return "friday";
  }

  function dayOpen(day) {
    const index = DAYS.indexOf(day);
    if (index <= 0) return true;
    return (save.stars[DAYS[index - 1]] || 0) > 0 || index <= save.storyDay;
  }

  function unlockFor(day) {
    const map = { monday: "rin", tuesday: "biscuit", wednesday: "juno", thursday: "moss", friday: "kite" };
    const id = map[day];
    if (id && save.unlocked.indexOf(id) < 0) save.unlocked.push(id);
  }

  function resize() {
    const stage = document.getElementById("stage");
    const rect = stage.getBoundingClientRect();
    const scale = Math.min(rect.width / 390, rect.height / 844);
    const cssW = Math.round(390 * scale);
    const cssH = Math.round(844 * scale);
    const dpr = Math.min(window.devicePixelRatio || 1, save.quality === "low" ? 1 : 1.5);
    [worldCanvas, canvas].forEach(function (c) {
      c.style.width = cssW + "px";
      c.style.height = cssH + "px";
      c.width = Math.round(390 * dpr);
      c.height = Math.round(844 * dpr);
    });
    state.width = 390;
    state.height = 844;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (window.NeetHouse && NeetHouse.renderer) NeetHouse.resize(390, 844, dpr);
  }

  function startAudio() {
    if (!window.AudioSys) return;
    AudioSys.unlock();
    AudioSys.setMuted(save.muted);
  }

  function beginLevel(day) {
    if (!dayOpen(day)) {
      toast("Clear the day before this one");
      return;
    }
    state.scene = "play";
    state.menu = "";
    state.result = null;
    state.toastT = 0;
    state.toast = "";
    resetStick();
    state.stick.sx = 0;
    state.stick.sz = 0;
    state.stick.stamp = 0;
    state.look.pointerId = null;
    state.actPointer = null;
    state.pointersDown = {};
    const hero = charById(save.selected);
    NeetPlay.start(day, { hoodie: hero.hoodie, pants: hero.pants, hair: hero.hair, style: hero.style, sleeves: hero.sleeves });
    NeetHouse.setDecor({ plant: save.owned.indexOf("plant") >= 0, lamp: save.owned.indexOf("lamp") >= 0 });
    startAudio();
  }

  function endLevel() {
    const snap = NeetPlay.snapshot();
    const stars = NeetPlay.starsFor();
    if (!snap.failed) {
      save.stars[snap.day] = Math.max(save.stars[snap.day] || 0, stars);
      save.coins += 8 * stars + snap.collected * 3;
      unlockFor(snap.day);
      const index = DAYS.indexOf(snap.day);
      save.storyDay = Math.max(save.storyDay, index + 1);
      persist();
    }
    state.result = {
      day: snap.day,
      failed: snap.failed,
      reason: snap.failReason,
      stars: stars,
      time: snap.time,
      par: snap.par,
      collected: snap.collected,
    };
    state.scene = "result";
  }

  function addBtn(b) { state.buttons.push(b); }

  function text(str, x, y, font, color, align) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align || "left";
    ctx.textBaseline = "middle";
    ctx.fillText(str, x, y);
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

  function button(b) {
    addBtn(b);
    round(b.x, b.y, b.w, b.h, b.r || 16);
    ctx.fillStyle = b.fill || "#f4f4f4";
    ctx.fill();
    if (b.stroke) {
      ctx.strokeStyle = b.stroke;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    text(b.label, b.x + b.w / 2, b.y + b.h / 2, b.font || "700 22px Fredoka, sans-serif", b.color || "#111", "center");
  }

  function drawTitle() {
    const g = ctx.createLinearGradient(0, 0, 0, 844);
    g.addColorStop(0, "rgba(5,5,5,0.18)");
    g.addColorStop(0.45, "rgba(5,5,5,0.08)");
    g.addColorStop(1, "rgba(5,5,5,0.55)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 390, 844);

    text("NEET", 195, 168, "700 78px Fredoka, sans-serif", "#f7f7f7", "center");
    text("Not in Employment, Education, or Training", 195, 222, "500 13px Nunito, sans-serif", "#d0d0d0", "center");

    button({ id: "play", label: "PLAY", x: 55, y: 430, w: 280, h: 84, r: 28, fill: "#39FF14", color: "#071107", font: "700 40px Fredoka, sans-serif" });
    text("Continue from " + DAY_LABEL[nextDay()], 195, 532, "600 15px Nunito, sans-serif", "#f2f2f2", "center");

    DAYS.forEach(function (day, i) {
      const open = dayOpen(day);
      const stars = save.stars[day] || 0;
      button({
        id: "day-" + day,
        label: DAY_SHORT[day],
        x: 28 + i * 68,
        y: 575,
        w: 60,
        h: 44,
        r: 14,
        fill: open ? "rgba(255,255,255,0.92)" : "rgba(255,255,255,0.28)",
        color: open ? "#111" : "#666",
        font: "700 16px Fredoka, sans-serif",
      });
      if (stars) text("★".repeat(stars), 58 + i * 68, 632, "600 12px Nunito, sans-serif", "#39FF14", "center");
    });

    button({ id: "menu", label: "☰", x: 326, y: 22, w: 46, h: 46, r: 14, fill: "rgba(255,255,255,0.9)", color: "#111", font: "700 22px Fredoka, sans-serif" });
  }

  function drawMenu() {
    ctx.fillStyle = "rgba(5,5,5,0.55)";
    ctx.fillRect(0, 0, 390, 844);
    round(28, 180, 334, 470, 24);
    ctx.fillStyle = "#111";
    ctx.fill();
    text("Menu", 195, 220, "700 28px Fredoka, sans-serif", "#f4f4f4", "center");
    const rows = [
      ["characters", "Characters"],
      ["shop", "Shop"],
      ["wallet", "Wallet"],
      ["settings", "Settings"],
    ];
    rows.forEach(function (row, i) {
      button({ id: row[0], label: row[1], x: 56, y: 258 + i * 72, w: 278, h: 58, r: 16, fill: "#f3f3f3", color: "#111", font: "700 22px Fredoka, sans-serif" });
    });
    button({ id: "close", label: "Close", x: 120, y: 560, w: 150, h: 48, r: 14, fill: "#2a2a2a", color: "#f4f4f4", font: "700 18px Fredoka, sans-serif" });
  }

  function drawPanel(title) {
    ctx.fillStyle = "rgba(5,5,5,0.62)";
    ctx.fillRect(0, 0, 390, 844);
    round(18, 70, 354, 700, 22);
    ctx.fillStyle = "#101010";
    ctx.fill();
    text(title, 195, 108, "700 28px Fredoka, sans-serif", "#f5f5f5", "center");
    button({ id: "back", label: "Back", x: 130, y: 700, w: 130, h: 46, r: 14, fill: "#f2f2f2", color: "#111", font: "700 18px Fredoka, sans-serif" });
  }

  function drawCharacters() {
    drawPanel("Characters");
    CHARS.forEach(function (ch, i) {
      const open = save.unlocked.indexOf(ch.id) >= 0;
      const y = 140 + i * 86;
      round(36, y, 318, 76, 14);
      ctx.fillStyle = save.selected === ch.id ? "#1d3a16" : "#1b1b1b";
      ctx.fill();
      text(ch.name, 52, y + 26, "700 20px Fredoka, sans-serif", "#f4f4f4", "left");
      text(open ? ch.title : ch.unlock, 52, y + 50, "500 13px Nunito, sans-serif", "#c8c8c8", "left");
      if (open) button({ id: "pick-" + ch.id, label: save.selected === ch.id ? "On" : "Use", x: 270, y: y + 16, w: 68, h: 42, r: 12, fill: "#39FF14", color: "#071107", font: "700 16px Fredoka, sans-serif" });
    });
  }

  function drawShop() {
    drawPanel("Shop");
    text(save.coins + " coins", 195, 142, "600 16px Nunito, sans-serif", "#39FF14", "center");
    SHOP.forEach(function (item, i) {
      const y = 168 + i * 78;
      const owned = save.owned.indexOf(item.id) >= 0;
      round(36, y, 318, 68, 14);
      ctx.fillStyle = "#1b1b1b";
      ctx.fill();
      text(item.name, 50, y + 24, "700 18px Fredoka, sans-serif", "#f4f4f4", "left");
      text(item.blurb, 50, y + 46, "500 12px Nunito, sans-serif", "#c8c8c8", "left");
      button({ id: "buy-" + item.id, label: owned ? "Owned" : item.price + "", x: 268, y: y + 14, w: 72, h: 40, r: 12, fill: owned ? "#333" : "#39FF14", color: owned ? "#ddd" : "#071107", font: "700 15px Fredoka, sans-serif" });
    });
    text("Premium cosmetics", 195, 340, "700 16px Fredoka, sans-serif", "#f4f4f4", "center");
    PREMIUM.forEach(function (item, i) {
      const y = 360 + i * 74;
      const owned = ownsPremium(item.id);
      round(36, y, 318, 66, 14);
      ctx.fillStyle = "#1b1b1b";
      ctx.fill();
      text(item.name, 50, y + 22, "700 16px Fredoka, sans-serif", "#f4f4f4", "left");
      text(item.rarity + "  " + item.price + " NEET", 50, y + 44, "500 12px Nunito, sans-serif", "#39FF14", "left");
      button({ id: "prem-" + item.id, label: owned ? "Owned" : "Buy", x: 268, y: y + 13, w: 72, h: 40, r: 12, fill: owned ? "#333" : "#f4f4f4", color: "#111", font: "700 15px Fredoka, sans-serif" });
    });
  }

  function drawWallet() {
    drawPanel("Wallet");
    const connected = window.NeetWallet && NeetWallet.pubkey;
    text(connected ? NeetWallet.short() : "Wallet is optional", 195, 150, "600 16px Nunito, sans-serif", "#f2f2f2", "center");
    text(connected ? (Math.round(NeetWallet.balance) + " NEET") : "The week stays playable without one", 195, 176, "500 13px Nunito, sans-serif", "#c8c8c8", "center");
    button({ id: "connect", label: connected ? "Refresh" : "Connect", x: 95, y: 200, w: 200, h: 50, r: 14, fill: "#39FF14", color: "#071107", font: "700 20px Fredoka, sans-serif" });
    const tier = connected && NeetWallet.tier ? NeetWallet.tier() : null;
    text(tier ? tier.label : "Holder checks only read a balance", 195, 272, "500 13px Nunito, sans-serif", "#d0d0d0", "center");
    text("Tips go to the project wallet", 195, 320, "600 14px Nunito, sans-serif", "#f2f2f2", "center");
    TIPS.forEach(function (tip, i) {
      button({ id: "tip-" + tip.amount, label: tip.amount + "  " + tip.badge, x: 70, y: 350 + i * 64, w: 250, h: 52, r: 14, fill: "#f4f4f4", color: "#111", font: "700 18px Fredoka, sans-serif" });
    });
    text("Cosmetics only. Not financial advice.", 195, 560, "500 12px Nunito, sans-serif", "#bdbdbd", "center");
    if (state.busy) text(state.busy, 195, 590, "600 13px Nunito, sans-serif", "#39FF14", "center");
    if (window.NeetWallet && NeetWallet.error) text(NeetWallet.error, 195, 616, "500 12px Nunito, sans-serif", "#ffb4b4", "center");
  }

  function drawSettings() {
    drawPanel("Settings");
    button({ id: "mute", label: save.muted ? "Sound off" : "Sound on", x: 70, y: 180, w: 250, h: 56, r: 14, fill: "#f4f4f4", color: "#111", font: "700 20px Fredoka, sans-serif" });
    button({ id: "quality", label: save.quality === "low" ? "Quality low" : "Quality high", x: 70, y: 256, w: 250, h: 56, r: 14, fill: "#f4f4f4", color: "#111", font: "700 20px Fredoka, sans-serif" });
    text("Move with the stick or WASD.", 195, 360, "500 14px Nunito, sans-serif", "#d8d8d8", "center");
    text("Drag to look. One button to act.", 195, 386, "500 14px Nunito, sans-serif", "#d8d8d8", "center");
    text("Push the stick gently to sneak.", 195, 412, "500 14px Nunito, sans-serif", "#d8d8d8", "center");
  }

  function drawPlay() {
    const snap = NeetPlay.snapshot();
    text(snap.objective, 195, 36, "700 16px Fredoka, sans-serif", "#ffffff", "center");
    if (snap.alert > 0.05) {
      round(115, 54, 160, 8, 4);
      ctx.fillStyle = "rgba(255,255,255,0.25)";
      ctx.fill();
      round(115, 54, 160 * snap.alert, 8, 4);
      ctx.fillStyle = "#ff5a4a";
      ctx.fill();
    }

    // Minimap
    const mx = 292, my = 78, mw = 82, mh = 110;
    round(mx, my, mw, mh, 10);
    ctx.fillStyle = "rgba(8,8,8,0.62)";
    ctx.fill();
    function mapX(x) { return mx + 8 + (x + 7.2) / 15.4 * (mw - 16); }
    function mapZ(z) { return my + mh - 8 - (z + 4.6) / 17 * (mh - 16); }
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    NeetHouse.rooms.forEach(function (room) {
      if (snap.player && Math.abs(room.y - snap.player.y) > 1.2 && room.id !== "garden") return;
      ctx.fillRect(mapX(room.x0), mapZ(room.z1), mapX(room.x1) - mapX(room.x0), mapZ(room.z0) - mapZ(room.z1));
    });
    snap.items.forEach(function (item) {
      ctx.fillStyle = "#39FF14";
      ctx.beginPath();
      ctx.arc(mapX(item.x), mapZ(item.z), 2.4, 0, Math.PI * 2);
      ctx.fill();
    });
    snap.actors.forEach(function (actor) {
      ctx.fillStyle = "#ffb15a";
      ctx.beginPath();
      ctx.arc(mapX(actor.x), mapZ(actor.z), 3, 0, Math.PI * 2);
      ctx.fill();
    });
    if (snap.player) {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(mapX(snap.player.x), mapZ(snap.player.z), 3.4, 0, Math.PI * 2);
      ctx.fill();
    }

    snap.actors.forEach(function (actor) {
      if (!actor.bubble) return;
      const p = NeetHouse.project(actor.x, actor.y + 2.05, actor.z);
      if (!p.visible) return;
      text(actor.bubble, p.x, p.y, "600 13px Nunito, sans-serif", "#ffffff", "center");
    });

    settleStick(performance.now());
    const stickLive = state.stick.active || state.stick.spring > 0.02;
    const jx = stickLive ? state.stick.ox : 78;
    const jy = stickLive ? state.stick.oy : 730;
    ctx.beginPath();
    ctx.arc(jx, jy, STICK_BASE, 0, Math.PI * 2);
    ctx.fillStyle = stickLive ? "rgba(18,18,22,0.42)" : "rgba(18,18,22,0.28)";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(jx, jy, STICK_BASE, 0, Math.PI * 2);
    ctx.strokeStyle = stickLive ? "rgba(255,255,255,0.72)" : "rgba(255,255,255,0.38)";
    ctx.lineWidth = 3;
    ctx.stroke();
    const kx = stickLive ? state.stick.x : jx;
    const ky = stickLive ? state.stick.y : jy;
    ctx.beginPath();
    ctx.arc(kx, ky, STICK_KNOB, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.fill();

    button({
      id: "act",
      label: snap.action || "Use",
      x: 262,
      y: 698,
      w: 108,
      h: 68,
      r: 22,
      fill: snap.action ? "#39FF14" : "rgba(255,255,255,0.82)",
      color: "#071107",
      font: "700 16px Fredoka, sans-serif",
    });
  }

  function drawResult() {
    const r = state.result;
    ctx.fillStyle = "rgba(5,5,5,0.55)";
    ctx.fillRect(0, 0, 390, 844);
    round(36, 220, 318, 360, 22);
    ctx.fillStyle = "#121212";
    ctx.fill();
    text(r.failed ? "Spotted" : "Clear", 195, 270, "700 34px Fredoka, sans-serif", "#f5f5f5", "center");
    text(r.failed ? r.reason : (DAY_LABEL[r.day] + " done"), 195, 312, "500 15px Nunito, sans-serif", "#d0d0d0", "center");
    if (!r.failed) text("★".repeat(r.stars) + "☆".repeat(3 - r.stars), 195, 352, "700 28px Fredoka, sans-serif", "#39FF14", "center");
    text(Math.round(r.time) + "s   par " + r.par + "s", 195, 392, "500 14px Nunito, sans-serif", "#c8c8c8", "center");
    button({ id: "retry", label: "Retry", x: 70, y: 430, w: 250, h: 52, r: 14, fill: "#39FF14", color: "#071107", font: "700 22px Fredoka, sans-serif" });
    if (!r.failed && r.day !== "friday") button({ id: "next", label: "Next day", x: 70, y: 494, w: 250, h: 48, r: 14, fill: "#f4f4f4", color: "#111", font: "700 20px Fredoka, sans-serif" });
    button({ id: "home", label: "Home", x: 70, y: r.failed || r.day === "friday" ? 494 : 552, w: 250, h: 44, r: 14, fill: "#2a2a2a", color: "#f4f4f4", font: "700 18px Fredoka, sans-serif" });
  }

  function draw() {
    state.buttons = [];
    ctx.clearRect(0, 0, 390, 844);
    if (state.scene === "loading") {
      ctx.fillStyle = "#050505";
      ctx.fillRect(0, 0, 390, 844);
      text("NEET", 195, 390, "700 64px Fredoka, sans-serif", "#f5f5f5", "center");
      text("Opening the house", 195, 450, "500 16px Nunito, sans-serif", "#c8c8c8", "center");
    } else if (state.scene === "title") {
      drawTitle();
      if (state.menu === "root") drawMenu();
      if (state.menu === "characters") drawCharacters();
      if (state.menu === "shop") drawShop();
      if (state.menu === "wallet") drawWallet();
      if (state.menu === "settings") drawSettings();
    } else if (state.scene === "play") {
      drawPlay();
    } else if (state.scene === "result") {
      drawResult();
    }
    if (state.scene === "play") {
      state.toastT = 0;
      state.toast = "";
    }
    if (state.toastT > 0 && state.scene !== "play") {
      round(40, 760, 310, 42, 12);
      ctx.fillStyle = "rgba(0,0,0,0.72)";
      ctx.fill();
      text(state.toast, 195, 781, "600 13px Nunito, sans-serif", "#fff", "center");
    }
  }

  function canvasPoint(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - rect.left) / rect.width * 390,
      y: (ev.clientY - rect.top) / rect.height * 844,
      id: ev.pointerId,
    };
  }

  function resetStick() {
    const held = state.stick.active;
    state.stick.active = false;
    state.stick.pointerId = null;
    state.stick.tx = 0;
    state.stick.tz = 0;
    state.stick.sx = 0;
    state.stick.sz = 0;
    if (held) {
      state.stick.spring = 1;
      state.stick.springAt = performance.now();
      state.stick.springX = state.stick.x;
      state.stick.springY = state.stick.y;
    } else if (state.stick.spring <= 0) {
      state.stick.spring = 0;
      state.stick.springAt = 0;
      state.stick.x = state.stick.ox;
      state.stick.y = state.stick.oy;
    }
  }

  function settleStick(now) {
    if (state.stick.active || state.stick.spring <= 0) return;
    const elapsed = Math.max(0, (now - (state.stick.springAt || now)) / 1000);
    const t = Math.min(1, elapsed / 0.12);
    const ease = 1 - (1 - t) * (1 - t);
    state.stick.x = state.stick.springX + (state.stick.ox - state.stick.springX) * ease;
    state.stick.y = state.stick.springY + (state.stick.oy - state.stick.springY) * ease;
    state.stick.spring = 1 - t;
    if (t >= 1 || Math.hypot(state.stick.x - state.stick.ox, state.stick.y - state.stick.oy) < 0.6) {
      state.stick.x = state.stick.ox;
      state.stick.y = state.stick.oy;
      state.stick.spring = 0;
      state.stick.springAt = 0;
    }
  }

  function stickHeld(id) {
    return state.stick.pointerId === id || state.stick.pointerId === String(id) || String(state.stick.pointerId) === String(id);
  }

  function releasePointer(id) {
    if (stickHeld(id)) resetStick();
    if (state.look.pointerId === id || String(state.look.pointerId) === String(id)) state.look.pointerId = null;
    if (state.actPointer === id || String(state.actPointer) === String(id)) state.actPointer = null;
    delete state.pointersDown[id];
    delete state.pointersDown[String(id)];
  }

  function setStickFromPoint(p) {
    let dx = p.x - state.stick.ox;
    let dy = p.y - state.stick.oy;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    const max = STICK_TRAVEL;
    if (len > max) {
      dx = dx / len * max;
      dy = dy / len * max;
    }
    state.stick.x = state.stick.ox + dx;
    state.stick.y = state.stick.oy + dy;
    let nx = dx / max;
    let nz = -dy / max;
    const mag = Math.sqrt(nx * nx + nz * nz);
    const dead = 0.18;
    if (mag < dead) {
      state.stick.tx = 0;
      state.stick.tz = 0;
    } else {
      const scaled = Math.min(1, (mag - dead) / (1 - dead));
      state.stick.tx = nx / mag * scaled;
      state.stick.tz = nz / mag * scaled;
    }
  }

  function hitButton(p) {
    for (let i = state.buttons.length - 1; i >= 0; i--) {
      const b = state.buttons[i];
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) return b;
    }
    return null;
  }

  async function connectWallet() {
    state.busy = "Connecting";
    const ok = await NeetWallet.connect();
    state.busy = "";
    if (ok) {
      toast("Wallet connected");
      if (NeetWallet.balance > 0) AudioSys.sfx("holder");
    }
  }

  async function buyPremium(id) {
    const item = PREMIUM.find(function (p) { return p.id === id; });
    if (!item) return;
    if (ownsPremium(id)) {
      save.cosmetics.skin = item.kind === "skin" ? id : save.cosmetics.skin;
      persist();
      toast("Already owned");
      return;
    }
    if (!NeetWallet.pubkey) {
      toast("Connect a wallet in Wallet");
      return;
    }
    try {
      state.busy = "Approve the transfer";
      await NeetWallet.pay(item.price);
      walletRecord().items.push(id);
      if (item.kind === "skin") save.cosmetics.skin = id;
      if (item.kind === "trail") save.cosmetics.trail = id;
      persist();
      AudioSys.sfx("reveal");
      toast(item.name + " unlocked");
    } catch (err) {
      toast(err.message || "Purchase cancelled");
    }
    state.busy = "";
  }

  async function doTip(amount) {
    if (!NeetWallet.pubkey) {
      toast("Connect a wallet first");
      return;
    }
    try {
      state.busy = "Approve the tip";
      await NeetWallet.pay(amount);
      const tip = TIPS.find(function (t) { return t.amount === amount; });
      if (tip) save.tipBadges[tip.badge] = true;
      persist();
      AudioSys.sfx("tip");
      toast("Thank you");
    } catch (err) {
      toast(err.message || "Tip cancelled");
    }
    state.busy = "";
  }

  function onAction(b) {
    startAudio();
    if (b.id === "play") beginLevel(nextDay());
    else if (b.id.indexOf("day-") === 0) beginLevel(b.id.slice(4));
    else if (b.id === "menu") state.menu = "root";
    else if (b.id === "close") state.menu = "";
    else if (b.id === "back") state.menu = "root";
    else if (b.id === "characters" || b.id === "shop" || b.id === "wallet" || b.id === "settings") state.menu = b.id;
    else if (b.id.indexOf("pick-") === 0) {
      save.selected = b.id.slice(5);
      persist();
      AudioSys.sfx("equip");
    } else if (b.id.indexOf("buy-") === 0) {
      const item = SHOP.find(function (s) { return s.id === b.id.slice(4); });
      if (!item) return;
      if (save.owned.indexOf(item.id) >= 0) return;
      if (save.coins < item.price) { toast("Not enough coins"); return; }
      save.coins -= item.price;
      save.owned.push(item.id);
      persist();
      AudioSys.sfx("coin");
    } else if (b.id.indexOf("prem-") === 0) buyPremium(b.id.slice(5));
    else if (b.id === "connect") connectWallet();
    else if (b.id.indexOf("tip-") === 0) doTip(Number(b.id.slice(4)));
    else if (b.id === "mute") {
      save.muted = !save.muted;
      AudioSys.setMuted(save.muted);
      persist();
    } else if (b.id === "quality") {
      save.quality = save.quality === "low" ? "high" : "low";
      NeetHouse.setQuality(save.quality);
      persist();
      resize();
    } else if (b.id === "act") state.actionQueued = true;
    else if (b.id === "retry") beginLevel(state.result.day);
    else if (b.id === "next") {
      const i = DAYS.indexOf(state.result.day);
      beginLevel(DAYS[Math.min(DAYS.length - 1, i + 1)]);
    } else if (b.id === "home") {
      NeetPlay.stop();
      state.scene = "title";
      state.menu = "";
      AudioSys.setMood("menu");
    }
  }

  function pointerDown(ev) {
    if (ev.pointerType === "mouse" && ev.button !== 0) return;
    ev.preventDefault();
    const p = canvasPoint(ev);
    state.pointersDown[p.id] = true;
    try { canvas.setPointerCapture(ev.pointerId); } catch (err) {}
    const btn = hitButton(p);
    if (btn && btn.id !== "act") {
      onAction(btn);
      return;
    }
    if (btn && btn.id === "act") {
      if (state.actPointer == null) {
        state.actPointer = p.id;
        state.actionQueued = true;
      }
      return;
    }
    if (state.scene !== "play") return;
    if (p.x < state.width * 0.5 && state.stick.pointerId == null) {
      const pad = STICK_BASE + 10;
      const ox = Math.max(pad, Math.min(state.width * 0.5 - 8, p.x));
      const oy = Math.max(pad, Math.min(state.height - pad, p.y));
      state.stick.active = true;
      state.stick.pointerId = p.id;
      state.stick.ox = ox;
      state.stick.oy = oy;
      state.stick.x = ox;
      state.stick.y = oy;
      state.stick.tx = 0;
      state.stick.tz = 0;
      state.stick.sx = 0;
      state.stick.sz = 0;
      state.stick.stamp = 0;
      state.stick.spring = 0;
      state.stick.springAt = 0;
      setStickFromPoint(p);
      return;
    }
    if (state.stick.pointerId != null && p.x < state.width * 0.5) return;
    if (state.look.pointerId == null && !stickHeld(p.id) && p.id !== state.actPointer) {
      state.look.pointerId = p.id;
      state.look.x = p.x;
      state.look.y = p.y;
    }
  }

  function pointerMove(ev) {
    const id = ev.pointerId;
    if (!stickHeld(id) && state.look.pointerId !== id && String(state.look.pointerId) !== String(id)) return;
    ev.preventDefault();
    const p = canvasPoint(ev);
    if (state.stick.active && stickHeld(id)) {
      setStickFromPoint(p);
    } else if (state.look.pointerId === id || String(state.look.pointerId) === String(id)) {
      state.lookX += p.x - state.look.x;
      state.lookY += p.y - state.look.y;
      state.look.x = p.x;
      state.look.y = p.y;
    }
  }

  function pointerUp(ev) {
    releasePointer(ev.pointerId);
  }

  function lostCapture(ev) {
    const id = ev.pointerId;
    const stillDown = !!(state.pointersDown[id] || state.pointersDown[String(id)]);
    const tracking = stickHeld(id) || state.look.pointerId === id || String(state.look.pointerId) === String(id);
    if (stillDown && tracking) {
      try { canvas.setPointerCapture(id); } catch (err) {}
      return;
    }
    releasePointer(id);
  }

  function endTouches() {
    resetStick();
    state.look.pointerId = null;
    state.actPointer = null;
    state.pointersDown = {};
  }

  function bind() {
    canvas.addEventListener("pointerdown", pointerDown);
    canvas.addEventListener("pointermove", pointerMove);
    canvas.addEventListener("pointerup", pointerUp);
    canvas.addEventListener("pointercancel", pointerUp);
    canvas.addEventListener("lostpointercapture", lostCapture);
    canvas.addEventListener("contextmenu", function (ev) { ev.preventDefault(); });
    window.addEventListener("pointerup", pointerUp);
    window.addEventListener("pointercancel", pointerUp);
    canvas.addEventListener("touchend", function (ev) {
      if (!ev.touches.length && state.stick.pointerId == null && state.look.pointerId == null) endTouches();
    }, { passive: true });
    canvas.addEventListener("touchcancel", function () { endTouches(); }, { passive: true });
    document.addEventListener("gesturestart", function (ev) { ev.preventDefault(); });
    document.addEventListener("touchmove", function (ev) { ev.preventDefault(); }, { passive: false });
    window.addEventListener("keydown", function (ev) {
      state.keys[ev.key.toLowerCase()] = true;
      if (ev.key.toLowerCase() === "e" && state.scene === "play") state.actionQueued = true;
    });
    window.addEventListener("keyup", function (ev) { state.keys[ev.key.toLowerCase()] = false; });
    window.addEventListener("resize", resize);
  }

  function inputState(dt) {
    let moveX = 0;
    let moveZ = 0;
    const now = performance.now();
    const raw = state.stick.stamp ? Math.min(0.08, (now - state.stick.stamp) / 1000) : (dt || 0.016);
    state.stick.stamp = now;
    if (!state.stick.active) {
      state.stick.sx = 0;
      state.stick.sz = 0;
      state.stick.tx = 0;
      state.stick.tz = 0;
      settleStick(now);
    } else {
      const blend = 1 - Math.exp(-18 * Math.max(0.001, raw));
      state.stick.sx += (state.stick.tx - state.stick.sx) * blend;
      state.stick.sz += (state.stick.tz - state.stick.sz) * blend;
      if (Math.abs(state.stick.sx) < 0.012) state.stick.sx = 0;
      if (Math.abs(state.stick.sz) < 0.012) state.stick.sz = 0;
      moveX = state.stick.sx;
      moveZ = state.stick.sz;
    }
    if (state.keys.a || state.keys.arrowleft) moveX -= 1;
    if (state.keys.d || state.keys.arrowright) moveX += 1;
    if (state.keys.w || state.keys.arrowup) moveZ += 1;
    if (state.keys.s || state.keys.arrowdown) moveZ -= 1;
    const lookX = state.lookX;
    const lookY = state.lookY;
    state.lookX = 0;
    state.lookY = 0;
    return { moveX: moveX, moveZ: moveZ, lookX: lookX, lookY: lookY, sprint: !!state.keys.shift };
  }

  function showTitleWorld() {
    if (!window.NeetHouse || !NeetHouse.camera) return;
    NeetHouse.camera.position.set(-3.15, 4.35, 1.35);
    NeetHouse.camera.lookAt(-4.35, 2.95, -2.15);
  }

  function update(dt) {
    state.t += dt;
    if (state.scene === "play") {
      state.toastT = 0;
      state.toast = "";
    } else if (state.toastT > 0) state.toastT -= dt;
    if (state.scene === "title" || state.scene === "loading") showTitleWorld();
    if (state.scene === "play" && window.NeetPlay) {
      NeetPlay.update(dt, inputState(dt));
      if (state.actionQueued) {
        state.actionQueued = false;
        NeetPlay.use();
      }
      if (NeetPlay.done) endLevel();
    }
    if (window.NeetHouse && NeetHouse.ready) NeetHouse.render();
  }

  function loop(ts) {
    const dt = Math.min(0.05, (ts - state.last) / 1000 || 0.016);
    state.last = ts;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  async function boot() {
    resize();
    bind();
    AudioSys.setMuted(save.muted);
    requestAnimationFrame(loop);
    try {
      await NeetHouse.load();
      NeetHouse.setQuality(save.quality);
      NeetHouse.setDecor({ plant: save.owned.indexOf("plant") >= 0, lamp: save.owned.indexOf("lamp") >= 0 });
      resize();
      state.scene = "title";
      AudioSys.setMood("menu");
    } catch (err) {
      console.error(err);
      state.scene = "title";
      toast("The house failed to open");
    }
  }

  window.NEET = {
    state: state,
    save: save,
    start: beginLevel,
    play: function () { return window.NeetPlay; },
    house: function () { return window.NeetHouse; },
    stick: function () {
      return {
        active: state.stick.active,
        pointerId: state.stick.pointerId,
        lookId: state.look.pointerId,
        actId: state.actPointer,
        x: state.stick.sx,
        z: state.stick.sz,
        tx: state.stick.tx,
        tz: state.stick.tz,
        ox: state.stick.ox,
        oy: state.stick.oy,
        kx: state.stick.x,
        ky: state.stick.y,
      };
    },
  };
  window.ProofOfNap = window.NEET;

  boot();
})();
