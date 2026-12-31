/* Redesigned NEET missions. One thumb portrait play. */
(function (global) {
  const Missions = {};
  const W = 390;
  const H = 844;

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function haptic(ms) { if (navigator.vibrate) navigator.vibrate(ms); }

  function base(id, limit) {
    return {
      id: id,
      time: 0,
      limit: limit,
      score: 0,
      combo: 0,
      bestCombo: 0,
      goal: 100,
      progress: 0,
      done: false,
      win: false,
      reason: "",
      flash: 0,
      hint: "",
    };
  }

  function hitCombo(lv, perfect) {
    lv.combo += 1;
    lv.bestCombo = Math.max(lv.bestCombo, lv.combo);
    const add = (perfect ? 30 : 10) * (1 + Math.floor(lv.combo / 8));
    lv.score += add;
    lv.progress = clamp(lv.progress + (perfect ? 4.2 : 2.4), 0, 140);
    if (global.AudioSys) {
      global.AudioSys.sfx(perfect ? "good" : "tap");
      global.AudioSys.setIntensity(clamp(0.25 + lv.combo / 24, 0, 1));
    }
    haptic(perfect ? 18 : 10);
    return add;
  }

  function miss(lv) {
    lv.combo = 0;
    if (global.AudioSys) {
      global.AudioSys.sfx("bad");
      global.AudioSys.setIntensity(0.2);
    }
    haptic(30);
  }

  Missions.create = function (id, opts) {
    const o = opts || {};
    const twist = o.twist || "";
    if (id === "monday") return monday(twist);
    if (id === "tuesday") return tuesday(twist);
    if (id === "wednesday") return wednesday(twist);
    if (id === "thursday") return thursday(twist);
    if (id === "friday") return friday(twist);
    if (id === "weekend") return weekend(twist);
    if (id === "endless") return endless(o);
    return daily(o);
  };

  function monday(twist) {
    const lv = base("monday", twist === "double" ? 36 : 48);
    lv.lanes = 2;
    lv.pulses = [];
    lv.warmth = 70;
    lv.holding = false;
    lv.power = 0;
    lv.spawn = 0.05;
    lv.beat = 0;
    lv.goal = 100;
    lv.hint = "Tap a lane when the pulse hits the line";
    lv.room = "bedroom";
    return lv;
  }

  function tuesday(twist) {
    const lv = base("tuesday", 55);
    lv.lane = 1;
    lv.y = 0;
    lv.vy = 0;
    lv.slide = 0;
    lv.dist = 0;
    lv.speed = twist === "double" ? 7.2 : 4.6;
    lv.items = [];
    lv.spawn = 0.2;
    lv.freeze = 0;
    lv.light = 0;
    lv.route = "low";
    lv.goal = 100;
    lv.hint = "Swipe to change lane, hop or slide";
    lv.room = "hall";
    lv.snack = 0;
    return lv;
  }

  function wednesday(twist) {
    const lv = base("wednesday", 50);
    lv.cards = [];
    lv.spawn = 0.15;
    lv.prod = 8;
    lv.goal = 100;
    lv.hint = "Swipe left to bin and right to keep";
    lv.room = "bedroom";
    lv.drag = null;
    return lv;
  }

  function thursday(twist) {
    const lv = base("thursday", 60);
    lv.phase = "out";
    lv.x = 40;
    lv.y = 620;
    lv.vy = 0;
    lv.ground = true;
    lv.slide = 0;
    lv.bag = false;
    lv.snacks = 0;
    lv.seen = 0;
    lv.hide = false;
    lv.mum = 300;
    lv.mumDir = 1;
    lv.goal = 100;
    lv.hint = "Tap to jump and hold to slide";
    lv.room = "door";
    lv.timer = twist === "double" ? 16 : 22;
    return lv;
  }

  function friday(twist) {
    const lv = base("friday", 70);
    lv.qi = 0;
    lv.escape = 0;
    lv.suspicion = 10;
    lv.looking = false;
    lv.lookT = 2.4;
    lv.moved = false;
    lv.goal = 100;
    lv.hint = "Answer, then edge out while they write";
    lv.room = "office";
    lv.qs = questions();
    return lv;
  }

  function weekend(twist) {
    const lv = base("weekend", 75);
    lv.px = 195;
    lv.py = 560;
    lv.hp = 100;
    lv.xp = 0;
    lv.level = 1;
    lv.need = 8;
    lv.wave = 1;
    lv.spawn = 0.5;
    lv.foes = [];
    lv.shots = [];
    lv.gems = [];
    lv.upgrades = { throwRate: 0.7, arc: 1, shield: 0, snack: 0 };
    lv.choice = null;
    lv.dnd = 0;
    lv.boss = false;
    lv.goal = 100;
    lv.hint = "Drag to move. Throws happen on their own";
    lv.room = "lounge";
    lv.calm = 0;
    return lv;
  }

  function endless(opts) {
    const lv = base("endless", 999);
    lv.burst = 0;
    lv.order = ["monday", "tuesday", "wednesday", "thursday", "friday", "weekend"];
    lv.inner = Missions.create(lv.order[0], { twist: "" });
    lv.inner.limit = 24;
    lv.mult = 1;
    lv.bank = 0;
    lv.rest = false;
    lv.goal = 9999;
    lv.hint = "Bursts change. Bank at a rest or push on";
    lv.room = lv.inner.room;
    lv.seed = opts.seed || 1;
    return lv;
  }

  function daily(opts) {
    const seed = opts.seed || 1;
    const ids = ["monday", "tuesday", "wednesday", "thursday", "friday", "weekend"];
    const twists = ["double", "noblanket", "snacks", ""];
    const id = ids[seed % ids.length];
    const twist = twists[seed % twists.length];
    const lv = Missions.create(id, { twist: twist });
    lv.dailyId = id;
    lv.twist = twist;
    lv.hint = twist === "double" ? "Daily twist. Double speed" : twist === "noblanket" ? "Daily twist. No blanket" : twist === "snacks" ? "Daily twist. Snacks only" : "Daily vibe";
    lv.id = "daily";
    lv.innerId = id;
    return lv;
  }

  function questions() {
    return [
      { q: "So what do you do all day?", a: ["Rest with intent", "I am between alarms", "I start Monday"] },
      { q: "Where do you see yourself?", a: ["Still horizontal", "Near the fridge", "In a meeting"] },
      { q: "Can you start tomorrow?", a: ["Tomorrow is a myth", "After this snack", "Yes, bright and early"] },
      { q: "Any experience?", a: ["Five years of lie ins", "I reply to mates", "I love spreadsheets"] },
    ];
  }

  function cardPool() {
    return [
      { title: "Job centre", body: "Please confirm you are looking", keep: false, tell: "" },
      { title: "Recruiter", body: "Quick call about a role", keep: false, tell: "" },
      { title: "Unknown", body: "Any jobs going mate", keep: false, tell: "" },
      { title: "Best mate", body: "Game tonight?", keep: true, tell: "" },
      { title: "Snack deal", body: "Two for one noodles", keep: true, tell: "" },
      { title: "Game update", body: "Patch is live", keep: true, tell: "" },
      { title: "Best mate", body: "Are you free for a quick interview", keep: false, tell: "The smile is too neat" },
      { title: "Mum", body: "Come down for a minute", keep: false, tell: "" },
    ];
  }

  Missions.update = function (lv, dt, input) {
    if (!lv || lv.done) return;
    if (lv.id === "endless") return updateEndless(lv, dt, input);
    const kind = lv.innerId || lv.id;
    if (kind === "monday") updateMonday(lv, dt, input);
    else if (kind === "tuesday") updateTuesday(lv, dt, input);
    else if (kind === "wednesday") updateWednesday(lv, dt, input);
    else if (kind === "thursday") updateThursday(lv, dt, input);
    else if (kind === "friday") updateFriday(lv, dt, input);
    else updateWeekend(lv, dt, input);
  };

  function finish(lv, win, reason) {
    lv.done = true;
    lv.win = win;
    lv.reason = reason || "";
    if (global.AudioSys) global.AudioSys.setCalm(true);
  }

  function updateMonday(lv, dt, input) {
    lv.time += dt;
    lv.beat += dt;
    if (lv.power > 0) lv.power -= dt;
    if (lv.time > 12) lv.lanes = 3;
    if (lv.time > 26) lv.lanes = 4;
    const gap = lv.time > 30 ? 0.42 : lv.time > 14 ? 0.55 : 0.72;
    lv.spawn -= dt;
    if (lv.spawn <= 0) {
      lv.spawn = gap;
      const lane = (Math.random() * lv.lanes) | 0;
      const fake = lv.time > 20 && Math.random() < 0.16;
      const gold = !fake && Math.random() < 0.08;
      lv.pulses.push({ lane: lane, y: 180, fake: fake, gold: gold, hit: false });
      if (lv.time > 22 && Math.random() < 0.25) lv.pulses.push({ lane: (lane + 1) % lv.lanes, y: 140, fake: false, gold: false, hit: false });
    }
    const speed = 210 + lv.time * 3;
    lv.pulses.forEach(function (p) { if (!p.hit) p.y += speed * dt; });
    if (input.tap) {
      const laneW = 300 / lv.lanes;
      const lane = clamp(Math.floor((input.x - 45) / laneW), 0, lv.lanes - 1);
      let best = null;
      let bestD = 999;
      lv.pulses.forEach(function (p) {
        if (p.hit || p.lane !== lane) return;
        const d = Math.abs(p.y - 640);
        if (d < bestD) { bestD = d; best = p; }
      });
      if (best && bestD < 78) {
        best.hit = true;
        if (best.fake) {
          miss(lv);
          lv.warmth -= 8;
        } else {
          const perfect = bestD < 28 || lv.power > 0;
          hitCombo(lv, perfect);
          lv.flash = perfect ? 0.18 : 0.08;
          if (best.gold) {
            lv.power = 8;
            if (global.AudioSys) global.AudioSys.setIntensity(1);
          }
          lv.warmth = clamp(lv.warmth + 3, 0, 100);
        }
      }
    }
    lv.pulses = lv.pulses.filter(function (p) {
      if (!p.hit && p.y > 700) {
        if (!p.fake) {
          miss(lv);
          lv.warmth -= 7;
        }
        return false;
      }
      return !p.hit || p.y < 760;
    });
    if (input.hold && lv.twist !== "noblanket") lv.warmth = clamp(lv.warmth + dt * 8, 0, 100);
    else lv.warmth = clamp(lv.warmth - dt * 3.2, 0, 100);
    if (lv.flash > 0) lv.flash -= dt;
    if (lv.progress >= lv.goal) finish(lv, true);
    else if (lv.warmth <= 0) finish(lv, false, "The duvet lost the fight");
    else if (lv.time >= lv.limit) finish(lv, lv.progress > 70, lv.progress > 70 ? "" : "The alarm choir won");
  }

  function updateTuesday(lv, dt, input) {
    lv.time += dt;
    if (lv.freeze > 0) lv.freeze -= dt;
    if (lv.light > 0) lv.light -= dt;
    if (lv.slide > 0) lv.slide -= dt;
    if (input.swipe === "left") lv.lane = clamp(lv.lane - 1, 0, 2);
    if (input.swipe === "right") lv.lane = clamp(lv.lane + 1, 0, 2);
    if (input.swipe === "up" && lv.y <= 0.01) lv.vy = 7.2;
    if (input.swipe === "down") lv.slide = 0.45;
    lv.vy -= 18 * dt;
    lv.y = Math.max(0, lv.y + lv.vy * dt);
    if (lv.y === 0) lv.vy = 0;
    const spd = lv.speed + lv.time * 0.04;
    if (lv.freeze <= 0 && lv.light <= 0) lv.dist += spd * dt;
    lv.spawn -= dt;
    if (lv.spawn <= 0) {
      lv.spawn = Math.max(0.45, 0.9 - lv.time * 0.008);
      const kindRoll = Math.random();
      const kind = kindRoll > 0.82 ? "cat" : kindRoll > 0.64 ? "laundry" : kindRoll > 0.5 ? "vac" : "snack";
      lv.items.push({ kind: kind, lane: (Math.random() * 3) | 0, z: 18, taken: false });
      if (lv.time > 16 && Math.random() < 0.2) lv.light = 1.6;
    }
    lv.items.forEach(function (it) { it.z -= spd * dt; });
    lv.items.forEach(function (it) {
      if (it.taken || it.z > 1.3 || it.z < 0.2) return;
      if (it.lane !== lv.lane) return;
      if (it.kind === "snack") {
        it.taken = true;
        lv.snack += 1;
        hitCombo(lv, lv.y < 0.05);
        lv.progress = clamp(lv.dist / 1.6, 0, 100);
      } else if (it.kind === "laundry" && lv.y < 0.7) {
        it.taken = true;
        miss(lv);
        lv.progress = Math.max(0, lv.progress - 4);
      } else if (it.kind === "cat" && lv.slide <= 0) {
        it.taken = true;
        miss(lv);
      } else if (it.kind === "vac" && lv.y < 0.4 && lv.slide <= 0) {
        it.taken = true;
        miss(lv);
      } else if (it.kind !== "snack") {
        it.taken = true;
        hitCombo(lv, true);
        lv.score += 12;
      }
    });
    if (lv.light > 0 && lv.slide <= 0 && lv.freeze <= 0) {
      lv.freeze = 0.01;
      miss(lv);
      lv.light = 0;
    }
    lv.items = lv.items.filter(function (it) { return it.z > -1; });
    lv.progress = clamp((lv.dist / 90) * 100, 0, 100);
    if (lv.progress >= 100) finish(lv, true);
    else if (lv.time >= lv.limit) finish(lv, false, "Mum reached the landing");
  }

  function updateWednesday(lv, dt, input) {
    lv.time += dt;
    lv.spawn -= dt;
    const pace = Math.max(0.38, 0.95 - lv.time * 0.012);
    if (lv.spawn <= 0 && lv.cards.length < 3) {
      lv.spawn = pace;
      const pool = cardPool();
      const src = pool[(Math.random() * pool.length) | 0];
      const disguised = lv.time > 12 && Math.random() < 0.28 && src.keep;
      lv.cards.push({
        title: disguised ? "Best mate" : src.title,
        body: disguised ? "Fancy a quick chat about openings" : src.body,
        keep: disguised ? false : src.keep,
        tell: disguised ? "Too keen for a mate" : src.tell,
        x: 0,
        y: 0,
      });
    }
    if (input.swipe === "left" || input.swipe === "right") {
      const card = lv.cards[0];
      if (card) {
        const keep = input.swipe === "right";
        lv.cards.shift();
        if (keep === card.keep) {
          hitCombo(lv, lv.combo > 0 && lv.combo % 5 === 4);
          lv.prod = clamp(lv.prod - 2, 0, 100);
        } else {
          miss(lv);
          lv.prod = clamp(lv.prod + 16, 0, 100);
        }
      }
    }
    if (lv.flash > 0) lv.flash -= dt;
    if (lv.progress >= lv.goal) finish(lv, true);
    else if (lv.prod >= 100) finish(lv, false, "The inbox made you employable");
    else if (lv.time >= lv.limit) finish(lv, lv.progress >= 70, "The phone won the afternoon");
  }

  function updateThursday(lv, dt, input) {
    lv.time += dt;
    lv.timer -= dt;
    if (input.tap && lv.ground) { lv.vy = 520; lv.ground = false; }
    if (input.hold) lv.slide = 0.2;
    else lv.slide = Math.max(0, lv.slide - dt);
    lv.vy -= 1400 * dt;
    lv.y += lv.vy * dt;
    if (lv.y >= 620) { lv.y = 620; lv.vy = 0; lv.ground = true; }
    const dir = lv.phase === "out" ? 1 : -1;
    const speed = (lv.bag ? 150 : 190) * (lv.slide > 0 ? 1.15 : 1);
    if (!lv.hide) lv.x += dir * speed * dt;
    if (lv.phase === "out" && lv.x > 330) {
      lv.bag = true;
      lv.phase = "back";
      lv.hint = "Carry it back and hide from the torch";
      hitCombo(lv, true);
    }
    lv.mum += lv.mumDir * (80 + lv.time) * dt;
    if (lv.mum > 340 || lv.mum < 40) lv.mumDir *= -1;
    const nearMum = Math.abs(lv.x - lv.mum) < 36;
    if (lv.phase === "back" && nearMum && !lv.hide && lv.slide <= 0) {
      lv.seen += dt;
      if (lv.seen > 0.35) {
        lv.snacks = 0;
        finish(lv, false, "Mum caught the takeaway run");
        return;
      }
    } else lv.seen = Math.max(0, lv.seen - dt);
    if (input.hold && lv.phase === "back") lv.hide = true;
    else if (!input.hold) lv.hide = false;
    if (lv.phase === "back" && lv.x < 70) {
      lv.progress = 100;
      lv.score += 80 + lv.snacks * 25;
      finish(lv, true);
      return;
    }
    if (lv.phase === "back" && !lv.hide && Math.random() < dt * 0.4) lv.snacks += 0;
    lv.progress = lv.phase === "out" ? clamp((lv.x / 330) * 50, 0, 50) : clamp(50 + ((330 - lv.x) / 330) * 50, 50, 100);
    if (lv.timer <= 0 && lv.phase === "out") finish(lv, false, "The driver left with the chips");
    else if (lv.time >= lv.limit) finish(lv, false, "The sofa stayed empty");
  }

  function updateFriday(lv, dt, input) {
    lv.time += dt;
    lv.lookT -= dt;
    if (lv.lookT <= 0) {
      lv.looking = !lv.looking;
      lv.lookT = lv.looking ? 1.5 : 2.1 - Math.min(0.8, lv.time * 0.01);
      lv.moved = false;
    }
    if (input.answer != null && lv.looking === false && lv.qi < lv.qs.length) {
      const pick = input.answer;
      if (pick === 0) { lv.escape += 8; lv.suspicion += 4; lv.score += 40; }
      else if (pick === 1) { lv.escape += 5; lv.suspicion += 1; lv.score += 55; }
      else { lv.escape += 2; lv.suspicion += 12; lv.score += 10; }
      lv.qi += 1;
      hitCombo(lv, pick === 1);
    }
    if (input.tap && lv.looking) {
      lv.escape += 7;
      lv.score += 15;
      lv.moved = true;
      hitCombo(lv, false);
    } else if (input.tap && !lv.looking) {
      lv.suspicion += 10;
      miss(lv);
    }
    if (!lv.looking) lv.suspicion += dt * 1.1;
    lv.progress = clamp(lv.escape, 0, 100);
    if (lv.escape >= 100) finish(lv, true);
    else if (lv.suspicion >= 100) finish(lv, false, "They offered a start date");
    else if (lv.time >= lv.limit) finish(lv, false, "The interview ran long");
  }

  function updateWeekend(lv, dt, input) {
    if (lv.choice) return;
    lv.time += dt;
    if (lv.dnd > 0) lv.dnd -= dt;
    if (lv.calm > 0) {
      lv.calm -= dt;
      if (global.AudioSys) global.AudioSys.setCalm(true);
      if (lv.calm <= 0 && global.AudioSys) global.AudioSys.setCalm(false);
      return;
    }
    if (input.drag) {
      lv.px = clamp(input.x, 36, 354);
      lv.py = clamp(input.y, 180, 760);
    }
    lv.spawn -= dt;
    if (lv.spawn <= 0) {
      lv.spawn = Math.max(0.28, 0.9 - lv.wave * 0.06);
      const kinds = ["chore", "recruit", "alarm", "relative", "door"];
      lv.foes.push({
        kind: kinds[(Math.random() * Math.min(kinds.length, 2 + lv.wave)) | 0],
        x: Math.random() < 0.5 ? 20 : 370,
        y: 200 + Math.random() * 480,
        hp: 2 + lv.wave,
      });
    }
    if (lv.time > 18 && lv.wave < 4) lv.wave = 2;
    if (lv.time > 36 && lv.wave < 4) lv.wave = 3;
    if (lv.time > 52 && !lv.boss) {
      lv.boss = true;
      lv.foes.push({ kind: "dinner", x: 195, y: 180, hp: 28, boss: true });
    }
    lv.throwT = (lv.throwT || 0) - dt;
    if (lv.throwT <= 0) {
      lv.throwT = lv.upgrades.throwRate;
      let target = null;
      let best = 9999;
      lv.foes.forEach(function (f) {
        const d = Math.hypot(f.x - lv.px, f.y - lv.py);
        if (d < best) { best = d; target = f; }
      });
      if (target) lv.shots.push({ x: lv.px, y: lv.py, tx: target.x, ty: target.y, life: 0.35 });
    }
    lv.shots.forEach(function (s) {
      s.life -= dt;
      s.x += (s.tx - s.x) * dt * 8;
      s.y += (s.ty - s.y) * dt * 8;
      lv.foes.forEach(function (f) {
        if (Math.hypot(f.x - s.x, f.y - s.y) < 22 * lv.upgrades.arc) f.hp -= 1;
      });
    });
    lv.shots = lv.shots.filter(function (s) { return s.life > 0; });
    lv.foes.forEach(function (f) {
      const a = Math.atan2(lv.py - f.y, lv.px - f.x);
      const sp = f.boss ? 28 : 46 + lv.wave * 6;
      f.x += Math.cos(a) * sp * dt;
      f.y += Math.sin(a) * sp * dt;
      if (Math.hypot(f.x - lv.px, f.y - lv.py) < 28 && lv.dnd <= 0) {
        lv.hp -= (lv.upgrades.shield ? 8 : 16) * dt;
      }
    });
    const kept = [];
    lv.foes.forEach(function (f) {
      if (f.hp <= 0) {
        lv.gems.push({ x: f.x, y: f.y });
        lv.score += f.boss ? 200 : 12;
        if (f.boss) lv.calm = 3;
      } else kept.push(f);
    });
    lv.foes = kept;
    lv.gems = lv.gems.filter(function (g) {
      if (Math.hypot(g.x - lv.px, g.y - lv.py) < 34) {
        lv.xp += 1;
        if (Math.random() < 0.08) lv.dnd = 10;
        return false;
      }
      g.x += (lv.px - g.x) * dt * 2;
      g.y += (lv.py - g.y) * dt * 2;
      return true;
    });
    if (lv.xp >= lv.need) {
      lv.xp = 0;
      lv.level += 1;
      lv.need += 4;
      lv.choice = [
        { id: "rate", name: "Faster throws", tag: "toss" },
        { id: "arc", name: "Wider cushions", tag: "toss" },
        { id: "shield", name: "Blanket shield", tag: "cosy" },
      ];
      if (global.AudioSys) global.AudioSys.setCalm(true);
    }
    lv.progress = clamp((lv.time / lv.limit) * 100, 0, 100);
    if (lv.hp <= 0) finish(lv, false, "The living room was reclaimed");
    else if (lv.time >= lv.limit) finish(lv, true);
  }

  function updateEndless(lv, dt, input) {
    if (lv.rest) return;
    lv.time += dt;
    Missions.update(lv.inner, dt, input);
    lv.score = lv.bank + Math.floor(lv.inner.score * lv.mult);
    lv.combo = lv.inner.combo;
    lv.progress = lv.inner.progress;
    lv.room = lv.inner.room;
    lv.hint = lv.inner.hint;
    if (lv.inner.done) {
      if (!lv.inner.win) {
        finish(lv, false, lv.inner.reason || "The lie in ended");
        return;
      }
      lv.bank = lv.score;
      lv.burst += 1;
      lv.mult += 0.25;
      lv.rest = true;
      if (global.AudioSys) global.AudioSys.setCalm(true);
    }
  }

  Missions.chooseUpgrade = function (lv, id) {
    if (!lv || !lv.choice) return;
    if (id === "rate") lv.upgrades.throwRate = Math.max(0.28, lv.upgrades.throwRate - 0.12);
    if (id === "arc") lv.upgrades.arc += 0.35;
    if (id === "shield") lv.upgrades.shield = 1;
    if (lv.upgrades.arc > 1.2 && lv.upgrades.throwRate < 0.5) lv.upgrades.snack = 1;
    lv.choice = null;
    if (global.AudioSys) global.AudioSys.setCalm(false);
  };

  Missions.continueEndless = function (lv, bank) {
    if (!lv || !lv.rest) return;
    if (bank) {
      finish(lv, true);
      return;
    }
    const next = lv.order[lv.burst % lv.order.length];
    lv.inner = Missions.create(next, {});
    lv.inner.limit = Math.max(16, 24 - lv.burst);
    lv.rest = false;
    if (global.AudioSys) {
      global.AudioSys.setCalm(false);
      global.AudioSys.setMood(next === "weekend" ? "weekend" : next);
    }
  };

  Missions.draw = function (ctx, lv, t) {
    if (!lv) return;
    const kind = lv.id === "endless" ? lv.inner : lv;
    if (!kind) return;
    const id = kind.innerId || kind.id;
    ctx.save();
    if (id === "monday") drawMonday(ctx, kind, t);
    else if (id === "tuesday") drawTuesday(ctx, kind);
    else if (id === "wednesday") drawWednesday(ctx, kind);
    else if (id === "thursday") drawThursday(ctx, kind);
    else if (id === "friday") drawFriday(ctx, kind);
    else if (id === "weekend") drawWeekend(ctx, kind);
    if (lv.id === "endless" && lv.rest) {
      ctx.fillStyle = "rgba(0,0,0,0.55)";
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  };

  function drawMonday(ctx, lv) {
    const laneW = 300 / lv.lanes;
    for (let i = 0; i < lv.lanes; i++) {
      ctx.fillStyle = "rgba(8,8,8,0.28)";
      ctx.fillRect(45 + i * laneW, 180, laneW - 8, 500);
      ctx.strokeStyle = "rgba(255,255,255,0.18)";
      ctx.strokeRect(45 + i * laneW, 180, laneW - 8, 500);
    }
    ctx.strokeStyle = "#39FF14";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(40, 640);
    ctx.lineTo(350, 640);
    ctx.stroke();
    lv.pulses.forEach(function (p) {
      if (p.hit) return;
      ctx.fillStyle = p.gold ? "#d8ffd0" : p.fake ? "#666" : "#f2f2f2";
      ctx.beginPath();
      ctx.arc(45 + p.lane * laneW + laneW / 2 - 4, p.y, p.gold ? 18 : 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#111";
      ctx.lineWidth = 2;
      ctx.stroke();
    });
    if (lv.power > 0) {
      ctx.fillStyle = "#39FF14";
      ctx.font = "700 16px Nunito, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Five more minutes", 195, 160);
    }
  }

  function drawTuesday(ctx, lv) {
    lv.items.forEach(function (it) {
      const y = 220 + (18 - it.z) * 28;
      const x = 80 + it.lane * 110;
      ctx.fillStyle = it.kind === "snack" ? "#39FF14" : it.kind === "cat" ? "#ddd" : "#aaa";
      ctx.beginPath();
      ctx.arc(x, y, 14, 0, Math.PI * 2);
      ctx.fill();
    });
    const px = 80 + lv.lane * 110;
    const py = 640 - lv.y * 28;
    ctx.fillStyle = "#f2f2f2";
    ctx.beginPath();
    ctx.arc(px, py, lv.slide > 0 ? 12 : 18, 0, Math.PI * 2);
    ctx.fill();
    if (lv.light > 0) {
      ctx.fillStyle = "rgba(255,220,140,0.18)";
      ctx.fillRect(0, 0, W, H);
    }
  }

  function drawWednesday(ctx, lv) {
    const card = lv.cards[0];
    if (!card) return;
    ctx.fillStyle = "rgba(16,16,16,0.92)";
    round(ctx, 36, 250, 318, 280, 18);
    ctx.fill();
    ctx.fillStyle = "#f5f5f5";
    ctx.font = "700 26px Fredoka, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(card.title, 195, 320);
    ctx.font = "700 16px Nunito, sans-serif";
    ctx.fillStyle = "#d0d0d0";
    wrap(ctx, card.body, 195, 360, 260);
    if (card.tell) {
      ctx.fillStyle = "#39FF14";
      ctx.font = "700 13px Nunito, sans-serif";
      ctx.fillText(card.tell, 195, 470);
    }
    ctx.fillStyle = "#9a9a9a";
    ctx.fillText("Bin", 80, 560);
    ctx.fillText("Keep", 310, 560);
  }

  function drawThursday(ctx, lv) {
    ctx.fillStyle = "#39FF14";
    ctx.fillRect(330, 560, 18, 70);
    ctx.fillStyle = "#f2f2f2";
    ctx.beginPath();
    ctx.arc(lv.x, lv.y, lv.slide > 0 ? 12 : 18, 0, Math.PI * 2);
    ctx.fill();
    if (lv.phase === "back") {
      ctx.fillStyle = "rgba(255,230,160,0.85)";
      ctx.beginPath();
      ctx.arc(lv.mum, 600, 10, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawFriday(ctx, lv) {
    ctx.fillStyle = lv.looking ? "#39FF14" : "#f0c27a";
    ctx.font = "700 16px Nunito, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(lv.looking ? "They are writing. Move now" : "They are looking up", 195, 200);
  }

  function drawWeekend(ctx, lv) {
    lv.gems.forEach(function (g) {
      ctx.fillStyle = "#39FF14";
      ctx.beginPath();
      ctx.arc(g.x, g.y, 6, 0, Math.PI * 2);
      ctx.fill();
    });
    lv.foes.forEach(function (f) {
      ctx.fillStyle = f.boss ? "#f2f2f2" : "#c8c8c8";
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.boss ? 26 : 14, 0, Math.PI * 2);
      ctx.fill();
    });
    lv.shots.forEach(function (s) {
      ctx.fillStyle = "#39FF14";
      ctx.fillRect(s.x - 4, s.y - 4, 8, 8);
    });
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(lv.px, lv.py, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#39FF14";
    ctx.fillRect(lv.px - 8, lv.py - 4, 16, 8);
    if (lv.dnd > 0) {
      ctx.strokeStyle = "#39FF14";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(lv.px, lv.py, 26, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function round(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrap(ctx, text, x, y, max) {
    const words = text.split(" ");
    let line = "";
    let yy = y;
    words.forEach(function (word) {
      const test = line ? line + " " + word : word;
      if (ctx.measureText(test).width > max && line) {
        ctx.fillText(line, x, yy);
        line = word;
        yy += 22;
      } else line = test;
    });
    if (line) ctx.fillText(line, x, yy);
  }

  Missions.questions = questions;
  global.Missions = Missions;
})(window);
