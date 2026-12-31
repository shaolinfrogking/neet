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

  function wall(x0, z0, x1, z1, y0, h) {
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    const w = Math.max(0.12, Math.abs(x1 - x0));
    const d = Math.max(0.12, Math.abs(z1 - z0));
    const plaster = mat(0xe7dfd2, 0.9, 0.02);
    box(w, h, d, plaster, cx, y0 + h / 2, cz, true);
    addCollider(x0, y0, z0, x1, y0 + h, z1, "wall");
    const skirt = mat(0x6d4b32, 0.7, 0.05);
    box(w + 0.02, 0.1, d + 0.02, skirt, cx, y0 + 0.05, cz, false);
  }

  function floorRect(x0, z0, x1, z1, y, color) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(x1 - x0, 0.08, z1 - z0),
      mat(color, 0.72, 0.04)
    );
    mesh.position.set((x0 + x1) / 2, y - 0.04, (z0 + z1) / 2);
    mesh.receiveShadow = true;
    House.scene.add(mesh);
  }

  function windowPane(x, y, z, rotY) {
    const frame = box(1.3, 1.15, 0.08, mat(0xf4efe6, 0.55, 0.05), x, y, z, false);
    frame.rotation.y = rotY || 0;
    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 0.95),
      new THREE.MeshStandardMaterial({
        color: 0xd7ecff,
        emissive: 0xffe2b0,
        emissiveIntensity: 0.55,
        roughness: 0.15,
        metalness: 0.1,
        transparent: true,
        opacity: 0.72,
      })
    );
    glass.position.set(x, y, z);
    glass.rotation.y = rotY || 0;
    glass.translateZ(0.05);
    House.scene.add(glass);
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

    const hemi = new THREE.HemisphereLight(0xfff1dc, 0x6d7c62, 0.95);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffe1b0, 0.85);
    sun.position.set(-8, 10, 6);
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

    const warm = new THREE.PointLight(0xffc48a, 0.7, 8, 2);
    warm.position.set(-3.4, UPPER + 1.7, -1.2);
    scene.add(warm);
    const kitchenLight = new THREE.PointLight(0xffe6c4, 0.65, 8, 2);
    kitchenLight.position.set(5.2, 1.8, -1.4);
    scene.add(kitchenLight);
    const livingLight = new THREE.PointLight(0xffd2a0, 0.6, 8, 2);
    livingLight.position.set(-3.2, 1.75, 0.4);
    scene.add(livingLight);

    // Ground floors
    floorRect(-6.6, -4.6, -0.15, 5.4, 0, 0x8a5a34);
    floorRect(-0.15, -1.5, 3.3, 5.5, 0, 0x7a4e2c);
    floorRect(3.3, -4.6, 7.5, 1.7, 0, 0xcfc6b6);
    floorRect(-7.4, 5.4, 8.2, 12.4, -0.02, 0x5f8a45);

    // Upper floors
    floorRect(-6.6, -4.6, -0.15, 3.05, UPPER, 0x8d5c36);
    floorRect(-0.15, -1.5, 3.3, 3.05, UPPER, 0x7d5130);

    // Ceilings
    box(6.5, 0.08, 10.1, mat(0xf3eee6, 0.95, 0), -3.35, 2.42, 0.4, false);
    box(3.5, 0.08, 4.4, mat(0xf3eee6, 0.95, 0), 1.55, 2.42, 0.7, false);
    box(4.3, 0.08, 6.4, mat(0xf3eee6, 0.95, 0), 5.4, 2.42, -1.45, false);
    box(6.5, 0.08, 7.7, mat(0xf4f0ea, 0.95, 0), -3.35, UPPER + 2.35, -0.75, false);
    box(3.5, 0.08, 4.6, mat(0xf4f0ea, 0.95, 0), 1.55, UPPER + 2.35, 0.75, false);

    const H = 2.4;
    const UH = 2.3;
    // Ground outer walls with door and window gaps built as segments
    wall(-6.75, -4.75, -6.45, 5.55, 0, H); // living west
    wall(-6.75, -4.75, 7.65, -4.45, 0, H); // back south
    wall(7.35, -4.75, 7.65, 1.85, 0, H); // kitchen east
    wall(3.3, 1.55, 7.65, 1.85, 0, H); // kitchen north, closed
    wall(-6.75, 5.25, -4.55, 5.55, 0, H); // living north left of back door
    wall(-3.15, 5.25, -0.15, 5.55, 0, H); // living north right of back door
    wall(-0.15, 5.25, 0.05, 5.55, 0, H); // hall front left
    wall(1.15, 5.25, 3.3, 5.55, 0, H); // hall front right, clear of the stairs
    wall(3.3, 1.7, 3.55, 5.55, 0, H); // hall east above kitchen opening? kitchen opening later

    // Internal ground walls
    wall(-0.28, -4.6, -0.02, 0.35, 0, H); // living east lower
    wall(-0.28, 1.75, -0.02, 5.4, 0, H); // living east upper, gap door z 0.35..1.75
    wall(3.15, -1.5, 3.42, -0.15, 0, H); // kitchen west lower
    wall(3.15, 1.15, 3.42, 1.7, 0, H); // kitchen west upper, gap z -0.15..1.15
    wall(-0.15, -1.65, 3.3, -1.38, 0, H); // hall south

    // Upper walls
    wall(-6.75, -4.75, -6.45, 3.2, UPPER, UH);
    wall(-6.75, -4.75, 3.45, -4.45, UPPER, UH);
    wall(-6.75, 2.9, -0.15, 3.2, UPPER, UH);
    wall(3.15, -1.5, 3.45, 3.2, UPPER, UH);
    wall(-0.15, -1.65, 3.3, -1.38, UPPER, UH);
    wall(-0.28, -4.6, -0.02, 0.25, UPPER, UH);
    wall(-0.28, 1.65, -0.02, 3.05, UPPER, UH);
    wall(-0.15, 2.9, 1.05, 3.2, UPPER, UH); // landing rail left of stairs
    wall(3.05, 2.9, 3.3, 3.2, UPPER, UH);

    // Stair side rails
    wall(1.02, 3.05, 1.16, 5.25, 0, 4.7);
    wall(2.95, 3.05, 3.12, 5.25, 0, 4.7);
    wall(1.16, 5.15, 2.95, 5.28, 2.15, 2.4);
    box(2.1, 0.08, 2.3, mat(0xf3eee6, 0.95, 0), 2.05, 4.55, 4.15, false);

    // Garden fence and gate gap
    wall(-7.5, 12.15, 2.4, 12.4, 0, 1.15);
    wall(3.7, 12.15, 8.3, 12.4, 0, 1.15);
    wall(-7.5, 5.4, -7.25, 12.4, 0, 1.15);
    wall(8.05, 5.4, 8.3, 12.4, 0, 1.15);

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

    // Stair treads
    const steps = 10;
    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      const z = 3.12 + t * 1.95;
      const y = UPPER * (1 - t);
      box(1.7, 0.08, 0.22, mat(0x6b4428, 0.7, 0.04), 2.05, y + 0.02, z, true);
    }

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
    House.place("chairDesk", -1.55, U, -2.85, 0, 1.15);
    House.place("laptop", -1.55, U + 0.46, -3.55, Math.PI, 0.7);
    House.place("rugRectangle", -3.6, U, -0.4, 0, 1.3);
    House.place("bookcaseOpen", -5.9, U, -0.6, Math.PI / 2, 1.25);
    House.place("radio", -5.85, U + 0.7, -0.4, Math.PI / 2, 1);
    House.place("pillow", -4.0, U + 0.42, -3.15, 0.2, 1);

    // Wardrobe, built so the hide reads clearly
    const wardrobe = box(0.7, 1.9, 1.15, mat(0x5c3b28, 0.7, 0.05), -5.85, U + 0.95, 1.75, true);
    House.solid(wardrobe, 0);
    box(0.04, 1.7, 0.5, mat(0x3e281c, 0.6, 0.05), -5.48, U + 0.95, 1.5, false);
    box(0.04, 1.7, 0.5, mat(0x3e281c, 0.6, 0.05), -5.48, U + 0.95, 2.02, false);

    const sofa = House.place("loungeSofaLong", -3.5, 0, 1.7, Math.PI, 1.35);
    House.solid(sofa, 0.06);
    House.place("tableCoffee", -3.4, 0, 0.35, 0, 1.2);
    const tv = House.place("televisionVintage", -3.3, 0.42, -3.7, 0, 1.3);
    House.place("cabinetTelevisionDoors", -3.3, 0, -4.05, 0, 1);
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
    House.place("bench", 0.2, 0, 8.8, 0.2, 1);

    House.decor.plant = House.place("pottedPlant", -5.9, U, 2.5, 0, 1.1);
    House.decor.lamp = House.place("lampRoundFloor", -0.7, U, -3.8, 0, 1.05);
    if (House.decor.plant) House.decor.plant.visible = false;
    if (House.decor.lamp) House.decor.lamp.visible = false;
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
      if (y + 1.5 < c.y0 || y + 0.2 > c.y1) continue;
      if (x + r > c.x0 && x - r < c.x1 && z + r > c.z0 && z - r < c.z1) return true;
    }
    // Keep the walker inside the property
    if (x < -7.1 || x > 7.9 || z < -4.45 || z > 12.05) return true;
    return false;
  };

  House.lineBlocked = function (ax, ay, az, bx, by, bz, includeProps) {
    const steps = 22;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const x = ax + (bx - ax) * t;
      const y = ay + (by - ay) * t;
      const z = az + (bz - az) * t;
      for (let c = 0; c < House.colliders.length; c++) {
        const boxc = House.colliders[c];
        if (!includeProps && boxc.kind !== "wall") continue;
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
      "bookcaseOpen", "radio", "pillow", "loungeSofaLong", "tableCoffee", "televisionVintage",
      "rugRound", "lampRoundFloor", "pottedPlant", "coatRackStanding", "kitchenFridge",
      "kitchenCabinet", "kitchenSink", "kitchenStove", "kitchenMicrowave", "toaster", "table",
      "trashcan", "rugDoormat", "plantSmall1", "rugRound",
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
    const charFiles = { napper: "napper.glb", mum: "mum.glb", dad: "dad.glb", visitor: "visitor.glb" };
    Object.keys(charFiles).forEach(function (key) {
      jobs.push(loadGltf("assets/chars/" + charFiles[key]).then(function (gltf) {
        if (!gltf) return;
        House.chars[key] = { scene: prepModel(gltf), animations: gltf.animations || [] };
      }));
    });
    await Promise.all(jobs);
  }

  House.load = async function () {
    House.scene = new THREE.Scene();
    House.camera = new THREE.PerspectiveCamera(58, 390 / 844, 0.08, 60);
    House.camera.position.set(-3.2, UPPER + 1.7, 1.6);
    House.renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false });
    House.renderer.outputColorSpace = THREE.SRGBColorSpace;
    House.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    House.renderer.toneMappingExposure = 1.0;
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
