export function updateAuri(auri, dt, now, { playerPos, bunnyPos, cheesePos, state, applySitPose, lerpAngle }) {
  const spinElapsed = (now - state.auriSpinStart) / 600;
  const isSpinning = state.auriSpinStart > 0 && spinElapsed < 1;
  const isSitting = now < state.auriSitUntil;
  const isDoingCheese = now < state.auriTreatEnd;
  const chasingBunny = (now - state.activeToyTime) < 5500;

  // --- CHEESE ROUTINE: BARK, HOP & SPIN -> THEN EAT CHEESE ---
  if (isDoingCheese) {
    const cheeseSpot = new THREE.Vector3(cheesePos.x + 0.12, 0, cheesePos.z - 0.28);
    const dir = cheeseSpot.sub(auri.root.position);
    dir.y = 0;

    const elapsed = now - state.auriTreatStart;

    if (dir.length() > 0.14 && elapsed < 1200) {
      // Trot right up to the cheese
      dir.normalize();
      auri.root.position.addScaledVector(dir, 1.65 * dt);
      auri.root.rotation.y = lerpAngle(auri.root.rotation.y, Math.atan2(dir.x, dir.z), 8 * dt);
      auri.body.rotation.set(0, 0, 0);
      const stride = Math.sin(now * 0.015) * 0.5;
      auri.legs[0].rotation.x = stride;
      auri.legs[3].rotation.x = stride;
      auri.legs[1].rotation.x = -stride;
      auri.legs[2].rotation.x = -stride;
      auri.body.position.y = Math.abs(Math.sin(now * 0.015)) * 0.03;
    } else if (elapsed < 3800) {
      // PHASE 1: Excited barking head-bobs, hops & spins!
      const faceCheese = Math.atan2(cheesePos.x - auri.root.position.x, cheesePos.z - auri.root.position.z);
      auri.root.rotation.y = lerpAngle(auri.root.rotation.y, faceCheese, 6 * dt);

      // Hop up and down a few times
      const hop = Math.abs(Math.sin(elapsed * 0.0085));
      auri.body.position.y = hop * 0.11;
      auri.body.rotation.x = -hop * 0.16;

      // Spin around during two burst windows (1.5s–2.1s and 2.8s–3.4s)
      if (elapsed > 1500 && elapsed < 2100) {
        auri.body.rotation.y = ((elapsed - 1500) / 600) * Math.PI * 2;
      } else if (elapsed > 2800 && elapsed < 3400) {
        auri.body.rotation.y = -((elapsed - 2800) / 600) * Math.PI * 2;
      } else {
        auri.body.rotation.y *= 0.8;
      }

      // Barking head-tilt snap
      const barkPulse = Math.pow(Math.abs(Math.sin(elapsed * 0.012)), 3);
      auri.headPivot.rotation.x = -0.28 - barkPulse * 0.3;
      auri.headPivot.rotation.z = Math.sin(elapsed * 0.015) * 0.15;
      auri.legs[0].rotation.x = -hop * 0.45;
      auri.legs[1].rotation.x = -hop * 0.45;
      auri.legs[2].rotation.x = hop * 0.35;
      auri.legs[3].rotation.x = hop * 0.35;
      auri.eyeL.scale.y = 1.0;
      auri.eyeR.scale.y = 1.0;
    } else {
      // PHASE 2: Finally settles in and eats the cheese!
      const faceCheese = Math.atan2(cheesePos.x - auri.root.position.x, cheesePos.z - auri.root.position.z);
      auri.root.rotation.y = lerpAngle(auri.root.rotation.y, faceCheese, 8 * dt);
      auri.body.rotation.y *= 0.8;
      auri.body.rotation.x += (0.16 - auri.body.rotation.x) * 6 * dt;
      auri.body.position.y = -0.015;
      auri.legs.forEach((l) => (l.rotation.x *= 0.85));
      auri.headPivot.rotation.x = 0.48 + Math.sin(now * 0.022) * 0.13;
      auri.headPivot.rotation.z = 0;
      auri.eyeL.scale.y = 0.55;
      auri.eyeR.scale.y = 0.55;
    }

    auri.tailPivot.rotation.z = Math.sin(now * 0.022) * 0.65;
    return;
  }

  // --- NORMAL / BUNNY CHASE / PETTING ROUTINE ---
  if (chasingBunny && !isSitting) {
    state.auriState = 'chase';
  } else if (state.auriState === 'chase') {
    state.auriState = 'cuddle';
  }

  if (state.auriState === 'cuddle' && !isSitting && !isSpinning && Math.random() < 0.0004) {
    state.auriState = 'zoomies';
    state.auriStateTimer = now + 3000;
  }
  if (state.auriState === 'zoomies' && now > state.auriStateTimer) {
    state.auriState = 'cuddle';
  }

  let target = new THREE.Vector3(playerPos.x + 0.55, 0, playerPos.z - 1.55);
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
    target.set(bunnyPos.x + 0.35, 0, bunnyPos.z + 0.15);
    speed = 2.15;
  }

  const dir = target.sub(auri.root.position);
  dir.y = 0;

  if (dir.length() > 0.15 && !isSitting && !isSpinning) {
    dir.normalize();
    auri.root.position.addScaledVector(dir, speed * dt);
    auri.root.rotation.y = lerpAngle(auri.root.rotation.y, Math.atan2(dir.x, dir.z), 7 * dt);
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
    auri.root.rotation.y = lerpAngle(auri.root.rotation.y, lookAngle, 5 * dt);
    applySitPose(auri, dt, now, isSpinning, spinElapsed, isSitting, 0.0085);
  }

  auri.headPivot.rotation.x = isSitting ? 0.1 : -0.26;
  if (!isSitting) auri.headPivot.rotation.z = Math.sin(now * 0.003) * 0.11;
}
