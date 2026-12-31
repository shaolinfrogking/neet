/* Third person missions inside the house. */
(function (global) {
  const THREE = global.THREE;
  const House = function () { return global.NeetHouse; };

  const DAYS = {
    monday: { title: "Back to bed", par: 80, start: { x: -3.2, z: -0.4, y: 2.55, yaw: 2.4 } },
    tuesday: { title: "Midnight snack", par: 110, start: { x: -3.3, z: -1.1, y: 2.55, yaw: 0.9 } },
    wednesday: { title: "Pretend you are out", par: 130, start: { x: -2.6, z: -1.0, y: 2.55, yaw: 2.2 } },
    thursday: { title: "Front door first", par: 90, start: { x: -3.4, z: -1.1, y: 2.55, yaw: 2.3 } },
    friday: { title: "Garden escape", par: 100, start: { x: -3.2, z: -0.8, y: 2.55, yaw: 2.1 } },
  };

  const LINES = {
    mum: ["I heard that.", "Who is walking about?", "Back to bed.", "Is someone downstairs?"],
    dad: ["Was that the door?", "I will get it.", "What have you got there?"],
    visitor: ["Anyone home?", "I only need a quick word.", "The lights are on."],
  };

  const Play = {
    active: false,
    day: "monday",
    time: 0,
    alert: 0,
    spotted: false,
    hidden: "",
    carrying: "",
    done: false,
    failed: false,
    failReason: "",
    objective: "",
    actionLabel: "Use",
    yaw: 0.4,
    pitch: 0.28,
    player: null,
    actors: [],
    items: [],
    coins: [],
    collected: 0,
    noise: 0,
    dadDoor: 0,
    visitorPhase: 0,
    snack: false,
    evidence: 0,
  };

  function house() { return global.NeetHouse; }

  function dist(a, b) {
    const dx = a.x - b.x;
    const dz = a.z - b.z;
    return Math.sqrt(dx * dx + dz * dz);
  }

  function makeActor(kind, x, y, z) {
    const H = house();
    const src = H.chars[kind === "mum" ? "mum" : kind === "dad" ? "dad" : kind === "visitor" ? "visitor" : "napper"];
    const group = new THREE.Group();
    let mixer = null;
    let actions = {};
    if (src) {
      const model = global.cloneSkinned ? global.cloneSkinned(src.scene) : src.scene.clone(true);
      const box = new THREE.Box3().setFromObject(model);
      const height = Math.max(0.2, box.max.y - box.min.y);
      model.scale.multiplyScalar(1.72 / height);
      model.updateMatrixWorld(true);
      const fitted = new THREE.Box3().setFromObject(model);
      model.position.y -= fitted.min.y;
      group.add(model);
      mixer = new THREE.AnimationMixer(model);
      (src.animations || []).forEach(function (clip) {
        actions[clip.name] = mixer.clipAction(clip);
      });
    } else {
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.9, 4, 8), new THREE.MeshStandardMaterial({ color: 0xcccccc }));
      body.position.y = 0.85;
      group.add(body);
    }
    group.position.set(x, y, z);
    H.scene.add(group);
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(1.7, 4.6, 18, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })
    );
    cone.rotation.x = -Math.PI / 2;
    cone.position.set(0, 0.04, 2.15);
    cone.scale.set(1, 1, 0.18);
    if (kind !== "player") group.add(cone);
    return {
      kind: kind,
      group: group,
      mixer: mixer,
      actions: actions,
      current: "",
      x: x, y: y, z: z,
      yaw: 0,
      speed: 0,
      route: [],
      routeIndex: 0,
      wait: 0,
      bubble: "",
      bubbleT: 0,
      search: 0,
    };
  }

  function clipName(actor, want) {
    const keys = Object.keys(actor.actions);
    const hit = keys.find(function (name) { return name.toLowerCase().indexOf(want) >= 0; });
    return hit || keys[0];
  }

  function playClip(actor, want, fade) {
    if (!actor.mixer) return;
    const name = clipName(actor, want);
    if (!name || actor.current === name) return;
    const next = actor.actions[name];
    const prev = actor.current ? actor.actions[actor.current] : null;
    if (prev) prev.fadeOut(fade || 0.18);
    next.reset().fadeIn(fade || 0.18).play();
    actor.current = name;
  }

  function tint(actor, hex) {
    actor.group.traverse(function (obj) {
      if (!obj.isMesh || !obj.material) return;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach(function (m) {
        if (!m.color) return;
        m.color.offsetHSL(0, 0, 0);
        m.emissive = new THREE.Color(hex);
        m.emissiveIntensity = 0.08;
      });
    });
  }

  function clearActors() {
    const H = house();
    if (Play.player) H.scene.remove(Play.player.group);
    Play.actors.forEach(function (a) { H.scene.remove(a.group); });
    Play.items.forEach(function (item) { if (item.mesh) H.scene.remove(item.mesh); });
    Play.coins.forEach(function (coin) { if (coin.mesh) H.scene.remove(coin.mesh); });
    Play.player = null;
    Play.actors = [];
    Play.items = [];
    Play.coins = [];
  }

  function marker(color, x, y, z, scale) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(scale || 0.12, 12, 10),
      new THREE.MeshStandardMaterial({ color: color, emissive: color, emissiveIntensity: 0.7, roughness: 0.35 })
    );
    mesh.position.set(x, y, z);
    house().scene.add(mesh);
    return mesh;
  }

  function addItem(id, label, x, y, z, color) {
    Play.items.push({ id: id, label: label, x: x, y: y, z: z, taken: false, mesh: marker(color, x, y + 0.55, z, 0.11) });
  }

  function addCoin(x, y, z) {
    Play.coins.push({ x: x, y: y, z: z, taken: false, mesh: marker(0x39ff14, x, y + 0.4, z, 0.08) });
  }

  function setupMission(day) {
    const U = house().UPPER;
    if (day === "monday") {
      addItem("alarm1", "Turn off", -1.5, U, -3.4, 0xff5a4a);
      addItem("alarm2", "Turn off", -5.6, U, -3.3, 0xff5a4a);
      addItem("alarm3", "Turn off", -5.9, U, 0.2, 0xff5a4a);
      addItem("alarm4", "Turn off", 1.4, U, 0.4, 0xff5a4a);
      addItem("bed", "Get in", -4.3, U, -2.3, 0xf2f2f2);
      addCoin(-2.2, U, -3.6);
      addCoin(-5.4, U, 2.3);
      addCoin(1.6, U, -0.6);
      Play.actors.push(makeActor("mum", 1.5, U, 0.2));
      Play.actors[0].route = [
        { x: 1.6, z: 0.2 }, { x: 1.5, z: 2.2 }, { x: 0.4, z: 1.0 }, { x: 1.6, z: -0.6 },
      ];
    } else if (day === "tuesday") {
      addItem("fridge", "Open fridge", 6.35, 0, -3.4, 0x9ad7ff);
      addItem("bed", "Get in", -4.3, U, -2.3, 0xf2f2f2);
      addCoin(5.2, 0, -0.4);
      addCoin(-3.2, 0, 2.6);
      addCoin(-1.2, U, 1.8);
      Play.actors.push(makeActor("mum", 4.8, 0, -1.2));
      Play.actors[0].route = [
        { x: 5.0, z: -1.4 }, { x: 4.2, z: 0.4 }, { x: 1.4, z: 0.6 }, { x: -2.2, z: 0.8 }, { x: -3.6, z: -1.5 }, { x: 1.2, z: -0.4 },
      ];
    } else if (day === "wednesday") {
      addItem("laptop", "Hide laptop", -1.5, U, -3.4, 0xffd27a);
      addItem("shoes", "Hide shoes", 0.45, 0, 4.4, 0xffd27a);
      addItem("cv", "Hide CV", 5.15, 0, -1.5, 0xffd27a);
      addItem("wardrobe", "Hide", -5.5, U, 1.7, 0xc8c8c8);
      addCoin(-5.2, U, -3.8);
      addCoin(6.4, 0, 0.4);
      addCoin(-4.8, 0, 3.6);
      Play.actors.push(makeActor("mum", -2.4, 0, 0.4));
      Play.actors[0].route = [{ x: -2.6, z: 0.2 }, { x: -3.8, z: 2.4 }, { x: 1.2, z: 1.0 }, { x: 4.6, z: -0.6 }];
      Play.actors.push(makeActor("visitor", 0.55, 0, 6.4));
      Play.actors[1].route = [{ x: 0.55, z: 4.6 }, { x: 0.7, z: 1.2 }, { x: -2.4, z: 0.6 }, { x: 5.0, z: -1.2 }, { x: 0.55, z: 4.8 }];
      Play.actors[1].wait = 8;
    } else if (day === "thursday") {
      addItem("bag", "Grab bag", 0.55, 0, 4.85, 0xffb15a);
      addItem("bed", "Hide bag", -4.3, U, -2.3, 0xf2f2f2);
      addCoin(0.4, 0, 2.2);
      addCoin(-2.8, 0, -2.4);
      addCoin(2.2, U, 1.4);
      Play.actors.push(makeActor("dad", -3.2, 0, -2.2));
      Play.actors[0].route = [{ x: -3.4, z: -2.0 }, { x: -2.2, z: 1.2 }, { x: 1.2, z: 2.4 }];
      Play.dadDoor = 0;
    } else if (day === "friday") {
      addItem("gate", "Leave", 3.05, 0, 11.5, 0x39ff14);
      addCoin(-4.6, 0, 4.2);
      addCoin(-1.4, 0, 8.6);
      addCoin(5.6, 0, 9.4);
      Play.actors.push(makeActor("mum", 1.2, 0, 3.6));
      Play.actors[0].route = [{ x: 1.2, z: 3.4 }, { x: -2.4, z: 2.2 }, { x: -3.6, z: 0.2 }, { x: 1.4, z: 0.4 }, { x: 4.8, z: -0.8 }];
      Play.actors.push(makeActor("visitor", 0.55, 0, 6.2));
      Play.actors[1].route = [{ x: 0.55, z: 4.7 }, { x: 0.6, z: 3.4 }];
    }
  }

  function objectiveText() {
    const left = Play.items.filter(function (item) { return !item.taken && item.id !== "bed" && item.id !== "wardrobe" && item.id !== "gate"; });
    if (Play.day === "monday") {
      const alarms = Play.items.filter(function (item) { return item.id.indexOf("alarm") === 0 && !item.taken; }).length;
      return alarms ? "Turn off the alarms. " + alarms + " left" : "Get back into bed";
    }
    if (Play.day === "tuesday") return Play.snack ? "Get back to bed with the snack" : "Reach the fridge without being seen";
    if (Play.day === "wednesday") {
      if (Play.evidence < 3) return "Hide the evidence. " + (3 - Play.evidence) + " left";
      return "Stay hidden until he leaves";
    }
    if (Play.day === "thursday") return Play.carrying ? "Sneak the bag back upstairs" : "Reach the front door before Dad";
    if (Play.day === "friday") return "Slip out through the garden gate";
    return left.length ? "Keep going" : "Finish";
  }

  function nearItem() {
    const p = Play.player;
    let best = null;
    let bestD = 1.15;
    Play.items.forEach(function (item) {
      if (item.taken) return;
      if (Math.abs(item.y - p.y) > 1.2) return;
      const d = dist(p, item);
      if (d < bestD) { bestD = d; best = item; }
    });
    return best;
  }

  function hideSpot() {
    const p = Play.player;
    const spots = [
      { id: "duvet", x: -4.3, y: house().UPPER, z: -2.3 },
      { id: "wardrobe", x: -5.55, y: house().UPPER, z: 1.7 },
      { id: "sofa", x: -3.5, y: 0, z: 1.55 },
    ];
    for (let i =  spots.length - 1; i >= 0; i--) {
      const s = spots[i];
      if (Math.abs(s.y - p.y) < 1 && dist(p, s) < 1.05) return s;
    }
    return null;
  }

  Play.actionHint = function () {
    if (!Play.player || Play.done) return "";
    if (Play.hidden) return "Leave";
    const item = nearItem();
    if (item) {
      if (item.id === "bed" && Play.day === "monday" && Play.items.some(function (it) { return it.id.indexOf("alarm") === 0 && !it.taken; })) return "";
      if (item.id === "bed" && Play.day === "tuesday" && !Play.snack) return "";
      if (item.id === "bed" && Play.day === "thursday" && !Play.carrying) return "";
      return item.label;
    }
    if (hideSpot()) return "Hide";
    return "";
  };

  Play.use = function () {
    if (!Play.active || Play.done) return;
    if (Play.hidden) {
      Play.hidden = "";
      Play.player.group.visible = true;
      return;
    }
    const item = nearItem();
    if (item) {
      if (item.id.indexOf("alarm") === 0) {
        item.taken = true;
        item.mesh.visible = false;
        if (global.AudioSys) AudioSys.sfx("tap");
        return;
      }
      if (item.id === "fridge" && !Play.snack) {
        Play.snack = true;
        item.taken = true;
        item.mesh.visible = false;
        Play.carrying = "snack";
        if (global.AudioSys) AudioSys.sfx("coin");
        return;
      }
      if (item.id === "laptop" || item.id === "shoes" || item.id === "cv") {
        item.taken = true;
        item.mesh.visible = false;
        Play.evidence += 1;
        if (global.AudioSys) AudioSys.sfx("good");
        return;
      }
      if (item.id === "bag" && !Play.carrying) {
        Play.carrying = "bag";
        item.taken = true;
        item.mesh.visible = false;
        if (global.AudioSys) AudioSys.sfx("door");
        return;
      }
      if (item.id === "bed") {
        if (Play.day === "monday" && Play.items.every(function (it) { return it.id.indexOf("alarm") !== 0 || it.taken; })) Play.finish(true);
        if (Play.day === "tuesday" && Play.snack) Play.finish(true);
        if (Play.day === "thursday" && Play.carrying === "bag") Play.finish(true);
        return;
      }
      if (item.id === "gate" && Play.day === "friday") {
        Play.finish(true);
        return;
      }
    }
    const spot = hideSpot();
    if (spot) {
      Play.hidden = spot.id;
      Play.player.group.visible = false;
      if (global.AudioSys) AudioSys.sfx("swipe");
    }
  };

  Play.finish = function (won) {
    if (Play.done) return;
    Play.done = true;
    Play.failed = !won;
    if (!won) Play.failReason = Play.failReason || "You were spotted";
    if (global.AudioSys) {
      AudioSys.sfx(won ? "win" : "lose");
      AudioSys.setStealth(0);
      AudioSys.setMood(won ? "win" : "menu");
    }
  };

  function moveActor(actor, dt, tx, tz, speed) {
    const dx = tx - actor.x;
    const dz = tz - actor.z;
    const len = Math.sqrt(dx * dx + dz * dz) || 1;
    if (len < 0.12) return true;
    const step = Math.min(len, speed * dt);
    const nx = actor.x + dx / len * step;
    const nz = actor.z + dz / len * step;
    const H = house();
    if (!H.blocked(nx, actor.z, actor.y, 0.26)) actor.x = nx;
    if (!H.blocked(actor.x, nz, actor.y, 0.26)) actor.z = nz;
    actor.y = H.floorY(actor.x, actor.z, actor.y);
    actor.yaw = Math.atan2(dx, dz);
    actor.group.position.set(actor.x, actor.y, actor.z);
    actor.group.rotation.y = actor.yaw;
    playClip(actor, speed > 1.6 ? "run" : "walk");
    return false;
  }

  function sees(actor, player) {
    if (Play.hidden) return false;
    const dx = player.x - actor.x;
    const dz = player.z - actor.z;
    const dy = player.y - actor.y;
    const flat = Math.sqrt(dx * dx + dz * dz);
    if (flat > 6.4 || Math.abs(dy) > 1.6) return false;
    const facing = Math.atan2(dx, dz);
    let diff = facing - actor.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) > 0.62) return false;
    return !house().lineBlocked(actor.x, actor.y + 1.4, actor.z, player.x, player.y + 1.2, player.z, false);
  }

  function updatePatrol(actor, dt) {
    if (actor.wait > 0) {
      actor.wait -= dt;
      playClip(actor, "idle");
      return;
    }
    if (!actor.route.length) {
      playClip(actor, "idle");
      return;
    }
    const target = actor.route[actor.routeIndex % actor.route.length];
    const arrived = moveActor(actor, dt, target.x, target.z, actor.kind === "visitor" ? 1.15 : 1.05);
    if (arrived) {
      actor.routeIndex += 1;
      actor.wait = 1.1;
      const lines = LINES[actor.kind] || LINES.mum;
      if (Math.random() < 0.45) {
        actor.bubble = lines[Math.floor(Math.random() * lines.length)];
        actor.bubbleT = 2.2;
      }
    }
    if (actor.bubbleT > 0) actor.bubbleT -= dt;
  }

  function updateCamera(dt) {
    const H = house();
    const p = Play.player;
    const cy = p.y + 1.85 + Math.sin(Play.pitch) * 1.3;
    const swings = [0, 0.45, -0.45, 0.9, -0.9, 1.4, -1.4, 2.1, -2.1, 3.14];
    const dists = Play.hidden ? [3.2, 2.4] : [4.6, 3.5, 2.5];
    let cx = p.x - Math.sin(Play.yaw) * 1.8;
    let cz = p.z - Math.cos(Play.yaw) * 1.8;
    let found = false;
    const sameFloor = function (tx, tz) {
      if (H.onStairs(p.x, p.z)) return H.onStairs(tx, tz) || Math.abs(H.floorY(tx, tz, p.y) - p.y) < 0.55;
      return Math.abs(H.floorY(tx, tz, p.y) - p.y) < 0.4;
    };
    for (let s = 0; s < swings.length && !found; s++) {
      const yaw = Play.yaw + swings[s];
      for (let d = 0; d < dists.length; d++) {
        const tx = p.x - Math.sin(yaw) * dists[d];
        const tz = p.z - Math.cos(yaw) * dists[d];
        if (!sameFloor(tx, tz)) continue;
        if (!H.blocked(tx, tz, p.y, 0.16) && !H.lineBlocked(p.x, p.y + 1.4, p.z, tx, cy, tz, true)) {
          cx = tx;
          cz = tz;
          found = true;
          break;
        }
      }
    }
    if (!found) {
      cx = p.x - Math.sin(Play.yaw) * 1.5;
      cz = p.z - Math.cos(Play.yaw) * 1.5;
    }
    H.camera.position.lerp(new THREE.Vector3(cx, cy, cz), 1 - Math.pow(0.001, dt));
    H.camera.lookAt(p.x, p.y + 1.25, p.z);
  }

  Play.start = function (day, look) {
    const H = house();
    clearActors();
    Play.active = true;
    Play.day = DAYS[day] ? day : "monday";
    Play.time = 0;
    Play.alert = 0;
    Play.spotted = false;
    Play.hidden = "";
    Play.carrying = "";
    Play.done = false;
    Play.failed = false;
    Play.failReason = "";
    Play.collected = 0;
    Play.noise = 0;
    Play.snack = false;
    Play.evidence = 0;
    Play.visitorPhase = 0;
    const start = DAYS[Play.day].start;
    Play.player = makeActor("player", start.x, start.y, start.z);
    Play.player.yaw = start.yaw;
    Play.yaw = start.yaw;
    Play.pitch = 0.32;
    if (look && look.tint) tint(Play.player, look.tint);
    setupMission(Play.day);
    Play.objective = objectiveText();
    H.camera.position.set(start.x, start.y + 2.2, start.z - 3.4);
    if (global.AudioSys) {
      AudioSys.setMood(Play.day);
      AudioSys.setIntensity(0.35);
      AudioSys.setStealth(0);
      AudioSys.setCalm(false);
    }
  };

  Play.stop = function () {
    Play.active = false;
    clearActors();
    if (global.AudioSys) AudioSys.setStealth(0);
  };

  Play.update = function (dt, input) {
    if (!Play.active || !Play.player) return;
    const H = house();
    const p = Play.player;
    if (!Play.done) Play.time += dt;

    if (input) {
      Play.yaw -= (input.lookX || 0) * 0.005;
      Play.pitch = Math.max(0.08, Math.min(0.7, Play.pitch + (input.lookY || 0) * 0.004));
    }

    let moving = false;
    let sprint = false;
    if (!Play.done && !Play.hidden && input) {
      const mx = input.moveX || 0;
      const mz = input.moveZ || 0;
      const mag = Math.min(1, Math.sqrt(mx * mx + mz * mz));
      if (mag > 0.12) {
        moving = true;
        sprint = !!input.sprint || mag > 0.92;
        const speed = sprint ? 3.5 : mag < 0.45 ? 1.15 : 2.15;
        const ang = Math.atan2(mx, mz) + Play.yaw;
        const nx = p.x + Math.sin(ang) * speed * dt;
        const nz = p.z + Math.cos(ang) * speed * dt;
        if (!H.blocked(nx, p.z, p.y, 0.28)) p.x = nx;
        if (!H.blocked(p.x, nz, p.y, 0.28)) p.z = nz;
        p.yaw = ang;
        Play.noise = Math.min(1, Play.noise + (sprint ? 0.8 : 0.15) * dt);
        if (Play.day === "tuesday" && sprint && p.y > 0.2 && p.y < 2.3) Play.noise = 1;
      }
    }
    p.y = H.floorY(p.x, p.z, p.y);
    p.group.position.set(p.x, p.y, p.z);
    p.group.rotation.y = p.yaw;
    const crouch = moving && !sprint && input && Math.hypot(input.moveX || 0, input.moveZ || 0) < 0.45;
    p.group.scale.y = crouch ? 0.72 : 1;
    if (Play.hidden) playClip(p, "sit");
    else if (moving) playClip(p, sprint ? "run" : "walk");
    else playClip(p, "idle");
    if (p.mixer) p.mixer.update(dt);

    Play.noise = Math.max(0, Play.noise - dt * 0.35);

    let seen = false;
    Play.actors.forEach(function (actor) {
      if (Play.day === "wednesday" && actor.kind === "visitor" && Play.evidence < 3) {
        actor.group.position.set(1.3, 0, 6.6);
        playClip(actor, "idle");
      } else if (Play.day === "thursday" && actor.kind === "dad" && !Play.carrying) {
        Play.dadDoor += dt;
        if (Play.dadDoor > 7.5) moveActor(actor, dt, 1.25, 4.6, 1.35);
        else updatePatrol(actor, dt);
        if (Play.dadDoor > 7.5 && dist(actor, { x: 1.25, z: 4.6 }) < 0.4 && !Play.carrying) {
          Play.failReason = "Dad got to the door first";
          Play.finish(false);
        }
      } else {
        updatePatrol(actor, dt);
      }
      if (actor.mixer) actor.mixer.update(dt);
      if (!Play.done && sees(actor, p)) {
        seen = true;
        actor.bubble = actor.kind === "dad" ? "What have you got there?" : actor.kind === "visitor" ? "So you are in." : "I can see you.";
        actor.bubbleT = 1.4;
      } else if (!Play.done && Play.noise > 0.7 && Math.abs(actor.y - p.y) < 1.4 && dist(actor, p) < 7) {
        moveActor(actor, dt, p.x, p.z, 1.4);
      }
    });

    if (!Play.done) {
      if (seen) {
        Play.alert = Math.min(1, Play.alert + dt * 0.55);
        Play.spotted = true;
      } else {
        Play.alert = Math.max(0, Play.alert - dt * 0.28);
      }
      if (Play.alert >= 1) {
        Play.failReason = "You were spotted";
        Play.finish(false);
      }
      if (Play.day === "wednesday" && Play.evidence >= 3 && Play.time > 28 && Play.hidden) {
        Play.finish(true);
      }
      if (Play.day === "wednesday" && Play.evidence >= 3 && Play.time > 42 && !Play.hidden) {
        Play.failReason = "He found you at home";
        Play.finish(false);
      }
    }

    Play.coins.forEach(function (coin) {
      if (coin.taken) return;
      coin.mesh.rotation.y += dt * 2;
      if (Math.abs(coin.y - p.y) < 1.1 && dist(coin, p) < 0.7) {
        coin.taken = true;
        coin.mesh.visible = false;
        Play.collected += 1;
        if (global.AudioSys) AudioSys.sfx("coin");
      }
    });
    Play.items.forEach(function (item) {
      if (!item.taken && item.mesh) item.mesh.position.y = item.y + 0.55 + Math.sin(Play.time * 3) * 0.05;
    });

    Play.objective = objectiveText();
    Play.actionLabel = Play.actionHint();
    updateCamera(dt);
    if (global.AudioSys) {
      AudioSys.setStealth(Play.alert);
      AudioSys.setIntensity(0.3 + Play.alert * 0.6);
    }
  };

  Play.snapshot = function () {
    const p = Play.player;
    return {
      day: Play.day,
      title: DAYS[Play.day] ? DAYS[Play.day].title : "",
      par: DAYS[Play.day] ? DAYS[Play.day].par : 90,
      time: Play.time,
      alert: Play.alert,
      objective: Play.objective,
      action: Play.actionLabel,
      done: Play.done,
      failed: Play.failed,
      failReason: Play.failReason,
      collected: Play.collected,
      spotted: Play.spotted,
      hidden: Play.hidden,
      player: p ? { x: p.x, y: p.y, z: p.z } : null,
      actors: Play.actors.map(function (a) {
        return { kind: a.kind, x: a.x, y: a.y, z: a.z, bubble: a.bubbleT > 0 ? a.bubble : "" };
      }),
      items: Play.items.filter(function (item) { return !item.taken; }).map(function (item) {
        return { id: item.id, x: item.x, y: item.y, z: item.z };
      }),
    };
  };

  Play.starsFor = function () {
    if (Play.failed) return 0;
    const par = DAYS[Play.day].par;
    let stars = 1;
    if (Play.time <= par) stars = 2;
    if (Play.time <= par && !Play.spotted) stars = 3;
    return stars;
  };

  global.NeetPlay = Play;
  global.NeetDays = DAYS;
})(window);
