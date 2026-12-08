import * as THREE from 'three';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { initAudio, playDogSound, playSqueak, playTreatChime } from './audio.js';
import { buildEnvironment } from './environment.js';
import { buildWallace, updateWallace } from './wallace.js';
import { buildAuri, updateAuri } from './auri.js';

// =========================================================================
// 1. SCENE, CAMERA, RENDERER & WEBXR SETUP
// =========================================================================
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x88ccf1);
scene.fog = new THREE.FogExp2(0x9bd4f5, 0.014);

const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.05, 120);
const rig = new THREE.Group();
camera.position.set(0, 1.45, 0);
rig.add(camera);
scene.add(rig);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.xr.enabled = true;
document.body.appendChild(renderer.domElement);
document.body.appendChild(VRButton.createButton(renderer));

const { bunny, tunaCan, cheese, grabbables } = buildEnvironment(scene);
const wallace = buildWallace();
const auri = buildAuri();
scene.add(wallace.root);
scene.add(auri.root);

// =========================================================================
// 2. HEARTS, STATE & INTERACTION ACTIONS
// =========================================================================
const hearts = [];
const lastHeartSpawn = { wallace: 0, auri: 0 };

function spawnHeart(ownerKey, worldPos, hexColor = '#ff4d6d') {
  const now = performance.now();
  if (now - lastHeartSpawn[ownerKey] < 450) return;
  const activeForOwner = hearts.filter((h) => h.owner === ownerKey);
  if (activeForOwner.length >= 2) return;
  lastHeartSpawn[ownerKey] = now;

  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  ctx.font = '82px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = hexColor;
  ctx.fillText('♥', 64, 68);

  const tex = new THREE.CanvasTexture(c);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
  const sprite = new THREE.Sprite(mat);
  sprite.position.set(
    worldPos.x + (Math.random() - 0.5) * 0.2,
    worldPos.y + 0.46,
    worldPos.z + (Math.random() - 0.5) * 0.12
  );
  sprite.scale.set(0.14, 0.14, 0.14);
  scene.add(sprite);
  hearts.push({ owner: ownerKey, sprite, life: 0, vx: (Math.random() - 0.5) * 0.16 });
}

const state = {
  wallaceHappyUntil: 0,
  wallaceSpinStart: 0,
  wallaceSitUntil: 0,
  wallaceTreatStart: 0,
  wallaceTreatEnd: 0,
  auriHappyUntil: 0,
  auriSpinStart: 0,
  auriSitUntil: 0,
  auriTreatStart: 0,
  auriTreatEnd: 0,
  auriState: 'cuddle',
  auriStateTimer: 0,
  zoomieAngle: 0,
  activeToyTime: -999999,
  sitting: false
};

function petWallace() {
  const now = performance.now();
  state.wallaceTreatEnd = 0;
  state.wallaceSpinStart = now;
  state.wallaceSitUntil = now + 5000;
  state.wallaceHappyUntil = now + 5000;
  spawnHeart('wallace', wallace.root.position, '#ff9f1c');
  playDogSound('wallacePet', 1000);
}

function petAuri() {
  const now = performance.now();
  state.auriTreatEnd = 0;
  state.auriState = 'cuddle';
  state.auriSpinStart = now;
  state.auriSitUntil = now + 5000;
  state.auriHappyUntil = now + 5000;
  spawnHeart('auri', auri.root.position, '#ff4d6d');
  playDogSound('auriPet', 1000);
}

function tossBunny() {
  playSqueak();
  playDogSound('auriBark', 250);
  setTimeout(() => playDogSound('auriBark', 200), 260);

  const angle = (Math.random() - 0.5) * 1.3;
  const dist = 2.4 + Math.random() * 1.4;
  bunny.position.set(0, 0.45, -1.0);
  bunny.userData.vel.set(Math.sin(angle) * dist, 3.8, -Math.cos(angle) * dist);
  state.activeToyTime = performance.now();
  state.auriState = 'chase';
  state.auriSitUntil = 0;
  state.wallaceSitUntil = 0;
  state.auriTreatEnd = 0;
  state.wallaceTreatEnd = 0;
  state.auriHappyUntil = performance.now() + 5000;
  state.wallaceHappyUntil = performance.now() + 4500;
}

function giveWallaceTuna() {
  playTreatChime();
  const now = performance.now();
  state.wallaceSitUntil = 0;
  state.wallaceSpinStart = 0;
  state.wallaceTreatStart = now;
  state.wallaceTreatEnd = now + 5500;
  state.wallaceHappyUntil = now + 5500;
  spawnHeart('wallace', wallace.root.position, '#ffb703');
}

function giveAuriCheese() {
  playTreatChime();
  const now = performance.now();
  state.auriSitUntil = 0;
  state.auriSpinStart = 0;
  state.auriState = 'cuddle';
  state.auriTreatStart = now;
  state.auriTreatEnd = now + 6000;
  state.auriHappyUntil = now + 6000;
  spawnHeart('auri', auri.root.position, '#ff4d6d');
  playDogSound('auriBark', 300);
}

function giveTreats() {
  giveWallaceTuna();
  giveAuriCheese();
}

// Desktop / Mobile UI Buttons
document.getElementById('btn-pet-wallace').addEventListener('click', petWallace);
document.getElementById('btn-pet-auri').addEventListener('click', petAuri);
document.getElementById('btn-toss-bunny').addEventListener('click', tossBunny);
document.getElementById('btn-treats').addEventListener('click', giveTreats);
document.getElementById('btn-sit').addEventListener('click', (e) => {
  state.sitting = !state.sitting;
  camera.position.y = state.sitting ? 0.55 : 1.45;
  e.target.textContent = state.sitting ? '🧍 Stand Back Up' : '🧺 Sit on Blanket (Eye-Level)';
});

// =========================================================================
// 3. DESKTOP / TOUCH CONTROLS & QUEST 3 CONTROLLERS
// =========================================================================
let yaw = 0, pitch = -0.18;
let isDragging = false, prevX = 0, prevY = 0, dragDist = 0;
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

function triggerHitObject(hits) {
  if (hits.length === 0) return;
  let obj = hits[0].object;
  while (obj) {
    if (obj === wallace.root) return petWallace();
    if (obj === auri.root) return petAuri();
    if (obj === bunny) return tossBunny();
    if (obj === tunaCan) return giveWallaceTuna();
    if (obj === cheese) return giveAuriCheese();
    obj = obj.parent;
  }
}

renderer.domElement.addEventListener('pointerdown', (e) => {
  initAudio();
  isDragging = true;
  prevX = e.clientX;
  prevY = e.clientY;
  dragDist = 0;
});

window.addEventListener('pointermove', (e) => {
  if (!isDragging || renderer.xr.isPresenting) return;
  const dx = e.clientX - prevX;
  const dy = e.clientY - prevY;
  dragDist += Math.hypot(dx, dy);
  prevX = e.clientX;
  prevY = e.clientY;
  yaw -= dx * 0.0045;
  pitch = Math.max(-1.1, Math.min(0.8, pitch - dy * 0.0045));
});

window.addEventListener('pointerup', (e) => {
  if (isDragging && dragDist < 12) {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    triggerHitObject(raycaster.intersectObjects([wallace.root, auri.root, bunny, tunaCan, cheese], true));
  }
  isDragging = false;
});

// Quest 3 VR Controllers with Visible Laser Pointer Lines
const tempMatrix = new THREE.Matrix4();
const controllers = [renderer.xr.getController(0), renderer.xr.getController(1)];
controllers.forEach((ctrl) => {
  const tip = new THREE.Mesh(
    new THREE.SphereGeometry(0.022, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 })
  );
  ctrl.add(tip);

  const lineGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0, -4)
  ]);
  const laser = new THREE.Line(
    lineGeo,
    new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 })
  );
  ctrl.add(laser);

  ctrl.userData = { held: null, prevPos: new THREE.Vector3(), vel: new THREE.Vector3() };

  ctrl.addEventListener('selectstart', () => {
    initAudio();
    const cPos = new THREE.Vector3();
    ctrl.getWorldPosition(cPos);

    for (const item of grabbables) {
      if (cPos.distanceTo(item.position) < 0.3) {
        ctrl.userData.held = item;
        item.userData.grabbedBy = ctrl;
        if (item.userData.type === 'bunny') {
          playSqueak();
          playDogSound('auriBark', 250);
        }
        return;
      }
    }

    tempMatrix.identity().extractRotation(ctrl.matrixWorld);
    raycaster.ray.origin.setFromMatrixPosition(ctrl.matrixWorld);
    raycaster.ray.direction.set(0, 0, -1).applyMatrix4(tempMatrix);
    triggerHitObject(raycaster.intersectObjects([wallace.root, auri.root, bunny, tunaCan, cheese], true));
  });

  ctrl.addEventListener('selectend', () => {
    const item = ctrl.userData.held;
    if (item) {
      item.userData.grabbedBy = null;
      item.userData.vel.copy(ctrl.userData.vel).multiplyScalar(1.35);
      if (item.userData.type === 'bunny') {
        state.activeToyTime = performance.now();
        state.auriState = 'chase';
      }
      ctrl.userData.held = null;
    }
  });

  rig.add(ctrl);
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// =========================================================================
// 4. SHARED HELPERS & MAIN LOOP
// =========================================================================
function lerpAngle(current, target, factor) {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * Math.min(1, factor);
}

function applySitPose(dog, dt, now, isSpinning, spinProgress, isSitting, baseTailSpeed) {
  if (isSpinning) {
    dog.body.rotation.y = spinProgress * Math.PI * 2;
    dog.body.position.y = Math.sin(spinProgress * Math.PI) * 0.045;
    dog.body.rotation.x *= 0.8;
    const trot = Math.sin(spinProgress * Math.PI * 6) * 0.35;
    dog.legs[0].rotation.x = trot;
    dog.legs[3].rotation.x = trot;
    dog.legs[1].rotation.x = -trot;
    dog.legs[2].rotation.x = -trot;
    dog.eyeL.scale.y = 1.0;
    dog.eyeR.scale.y = 1.0;
  } else if (isSitting) {
    dog.body.rotation.y *= 0.82;
    dog.body.rotation.x += (-0.34 - dog.body.rotation.x) * 6 * dt;
    dog.body.position.y += (-0.04 - dog.body.position.y) * 6 * dt;
    dog.legs[2].rotation.x += (-1.05 - dog.legs[2].rotation.x) * 6 * dt;
    dog.legs[3].rotation.x += (-1.05 - dog.legs[3].rotation.x) * 6 * dt;
    dog.legs[0].rotation.x += (0.28 - dog.legs[0].rotation.x) * 6 * dt;
    dog.legs[1].rotation.x += (0.28 - dog.legs[1].rotation.x) * 6 * dt;
    dog.headPivot.rotation.z = 0.24 + Math.sin(now * 0.005) * 0.1;
    dog.body.rotation.z = Math.sin(now * 0.006) * 0.055;
    dog.eyeL.scale.y = 0.35;
    dog.eyeR.scale.y = 0.35;
  } else {
    dog.body.rotation.y *= 0.82;
    dog.body.rotation.x *= 0.85;
    dog.body.rotation.z *= 0.85;
    dog.legs.forEach((l) => (l.rotation.x *= 0.85));
    dog.body.position.y = Math.sin(now * 0.003) * 0.004;
    dog.eyeL.scale.y = 1.0;
    dog.eyeR.scale.y = 1.0;
  }

  const wagSpeed = (isSpinning || isSitting) ? baseTailSpeed * 2.1 : baseTailSpeed;
  const wagAmp = (isSpinning || isSitting) ? 0.58 : 0.32;
  dog.tailPivot.rotation.z = Math.sin(now * wagSpeed) * wagAmp;
}

const clock = new THREE.Clock();

function animate() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const now = performance.now();

  if (!renderer.xr.isPresenting) {
    camera.rotation.order = 'YXZ';
    camera.rotation.y = yaw;
    camera.rotation.x = pitch;
  }

  const playerPos = new THREE.Vector3();
  camera.getWorldPosition(playerPos);

  // VR Controller Proximity Petting
  controllers.forEach((ctrl) => {
    const cPos = new THREE.Vector3();
    ctrl.getWorldPosition(cPos);
    if (cPos.lengthSq() > 0) {
      ctrl.userData.vel.subVectors(cPos, ctrl.userData.prevPos).divideScalar(dt || 0.016);
      ctrl.userData.prevPos.copy(cPos);

      if (!ctrl.userData.held) {
        if (cPos.distanceTo(wallace.root.position.clone().add(new THREE.Vector3(0, 0.28, 0))) < 0.38) {
          if (now > state.wallaceSitUntil - 500) petWallace();
        }
        if (cPos.distanceTo(auri.root.position.clone().add(new THREE.Vector3(0, 0.22, 0))) < 0.36) {
          if (now > state.auriSitUntil - 500) petAuri();
        }
      }
    }
  });

  // Toy & Treat Physics
  grabbables.forEach((item) => {
    if (item.userData.grabbedBy) {
      item.userData.grabbedBy.getWorldPosition(item.position);
    } else if (item.position.y > item.userData.home.y || item.userData.vel.lengthSq() > 0.002) {
      item.userData.vel.y -= 9.8 * dt;
      item.position.addScaledVector(item.userData.vel, dt);
      if (item.position.y <= item.userData.home.y) {
        item.position.y = item.userData.home.y;
        if (Math.abs(item.userData.vel.y) > 1.1) {
          item.userData.vel.y *= -0.35;
          item.userData.vel.x *= 0.55;
          item.userData.vel.z *= 0.55;
          if (item.userData.type === 'bunny') playSqueak();
        } else {
          item.userData.vel.set(0, 0, 0);
        }
      }
    }

    const isMovingOrHeld = item.userData.grabbedBy || item.userData.vel.lengthSq() > 0.01;
    if (isMovingOrHeld && item.userData.type === 'tuna' && item.position.distanceTo(wallace.root.position) < 0.45) {
      giveWallaceTuna();
      item.position.copy(item.userData.home);
      item.userData.vel.set(0, 0, 0);
      item.userData.grabbedBy = null;
    }
    if (isMovingOrHeld && item.userData.type === 'cheese' && item.position.distanceTo(auri.root.position) < 0.45) {
      giveAuriCheese();
      item.position.copy(item.userData.home);
      item.userData.vel.set(0, 0, 0);
      item.userData.grabbedBy = null;
    }
  });

  // Smooth, non-twitchy personal space separation between Wallace & Auri
  const betweenDogs = new THREE.Vector3().subVectors(auri.root.position, wallace.root.position);
  betweenDogs.y = 0;
  const dogDist = betweenDogs.length();
  if (dogDist < 0.65 && dogDist > 0.001) {
    const push = (0.65 - dogDist) * 2.8 * dt;
    betweenDogs.normalize().multiplyScalar(push);
    auri.root.position.add(betweenDogs);
    wallace.root.position.sub(betweenDogs);
  }

  // Update Dogs
  const ctx = {
    playerPos,
    bunnyPos: bunny.position,
    tunaPos: tunaCan.position,
    cheesePos: cheese.position,
    state,
    applySitPose,
    lerpAngle
  };
  updateWallace(wallace, dt, now, ctx);
  updateAuri(auri, dt, now, ctx);

  // Update Floating Hearts
  for (let i = hearts.length - 1; i >= 0; i--) {
    const h = hearts[i];
    h.life += dt * 2.2;
    h.sprite.position.y += 0.35 * dt;
    h.sprite.position.x += h.vx * dt;
    h.sprite.material.opacity = Math.max(0, 1 - h.life);
    if (h.life >= 1) {
      scene.remove(h.sprite);
      hearts.splice(i, 1);
    }
  }

  renderer.render(scene, camera);
}

renderer.setAnimationLoop(animate);
