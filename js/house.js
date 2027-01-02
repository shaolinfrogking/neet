/* Walkable family house. Kenney furniture and Quaternius characters, both CC0. */
(function (global) {
  const THREE = global.THREE;
  const UPPER = 2.55;
  const canvas = document.getElementById("world");

  const House = {
    ready: false,
    failed: "",
    UPPER: UPPER,
    scene: null,
    camera: null,
    renderer: null,
    colliders: [],
    rooms: [],
    models: {},
    chars: {},
    quality: "high",
    decor: {},
    sun: null,
    width: 390,
    height: 844,
  };

  const loader = new global.GLTFLoader();

  function mat(color, rough, metal) {
    return new THREE.MeshStandardMaterial({
      color: color,
      roughness: rough == null ? 0.82 : rough,
      metalness: metal == null ? 0.04 : metal,
    });
  }

  function fabricMat(color, key) {
    const tex = canvasTex(key || ("fabric-" + color), function (g, s) {
      const tone = new THREE.Color(color);
      g.fillStyle = "#" + tone.getHexString();
      g.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 3) {
        g.fillStyle = y % 6 === 0 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.03)";
        g.fillRect(0, y, s, 1);
      }
      for (let x = 0; x < s; x += 4) {
        g.fillStyle = "rgba(0,0,0,0.025)";
        g.fillRect(x, 0, 1, s);
      }
      for (let i = 0; i < 120; i++) {
        g.fillStyle = i % 2 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.03)";
        g.fillRect((i * 29) % s, (i * 47) % s, 2, 2);
      }
    }, 2, 2);
    return textured(tex, 0xffffff, 0.94);
  }

  const textures = {};

  function canvasTex(key, paint, repeatX, repeatY) {
    if (textures[key]) return textures[key];
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const g = c.getContext("2d");
    paint(g, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX || 1, repeatY || 1);
    tex.anisotropy = 4;
    textures[key] = tex;
    return tex;
  }

  function wallpaperTex(kind) {
    const key = "wallpaper-" + (kind || "plain");
    return canvasTex(key, function (g, s) {
      if (kind === "stripe") {
        g.fillStyle = "#e4d3c0";
        g.fillRect(0, 0, s, s);
        for (let x = 0; x < s; x += 18) {
          g.fillStyle = x % 36 === 0 ? "rgba(150, 108, 78, 0.18)" : "rgba(255, 244, 228, 0.2)";
          g.fillRect(x, 0, 8, s);
        }
      } else if (kind === "kitchen") {
        g.fillStyle = "#efe6d8";
        g.fillRect(0, 0, s, s);
        g.strokeStyle = "rgba(150, 140, 126, 0.35)";
        g.lineWidth = 2;
        for (let y = 0; y <= s; y += 32) {
          g.beginPath(); g.moveTo(0, y); g.lineTo(s, y); g.stroke();
        }
        for (let x = 0; x <= s; x += 32) {
          g.beginPath(); g.moveTo(x, 0); g.lineTo(x, s); g.stroke();
        }
      } else if (kind === "hall") {
        g.fillStyle = "#ddd2c2";
        g.fillRect(0, 0, s, s);
        g.fillStyle = "rgba(90, 78, 64, 0.08)";
        for (let y = 8; y < s; y += 24) g.fillRect(0, y, s, 2);
      } else {
        g.fillStyle = "#e7dccb";
        g.fillRect(0, 0, s, s);
        g.fillStyle = "rgba(168, 132, 96, 0.18)";
        for (let y = 0; y < s; y += 16) {
          for (let x = 0; x < s; x += 16) {
            if ((x + y) % 32 === 0) {
              g.beginPath();
              g.arc(x + 8, y + 8, 3.2, 0, Math.PI * 2);
              g.fill();
            }
          }
        }
      }
      g.fillStyle = "rgba(80, 60, 40, 0.05)";
      for (let i = 0; i < 40; i++) g.fillRect((i * 47) % s, (i * 29) % s, 10, 2);
    }, 2, 2);
  }

  function grassTex() {
    return canvasTex("grass", function (g, s) {
      g.fillStyle = "#4f7a3c";
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < 700; i++) {
        g.fillStyle = i % 2 ? "rgba(90, 140, 62, 0.55)" : "rgba(48, 86, 36, 0.45)";
        g.fillRect((i * 19) % s, (i * 37) % s, 2, 5);
      }
    }, 6, 6);
  }

  function posterTex(kind) {
    return canvasTex("poster-" + kind, function (g, s) {
      if (kind === "game") {
        g.fillStyle = "#1a2230";
        g.fillRect(0, 0, s, s);
        g.fillStyle = "#39ff14";
        g.fillRect(28, 40, 200, 18);
        g.fillStyle = "#f2f2f2";
        g.font = "700 42px sans-serif";
        g.fillText("RANKED", 36, 120);
        g.fillStyle = "#ff5a4a";
        g.fillRect(36, 150, 120, 10);
      } else if (kind === "band") {
        g.fillStyle = "#3a2030";
        g.fillRect(0, 0, s, s);
        g.fillStyle = "#f0c36a";
        g.beginPath();
        g.arc(128, 110, 54, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = "#fff";
        g.font = "700 28px sans-serif";
        g.fillText("NIGHT BUS", 48, 210);
      } else {
        g.fillStyle = "#243044";
        g.fillRect(0, 0, s, s);
        g.fillStyle = "#d7e6ff";
        g.fillRect(30, 36, 196, 120);
        g.fillStyle = "#1a2230";
        g.fillRect(48, 70, 70, 50);
        g.fillStyle = "#fff";
        g.font = "700 26px sans-serif";
        g.fillText("LATE SHIFT", 42, 200);
      }
    }, 1, 1);
  }

  function woodTex() {
    return canvasTex("wood", function (g, s) {
      g.fillStyle = "#8a5a34";
      g.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 18) {
        g.fillStyle = y % 36 === 0 ? "#7a4c2c" : "#94643c";
        g.fillRect(0, y, s, 16);
        g.strokeStyle = "rgba(60, 32, 16, 0.28)";
        g.beginPath();
        g.moveTo(0, y + 16);
        g.lineTo(s, y + 16);
        g.stroke();
        g.strokeStyle = "rgba(255, 220, 170, 0.08)";
        for (let x = 8; x < s; x += 28) {
          g.beginPath();
          g.moveTo(x, y + 3);
          g.lineTo(x + 16, y + 12);
          g.stroke();
        }
      }
    }, 3, 3);
  }

  function carpetTex() {
    return canvasTex("carpet", function (g, s) {
      g.fillStyle = "#6d6258";
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < 900; i++) {
        const shade = 90 + (i * 17) % 40;
        g.fillStyle = "rgba(" + shade + "," + (shade - 8) + "," + (shade - 16) + ",0.35)";
        g.fillRect((i * 37) % s, (i * 53) % s, 2, 2);
      }
    }, 4, 4);
  }

  function tileTex() {
    return canvasTex("tile", function (g, s) {
      g.fillStyle = "#d5cdc0";
      g.fillRect(0, 0, s, s);
      g.strokeStyle = "#b7aea2";
      g.lineWidth = 3;
      for (let y = 0; y <= s; y += 32) {
        g.beginPath(); g.moveTo(0, y); g.lineTo(s, y); g.stroke();
      }
      for (let x = 0; x <= s; x += 32) {
        g.beginPath(); g.moveTo(x, 0); g.lineTo(x, s); g.stroke();
      }
    }, 3, 3);
  }

  function textured(map, color, rough) {
    return new THREE.MeshStandardMaterial({
      map: map,
      color: color || 0xffffff,
      roughness: rough == null ? 0.86 : rough,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
  }

  function tiled(map, repeatX, repeatY, color, rough) {
    const cloned = map.clone();
    cloned.wrapS = THREE.RepeatWrapping;
    cloned.wrapT = THREE.RepeatWrapping;
    cloned.repeat.set(Math.max(1, repeatX), Math.max(1, repeatY));
    cloned.needsUpdate = true;
    return textured(cloned, color, rough);
  }

  function addCollider(x0, y0, z0, x1, y1, z1, kind) {
    House.colliders.push({
      x0: Math.min(x0, x1), y0: Math.min(y0, y1), z0: Math.min(z0, z1),
      x1: Math.max(x0, x1), y1: Math.max(y0, y1), z1: Math.max(z0, z1),
      kind: kind || "wall",
    });
  }

  function box(w, h, d, material, x, y, z, cast) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast !== false;
    mesh.receiveShadow = true;
    House.scene.add(mesh);
    return mesh;
  }

  function softCushion(w, h, d, material, puff) {
    const geo = new THREE.SphereGeometry(0.5, 20, 14);
    const pos = geo.attributes.position;
    const round = puff == null ? 0.34 : Math.min(0.62, puff + 0.06);
    for (let i = 0; i < pos.count; i++) {
      const sx = pos.getX(i);
      const sy = pos.getY(i);
      const sz = pos.getZ(i);
      const ax = Math.abs(sx);
      const ay = Math.abs(sy);
      const az = Math.abs(sz);
      const edge = Math.max(ax, ay, az) || 0.0001;
      const boxFit = 0.5 / edge;
      const blend = 1 * (1 - round) + boxFit * round;
      const dent = Math.max(0, 0.22 - Math.hypot(sx * 1.4, sz * 1.4));
      pos.setXYZ(
        i,
        sx * blend * w,
        sy * blend * h - (sy > 0 ? dent * h * 0.18 : 0),
        sz * blend * d
      );
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  function drapedThrow(w, d, hang, material) {
    const cols = 42;
    const rows = 36;
    const positions = [];
    const uvs = [];
    const indices = [];
    const seatEnd = 0.46;
    const zBack = -d * 0.42;
    const zLip = d * 0.28;
    const dropHang = Math.max(0.16, Math.min(0.28, hang * 0.72));
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i <= cols; i++) {
        const u = i / cols;
        const v = j / rows;
        const edge = Math.min(u, 1 - u);
        let x = (u - 0.5) * w;
        let y = 0.03;
        let z = zBack;
        if (v <= seatEnd) {
          const t = v / seatEnd;
          z = zBack + (zLip - zBack) * t;
          const fold = Math.sin(u * Math.PI * 2.4 + 0.4) * 0.01 + Math.sin(t * Math.PI * 1.6) * 0.008;
          y = 0.034 + fold - Math.pow(Math.max(0, 0.18 - edge) / 0.18, 2) * 0.018;
          x += Math.sin(t * Math.PI) * Math.sin(u * Math.PI * 2) * 0.008;
        } else {
          const drop = (v - seatEnd) / (1 - seatEnd);
          const ease = drop * drop * (3 - 2 * drop);
          const fold = Math.sin(u * Math.PI * 3.4) * 0.028 + Math.sin(u * Math.PI * 1.5 + 0.8) * 0.016;
          const curl = Math.sin(drop * Math.PI) * 0.018;
          y = 0.028 - ease * dropHang + fold * ease * 0.45 - (drop > 0.82 ? (drop - 0.82) * 0.04 : 0);
          z = zLip + 0.01 + ease * 0.055 + curl + fold * 0.25 * ease;
          x += fold * 0.55 * ease;
          y -= Math.pow(Math.max(0, 0.12 - edge) / 0.12, 2) * 0.03 * ease;
        }
        positions.push(x, y, z);
        uvs.push(u * 2.4, v * 2.4);
      }
    }
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const a = j * (cols + 1) + i;
        const b = a + 1;
        const c = a + cols + 1;
        const d0 = c + 1;
        indices.push(a, c, b, b, c, d0);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    material.side = THREE.DoubleSide;
    const mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.seatEnd = seatEnd;
    mesh.userData.rows = rows;
    mesh.userData.cols = cols;
    return mesh;
  }

  function thickThrow(w, d, hang, material) {
    const group = new THREE.Group();
    material.side = THREE.DoubleSide;
    const top = drapedThrow(w, d, hang, material);
    group.add(top);
    const underMat = material.clone();
    underMat.side = THREE.DoubleSide;
    underMat.color.offsetHSL(0, 0, -0.06);
    const under = drapedThrow(w, d, hang, underMat);
    const src = top.geometry.attributes.position;
    const nrm = top.geometry.attributes.normal;
    const dst = under.geometry.attributes.position;
    for (let i = 0; i < src.count; i++) {
      dst.setXYZ(
        i,
        src.getX(i) - nrm.getX(i) * 0.016,
        src.getY(i) - nrm.getY(i) * 0.016,
        src.getZ(i) - nrm.getZ(i) * 0.016
      );
    }
    dst.needsUpdate = true;
    under.geometry.computeVertexNormals();
    group.add(under);
    const hemPts = [];
    const cols = top.userData.cols;
    const rows = top.userData.rows;
    for (let i = 0; i <= cols; i += 2) {
      const idx = rows * (cols + 1) + i;
      hemPts.push(new THREE.Vector3(src.getX(idx), src.getY(idx) - 0.004, src.getZ(idx) + 0.004));
    }
    if (hemPts.length > 2) {
      const curve = new THREE.CatmullRomCurve3(hemPts);
      const hem = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.012, 7, false), underMat);
      hem.castShadow = true;
      group.add(hem);
    }
    return group;
  }

  function armDrape(w, d, hang, material) {
    const cols = 28;
    const rows = 32;
    const positions = [];
    const uvs = [];
    const indices = [];
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i <= cols; i++) {
        const u = i / cols;
        const v = j / rows;
        let x = (u - 0.5) * w;
        let z = (v - 0.42) * d;
        let y = 0.02 + Math.sin(u * Math.PI * 2.2 + v * 2.4) * 0.008 + Math.sin(v * 5.4) * 0.005;
        const lip = 0.52;
        if (v > lip) {
          const drop = (v - lip) / (1 - lip);
          const ease = drop * drop * (3 - 2 * drop);
          const fold = Math.sin(u * Math.PI * 2.4) * 0.012;
          y = 0.014 - ease * hang * (0.9 + 0.08 * Math.sin(u * Math.PI * 1.8)) + fold * ease;
          z = (lip - 0.42) * d + ease * 0.034 + fold * 0.4 * ease;
          x += Math.sin(u * Math.PI * 2.2) * 0.01 * ease;
        } else {
          const side = Math.max(0, Math.abs(u - 0.5) - 0.26) / 0.24;
          y -= side * side * 0.022;
          x += Math.sign(u - 0.5 || 1) * side * side * 0.014;
        }
        positions.push(x, y, z);
        uvs.push(u * 1.8, v * 1.8);
      }
    }
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const a = j * (cols + 1) + i;
        const b = a + 1;
        const c = a + cols + 1;
        const d0 = c + 1;
        indices.push(a, c, b, b, c, d0);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    material.side = THREE.DoubleSide;
    const mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const group = new THREE.Group();
    group.add(mesh);
    const underMat = material.clone();
    underMat.color.offsetHSL(0, 0, -0.04);
    const under = mesh.clone();
    under.material = underMat;
    under.geometry = geo.clone();
    const src = mesh.geometry.attributes.position;
    const nrm = mesh.geometry.attributes.normal;
    const dst = under.geometry.attributes.position;
    for (let i = 0; i < dst.count; i++) {
      dst.setXYZ(i, src.getX(i) - nrm.getX(i) * 0.01, src.getY(i) - nrm.getY(i) * 0.01, src.getZ(i) - nrm.getZ(i) * 0.01);
    }
    dst.needsUpdate = true;
    under.geometry.computeVertexNormals();
    group.add(under);
    return group;
  }

  function seatCloth(w, d, material) {
    const cols = 28;
    const rows = 24;
    const positions = [];
    const uvs = [];
    const indices = [];
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i <= cols; i++) {
        const u = i / cols;
        const v = j / rows;
        let x = (u - 0.5) * w;
        let z = (v - 0.5) * d;
        const fold = Math.sin(u * Math.PI * 3.2 + v * 2.1) * 0.016
          + Math.sin(v * Math.PI * 4.4) * 0.01
          + Math.cos(u * 11.0 + v * 3.0) * 0.007;
        let y = 0.016 + fold;
        const edge = Math.min(u, 1 - u, v, 1 - v);
        if (edge < 0.16) {
          const sag = (0.16 - edge) / 0.16;
          y -= sag * sag * 0.028;
          x += (u < 0.5 ? -1 : 1) * sag * 0.012;
          z += (v < 0.5 ? -1 : 1) * sag * 0.01;
        }
        if (v > 0.72) {
          const drop = (v - 0.72) / 0.28;
          y -= drop * drop * 0.07;
          z += drop * 0.02;
        }
        positions.push(x, y, z);
        uvs.push(u * 1.6, v * 1.6);
      }
    }
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const a = j * (cols + 1) + i;
        const b = a + 1;
        const c = a + cols + 1;
        const d0 = c + 1;
        indices.push(a, c, b, b, c, d0);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    material.side = THREE.DoubleSide;
    const mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const group = new THREE.Group();
    group.add(mesh);
    const underMat = material.clone();
    underMat.color.offsetHSL(0, 0, -0.04);
    const under = mesh.clone();
    under.material = underMat;
    under.geometry = geo.clone();
    const src = mesh.geometry.attributes.position;
    const nrm = mesh.geometry.attributes.normal;
    const dst = under.geometry.attributes.position;
    for (let i = 0; i < dst.count; i++) {
      dst.setXYZ(i, src.getX(i) - nrm.getX(i) * 0.008, src.getY(i) - nrm.getY(i) * 0.008, src.getZ(i) - nrm.getZ(i) * 0.008);
    }
    dst.needsUpdate = true;
    under.geometry.computeVertexNormals();
    group.add(under);
    return group;
  }

  function wall(x0, z0, x1, z1, y0, h, paper) {
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    const w = Math.max(0.12, Math.abs(x1 - x0));
    const d = Math.max(0.12, Math.abs(z1 - z0));
    const span = Math.max(w, d);
    const plaster = tiled(wallpaperTex(paper || "plain"), span / 1.05, h / 1.05, 0xf7f1e8, 0.9);
    const plasterMesh = box(w, h, d, plaster, cx, y0 + h / 2, cz, false);
    plasterMesh.receiveShadow = false;
    addCollider(x0, y0, z0, x1, y0 + h, z1, "wall");
    const skirt = mat(0x6d4b32, 0.62, 0.05);
    box(w + 0.04, 0.12, d + 0.04, skirt, cx, y0 + 0.06, cz, false);
    const lip = mat(0xf7f1e8, 0.7, 0.02);
    box(w + 0.02, 0.028, d + 0.02, lip, cx, y0 + 0.135, cz, false);
    const cornice = mat(0xf4efe6, 0.78, 0.02);
    box(w + 0.03, 0.05, d + 0.03, cornice, cx, y0 + h - 0.03, cz, false);
  }

  function floorRect(x0, z0, x1, z1, y, color) {
    const kind = color === "carpet" ? carpetTex() : color === "tile" ? tileTex() : color === "grass" ? grassTex() : woodTex();
    const tint = 0xffffff;
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(x1 - x0, 0.08, z1 - z0),
      tiled(kind, (x1 - x0) / 1.25, (z1 - z0) / 1.25, tint, 0.78)
    );
    mesh.position.set((x0 + x1) / 2, y - 0.04, (z0 + z1) / 2);
    mesh.receiveShadow = true;
    House.scene.add(mesh);
  }

  function windowPane(x, y, z, rotY) {
    const group = new THREE.Group();
    const frameMat = mat(0xf7f2ea, 0.48, 0.04);
    const trim = mat(0xe7dccb, 0.55, 0.03);
    const outer = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.22, 0.08), frameMat);
    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(1.08, 0.92),
      new THREE.MeshStandardMaterial({
        color: 0x1c3148,
        emissive: 0x6f9fd0,
        emissiveIntensity: 0.55,
        roughness: 0.12,
        metalness: 0.18,
      })
    );
    glass.position.z = 0.045;
    const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.92, 0.05), frameMat);
    mullionV.position.z = 0.05;
    const mullionH = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.04, 0.05), frameMat);
    mullionH.position.z = 0.05;
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 0.16), trim);
    sill.position.set(0, -0.64, 0.06);
    group.add(outer);
    group.add(glass);
    group.add(mullionV);
    group.add(mullionH);
    group.add(sill);
    group.position.set(x, y, z);
    group.rotation.y = rotY || 0;
    group.traverse(function (obj) { if (obj.isMesh) { obj.castShadow = false; obj.receiveShadow = true; } });
    House.scene.add(group);
  }

  function buildStairs() {
    const wood = mat(0x9a6840, 0.5, 0.04);
    const riserMat = mat(0x7a4e30, 0.62, 0.03);
    const railMat = mat(0x4a2e1c, 0.46, 0.06);
    const fasciaMat = mat(0x6a4228, 0.56, 0.03);
    const nosingMat = mat(0xb48452, 0.42, 0.05);
    const runner = textured(carpetTex(), 0x8a3a3a, 0.92);
    const steps = 12;
    const zTop = 3.1;
    const zBot = 5.1;
    const tread = (zBot - zTop) / steps;
    const rise = UPPER / steps;
    const width = 1.56;
    const cx = 2.05;
    const run = Math.hypot(zBot - zTop, UPPER);
    const pitch = Math.atan2(UPPER, zBot - zTop);
    const midZ = (zTop + zBot) / 2;
    const stepW = width;
    for (let i = 0; i < steps; i++) {
      const yTop = UPPER - i * rise;
      const z0 = zTop + i * tread;
      const z1 = z0 + tread;
      const z = (z0 + z1) * 0.5;
      box(stepW, yTop, tread + 0.006, wood, cx, yTop * 0.5, z, true);
      box(stepW + 0.012, rise, 0.034, riserMat, cx, yTop - rise * 0.5, z1 - 0.012, true);
      box(stepW + 0.02, 0.03, tread + 0.02, nosingMat, cx, yTop - 0.012, z + 0.006, true);
      box(0.52, 0.012, tread * 0.64, runner, cx, yTop + 0.012, z, false);
      box(0.05, yTop, tread + 0.006, fasciaMat, cx - stepW * 0.5 - 0.02, yTop * 0.5, z, true);
      box(0.05, yTop, tread + 0.006, fasciaMat, cx + stepW * 0.5 + 0.02, yTop * 0.5, z, true);
      addCollider(1.22, 0, z0, 2.88, yTop + 0.04, z1, "cam");
    }
    box(width + 0.08, 0.1, 0.05, fasciaMat, cx, 0.05, zBot + 0.02, true);
    box(width + 0.04, 0.05, 0.08, fasciaMat, cx, UPPER - 0.02, zTop - 0.03, false);
    [[1.24, UPPER + 0.46, 3.08], [2.86, UPPER + 0.46, 3.08], [1.24, 0.48, 5.16], [2.86, 0.48, 5.16]].forEach(function (post) {
      box(0.078, 0.96, 0.078, railMat, post[0], post[1], post[2], true);
      box(0.108, 0.026, 0.108, mat(0x5a3824, 0.46, 0.06), post[0], post[1] + 0.492, post[2], false);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), railMat);
      cap.position.set(post[0], post[1] + 0.528, post[2]);
      cap.castShadow = true;
      House.scene.add(cap);
    });
    [-1, 1].forEach(function (side) {
      const railX = cx + side * (width * 0.5 - 0.08);
      const rail = box(0.05, 0.05, run + 0.08, railMat, railX, UPPER * 0.5 + 0.9, midZ, true);
      rail.rotation.x = pitch;
      for (let i = 0; i < steps; i++) {
        const yTop = UPPER - i * rise;
        const z = zTop + i * tread + tread * 0.5;
        const railY = UPPER * 0.5 + 0.9 + (midZ - z) * Math.tan(pitch);
        const base = yTop + 0.004;
        const top = railY - 0.028;
        const h = Math.max(0.22, top - base);
        box(0.028, h, 0.028, railMat, railX, base + h * 0.5, z, true);
      }
    });
    const lamp = new THREE.PointLight(0xffd7a8, 0.9, 4.6, 2);
    lamp.position.set(2.05, 3.55, 4.1);
    House.scene.add(lamp);
    const under = new THREE.PointLight(0xffe2c0, 1.05, 5.0, 2);
    under.position.set(0.85, 1.35, 4.2);
    House.scene.add(under);
    const fill = new THREE.PointLight(0xfff1dc, 0.55, 3.6, 2);
    fill.position.set(2.05, 1.7, 4.55);
    House.scene.add(fill);
  }

  function fenceRun(x0, z0, x1, z1) {
    const wood = mat(0x8a6844, 0.78, 0.03);
    const post = mat(0x6d4e32, 0.7, 0.04);
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    const steps = Math.max(1, Math.round(len / 0.55));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = x0 + dx * t;
      const z = z0 + dz * t;
      box(0.1, 1.22, 0.1, post, x, 0.61, z, true);
    }
    const boards = Math.max(1, Math.round(len / 0.18));
    for (let i = 0; i < boards; i++) {
      const t = (i + 0.5) / boards;
      const x = x0 + dx * t;
      const z = z0 + dz * t;
      const board = box(Math.abs(dx) > Math.abs(dz) ? 0.14 : 0.05, 1.02, Math.abs(dx) > Math.abs(dz) ? 0.05 : 0.14, wood, x, 0.58, z, true);
      board.rotation.y = Math.abs(dx) > Math.abs(dz) ? 0 : 0;
    }
    box(Math.max(0.08, Math.abs(dx)), 0.06, Math.max(0.08, Math.abs(dz)), post, (x0 + x1) / 2, 1.08, (z0 + z1) / 2, false);
  }

  function loadGltf(url) {
    return new Promise(function (resolve) {
      loader.load(url, resolve, undefined, function () { resolve(null); });
    });
  }

  function prepModel(gltf) {
    const root = gltf.scene;
    root.traverse(function (obj) {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach(function (m) {
            if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
          });
        }
      }
    });
    return root;
  }

  House.place = function (name, x, y, z, rotY, scale) {
    const src = House.models[name];
    if (!src) return null;
    const obj = src.clone(true);
    obj.rotation.y = rotY || 0;
    obj.scale.setScalar(scale || 1);
    House.scene.add(obj);
    obj.updateMatrixWorld(true);
    const box3 = new THREE.Box3().setFromObject(obj);
    const cx = (box3.min.x + box3.max.x) / 2;
    const cz = (box3.min.z + box3.max.z) / 2;
    obj.position.x += x - cx;
    obj.position.z += z - cz;
    obj.position.y += y - box3.min.y;
    obj.updateMatrixWorld(true);
    return obj;
  };

  House.solid = function (obj, pad) {
    if (!obj) return;
    const b = new THREE.Box3().setFromObject(obj);
    const p = pad == null ? 0.04 : pad;
    addCollider(b.min.x + p, b.min.y, b.min.z + p, b.max.x - p, b.max.y, b.max.z - p, "prop");
  };

  function buildShell() {
    const scene = House.scene;
    scene.background = new THREE.Color(0x8ea0ae);
    scene.fog = new THREE.Fog(0xb7c3c8, 16, 34);

    const hemi = new THREE.HemisphereLight(0xfff4e6, 0xb7a48c, 1.05);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xc9dcff, 0.55);
    sun.position.set(-7, 8, -4);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 28;
    sun.shadow.camera.left = -12;
    sun.shadow.camera.right = 12;
    sun.shadow.camera.top = 12;
    sun.shadow.camera.bottom = -12;
    sun.shadow.bias = -0.0008;
    scene.add(sun);
    House.sun = sun;

    const warm = new THREE.PointLight(0xffc48a, 0.95, 8, 2);
    warm.position.set(-3.4, UPPER + 1.7, -1.2);
    scene.add(warm);
    const kitchenLight = new THREE.PointLight(0xffe6c4, 0.65, 8, 2);
    kitchenLight.position.set(5.2, 1.8, -1.4);
    scene.add(kitchenLight);
    const livingLight = new THREE.PointLight(0xffd2a0, 0.6, 8, 2);
    livingLight.position.set(-3.2, 1.75, 0.4);
    scene.add(livingLight);

    // Ground floors
    floorRect(-6.6, -4.6, -0.15, 5.4, 0, "wood");
    floorRect(-0.15, -1.5, 3.3, 5.5, 0, "wood");
    floorRect(3.3, -4.6, 7.5, 1.7, 0, "tile");
    floorRect(-7.4, 5.4, 8.2, 12.4, -0.02, "grass");

    // Upper floors
    floorRect(-6.6, -4.6, -0.15, 3.05, UPPER, "carpet");
    floorRect(-0.15, -1.5, 3.3, 3.05, UPPER, "wood");

    // Ceilings
    box(6.5, 0.08, 10.1, mat(0xf3eee6, 0.95, 0), -3.35, 2.42, 0.4, false);
    box(3.5, 0.08, 4.4, mat(0xf3eee6, 0.95, 0), 1.55, 2.42, 0.7, false);
    box(4.3, 0.08, 6.4, mat(0xf3eee6, 0.95, 0), 5.4, 2.42, -1.45, false);
    box(6.5, 0.08, 7.7, mat(0xf4f0ea, 0.95, 0), -3.35, UPPER + 2.35, -0.75, false);
    box(3.5, 0.08, 4.6, mat(0xf4f0ea, 0.95, 0), 1.55, UPPER + 2.35, 0.75, false);

    const H = 2.4;
    const UH = 2.3;
    // Ground outer walls with door and window gaps built as segments
    wall(-6.75, -4.75, -6.45, 5.55, 0, H, "plain"); // living west
    wall(-6.75, -4.75, 7.65, -4.45, 0, H, "plain"); // back south
    wall(7.35, -4.75, 7.65, 1.85, 0, H, "kitchen"); // kitchen east
    wall(3.3, 1.55, 7.65, 1.85, 0, H, "kitchen"); // kitchen north, closed
    wall(-6.75, 5.25, -4.55, 5.55, 0, H, "plain"); // living north left of back door
    wall(-3.15, 5.25, -0.15, 5.55, 0, H, "plain"); // living north right of back door
    wall(-0.15, 5.25, 0.05, 5.55, 0, H, "hall"); // hall front left
    wall(1.15, 5.25, 3.3, 5.55, 0, H, "hall"); // hall front right, clear of the stairs
    wall(3.3, 1.7, 3.55, 5.55, 0, H, "hall"); // hall east above kitchen opening? kitchen opening later

    // Internal ground walls
    wall(-0.28, -4.6, -0.02, 0.35, 0, H, "plain"); // living east lower
    wall(-0.28, 1.75, -0.02, 5.4, 0, H, "plain"); // living east upper, gap door z 0.35..1.75
    wall(3.15, -1.5, 3.42, -0.15, 0, H, "kitchen"); // kitchen west lower
    wall(3.15, 1.15, 3.42, 1.7, 0, H, "kitchen"); // kitchen west upper, gap z -0.15..1.15
    wall(-0.15, -1.65, 3.3, -1.38, 0, H, "hall"); // hall south

    // Upper walls
    wall(-6.75, -4.75, -6.45, 3.2, UPPER, UH, "stripe");
    wall(-6.75, -4.75, 3.45, -4.45, UPPER, UH, "stripe");
    wall(-6.75, 2.9, -0.15, 3.2, UPPER, UH, "stripe");
    wall(3.15, -1.5, 3.45, 3.2, UPPER, UH, "hall");
    wall(-0.15, -1.65, 3.3, -1.38, UPPER, UH, "hall");
    wall(-0.28, -4.6, -0.02, 0.25, UPPER, UH, "stripe");
    wall(-0.28, 1.65, -0.02, 3.05, UPPER, UH, "stripe");
    wall(-0.15, 2.9, 1.05, 3.2, UPPER, UH, "hall"); // landing rail left of stairs
    wall(3.05, 2.9, 3.3, 3.2, UPPER, UH, "hall");

    // Hall-facing stair side stays open so the closed stringer and soffit read from the hall.
    addCollider(1.02, 0, 3.05, 1.16, 4.7, 5.25, "cam");
    wall(2.95, 3.05, 3.12, 5.25, 0, 4.7);
    wall(1.16, 5.15, 2.95, 5.28, 2.28, 0.18);
    box(2.1, 0.08, 2.3, mat(0xf3eee6, 0.95, 0), 2.05, 4.55, 4.15, false);
    addCollider(1.05, 4.42, 3.02, 3.08, 4.68, 5.28, "cam");

    // Garden fence and gate gap
    wall(-7.5, 12.15, 2.4, 12.4, 0, 1.15);
    wall(3.7, 12.15, 8.3, 12.4, 0, 1.15);
    wall(-7.5, 5.4, -7.25, 12.4, 0, 1.15);
    wall(8.05, 5.4, 8.3, 12.4, 0, 1.15);
    fenceRun(-7.35, 12.08, 2.35, 12.08);
    fenceRun(3.75, 12.08, 8.15, 12.08);
    fenceRun(-7.18, 5.55, -7.18, 12.08);
    fenceRun(7.98, 5.55, 7.98, 12.08);
    box(0.12, 1.35, 0.12, mat(0x5c4030, 0.65, 0.04), 2.42, 0.68, 12.08, true);
    box(0.12, 1.35, 0.12, mat(0x5c4030, 0.65, 0.04), 3.68, 0.68, 12.08, true);
    box(1.15, 0.08, 0.08, mat(0x5c4030, 0.65, 0.04), 3.05, 1.22, 12.08, false);

    function lintel(x0, z0, x1, z1, y0) {
      const cx = (x0 + x1) / 2;
      const cz = (z0 + z1) / 2;
      const w = Math.max(0.12, Math.abs(x1 - x0));
      const d = Math.max(0.12, Math.abs(z1 - z0));
      box(w, 0.45, d, mat(0xe7dfd2, 0.9, 0.02), cx, y0 + 2.18, cz, true);
    }
    lintel(-4.55, 5.25, -3.15, 5.55, 0);
    lintel(0.05, 5.25, 1.15, 5.55, 0);
    lintel(-0.28, 0.35, -0.02, 1.75, 0);
    lintel(3.15, -0.15, 3.42, 1.15, 0);
    lintel(-0.28, 0.25, -0.02, 1.65, UPPER);

    windowPane(-6.42, 1.45, -1.2, Math.PI / 2);
    windowPane(-6.42, UPPER + 1.4, -1.4, Math.PI / 2);
    windowPane(5.2, 1.45, -4.42, 0);
    windowPane(1.3, 1.5, 5.22, 0);

    buildStairs();

    House.rooms = [
      { id: "bedroom", name: "Bedroom", x0: -6.6, z0: -4.6, x1: -0.15, z1: 3.05, y: UPPER },
      { id: "landing", name: "Landing", x0: -0.15, z0: -1.5, x1: 3.3, z1: 3.05, y: UPPER },
      { id: "living", name: "Living room", x0: -6.6, z0: -4.6, x1: -0.15, z1: 5.4, y: 0 },
      { id: "hall", name: "Hall", x0: -0.15, z0: -1.5, x1: 3.3, z1: 5.5, y: 0 },
      { id: "kitchen", name: "Kitchen", x0: 3.3, z0: -4.6, x1: 7.5, z1: 1.7, y: 0 },
      { id: "garden", name: "Garden", x0: -7.2, z0: 5.4, x1: 8.1, z1: 12.2, y: 0 },
    ];

    House.spots = {
      bed: { x: -4.3, y: UPPER, z: -2.3 },
      duvet: { x: -4.3, y: UPPER, z: -2.3, hide: "duvet" },
      wardrobe: { x: -5.7, y: UPPER, z: 1.7, hide: "wardrobe" },
      sofa: { x: -3.4, y: 0, z: 1.5, hide: "sofa" },
      fridge: { x: 6.5, y: 0, z: -3.5 },
      frontDoor: { x: 0.55, y: 0, z: 4.9 },
      backDoor: { x: -3.85, y: 0, z: 5.05 },
      gate: { x: 3.05, y: 0, z: 11.6 },
      desk: { x: -1.5, y: UPPER, z: -3.5 },
      bin: { x: 4.2, y: 0, z: 0.6 },
      kitchenTable: { x: 5.3, y: 0, z: -1.6 },
    };
  }

  function furnish() {
    const U = UPPER;
    const bed = House.place("bedDouble", -4.3, U, -2.35, Math.PI, 1.15);
    House.solid(bed, 0.08);
    House.place("cabinetBed", -5.55, U, -3.15, 0, 1.3);
    House.place("lampSquareTable", -5.5, U + 0.42, -3.15, 0, 1.2);
    const desk = House.place("desk", -1.55, U, -3.55, Math.PI, 1.15);
    House.solid(desk, 0.05);
    House.place("chairDesk", -1.55, U, -2.85, 0, 1.45);
    House.place("laptop", -1.55, U + 0.46, -3.55, Math.PI, 0.7);
    House.place("rugRectangle", -3.6, U, -0.4, 0, 1.3);
    House.place("bookcaseOpen", -5.9, U, -0.6, Math.PI / 2, 1.25);
    House.place("radio", -5.85, U + 0.7, -0.4, Math.PI / 2, 1);
    House.place("pillow", -4.0, U + 0.42, -3.15, 0.2, 1);

    wardrobeUnit(-5.72, U, 1.78, Math.PI / 2);
    const wardrobeLight = new THREE.PointLight(0xffe2c0, 0.55, 2.8, 2);
    wardrobeLight.position.set(-4.7, U + 1.35, 1.7);
    House.scene.add(wardrobeLight);

    const sofa = House.place("loungeSofa", -3.45, 0, 2.42, Math.PI, 2.05);
    House.solid(sofa, 0.06);
    if (sofa) {
      const sofaBox = new THREE.Box3().setFromObject(sofa);
      House.sofa = {
        x0: sofaBox.min.x,
        x1: sofaBox.max.x,
        z0: sofaBox.min.z,
        z1: sofaBox.max.z,
        y1: sofaBox.max.y,
      };
      addCollider(sofaBox.min.x - 0.02, 0, sofaBox.min.z - 0.02, sofaBox.max.x + 0.02, sofaBox.max.y + 0.08, sofaBox.max.z + 0.02, "cam");
      const seatY = sofaBox.min.y + (sofaBox.max.y - sofaBox.min.y) * 0.5;
      const seatZ = sofaBox.min.z + (sofaBox.max.z - sofaBox.min.z) * 0.4;
      House.place("pillow", sofaBox.min.x + 0.4, seatY, seatZ, 0.2, 1.08);
      House.place("pillowBlue", sofaBox.max.x - 0.4, seatY, seatZ, -0.18, 1.02);
    }
    House.place("tableCoffee", -3.4, 0, 0.55, 0, 1.15);
    const tv = House.place("televisionModern", -3.3, 0.48, -3.85, 0, 1.45);
    House.place("cabinetTelevisionDoors", -3.3, 0, -4.05, 0, 1.15);
    House.place("speaker", -4.15, 0.48, -3.9, 0.2, 1.1);
    House.place("speaker", -2.45, 0.48, -3.9, -0.2, 1.1);
    House.place("rugRound", -3.4, 0, 0.2, 0, 1.4);
    House.place("lampRoundFloor", -5.8, 0, 2.4, 0, 1.2);
    House.place("pottedPlant", -1.0, 0, 4.4, 0, 1.3);
    House.place("coatRackStanding", 0.35, 0, 4.6, 0, 1.2);

    const fridge = House.place("kitchenFridge", 6.7, 0, -3.7, -Math.PI / 2, 1.25);
    House.solid(fridge, 0.05);
    const counter = House.place("kitchenCabinet", 6.7, 0, -2.3, -Math.PI / 2, 1.2);
    House.solid(counter, 0.04);
    House.place("kitchenSink", 6.7, 0, -1.35, -Math.PI / 2, 1.2);
    House.place("kitchenStove", 6.7, 0, -0.4, -Math.PI / 2, 1.2);
    House.place("kitchenMicrowave", 6.55, 0.95, -2.3, -Math.PI / 2, 1.1);
    House.place("toaster", 6.5, 0.95, -1.5, 0, 1.1);
    const table = House.place("table", 5.15, 0, -1.7, 0, 1.15);
    House.solid(table, 0.05);
    House.place("chair", 5.15, 0, -0.9, Math.PI, 1.2);
    House.place("trashcan", 4.15, 0, 0.7, 0, 0.7);
    House.place("rugDoormat", 1.3, 0, 5.05, 0, 1.3);

    House.place("plantSmall1", -2.2, 0, 8.4, 0, 1.4);
    House.place("pottedPlant", 5.4, 0, 7.2, 0.4, 1.3);
    benchSeat(0.2, 0, 8.8, 0.2);

    House.decor.plant = House.place("pottedPlant", -5.9, U, 2.5, 0, 1.1);
    House.decor.lamp = House.place("lampRoundFloor", -0.7, U, -3.8, 0, 1.05);
    if (House.decor.plant) House.decor.plant.visible = false;
    if (House.decor.lamp) House.decor.lamp.visible = false;
    dressRooms();
  }

  function contact(x, y, z, radius) {
    const mesh = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 16),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y + 0.015, z);
    House.scene.add(mesh);
  }

  function frame(x, y, z, rotY, color) {
    const group = new THREE.Group();
    const border = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.03), mat(0x3b2a1e, 0.6, 0.05));
    const picture = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.46, 0.02), mat(color, 0.7, 0.02));
    picture.position.z = 0.02;
    group.add(border);
    group.add(picture);
    group.position.set(x, y, z);
    group.rotation.y = rotY || 0;
    House.scene.add(group);
  }

  function socket(x, y, z, rotY) {
    const plate = box(0.09, 0.09, 0.02, mat(0xf4f0ea, 0.45, 0.05), x, y, z, false);
    plate.rotation.y = rotY || 0;
    const hole = box(0.018, 0.018, 0.012, mat(0x2a2a2a, 0.4, 0.1), x, y + 0.012, z, false);
    hole.rotation.y = rotY || 0;
  }

  function lightSwitch(x, y, z, rotY) {
    const plate = box(0.07, 0.1, 0.02, mat(0xf7f3ec, 0.42, 0.04), x, y, z, false);
    plate.rotation.y = rotY || 0;
    const toggle = box(0.025, 0.04, 0.016, mat(0xe8e0d4, 0.35, 0.05), x, y, z, false);
    toggle.rotation.y = rotY || 0;
  }

  function curtain(x, y, z, rotY) {
    const group = new THREE.Group();
    const cloth = mat(0xcbb79a, 0.94, 0);
    const shade = mat(0xb79a7c, 0.95, 0);
    const wood = mat(0x8a6848, 0.62, 0.05);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.42, 10), wood);
    rod.rotation.z = Math.PI / 2;
    rod.position.y = 0.72;
    group.add(rod);
    [-0.74, 0.74].forEach(function (side) {
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), wood);
      finial.position.set(side, 0.72, 0);
      group.add(finial);
    });
    const pelmet = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.1, 0.08), cloth);
    pelmet.position.set(0, 0.66, 0.03);
    group.add(pelmet);
    [-1, 1].forEach(function (side) {
      for (let i = 0; i < 7; i++) {
        const fold = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.046, 1.38, 8), i % 2 ? shade : cloth);
        fold.position.set(side * (0.24 + i * 0.058), -0.05, 0.05 + Math.sin(i * 0.85) * 0.028);
        fold.rotation.z = side * 0.03;
        fold.castShadow = true;
        group.add(fold);
      }
      const hem = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.04, 0.05), shade);
      hem.position.set(side * 0.44, -0.7, 0.05);
      group.add(hem);
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 12), mat(0x8a6848, 0.55, 0.08));
      tie.position.set(side * 0.42, -0.1, 0.07);
      tie.rotation.y = Math.PI / 2;
      group.add(tie);
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), mat(0x8a6848, 0.55, 0.08));
      knot.position.set(side * 0.42, -0.1, 0.1);
      group.add(knot);
    });
    group.position.set(x, y, z);
    group.rotation.y = rotY || 0;
    group.traverse(function (obj) { if (obj.isMesh) { obj.castShadow = true; obj.receiveShadow = true; } });
    House.scene.add(group);
  }

  function wardrobeUnit(x, y, z, rotY) {
    const group = new THREE.Group();
    const wood = mat(0x8a5a38, 0.58, 0.04);
    const door = mat(0x9a6842, 0.52, 0.04);
    const inset = mat(0x6a442c, 0.58, 0.04);
    const trim = mat(0x5a3824, 0.62, 0.04);
    const carcass = new THREE.Mesh(new THREE.BoxGeometry(1.22, 1.96, 0.58), wood);
    carcass.position.y = 0.98;
    carcass.castShadow = true;
    group.add(carcass);
    const crown = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 0.64), trim);
    crown.position.y = 1.98;
    group.add(crown);
    [-0.29, 0.29].forEach(function (side) {
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.54, 1.76, 0.045), door);
      leaf.position.set(side, 1.0, 0.31);
      leaf.castShadow = true;
      group.add(leaf);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.68, 0.02), inset);
      panel.position.set(side, 1.32, 0.338);
      group.add(panel);
      const panelBot = panel.clone();
      panelBot.position.y = 0.64;
      group.add(panelBot);
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 8), mat(0xc6b48a, 0.28, 0.62));
      handle.position.set(side > 0 ? 0.08 : -0.08, 1.0, 0.37);
      group.add(handle);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), mat(0xd4c49a, 0.3, 0.55));
      knob.position.set(side > 0 ? 0.08 : -0.08, 1.08, 0.37);
      group.add(knob);
    });
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.1, 0.62), trim);
    plinth.position.y = 0.05;
    group.add(plinth);
    group.position.set(x, y, z);
    group.rotation.y = rotY || 0;
    group.traverse(function (obj) { if (obj.isMesh) { obj.castShadow = true; obj.receiveShadow = true; } });
    House.scene.add(group);
    const turned = Math.abs(Math.sin(rotY || 0)) > 0.5;
    if (turned) addCollider(x - 0.34, y, z - 0.64, x + 0.34, y + 2.02, z + 0.64, "prop");
    else addCollider(x - 0.64, y, z - 0.34, x + 0.64, y + 2.02, z + 0.34, "prop");
  }

  function radiator(x, y, z, rotY) {
    const group = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.46, 0.08), mat(0xe8e2d8, 0.38, 0.42));
    group.add(body);
    for (let i = -3; i <= 3; i++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.4, 0.1), mat(0xf2eee6, 0.34, 0.5));
      fin.position.x = i * 0.1;
      group.add(fin);
    }
    group.position.set(x, y, z);
    group.rotation.y = rotY || 0;
    group.traverse(function (obj) { if (obj.isMesh) { obj.castShadow = true; obj.receiveShadow = true; } });
    House.scene.add(group);
  }

  function poster(x, y, z, rotY, kind) {
    const sheet = new THREE.Mesh(
      new THREE.PlaneGeometry(0.48, 0.64),
      new THREE.MeshStandardMaterial({ map: posterTex(kind), roughness: 0.82, metalness: 0 })
    );
    sheet.position.set(x, y, z);
    sheet.rotation.y = rotY || 0;
    House.scene.add(sheet);
  }

  function ceilingLight(x, y, z) {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 8), mat(0x2a2a2a, 0.5, 0.2));
    cord.position.set(x, y + 0.08, z);
    House.scene.add(cord);
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.1, 14), mat(0xf3ead8, 0.55, 0.04));
    shade.position.set(x, y - 0.04, z);
    House.scene.add(shade);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xfff1d2, emissive: 0xffd7a0, emissiveIntensity: 0.85, roughness: 0.35 })
    );
    bulb.position.set(x, y - 0.1, z);
    House.scene.add(bulb);
  }

  function doorLeaf(x, y, z, rotY) {
    const group = new THREE.Group();
    const frameMat = mat(0xf3eee6, 0.52, 0.03);
    const wood = mat(0x6d4a30, 0.58, 0.04);
    const inset = mat(0x5a3b26, 0.62, 0.04);
    const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.14, 0.08), frameMat);
    jambL.position.set(0, 0, -0.46);
    const jambR = jambL.clone();
    jambR.position.z = 0.46;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.0), frameMat);
    head.position.set(0, 1.07, 0);
    const leaf = new THREE.Group();
    const slab = new THREE.Mesh(new THREE.BoxGeometry(0.045, 2.0, 0.8), wood);
    slab.castShadow = true;
    const panelTop = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.68, 0.5), inset);
    panelTop.position.set(0.028, 0.42, 0);
    const panelBot = panelTop.clone();
    panelBot.position.y = -0.46;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), mat(0xc6b48a, 0.32, 0.62));
    knob.position.set(0.05, -0.02, 0.28);
    leaf.add(slab);
    leaf.add(panelTop);
    leaf.add(panelBot);
    leaf.add(knob);
    leaf.position.set(0.05, -0.02, -0.02);
    leaf.rotation.y = 0.42;
    group.add(jambL);
    group.add(jambR);
    group.add(head);
    group.add(leaf);
    group.position.set(x, y + 1.04, z);
    group.rotation.y = rotY || 0;
    group.traverse(function (obj) { if (obj.isMesh) { obj.castShadow = true; obj.receiveShadow = false; } });
    House.scene.add(group);
  }

  function pizzaBox(x, y, z, rotY) {
    const group = new THREE.Group();
    const card = mat(0xd2ae74, 0.86, 0.02);
    const print = mat(0xb23a2a, 0.7, 0.04);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.016, 0.5), card);
    lid.position.set(0, 0.24, -0.28);
    lid.rotation.x = -1.85;
    lid.castShadow = true;
    group.add(lid);
    const stamp = new THREE.Mesh(new THREE.CircleGeometry(0.09, 16), print);
    stamp.rotation.x = -Math.PI / 2 - 1.85;
    stamp.position.set(0, 0.28, -0.3);
    group.add(stamp);
    const word = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.004, 0.045), print);
    word.position.set(0, 0.3, -0.16);
    word.rotation.x = -1.85;
    group.add(word);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.028, 0.5), mat(0xc49a5c, 0.9, 0.02));
    base.position.y = 0.016;
    base.castShadow = true;
    group.add(base);
    const wallN = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.016), card);
    wallN.position.set(0, 0.044, -0.242);
    group.add(wallN);
    const wallS = wallN.clone();
    wallS.position.z = 0.242;
    group.add(wallS);
    const wallE = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.06, 0.5), card);
    wallE.position.set(0.242, 0.044, 0);
    group.add(wallE);
    const wallW = wallE.clone();
    wallW.position.x = -0.242;
    group.add(wallW);
    const liner = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.006, 0.46), mat(0xe8d2a4, 0.92, 0.01));
    liner.position.y = 0.032;
    group.add(liner);
    const grease = new THREE.Mesh(
      new THREE.CircleGeometry(0.11, 14),
      new THREE.MeshBasicMaterial({ color: 0x8a3a22, transparent: true, opacity: 0.55, depthWrite: false })
    );
    grease.rotation.x = -Math.PI / 2;
    grease.position.set(0.07, 0.037, -0.04);
    group.add(grease);
    const grease2 = grease.clone();
    grease2.scale.set(0.7, 0.7, 1);
    grease2.position.set(-0.08, 0.037, 0.06);
    group.add(grease2);
    const pie = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.018, 18), mat(0xe0b15a, 0.62, 0.02));
    pie.position.set(0.01, 0.046, 0.02);
    group.add(pie);
    const crust = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.02, 8, 20), mat(0xc47a3a, 0.7, 0.02));
    crust.rotation.x = Math.PI / 2;
    crust.position.set(0.01, 0.054, 0.02);
    group.add(crust);
    const slice = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.016, 3), mat(0xe8c06a, 0.62, 0.02));
    slice.position.set(0.11, 0.06, 0.09);
    slice.rotation.y = 0.4;
    group.add(slice);
    [[-0.05, 0.02, 0xc43a2a], [0.05, -0.04, 0xc43a2a], [0.02, 0.07, 0x6a8f3a], [-0.02, -0.05, 0xc43a2a], [0.06, 0.04, 0xd8c27a]].forEach(function (bit) {
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.008, 8), mat(bit[2], 0.55, 0.02));
      top.position.set(bit[0], 0.06, bit[1]);
      group.add(top);
    });
    const cheese = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), mat(0xf0d27a, 0.55, 0.02));
    cheese.scale.set(1.4, 0.4, 1.1);
    cheese.position.set(0.02, 0.05, -0.02);
    group.add(cheese);
    group.position.set(x, y, z);
    group.rotation.y = rotY || 0;
    House.scene.add(group);
    House.place("pizza", x + 0.01, y + 0.04, z + 0.01, (rotY || 0) + 0.4, 0.4);
  }

  function pcSetup(x, y, z) {
    const bezel = mat(0x16181c, 0.38, 0.18);
    const deskDark = mat(0x1c1f24, 0.46, 0.16);
    const screenMat = new THREE.MeshStandardMaterial({
      color: 0x102018,
      emissive: 0x2f8a3a,
      emissiveIntensity: 0.32,
      roughness: 0.28,
      metalness: 0.08,
    });
    const monitor = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.38, 0.035), bezel);
    frame.castShadow = true;
    monitor.add(frame);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.3), screenMat);
    screen.position.z = 0.02;
    monitor.add(screen);
    const hud = new THREE.Mesh(
      new THREE.PlaneGeometry(0.18, 0.04),
      new THREE.MeshBasicMaterial({ color: 0xd8ffe0 })
    );
    hud.position.set(-0.14, 0.1, 0.022);
    monitor.add(hud);
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.04), bezel);
    stand.position.set(0, -0.24, -0.01);
    monitor.add(stand);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.12), bezel);
    foot.position.set(0, -0.32, 0.02);
    monitor.add(foot);
    monitor.position.set(x - 0.08, y + 0.78, z + 0.1);
    House.scene.add(monitor);

    const side = monitor.clone();
    side.scale.setScalar(0.86);
    side.position.set(x + 0.42, y + 0.74, z + 0.08);
    side.rotation.y = -0.22;
    House.scene.add(side);

    const tower = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.4, 0.34), deskDark);
    tower.position.set(x + 0.58, y + 0.22, z - 0.02);
    tower.castShadow = true;
    House.scene.add(tower);
    const rgb = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 0.28, 0.02),
      new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0x39ff14, emissiveIntensity: 0.9, roughness: 0.3 })
    );
    rgb.position.set(x + 0.5, y + 0.24, z + 0.14);
    House.scene.add(rgb);
    const rgbBlue = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 0.22, 0.02),
      new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0x6688ff, emissiveIntensity: 0.7, roughness: 0.3 })
    );
    rgbBlue.position.set(x + 0.5, y + 0.22, z - 0.12);
    House.scene.add(rgbBlue);

    const keys = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.02, 0.12), mat(0x22262c, 0.5, 0.12));
    keys.position.set(x - 0.06, y + 0.5, z + 0.28);
    House.scene.add(keys);
    const mouse = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.018, 0.08), mat(0x1a1c20, 0.42, 0.1));
    mouse.position.set(x + 0.2, y + 0.5, z + 0.3);
    House.scene.add(mouse);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.006, 0.22), mat(0x2a2e34, 0.9, 0.02));
    pad.position.set(x - 0.02, y + 0.488, z + 0.28);
    House.scene.add(pad);
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.012, 0.02),
      new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0x66ff99, emissiveIntensity: 0.8, roughness: 0.35 })
    );
    strip.position.set(x + 0.08, y + 0.47, z + 0.04);
    House.scene.add(strip);
  }

  function beanbag(x, y, z) {
    const cloth = fabricMat(0x3d6a3c, "beanbag-cloth");
    const shade = fabricMat(0x2c4e2e, "beanbag-shade");
    const seam = mat(0x1e3822, 0.88, 0);
    const geo = new THREE.SphereGeometry(0.5, 64, 44);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let px = pos.getX(i);
      let py = pos.getY(i);
      let pz = pos.getZ(i);
      const nx = px;
      const ny = py;
      const nz = pz;
      px *= 1.52;
      pz *= 1.28;
      py *= 0.7;
      if (py < -0.02) py = -0.24 + (py + 0.02) * 0.05;
      const seat = Math.hypot(px * 0.7, (pz - 0.02) * 0.82);
      if (py > -0.02 && seat < 0.5) py -= (0.5 - seat) * 0.42;
      if (pz < -0.02) {
        const back = Math.min(1, (-pz - 0.02) / 0.52);
        py += back * 0.38;
        pz -= back * 0.05;
      }
      const lobeA = Math.max(0, nx) * Math.max(0, nz) * 0.28;
      const lobeB = Math.max(0, -nx) * Math.max(0, nz * 0.35 + 0.22) * 0.26;
      const lobeC = Math.max(0, -nz) * 0.2;
      const lobeD = Math.max(0, Math.abs(nx) - 0.12) * 0.22;
      const lobeE = Math.max(0, ny) * Math.max(0, -nz) * 0.12;
      const push = lobeA + lobeB + lobeC + lobeD + lobeE;
      px += nx * push * 1.55;
      py += Math.max(0, ny) * push * 0.85;
      pz += nz * push * 1.35;
      if (py > 0.0) py += Math.sin(px * 4.6 + pz * 3.1) * 0.03 + Math.cos(px * 2.8 - pz * 3.8) * 0.02;
      pos.setXYZ(i, px, py, pz);
    }
    geo.computeVertexNormals();
    const sack = new THREE.Mesh(geo, cloth);
    sack.position.set(x, y + 0.3, z);
    sack.rotation.y = 0.35;
    sack.castShadow = true;
    sack.receiveShadow = true;
    House.scene.add(sack);
    const seat = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 14), shade);
    seat.scale.set(1.22, 0.1, 0.98);
    seat.position.set(x + 0.02, y + 0.26, z + 0.06);
    seat.rotation.y = 0.35;
    House.scene.add(seat);
    const seamRing = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.007, 6, 36), seam);
    seamRing.rotation.x = Math.PI / 2;
    seamRing.scale.set(1.18, 1, 0.98);
    seamRing.position.set(x, y + 0.34, z);
    seamRing.rotation.z = 0.35;
    House.scene.add(seamRing);
    const tag = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.055, 0.012), mat(0xd8c7b0, 0.8, 0));
    tag.position.set(x + 0.5, y + 0.2, z + 0.22);
    tag.rotation.y = 0.7;
    House.scene.add(tag);
    const zip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.012, 0.016), seam);
    zip.position.set(x - 0.12, y + 0.22, z + 0.42);
    zip.rotation.y = 0.35;
    House.scene.add(zip);
    addCollider(x - 0.72, y, z - 0.62, x + 0.72, y + 0.7, z + 0.62, "prop");
  }

  function armchairCover(x, y, z, rotY, color) {
    const group = new THREE.Group();
    const cloth = fabricMat(color || 0xc47a72, "chair-cloth-" + (color || 0xc47a72));
    const shade = fabricMat(0xa8645e, "chair-shade");
    const wood = mat(0x5c3b28, 0.58, 0.05);
    const base = softCushion(0.92, 0.26, 0.86, shade, 0.56);
    base.position.set(0, 0.24, 0.02);
    group.add(base);
    const seat = softCushion(0.7, 0.14, 0.64, cloth, 0.62);
    seat.position.set(0, 0.42, 0.06);
    group.add(seat);
    const back = softCushion(0.74, 0.58, 0.18, cloth, 0.52);
    back.position.set(0, 0.76, -0.28);
    back.rotation.x = -0.14;
    group.add(back);
    [-0.42, 0.42].forEach(function (side) {
      const arm = softCushion(0.18, 0.36, 0.78, shade, 0.42);
      arm.position.set(side, 0.4, 0.02);
      group.add(arm);
      const cap = softCushion(0.2, 0.09, 0.8, cloth, 0.4);
      cap.position.set(side, 0.62, 0.02);
      group.add(cap);
    });
    const pillow = softCushion(0.34, 0.28, 0.22, fabricMat(0xd8c27a, "chair-pillow"), 0.28);
    pillow.position.set(0.04, 0.7, -0.18);
    pillow.rotation.z = -0.12;
    pillow.rotation.x = -0.34;
    group.add(pillow);
    const chairThrow = thickThrow(0.78, 0.86, 0.3, fabricMat(0xe4d3b8, "throw-cream"));
    chairThrow.position.set(0.0, 0.5, 0.08);
    chairThrow.rotation.y = 0.02;
    chairThrow.rotation.z = -0.03;
    group.add(chairThrow);
    [-0.3, 0.3].forEach(function (side) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.14, 8), wood);
      leg.position.set(side, 0.07, 0.24);
      group.add(leg);
      const legB = leg.clone();
      legB.position.z = -0.24;
      group.add(legB);
    });
    group.position.set(x, y, z);
    group.rotation.y = rotY || 0;
    group.traverse(function (obj) { if (obj.isMesh) { obj.castShadow = true; obj.receiveShadow = true; } });
    House.scene.add(group);
    addCollider(x - 0.52, y, z - 0.5, x + 0.52, y + 1.05, z + 0.5, "prop");
    addCollider(x - 0.5, y, z - 0.48, x + 0.5, y + 1.02, z + 0.48, "cam");
  }

  function leafCardMaterial(color) {
    const tex = canvasTex("leaf-cut-fine", function (g, s) {
      g.clearRect(0, 0, s, s);
      for (let i = 0; i < 46; i++) {
        const cx = 18 + (i * 47) % (s - 36);
        const cy = 16 + (i * 67) % (s - 32);
        const rw = 7 + (i % 4) * 1.8;
        const rh = 13 + (i % 3) * 2.6;
        g.save();
        g.translate(cx, cy);
        g.rotate((i * 0.73) % Math.PI);
        g.fillStyle = i % 3 === 0 ? "#6f9a4e" : i % 3 === 1 ? "#4d7a38" : "#8fb86a";
        g.beginPath();
        g.moveTo(0, -rh);
        g.quadraticCurveTo(rw, -rh * 0.2, 0, rh);
        g.quadraticCurveTo(-rw, -rh * 0.2, 0, -rh);
        g.fill();
        g.strokeStyle = "rgba(36, 64, 24, 0.45)";
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(0, -rh * 0.7);
        g.lineTo(0, rh * 0.55);
        g.stroke();
        g.restore();
      }
    }, 1, 1);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    return new THREE.MeshStandardMaterial({
      map: tex,
      color: color,
      roughness: 0.9,
      metalness: 0,
      transparent: true,
      alphaTest: 0.32,
      side: THREE.DoubleSide,
      depthWrite: true,
    });
  }

  function hedgeMassMaterial() {
    const tex = canvasTex("hedge-foliage-fine", function (g, s) {
      g.fillStyle = "#3a6430";
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < 2800; i++) {
        const cx = (i * 37 + (i % 11) * 7) % s;
        const cy = (i * 61 + (i % 9) * 5) % s;
        const rw = 1.6 + (i % 4) * 0.45;
        const rh = 2.4 + (i % 3) * 0.55;
        g.save();
        g.translate(cx, cy);
        g.rotate((i * 0.41) % Math.PI);
        g.fillStyle = i % 5 === 0 ? "#7eaa58" : i % 5 === 1 ? "#2c5426" : i % 5 === 2 ? "#56843c" : i % 5 === 3 ? "#94bc6c" : "#467434";
        g.beginPath();
        g.ellipse(0, 0, rw, rh, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
    }, 2, 2);
    return textured(tex, 0xffffff, 0.94);
  }

  function hedgeBush(x, y, z, sx, sy, sz) {
    const cards = [leafCardMaterial(0x6f9a4c), leafCardMaterial(0x8fbc62), leafCardMaterial(0x4e7a38)];
    const foliage = hedgeMassMaterial();
    foliage.color.set(0xd7efc0);
    const mid = hedgeMassMaterial();
    mid.color.set(0x8fbf68);
    const alongX = sx >= sz;
    const length = Math.max(sx, sz) * 1.92;
    const depth = Math.min(sx, sz) * 1.55;
    const height = Math.max(0.9, sy * 1.34);
    const core = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mid);
    core.scale.set(alongX ? length * 0.82 : depth * 0.7, height * 0.62, alongX ? depth * 0.7 : length * 0.82);
    core.position.set(x, y + height * 0.02, z);
    core.castShadow = true;
    core.receiveShadow = true;
    House.scene.add(core);
    const cols = Math.max(28, Math.round(length / 0.058));
    const rows = 10;
    const depths = 6;
    const puffCount = cols * rows * depths;
    const puffGeo = new THREE.IcosahedronGeometry(1, 1);
    const puffMesh = new THREE.InstancedMesh(puffGeo, foliage, puffCount);
    const dummy = new THREE.Object3D();
    let puffIndex = 0;
    for (let i = 0; i < cols; i++) {
      for (let r = 0; r < rows; r++) {
        for (let d = 0; d < depths; d++) {
          const n = i * 17 + r * 9 + d * 5;
          const jitterA = Math.sin(n * 1.7) * 0.045;
          const jitterB = Math.cos(n * 1.3) * 0.04;
          const along = ((i + 0.5) / cols - 0.5) * length + jitterA;
          const radius = 0.092 + ((n % 7) * 0.013) + (r === rows - 1 ? 0.024 : 0);
          const side = ((d + 0.5) / depths - 0.5) * depth * 0.78 + jitterB;
          const px = alongX ? x + along : x + side;
          const pz = alongX ? z + side : z + along;
          const crown = r === rows - 1 ? 0.03 + (n % 5) * 0.018 : Math.sin(n) * 0.012;
          const puffY = y - height * 0.34 + (r + 0.42) / rows * height * 0.82 + crown;
          dummy.position.set(px, puffY, pz);
          dummy.scale.set(
            radius * (1.35 + (n % 5) * 0.16),
            radius * (0.92 + (n % 4) * 0.1),
            radius * (1.18 + ((n + 2) % 5) * 0.12)
          );
          dummy.rotation.set((n % 5) * 0.31, n * 0.47, (n % 3) * 0.28);
          dummy.updateMatrix();
          puffMesh.setMatrixAt(puffIndex, dummy.matrix);
          puffIndex += 1;
        }
      }
    }
    puffMesh.instanceMatrix.needsUpdate = true;
    puffMesh.castShadow = true;
    puffMesh.receiveShadow = true;
    puffMesh.frustumCulled = false;
    House.scene.add(puffMesh);
    const cardsN = Math.max(980, Math.round(length * 280));
    const cardGeo = new THREE.PlaneGeometry(0.3, 0.22);
    const cardMeshes = cards.map(function (material) {
      const mesh = new THREE.InstancedMesh(cardGeo, material, cardsN);
      mesh.castShadow = false;
      mesh.frustumCulled = false;
      mesh.count = 0;
      return mesh;
    });
    for (let i = 0; i < cardsN; i++) {
      const u = ((i * 17) % 97) / 97;
      const face = i % 5;
      const along = (u - 0.5) * length;
      let py = y - height * 0.28 + ((i * 13) % 23) / 23 * height * 0.8;
      let px = x;
      let pz = z;
      let yaw = 0;
      let pitch = 0;
      if (face === 4) {
        px = alongX ? x + along : x + (u - 0.5) * depth * 0.86;
        pz = alongX ? z + (u - 0.5) * depth * 0.86 : z + along;
        pitch = -Math.PI / 2;
        py = y + height * 0.46;
      } else if (alongX) {
        if (face === 0) { px = x + along; pz = z + depth * 0.54; yaw = 0.08; }
        else if (face === 1) { px = x + along; pz = z - depth * 0.54; yaw = Math.PI - 0.08; }
        else if (face === 2) { px = x + length * 0.52; pz = z + (u - 0.5) * depth * 0.9; yaw = Math.PI / 2; }
        else { px = x - length * 0.52; pz = z + (u - 0.5) * depth * 0.9; yaw = -Math.PI / 2; }
      } else if (face === 0) { px = x + depth * 0.54; pz = z + along; yaw = Math.PI / 2 + 0.08; }
      else if (face === 1) { px = x - depth * 0.54; pz = z + along; yaw = -Math.PI / 2 - 0.08; }
      else if (face === 2) { px = x + (u - 0.5) * depth * 0.9; pz = z + length * 0.52; yaw = 0; }
      else { px = x + (u - 0.5) * depth * 0.9; pz = z - length * 0.52; yaw = Math.PI; }
      dummy.position.set(px + Math.sin(i * 1.7) * 0.03, py + ((i % 5) - 2) * 0.016, pz + Math.cos(i * 1.1) * 0.03);
      dummy.rotation.set(pitch + (i % 7) * 0.16, yaw + (u - 0.5) * 0.7, (u - 0.5) * 0.9);
      dummy.scale.set(1.05 + (i % 5) * 0.16, 0.95 + (i % 4) * 0.14, 1);
      dummy.updateMatrix();
      const bucket = cardMeshes[i % 3];
      bucket.setMatrixAt(bucket.count, dummy.matrix);
      bucket.count += 1;
    }
    cardMeshes.forEach(function (mesh) {
      mesh.instanceMatrix.needsUpdate = true;
      House.scene.add(mesh);
    });
  }

  function benchSeat(x, y, z, rotY) {
    const group = new THREE.Group();
    const wood = mat(0x7a5434, 0.7, 0.04);
    const dark = mat(0x5a3c26, 0.72, 0.04);
    for (let i = 0; i < 4; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.035, 0.08), i % 2 ? wood : dark);
      slat.position.set(0, 0.42, -0.14 + i * 0.09);
      slat.castShadow = true;
      group.add(slat);
    }
    for (let i = 0; i < 3; i++) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.06, 0.035), i % 2 ? wood : dark);
      rail.position.set(0, 0.54 + i * 0.1, -0.16);
      rail.castShadow = true;
      group.add(rail);
    }
    [-0.48, 0.48].forEach(function (side) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.4, 0.07), dark);
      leg.position.set(side, 0.2, 0.1);
      group.add(leg);
      const legB = leg.clone();
      legB.position.z = -0.12;
      group.add(legB);
    });
    group.position.set(x, y, z);
    group.rotation.y = rotY || 0;
    House.scene.add(group);
    addCollider(x - 0.62, y, z - 0.28, x + 0.62, y + 0.82, z + 0.28, "prop");
  }

  function laundryBasket(x, y, z, rotY) {
    const group = new THREE.Group();
    const weaveTex = canvasTex("wicker", function (g, s) {
      g.fillStyle = "#cbb79a";
      g.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 10) {
        g.fillStyle = y % 20 === 0 ? "#b79a7c" : "#d8c4a8";
        g.fillRect(0, y, s, 6);
        g.fillStyle = "rgba(90, 64, 40, 0.18)";
        for (let x = (y / 10) % 2 ? 0 : 8; x < s; x += 16) g.fillRect(x, y, 8, 6);
      }
    }, 2, 2);
    const weave = textured(weaveTex, 0xffffff, 0.9);
    const rim = mat(0xb79a7c, 0.88, 0);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.32, 16), weave);
    body.position.y = 0.16;
    body.castShadow = true;
    group.add(body);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.018, 8, 18), rim);
    lip.rotation.x = Math.PI / 2;
    lip.position.y = 0.32;
    group.add(lip);
    for (let i = 0; i < 5; i++) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.188 - i * 0.004, 0.008, 6, 16), rim);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.06 + i * 0.05;
      group.add(band);
    }
    [[0x3d4a62, 0.04, 0.36, 0.02], [0x6a3a3a, -0.05, 0.38, -0.03], [0xd8d2c8, 0.01, 0.41, 0.04], [0x2f4a38, -0.02, 0.43, 0.0]].forEach(function (bit) {
      const cloth = softCushion(0.16, 0.06, 0.12, mat(bit[0], 0.92, 0), 0.3);
      cloth.position.set(bit[1], bit[2], bit[3]);
      cloth.rotation.y = bit[1] * 4;
      cloth.rotation.z = bit[1];
      group.add(cloth);
    });
    const handleL = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.01, 6, 10, Math.PI), rim);
    handleL.position.set(-0.2, 0.28, 0);
    handleL.rotation.y = Math.PI / 2;
    group.add(handleL);
    const handleR = handleL.clone();
    handleR.position.x = 0.2;
    group.add(handleR);
    group.position.set(x, y, z);
    group.rotation.y = rotY || 0;
    group.traverse(function (obj) { if (obj.isMesh) { obj.castShadow = true; obj.receiveShadow = true; } });
    House.scene.add(group);
  }

  function cushion(x, y, z, color, rotY) {
    const mesh = softCushion(0.34, 0.12, 0.28, mat(color, 0.92, 0), 0.4);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY || 0;
    mesh.rotation.z = 0.08;
    House.scene.add(mesh);
  }

  function mugCup(x, y, z, color) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.034, 0.08, 10), mat(color || 0xf2efe8, 0.4, 0.05));
    cup.position.set(x, y, z);
    cup.castShadow = true;
    House.scene.add(cup);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.006, 6, 10), mat(color || 0xf2efe8, 0.4, 0.05));
    handle.position.set(x + 0.04, y, z);
    handle.rotation.y = Math.PI / 2;
    House.scene.add(handle);
  }

  function plate(x, y, z) {
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.016, 14), mat(0xf4f0ea, 0.42, 0.04));
    dish.position.set(x, y, z);
    House.scene.add(dish);
  }

  function cerealBox(x, y, z, body, band, rotY) {
    const group = new THREE.Group();
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.07), mat(body, 0.72, 0.02));
    pack.castShadow = true;
    group.add(pack);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.122, 0.045, 0.072), mat(band, 0.62, 0.03));
    stripe.position.y = 0.04;
    group.add(stripe);
    const label = new THREE.Mesh(
      new THREE.PlaneGeometry(0.08, 0.07),
      new THREE.MeshStandardMaterial({
        map: canvasTex("cereal-" + body, function (g, s) {
          g.fillStyle = "#f4efe4";
          g.fillRect(0, 0, s, s);
          g.fillStyle = "#c45a3a";
          g.fillRect(s * 0.12, s * 0.18, s * 0.76, s * 0.18);
          g.fillStyle = "#3d4a62";
          g.fillRect(s * 0.18, s * 0.48, s * 0.64, s * 0.1);
          g.fillStyle = "#d4a017";
          g.beginPath();
          g.arc(s * 0.5, s * 0.74, s * 0.12, 0, Math.PI * 2);
          g.fill();
        }, 1, 1),
        roughness: 0.7,
      })
    );
    label.position.set(0, -0.01, 0.036);
    group.add(label);
    group.position.set(x, y, z);
    group.rotation.y = rotY || 0;
    House.scene.add(group);
  }

  function hallMirror(x, y, z, rotY) {
    const group = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.72, 0.03), mat(0x5c3b28, 0.55, 0.06));
    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(0.34, 0.62),
      new THREE.MeshStandardMaterial({ color: 0xb9c8d4, roughness: 0.12, metalness: 0.55 })
    );
    glass.position.z = 0.018;
    group.add(frame);
    group.add(glass);
    group.position.set(x, y, z);
    group.rotation.y = rotY || 0;
    House.scene.add(group);
  }

  function stain(x, y, z, radius) {
    const mesh = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 12),
      new THREE.MeshBasicMaterial({ color: 0x3a2a1c, transparent: true, opacity: 0.16, depthWrite: false })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y + 0.012, z);
    House.scene.add(mesh);
  }

  function dressRooms() {
    const U = UPPER;
    House.place("books", -1.85, U + 0.48, -3.35, 0.4, 1.15);
    House.place("soda_can", -1.28, U + 0.48, -3.72, 0.2, 0.18);
    House.place("soda_can", -1.08, U + 0.48, -3.52, -0.5, 0.18);
    House.place("soda_can", -4.85, U, -1.15, 0.8, 0.17);
    House.place("soda_can", -2.15, U, 0.55, 0.3, 0.16);
    House.place("cardboardBoxClosed", -5.55, U, -2.55, 0.3, 1.05);
    House.place("pillowBlue", -3.7, U + 0.42, -2.9, 0.5, 1.2);
    const bedroomChair = House.place("loungeChairRelax", -2.55, U, 1.55, -0.6, 1.15);
    if (bedroomChair) bedroomChair.traverse(function (obj) { if (obj.isMesh) obj.visible = false; });
    armchairCover(-2.55, U, 1.55, -0.6, 0xc47a72);
    ceilingLight(-3.3, U + 2.18, -0.8);
    doorLeaf(-0.12, U, 0.42, 1.15);
    House.place("sideTable", -5.55, U, -1.55, 0.2, 1.05);
    poster(-6.38, U + 1.48, -2.55, Math.PI / 2, "game");
    poster(-6.38, U + 1.42, -0.55, Math.PI / 2, "band");
    poster(-2.4, U + 1.52, -4.38, 0, "shift");
    frame(-1.35, U + 1.45, 2.82, Math.PI, 0xc4b49a);
    curtain(-6.22, U + 1.42, -1.4, Math.PI / 2);
    radiator(-3.5, U + 0.34, -4.32, 0);
    socket(-2.15, U + 0.32, -4.36, 0);
    socket(-4.9, U + 0.32, -4.36, 0);
    lightSwitch(-0.18, U + 1.18, 1.85, Math.PI / 2);
    pizzaBox(-2.35, U + 0.03, -0.15, 0.3);
    pizzaBox(-2.12, U + 0.08, 0.02, -0.4);
    pizzaBox(-4.55, U + 0.03, -0.85, 0.7);
    box(0.42, 0.06, 0.28, mat(0x3d4a62, 0.92, 0), -2.55, U + 0.52, 1.55, true);
    box(0.18, 0.22, 0.12, mat(0x6a3a3a, 0.9, 0), -2.72, U + 0.58, 1.48, true);
    [[0x3d4a62, -5.15, 0.1, 0.35, 0.46, 0.16, 0.36], [0x6a3a3a, -4.98, 0.22, 0.46, 0.38, 0.12, 0.3], [0xd8d2c8, -5.22, 0.32, 0.3, 0.32, 0.1, 0.26], [0x2f4a38, -5.05, 0.4, 0.4, 0.28, 0.08, 0.22]].forEach(function (bit) {
      const pile = softCushion(bit[4], bit[5], bit[6], mat(bit[0], 0.92, 0), 0.32);
      pile.position.set(bit[1], U + bit[2], bit[3]);
      pile.rotation.y = bit[1] * 0.2;
      House.scene.add(pile);
    });
    beanbag(-1.28, U, 2.28);
    box(0.16, 0.025, 0.08, mat(0x1c1c1c, 0.45, 0.1), -5.45, U + 0.46, -1.5, false);
    box(0.18, 0.28, 0.18, mat(0x6a5340, 0.86, 0.02), -5.95, U + 0.14, 2.35, true);
    box(0.16, 0.22, 0.16, mat(0x3f6a38, 0.9, 0), -5.95, U + 0.36, 2.35, false);
    const deskLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.16, 10), mat(0x2a2e34, 0.4, 0.2));
    deskLamp.position.set(-1.95, UPPER + 0.56, -3.42);
    House.scene.add(deskLamp);
    const deskShade = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.08, 12), mat(0xf0d2a0, 0.55, 0.04));
    deskShade.position.set(-1.95, UPPER + 0.68, -3.42);
    House.scene.add(deskShade);
    const deskGlow = new THREE.PointLight(0xffd2a0, 0.45, 2.2, 2);
    deskGlow.position.set(-1.95, UPPER + 0.7, -3.42);
    House.scene.add(deskGlow);
    box(0.12, 0.16, 0.04, mat(0xc45a3a, 0.7, 0.02), -1.18, UPPER + 0.56, -3.48, false);
    box(0.1, 0.14, 0.035, mat(0x3d4a62, 0.7, 0.02), -1.08, UPPER + 0.55, -3.46, false);
    const rgb = new THREE.PointLight(0x66ff99, 0.38, 2.4, 2);
    rgb.position.set(-1.35, U + 0.62, -3.35);
    House.scene.add(rgb);
    const rgbBlue = new THREE.PointLight(0x6688ff, 0.22, 2.2, 2);
    rgbBlue.position.set(-1.05, U + 0.5, -3.5);
    House.scene.add(rgbBlue);
    pcSetup(-1.55, U, -3.55);
    stain(-2.4, U, -0.4, 0.22);
    stain(-4.7, U, -1.0, 0.16);
    contact(-4.3, U, -2.35, 1.1);
    contact(-1.55, U, -3.4, 0.7);
    contact(-2.35, U, 2.25, 0.5);

    ceilingLight(-3.35, 2.18, 0.35);
    frame(-6.38, 1.55, 0.4, Math.PI / 2, 0x8aa0b8);
    frame(-6.38, 1.5, 2.2, Math.PI / 2, 0xc9b08a);
    frame(-2.2, 1.58, -4.38, 0, 0xd2c2a8);
    frame(-0.46, 1.52, -2.35, -Math.PI / 2, 0xcbb79a);
    frame(-0.46, 1.48, 2.45, -Math.PI / 2, 0xb7c4b0);
    poster(-0.44, 1.5, -3.35, -Math.PI / 2, "shift");
    radiator(-0.48, 0.34, 4.15, Math.PI / 2);
    const livingCase = House.place("bookcaseOpen", -0.72, 0, 3.15, -Math.PI / 2, 1.05);
    if (livingCase) House.solid(livingCase, 0.04);
    House.place("books", -0.78, 0.62, 3.15, -Math.PI / 2, 1);
    House.place("plantSmall1", -0.7, 0, 2.15, 0.2, 1.1);
    curtain(-6.22, 1.45, -1.2, Math.PI / 2);
    radiator(-4.6, 0.34, -4.32, 0);
    socket(-1.0, 0.3, -4.36, 0);
    lightSwitch(-0.18, 1.18, 1.95, Math.PI / 2);
    House.place("pottedPlant", -5.6, 0, -3.4, 0.2, 1.2);
    House.place("plantSmall1", -1.05, 0, -3.6, 0.4, 1.15);
    House.place("books", -3.15, 0.42, 0.28, 0.2, 1.05);
    const livingChair = House.place("loungeChair", -1.25, 0, -2.35, 0.8, 1.2);
    if (livingChair) livingChair.traverse(function (obj) { if (obj.isMesh) obj.visible = false; });
    armchairCover(-1.25, 0, -2.35, 0.8, 0xb56b64);
    House.place("sideTable", -5.7, 0, 1.15, 0.1, 1.1);
    House.place("radio", -5.65, 0.42, 1.15, 0.4, 0.9);
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.08, 10), mat(0xf2efe8, 0.4, 0.05));
    mug.position.set(-3.55, 0.48, 0.42);
    House.scene.add(mug);
    box(0.16, 0.02, 0.1, mat(0x2a2a2a, 0.5, 0.1), -3.15, 0.46, 0.48, false);
    const tvGlow = new THREE.PointLight(0x9ec4ff, 0.28, 3.4, 2);
    tvGlow.position.set(-3.3, 0.9, -3.4);
    House.scene.add(tvGlow);
    stain(-3.8, 0, 0.9, 0.28);
    box(0.2, 0.03, 0.12, mat(0x1c1c1c, 0.45, 0.1), -3.05, 0.46, 0.55, false);
    box(0.34, 0.16, 0.24, mat(0x6a5340, 0.86, 0.02), -5.85, 0.08, 3.55, true);
    box(0.12, 0.18, 0.08, mat(0xc45a6a, 0.8, 0.02), -5.7, 0.22, 3.5, false);
    contact(-3.5, 0, 1.7, 0.95);
    contact(-3.4, 0, 0.35, 0.55);
    contact(-1.25, 0, -2.35, 0.5);

    House.place("kitchenCabinet", 4.3, 0, -4.15, 0, 1.15);
    House.place("kitchenCabinet", 4.3, 1.15, -4.15, 0, 1.05);
    const kettle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.16, 12), mat(0xd8dde2, 0.28, 0.7));
    kettle.position.set(6.42, 1.08, -0.82);
    kettle.castShadow = true;
    House.scene.add(kettle);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.1, 8), mat(0xcfd5da, 0.3, 0.7));
    spout.rotation.z = Math.PI / 2.4;
    spout.position.set(6.52, 1.12, -0.82);
    House.scene.add(spout);
    House.place("toaster", 6.35, 0.96, -1.55, 0.2, 1.15);
    box(0.06, 0.08, 0.02, mat(0xf2f2f2, 0.4, 0.1), 6.58, 1.38, -3.52, false);
    box(0.05, 0.06, 0.02, mat(0x39ff14, 0.4, 0.1), 6.58, 1.24, -3.46, false);
    box(0.05, 0.07, 0.02, mat(0xfff4d0, 0.4, 0.1), 6.58, 1.5, -3.6, false);
    box(0.04, 0.05, 0.02, mat(0xff8a6a, 0.4, 0.1), 6.58, 1.32, -3.66, false);
    box(0.18, 0.04, 0.18, mat(0xf4f0ea, 0.5, 0.05), 5.05, 0.78, -1.55, false);
    box(0.08, 0.06, 0.08, mat(0xc45a3a, 0.55, 0.05), 5.28, 0.8, -1.82, false);
    House.place("soda_can", 5.35, 0.76, -1.45, 0.4, 0.14);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.06, 12), mat(0xe7dccb, 0.45, 0.04));
    bowl.position.set(6.42, 1.02, -2.05);
    House.scene.add(bowl);
    [[0.03, 0xc45a3a], [-0.03, 0xd4a017], [0.0, 0x6a8f3a]].forEach(function (bit, i) {
      const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), mat(bit[1], 0.55, 0.02));
      fruit.position.set(6.42 + bit[0], 1.07, -2.05 + (i - 1) * 0.03);
      House.scene.add(fruit);
    });
    box(0.22, 0.02, 0.16, mat(0xf7f3ec, 0.7, 0.02), 6.38, 1.0, -1.15, false);
    box(0.08, 0.12, 0.02, mat(0xd8c27a, 0.85, 0), 4.55, 1.55, -4.28, false);
    box(0.22, 0.28, 0.02, mat(0xd8c7b0, 0.9, 0), 6.55, 1.18, -1.05, false);
    box(0.16, 0.12, 0.12, mat(0xc45a3a, 0.7, 0.03), 4.85, 0.84, -1.35, false);
    box(0.1, 0.14, 0.1, mat(0xf2efe8, 0.4, 0.04), 5.55, 0.85, -1.7, false);
    box(0.28, 0.04, 0.2, mat(0x6a8f3a, 0.8, 0.02), 4.7, 0.8, -2.05, false);
    box(0.18, 0.22, 0.04, mat(0xd8c27a, 0.85, 0), 3.55, 1.42, -2.4, false);
    const towelHook = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.006, 6, 10), mat(0xc6b48a, 0.35, 0.5));
    towelHook.position.set(6.55, 1.34, -1.05);
    House.scene.add(towelHook);
    const kitchenClock = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 16), mat(0xf7f3ec, 0.4, 0.05));
    kitchenClock.rotation.x = Math.PI / 2;
    kitchenClock.position.set(4.15, 1.82, -4.28);
    House.scene.add(kitchenClock);
    box(0.012, 0.06, 0.01, mat(0x2a2a2a, 0.4, 0.1), 4.15, 1.85, -4.26, false);
    ceilingLight(5.35, 2.18, -1.45);
    radiator(5.5, 0.34, -4.32, 0);
    socket(7.18, 1.05, -2.0, -Math.PI / 2);
    lightSwitch(3.52, 1.18, 1.28, -Math.PI / 2);
    curtain(5.2, 1.45, -4.22, 0);
    frame(5.6, 1.55, 1.48, Math.PI, 0xd7c2a4);
    stain(5.2, 0, -1.1, 0.2);
    box(0.28, 0.02, 0.18, mat(0xd8dde2, 0.35, 0.4), 6.42, 1.0, -0.55, false);
    box(0.08, 0.1, 0.08, mat(0xf2efe8, 0.4, 0.05), 6.28, 1.06, -0.5, false);
    box(0.08, 0.1, 0.08, mat(0xc45a3a, 0.45, 0.05), 6.4, 1.06, -0.48, false);
    box(0.22, 0.16, 0.16, mat(0x8a6848, 0.8, 0.03), 4.35, 0.08, 0.85, true);
    contact(6.7, 0, -3.7, 0.45);
    contact(5.15, 0, -1.7, 0.7);

    frame(1.5, 1.55, -1.32, 0, 0xb7c4b0);
    frame(2.4, 1.5, 5.18, Math.PI, 0xcbb79a);
    socket(0.12, 0.32, 2.4, Math.PI / 2);
    lightSwitch(0.12, 1.18, 4.55, Math.PI / 2);
    radiator(2.85, 0.34, 0.15, Math.PI / 2);
    House.place("rugDoormat", 0.55, 0, 4.85, 0, 1.2);
    box(0.22, 0.1, 0.32, mat(0x3a2a22, 0.8, 0.04), 0.15, 0.05, 4.35, true);
    box(0.2, 0.08, 0.28, mat(0x2a3340, 0.8, 0.04), 0.38, 0.04, 4.42, true);
    House.place("coatRackStanding", 2.55, 0, 4.55, 0.2, 1.15);
    doorLeaf(0.08, 0, 4.95, 0.2);
    curtain(1.3, 1.48, 5.12, 0);
    ceilingLight(1.45, 2.22, 2.2);
    box(0.18, 0.42, 0.18, mat(0x3d4a38, 0.8, 0.04), 2.85, 0.21, 4.85, true);
    box(0.16, 0.7, 0.16, mat(0x5c4030, 0.7, 0.04), 0.28, 0.35, 3.55, true);
    box(0.05, 0.55, 0.05, mat(0x2a2118, 0.55, 0.05), 0.22, 0.7, 3.5, true);
    box(0.05, 0.5, 0.05, mat(0x3a2a22, 0.55, 0.05), 0.32, 0.68, 3.58, true);

    frame(1.6, U + 1.5, -1.32, 0, 0xcbb79a);
    frame(2.9, U + 1.48, 1.4, -Math.PI / 2, 0xb7c4b0);
    frame(0.05, U + 1.46, 1.15, Math.PI / 2, 0xd7c4a8);
    lightSwitch(0.05, U + 1.18, 1.85, Math.PI / 2);
    socket(3.05, U + 0.32, 0.4, -Math.PI / 2);
    radiator(2.85, U + 0.34, -0.85, Math.PI / 2);
    House.place("coatRackStanding", 2.7, U, 0.2, 0.2, 1.05);
    House.place("plantSmall1", 0.35, U, -0.9, 0.3, 1.1);
    House.place("books", 2.5, U + 0.44, -0.85, 0.3, 0.95);
    box(0.34, 0.22, 0.28, mat(0x6a5340, 0.85, 0.02), 2.55, U + 0.11, 1.5, true);
    box(0.2, 0.08, 0.28, mat(0x3a2a22, 0.8, 0.04), 0.28, U + 0.04, 2.15, true);
    box(0.18, 0.07, 0.26, mat(0x2c3340, 0.8, 0.04), 0.5, U + 0.035, 2.22, true);
    box(0.42, 0.28, 0.32, mat(0xcbb79a, 0.9, 0.02), 2.35, U + 0.14, 2.35, true);
    box(0.36, 0.08, 0.26, mat(0x6a3a3a, 0.92, 0), 2.35, U + 0.32, 2.35, true);
    frame(1.55, U + 1.5, -1.28, 0, 0xc4b49a);
    const landClock = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 16), mat(0xf4efe6, 0.4, 0.05));
    landClock.rotation.x = Math.PI / 2;
    landClock.position.set(0.7, U + 1.82, -1.32);
    House.scene.add(landClock);
    box(0.012, 0.06, 0.01, mat(0x2a2a2a, 0.4, 0.1), 0.7, U + 1.85, -1.3, false);
    House.place("bookcaseOpen", 2.85, U, -1.15, -Math.PI / 2, 0.95);
    box(0.2, 0.03, 0.14, mat(0xf4efe6, 0.7, 0.02), 2.45, U + 0.46, -0.7, false);
    box(0.16, 0.22, 0.12, mat(0x3d4a62, 0.88, 0.02), 0.42, U + 0.11, -0.55, true);
    ceilingLight(1.4, U + 2.12, 0.5);
    doorLeaf(0.02, U, 0.4, -1.05);

    House.place("pottedPlant", -2.4, 0, 8.6, 0.2, 1.35);
    House.place("plantSmall1", 4.8, 0, 9.4, 0.5, 1.3);
    House.place("pottedPlant", -5.6, 0, 10.4, 0.6, 1.45);
    House.place("plantSmall1", 6.6, 0, 10.8, -0.3, 1.4);
    House.place("pottedPlant", 2.2, 0, 11.2, 0.1, 1.2);
    House.place("trashcan", 6.4, 0, 6.2, 0.2, 1);
    House.place("trashcan", -6.3, 0, 6.3, -0.4, 1.05);
    for (let i = 0; i < 8; i++) {
      box(0.48, 0.04, 0.4, mat(i % 2 ? 0x9a9084 : 0x8b8176, 0.88, 0.02), 0.55 + (i % 2 ? 0.08 : -0.06), 0.025, 6.15 + i * 0.68, false);
    }
    box(0.7, 0.18, 0.28, mat(0x6a3a32, 0.8, 0.02), -2.8, 0.12, 6.3, true);
    box(0.18, 0.22, 0.18, mat(0x3f6a38, 0.9, 0), -2.95, 0.28, 6.3, false);
    box(0.16, 0.2, 0.16, mat(0xc45a6a, 0.85, 0), -2.62, 0.26, 6.28, false);
    stain(1.4, 0, 7.4, 0.35);
    hedgeBush(-4.6, 0.42, 11.7, 2.4, 0.78, 0.62);
    hedgeBush(5.8, 0.38, 11.65, 2.2, 0.72, 0.58);
    hedgeBush(-6.7, 0.36, 8.4, 0.62, 0.68, 2.25);
    hedgeBush(7.35, 0.34, 8.8, 0.58, 0.64, 1.85);
    hedgeBush(-5.4, 0.28, 7.15, 1.15, 0.5, 0.42);
    hedgeBush(4.6, 0.26, 7.05, 1.05, 0.48, 0.4);
    addCollider(-5.8, 0, 11.42, -3.4, 0.78, 11.98, "prop");
    addCollider(4.7, 0, 11.38, 6.9, 0.72, 11.92, "prop");
    addCollider(-6.98, 0, 7.3, -6.42, 0.7, 9.5, "prop");
    addCollider(7.08, 0, 7.9, 7.62, 0.66, 9.7, "prop");
    benchSeat(5.6, 0, 6.6, -0.4);
    box(0.78, 0.08, 0.78, mat(0x8a8174, 0.86, 0.02), 1.15, 0.04, 9.55, false);
    const birdbath = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.16, 0.12, 18), mat(0xcfc6b8, 0.55, 0.04));
    birdbath.position.set(1.15, 0.56, 9.55);
    birdbath.castShadow = true;
    House.scene.add(birdbath);
    const birdbathRim = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.025, 8, 18), mat(0xd8d0c4, 0.5, 0.04));
    birdbathRim.rotation.x = Math.PI / 2;
    birdbathRim.position.set(1.15, 0.62, 9.55);
    House.scene.add(birdbathRim);
    box(0.1, 0.5, 0.1, mat(0xb7aea2, 0.6, 0.04), 1.15, 0.28, 9.55, true);
    const moonMap = canvasTex("moon-disc", function (g, s) {
      g.clearRect(0, 0, s, s);
      g.fillStyle = "#e8f1ff";
      g.beginPath();
      g.arc(s * 0.5, s * 0.5, s * 0.46, 0, Math.PI * 2);
      g.fill();
      [[0.38, 0.4, 0.08], [0.58, 0.46, 0.055], [0.46, 0.62, 0.04], [0.62, 0.34, 0.03], [0.34, 0.56, 0.035]].forEach(function (bit) {
        g.fillStyle = "rgba(168, 188, 210, 0.85)";
        g.beginPath();
        g.arc(s * bit[0], s * bit[1], s * bit[2], 0, Math.PI * 2);
        g.fill();
        g.fillStyle = "rgba(210, 224, 240, 0.55)";
        g.beginPath();
        g.arc(s * bit[0] - s * 0.012, s * bit[1] - s * 0.012, s * bit[2] * 0.45, 0, Math.PI * 2);
        g.fill();
      });
    }, 1, 1);
    moonMap.wrapS = THREE.ClampToEdgeWrapping;
    moonMap.wrapT = THREE.ClampToEdgeWrapping;
    const moonDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.82, 32),
      new THREE.MeshBasicMaterial({ map: moonMap, transparent: true })
    );
    moonDisc.position.set(3.6, 3.85, 11.15);
    moonDisc.lookAt(0.8, 1.55, 7.2);
    House.scene.add(moonDisc);
    const moonGlow = new THREE.Mesh(
      new THREE.CircleGeometry(1.18, 28),
      new THREE.MeshBasicMaterial({ color: 0xd5e6ff, transparent: true, opacity: 0.2, depthWrite: false })
    );
    moonGlow.position.copy(moonDisc.position);
    moonGlow.quaternion.copy(moonDisc.quaternion);
    moonGlow.translateZ(-0.02);
    House.scene.add(moonGlow);
    const moonHalo = new THREE.Mesh(
      new THREE.RingGeometry(0.88, 1.16, 32),
      new THREE.MeshBasicMaterial({ color: 0xeaf3ff, transparent: true, opacity: 0.24, depthWrite: false, side: THREE.DoubleSide })
    );
    moonHalo.position.copy(moonDisc.position);
    moonHalo.quaternion.copy(moonDisc.quaternion);
    House.scene.add(moonHalo);
    House.scene.background = new THREE.Color(0x6d8294);

    frame(-0.18, 1.55, 3.4, Math.PI / 2, 0xc9b08a);
    frame(-0.18, 1.52, -2.6, Math.PI / 2, 0x8aa0b8);
    frame(-2.4, 1.58, 5.18, Math.PI, 0xd7c4a8);
    frame(-5.1, 1.52, 5.18, Math.PI, 0xb7c4b0);
    House.place("books", -3.55, 0.42, 0.22, -0.3, 1);
    box(0.22, 0.03, 0.16, mat(0xf4efe6, 0.7, 0.02), -2.95, 0.46, 0.18, false);
    box(0.28, 0.08, 0.18, mat(0x3a4a62, 0.9, 0), -4.15, 0.52, 1.55, true);
    box(0.24, 0.07, 0.16, mat(0xc4a06a, 0.9, 0), -2.85, 0.5, 1.72, true);
    const clock = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 16), mat(0xf4efe6, 0.4, 0.05));
    clock.rotation.x = Math.PI / 2;
    clock.position.set(-3.3, 1.85, -4.36);
    House.scene.add(clock);
    box(0.015, 0.07, 0.01, mat(0x2a2a2a, 0.4, 0.1), -3.3, 1.88, -4.34, false);

    box(1.15, 0.02, 2.4, textured(carpetTex(), 0xc4a090, 0.92), 1.45, UPPER + 0.02, 0.7, false);
    frame(0.05, UPPER + 1.48, 0.2, Math.PI / 2, 0xd2c2a8);
    House.place("sideTable", 2.55, UPPER, -0.85, 0.2, 1);
    House.place("lampSquareTable", 2.55, UPPER + 0.42, -0.85, 0, 1);
    box(0.28, 0.18, 0.22, mat(0x6a5340, 0.85, 0.02), 0.35, UPPER + 0.09, 2.35, true);

    box(0.7, 0.015, 3.4, tiled(carpetTex(), 1.2, 3.4, 0xb08978, 0.92), 0.7, 0.02, 2.4, false);
    frame(3.18, 1.52, 3.3, -Math.PI / 2, 0xcbb79a);
    frame(0.02, 1.5, 0.4, Math.PI / 2, 0x8aa0b8);
    House.place("plantSmall1", 2.7, 0, 1.9, 0.4, 1.05);
    House.place("sideTable", 2.55, 0, 2.55, 0.2, 1);
    House.place("radio", 2.52, 0.42, 2.55, 0.4, 0.85);
    box(0.16, 0.42, 0.16, mat(0x3d4a38, 0.8, 0.04), 0.22, 0.21, 4.15, true);
    box(0.05, 0.7, 0.05, mat(0x2a2118, 0.6, 0.05), 0.22, 0.55, 4.15, true);

    curtain(-6.22, UPPER + 1.42, -1.4, Math.PI / 2);
    box(0.22, 0.08, 0.16, mat(0x2a2a2a, 0.5, 0.1), -1.22, UPPER + 0.5, -3.28, false);
    House.place("books", -5.7, UPPER + 0.55, -0.15, Math.PI / 2, 1.05);

    const bedLamp = new THREE.PointLight(0xffc48a, 0.95, 4.8, 2);
    bedLamp.position.set(-5.4, U + 0.75, -3.1);
    House.scene.add(bedLamp);
    const livingLamp = new THREE.PointLight(0xffd2a0, 0.9, 5.2, 2);
    livingLamp.position.set(-5.7, 1.35, 2.3);
    House.scene.add(livingLamp);
    const hallLamp = new THREE.PointLight(0xffe0b8, 0.85, 6.2, 2);
    hallLamp.position.set(1.4, 1.95, 2.4);
    House.scene.add(hallLamp);
    const kitchenDoorLamp = new THREE.PointLight(0xffe0b8, 0.55, 4.4, 2);
    kitchenDoorLamp.position.set(2.6, 1.7, 0.4);
    House.scene.add(kitchenDoorLamp);
    const landingLamp = new THREE.PointLight(0xffe0b8, 0.95, 6.0, 2);
    landingLamp.position.set(1.35, UPPER + 1.9, 0.55);
    House.scene.add(landingLamp);
    const moon = new THREE.DirectionalLight(0xb9d4ff, 0.42);
    moon.position.set(-9, 6, -2);
    House.scene.add(moon);
    const moonBed = new THREE.SpotLight(0xb9d4ff, 1.1, 7, 0.55, 0.45, 1.2);
    moonBed.position.set(-7.4, U + 1.8, -1.4);
    moonBed.target.position.set(-4.2, U + 0.4, -1.4);
    House.scene.add(moonBed);
    House.scene.add(moonBed.target);
    const moonLiving = new THREE.SpotLight(0xb9d4ff, 0.9, 7, 0.5, 0.5, 1.2);
    moonLiving.position.set(-7.4, 1.8, -1.2);
    moonLiving.target.position.set(-4.0, 0.3, -1.2);
    House.scene.add(moonLiving);
    House.scene.add(moonLiving.target);

    laundryBasket(-5.15, U, 0.42, 0.3);
    mugCup(-5.42, U + 0.5, -1.48, 0xd8c7b0);
    box(0.12, 0.03, 0.08, mat(0x1c1c1c, 0.45, 0.1), -5.28, U + 0.47, -1.62, false);
    box(0.18, 0.04, 0.12, mat(0x2a2e34, 0.7, 0.08), -2.05, U + 0.5, -3.22, false);
    House.place("cardboardBoxOpen", -4.85, U, 1.15, 0.4, 0.9);
    cushion(-1.55, U + 0.48, 2.05, 0xc4a06a, 0.4);

    House.place("books", -3.55, 0.46, 0.18, 0.5, 0.95);
    mugCup(-3.22, 0.5, 0.48, 0xf2efe8);
    box(0.22, 0.015, 0.16, mat(0x3a4a62, 0.88, 0), -2.95, 0.47, 0.22, false);

    plate(4.95, 0.78, -1.52);
    plate(5.32, 0.78, -1.88);
    mugCup(5.08, 0.82, -1.78, 0xd8dde2);
    mugCup(5.38, 0.82, -1.52, 0xc45a3a);
    box(0.16, 0.03, 0.1, mat(0xf4f0ea, 0.5, 0.04), 5.18, 0.79, -1.42, false);
    cerealBox(4.55, 1.3, -4.05, 0xd4a017, 0xc45a3a, 0);
    cerealBox(4.7, 1.28, -4.05, 0xc45a3a, 0xf0d27a, 0.12);
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 12), mat(0xc45a3a, 0.45, 0.05));
    jar.position.set(4.74, 1.26, -4.08);
    House.scene.add(jar);
    const jarLid = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.02, 12), mat(0xd8c7b0, 0.4, 0.08));
    jarLid.position.set(4.74, 1.33, -4.08);
    House.scene.add(jarLid);
    const jar2 = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.1, 12), mat(0x6a8f3a, 0.42, 0.05));
    jar2.position.set(4.88, 1.25, -4.06);
    House.scene.add(jar2);
    cerealBox(4.92, 0.88, -1.62, 0xd4a017, 0xc45a3a, 0.3);
    const tableJar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.11, 12), mat(0xc47a3a, 0.4, 0.06));
    tableJar.position.set(5.12, 0.835, -1.48);
    House.scene.add(tableJar);
    const tableLid = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.043, 0.018, 12), mat(0xd8c7b0, 0.4, 0.08));
    tableLid.position.set(5.12, 0.9, -1.48);
    House.scene.add(tableLid);

    hallMirror(3.18, 1.48, 2.15, -Math.PI / 2);
    box(0.42, 0.72, 0.28, mat(0x6d4a30, 0.62, 0.04), 2.85, 0.36, 2.55, true);
    mugCup(2.72, 0.78, 2.48, 0xf2efe8);
    box(0.16, 0.04, 0.1, mat(0x2a2a2a, 0.5, 0.08), 2.95, 0.74, 2.62, false);
    const umbrella = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.72, 8), mat(0x2c3340, 0.55, 0.08));
    umbrella.position.set(0.18, 0.38, 3.85);
    umbrella.rotation.z = 0.12;
    House.scene.add(umbrella);

    laundryBasket(0.42, U, -0.55, -0.2);
    laundryBasket(0.78, U, -0.72, 0.4);
    mugCup(2.48, U + 0.5, -0.72, 0xd8c7b0);
    box(0.28, 0.16, 0.2, mat(0x3d4a62, 0.9, 0), 0.55, U + 0.08, 1.85, true);
    House.place("books", 2.42, U + 0.46, -0.95, 0.2, 0.9);
    cushion(2.35, U + 0.38, 2.35, 0x6a3a3a, 0.2);

    box(0.18, 0.22, 0.12, mat(0x3d6a8a, 0.55, 0.08), 0.72, 0.12, 9.35, true);
    const canSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.16, 8), mat(0x3d6a8a, 0.5, 0.1));
    canSpout.rotation.z = 0.9;
    canSpout.position.set(0.83, 0.2, 9.35);
    House.scene.add(canSpout);
    House.place("pottedPlant", -0.4, 0, 10.6, 0.3, 1.25);
    House.place("plantSmall1", 1.6, 0, 9.8, -0.2, 1.2);
    const birdbathWater = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.025, 16),
      new THREE.MeshStandardMaterial({ color: 0x7eacc8, roughness: 0.12, metalness: 0.18 })
    );
    birdbathWater.position.set(1.15, 0.62, 9.55);
    House.scene.add(birdbathWater);
    box(0.7, 0.08, 0.7, mat(0x8a8174, 0.86, 0.02), 0.55, 0.04, 10.4, false);

    const hoodieDrop = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), mat(0x3d4a62, 0.92, 0));
    hoodieDrop.scale.set(1.4, 0.35, 1.1);
    hoodieDrop.position.set(-2.48, U + 0.5, 1.42);
    hoodieDrop.rotation.z = 0.2;
    hoodieDrop.castShadow = true;
    House.scene.add(hoodieDrop);
    box(0.22, 0.04, 0.16, mat(0x2a2e34, 0.88, 0), -2.62, U + 0.48, 1.62, false);
    mugCup(-1.42, U + 0.5, -3.42, 0xf2efe8);
    box(0.14, 0.02, 0.1, mat(0x1c1c1c, 0.45, 0.1), -1.18, U + 0.49, -3.28, false);
    const headphones = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.012, 8, 14), mat(0x1a1c20, 0.45, 0.12));
    headphones.position.set(-1.72, U + 0.52, -3.18);
    headphones.rotation.x = Math.PI / 2;
    House.scene.add(headphones);
    box(0.18, 0.08, 0.12, mat(0x6a3a3a, 0.9, 0), -4.85, U + 0.08, 0.55, true);
    box(0.16, 0.06, 0.1, mat(0xd8d2c8, 0.9, 0), -4.7, U + 0.14, 0.62, true);

    box(0.28, 0.03, 0.2, mat(0x3a4a62, 0.88, 0), -3.05, 0.48, 0.42, false);
    box(0.18, 0.02, 0.12, mat(0xc45a6a, 0.86, 0), -3.55, 0.48, 0.18, false);
    mugCup(-5.62, 0.5, 1.22, 0xd8c7b0);
    box(0.22, 0.08, 0.16, mat(0x6a5340, 0.86, 0.02), -5.55, 0.04, 3.85, true);

    const dishRack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.18), mat(0xd8dde2, 0.35, 0.35));
    dishRack.position.set(6.42, 1.04, -1.22);
    House.scene.add(dishRack);
    plate(6.36, 1.1, -1.22);
    plate(6.48, 1.1, -1.18);
    box(0.08, 0.1, 0.08, mat(0xf2efe8, 0.4, 0.05), 4.42, 1.28, -4.02, false);
    box(0.06, 0.12, 0.06, mat(0x6a8f3a, 0.55, 0.04), 4.88, 1.28, -4.05, false);

    box(0.34, 0.08, 0.22, mat(0x5c4030, 0.7, 0.04), 0.42, 0.04, 4.55, true);
    box(0.16, 0.08, 0.28, mat(0x2a2118, 0.7, 0.04), 0.28, 0.12, 4.52, true);
    box(0.14, 0.07, 0.24, mat(0x3a2a22, 0.7, 0.04), 0.5, 0.11, 4.58, true);
    hallMirror(0.08, 1.5, 2.55, Math.PI / 2);

    box(0.3, 0.18, 0.22, mat(0x3d4a62, 0.9, 0), 0.62, U + 0.09, -0.35, true);
    box(0.22, 0.08, 0.16, mat(0x6a3a3a, 0.9, 0), 0.78, U + 0.2, -0.28, true);
    mugCup(2.42, U + 0.5, -0.62, 0xf2efe8);

    House.place("plantSmall1", -1.8, 0, 7.4, 0.4, 1.15);
    House.place("pottedPlant", 6.2, 0, 8.6, -0.2, 1.25);
    box(0.42, 0.06, 0.28, mat(0x6a5340, 0.84, 0.02), 5.55, 0.5, 6.55, false);

    const duvet = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), mat(0xd8cfc4, 0.94, 0));
    duvet.scale.set(1.55, 0.22, 1.05);
    duvet.position.set(-4.15, UPPER + 0.5, -2.15);
    duvet.castShadow = true;
    House.scene.add(duvet);
    const duvetFold = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 0.28), mat(0xcfc4b8, 0.94, 0));
    duvetFold.position.set(-3.85, UPPER + 0.56, -1.92);
    duvetFold.rotation.z = 0.08;
    House.scene.add(duvetFold);
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.03, 0.32), mat(0xe4dcd2, 0.94, 0));
    sheet.position.set(-4.55, UPPER + 0.5, -2.42);
    House.scene.add(sheet);
    box(0.18, 0.08, 0.28, mat(0x2a2118, 0.7, 0.04), -5.15, UPPER + 0.04, 1.15, true);
    box(0.16, 0.07, 0.26, mat(0x3a2a22, 0.7, 0.04), -4.95, UPPER + 0.035, 1.22, true);
    box(0.7, 0.02, 0.42, textured(carpetTex(), 0x8a6a58, 0.92), -5.05, UPPER + 0.02, 1.2, false);
    box(0.28, 0.08, 0.18, mat(0x3d4a62, 0.9, 0), -2.48, U + 0.5, 1.42, false);
    box(0.16, 0.22, 0.1, mat(0x6a8f3a, 0.45, 0.04), -5.28, U + 0.52, -1.42, false);
    mugCup(-4.55, U + 0.5, -3.05, 0xf2efe8);

    box(0.22, 0.02, 0.16, mat(0xf4efe6, 0.7, 0.02), -3.55, 0.47, 0.42, false);
    box(0.18, 0.015, 0.12, mat(0xc45a6a, 0.8, 0), -3.28, 0.47, 0.28, false);
    const sofaArmThrow = thickThrow(0.28, 0.36, 0.16, fabricMat(0x6d7f9a, "throw-blue-arm"));
    sofaArmThrow.position.set(-4.42, 0.72, 1.62);
    sofaArmThrow.rotation.y = 0.4;
    sofaArmThrow.rotation.z = 0.12;
    House.scene.add(sofaArmThrow);

    box(0.1, 0.16, 0.1, mat(0x3d6a8a, 0.4, 0.08), 6.28, 1.08, -1.85, false);
    box(0.18, 0.22, 0.02, mat(0xd8c7b0, 0.9, 0), 6.55, 1.22, -0.72, false);
    mugCup(5.42, 0.82, -1.92, 0xf2efe8);

    box(0.2, 0.08, 0.28, mat(0x2a2118, 0.7, 0.04), 0.42, 0.04, 4.22, true);
    box(0.18, 0.07, 0.26, mat(0x3a2a22, 0.7, 0.04), 0.64, 0.035, 4.28, true);
    const hallCoat = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), mat(0x3d4a62, 0.9, 0));
    hallCoat.scale.set(0.7, 1.3, 0.35);
    hallCoat.position.set(2.55, 1.15, 4.55);
    House.scene.add(hallCoat);

    laundryBasket(1.05, U, 1.85, 0.3);
    box(0.24, 0.08, 0.16, mat(0x6a3a3a, 0.9, 0), 2.42, U + 0.48, -0.55, false);

    House.place("plantSmall1", 3.4, 0, 10.2, 0.2, 1.2);
    House.place("pottedPlant", -3.8, 0, 9.6, -0.3, 1.3);
    box(0.36, 0.05, 0.22, mat(0x6a5340, 0.84, 0.02), 5.55, 0.52, 6.55, false);
  }

  House.setDecor = function (owned) {
    if (House.decor.plant) House.decor.plant.visible = !!(owned && owned.plant);
    if (House.decor.lamp) House.decor.lamp.visible = !!(owned && owned.lamp);
  };

  House.onStairs = function (x, z) {
    return x > 1.16 && x < 2.95 && z > 3.02 && z < 5.22;
  };

  House.floorY = function (x, z, currentY) {
    if (House.onStairs(x, z)) {
      const t = Math.max(0, Math.min(1, (z - 3.05) / 2.1));
      return UPPER * (1 - t);
    }
    const upstairs = currentY > 1.25;
    if (upstairs && z < 3.08 && x > -6.55 && x < 3.25 && z > -4.55) return UPPER;
    return 0;
  };

  House.blocked = function (x, z, y, radius) {
    const r = radius || 0.28;
    for (let i = 0; i < House.colliders.length; i++) {
      const c = House.colliders[i];
      if (c.kind === "cam") continue;
      if (y + 1.5 < c.y0 || y + 0.2 > c.y1) continue;
      if (x + r > c.x0 && x - r < c.x1 && z + r > c.z0 && z - r < c.z1) return true;
    }
    // Keep the walker inside the property
    if (x < -7.1 || x > 7.9 || z < -4.45 || z > 12.05) return true;
    return false;
  };

  House.cameraBlocked = function (x, z, y) {
    return !House.cameraFits(x, y, z);
  };

  House.cameraFits = function (x, y, z) {
    for (let i = 0; i < House.colliders.length; i++) {
      const c = House.colliders[i];
      const wallish = c.kind === "wall" || c.kind === "cam";
      if (!wallish && c.kind !== "prop") continue;
      const pad = wallish ? 0.3 : 0.1;
      if (x > c.x0 - pad && x < c.x1 + pad && z > c.z0 - pad && z < c.z1 + pad && y > c.y0 - 0.04 && y < c.y1 + 0.04) return false;
    }
    return true;
  };

  House.lineBlocked = function (ax, ay, az, bx, by, bz, includeProps) {
    const steps = 36;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const x = ax + (bx - ax) * t;
      const y = ay + (by - ay) * t;
      const z = az + (bz - az) * t;
      for (let c = 0; c < House.colliders.length; c++) {
        const boxc = House.colliders[c];
        if (!includeProps && boxc.kind !== "wall") continue;
        if (includeProps && boxc.kind === "cam") {
          if (x > boxc.x0 && x < boxc.x1 && z > boxc.z0 && z < boxc.z1 && y > boxc.y0 && y < boxc.y1) return true;
          continue;
        }
        if (x > boxc.x0 && x < boxc.x1 && z > boxc.z0 && z < boxc.z1 && y > boxc.y0 && y < boxc.y1) return true;
      }
    }
    return false;
  };

  House.resize = function (w, h, dpr) {
    House.width = w;
    House.height = h;
    if (!House.renderer) return;
    House.renderer.setPixelRatio(dpr);
    House.renderer.setSize(w, h, false);
    House.camera.aspect = w / h;
    House.camera.updateProjectionMatrix();
  };

  House.setQuality = function (quality) {
    House.quality = quality === "low" ? "low" : "high";
    if (!House.renderer) return;
    const low = House.quality === "low";
    House.renderer.shadowMap.enabled = !low;
    if (House.sun) House.sun.castShadow = !low;
  };

  House.render = function () {
    if (!House.renderer) return;
    House.renderer.render(House.scene, House.camera);
  };

  House.project = function (x, y, z) {
    const v = new THREE.Vector3(x, y, z).project(House.camera);
    return {
      x: (v.x * 0.5 + 0.5) * House.width,
      y: (-v.y * 0.5 + 0.5) * House.height,
      visible: v.z < 1,
    };
  };

  async function loadAll() {
    const furniture = [
      "bedDouble", "cabinetBed", "lampSquareTable", "desk", "chair", "laptop", "rugRectangle",
      "bookcaseOpen", "radio", "pillow", "loungeSofa", "tableCoffee", "televisionVintage",
      "cardboardBoxOpen",
      "rugRound", "lampRoundFloor", "pottedPlant", "coatRackStanding", "kitchenFridge",
      "kitchenCabinet", "kitchenSink", "kitchenStove", "kitchenMicrowave", "toaster", "table",
      "trashcan", "rugDoormat", "plantSmall1", "rugRound", "televisionModern", "speaker", "sideTable",
    ];
    // chairDesk may be missing if the earlier download list skipped it
    const jobs = furniture.map(function (name) {
      return loadGltf("assets/models/" + name + ".glb").then(function (gltf) {
        if (gltf) House.models[name] = prepModel(gltf);
      });
    });
    jobs.push(loadGltf("assets/models/chair.glb").then(function (gltf) {
      if (gltf) House.models.chairDesk = prepModel(gltf);
    }));
    jobs.push(loadGltf("assets/models/cabinetBed.glb").then(function (gltf) {
      if (gltf) House.models.cabinetTelevisionDoors = prepModel(gltf);
    }));
    jobs.push(loadGltf("assets/models/loungeChair.glb").then(function (gltf) {
      if (gltf) House.models.loungeChair = prepModel(gltf);
    }));
    ["closet", "books", "pizza", "soda_can", "cardboardBoxClosed", "pillowBlue", "loungeChairRelax", "lampSquareCeiling"].forEach(function (name) {
      jobs.push(loadGltf("assets/props/" + name + ".glb").then(function (gltf) {
        if (gltf) House.models[name] = prepModel(gltf);
      }));
    });
    const charFiles = {
      napper: "body_male.glb",
      dad: "body_male.glb",
      visitor: "body_male.glb",
      mum: "body_female.glb",
    };
    Object.keys(charFiles).forEach(function (key) {
      jobs.push(loadGltf("assets/chars/" + charFiles[key]).then(function (gltf) {
        if (!gltf) return;
        House.chars[key] = { scene: prepModel(gltf), animations: gltf.animations || [] };
      }));
    });
    jobs.push(loadGltf("assets/chars/anims.glb").then(function (gltf) {
      House.anims = gltf ? gltf.animations || [] : [];
    }));
    ["hair_simpleparted", "hair_buzzed", "hair_long", "hair_buzzedfemale", "hair_beard"].forEach(function (name) {
      jobs.push(loadGltf("assets/chars/" + name + ".glb").then(function (gltf) {
        if (gltf) House.models[name] = prepModel(gltf);
      }));
    });
    await Promise.all(jobs);
  }

  House.load = async function () {
    House.scene = new THREE.Scene();
    House.camera = new THREE.PerspectiveCamera(64, 390 / 844, 0.08, 60);
    House.camera.position.set(-3.2, UPPER + 1.7, 1.6);
    House.renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false });
    House.renderer.outputColorSpace = THREE.SRGBColorSpace;
    House.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    House.renderer.toneMappingExposure = 1.12;
    House.renderer.shadowMap.enabled = true;
    House.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    buildShell();
    await loadAll();
    furnish();
    House.ready = true;
    House.setQuality(House.quality);
  };

  global.NeetHouse = House;
})(window);
