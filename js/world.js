/* Realistic three.js rooms for NEET. Procedural materials, no copied assets. */
(function (global) {
  const World = {
    ready: false,
    quality: "high",
    sceneName: "bedroom",
    punch: 0,
    heroPose: "idle",
  };

  let renderer, scene, camera, hero, lamp, screenLight, sun;
  let target, bloomTarget, quadScene, quadCam, brightMat, blendMat;
  let rooms = {};
  let mats = {};
  let clockT = 0;
  let camBase = { x: 0, y: 1.55, z: 4.2 };
  let look = { x: 0, y: 1.05, z: 0 };
  const heroState = { x: 0, y: 0, z: 0.4, rot: 0, scale: 1 };

  function canvasTex(draw, size, repeat) {
    const c = document.createElement("canvas");
    c.width = c.height = size || 128;
    draw(c.getContext("2d"), c.width);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    if (repeat) tex.repeat.set(repeat, repeat);
    tex.anisotropy = 2;
    return tex;
  }

  function noiseCanvas(size, paint) {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const g = c.getContext("2d");
    const img = g.createImageData(size, size);
    for (let i = 0; i < img.data.length; i += 4) paint(img.data, i);
    g.putImageData(img, 0, 0);
    return c;
  }

  function normalFromNoise(size) {
    const c = noiseCanvas(size, function (d, i) {
      const n = 110 + Math.random() * 40;
      d[i] = n;
      d[i + 1] = n;
      d[i + 2] = 255;
      d[i + 3] = 255;
    });
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    return tex;
  }

  function makeMats() {
    const wood = canvasTex(function (g, s) {
      g.fillStyle = "#6a5340";
      g.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 16) {
        g.fillStyle = y % 32 ? "#5c4736" : "#745c46";
        g.fillRect(0, y, s, 15);
        g.fillStyle = "rgba(30,20,12,0.25)";
        g.fillRect(0, y + 14, s, 2);
        for (let i = 0; i < 8; i++) {
          g.fillStyle = "rgba(255,230,200,0.05)";
          g.fillRect(Math.random() * s, y + 2, 18, 2);
        }
      }
    }, 128, 4);
    const plaster = canvasTex(function (g, s) {
      g.fillStyle = "#c8c2b8";
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < 400; i++) {
        g.fillStyle = "rgba(80,70,60," + Math.random() * 0.08 + ")";
        g.fillRect(Math.random() * s, Math.random() * s, 3, 3);
      }
    }, 128, 2);
    const cloth = canvasTex(function (g, s) {
      g.fillStyle = "#2a2a2a";
      g.fillRect(0, 0, s, s);
      g.strokeStyle = "rgba(255,255,255,0.05)";
      for (let i = 0; i < s; i += 4) {
        g.beginPath();
        g.moveTo(i, 0);
        g.lineTo(i, s);
        g.stroke();
      }
    }, 64, 3);
    const nrm = normalFromNoise(64);
    mats.wood = new THREE.MeshStandardMaterial({ map: wood, roughness: 0.72, metalness: 0.04, normalMap: nrm, normalScale: new THREE.Vector2(0.35, 0.35) });
    mats.wall = new THREE.MeshStandardMaterial({ map: plaster, roughness: 0.9, metalness: 0, color: 0xd5d0c8 });
    mats.cloth = new THREE.MeshStandardMaterial({ map: cloth, roughness: 0.86, metalness: 0, color: 0x3a3a3a });
    mats.sheet = new THREE.MeshStandardMaterial({ roughness: 0.78, metalness: 0, color: 0xe6e1d8 });
    mats.dark = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.08, color: 0x1a1a1a });
    mats.metal = new THREE.MeshStandardMaterial({ roughness: 0.32, metalness: 0.82, color: 0xb9b9b9 });
    mats.green = new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.1, color: 0x39ff14, emissive: 0x14660a, emissiveIntensity: 0.35 });
    mats.screen = new THREE.MeshStandardMaterial({ roughness: 0.25, metalness: 0.2, color: 0x102010, emissive: 0x39ff14, emissiveIntensity: 0.8 });
    mats.skin = new THREE.MeshStandardMaterial({ roughness: 0.52, metalness: 0.02, color: 0xd7c2b0 });
    mats.eye = new THREE.MeshStandardMaterial({ roughness: 0.12, metalness: 0.05, color: 0xf4f7f2 });
    mats.iris = new THREE.MeshStandardMaterial({ roughness: 0.18, metalness: 0.1, color: 0x1a1a1a });
    mats.rug = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, color: 0x4a433c });
    mats.glow = new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0, color: 0xffe2b0, emissive: 0xffc27a, emissiveIntensity: 1.4 });
  }

  function rounded(w, h, d, r, mat) {
    const geo = new THREE.BoxGeometry(w, h, d, 2, 2, 2);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const edge = Math.min(w, h, d) * 0.03;
    mesh.scale.set(1, 1, 1);
    mesh.userData.edge = edge + r * 0;
    return mesh;
  }

  function add(parent, mesh, x, y, z) {
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  function makeHero(charId) {
    const g = new THREE.Group();
    const palette = {
      pip: { hoodie: 0xe8e8e8, hair: 0x2a2a2a },
      rin: { hoodie: 0x1c1c1c, hair: 0x111111 },
      biscuit: { hoodie: 0x9a9a9a, hair: 0x4a4a4a },
      juno: { hoodie: 0x3a3a3a, hair: 0x161616 },
      moss: { hoodie: 0xf0f0f0, hair: 0xd8d8d8 },
      kite: { hoodie: 0x242424, hair: 0x2c2c2c },
    }[charId] || { hoodie: 0xe8e8e8, hair: 0x2a2a2a };
    const hoodie = new THREE.MeshStandardMaterial({ roughness: 0.84, metalness: 0.02, color: palette.hoodie });
    const hair = new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0.04, color: palette.hair });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.42, 4, 10), hoodie);
    body.position.y = 0.72;
    body.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 14), mats.skin);
    head.position.y = 1.28;
    head.castShadow = true;
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.268, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.48), hair);
    hairCap.position.y = 1.36;
    hairCap.rotation.x = -0.35;
    hairCap.castShadow = true;
    function eye(x) {
      const white = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), mats.eye);
      white.position.set(x, 1.3, 0.22);
      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), mats.iris);
      iris.position.set(x, 1.3, 0.26);
      const spec = new THREE.Mesh(new THREE.SphereGeometry(0.01, 6, 6), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.05, emissive: 0xffffff, emissiveIntensity: 0.4 }));
      spec.position.set(x + 0.012, 1.315, 0.28);
      g.add(white, iris, spec);
    }
    eye(-0.08);
    eye(0.08);
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.04), mats.green);
    badge.position.set(0, 0.78, 0.28);
    const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.28, 3, 8), hoodie);
    armL.position.set(-0.34, 0.78, 0.02);
    armL.rotation.z = 0.35;
    armL.castShadow = true;
    const armR = armL.clone();
    armR.position.x = 0.34;
    armR.rotation.z = -0.35;
    const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.22, 3, 8), mats.dark);
    legL.position.set(-0.12, 0.28, 0);
    legL.castShadow = true;
    const legR = legL.clone();
    legR.position.x = 0.12;
    g.add(body, head, hairCap, badge, armL, armR, legL, legR);
    g.userData.hoodie = hoodie;
    return g;
  }

  function roomShell(parent, w, d, h) {
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mats.wood);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    parent.add(floor);
    const back = add(parent, rounded(w, h, 0.12, 0.02, mats.wall), 0, h / 2, -d / 2);
    const left = add(parent, rounded(0.12, h, d, 0.02, mats.wall), -w / 2, h / 2, 0);
    const right = add(parent, rounded(0.12, h, d, 0.02, mats.wall), w / 2, h / 2, 0);
    back.receiveShadow = left.receiveShadow = right.receiveShadow = true;
  }

  function clutter(parent, spots) {
    spots.forEach(function (s) {
      const m = add(parent, rounded(s[3], s[4], s[5], 0.02, s[6] || mats.dark), s[0], s[1], s[2]);
      m.rotation.y = s[7] || 0;
    });
  }

  function buildBedroom() {
    const g = new THREE.Group();
    roomShell(g, 6.2, 5.4, 2.8);
    add(g, rounded(2.3, 0.38, 1.7, 0.04, mats.cloth), 0, 0.28, 0.2);
    add(g, rounded(2.15, 0.16, 1.55, 0.03, mats.sheet), 0, 0.5, 0.2);
    add(g, rounded(2.2, 0.12, 1.2, 0.03, mats.cloth), 0, 0.62, 0.35);
    add(g, rounded(0.7, 0.16, 0.4, 0.03, mats.sheet), -0.55, 0.62, -0.35);
    const windowMesh = add(g, rounded(1.5, 1.2, 0.06, 0.02, mats.screen), 1.7, 1.7, -2.62);
    windowMesh.material = new THREE.MeshStandardMaterial({ color: 0x9eb7c9, emissive: 0x8fb4cc, emissiveIntensity: 0.55, roughness: 0.2 });
    add(g, rounded(0.18, 0.7, 0.18, 0.02, mats.metal), -2.2, 0.7, -1.6);
    add(g, new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), mats.glow), -2.2, 1.15, -1.6);
    add(g, rounded(0.9, 0.08, 0.5, 0.02, mats.dark), -1.8, 0.55, 1.3);
    clutter(g, [
      [-2.3, 0.08, 1.6, 0.28, 0.08, 0.18, mats.dark, 0.4],
      [2.1, 0.06, 1.4, 0.22, 0.05, 0.16, mats.rug, -0.3],
      [1.4, 0.05, -1.8, 0.4, 0.04, 0.12, mats.metal, 0.2],
      [-0.8, 0.04, 1.8, 0.5, 0.03, 0.3, mats.rug, 0.1],
      [2.3, 0.2, 0.2, 0.3, 0.4, 0.3, mats.cloth, 0],
    ]);
    const rug = add(g, rounded(1.8, 0.03, 1.1, 0.01, mats.rug), 0.2, 0.02, 1.5);
    rug.receiveShadow = true;
    return g;
  }

  function buildHall() {
    const g = new THREE.Group();
    roomShell(g, 3.4, 10, 2.7);
    add(g, rounded(1.1, 0.03, 1.6, 0.01, mats.rug), 0, 0.02, -1.2);
    add(g, rounded(1.1, 0.03, 1.4, 0.01, mats.rug), 0.1, 0.02, 2.2);
    add(g, rounded(0.9, 2.1, 0.08, 0.02, mats.dark), -1.55, 1.05, -3.2);
    add(g, rounded(0.9, 2.1, 0.08, 0.02, mats.wood), 1.55, 1.05, 1.4);
    clutter(g, [
      [-0.9, 0.08, 0.4, 0.4, 0.1, 0.5, mats.cloth, 0.5],
      [0.8, 0.1, -2.4, 0.3, 0.16, 0.4, mats.sheet, -0.2],
      [-0.4, 0.12, 3.2, 0.5, 0.2, 0.3, mats.dark, 0.1],
      [1.1, 0.06, 3.6, 0.2, 0.08, 0.2, mats.metal, 0],
    ]);
    return g;
  }

  function buildKitchen() {
    const g = new THREE.Group();
    roomShell(g, 5.2, 5, 2.7);
    add(g, rounded(1.1, 1.8, 0.7, 0.03, mats.metal), 1.6, 0.9, -1.8);
    const fridgeGlow = add(g, rounded(0.9, 0.08, 0.04, 0.01, mats.screen), 1.6, 1.3, -1.42);
    fridgeGlow.material = mats.screen;
    add(g, rounded(2.2, 0.9, 0.6, 0.03, mats.wood), -1.2, 0.45, -1.9);
    add(g, rounded(0.7, 0.08, 0.4, 0.02, mats.sheet), -1.1, 0.95, -1.8);
    clutter(g, [
      [-1.8, 0.08, 1.2, 0.3, 0.1, 0.2, mats.dark, 0.3],
      [0.2, 0.05, 1.5, 0.4, 0.04, 0.3, mats.rug, 0],
      [1.5, 0.12, 0.6, 0.25, 0.2, 0.25, mats.cloth, 0.4],
    ]);
    return g;
  }

  function buildDoor() {
    const g = new THREE.Group();
    roomShell(g, 6, 6, 2.8);
    add(g, rounded(1.1, 2.2, 0.1, 0.02, mats.wood), 0, 1.1, -2.9);
    add(g, new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), mats.metal), 0.38, 1.05, -2.82);
    add(g, rounded(1.6, 0.04, 1.2, 0.01, mats.rug), 0, 0.02, -1.6);
    clutter(g, [
      [-2, 0.15, 1.2, 0.5, 0.3, 0.4, mats.cloth, 0.2],
      [2.1, 0.4, 0.4, 0.3, 0.8, 0.3, mats.dark, 0],
      [-1.2, 0.08, -1.8, 0.4, 0.1, 0.3, mats.sheet, 0.5],
    ]);
    return g;
  }

  function buildOffice() {
    const g = new THREE.Group();
    roomShell(g, 5.4, 5, 2.8);
    add(g, rounded(1.8, 0.08, 0.8, 0.02, mats.wood), 0, 0.78, -0.6);
    add(g, rounded(0.12, 0.7, 0.12, 0.02, mats.metal), -0.7, 0.38, -0.6);
    add(g, rounded(0.12, 0.7, 0.12, 0.02, mats.metal), 0.7, 0.38, -0.6);
    add(g, rounded(0.5, 0.7, 0.5, 0.03, mats.cloth), 0, 0.4, 0.7);
    add(g, rounded(0.5, 0.7, 0.5, 0.03, mats.dark), 0, 0.4, -1.5);
    const interviewer = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.4, 4, 8), mats.dark);
    interviewer.position.set(0, 1.05, -1.5);
    interviewer.castShadow = true;
    g.add(interviewer);
    add(g, rounded(1.4, 1.1, 0.06, 0.02, mats.screen), 1.8, 1.7, -2.4);
    return g;
  }

  function buildLounge() {
    const g = new THREE.Group();
    roomShell(g, 6.4, 5.6, 2.8);
    add(g, rounded(2.6, 0.45, 1.1, 0.04, mats.cloth), 0, 0.32, 0.6);
    add(g, rounded(2.6, 0.55, 0.22, 0.03, mats.cloth), 0, 0.7, 1.05);
    add(g, rounded(1.6, 0.9, 0.08, 0.02, mats.screen), 0, 1.35, -2.6);
    clutter(g, [
      [-2.2, 0.1, 1.4, 0.4, 0.16, 0.3, mats.dark, 0.2],
      [2.0, 0.08, -1.2, 0.3, 0.1, 0.4, mats.sheet, -0.4],
      [1.4, 0.06, 1.6, 0.5, 0.05, 0.3, mats.rug, 0.1],
      [-1.5, 0.2, -1.6, 0.25, 0.4, 0.25, mats.metal, 0],
    ]);
    return g;
  }

  function buildShop() {
    const g = buildBedroom();
    return g;
  }

  function setRoom(name) {
    Object.keys(rooms).forEach(function (key) {
      rooms[key].visible = key === name;
    });
    World.sceneName = name;
    if (name === "hall") {
      camBase = { x: 0.15, y: 2.05, z: 6.2 };
      look = { x: 0, y: 0.9, z: -1.4 };
    } else if (name === "kitchen") {
      camBase = { x: -0.3, y: 1.9, z: 5.4 };
      look = { x: 0.3, y: 1.0, z: -0.6 };
    } else if (name === "door") {
      camBase = { x: 0.2, y: 1.9, z: 5.8 };
      look = { x: 0, y: 1.0, z: -1.2 };
    } else if (name === "office") {
      camBase = { x: 0.1, y: 1.85, z: 5.4 };
      look = { x: 0, y: 1.0, z: -0.5 };
    } else if (name === "lounge") {
      camBase = { x: 0.2, y: 2.4, z: 6.4 };
      look = { x: 0, y: 0.7, z: 0.1 };
    } else {
      camBase = { x: 0.55, y: 1.85, z: 5.1 };
      look = { x: 0, y: 0.85, z: 0.15 };
    }
  }

  World.init = function (canvas) {
    const THREE = global.THREE;
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: World.quality !== "low", alpha: false, powerPreference: "high-performance" });
    renderer.setClearColor(0x0b0c0d, 1);
    renderer.shadowMap.enabled = World.quality !== "low";
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.22;
    scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x1a1c1e, 6, 16);
    camera = new THREE.PerspectiveCamera(42, 390 / 844, 0.1, 40);
    makeMats();
    rooms = {
      bedroom: buildBedroom(),
      hall: buildHall(),
      kitchen: buildKitchen(),
      door: buildDoor(),
      office: buildOffice(),
      lounge: buildLounge(),
      shop: buildShop(),
    };
    Object.keys(rooms).forEach(function (key) { scene.add(rooms[key]); });
    hero = makeHero("pip");
    scene.add(hero);

    sun = new THREE.DirectionalLight(0xffd2a1, 1.35);
    sun.position.set(3.4, 2.8, 3.4);
    sun.intensity = 1.7;
    sun.castShadow = World.quality !== "low";
    sun.shadow.mapSize.set(512, 512);
    sun.shadow.camera.near = 0.5;
    sun.shadow.camera.far = 14;
    sun.shadow.camera.left = -5;
    sun.shadow.camera.right = 5;
    sun.shadow.camera.top = 5;
    sun.shadow.camera.bottom = -5;
    scene.add(sun);
    scene.add(new THREE.HemisphereLight(0xc5d4e0, 0x4a3c30, 0.85));
    lamp = new THREE.PointLight(0xffc48a, 1.1, 6, 2);
    lamp.position.set(-2.2, 1.2, -1.5);
    scene.add(lamp);
    screenLight = new THREE.PointLight(0x39ff14, 0.35, 4, 2);
    screenLight.position.set(1.5, 1.6, -2.2);
    scene.add(screenLight);
    setRoom("bedroom");
    setupPost();
    World.ready = true;
    World.resize();
  };

  function setupPost() {
    const THREE = global.THREE;
    target = new THREE.WebGLRenderTarget(2, 2);
    bloomTarget = new THREE.WebGLRenderTarget(2, 2);
    quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    quadScene = new THREE.Scene();
    brightMat = new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: null } },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: "uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); float b = max(c.r, max(c.g, c.b)); float m = smoothstep(0.72, 0.95, b); gl_FragColor = vec4(c.rgb * m, 1.0); }",
    });
    blendMat = new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: null }, tBloom: { value: null }, bloom: { value: 1 } },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: "uniform sampler2D tDiffuse; uniform sampler2D tBloom; uniform float bloom; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); vec4 b = texture2D(tBloom, vUv); vec3 col = c.rgb + b.rgb * 0.45 * bloom; col = mix(col, col * vec3(1.03, 1.0, 0.97), 0.25); float vig = smoothstep(1.2, 0.45, length(vUv - 0.5)); col *= mix(0.88, 1.0, vig); gl_FragColor = vec4(col, 1.0); }",
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blendMat);
    quadScene.add(quad);
    quadScene.userData.quad = quad;
  }

  World.resize = function () {
    if (!renderer) return;
    const canvas = renderer.domElement;
    const dpr = Math.min(World.quality === "low" ? 1.25 : 2, global.devicePixelRatio || 1);
    const w = canvas.clientWidth || 390;
    const h = canvas.clientHeight || 844;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (target) {
      const bw = Math.max(2, Math.floor(w * dpr));
      const bh = Math.max(2, Math.floor(h * dpr));
      target.setSize(bw, bh);
      bloomTarget.setSize(Math.max(2, Math.floor(bw / 2)), Math.max(2, Math.floor(bh / 2)));
    }
  };

  World.setQuality = function (q) {
    World.quality = q === "low" ? "low" : "high";
    if (!renderer) return;
    renderer.shadowMap.enabled = World.quality !== "low";
    if (sun) sun.castShadow = World.quality !== "low";
    World.resize();
  };

  World.show = function (name) {
    if (!rooms[name]) name = "bedroom";
    setRoom(name);
  };

  World.setHero = function (charId, pose, x, y, z) {
    if (!hero) return;
    if (hero.userData.id !== charId) {
      scene.remove(hero);
      hero = makeHero(charId);
      hero.userData.id = charId;
      scene.add(hero);
    }
    World.heroPose = pose || "idle";
    if (x != null) heroState.x = x;
    if (y != null) heroState.y = y;
    if (z != null) heroState.z = z;
  };

  World.setHeroVisible = function (visible) {
    if (hero) hero.visible = !!visible;
  };

  World.setSkin = function (kind) {
    if (!hero) return;
    const hoodie = hero.userData.hoodie;
    if (!hoodie) return;
    if (kind === "greenglow" || kind === "bagholder") {
      hoodie.emissive = new THREE.Color(0x1a4d12);
      hoodie.emissiveIntensity = 0.45;
    } else if (kind === "hololook" || kind === "legendnap" || kind === "deepvault") {
      hoodie.emissive = new THREE.Color(0x39ff14);
      hoodie.emissiveIntensity = 0.25;
      hoodie.metalness = 0.35;
      hoodie.roughness = 0.35;
    } else {
      hoodie.emissive = new THREE.Color(0x000000);
      hoodie.emissiveIntensity = 0;
      hoodie.metalness = 0.02;
      hoodie.roughness = 0.84;
    }
  };

  World.punchCam = function (amount) {
    World.punch = Math.max(World.punch, amount || 0.08);
  };

  World.update = function (dt, t) {
    if (!World.ready) return;
    clockT = t;
    const bob = World.heroPose === "sleep" ? Math.sin(t * 1.6) * 0.015 : Math.sin(t * 3) * 0.03;
    hero.position.set(heroState.x, heroState.y + bob, heroState.z);
    hero.rotation.y = heroState.rot + Math.sin(t * 0.7) * 0.04;
    const squash = World.heroPose === "jump" ? 1.08 : World.heroPose === "slide" ? 0.72 : 1;
    hero.scale.set(1, squash, 1);
    World.punch = Math.max(0, World.punch - dt * 1.8);
    const drift = Math.sin(t * 0.25) * 0.12;
    camera.position.set(camBase.x + drift, camBase.y + World.punch * 0.4, camBase.z - World.punch);
    camera.lookAt(look.x, look.y, look.z);
    lamp.intensity = 1.0 + Math.sin(t * 2.2) * 0.05;
    screenLight.intensity = 0.28 + Math.sin(t * 5) * 0.06;
  };

  World.render = function () {
    if (!renderer) return;
    if (World.quality === "low" || !target) {
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
      return;
    }
    const quad = quadScene.userData.quad;
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    quad.material = brightMat;
    brightMat.uniforms.tDiffuse.value = target.texture;
    renderer.setRenderTarget(bloomTarget);
    renderer.render(quadScene, quadCam);
    quad.material = blendMat;
    blendMat.uniforms.tDiffuse.value = target.texture;
    blendMat.uniforms.tBloom.value = bloomTarget.texture;
    blendMat.uniforms.bloom.value = 1;
    renderer.setRenderTarget(null);
    renderer.render(quadScene, quadCam);
  };

  global.World = World;
})(window);
