import * as THREE from 'three';

export function buildWallace() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // Raycastable invisible hitbox
  const hitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 10, 10),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  hitMesh.position.set(0, 0.28, 0);
  hitMesh.name = 'wallace-hitbox';
  root.add(hitMesh);

  const brownMat = new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.85 });
  const darkBrownMat = new THREE.MeshStandardMaterial({ color: 0x482614, roughness: 0.88 });
  const tanMat = new THREE.MeshStandardMaterial({ color: 0xd9a066, roughness: 0.85 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x18100a, roughness: 0.2 });

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.155, 18, 16), brownMat);
  torso.scale.set(0.88, 0.92, 1.45);
  torso.position.set(0, 0.25, 0);
  torso.castShadow = true;
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 14), tanMat);
  chest.scale.set(0.85, 0.95, 0.8);
  chest.position.set(0, 0.24, 0.16);
  body.add(torso, chest);

  const legGeo = new THREE.CylinderGeometry(0.03, 0.028, 0.21, 10);
  const pawGeo = new THREE.SphereGeometry(0.033, 10, 10);
  const legOffsets = [
    [-0.08, 0.11, 0.13],
    [0.08, 0.11, 0.13],
    [-0.08, 0.11, -0.14],
    [0.08, 0.11, -0.14]
  ];
  const legs = legOffsets.map(([x, y, z]) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y + 0.08, z);
    const leg = new THREE.Mesh(legGeo, brownMat);
    leg.position.y = -0.09;
    leg.castShadow = true;
    const paw = new THREE.Mesh(pawGeo, tanMat);
    paw.position.set(0, -0.18, 0.01);
    pivot.add(leg, paw);
    body.add(pivot);
    return pivot;
  });

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.37, 0.21);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.118, 18, 16), brownMat);
  skull.castShadow = true;
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.066, 14, 12), tanMat);
  muzzle.scale.set(0.95, 0.85, 1.1);
  muzzle.position.set(0, -0.03, 0.11);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.021, 10, 10), eyeMat);
  nose.position.set(0, -0.015, 0.175);

  const browL = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), tanMat);
  browL.position.set(-0.042, 0.046, 0.105);
  const browR = browL.clone();
  browR.position.x = 0.042;

  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 10), eyeMat);
  eyeL.position.set(-0.044, 0.02, 0.108);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.044;

  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const glintL = new THREE.Mesh(new THREE.SphereGeometry(0.005, 6, 6), glintMat);
  glintL.position.set(-0.04, 0.026, 0.123);
  const glintR = glintL.clone();
  glintR.position.x = 0.048;

  const earGeo = new THREE.SphereGeometry(0.055, 12, 12);
  const earL = new THREE.Mesh(earGeo, darkBrownMat);
  earL.scale.set(0.55, 1.85, 1.1);
  earL.position.set(-0.122, -0.05, -0.01);
  earL.rotation.z = 0.24;
  earL.castShadow = true;
  const earR = earL.clone();
  earR.position.x = 0.122;
  earR.rotation.z = -0.24;

  headPivot.add(skull, muzzle, nose, browL, browR, eyeL, eyeR, glintL, glintR, earL, earR);
  body.add(headPivot);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.29, -0.21);
  const tailShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.16, 8), brownMat);
  tailShaft.position.set(0, 0.06, -0.05);
  tailShaft.rotation.x = -0.7;
  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.027, 8, 8), tanMat);
  tailTip.position.set(0, 0.12, -0.1);
  tailPivot.add(tailShaft, tailTip);
  body.add(tailPivot);

  root.position.set(-0.55, 0, -1.65);
  return { root, body, headPivot, tailPivot, legs, eyeL, eyeR };
}

export function updateWallace(wallace, dt, now, { playerPos, bunnyPos, tunaPos, state, applySitPose, lerpAngle }) {
  const spinElapsed = (now - state.wallaceSpinStart) / 650;
  const isSpinning = state.wallaceSpinStart > 0 && spinElapsed < 1;
  const isSitting = now < state.wallaceSitUntil;
  const isEatingTuna = now < state.wallaceTreatEnd;
  const chasingBunny = (now - state.activeToyTime) < 5500;

  // --- TUNA EATING ROUTINE ---
  if (isEatingTuna) {
    const eatSpot = new THREE.Vector3(tunaPos.x - 0.16, 0, tunaPos.z - 0.24);
    const dir = eatSpot.sub(wallace.root.position);
    dir.y = 0;

    if (dir.length() > 0.12) {
      dir.normalize();
      wallace.root.position.addScaledVector(dir, 1.25 * dt);
      wallace.root.rotation.y = lerpAngle(wallace.root.rotation.y, Math.atan2(dir.x, dir.z), 7 * dt);
      wallace.body.rotation.set(0, 0, 0);
      const stride = Math.sin(now * 0.013) * 0.45;
      wallace.legs[0].rotation.x = stride;
      wallace.legs[3].rotation.x = stride;
      wallace.legs[1].rotation.x = -stride;
      wallace.legs[2].rotation.x = -stride;
      wallace.body.position.y = Math.abs(Math.sin(now * 0.013)) * 0.02;
      wallace.headPivot.rotation.x = 0.05;
    } else {
      const faceCan = Math.atan2(tunaPos.x - wallace.root.position.x, tunaPos.z - wallace.root.position.z);
      wallace.root.rotation.y = lerpAngle(wallace.root.rotation.y, faceCan, 8 * dt);
      wallace.body.rotation.x += (0.18 - wallace.body.rotation.x) * 6 * dt;
      wallace.body.rotation.y *= 0.85;
      wallace.body.position.y = -0.02;
      wallace.legs.forEach((l) => (l.rotation.x *= 0.85));
      wallace.headPivot.rotation.x = 0.52 + Math.sin(now * 0.02) * 0.14;
      wallace.headPivot.rotation.z = Math.sin(now * 0.012) * 0.06;
      wallace.eyeL.scale.y = 0.55;
      wallace.eyeR.scale.y = 0.55;
    }
    wallace.tailPivot.rotation.z = Math.sin(now * 0.025) * 0.72;
    return;
  }

  // --- NORMAL / BUNNY CHASE / PETTING ROUTINE ---
  const target = new THREE.Vector3(playerPos.x - 0.58, 0, playerPos.z - 1.65);
  if (chasingBunny && !isSitting) {
    target.set(bunnyPos.x - 0.4, 0, bunnyPos.z + 0.15);
  }

  const dir = target.sub(wallace.root.position);
  dir.y = 0;

  if (dir.length() > 0.15 && !isSitting && !isSpinning) {
    dir.normalize();
    wallace.root.position.addScaledVector(dir, 1.1 * dt);
    wallace.root.rotation.y = lerpAngle(wallace.root.rotation.y, Math.atan2(dir.x, dir.z), 6 * dt);
    wallace.body.rotation.y = 0;
    wallace.body.rotation.x = 0;
    const stride = Math.sin(now * 0.011) * 0.42;
    wallace.legs[0].rotation.x = stride;
    wallace.legs[3].rotation.x = stride;
    wallace.legs[1].rotation.x = -stride;
    wallace.legs[2].rotation.x = -stride;
    wallace.body.position.y = Math.abs(Math.sin(now * 0.011)) * 0.02;
    wallace.tailPivot.rotation.z = Math.sin(now * 0.008) * 0.38;
  } else {
    const lookAngle = Math.atan2(playerPos.x - wallace.root.position.x, playerPos.z - wallace.root.position.z);
    wallace.root.rotation.y = lerpAngle(wallace.root.rotation.y, lookAngle, 4 * dt);
    applySitPose(wallace, dt, now, isSpinning, spinElapsed, isSitting, 0.006);
  }

  wallace.headPivot.rotation.x = isSitting ? 0.12 : -0.25;
  if (!isSitting) wallace.headPivot.rotation.z = Math.sin(now * 0.0018) * 0.1;
}
