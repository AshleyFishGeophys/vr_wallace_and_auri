export function updateWallace(wallace, dt, now, { playerPos, bunnyPos, tunaPos, state, applySitPose, lerpAngle }) {
  const spinElapsed = (now - state.wallaceSpinStart) / 650;
  const isSpinning = state.wallaceSpinStart > 0 && spinElapsed < 1;
  const isSitting = now < state.wallaceSitUntil;
  const isEatingTuna = now < state.wallaceTreatEnd;
  const chasingBunny = (now - state.activeToyTime) < 5500;

  // --- TUNA EATING ROUTINE ---
  if (isEatingTuna) {
    // Approach just behind/beside the tuna can so his nose reaches right into it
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
      // Face the tuna can, dip head down to munch, and wag tail vigorously!
      const faceCan = Math.atan2(tunaPos.x - wallace.root.position.x, tunaPos.z - wallace.root.position.z);
      wallace.root.rotation.y = lerpAngle(wallace.root.rotation.y, faceCan, 8 * dt);
      wallace.body.rotation.x += (0.18 - wallace.body.rotation.x) * 6 * dt;
      wallace.body.rotation.y *= 0.85;
      wallace.body.position.y = -0.02;
      wallace.legs.forEach((l) => (l.rotation.x *= 0.85));
      wallace.headPivot.rotation.x = 0.52 + Math.sin(now * 0.02) * 0.14; // Happy munching bob
      wallace.headPivot.rotation.z = Math.sin(now * 0.012) * 0.06;
      wallace.eyeL.scale.y = 0.55;
      wallace.eyeR.scale.y = 0.55;
    }
    // Vigorous happy tail wag the entire time!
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
