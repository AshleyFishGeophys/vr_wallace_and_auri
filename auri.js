import * as THREE from 'three';

export function buildAuri() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // Raycastable invisible hitbox
  const hitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 10, 10),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  hitMesh.position.set(0, 0.22, 0);
  hitMesh.name = 'auri-hitbox';
  root.add(hitMesh);

  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 });
  const creamWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf7f7fa, roughness: 0.92 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.15 });

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.125, 16, 14), whiteMat);
  torso.scale.set(0.95, 0.92, 1.32);
  torso.position.set(0, 0.19, 0);
  torso.castShadow = true;
  body.add(torso);

  const fluffOffsets = [
    [0.04, 0.21, 0.05, 0.09],
    [-0.04, 0.21, -0.04, 0.09],
    [0, 0.22, 0.1, 0.092],
    [0, 0.2, -0.1, 0.088]
  ];
  fluffOffsets.forEach(([x, y, z, r]) => {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 12), creamWhiteMat);
    puff.position.set(x, y, z);
    body.add(puff);
  });

  const legGeo = new THREE.CylinderGeometry(0.027, 0.025, 0.15, 10);
  const legOffsets = [
    [-0.065, 0.08, 0.1],
    [0.065, 0.08, 0.1],
    [-0.065, 0.08, -0.1],
    [0.065, 0.08, -0.1]
  ];
  const legs = legOffsets.map(([x, y, z]) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y + 0.06, z);
    const leg = new THREE.Mesh(legGeo, whiteMat);
    leg.position.y = -0.065;
    leg.castShadow = true;
    pivot.add(leg);
    body.add(pivot);
    return pivot;
  });

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.29, 0.15);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.102, 16, 14), whiteMat);
  skull.castShadow = true;
  const topFluff = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 12), whiteMat);
  topFluff.position.set(0, 0.036, 0.015);
  const cheekL = new THREE.Mesh(new THREE.SphereGeometry(0.054, 10, 10), creamWhiteMat);
  cheekL.position.set(-0.062, -0.015, 0.038);
  const cheekR = cheekL.clone(); cheekR.position.x = 0.062;

  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 10), whiteMat);
  muzzle.position.set(0, -0.02, 0.082);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), eyeMat);
  nose.position.set(0, -0.01, 0.122);

  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 10), eyeMat);
  eyeL.position.set(-0.035, 0.018, 0.092);
  const eyeR = eyeL.clone(); eyeR.position.x = 0.035;

  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const glintL = new THREE.Mesh(new THREE.SphereGeometry(0.005, 6, 6), glintMat);
  glintL.position.set(-0.031, 0.023, 0.105);
  const glintR = glintL.clone(); glintR.position.x = 0.039;

  const earGeo = new THREE.SphereGeometry(0.05, 10, 10);
  const earL = new THREE.Mesh(earGeo, creamWhiteMat);
  earL.scale.set(0.65, 1.45, 1.0);
  earL.position.set(-0.092, -0.022, 0.01);
  earL.rotation.z = 0.3;
  const earR = earL.clone();
  earR.position.x = 0.092;
  earR.rotation.z = -0.3;

  headPivot.add(skull, topFluff, cheekL, cheekR, muzzle, nose, eyeL, eyeR, glintL, glintR, earL, earR);
  body.add(headPivot);

  // Curly Arched White Maltese Plume Tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.24, -0.14);
  const curlPoints = [
    [0, 0.03, -0.02, 0.038],
    [0, 0.075, -0.035, 0.042],
    [0, 0.115, -0.01, 0.044],
    [0, 0.125, 0.03, 0.04],
    [0, 0.105, 0.06, 0.032]
  ];
  curlPoints.forEach(([x, y, z, r]) => {
    const tuft = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 10), whiteMat);
    tuft.position.set(x, y, z);
    tailPivot.add(tuft);
  });
  body.add(tailPivot);

  root.position.set(0.55, 0, -1.55);
  return { root, body, headPivot, tailPivot, legs, eyeL, eyeR };
}

export function updateAuri(auri, dt, now, { playerPos, bunnyPos, state, applySitPose }) {
  const spinElapsed = (now - state.auriSpinStart) / 600;
  const isSpinning = state.auriSpinStart > 0 && spinElapsed < 1;
  const isSitting = now < state.auriSitUntil;
  const chasingBunny = (now - state.activeToyTime) < 5500;

  if (chasingBunny && !isSitting) {
    state.auriState = 'chase';
  } else if (state.auriState === 'chase') {
    state.auriState = 'cuddle';
  }

  // Gentle occasional zoomie lap (calmed-down Maltese pep)
  if (state.auriState === 'cuddle' && !isSitting && !isSpinning && Math.random() < 0.0004) {
    state.auriState = 'zoomies';
    state.auriStateTimer = now + 3000;
  }
  if (state.auriState === 'zoomies' && now > state.auriStateTimer) {
    state.auriState = 'cuddle';
  }

  let target = new THREE.Vector3(playerPos.x + 0.48, 0, playerPos.z - 1.45);
  let speed = 1.3;

  if (state.auriState === 'zoomies' && !isSitting) {
    state.zoomieAngle += 1.8 * dt;
    target.set(
      playerPos.x + Math.sin(state.zoomieAngle) * 1.75,
      0,
      playerPos.z - 1.65 + Math.cos(state.zoomieAngle) * 0.75
    );
    speed = 1.9;
  } else if (state.auriState === 'chase' && !isSitting) {
    target.set(bunnyPos.x + 0.25, 0, bunnyPos.z + 0.15);
    speed = 2.15;
  }

  const dir = target.sub(auri.root.position);
  dir.y = 0;

  if (dir.length() > 0.14 && !isSitting && !isSpinning) {
    dir.normalize();
    auri.root.position.addScaledVector(dir, speed * dt);
    auri.root.rotation.y = Math.atan2(dir.x, dir.z);
    auri.body.rotation.y = 0;
    auri.body.rotation.x = 0;
    const stride = Math.sin(now * 0.013) * 0.48;
    auri.legs[0].rotation.x = stride;
    auri.legs[3].rotation.x = stride;
    auri.legs[1].rotation.x = -stride;
    auri.legs[2].rotation.x = -stride;
    auri.body.position.y = Math.abs(Math.sin(now * 0.013)) * 0.025;
    auri.tailPivot.rotation.z = Math.sin(now * 0.01) * 0.4;
  } else {
    const lookAngle = Math.atan2(playerPos.x - auri.root.position.x, playerPos.z - auri.root.position.z);
    auri.root.rotation.y += (lookAngle - auri.root.rotation.y) * 4 * dt;
    applySitPose(auri, dt, now, isSpinning, spinElapsed, isSitting, 0.0085);
  }

  auri.headPivot.rotation.x = isSitting ? 0.1 : -0.26;
  if (!isSitting) auri.headPivot.rotation.z = Math.sin(now * 0.003) * 0.11;
}
