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
      const clips = (src.animations && src.animations.length) ? src.animations : (H.anims || []);
      clips.forEach(function (clip) {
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
      new THREE.ConeGeometry(1.05, 2.8, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.09, side: THREE.DoubleSide, depthWrite: false })
    );
    cone.rotation.x = -Math.PI / 2;
    cone.position.set(0, 0.025, 1.35);
    cone.scale.set(1, 1, 0.045);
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
    const aliases = {
      idle: ["Idle_Loop", "Idle_Neutral", "Idle"],
      walk: ["Walk_Loop", "Walk"],
      run: ["Jog_Fwd_Loop", "Sprint_Loop", "Run"],
      sneak: ["Crouch_Fwd_Loop", "Walk_Loop", "Walk"],
      sit: ["Sitting_Idle_Loop", "Sit"],
    };
    const list = aliases[want] || [want];
    for (let i = 0; i < list.length; i++) {
      const hit = keys.find(function (name) { return name === list[i]; })
        || keys.find(function (name) { return name.toLowerCase().indexOf(list[i].toLowerCase()) >= 0; });
      if (hit) return hit;
    }
    const idle = keys.find(function (name) { return name === "Idle_Loop" || name === "Idle_Neutral" || name === "Idle"; });
    return idle || keys[0];
  }

  function playClip(actor, want, fade) {
    if (!actor.mixer) return;
    const name = clipName(actor, want);
    if (!name || actor.current === name) return;
    const next = actor.actions[name];
    const prev = actor.current ? actor.actions[actor.current] : null;
    if (prev) prev.fadeOut(fade || 0.38);
    next.reset().fadeIn(fade || 0.38).play();
    actor.current = name;
  }

  function uniqueSkin(actor) {
    actor.group.traverse(function (obj) {
      if (obj.isMesh && obj.geometry) obj.geometry = obj.geometry.clone();
    });
  }

  function recolor(actor, look) {
    if (!look) return;
    actor.group.traverse(function (obj) {
      if (!obj.isMesh || !obj.material) return;
      const source = Array.isArray(obj.material) ? obj.material : [obj.material];
      const next = source.map(function (mat) {
        const copy = mat.clone();
        const name = (copy.name || "").toLowerCase();
        const meshName = (obj.name || "").toLowerCase();
        if (name.indexOf("hair") >= 0 && meshName.indexOf("eyebrow") < 0 && meshName.indexOf("face") < 0) obj.visible = false;
        if (copy.color && (name.indexOf("superhero") >= 0 || name.indexOf("skin") >= 0)) {
          copy.roughness = 0.62;
          copy.metalness = 0.01;
          copy.color.set(look.skin || 0xe8c4a8);
        }
        if (name.indexOf("eye") >= 0 && copy.color) copy.color.set(look.eyes || 0x2c211c);
        if (meshName.indexOf("eyebrow") >= 0 || meshName === "face") {
          copy.roughness = 0.55;
          if (copy.color && look.hair) copy.color.set(look.hair);
        }
        return copy;
      });
      obj.material = Array.isArray(obj.material) ? next : next[0];
    });
  }

  function boneLocal(body, actor, name) {
    const bone = actor.group.getObjectByName(name);
    if (!bone) return null;
    body.updateMatrixWorld(true);
    bone.updateMatrixWorld(true);
    const point = new THREE.Vector3();
    bone.getWorldPosition(point);
    body.worldToLocal(point);
    return point;
  }

  function slimAlong(x, y, z, a, b, amount) {
    if (!a || !b || amount <= 0) return [x, y, z];
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const abz = b.z - a.z;
    const len2 = abx * abx + aby * aby + abz * abz || 1;
    let t = ((x - a.x) * abx + (y - a.y) * aby + (z - a.z) * abz) / len2;
    t = Math.max(0, Math.min(1, t));
    const cx = a.x + abx * t;
    const cy = a.y + aby * t;
    const cz = a.z + abz * t;
    const keep = 1 - amount;
    return [cx + (x - cx) * keep, cy + (y - cy) * keep, cz + (z - cz) * keep];
  }

  function looksmax(actor, kind) {
    const body = bodyMesh(actor);
    if (!body) return;
    const pos = body.geometry.attributes.position;
    let minY = 1e9;
    let maxY = -1e9;
    for (let i = 0; i < pos.count; i++) {
      if (regionWeight(body, i, function (bone) { return bone === "head"; }) < 0.4) continue;
      const y = pos.getY(i);
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const span = Math.max(0.12, maxY - minY);
    const female = kind === "mum";
    const arms = {
      l: [boneLocal(body, actor, "upperarm_l"), boneLocal(body, actor, "hand_l")],
      r: [boneLocal(body, actor, "upperarm_r"), boneLocal(body, actor, "hand_r")],
    };
    const legs = {
      l: [boneLocal(body, actor, "thigh_l"), boneLocal(body, actor, "foot_l")],
      r: [boneLocal(body, actor, "thigh_r"), boneLocal(body, actor, "foot_r")],
    };
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);
      const headW = regionWeight(body, i, function (bone) { return bone === "head"; });
      if (headW > 0.35) {
        // Keep the authored head so the CC0 hair and beard stay seated.
      }
      const chestW = regionWeight(body, i, function (bone) { return /spine_02|spine_03|clavicle_/.test(bone); });
      if (chestW > 0.22) {
        x *= 1 - (female ? 0.02 : 0.045) * chestW;
        const chestCap = female ? 0.055 : 0.07;
        if (z > chestCap) z = chestCap + (z - chestCap) * (female ? 0.45 : 0.55);
      }
      const waistW = regionWeight(body, i, function (bone) { return /spine_01|spine_02|pelvis/.test(bone); });
      if (waistW > 0.28) {
        x *= 1 - (female ? 0.025 : 0.05) * waistW;
      }
      const armL = regionWeight(body, i, function (bone) { return /upperarm_l|lowerarm_l/.test(bone); });
      const armR = regionWeight(body, i, function (bone) { return /upperarm_r|lowerarm_r/.test(bone); });
      if (armL > 0.32) {
        const slim = slimAlong(x, y, z, arms.l[0], arms.l[1], (female ? 0.04 : 0.07) * armL);
        x = slim[0]; y = slim[1]; z = slim[2];
      }
      if (armR > 0.32) {
        const slim = slimAlong(x, y, z, arms.r[0], arms.r[1], (female ? 0.04 : 0.07) * armR);
        x = slim[0]; y = slim[1]; z = slim[2];
      }
      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
    body.geometry.computeVertexNormals();
    smoothHead(actor);
  }

  function smoothHead(actor) {
    const body = bodyMesh(actor);
    if (!body || !body.geometry.attributes.normal) return;
    const pos = body.geometry.attributes.position;
    const nrm = body.geometry.attributes.normal;
    const buckets = {};
    for (let i = 0; i < pos.count; i++) {
      if (regionWeight(body, i, function (bone) { return bone === "head"; }) < 0.45) continue;
      const key = pos.getX(i).toFixed(4) + "," + pos.getY(i).toFixed(4) + "," + pos.getZ(i).toFixed(4);
      if (!buckets[key]) buckets[key] = [];
      buckets[key].push(i);
    }
    Object.keys(buckets).forEach(function (key) {
      const ids = buckets[key];
      if (ids.length < 2) return;
      let nx = 0;
      let ny = 0;
      let nz = 0;
      ids.forEach(function (i) {
        nx += nrm.getX(i);
        ny += nrm.getY(i);
        nz += nrm.getZ(i);
      });
      const len = Math.hypot(nx, ny, nz) || 1;
      ids.forEach(function (i) { nrm.setXYZ(i, nx / len, ny / len, nz / len); });
    });
    const heads = [];
    for (let i = 0; i < pos.count; i++) {
      if (regionWeight(body, i, function (bone) { return bone === "head"; }) < 0.45) continue;
      heads.push(i);
    }
    const next = [];
    heads.forEach(function (i) {
      let nx = nrm.getX(i);
      let ny = nrm.getY(i);
      let nz = nrm.getZ(i);
      let w = 1;
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      heads.forEach(function (j) {
        if (j === i) return;
        const dx = pos.getX(j) - x;
        const dy = pos.getY(j) - y;
        const dz = pos.getZ(j) - z;
        if (dx * dx + dy * dy + dz * dz > 0.00032) return;
        nx += nrm.getX(j);
        ny += nrm.getY(j);
        nz += nrm.getZ(j);
        w += 1;
      });
      const len = Math.hypot(nx, ny, nz) || 1;
      next.push(nx / len, ny / len, nz / len);
    });
    heads.forEach(function (i, n) {
      nrm.setXYZ(i, next[n * 3], next[n * 3 + 1], next[n * 3 + 2]);
    });
    nrm.needsUpdate = true;
  }

  function smoothNeck(actor) {
    const body = bodyMesh(actor);
    if (!body) return;
    const neck = neckMetrics(body);
    const pos = body.geometry.attributes.position;
    const cx = neck.cx;
    const cz = neck.cz;
    for (let i = 0; i < pos.count; i++) {
      const neckW = regionWeight(body, i, function (bone) { return bone === "neck_01"; });
      const headW = regionWeight(body, i, function (bone) { return bone === "head"; });
      if (neckW < 0.28 || headW > 0.5) continue;
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const dx = x - cx;
      const dz = z - cz;
      const r = Math.hypot(dx, dz) || 0.0001;
      const target = Math.min(r, neck.radius * 0.9);
      const nr = r + (target - r) * Math.min(1, neckW);
      pos.setXYZ(i, cx + (dx / r) * nr, y, cz + (dz / r) * nr);
    }
    pos.needsUpdate = true;
    body.geometry.computeVertexNormals();
    smoothHead(actor);
  }

  function taperBones(actor) {
    const female = actor.kind === "mum";
    [["spine_01", female ? 0.97 : 0.94], ["spine_02", female ? 0.97 : 0.94], ["spine_03", female ? 0.98 : 0.95], ["clavicle_l", female ? 0.97 : 0.94], ["clavicle_r", female ? 0.97 : 0.94], ["upperarm_l", female ? 0.97 : 0.94], ["upperarm_r", female ? 0.97 : 0.94]].forEach(function (pair) {
      const bone = actor.group.getObjectByName(pair[0]);
      if (bone) bone.scale.set(pair[1], 1, female ? 0.98 : 0.96);
    });
  }

  function boneName(skeleton, index) {
    const bone = skeleton.bones[index];
    return bone && bone.name ? bone.name.toLowerCase() : "";
  }

  function regionWeight(mesh, vertex, match) {
    const idx = mesh.geometry.attributes.skinIndex;
    const wt = mesh.geometry.attributes.skinWeight;
    let sum = 0;
    for (let k = 0; k < 4; k++) {
      const bone = boneName(mesh.skeleton, idx.getComponent(vertex, k));
      if (match(bone)) sum += wt.getComponent(vertex, k);
    }
    return sum;
  }

  function faceWeight(mesh, vertex) {
    return regionWeight(mesh, vertex, function (bone) { return bone === "head"; });
  }

  function smoothstep(edge0, edge1, x) {
    const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(0.0001, edge1 - edge0)));
    return t * t * (3 - 2 * t);
  }

  function clothMaterial(color) {
    return new THREE.MeshStandardMaterial({
      color: color,
      roughness: 0.84,
      metalness: 0.01,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
  }

  function boneList(geo, index) {
    const idx = geo.attributes.skinIndex;
    const wt = geo.attributes.skinWeight;
    const list = [];
    if (!idx || !wt) return list;
    for (let k = 0; k < 4; k++) {
      const w = wt.getComponent(index, k);
      if (w > 0.0001) list.push([idx.getComponent(index, k), w]);
    }
    return list;
  }

  function mixBones(a, b, t) {
    const map = {};
    a.forEach(function (pair) { map[pair[0]] = (map[pair[0]] || 0) + pair[1] * (1 - t); });
    b.forEach(function (pair) { map[pair[0]] = (map[pair[0]] || 0) + pair[1] * t; });
    const list = Object.keys(map).map(function (key) { return [Number(key), map[key]]; });
    list.sort(function (p, q) { return q[1] - p[1]; });
    const top = list.slice(0, 4);
    let sum = 0;
    top.forEach(function (pair) { sum += pair[1]; });
    if (sum < 0.0001) sum = 1;
    while (top.length < 4) top.push([0, 0]);
    return top.map(function (pair) { return [pair[0], pair[1] / sum]; });
  }

  function readClothVert(geo, index, fields) {
    const pos = geo.attributes.position;
    const nrm = geo.attributes.normal;
    const uv = geo.attributes.uv;
    return {
      x: pos.getX(index),
      y: pos.getY(index),
      z: pos.getZ(index),
      nx: nrm ? nrm.getX(index) : 0,
      ny: nrm ? nrm.getY(index) : 1,
      nz: nrm ? nrm.getZ(index) : 0,
      u: uv ? uv.getX(index) : 0,
      v: uv ? uv.getY(index) : 0,
      bones: boneList(geo, index),
      region: fields.region[index],
      hem: fields.hem[index],
      collar: fields.collar[index],
      cuff: fields.cuff[index],
    };
  }

  function mixClothVert(a, b, t) {
    const bones = mixBones(a.bones, b.bones, t);
    let nx = a.nx + (b.nx - a.nx) * t;
    let ny = a.ny + (b.ny - a.ny) * t;
    let nz = a.nz + (b.nz - a.nz) * t;
    const nl = Math.hypot(nx, ny, nz) || 1;
    return {
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
      z: a.z + (b.z - a.z) * t,
      nx: nx / nl,
      ny: ny / nl,
      nz: nz / nl,
      u: a.u + (b.u - a.u) * t,
      v: a.v + (b.v - a.v) * t,
      bones: bones,
      region: a.region + (b.region - a.region) * t,
      hem: a.hem + (b.hem - a.hem) * t,
      collar: a.collar + (b.collar - a.collar) * t,
      cuff: a.cuff + (b.cuff - a.cuff) * t,
    };
  }

  function clipClothPoly(poly, key) {
    if (poly.length < 3) return [];
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      const ain = a[key] >= -0.00001;
      const bin = b[key] >= -0.00001;
      if (ain && bin) out.push(b);
      else if (ain && !bin) {
        const t = a[key] / ((a[key] - b[key]) || 1);
        out.push(mixClothVert(a, b, Math.max(0, Math.min(1, t))));
      } else if (!ain && bin) {
        const t = a[key] / ((a[key] - b[key]) || 1);
        out.push(mixClothVert(a, b, Math.max(0, Math.min(1, t))));
        out.push(b);
      }
    }
    return out;
  }

  function garment(mesh, match, color, inflate, hemY, capY, sleeve) {
    const src = mesh.geometry;
    const pos = src.attributes.position;
    const count = pos.count;
    const member = new Float32Array(count);
    const shirt = hemY != null && hemY > 0.4 && sleeve;
    const pants = hemY != null && hemY < 0.2 && capY != null;
    for (let i = 0; i < count; i++) {
      const y = pos.getY(i);
      const headW = regionWeight(mesh, i, function (bone) { return bone === "head"; });
      const handW = regionWeight(mesh, i, function (bone) { return /hand_|index_|middle_|pinky_|ring_|thumb_/.test(bone); });
      const neckW = regionWeight(mesh, i, function (bone) { return bone === "neck_01"; });
      const footW = regionWeight(mesh, i, function (bone) { return /foot_|ball_/.test(bone); });
      const calfW = regionWeight(mesh, i, function (bone) { return /calf_/.test(bone); });
      let cloth = 0;
      if (shirt) {
        if (headW < 0.28 && handW < 0.42 && y > hemY - 0.045 && y < (capY || 1.62) + 0.04) {
          const region = regionWeight(mesh, i, match);
          if (region > 0.06 || neckW > 0.1 || (calfW < 0.28 && footW < 0.2)) cloth = 1;
        }
      } else if (pants) {
        if (headW < 0.2 && handW < 0.3 && footW < 0.55 && y > hemY - 0.02 && y < capY + 0.05) {
          const region = regionWeight(mesh, i, match);
          if (region > 0.06 || calfW > 0.12 || y < capY) cloth = 1;
        }
      } else if (headW < 0.34 && handW < 0.62) {
        const region = regionWeight(mesh, i, match);
        if (region > 0.1) cloth = 1;
      }
      member[i] = cloth;
    }
    const index = src.index;
    if (index) {
      for (let pass = 0; pass < 2; pass++) {
        const next = member.slice();
        for (let t = 0; t < index.count; t += 3) {
          const ids = [index.getX(t), index.getX(t + 1), index.getX(t + 2)];
          const hits = (member[ids[0]] ? 1 : 0) + (member[ids[1]] ? 1 : 0) + (member[ids[2]] ? 1 : 0);
          if (hits < 2) continue;
          ids.forEach(function (id) {
            if (member[id]) return;
            const y = pos.getY(id);
            const headW = regionWeight(mesh, id, function (bone) { return bone === "head"; });
            const handW = regionWeight(mesh, id, function (bone) { return /hand_|index_|middle_|pinky_|ring_|thumb_/.test(bone); });
            if (headW > 0.3 || handW > 0.5) return;
            if (shirt && (y < hemY - 0.05 || y > (capY || 1.62) + 0.05)) return;
            if (pants && (y < hemY - 0.02 || y > capY + 0.06)) return;
            next[id] = 1;
          });
        }
        for (let i = 0; i < member.length; i++) member[i] = next[i];
      }
    }
    const fields = {
      region: new Float32Array(count),
      hem: new Float32Array(count),
      collar: new Float32Array(count),
      cuff: new Float32Array(count),
    };
    function bonePoint(name) {
      const bones = mesh.skeleton && mesh.skeleton.bones ? mesh.skeleton.bones : [];
      let bone = null;
      for (let b = 0; b < bones.length; b++) {
        if ((bones[b].name || "").toLowerCase() === name) bone = bones[b];
      }
      if (!bone) return null;
      mesh.updateMatrixWorld(true);
      bone.updateMatrixWorld(true);
      const point = new THREE.Vector3();
      bone.getWorldPosition(point);
      mesh.worldToLocal(point);
      return point;
    }
    const handL = bonePoint("hand_l");
    const handR = bonePoint("hand_r");
    const elbowL = bonePoint("lowerarm_l");
    const elbowR = bonePoint("lowerarm_r");
    const shoulderL = bonePoint("upperarm_l");
    const shoulderR = bonePoint("upperarm_r");
    function cuffPlane(x, y, z, tip, root, back) {
      if (!tip || !root) return 1;
      const ax = tip.x - root.x;
      const ay = tip.y - root.y;
      const az = tip.z - root.z;
      const len = Math.hypot(ax, ay, az) || 1;
      const dx = x - tip.x;
      const dy = y - tip.y;
      const dz = z - tip.z;
      const along = (dx * ax + dy * ay + dz * az) / len;
      const dist = Math.hypot(dx, dy, dz);
      if (dist > 0.2) return 1;
      return -back - along;
    }
    for (let i = 0; i < count; i++) {
      const y = pos.getY(i);
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const sleeveW = regionWeight(mesh, i, function (bone) { return /upperarm_|lowerarm_/.test(bone); });
      const torsoW = regionWeight(mesh, i, function (bone) { return /spine_|clavicle_|pelvis/.test(bone); });
      const neckW = regionWeight(mesh, i, function (bone) { return bone === "neck_01" || bone === "head"; });
      const headW = regionWeight(mesh, i, function (bone) { return bone === "head"; });
      const onArm = sleeveW > 0.42 && sleeveW >= torsoW;
      const neckCX = mesh.userData.neckCX || 0;
      const neckCZ = mesh.userData.neckCZ || 0;
      const neckR = Math.hypot(x - neckCX, (z - neckCZ) * 0.98);
      const neckHole = (mesh.userData.neckHole || 0.062);
      fields.region[i] = member[i] ? 1 : -1;
      fields.hem[i] = hemY == null || (shirt && onArm) ? 1 : y - hemY;
      if (capY == null) fields.collar[i] = 1;
      else if (shirt) {
        const inNeck = y > capY - 0.006 && neckR < neckHole;
        fields.collar[i] = inNeck ? capY - y : 1;
      } else fields.collar[i] = capY - y;
      if (sleeve === "short") {
        const left = cuffPlane(x, y, z, elbowL, shoulderL, 0.02);
        const right = cuffPlane(x, y, z, elbowR, shoulderR, 0.02);
        fields.cuff[i] = Math.min(left, right);
      } else if (sleeve === "long") {
        const left = cuffPlane(x, y, z, handL, elbowL, 0.03);
        const right = cuffPlane(x, y, z, handR, elbowR, 0.03);
        fields.cuff[i] = Math.min(left, right);
      } else fields.cuff[i] = 1;
    }
    const positions = [];
    const normals = [];
    const uvs = [];
    const joints = [];
    const weights = [];
    const indices = [];
    let kept = 0;
    const pelvisIndex = (function () {
      const bones = mesh.skeleton && mesh.skeleton.bones ? mesh.skeleton.bones : [];
      for (let i = 0; i < bones.length; i++) {
        if ((bones[i].name || "").toLowerCase() === "pelvis") return i;
      }
      return -1;
    })();
    function steadyBones(list) {
      if (pelvisIndex < 0 || hemY == null || hemY < 0.4) return list;
      const map = {};
      list.forEach(function (pair) { map[pair[0]] = (map[pair[0]] || 0) + pair[1]; });
      map[pelvisIndex] = (map[pelvisIndex] || 0) + 1.35;
      const next = Object.keys(map).map(function (key) { return [Number(key), map[key]]; });
      next.sort(function (p, q) { return q[1] - p[1]; });
      const top = next.slice(0, 4);
      let sum = 0;
      top.forEach(function (pair) { sum += pair[1]; });
      if (sum < 0.0001) sum = 1;
      while (top.length < 4) top.push([0, 0]);
      return top.map(function (pair) { return [pair[0], pair[1] / sum]; });
    }
    function emit(vert) {
      const id = positions.length / 3;
      const nx = vert.nx;
      const ny = vert.ny;
      const nz = vert.nz;
      const bones = vert.hem < 0.035 && hemY != null && hemY > 0.4 ? steadyBones(vert.bones) : vert.bones;
      positions.push(vert.x + nx * inflate, vert.y + ny * inflate, vert.z + nz * inflate);
      normals.push(nx, ny, nz);
      uvs.push(vert.u, vert.v);
      joints.push(bones[0] ? bones[0][0] : 0, bones[1] ? bones[1][0] : 0, bones[2] ? bones[2][0] : 0, bones[3] ? bones[3][0] : 0);
      weights.push(bones[0] ? bones[0][1] : 1, bones[1] ? bones[1][1] : 0, bones[2] ? bones[2][1] : 0, bones[3] ? bones[3][1] : 0);
      kept += 1;
      return id;
    }
    const triCount = index ? index.count / 3 : count / 3;
    for (let t = 0; t < triCount; t++) {
      const ia = index ? index.getX(t * 3) : t * 3;
      const ib = index ? index.getX(t * 3 + 1) : t * 3 + 1;
      const ic = index ? index.getX(t * 3 + 2) : t * 3 + 2;
      if (fields.region[ia] < 0 && fields.region[ib] < 0 && fields.region[ic] < 0) continue;
      let poly = [
        readClothVert(src, ia, fields),
        readClothVert(src, ib, fields),
        readClothVert(src, ic, fields),
      ];
      poly = clipClothPoly(poly, "region");
      poly = clipClothPoly(poly, "hem");
      poly = clipClothPoly(poly, "collar");
      poly = clipClothPoly(poly, "cuff");
      if (poly.length < 3) continue;
      const ids = poly.map(emit);
      for (let k = 1; k < ids.length - 1; k++) indices.push(ids[0], ids[k], ids[k + 1]);
    }
    if (kept < 12) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(joints, 4));
    geo.setAttribute("skinWeight", new THREE.Float32BufferAttribute(weights, 4));
    geo.setIndex(indices);
    geo.userData.garment = true;
    const cloth = new THREE.SkinnedMesh(geo, clothMaterial(color));
    cloth.userData.garment = true;
    cloth.castShadow = true;
    cloth.receiveShadow = true;
    cloth.frustumCulled = false;
    cloth.bind(mesh.skeleton, mesh.bindMatrix);
    cloth.renderOrder = 1;
    cloth.position.copy(mesh.position);
    cloth.quaternion.copy(mesh.quaternion);
    cloth.scale.copy(mesh.scale);
    mesh.parent.add(cloth);
    return cloth;
  }

  function neckMetrics(body) {
    const pos = body.geometry.attributes.position;
    let minY = 1e9;
    let maxY = -1e9;
    let sumX = 0;
    let sumZ = 0;
    let n = 0;
    for (let i = 0; i < pos.count; i++) {
      if (regionWeight(body, i, function (bone) { return bone === "neck_01"; }) < 0.4) continue;
      const y = pos.getY(i);
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      sumX += pos.getX(i);
      sumZ += pos.getZ(i);
      n += 1;
    }
    if (!n) return { y: 1.47, maxY: 1.56, radius: 0.055, cx: 0, cz: -0.02 };
    const cx = sumX / n;
    const cz = sumZ / n;
    let sumR = 0;
    for (let i = 0; i < pos.count; i++) {
      if (regionWeight(body, i, function (bone) { return bone === "neck_01"; }) < 0.4) continue;
      sumR += Math.hypot(pos.getX(i) - cx, pos.getZ(i) - cz);
    }
    return {
      y: minY,
      maxY: maxY,
      radius: Math.max(0.042, Math.min(0.064, (sumR / n) * 1.02)),
      cx: cx,
      cz: cz,
    };
  }

  function actorPoint(actor, body, x, y, z) {
    const point = new THREE.Vector3(x, y, z);
    body.localToWorld(point);
    actor.group.worldToLocal(point);
    return point;
  }

  function addCollar(actor, collarY, color, radius) {
    const body = bodyMesh(actor);
    if (!body) return;
    const mat = clothMaterial(color);
    mat.polygonOffset = true;
    mat.polygonOffsetFactor = -2;
    mat.polygonOffsetUnits = -2;
    mat.side = THREE.DoubleSide;
    const neckBone = actor.group.getObjectByName("neck_01") || actor.group.getObjectByName("Neck");
    const neck = neckMetrics(body);
    const marks = faceLandmarks(actor, body);
    const chinY = marks ? marks.chinY : collarY + 0.08;
    const top = Math.min(chinY - 0.012, collarY + 0.074);
    const bot = collarY - 0.03;
    const height = Math.max(0.072, top - bot);
    const mid = (top + bot) * 0.5;
    const bandR = Math.max(0.052, radius + 0.01);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(bandR * 0.94, bandR + 0.014, height, 28, 1, true), mat);
    band.name = "CollarBand";
    band.castShadow = true;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(bandR + 0.006, 0.012, 10, 28), mat);
    rim.name = "CollarRim";
    rim.castShadow = true;
    const fold = new THREE.Mesh(new THREE.TorusGeometry(bandR + 0.012, 0.008, 8, 28), mat);
    fold.name = "CollarFold";
    fold.castShadow = true;
    if (neckBone) {
      wearBody(actor, neckBone.name, band, body, neck.cx, mid, neck.cz, null);
      wearBody(actor, neckBone.name, rim, body, neck.cx, top - 0.004, neck.cz, new THREE.Euler(Math.PI / 2, 0, 0));
      wearBody(actor, neckBone.name, fold, body, neck.cx, top - 0.022, neck.cz, new THREE.Euler(Math.PI / 2, 0, 0));
    } else {
      band.position.set(neck.cx, mid, neck.cz);
      rim.position.set(neck.cx, top - 0.004, neck.cz);
      rim.rotation.x = Math.PI / 2;
      fold.position.set(neck.cx, top - 0.022, neck.cz);
      fold.rotation.x = Math.PI / 2;
      body.parent.add(band);
      body.parent.add(rim);
      body.parent.add(fold);
    }
  }

  function headFrame(body) {
    const src = body.geometry.attributes.position;
    let cx = 0;
    let cy = 0;
    let cz = 0;
    let n = 0;
    let minY = 1e9;
    let maxY = -1e9;
    for (let i = 0; i < src.count; i++) {
      if (regionWeight(body, i, function (bone) { return bone === "head"; }) < 0.45) continue;
      cx += src.getX(i);
      cy += src.getY(i);
      cz += src.getZ(i);
      n += 1;
      minY = Math.min(minY, src.getY(i));
      maxY = Math.max(maxY, src.getY(i));
    }
    if (!n) return null;
    return { cx: cx / n, cy: cy / n, cz: cz / n, minY: minY, maxY: maxY, span: Math.max(0.12, maxY - minY) };
  }

  function meshLocalY(obj, body, pick) {
    if (!obj || !obj.geometry || !body) return null;
    const pos = obj.geometry.attributes.position;
    const v = new THREE.Vector3();
    let best = pick === "max" ? -1e9 : 1e9;
    obj.updateMatrixWorld(true);
    body.updateMatrixWorld(true);
    for (let i = 0; i < pos.count; i++) {
      v.set(pos.getX(i), pos.getY(i), pos.getZ(i));
      obj.localToWorld(v);
      body.worldToLocal(v);
      best = pick === "max" ? Math.max(best, v.y) : Math.min(best, v.y);
    }
    return best > 1e8 || best < -1e8 ? null : best;
  }

  function faceLandmarks(actor, body) {
    const frame = headFrame(body);
    if (!frame) return null;
    const browY = meshLocalY(actor.group.getObjectByName("Eyebrows"), body, "max");
    const eyeY = meshLocalY(actor.group.getObjectByName("Eyes"), body, "max");
    const src = body.geometry.attributes.position;
    let chinY = frame.minY;
    let chinZ = frame.cz + 0.04;
    let noseY = frame.minY + frame.span * 0.42;
    let noseZ = -1e9;
    for (let i = 0; i < src.count; i++) {
      if (regionWeight(body, i, function (bone) { return bone === "head"; }) < 0.4) continue;
      const y = src.getY(i);
      const z = src.getZ(i);
      if (z > noseZ) {
        noseZ = z;
        noseY = y;
      }
      if (z > 0.02 && y < chinY + 0.0001) {
        chinY = y;
        chinZ = z;
      }
    }
    return {
      frame: frame,
      browY: browY == null ? frame.minY + frame.span * 0.62 : browY,
      eyeY: eyeY == null ? frame.minY + frame.span * 0.5 : eyeY,
      noseY: noseY,
      chinY: chinY,
      chinZ: chinZ,
    };
  }

  function fitHairMesh(obj, body, actor) {
    const label = (obj.name || "").toLowerCase();
    if (label.indexOf("beard") >= 0) return;
    const marks = faceLandmarks(actor, body);
    if (!marks || !obj.geometry) return;
    const frame = marks.frame;
    const longHair = label.indexOf("long") >= 0;
    const buzz = label.indexOf("buzz") >= 0;
    const pos = obj.geometry.attributes.position;
    const src = body.geometry.attributes.position;
    let headHalf = 0.08;
    let crownY = frame.maxY;
    let foreheadZ = frame.cz;
    for (let i = 0; i < src.count; i++) {
      if (regionWeight(body, i, function (bone) { return bone === "head"; }) < 0.4) continue;
      headHalf = Math.max(headHalf, Math.abs(src.getX(i) - frame.cx));
      crownY = Math.max(crownY, src.getY(i));
      if (src.getY(i) > marks.browY + 0.01 && src.getZ(i) > frame.cz) {
        foreheadZ = Math.max(foreheadZ, src.getZ(i));
      }
    }
    let hairHalf = 0.04;
    let crown = -1e9;
    let frontZ = -1e9;
    for (let i = 0; i < pos.count; i++) {
      hairHalf = Math.max(hairHalf, Math.abs(pos.getX(i) - frame.cx));
      crown = Math.max(crown, pos.getY(i));
      if (pos.getZ(i) > frame.cz) frontZ = Math.max(frontZ, pos.getZ(i));
    }
    const pad = buzz ? 0.01 : 0.008;
    const sx = Math.max(1.0, Math.min(1.08, (headHalf + pad) / Math.max(0.04, hairHalf)));
    const wantCrown = crownY + (buzz ? 0.008 : longHair ? 0.01 : 0.014);
    const dy = Math.max(-0.02, Math.min(0.02, wantCrown - crown));
    const wantFront = foreheadZ + (buzz ? 0.008 : 0.006);
    const dz = frontZ < -1e8 ? 0 : Math.max(-0.004, Math.min(0.028, wantFront - frontZ));
    const hairline = marks.browY + (longHair ? 0.004 : 0.006);
    for (let i = 0; i < pos.count; i++) {
      let x = frame.cx + (pos.getX(i) - frame.cx) * sx;
      let y = pos.getY(i) + dy;
      let z = frame.cz + (pos.getZ(i) - frame.cz) * sx + dz;
      const front = smoothstep(frame.cz - 0.02, frame.cz + 0.02, z);
      const sideAmt = Math.abs(x - frame.cx);
      if (front > 0.25 && sideAmt < 0.078 && y < hairline + 0.055 && y > hairline - 0.02) {
        const pull = front * (1 - smoothstep(0.046, 0.078, sideAmt));
        if (y > hairline) y += (hairline - y) * pull * (longHair ? 0.35 : 0.72);
        if (z < wantFront) z += (wantFront - z) * pull * 0.85;
      }
      if (!longHair && front > 0.4 && sideAmt < 0.06 && y < hairline) {
        y = hairline;
        if (z < wantFront) z = wantFront;
      }
      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
    outwardHairNormals(obj, body);
    obj.geometry.computeBoundingBox();
    obj.geometry.computeBoundingSphere();
  }

  function sealHairline(obj, body, actor) {
    const marks = faceLandmarks(actor, body);
    if (!marks || !obj.geometry) return;
    const frame = marks.frame;
    const label = (obj.name || "").toLowerCase();
    const fringe = label.indexOf("long") >= 0;
    const crop = label.indexOf("buzz") >= 0;
    const hairline = marks.browY + (fringe ? 0.002 : crop ? 0.004 : 0.003);
    const geo = obj.geometry;
    const pos = geo.attributes.position;
    const idx = geo.index;
    const triCount = idx ? idx.count / 3 : Math.floor(pos.count / 3);
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);
      const front = z > frame.cz + 0.004;
      const side = Math.abs(x - frame.cx) > Math.max(0.055, frame.span * 0.33);
      if (front && !side && y < hairline) {
        const temple = Math.min(1, Math.abs(x - frame.cx) / 0.055);
        y = hairline + temple * 0.007;
      }
      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
  }

  function cinchPantHems(pants) {
    if (!pants || !pants.geometry) return;
    const pos = pants.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (y > 0.28) continue;
      const t = Math.max(0, Math.min(1, (0.28 - y) / 0.18));
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const side = x >= 0 ? 1 : -1;
      const cx = side * 0.09;
      pos.setXYZ(i, cx + (x - cx) * (1 - 0.22 * t), y, z * (1 - 0.12 * t));
    }
    pos.needsUpdate = true;
    pants.geometry.computeVertexNormals();
  }

  function shrinkFeet(actor) {
    const body = bodyMesh(actor);
    if (!body) return;
    const pos = body.geometry.attributes.position;
    ["l", "r"].forEach(function (side) {
      const ankle = boneLocal(body, actor, "foot_" + side);
      if (!ankle) return;
      for (let i = 0; i < pos.count; i++) {
        const footW = regionWeight(body, i, function (bone) { return bone === "foot_" + side || bone === "ball_" + side; });
        if (footW < 0.35) continue;
        const pull = 0.86 * footW;
        pos.setXYZ(
          i,
          ankle.x + (pos.getX(i) - ankle.x) * (1 - pull),
          ankle.y + (pos.getY(i) - ankle.y) * (1 - pull * 0.72),
          ankle.z + (pos.getZ(i) - ankle.z) * (1 - pull)
        );
      }
    });
    pos.needsUpdate = true;
    body.geometry.computeVertexNormals();
    smoothHead(actor);
  }

  function tuckBody(actor, look) {
    const body = bodyMesh(actor);
    if (!body || !look) return;
    const pos = body.geometry.attributes.position;
    const nrm = body.geometry.attributes.normal;
    if (!nrm) return;
    for (let i = 0; i < pos.count; i++) {
      const headW = regionWeight(body, i, function (bone) { return /head|hand_|index_|middle_|pinky_|ring_|thumb_/.test(bone); });
      if (headW > 0.35) continue;
      const neckW = regionWeight(body, i, function (bone) { return bone === "neck_01"; });
      const clothW = regionWeight(body, i, function (bone) {
        if (look.sleeves === "short") return /spine_|clavicle_|upperarm_|pelvis|thigh_|calf_|foot_|ball_/.test(bone);
        return /spine_|clavicle_|upperarm_|lowerarm_|pelvis|thigh_|calf_|foot_|ball_/.test(bone);
      });
      if (clothW < 0.28 || neckW > 0.62) continue;
      const tuck = (look.sleeves === "short" ? 0.012 : 0.016) * clothW;
      pos.setXYZ(
        i,
        pos.getX(i) - nrm.getX(i) * tuck,
        pos.getY(i) - nrm.getY(i) * tuck,
        pos.getZ(i) - nrm.getZ(i) * tuck
      );
    }
    pos.needsUpdate = true;
    body.geometry.computeVertexNormals();
    smoothHead(actor);
  }

  function paintClothes(actor, look) {
    const body = bodyMesh(actor);
    if (!body || !look) return;
    const pos = body.geometry.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const skin = new THREE.Color(look.skin || 0xe8c4a8);
    const top = new THREE.Color(look.hoodie || 0x2a2d32);
    const pants = new THREE.Color(look.pants || 0x2a2e34);
    const shoe = new THREE.Color(look.shoe || 0x161616);
    const hemY = look.sleeves === "short" ? 0.8 : 0.76;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const headW = regionWeight(body, i, function (bone) { return /head|hand_|index_|middle_|pinky_|ring_|thumb_/.test(bone); });
      const neckW = regionWeight(body, i, function (bone) { return bone === "neck_01"; });
      const footW = regionWeight(body, i, function (bone) { return /foot_|ball_/.test(bone); });
      const armW = regionWeight(body, i, function (bone) { return /upperarm_|lowerarm_/.test(bone); });
      let tone = null;
      const neckSkin = neckW > 0.28 && y > 1.455;
      if (headW > 0.42 || neckSkin) tone = null;
      else if (footW > 0.4 || y < 0.09) tone = shoe;
      else if (y < hemY - 0.01) tone = pants;
      else if (look.sleeves === "short" && armW > 0.45 && y < 1.22) tone = null;
      else tone = top;
      if (!tone) {
        colors[i * 3] = 1;
        colors[i * 3 + 1] = 1;
        colors[i * 3 + 2] = 1;
      } else {
        colors[i * 3] = tone.r;
        colors[i * 3 + 1] = tone.g;
        colors[i * 3 + 2] = tone.b;
      }
    }
    body.geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    const mats = Array.isArray(body.material) ? body.material : [body.material];
    const next = mats.map(function (mat) {
      const copy = mat.clone();
      copy.vertexColors = true;
      copy.color.set(0xffffff);
      copy.roughness = 0.78;
      copy.metalness = 0.01;
      copy.needsUpdate = true;
      return copy;
    });
    body.material = Array.isArray(body.material) ? next : next[0];
  }

  function wearBody(actor, boneName, mesh, body, x, y, z, extraEuler) {
    const bone = actor.group.getObjectByName(boneName);
    if (!bone || !body) return null;
    actor.group.updateMatrixWorld(true);
    body.updateMatrixWorld(true);
    bone.updateMatrixWorld(true);
    const world = new THREE.Vector3(x, y, z);
    body.localToWorld(world);
    bone.add(mesh);
    bone.worldToLocal(mesh.position.copy(world));
    const actorQ = new THREE.Quaternion();
    actor.group.getWorldQuaternion(actorQ);
    const boneQ = new THREE.Quaternion();
    bone.getWorldQuaternion(boneQ);
    const want = actorQ.clone();
    if (extraEuler) want.multiply(new THREE.Quaternion().setFromEuler(extraEuler));
    mesh.quaternion.copy(boneQ).invert().multiply(want);
    mesh.castShadow = true;
    return mesh;
  }

  function wearOn(actor, boneName, mesh, offset, extraEuler) {
    const bone = actor.group.getObjectByName(boneName);
    if (!bone) return null;
    actor.group.updateMatrixWorld(true);
    bone.updateMatrixWorld(true);
    const actorQ = new THREE.Quaternion();
    actor.group.getWorldQuaternion(actorQ);
    const bonePos = new THREE.Vector3();
    bone.getWorldPosition(bonePos);
    const world = bonePos.clone().add(offset.clone().applyQuaternion(actorQ));
    bone.add(mesh);
    bone.worldToLocal(mesh.position.copy(world));
    const boneQ = new THREE.Quaternion();
    bone.getWorldQuaternion(boneQ);
    const want = actorQ.clone();
    if (extraEuler) want.multiply(new THREE.Quaternion().setFromEuler(extraEuler));
    mesh.quaternion.copy(boneQ).invert().multiply(want);
    mesh.castShadow = true;
    return mesh;
  }

  function dressLook(actor, look) {
    const body = bodyMesh(actor);
    if (!body || !look) return;
    const top = function (bone) {
      if (look.sleeves === "short") return /spine_|clavicle_|upperarm_/.test(bone);
      return /spine_|clavicle_|upperarm_|lowerarm_/.test(bone);
    };
    const legs = function (bone) { return /pelvis|thigh_|calf_/.test(bone); };
    const female = actor.kind === "mum";
    const neck = neckMetrics(body);
    const collarY = neck.y + 0.018;
    body.userData.neckHole = neck.radius + 0.01;
    body.userData.neckCX = neck.cx;
    body.userData.neckCZ = neck.cz;
    const shirtBones = function (bone) { return top(bone) || bone === "neck_01" || bone === "pelvis"; };
    const hemY = look.sleeves === "short" ? 0.8 : 0.76;
    garment(body, shirtBones, look.hoodie || 0x2a2d32, look.sleeves === "short" ? 0.02 : (female ? 0.022 : 0.02), hemY, collarY, look.sleeves === "short" ? "short" : "long");
    addCollar(actor, collarY, look.hoodie || 0x2a2d32, neck.radius + 0.007);
    const pants = garment(body, legs, look.pants || 0x2a2e34, 0.014, 0.1, hemY + 0.05, "");
    cinchPantHems(pants);
    const shoeMat = new THREE.MeshStandardMaterial({ color: look.shoe || 0x161616, roughness: 0.48, metalness: 0.05 });
    const soleMat = new THREE.MeshStandardMaterial({ color: 0x0d0d0d, roughness: 0.78, metalness: 0.02 });
    if (look.shoes !== false) {
      ["l", "r"].forEach(function (side) {
        const shoe = new THREE.Group();
        const sole = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.024, 0.268), soleMat);
        sole.position.set(0, 0.012, 0.03);
        const upper = new THREE.Mesh(new THREE.SphereGeometry(0.058, 18, 12), shoeMat);
        upper.scale.set(0.98, 0.7, 1.85);
        upper.position.set(0, 0.046, 0.028);
        const toe = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), shoeMat);
        toe.scale.set(1.08, 0.58, 1.05);
        toe.position.set(0, 0.038, 0.128);
        const heel = new THREE.Mesh(new THREE.SphereGeometry(0.048, 14, 10), shoeMat);
        heel.scale.set(1.05, 0.78, 0.9);
        heel.position.set(0, 0.046, -0.062);
        const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.04, 16, 1, false), shoeMat);
        collar.position.set(0, 0.07, -0.01);
        const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.08), shoeMat);
        tongue.position.set(0, 0.068, 0.03);
        shoe.add(sole, upper, toe, heel, collar, tongue);
        shoe.traverse(function (obj) { if (obj.isMesh) obj.castShadow = true; });
        wearOn(actor, "foot_" + side, shoe, new THREE.Vector3(0, -0.092, 0.028), null);
      });
    }
  }

  function bodyMesh(actor) {
    let named = null;
    actor.group.traverse(function (obj) {
      if (obj.isSkinnedMesh && /superhero/i.test(obj.name || "")) named = obj;
    });
    if (named) return named;
    let body = null;
    let bestHeads = -1;
    actor.group.traverse(function (obj) {
      if (!obj.isSkinnedMesh || !obj.geometry || !obj.geometry.attributes.skinIndex) return;
      if (obj.userData.garment || obj.geometry.userData.garment) return;
      if (/hair|beard|eye|brow|shell|forehead|scalp/i.test(obj.name || "")) return;
      let heads = 0;
      const count = obj.geometry.attributes.position.count;
      const step = Math.max(1, Math.floor(count / 400));
      for (let i = 0; i < count; i += step) {
        if (regionWeight(obj, i, function (bone) { return bone === "head"; }) > 0.4) heads += 1;
      }
      if (heads > bestHeads || (heads === bestHeads && (!body || count > body.geometry.attributes.position.count))) {
        body = obj;
        bestHeads = heads;
      }
    });
    return body;
  }

  function headBoneIndex(body) {
    const bones = body.skeleton && body.skeleton.bones ? body.skeleton.bones : [];
    for (let i = 0; i < bones.length; i++) {
      if ((bones[i].name || "").toLowerCase() === "head") return i;
    }
    return 0;
  }

  function browBindY(actor, fallback) {
    const brows = actor.group.getObjectByName("Eyebrows");
    if (!brows || !brows.geometry) return fallback;
    const bp = brows.geometry.attributes.position;
    let browMax = -1e9;
    for (let i = 0; i < bp.count; i++) browMax = Math.max(browMax, bp.getY(i));
    return browMax > -1e8 ? browMax : fallback;
  }

  function addNeck(actor, skin) {
    const body = bodyMesh(actor);
    const marks = faceLandmarks(actor, body);
    if (!body || !marks) return;
    const neck = neckMetrics(body);
    const mat = new THREE.MeshStandardMaterial({ color: skin || 0xe8c4a8, roughness: 0.62, metalness: 0.01 });
    const top = marks.chinY - 0.01;
    const bot = neck.y - 0.012;
    const height = Math.max(0.07, top - bot);
    const radius = Math.max(0.04, Math.min(0.054, neck.radius * 0.94));
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.94, radius, height, 28, 1, false), mat);
    mesh.name = "NeckFill";
    mesh.castShadow = true;
    const neckBone = actor.group.getObjectByName("neck_01") || actor.group.getObjectByName("Neck");
    if (neckBone) {
      wearBody(actor, neckBone.name, mesh, body, neck.cx, (top + bot) * 0.5, neck.cz, null);
    } else {
      mesh.position.set(neck.cx, (top + bot) * 0.5, neck.cz);
      body.parent.add(mesh);
    }
  }

  let hairStrandMap = null;
  function hairStrandTexture() {
    if (hairStrandMap) return hairStrandMap;
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const g = canvas.getContext("2d");
    g.fillStyle = "#c4b09a";
    g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 320; i++) {
      const x = (i * 11 + (i % 7) * 2) % 128;
      g.strokeStyle = i % 5 === 0 ? "rgba(232, 214, 190, 0.42)" : i % 5 === 1 ? "rgba(48, 32, 22, 0.5)" : i % 5 === 2 ? "rgba(92, 64, 44, 0.34)" : "rgba(70, 50, 36, 0.28)";
      g.lineWidth = 0.8 + (i % 3) * 0.28;
      g.beginPath();
      g.moveTo(x, -4);
      g.bezierCurveTo(x + 4, 34, x - 5, 80, x + 1.5, 132);
      g.stroke();
    }
    hairStrandMap = new THREE.CanvasTexture(canvas);
    hairStrandMap.colorSpace = THREE.SRGBColorSpace;
    hairStrandMap.wrapS = THREE.RepeatWrapping;
    hairStrandMap.wrapT = THREE.RepeatWrapping;
    hairStrandMap.repeat.set(2.4, 3.2);
    hairStrandMap.needsUpdate = true;
    return hairStrandMap;
  }

  function hairTone(color) {
    return new THREE.Color(color == null ? 0x2a1c14 : color);
  }

  function meshBounds(obj) {
    const pos = obj.geometry.attributes.position;
    const box = { minX: 1e9, minY: 1e9, minZ: 1e9, maxX: -1e9, maxY: -1e9, maxZ: -1e9 };
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      if (x < box.minX) box.minX = x;
      if (y < box.minY) box.minY = y;
      if (z < box.minZ) box.minZ = z;
      if (x > box.maxX) box.maxX = x;
      if (y > box.maxY) box.maxY = y;
      if (z > box.maxZ) box.maxZ = z;
    }
    return box;
  }

  function headBounds(body) {
    const pos = body.geometry.attributes.position;
    const box = { minX: 1e9, minY: 1e9, minZ: 1e9, maxX: -1e9, maxY: -1e9, maxZ: -1e9 };
    for (let i = 0; i < pos.count; i++) {
      if (regionWeight(body, i, function (bone) { return bone === "head"; }) < 0.4) continue;
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      if (x < box.minX) box.minX = x;
      if (y < box.minY) box.minY = y;
      if (z < box.minZ) box.minZ = z;
      if (x > box.maxX) box.maxX = x;
      if (y > box.maxY) box.maxY = y;
      if (z > box.maxZ) box.maxZ = z;
    }
    return box;
  }

  function rigidFit(obj, cx, cy, cz, sx, sy, sz, dx, dy, dz) {
    const pos = obj.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      pos.setXYZ(
        i,
        cx + (pos.getX(i) - cx) * sx + dx,
        cy + (pos.getY(i) - cy) * sy + dy,
        cz + (pos.getZ(i) - cz) * sz + dz
      );
    }
    pos.needsUpdate = true;
    obj.geometry.computeVertexNormals();
    obj.geometry.computeBoundingBox();
    obj.geometry.computeBoundingSphere();
  }

  function centerHairline(obj) {
    const pos = obj.geometry.attributes.position;
    let minY = 1e9;
    for (let i = 0; i < pos.count; i++) {
      if (Math.abs(pos.getX(i)) > 0.034) continue;
      if (pos.getZ(i) < 0.045) continue;
      minY = Math.min(minY, pos.getY(i));
    }
    return minY < 1e8 ? minY : null;
  }

  function fitHairRigid(obj, body, actor) {
    const head = headBounds(body);
    const hair = meshBounds(obj);
    const label = (obj.name || "").toLowerCase();
    const longHair = label.indexOf("long") >= 0;
    const buzz = label.indexOf("buzz") >= 0;
    const cx = (head.minX + head.maxX) * 0.5;
    const cy = (head.minY + head.maxY) * 0.5;
    const cz = (head.minZ + head.maxZ) * 0.5;
    const wantFront = head.maxZ - (longHair ? 0.004 : 0.01);
    const frontGap = wantFront - hair.maxZ;
    const scale = longHair ? 1.02 : buzz ? 1.08 : 1.08;
    const dz = Math.max(longHair ? 0.002 : 0.008, frontGap * (longHair ? 0.4 : 0.7));
    rigidFit(obj, cx, cy, cz, scale, scale, scale, 0, 0, dz);
    const marks = faceLandmarks(actor, body);
    const line = centerHairline(obj);
    const browY = marks ? marks.browY : head.minY + (head.maxY - head.minY) * 0.62;
    if (line != null) {
      const drop = Math.max(0, Math.min(0.055, line - (browY + (longHair ? 0.01 : 0.002))));
      if (drop > 0.002) rigidFit(obj, 0, 0, 0, 1, 1, 1, 0, -drop, longHair ? 0.002 : 0.006);
    }
  }

  function seatAuthoredHair(obj, body, actor) {
    const label = (obj.name || "").toLowerCase();
    if (label.indexOf("beard") >= 0 || label.indexOf("buzz") >= 0 || !obj.geometry) return;
    const marks = faceLandmarks(actor, body);
    if (!marks) return;
    const longHair = label.indexOf("long") >= 0;
    const head = headBounds(body);
    const hair = meshBounds(obj);
    const line = centerHairline(obj);
    if (line == null) return;
    const target = marks.browY + (longHair ? 0.012 : 0.01);
    const room = Math.max(0, hair.maxY - head.maxY - (longHair ? 0.008 : 0.014));
    const drop = Math.min(Math.max(0, line - target), room, longHair ? 0.008 : 0.014);
    if (drop < 0.003) return;
    const pos = obj.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setY(i, pos.getY(i) - drop);
    pos.needsUpdate = true;
    obj.geometry.computeBoundingBox();
    obj.geometry.computeBoundingSphere();
  }

  function fitBeardRigid(obj, body, actor) {
    const marks = faceLandmarks(actor, body);
    const beard = meshBounds(obj);
    const head = headBounds(body);
    const cx = (beard.minX + beard.maxX) * 0.5;
    const cy = (beard.minY + beard.maxY) * 0.5;
    const cz = (beard.minZ + beard.maxZ) * 0.5;
    const chinY = marks ? marks.chinY : head.minY + 0.04;
    const lipY = marks ? Math.min(marks.noseY - 0.02, marks.chinY + (marks.noseY - marks.chinY) * 0.48) : chinY + 0.055;
    const wantH = Math.max(0.055, lipY - chinY + 0.018);
    const haveH = Math.max(0.04, beard.maxY - beard.minY);
    const sy = Math.max(0.7, Math.min(0.92, wantH / haveH));
    const sx = 0.98;
    const sz = 1.0;
    const dy = (chinY - 0.002) - (cy + (beard.minY - cy) * sy);
    const dz = (head.maxZ - 0.012) - (cz + (beard.maxZ - cz) * sz);
    rigidFit(obj, cx, cy, cz, sx, sy, sz, 0, dy, dz);
  }

  function hairMaterial(color, shell, source) {
    const tone = hairTone(color);
    const hsl = { h: 0, s: 0, l: 0 };
    tone.getHSL(hsl);
    if (hsl.l < 0.14) tone.offsetHSL(0.01, 0.04, 0.07);
    return new THREE.MeshLambertMaterial({
      color: tone,
      map: source && source.map ? source.map : null,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: shell ? -3 : -1,
      polygonOffsetUnits: shell ? -3 : -1,
    });
  }

  function seatFrontHairline(obj, body, actor) {
    const label = (obj.name || "").toLowerCase();
    if (label.indexOf("beard") >= 0 || !obj.geometry || !body || !body.geometry) return;
    const brows = actor.group.getObjectByName("Eyebrows");
    if (!brows || !brows.geometry) return;
    const bp = brows.geometry.attributes.position;
    let browY = -1e9;
    for (let i = 0; i < bp.count; i++) browY = Math.max(browY, bp.getY(i));
    const src = body.geometry.attributes.position;
    let foreheadZ = 0.05;
    for (let i = 0; i < src.count; i++) {
      if (Math.abs(src.getX(i)) > 0.032) continue;
      if (src.getY(i) < browY - 0.004 || src.getY(i) > browY + 0.075) continue;
      foreheadZ = Math.max(foreheadZ, src.getZ(i));
    }
    const buzz = label.indexOf("buzz") >= 0;
    const long = label.indexOf("long") >= 0;
    const pos = obj.geometry.attributes.position;
    let line = 1e9;
    for (let i = 0; i < pos.count; i++) {
      if (Math.abs(pos.getX(i)) > 0.03) continue;
      if (pos.getY(i) < browY - 0.01) continue;
      if (pos.getZ(i) < foreheadZ - 0.014) continue;
      line = Math.min(line, pos.getY(i));
    }
    if (line > 1e8) {
      for (let i = 0; i < pos.count; i++) {
        if (Math.abs(pos.getX(i)) > 0.034 || pos.getZ(i) < 0.02) continue;
        line = Math.min(line, pos.getY(i));
      }
    }
    if (line > 1e8) return;
    const target = browY + (long ? 0.01 : 0.004);
    const drop = Math.max(0, Math.min(buzz ? 0.064 : 0.056, line - target));
    const band = buzz ? 0.074 : 0.064;
    const wantZ = foreheadZ + (buzz ? 0.012 : 0.008);
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);
      const side = Math.abs(x);
      if (side > 0.08 || z < -0.01) continue;
      const inBand = y >= line - 0.014 && y <= line + band;
      if (!inBand) {
        if (buzz && z > 0.012 && y > browY - 0.01 && y < browY + 0.1 && z < wantZ) {
          pos.setZ(i, z + (wantZ - z) * 0.7);
        }
        continue;
      }
      const t = 1 - smoothstep(line - 0.006, line + band, y);
      const across = 1 - smoothstep(0.042, 0.08, side);
      const w = Math.max(t * across, buzz ? 0.35 * across : 0);
      if (drop > 0.003) y -= drop * w;
      if (z < wantZ) z += (wantZ - z) * Math.max(w, buzz ? 0.62 : 0.4);
      const curve = target + side * side * (long ? 1.1 : 1.6);
      if (z > foreheadZ - 0.02 && side < 0.062 && y < curve + 0.028) {
        y += (curve - y) * (0.55 + 0.35 * w);
        if (z < wantZ) z = wantZ;
      }
      if (y < target) y = target;
      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
    obj.geometry.computeVertexNormals();
    obj.geometry.computeBoundingBox();
    obj.geometry.computeBoundingSphere();
  }

  function openBeardMouth(obj, body, actor) {
    if (!/beard/i.test(obj.name || "") || !obj.geometry) return;
    const marks = faceLandmarks(actor, body);
    if (!marks) return;
    const frame = marks.frame;
    const mouthTop = marks.chinY + (marks.noseY - marks.chinY) * 0.58;
    const pos = obj.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      if (Math.abs(x - frame.cx) > 0.03) continue;
      if (y <= mouthTop || z < frame.cz + 0.028) continue;
      pos.setY(i, mouthTop);
    }
    pos.needsUpdate = true;
    obj.geometry.computeVertexNormals();
    obj.geometry.computeBoundingBox();
    obj.geometry.computeBoundingSphere();
  }

  function outwardHairNormals(obj, body) {
    if (!obj.geometry) return;
    obj.geometry.computeVertexNormals();
    const pos = obj.geometry.attributes.position;
    const nrm = obj.geometry.attributes.normal;
    if (!nrm) return;
    const frame = headFrame(body);
    if (!frame) return;
    for (let i = 0; i < pos.count; i++) {
      const dx = pos.getX(i) - frame.cx;
      const dy = pos.getY(i) - frame.cy;
      const dz = pos.getZ(i) - frame.cz;
      if (nrm.getX(i) * dx + nrm.getY(i) * dy + nrm.getZ(i) * dz < 0) {
        nrm.setXYZ(i, -nrm.getX(i), -nrm.getY(i), -nrm.getZ(i));
      }
    }
    nrm.needsUpdate = true;
  }

  function closeForehead(obj, body, actor) {
    const marks = faceLandmarks(actor, body);
    if (!marks || !obj.geometry) return;
    const frame = marks.frame;
    const hairline = marks.browY + 0.002;
    const pos = obj.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);
      const front = smoothstep(frame.cz - 0.004, frame.cz + 0.03, z);
      const side = Math.abs(x - frame.cx);
      if (front > 0.2 && side < 0.074 && y < hairline + 0.016) {
        const pull = front * (1 - smoothstep(0.048, 0.074, side));
        if (y > hairline) y += (hairline + 0.001 - y) * pull * 0.45;
        if (y < hairline) y = hairline;
        z += 0.006 * pull;
      }
      if (front > 0.35 && side < 0.055 && y < hairline) y = hairline;
      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
    outwardHairNormals(obj, body);
  }

  function hairShellColor(color) {
    return hairTone(color);
  }

  function addHairShell(actor, color, style) {
    const body = bodyMesh(actor);
    const marks = faceLandmarks(actor, body);
    if (!body || !marks) return;
    const frame = marks.frame;
    const src = body.geometry;
    const pos = src.attributes.position;
    const nrm = src.attributes.normal;
    const idx = src.index;
    const skinIndex = src.attributes.skinIndex;
    const skinWeight = src.attributes.skinWeight;
    if (!idx || !skinIndex || !skinWeight) return;
    const hairline = marks.browY + (style === "crop" ? 0.004 : style === "fringe" ? 0.006 : 0.005);
    const scalp = new Uint8Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      if (regionWeight(body, i, function (bone) { return bone === "head"; }) < 0.28) continue;
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const sideAmt = Math.abs(x - frame.cx);
      const ear = sideAmt > frame.span * 0.4 && y < marks.browY + 0.02 && z < frame.cz + 0.02;
      if (ear) continue;
      const side = Math.min(1, sideAmt / Math.max(0.04, frame.span * 0.4));
      const back = Math.max(0, (frame.cz + 0.008 - z) / Math.max(0.04, frame.span * 0.46));
      const line = hairline - side * 0.006 - back * 0.055;
      if (y >= line) scalp[i] = 1;
    }
    const remap = new Int32Array(pos.count);
    remap.fill(-1);
    const positions = [];
    const normals = [];
    const joints = [];
    const weights = [];
    const uvs = [];
    const indices = [];
    const uv = src.attributes.uv;
    const push = style === "crop" ? 0.011 : 0.009;
    function emit(i) {
      if (remap[i] >= 0) return remap[i];
      const nx = nrm ? nrm.getX(i) : 0;
      const ny = nrm ? nrm.getY(i) : 1;
      const nz = nrm ? nrm.getZ(i) : 0;
      const len = Math.hypot(nx, ny, nz) || 1;
      const front = Math.max(0, (pos.getZ(i) - frame.cz) / Math.max(0.04, frame.span * 0.42));
      const nearLine = 1 - smoothstep(hairline + 0.01, hairline + 0.055, pos.getY(i));
      const extra = front * (style === "fringe" ? 0.01 : 0.014 + nearLine * 0.012);
      remap[i] = positions.length / 3;
      positions.push(
        pos.getX(i) + (nx / len) * (push + extra),
        pos.getY(i) + (ny / len) * push,
        pos.getZ(i) + (nz / len) * (push + extra) + front * (0.004 + nearLine * 0.008)
      );
      normals.push(nx / len, ny / len, nz / len);
      if (uv) uvs.push(uv.getX(i), uv.getY(i));
      else uvs.push(0, 0);
      for (let k = 0; k < 4; k++) {
        joints.push(skinIndex.getComponent(i, k));
        weights.push(skinWeight.getComponent(i, k));
      }
      return remap[i];
    }
    for (let t = 0; t < idx.count; t += 3) {
      const a = idx.getX(t);
      const b = idx.getX(t + 1);
      const c = idx.getX(t + 2);
      const score = (scalp[a] ? 1 : 0) + (scalp[b] ? 1 : 0) + (scalp[c] ? 1 : 0);
      if (score < 1) continue;
      const cy = (pos.getY(a) + pos.getY(b) + pos.getY(c)) / 3;
      const cz = (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3;
      if (cz > frame.cz + 0.01 && cy < hairline - 0.002) continue;
      if (cy < marks.browY - 0.001 && cz > frame.cz) continue;
      indices.push(emit(a), emit(b), emit(c));
    }
    if (indices.length < 12) return;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(joints, 4));
    geo.setAttribute("skinWeight", new THREE.Float32BufferAttribute(weights, 4));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mat = hairMaterial(color, true);
    const shell = new THREE.SkinnedMesh(geo, mat);
    shell.name = "HairShell";
    shell.castShadow = true;
    shell.frustumCulled = false;
    shell.renderOrder = 1;
    shell.visible = true;
    shell.bind(body.skeleton, body.bindMatrix);
    shell.position.copy(body.position);
    shell.quaternion.copy(body.quaternion);
    shell.scale.copy(body.scale);
    body.parent.add(shell);
    addSmoothScalp(actor, color, style);
  }

  function addSmoothScalp(actor, color, style) {
    const body = bodyMesh(actor);
    const marks = faceLandmarks(actor, body);
    if (!body || !marks) return;
    const frame = marks.frame;
    const src = body.geometry.attributes.position;
    let headHalf = 0.08;
    let crownY = frame.maxY;
    let frontZ = frame.cz;
    let backZ = frame.cz;
    for (let i = 0; i < src.count; i++) {
      if (regionWeight(body, i, function (bone) { return bone === "head"; }) < 0.35) continue;
      headHalf = Math.max(headHalf, Math.abs(src.getX(i) - frame.cx));
      crownY = Math.max(crownY, src.getY(i));
      frontZ = Math.max(frontZ, src.getZ(i));
      backZ = Math.min(backZ, src.getZ(i));
    }
    const hairline = marks.browY + (style === "crop" ? 0.01 : 0.014);
    const rx = headHalf + (style === "crop" ? 0.002 : -0.002);
    const rzF = Math.max(0.07, frontZ - frame.cz) + (style === "crop" ? 0.006 : 0.0);
    const rzB = Math.max(0.068, frame.cz - backZ) + 0.002;
    const top = crownY + (style === "crop" ? -0.006 : -0.012);
    const segs = 40;
    const rings = 16;
    const positions = [];
    const uvs = [];
    const joints = [];
    const weights = [];
    const indices = [];
    const headIndex = headBoneIndex(body);
    function rimY(theta) {
      const back = Math.max(0, -Math.cos(theta));
      const side = Math.abs(Math.sin(theta));
      return hairline - back * 0.048 - side * 0.012;
    }
    for (let r = 0; r <= rings; r++) {
      const t = r / rings;
      const phi = t * Math.PI * 0.58;
      for (let s = 0; s <= segs; s++) {
        const theta = (s / segs) * Math.PI * 2;
        const sx = Math.sin(theta);
        const cz = Math.cos(theta);
        const rz = cz >= 0 ? rzF : rzB;
        const yRim = rimY(theta);
        const y = top - (top - yRim) * (1 - Math.cos(phi)) / (1 - Math.cos(Math.PI * 0.58));
        const radial = Math.sin(phi);
        const lift = style === "crop" ? 0.0 : 0.001;
        positions.push(
          frame.cx + sx * rx * radial,
          y + lift * (1 - t),
          frame.cz + cz * rz * radial + (cz > 0 ? 0.002 : 0)
        );
        uvs.push(s / segs, t);
        joints.push(headIndex, 0, 0, 0);
        weights.push(1, 0, 0, 0);
      }
    }
    for (let r = 0; r < rings; r++) {
      for (let s = 0; s < segs; s++) {
        const a = r * (segs + 1) + s;
        const b = a + 1;
        const c = a + segs + 1;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(joints, 4));
    geo.setAttribute("skinWeight", new THREE.Float32BufferAttribute(weights, 4));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const cap = new THREE.SkinnedMesh(geo, hairMaterial(color, true));
    cap.name = "ScalpCap";
    cap.castShadow = true;
    cap.frustumCulled = false;
    cap.renderOrder = 0;
    cap.bind(body.skeleton, body.bindMatrix);
    cap.position.copy(body.position);
    cap.quaternion.copy(body.quaternion);
    cap.scale.copy(body.scale);
    body.parent.add(cap);
  }

  function addBeardShell(actor, color) {
    const body = bodyMesh(actor);
    const marks = faceLandmarks(actor, body);
    if (!body || !marks) return;
    const frame = marks.frame;
    const src = body.geometry;
    const pos = src.attributes.position;
    const nrm = src.attributes.normal;
    const idx = src.index;
    const skinIndex = src.attributes.skinIndex;
    const skinWeight = src.attributes.skinWeight;
    if (!idx || !skinIndex || !skinWeight) return;
    const mouthY = marks.chinY + (marks.noseY - marks.chinY) * 0.4;
    const lipY = Math.min(marks.noseY - 0.024, mouthY + 0.004);
    const jaw = new Uint8Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      if (regionWeight(body, i, function (bone) { return bone === "head"; }) < 0.28) continue;
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      if (y > lipY + 0.006 || y < marks.chinY - 0.006) continue;
      const side = Math.abs(x - frame.cx);
      if (side > 0.086) continue;
      const chin = side < 0.07 && y < mouthY + 0.01 && z > marks.chinZ - 0.04;
      const cheek = side > 0.016 && side < 0.084 && z > frame.cz - 0.012 && y < mouthY + 0.004 && y > marks.chinY - 0.004;
      const jawline = side > 0.02 && side < 0.084 && y < mouthY && y > marks.chinY - 0.006 && z > frame.cz - 0.02;
      if (!(chin || cheek || jawline)) continue;
      if (side < 0.014 && y > mouthY - 0.004 && z > marks.chinZ + 0.008) continue;
      jaw[i] = 1;
    }
    const remap = new Int32Array(pos.count);
    remap.fill(-1);
    const positions = [];
    const normals = [];
    const joints = [];
    const weights = [];
    const uvs = [];
    const indices = [];
    const uv = src.attributes.uv;
    function emit(i) {
      if (remap[i] >= 0) return remap[i];
      const nx = nrm ? nrm.getX(i) : 0;
      const ny = nrm ? nrm.getY(i) : 0;
      const nz = nrm ? nrm.getZ(i) : 1;
      const len = Math.hypot(nx, ny, nz) || 1;
      const front = Math.max(0, (pos.getZ(i) - frame.cz) / 0.08);
      remap[i] = positions.length / 3;
      positions.push(
        pos.getX(i) + (nx / len) * 0.01,
        pos.getY(i) + (ny / len) * 0.003,
        pos.getZ(i) + (nz / len) * 0.012 + front * 0.005
      );
      normals.push(nx / len, ny / len, nz / len);
      if (uv) uvs.push(uv.getX(i), uv.getY(i));
      else uvs.push(0, 0);
      for (let k = 0; k < 4; k++) {
        joints.push(skinIndex.getComponent(i, k));
        weights.push(skinWeight.getComponent(i, k));
      }
      return remap[i];
    }
    for (let t = 0; t < idx.count; t += 3) {
      const a = idx.getX(t);
      const b = idx.getX(t + 1);
      const c = idx.getX(t + 2);
      const score = (jaw[a] ? 1 : 0) + (jaw[b] ? 1 : 0) + (jaw[c] ? 1 : 0);
      if (score < 1) continue;
      const cy = (pos.getY(a) + pos.getY(b) + pos.getY(c)) / 3;
      const cz = (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3;
      const cx = (pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3;
      if (cz > frame.cz + 0.04 && cy > mouthY + 0.002 && Math.abs(cx - frame.cx) < 0.016) continue;
      if (cy < marks.chinY - 0.006) continue;
      if (cy > lipY + 0.002) continue;
      indices.push(emit(a), emit(b), emit(c));
    }
    if (indices.length < 12) return;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(joints, 4));
    geo.setAttribute("skinWeight", new THREE.Float32BufferAttribute(weights, 4));
    geo.setIndex(indices);
    const smoothPos = geo.attributes.position;
    for (let pass = 0; pass < 4; pass++) {
      const next = [];
      for (let i = 0; i < smoothPos.count; i++) next.push(smoothPos.getX(i), smoothPos.getY(i), smoothPos.getZ(i));
      const adj = Array.from({ length: smoothPos.count }, function () { return []; });
      for (let t = 0; t < indices.length; t += 3) {
        const ia = indices[t];
        const ib = indices[t + 1];
        const ic = indices[t + 2];
        adj[ia].push(ib, ic);
        adj[ib].push(ia, ic);
        adj[ic].push(ia, ib);
      }
      for (let i = 0; i < smoothPos.count; i++) {
        if (!adj[i].length) continue;
        let sx = 0;
        let sy = 0;
        let sz = 0;
        adj[i].forEach(function (j) {
          sx += smoothPos.getX(j);
          sy += smoothPos.getY(j);
          sz += smoothPos.getZ(j);
        });
        const n = adj[i].length;
        next[i * 3] = smoothPos.getX(i) * 0.55 + (sx / n) * 0.45;
        next[i * 3 + 1] = smoothPos.getY(i) * 0.55 + (sy / n) * 0.45;
        next[i * 3 + 2] = smoothPos.getZ(i) * 0.55 + (sz / n) * 0.45;
      }
      for (let i = 0; i < smoothPos.count; i++) smoothPos.setXYZ(i, next[i * 3], next[i * 3 + 1], next[i * 3 + 2]);
    }
    smoothPos.needsUpdate = true;
    geo.computeVertexNormals();
    const beardTone = hairTone(color);
    beardTone.offsetHSL(0.015, -0.02, 0.055);
    const mat = new THREE.MeshLambertMaterial({
      color: beardTone,
      map: hairStrandTexture(),
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    const shell = new THREE.SkinnedMesh(geo, mat);
    shell.name = "BeardShell";
    shell.castShadow = true;
    shell.frustumCulled = false;
    shell.renderOrder = 2;
    shell.visible = true;
    shell.bind(body.skeleton, body.bindMatrix);
    shell.position.copy(body.position);
    shell.quaternion.copy(body.quaternion);
    shell.scale.copy(body.scale);
    body.parent.add(shell);
  }

  function addSmoothBeard(actor, color) {
    const body = bodyMesh(actor);
    const marks = faceLandmarks(actor, body);
    if (!body || !marks) return;
    const frame = marks.frame;
    const src = body.geometry.attributes.position;
    const nrm = body.geometry.attributes.normal;
    const samples = [];
    for (let i = 0; i < src.count; i++) {
      if (regionWeight(body, i, function (bone) { return bone === "head"; }) < 0.35) continue;
      const y = src.getY(i);
      const z = src.getZ(i);
      if (y < marks.chinY - 0.02 || y > marks.noseY - 0.012) continue;
      if (z < frame.cz - 0.03) continue;
      samples.push(i);
    }
    if (samples.length < 8) return;
    const mouthY = marks.chinY + (marks.noseY - marks.chinY) * 0.46;
    const headIndex = headBoneIndex(body);
    const positions = [];
    const uvs = [];
    const joints = [];
    const weights = [];
    const indices = [];
    const cols = 26;
    const rows = 8;
    function nearest(x, y, z) {
      let best = samples[0];
      let bestD = 1e9;
      for (let s = 0; s < samples.length; s++) {
        const i = samples[s];
        const dx = src.getX(i) - x;
        const dy = src.getY(i) - y;
        const dz = src.getZ(i) - z;
        const d = dx * dx + dy * dy * 1.4 + dz * dz;
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      }
      return best;
    }
    for (let r = 0; r <= rows; r++) {
      const v = r / rows;
      for (let c = 0; c <= cols; c++) {
        const u = c / cols;
        const ang = Math.PI * (0.12 + u * 0.76);
        const side = Math.cos(ang);
        const front = Math.sin(ang);
        const cheek = Math.abs(side);
        const yTop = mouthY + 0.012 - cheek * 0.004;
        const yBot = marks.chinY - 0.016;
        const y = yTop + (yBot - yTop) * v;
        const x = frame.cx + side * (0.068 + cheek * 0.014);
        const z = frame.cz + 0.018 + front * 0.06;
        const hit = nearest(x, y, z);
        const nx = nrm ? nrm.getX(hit) : 0;
        const ny = nrm ? nrm.getY(hit) : 0;
        const nz = nrm ? nrm.getZ(hit) : 1;
        const len = Math.hypot(nx, ny, nz) || 1;
        const lift = 0.011 + (1 - v) * 0.003;
        positions.push(
          src.getX(hit) + (nx / len) * lift,
          src.getY(hit) + (ny / len) * lift * 0.4,
          src.getZ(hit) + (nz / len) * lift
        );
        uvs.push(u, v);
        joints.push(headIndex, 0, 0, 0);
        weights.push(1, 0, 0, 0);
      }
    }
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const a = r * (cols + 1) + c;
        const b = a + 1;
        const d = a + cols + 1;
        const e = d + 1;
        indices.push(a, d, b, b, d, e);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(joints, 4));
    geo.setAttribute("skinWeight", new THREE.Float32BufferAttribute(weights, 4));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const tone = hairTone(color);
    const beardHsl = { h: 0, s: 0, l: 0 };
    tone.getHSL(beardHsl);
    tone.setHSL(beardHsl.h, Math.min(0.48, beardHsl.s + 0.02), Math.min(0.32, beardHsl.l + 0.06));
    const beard = new THREE.SkinnedMesh(geo, new THREE.MeshLambertMaterial({
      color: tone,
      map: hairStrandTexture(),
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    }));
    beard.name = "BeardSmooth";
    beard.castShadow = true;
    beard.frustumCulled = false;
    beard.renderOrder = 4;
    beard.bind(body.skeleton, body.bindMatrix);
    beard.position.copy(body.position);
    beard.quaternion.copy(body.quaternion);
    beard.scale.copy(body.scale);
    body.parent.add(beard);
  }

  function addForeheadFill(actor, color) {
    const body = bodyMesh(actor);
    const marks = faceLandmarks(actor, body);
    if (!body || !marks) return;
    const frame = marks.frame;
    const src = body.geometry;
    const pos = src.attributes.position;
    const nrm = src.attributes.normal;
    const idx = src.index;
    const skinIndex = src.attributes.skinIndex;
    const skinWeight = src.attributes.skinWeight;
    if (!idx || !skinIndex || !skinWeight) return;
    const top = marks.browY + 0.062;
    const bot = marks.browY + 0.003;
    const band = new Uint8Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      if (regionWeight(body, i, function (bone) { return bone === "head"; }) < 0.4) continue;
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      if (y < bot || y > top) continue;
      if (z < frame.cz + 0.012) continue;
      if (Math.abs(x - frame.cx) > 0.072) continue;
      band[i] = 1;
    }
    const remap = new Int32Array(pos.count);
    remap.fill(-1);
    const positions = [];
    const normals = [];
    const joints = [];
    const weights = [];
    const indices = [];
    function emit(i) {
      if (remap[i] >= 0) return remap[i];
      const nx = nrm ? nrm.getX(i) : 0;
      const ny = nrm ? nrm.getY(i) : 0;
      const nz = nrm ? nrm.getZ(i) : 1;
      const len = Math.hypot(nx, ny, nz) || 1;
      remap[i] = positions.length / 3;
      positions.push(
        pos.getX(i) + (nx / len) * 0.016,
        pos.getY(i) + (ny / len) * 0.004,
        pos.getZ(i) + (nz / len) * 0.018
      );
      normals.push(nx / len, ny / len, nz / len);
      for (let k = 0; k < 4; k++) {
        joints.push(skinIndex.getComponent(i, k));
        weights.push(skinWeight.getComponent(i, k));
      }
      return remap[i];
    }
    for (let t = 0; t < idx.count; t += 3) {
      const a = idx.getX(t);
      const b = idx.getX(t + 1);
      const c = idx.getX(t + 2);
      if (!(band[a] && band[b] && band[c])) continue;
      indices.push(emit(a), emit(b), emit(c));
    }
    if (indices.length < 9) return;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(joints, 4));
    geo.setAttribute("skinWeight", new THREE.Float32BufferAttribute(weights, 4));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const fill = new THREE.SkinnedMesh(geo, hairMaterial(color, true));
    fill.name = "ForeheadFill";
    fill.castShadow = true;
    fill.frustumCulled = false;
    fill.renderOrder = 2;
    fill.bind(body.skeleton, body.bindMatrix);
    fill.position.copy(body.position);
    fill.quaternion.copy(body.quaternion);
    fill.scale.copy(body.scale);
    body.parent.add(fill);
  }

  function forceHeadWeights(mesh, body) {
    if (!mesh.geometry || !body.skeleton) return;
    const idx = mesh.geometry.attributes.skinIndex;
    const wt = mesh.geometry.attributes.skinWeight;
    if (!idx || !wt) return;
    const head = headBoneIndex(body);
    for (let i = 0; i < idx.count; i++) {
      idx.setXYZW(i, head, 0, 0, 0);
      wt.setXYZW(i, 1, 0, 0, 0);
    }
    idx.needsUpdate = true;
    wt.needsUpdate = true;
  }

  function lowerHairline(mesh) {
    const pos = mesh.geometry && mesh.geometry.attributes.position;
    if (!pos) return;
    const name = mesh.name || "";
    if (/buzzed|beard/i.test(name)) return;
    let maxY = -1e9;
    for (let i = 0; i < pos.count; i++) maxY = Math.max(maxY, pos.getY(i));
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const z = pos.getZ(i);
      if (z < 0.035 || y > maxY - 0.045) continue;
      const front = Math.min(1, (z - 0.035) / 0.04);
      pos.setY(i, y - 0.018 * front);
      pos.setZ(i, z + 0.006 * front);
    }
    pos.needsUpdate = true;
    mesh.geometry.computeBoundingBox();
    mesh.geometry.computeBoundingSphere();
  }

  function addHair(actor, style, color) {
    const head = actor.group.getObjectByName("Head");
    if (!head || !style) return;
    const key = style === "crop" ? (actor.kind === "mum" ? "hair_buzzedfemale" : "hair_buzzed")
      : style === "fringe" ? "hair_long"
      : style === "beard" ? "hair_simpleparted"
      : "hair_simpleparted";
    const body = bodyMesh(actor);
    if (!body) return;
    function wear(model, tint) {
      if (!model) return;
      const hair = global.cloneSkinned ? global.cloneSkinned(model) : model.clone(true);
      const worn = [];
      hair.traverse(function (obj) {
        if (!obj.isSkinnedMesh || !obj.material) return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        const next = mats.map(function (src) {
          return hairMaterial(tint || 0x1a120e, false, src);
        });
        obj.material = Array.isArray(obj.material) ? next : next[0];
        obj.castShadow = true;
        obj.frustumCulled = false;
        obj.renderOrder = 3;
        if (obj.geometry) {
          obj.geometry = obj.geometry.clone();
          obj.geometry.computeBoundingBox();
          obj.geometry.computeBoundingSphere();
        }
        seatFrontHairline(obj, body, actor);
        openBeardMouth(obj, body, actor);
        obj.bind(body.skeleton, body.bindMatrix);
        forceHeadWeights(obj, body);
        obj.position.copy(body.position);
        obj.quaternion.copy(body.quaternion);
        obj.scale.copy(body.scale);
        obj.visible = true;
        worn.push(obj);
      });
      worn.forEach(function (obj) { body.parent.add(obj); });
    }
    wear(house().models[key], color);
    if (style === "beard") wear(house().models.hair_beard, color);
    const cap = body.parent.getObjectByName("ScalpCap");
    if (cap) cap.visible = false;
    const shell = body.parent.getObjectByName("HairShell");
    if (shell) shell.visible = false;
    body.parent.traverse(function (obj) {
      if (!obj.isMesh || !obj.material || !obj.material.color) return;
      const label = (obj.name || "").toLowerCase();
      const beardMesh = obj.name === "BeardShell" || obj.name === "BeardSmooth" || obj.name === "BeardChin" || label.indexOf("beard") >= 0;
      if (label.indexOf("hair") < 0 && obj.name !== "HairShell" && obj.name !== "ScalpCap" && obj.name !== "ForeheadFill" && !beardMesh) return;
      if (beardMesh) {
        const beardTone = hairTone(color);
        beardTone.offsetHSL(0.012, -0.03, 0.05);
        obj.material.color.copy(beardTone);
      } else {
        obj.material.color.copy(hairTone(color));
      }
      obj.material.needsUpdate = true;
    });
  }

  function applySneak(actor, on) {
    if (!on) return;
    const torso = actor.group.getObjectByName("spine_02") || actor.group.getObjectByName("spine_01");
    const hips = actor.group.getObjectByName("pelvis");
    if (torso) torso.rotation.x += 0.18;
    if (hips) hips.position.y -= 0.03;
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
    mesh.userData.ignoreCam = true;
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
    const wantYaw = Math.atan2(dx, dz);
    let turn = wantYaw - actor.yaw;
    while (turn > Math.PI) turn -= Math.PI * 2;
    while (turn < -Math.PI) turn += Math.PI * 2;
    actor.yaw += turn * (1 - Math.pow(0.0008, dt));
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

  function occludesView(obj) {
    if (!obj || !obj.isMesh || !obj.visible) return false;
    const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    if (mat && mat.transparent && mat.opacity < 0.45) return false;
    let node = obj;
    while (node) {
      if (Play.player && node === Play.player.group) return false;
      for (let i = 0; i < Play.actors.length; i++) {
        if (node === Play.actors[i].group) return false;
      }
      if (node.userData && node.userData.ignoreCam) return false;
      node = node.parent;
    }
    const name = (obj.name || "").toLowerCase();
    if (name.indexOf("hair") >= 0 || name === "eyes" || name === "eyebrows") return false;
    return true;
  }

  function viewClear(tx, ty, tz) {
    const H = house();
    const p = Play.player;
    if (!H.scene || !p) return true;
    if (!Play.raycaster) Play.raycaster = new THREE.Raycaster();
    const samples = [
      [p.x, p.y + 1.52, p.z],
      [p.x, p.y + 1.18, p.z],
      [p.x, p.y + 0.78, p.z],
      [p.x + 0.16, p.y + 1.34, p.z],
      [p.x - 0.16, p.y + 1.34, p.z],
    ];
    let clear = 0;
    for (let i = 0; i < samples.length; i++) {
      const target = new THREE.Vector3(samples[i][0], samples[i][1], samples[i][2]);
      const origin = new THREE.Vector3(tx, ty, tz);
      const dir = target.clone().sub(origin);
      const dist = dir.length();
      if (dist < 0.2) continue;
      Play.raycaster.set(origin, dir.multiplyScalar(1 / dist));
      Play.raycaster.near = 0.05;
      Play.raycaster.far = Math.max(0.1, dist - 0.28);
      const hits = Play.raycaster.intersectObjects(H.scene.children, true);
      let blocked = false;
      for (let h = 0; h < hits.length; h++) {
        if (occludesView(hits[h].object)) {
          blocked = true;
          break;
        }
      }
      if (!blocked) clear += 1;
      else if (i < 3) return false;
    }
    return clear >= 4;
  }

  function updateCamera(dt) {
    const H = house();
    const p = Play.player;
    const onStairs = H.onStairs(p.x, p.z);
    const ceiling = onStairs ? 4.28 : (p.y > 1.2 ? H.UPPER + 1.86 : 2.04);
    const playerRoomGuess = (function () {
      for (let i = 0; i < H.rooms.length; i++) {
        const room = H.rooms[i];
        if (p.x >= room.x0 && p.x <= room.x1 && p.z >= room.z0 && p.z <= room.z1 && Math.abs(room.y - p.y) < 1.15) return room;
      }
      return null;
    })();
    const tightRoom = !!(playerRoomGuess && (playerRoomGuess.id === "landing" || playerRoomGuess.id === "kitchen" || playerRoomGuess.id === "hall"));
    const smallRoom = onStairs || tightRoom;
    const wantFov = onStairs ? 72 : (tightRoom ? 82 : 64);
    if (H.camera.fov !== wantFov) {
      H.camera.fov = wantFov;
      H.camera.updateProjectionMatrix();
    }
    const cy = onStairs
      ? Math.min(ceiling - 0.12, Math.max(p.y + 2.05, 3.55))
      : Math.min(ceiling - 0.12, Math.max(p.y + (tightRoom ? 1.86 : (smallRoom ? 1.64 : 1.34)), p.y + 1.52 + Math.sin(Play.pitch) * 0.28));
    const swings = [0, 0.28, -0.28, 0.56, -0.56, 0.88, -0.88, 1.22, -1.22, 1.62, -1.62, 2.1, -2.1, 2.6, -2.6, 3.14];
    const dists = Play.hidden ? [5.4, 4.5, 3.6, 2.8, 2.2] : (tightRoom ? [4.6, 4.15, 3.7, 3.3, 2.95, 2.55, 2.2] : (onStairs ? [3.6, 3.2, 2.85, 2.5, 2.2, 1.95] : [6.3, 5.5, 4.7, 4.0, 3.3, 2.7, 2.15]));
    const roomAt = function (x, z, y) {
      for (let i = 0; i < H.rooms.length; i++) {
        const room = H.rooms[i];
        if (x >= room.x0 && x <= room.x1 && z >= room.z0 && z <= room.z1 && Math.abs(room.y - y) < 1.15) return room;
      }
      return null;
    };
    const playerRoom = roomAt(p.x, p.z, p.y);
    const garden = p.z > 5.35 && p.y < 0.6;
    function sofaBetween(tx, tz) {
      const sofa = H.sofa;
      if (!sofa) return false;
      const pad = 0.55;
      const playerSide = p.z < sofa.z0 - 0.04 ? -1 : (p.z > sofa.z1 + 0.04 ? 1 : 0);
      const camSide = tz < sofa.z0 - 0.02 ? -1 : (tz > sofa.z1 + 0.02 ? 1 : 0);
      if (!playerSide || !camSide || playerSide === camSide) return false;
      if (tx > sofa.x0 - pad && tx < sofa.x1 + pad) return true;
      const crossZ = playerSide < 0 ? sofa.z0 : sofa.z1;
      const span = tz - p.z;
      if (Math.abs(span) < 0.001) return false;
      const t = (crossZ - p.z) / span;
      if (t < 0 || t > 1) return false;
      const x = p.x + (tx - p.x) * t;
      return x > sofa.x0 - pad && x < sofa.x1 + pad;
    }
    let sameRoomOnly = !garden;
    const fits = function (tx, tz, ty) {
      if (ty > ceiling - 0.04 || ty < p.y + (onStairs ? 0.38 : 1.05)) return false;
      if (garden && tz < 5.48) return false;
      if (!garden && (tx < -6.48 || tx > 7.38 || tz < -4.42 || tz > 5.18)) return false;
      if (Math.hypot(tx - p.x, tz - p.z) < (onStairs ? 1.7 : (tightRoom ? 2.15 : (smallRoom ? 1.95 : 1.85)))) return false;
      if (sofaBetween(tx, tz)) return false;
      if (actorBlocksCam(tx, ty, tz)) return false;
      const landingOverlook = !!(playerRoom && playerRoom.id === "landing" && tx > -0.2 && tx < 3.2 && tz > 2.55 && tz < 4.55);
      if (onStairs) {
        const onRun = tx > 1.28 && tx < 2.84 && tz > 3.08 && tz < 5.08;
        const atFoot = tz > 4.85 && tz < 5.18 && tx > 0.2 && tx < 3.05;
        const hallSide = tx > 0.28 && tx < 1.18 && tz > 3.4 && tz < 5.18;
        const fromLanding = tx > -0.05 && tx < 3.05 && tz > -1.15 && tz < 3.08;
        if (!onRun && !atFoot && !hallSide && !fromLanding) return false;
        if (onRun && ty < H.floorY(tx, tz, p.y) + 1.15) return false;
      } else {
        const floor = H.floorY(tx, tz, p.y);
        const stairCam = H.onStairs(tx, tz) || (tx > 1.16 && tx < 2.95 && tz > 3.02 && tz < 5.22);
        if (!stairCam && !landingOverlook && Math.abs(floor - p.y) > 0.45) return false;
        if (playerRoom) {
          const camRoom = roomAt(tx, tz, p.y);
          const dist = Math.hypot(tx - p.x, tz - p.z);
          const near = dist < 1.7;
          const adjacent = camRoom && camRoom.id !== playerRoom.id && dist < 5.2;
          const landingStairs = playerRoom.id === "landing" && (stairCam || landingOverlook) && dist < 5.2;
          if (sameRoomOnly && !landingOverlook && camRoom && camRoom.id !== playerRoom.id) return false;
          if (sameRoomOnly && !camRoom && !garden && !landingOverlook) return false;
          if (camRoom && camRoom.id !== playerRoom.id && !near && !adjacent && !landingOverlook) return false;
          if (!camRoom && !near && !garden && !landingStairs) return false;
        }
      }
      if (!H.cameraFits(tx, ty, tz)) return false;
      if (onStairs) {
        if (stairSightBlocked(tx, ty, tz)) return false;
      } else if (H.lineBlocked(p.x, p.y + 1.42, p.z, tx, ty, tz, true)) return false;
      if (!viewClear(tx, ty, tz)) return false;
      return true;
    };
    function actorBlocksCam(tx, ty, tz) {
      for (let i = 0; i < Play.actors.length; i++) {
        const actor = Play.actors[i];
        const ax = actor.group.position.x;
        const ay = actor.group.position.y;
        const az = actor.group.position.z;
        if (Math.hypot(tx - ax, tz - az) < 0.68 && ty > ay + 0.15 && ty < ay + 2.05) return true;
      }
      return false;
    }
    function stairSightBlocked(tx, ty, tz) {
      const steps = 28;
      for (let i = 1; i < steps; i++) {
        const t = i / steps;
        const x = p.x + (tx - p.x) * t;
        const y = (p.y + 1.42) + (ty - (p.y + 1.42)) * t;
        const z = p.z + (tz - p.z) * t;
        for (let c = 0; c < H.colliders.length; c++) {
          const boxc = H.colliders[c];
          if (boxc.kind !== "wall" && boxc.kind !== "cam") continue;
          const stairStep = boxc.kind === "cam" && boxc.x0 > 1.0 && boxc.x1 < 3.1 && boxc.z0 > 2.9 && boxc.z1 < 5.35 && boxc.y1 < 2.7;
          if (stairStep) continue;
          if (x > boxc.x0 && x < boxc.x1 && z > boxc.z0 && z < boxc.z1 && y > boxc.y0 && y < boxc.y1) return true;
        }
      }
      return false;
    }
    let cx = p.x - Math.sin(Play.yaw) * 2.4;
    let cz = p.z - Math.cos(Play.yaw) * 2.4;
    let found = false;
    const consider = function (tx, tz) {
      if (!fits(tx, tz, cy)) return false;
      cx = tx;
      cz = tz;
      found = true;
      return true;
    };
    if (onStairs) {
      const picks = [[2.05, 1.52], [1.42, 1.64], [2.64, 1.64], [2.05, 0.72], [1.35, 2.15], [2.7, 2.15], [0.52, 4.55]];
      for (let i = 0; i < picks.length && !found; i++) consider(picks[i][0], picks[i][1]);
      const stairDists = [2.8, 2.4, 2.05, 1.75];
      for (let d = 0; d < stairDists.length && !found; d++) {
        consider(2.05, Math.max(0.55, p.z - stairDists[d]));
        if (!found) consider(0.55, Math.min(5.05, p.z + 0.4));
      }
    }
    if (garden && !found) {
      const gardenDists = [5.2, 4.6, 4.0, 3.4, 2.8];
      for (let d = 0; d < gardenDists.length && !found; d++) {
        for (let s = 0; s < swings.length && !found; s++) {
          const yaw = Play.yaw + swings[s];
          const tx = p.x - Math.sin(yaw) * gardenDists[d];
          const tz = p.z - Math.cos(yaw) * gardenDists[d];
          if (tz < 5.55) continue;
          consider(tx, tz);
        }
      }
    }
    const sweep = function () {
      for (let d = 0; d < dists.length && !found; d++) {
        for (let s = 0; s < swings.length; s++) {
          const yaw = Play.yaw + swings[s];
          if (consider(p.x - Math.sin(yaw) * dists[d], p.z - Math.cos(yaw) * dists[d])) break;
        }
      }
    };
    if (!found) sweep();
    if (!found && garden) {
      sameRoomOnly = false;
      sweep();
    }
    if (tightRoom) {
      const roomId = playerRoom ? playerRoom.id : "";
      const held = Play._pullCam;
      const reuse = held && held.room === roomId && Math.hypot(p.x - held.px, p.z - held.pz) < 0.32 && Math.abs(Play.yaw - held.yaw) < 0.2 && fits(held.x, held.z, cy);
      if (reuse && (!found || Math.hypot(held.x - p.x, held.z - p.z) >= Math.hypot(cx - p.x, cz - p.z) - 0.05)) {
        cx = held.x;
        cz = held.z;
        found = true;
      } else if (!found || Math.hypot(cx - p.x, cz - p.z) < 3.7) {
        let best = found ? { x: cx, z: cz } : null;
        let bestScore = found ? Math.hypot(cx - p.x, cz - p.z) * 1.5 : -1e9;
        const scanPull = function (tx, tz) {
          if (!fits(tx, tz, cy)) return;
          const dx = tx - p.x;
          const dz = tz - p.z;
          const dist = Math.hypot(dx, dz);
          const behind = (-Math.sin(Play.yaw) * dx + -Math.cos(Play.yaw) * dz) / Math.max(0.001, dist);
          const score = dist * 1.7 + behind * 1.1;
          if (score > bestScore) {
            bestScore = score;
            best = { x: tx, z: tz };
          }
        };
        if (playerRoom) {
          for (let x = playerRoom.x0 + 0.32; x <= playerRoom.x1 - 0.32; x += 0.42) {
            for (let z = playerRoom.z0 + 0.32; z <= playerRoom.z1 - 0.32; z += 0.42) scanPull(x, z);
          }
        }
        if (playerRoom && playerRoom.id === "landing") {
          for (let x = 0.2; x <= 3.0; x += 0.4) {
            for (let z = 2.8; z <= 4.3; z += 0.36) scanPull(x, z);
          }
          scanPull(-0.9, 0.55);
          scanPull(-1.2, 1.15);
        }
        if (best && (!found || Math.hypot(best.x - p.x, best.z - p.z) > Math.hypot(cx - p.x, cz - p.z) + 0.12)) {
          cx = best.x;
          cz = best.z;
          found = true;
        }
        if (found) Play._pullCam = { room: roomId, px: p.x, pz: p.z, yaw: Play.yaw, x: cx, z: cz };
      }
    }
    if (!found) {
      sameRoomOnly = false;
      let best = null;
      let bestScore = -1e9;
      const scan = function (tx, tz) {
        if (!fits(tx, tz, cy)) return;
        const dx = tx - p.x;
        const dz = tz - p.z;
        const dist = Math.hypot(dx, dz);
        const behind = (-Math.sin(Play.yaw) * dx + -Math.cos(Play.yaw) * dz) / Math.max(0.001, dist);
        const score = dist * 1.4 + behind * 1.8;
        if (score > bestScore) {
          bestScore = score;
          best = { x: tx, z: tz };
        }
      };
      if (onStairs) {
        for (let z = 3.15; z <= 5.05; z += 0.22) {
          scan(1.7, z);
          scan(2.05, z);
          scan(2.4, z);
        }
        scan(0.55, 5.28);
        scan(1.35, 5.3);
        scan(2.05, 5.28);
        scan(2.05, 1.55);
        for (let x = 0.2; x <= 2.8; x += 0.28) scan(x, 1.6);
      } else if (playerRoom) {
        for (let x = playerRoom.x0 + 0.4; x <= playerRoom.x1 - 0.4; x += 0.32) {
          for (let z = playerRoom.z0 + 0.4; z <= playerRoom.z1 - 0.4; z += 0.32) scan(x, z);
        }
        if (playerRoom.id === "landing") {
          scan(2.05, 3.4);
          scan(2.05, 3.9);
          scan(1.5, 3.5);
          scan(-1.4, 0.4);
        }
      } else if (garden) {
        for (let x = -6.4; x <= 7.2; x += 0.45) {
          for (let z = 5.6; z <= 11.6; z += 0.45) scan(x, z);
        }
      }
      if (best) {
        cx = best.x;
        cz = best.z;
        found = true;
      }
    }
    if (!found) {
      const rescue = onStairs
        ? [[2.05, 1.52], [1.42, 1.64], [2.64, 1.64], [2.05, 0.7]]
        : [
          [p.x - Math.sin(Play.yaw) * 1.7, p.z - Math.cos(Play.yaw) * 1.7],
          [p.x + 1.4, p.z],
          [p.x - 1.4, p.z],
          [p.x, p.z + 1.4],
          [p.x, p.z - 1.4],
          [2.05, 1.55],
        ];
      for (let i = 0; i < rescue.length; i++) {
        const rx = rescue[i][0];
        const rz = rescue[i][1];
        if (Math.hypot(rx - p.x, rz - p.z) < (onStairs ? 1.7 : 1.2)) continue;
        if (!garden && (rz > 5.16 || rz < -4.42)) continue;
        if (sofaBetween(rx, rz)) continue;
        if (H.cameraFits(rx, cy, rz)) {
          cx = rx;
          cz = rz;
          found = true;
          break;
        }
      }
    }
    if (!found) {
      if (onStairs) {
        cx = 2.05;
        cz = 1.52;
      } else {
        const pull = smallRoom ? 2.6 : 2.1;
        cx = p.x - Math.sin(Play.yaw) * pull;
        cz = p.z - Math.cos(Play.yaw) * pull;
      }
      if (garden) cz = Math.max(5.6, cz);
    }
    if (garden) cz = Math.max(5.55, cz);
    else cz = Math.min(5.16, cz);
    const target = new THREE.Vector3(cx, cy, cz);
    const jump = H.camera.position.distanceTo(target);
    if (jump > 2.4 || Math.abs(H.camera.position.y - cy) > 0.85) H.camera.position.copy(target);
    else H.camera.position.lerp(target, 1 - Math.pow(0.00035, dt));
    if (!fits(H.camera.position.x, H.camera.position.z, H.camera.position.y)) H.camera.position.copy(target);
    H.camera.position.y = Math.min(ceiling - 0.08, Math.max(p.y + 1.18, H.camera.position.y));
    if (garden && H.camera.position.z < 5.5) H.camera.position.copy(target);
    if (!H.cameraFits(H.camera.position.x, H.camera.position.y, H.camera.position.z)) H.camera.position.copy(target);
    if (!viewClear(H.camera.position.x, H.camera.position.y, H.camera.position.z)) H.camera.position.copy(target);
    if (garden && H.camera.position.z < 5.5) {
      H.camera.position.set(p.x - Math.sin(Play.yaw) * 3.2, cy, Math.max(5.7, p.z - Math.cos(Play.yaw) * 3.2));
    }
    if (!garden && H.camera.position.z > 5.16) H.camera.position.z = 5.12;
    if (onStairs && (Math.hypot(H.camera.position.x - p.x, H.camera.position.z - p.z) < 1.65 || H.camera.position.z > 5.16 || !H.cameraFits(H.camera.position.x, H.camera.position.y, H.camera.position.z) || actorBlocksCam(H.camera.position.x, H.camera.position.y, H.camera.position.z))) {
      const stairSafe = [[2.05, 1.52], [2.64, 1.2], [2.7, 0.7], [0.55, 4.4], [2.05, 0.55]];
      let placed = false;
      for (let i = 0; i < stairSafe.length; i++) {
        if (actorBlocksCam(stairSafe[i][0], cy, stairSafe[i][1])) continue;
        if (!H.cameraFits(stairSafe[i][0], cy, stairSafe[i][1])) continue;
        H.camera.position.set(stairSafe[i][0], cy, stairSafe[i][1]);
        placed = true;
        break;
      }
      if (!placed) H.camera.position.set(2.05, cy, 1.52);
    }
    if (!garden && sofaBetween(H.camera.position.x, H.camera.position.z)) {
      const sofa = H.sofa;
      const south = p.z < (sofa ? (sofa.z0 + sofa.z1) * 0.5 : 0);
      H.camera.position.set(p.x, cy, south ? Math.max(-4.1, Math.min(p.z - 2.3, (sofa ? sofa.z0 : p.z) - 1.8)) : Math.min(5.05, p.z + 2.3));
    }
    if (!garden && playerRoom) {
      const camRoom = roomAt(H.camera.position.x, H.camera.position.z, p.y);
      const landingOverlook = playerRoom.id === "landing" && H.camera.position.z > 2.55 && H.camera.position.z < 4.55 && H.camera.position.x > -0.2 && H.camera.position.x < 3.2;
      if (!landingOverlook && (!camRoom || camRoom.id !== playerRoom.id)) {
        let best = null;
        let bestScore = -1e9;
        for (let x = playerRoom.x0 + 0.35; x <= playerRoom.x1 - 0.35; x += 0.28) {
          for (let z = playerRoom.z0 + 0.35; z <= playerRoom.z1 - 0.35; z += 0.28) {
            if (!H.cameraFits(x, cy, z)) continue;
            if (sofaBetween(x, z)) continue;
            const dist = Math.hypot(x - p.x, z - p.z);
            if (dist < 1.7) continue;
            const behind = (-Math.sin(Play.yaw) * (x - p.x) + -Math.cos(Play.yaw) * (z - p.z)) / Math.max(0.001, dist);
            const score = dist * 1.6 + behind * 1.4;
            if (score > bestScore) {
              bestScore = score;
              best = { x: x, z: z };
            }
          }
        }
        if (best) H.camera.position.set(best.x, cy, best.z);
      }
    }
    H.camera.lookAt(p.x, p.y + 1.28, p.z);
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
    if (look) {
      look.pants = look.pants || 0x1c1e22;
      look.sleeves = look.sleeves || "long";
      uniqueSkin(Play.player);
      recolor(Play.player, look);
      looksmax(Play.player, "player");
      smoothNeck(Play.player);
      dressLook(Play.player, look);
      shrinkFeet(Play.player);
      tuckBody(Play.player, look);
      paintClothes(Play.player, look);
      addNeck(Play.player, look.skin);
      addHair(Play.player, look.style, look.hair);
      taperBones(Play.player);
      smoothHead(Play.player);
      playClip(Play.player, "idle", 0.01);
      if (Play.player.mixer) Play.player.mixer.update(0.35);
    }
    setupMission(Play.day);
    Play.actors.forEach(function (actor) {
      const looks = {
        mum: { hoodie: 0xc46a6a, pants: 0x3d4a62, hair: 0x6a4a32, style: "fringe", sleeves: "long", skin: 0xf0d2bc },
        dad: { hoodie: 0x3d5a45, pants: 0x2c3340, hair: 0x2a2118, style: "beard", sleeves: "long", skin: 0xe2c2a8 },
        visitor: { hoodie: 0xd8d2c8, pants: 0x243044, hair: 0x1a120e, style: "crop", sleeves: "short", skin: 0xe8cbb4 },
      };
      const npc = looks[actor.kind];
      if (!npc) return;
      uniqueSkin(actor);
      recolor(actor, npc);
      looksmax(actor, actor.kind);
      smoothNeck(actor);
      dressLook(actor, npc);
      shrinkFeet(actor);
      tuckBody(actor, npc);
      paintClothes(actor, npc);
      addNeck(actor, npc.skin);
      addHair(actor, npc.style, npc.hair);
      taperBones(actor);
      smoothHead(actor);
      playClip(actor, "idle", 0.01);
      if (actor.mixer) actor.mixer.update(0.35);
    });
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
        let turn = ang - p.yaw;
        while (turn > Math.PI) turn -= Math.PI * 2;
        while (turn < -Math.PI) turn += Math.PI * 2;
        p.yaw += turn * (1 - Math.pow(0.0002, dt));
        Play.noise = Math.min(1, Play.noise + (sprint ? 0.8 : 0.15) * dt);
        if (Play.day === "tuesday" && sprint && p.y > 0.2 && p.y < 2.3) Play.noise = 1;
      }
    }
    p.y = H.floorY(p.x, p.z, p.y);
    p.group.position.set(p.x, p.y, p.z);
    p.group.rotation.y = p.yaw;
    const crouch = moving && !sprint && input && Math.hypot(input.moveX || 0, input.moveZ || 0) < 0.45;
    p.group.scale.y = 1;
    if (Play.hidden) playClip(p, "sit");
    else if (moving) playClip(p, crouch ? "sneak" : sprint ? "run" : "walk", 0.32);
    else playClip(p, "idle", 0.3);
    if (p.mixer) p.mixer.update(dt);
    applySneak(p, crouch);
    if (crouch && p.actions[p.current]) p.actions[p.current].timeScale = 0.72;
    else if (p.actions[p.current]) p.actions[p.current].timeScale = 1;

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
    if (!Play.fill) {
      Play.fill = new THREE.PointLight(0xffe2c4, 0.92, 4.6, 2);
      H.scene.add(Play.fill);
    }
    Play.fill.position.set(H.camera.position.x, H.camera.position.y + 0.08, H.camera.position.z);
    if (!Play.faceFill) {
      Play.faceFill = new THREE.PointLight(0xfff1dc, 0.55, 3.4, 2);
      H.scene.add(Play.faceFill);
    }
    Play.faceFill.position.set(p.x + Math.sin(p.yaw) * 0.28, p.y + 1.58, p.z + Math.cos(p.yaw) * 0.28);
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
