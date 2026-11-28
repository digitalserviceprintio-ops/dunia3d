import * as THREE from 'three';

export type CeriAnimState = 'idle' | 'wave' | 'happy' | 'celebrate';

export interface CeriRig {
  group: THREE.Group;
  head: THREE.Group;
  rightArm: THREE.Group;
  leftArm: THREE.Group;
  body: THREE.Group;
}

export function createCeriMascot3D(): CeriRig {
  const group = new THREE.Group();
  group.name = 'mascot-ceri';

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffd7ba, roughness: 0.65, metalness: 0.02 });
  const overallsMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.55, metalness: 0.05 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, metalness: 0.02 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45, metalness: 0.08 });
  const strapMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5, metalness: 0.05 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.18, metalness: 0.1 });
  const cheekMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.75, metalness: 0 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.4, metalness: 0.1 });
  const starMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef08a,
    emissiveIntensity: 0.25,
    roughness: 0.3,
    metalness: 0.2,
  });

  // Ground shadow disc
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.95, 24),
    new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.18, depthWrite: false })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.02;
  group.add(shadowDisc);

  const body = new THREE.Group();
  group.add(body);

  // Shoes (bottom-center grounded)
  const leftShoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.18, 6, 12), shoeMat);
  leftShoe.rotation.x = Math.PI / 2;
  leftShoe.position.set(-0.28, 0.22, 0.08);
  leftShoe.castShadow = true;
  body.add(leftShoe);

  const rightShoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.18, 6, 12), shoeMat);
  rightShoe.rotation.x = Math.PI / 2;
  rightShoe.position.set(0.28, 0.22, 0.08);
  rightShoe.castShadow = true;
  body.add(rightShoe);

  // Torso overalls + upper shirt
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.56, 0.9, 20), overallsMat);
  torso.position.y = 0.85;
  torso.castShadow = true;
  body.add(torso);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.47, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), shirtMat);
  chest.position.y = 1.12;
  chest.castShadow = true;
  body.add(chest);

  // Orange buttons on overalls
  const btnGeo = new THREE.SphereGeometry(0.08, 12, 12);
  const btnL = new THREE.Mesh(btnGeo, strapMat);
  btnL.position.set(-0.2, 1.15, 0.44);
  const btnR = new THREE.Mesh(btnGeo, strapMat);
  btnR.position.set(0.2, 1.15, 0.44);
  body.add(btnL, btnR);

  // Arms
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.56, 1.24, 0);
  const leftSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.34, 6, 12), shirtMat);
  leftSleeve.position.y = -0.22;
  leftSleeve.rotation.z = 0.25;
  leftSleeve.castShadow = true;
  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 14), skinMat);
  leftHand.position.set(-0.08, -0.45, 0);
  leftArm.add(leftSleeve, leftHand);
  body.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.56, 1.24, 0);
  const rightSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.34, 6, 12), shirtMat);
  rightSleeve.position.y = -0.22;
  rightSleeve.rotation.z = -0.25;
  rightSleeve.castShadow = true;
  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 14), skinMat);
  rightHand.position.set(0.08, -0.45, 0);
  rightArm.add(rightSleeve, rightHand);
  body.add(rightArm);

  // Head
  const head = new THREE.Group();
  head.position.set(0, 1.88, 0);
  body.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.58, 24, 24), skinMat);
  skull.castShadow = true;
  head.add(skull);

  // Ears
  const earGeo = new THREE.SphereGeometry(0.15, 14, 14);
  const earL = new THREE.Mesh(earGeo, skinMat);
  earL.position.set(-0.56, -0.02, 0);
  const earR = new THREE.Mesh(earGeo, skinMat);
  earR.position.set(0.56, -0.02, 0);
  head.add(earL, earR);

  // Eyes + sparkle
  const eyeGeo = new THREE.SphereGeometry(0.11, 16, 16);
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.2, 0.05, 0.51);
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
  eyeR.position.set(0.2, 0.05, 0.51);
  const pupilGeo = new THREE.SphereGeometry(0.04, 10, 10);
  const pupilL = new THREE.Mesh(pupilGeo, shirtMat);
  pupilL.position.set(-0.17, 0.09, 0.59);
  const pupilR = new THREE.Mesh(pupilGeo, shirtMat);
  pupilR.position.set(0.23, 0.09, 0.59);
  head.add(eyeL, eyeR, pupilL, pupilR);

  // Rosy cheeks
  const cheekGeo = new THREE.SphereGeometry(0.09, 12, 12);
  const cheekL = new THREE.Mesh(cheekGeo, cheekMat);
  cheekL.scale.set(1.2, 0.8, 0.5);
  cheekL.position.set(-0.34, -0.1, 0.45);
  const cheekR = new THREE.Mesh(cheekGeo, cheekMat);
  cheekR.scale.set(1.2, 0.8, 0.5);
  cheekR.position.set(0.34, -0.1, 0.45);
  head.add(cheekL, cheekR);

  // Smile
  const smileCurve = new THREE.TorusGeometry(0.14, 0.032, 10, 20, Math.PI);
  const smile = new THREE.Mesh(smileCurve, eyeMat);
  smile.rotation.z = Math.PI;
  smile.position.set(0, -0.12, 0.53);
  head.add(smile);

  // Explorer Cap + Star emblem
  const capDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.61, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.52),
    capMat
  );
  capDome.position.y = 0.09;
  capDome.rotation.x = -0.18;
  capDome.castShadow = true;
  head.add(capDome);

  const capVisor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.58, 0.08, 20, 1, false, -Math.PI * 0.35, Math.PI * 0.7),
    capMat
  );
  capVisor.position.set(0, 0.14, 0.2);
  capVisor.rotation.x = 0.12;
  head.add(capVisor);

  const starEmblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), starMat);
  starEmblem.scale.set(1, 1, 0.4);
  starEmblem.position.set(0, 0.42, 0.52);
  head.add(starEmblem);

  return { group, head, rightArm, leftArm, body };
}

export function updateCeriAnimation(rig: CeriRig, state: CeriAnimState, elapsed: number) {
  if (state === 'celebrate') {
    rig.body.position.y = Math.abs(Math.sin(elapsed * 6.5)) * 0.55;
    rig.body.rotation.y = Math.sin(elapsed * 3.5) * 0.35;
    rig.rightArm.rotation.z = 2.4 + Math.sin(elapsed * 10) * 0.35;
    rig.leftArm.rotation.z = -2.4 - Math.sin(elapsed * 10) * 0.35;
    rig.head.rotation.z = Math.sin(elapsed * 6) * 0.12;
  } else if (state === 'happy') {
    rig.body.position.y = Math.abs(Math.sin(elapsed * 4.5)) * 0.25;
    rig.body.rotation.y = Math.sin(elapsed * 2) * 0.18;
    rig.rightArm.rotation.z = 1.8 + Math.sin(elapsed * 6) * 0.2;
    rig.leftArm.rotation.z = -1.8 - Math.sin(elapsed * 6) * 0.2;
    rig.head.rotation.z = Math.sin(elapsed * 4) * 0.08;
  } else if (state === 'wave') {
    rig.body.position.y = Math.sin(elapsed * 2.5) * 0.06;
    rig.body.rotation.y = 0;
    rig.rightArm.rotation.z = 2.25 + Math.sin(elapsed * 7.5) * 0.42;
    rig.leftArm.rotation.z = -0.15;
    rig.head.rotation.z = Math.sin(elapsed * 3) * 0.08;
  } else {
    rig.body.position.y = Math.sin(elapsed * 2.1) * 0.05;
    rig.body.rotation.y = Math.sin(elapsed * 0.8) * 0.12;
    rig.rightArm.rotation.z = 0.15 + Math.sin(elapsed * 2.1) * 0.08;
    rig.leftArm.rotation.z = -0.15 - Math.sin(elapsed * 2.1) * 0.08;
    rig.head.rotation.z = Math.sin(elapsed * 1.4) * 0.04;
  }
}
