import * as THREE from 'three';

function makeGrassTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#538a36';
  ctx.fillRect(0, 0, 512, 512);
  const shades = ['#487a2d', '#629c42', '#6ea84d', '#3e6e25'];
  for (let i = 0; i < 4500; i++) {
    ctx.fillStyle = shades[i % shades.length];
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 6 + Math.random() * 6);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(28, 28);
  return tex;
}

function makeGinghamTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fbf4e4';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = 'rgba(214, 72, 72, 0.45)';
  for (let x = 0; x < 256; x += 32) ctx.fillRect(x, 0, 16, 256);
  for (let y = 0; y < 256; y += 32) ctx.fillRect(0, y, 256, 16);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3);
  return tex;
}

export function buildEnvironment(scene) {
  // Lighting
  const hemiLight = new THREE.HemisphereLight(0xfff9e6, 0x4b7a34, 0.85);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff2d6, 1.25);
  sunLight.position.set(8, 15, 9);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 40;
  const d = 10;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  scene.add(sunLight);

  // Meadow Ground
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(55, 64),
    new THREE.MeshStandardMaterial({ map: makeGrassTexture(), roughness: 0.95 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Picnic Blanket
  const blanket = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 0.015, 1.05),
    new THREE.MeshStandardMaterial({ map: makeGinghamTexture(), roughness: 0.9 })
  );
  blanket.position.set(0, 0.008, -1.1);
  blanket.receiveShadow = true;
  scene.add(blanket);

  // Distant Rocky Mountains
  for (let i = 0; i < 20; i++) {
    const angle = (i / 20) * Math.PI * 2;
    const dist = 42 + (i % 3) * 4;
    const h = 13 + (i % 4) * 3.5;
    const r = 10 + (i % 3) * 2.5;
    const peak = new THREE.Mesh(
      new THREE.ConeGeometry(r, h, 7),
      new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0x67798c : 0x58697a, roughness: 0.9 })
    );
    peak.position.set(Math.cos(angle) * dist, h / 2 - 0.5, Math.sin(angle) * dist);
    scene.add(peak);

    const snow = new THREE.Mesh(
      new THREE.ConeGeometry(r * 0.34, h * 0.34, 7),
      new THREE.MeshStandardMaterial({ color: 0xf7fbff, roughness: 0.6 })
    );
    snow.position.set(Math.cos(angle) * dist, h * 0.83 - 0.5, Math.sin(angle) * dist);
    scene.add(snow);
  }

  // Ponderosa Pines
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x573720, roughness: 0.9 });
  const pineMat = new THREE.MeshStandardMaterial({ color: 0x2d5a36, roughness: 0.85 });
  for (let i = 0; i < 26; i++) {
    const angle = (i / 26) * Math.PI * 2 + 0.12;
    const dist = 14 + (i % 4) * 5;
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 1.7, 8), trunkMat);
    trunk.position.y = 0.85;
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.45, 2.7, 9), pineMat);
    c1.position.y = 2.5;
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.05, 2.2, 9), pineMat);
    c2.position.y = 3.8;
    tree.add(trunk, c1, c2);
    tree.position.set(Math.cos(angle) * dist, 0, Math.sin(angle) * dist);
    scene.add(tree);
  }

  // Colorado Wildflowers (Blue Columbine, Indian Paintbrush, Black-Eyed Susan)
  const flowerPalettes = [
    { petal: 0x5c85d6, center: 0xffffff },
    { petal: 0xe84a27, center: 0xffd166 },
    { petal: 0xffbe0b, center: 0x3d2314 },
    { petal: 0xb5838d, center: 0xfff1e6 }
  ];
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x3b6e26 });
  for (let i = 0; i < 210; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 1.45 + Math.random() * 14;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    if (Math.abs(x) < 1.05 && z > -1.85 && z < -0.35) continue;

    const pal = flowerPalettes[i % flowerPalettes.length];
    const h = 0.13 + Math.random() * 0.13;
    const fGroup = new THREE.Group();
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, h, 5), stemMat);
    stem.position.y = h / 2;
    const petals = new THREE.Mesh(
      new THREE.SphereGeometry(0.035, 8, 6),
      new THREE.MeshStandardMaterial({ color: pal.petal, roughness: 0.7 })
    );
    petals.scale.set(1.25, 0.42, 1.25);
    petals.position.y = h;
    const center = new THREE.Mesh(
      new THREE.SphereGeometry(0.015, 6, 6),
      new THREE.MeshStandardMaterial({ color: pal.center })
    );
    center.position.y = h + 0.008;
    fGroup.add(stem, petals, center);
    fGroup.position.set(x, 0, z);
    scene.add(fGroup);
  }

  // Interactive Toys & Treats
  const bunny = new THREE.Group();
  bunny.userData = { type: 'bunny', home: new THREE.Vector3(-0.38, 0.1, -1.05), vel: new THREE.Vector3(), grabbedBy: null };
  const bunnyBody = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 12), new THREE.MeshStandardMaterial({ color: 0xff9ecd, roughness: 0.8 }));
  bunnyBody.scale.set(1, 0.85, 1.25);
  bunnyBody.castShadow = true;
  const bunnyHead = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 12), new THREE.MeshStandardMaterial({ color: 0xffb3d9, roughness: 0.8 }));
  bunnyHead.position.set(0, 0.055, 0.085);
  const earGeo = new THREE.CylinderGeometry(0.014, 0.016, 0.1, 8);
  const earMat = new THREE.MeshStandardMaterial({ color: 0xffb3d9 });
  const bEarL = new THREE.Mesh(earGeo, earMat);
  bEarL.position.set(-0.022, 0.14, 0.075); bEarL.rotation.set(0.15, 0, 0.2);
  const bEarR = new THREE.Mesh(earGeo, earMat);
  bEarR.position.set(0.022, 0.14, 0.075); bEarR.rotation.set(0.15, 0, -0.2);
  bunny.add(bunnyBody, bunnyHead, bEarL, bEarR);
  bunny.position.copy(bunny.userData.home);
  scene.add(bunny);

  const tunaCan = new THREE.Group();
  tunaCan.userData = { type: 'tuna', home: new THREE.Vector3(0.05, 0.05, -1.1), vel: new THREE.Vector3(), grabbedBy: null };
  const canMetal = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.06, 18), new THREE.MeshStandardMaterial({ color: 0xc8d0d8, metalness: 0.65, roughness: 0.3 }));
  canMetal.castShadow = true;
  const canLabel = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.074, 0.038, 18), new THREE.MeshStandardMaterial({ color: 0x1d6fa5 }));
  const tunaTop = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.005, 16), new THREE.MeshStandardMaterial({ color: 0xe6957e, roughness: 0.6 }));
  tunaTop.position.y = 0.031;
  tunaCan.add(canMetal, canLabel, tunaTop);
  tunaCan.position.copy(tunaCan.userData.home);
  scene.add(tunaCan);

  const cheese = new THREE.Group();
  cheese.userData = { type: 'cheese', home: new THREE.Vector3(0.42, 0.05, -1.05), vel: new THREE.Vector3(), grabbedBy: null };
  const cheeseBlock = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.06, 0.095), new THREE.MeshStandardMaterial({ color: 0xffca28, roughness: 0.65 }));
  cheeseBlock.castShadow = true;
  cheese.add(cheeseBlock);
  cheese.position.copy(cheese.userData.home);
  scene.add(cheese);

  return { bunny, tunaCan, cheese, grabbables: [bunny, tunaCan, cheese] };
}
