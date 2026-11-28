import * as THREE from 'three';

export interface BuildingZone {
  slug: string;
  label: string;
  buildingName: string;
  colorHex: string;
  position: THREE.Vector3;
  group: THREE.Group;
  hitbox: THREE.Mesh;
  animatedParts: THREE.Object3D[];
}

export interface IslandSceneHandles {
  clickableHitboxes: THREE.Mesh[];
  zones: BuildingZone[];
  clouds: THREE.Group[];
  sun: THREE.Group;
}

interface BuildingSpec {
  slug: string;
  label: string;
  buildingName: string;
  colorHex: string;
  primaryColor: number;
  accentColor: number;
  angle: number;
  radius: number;
}

const BUILDING_SPECS: BuildingSpec[] = [
  { slug: 'colors', label: 'Mengenal Warna', buildingName: 'Rumah Warna', colorHex: '#FF6B6B', primaryColor: 0xff6b6b, accentColor: 0xfacc15, angle: 0, radius: 9.2 },
  { slug: 'counting', label: 'Berhitung', buildingName: 'Taman Angka', colorHex: '#38BDF8', primaryColor: 0x38bdf8, accentColor: 0xfb923c, angle: Math.PI * 0.2, radius: 9.4 },
  { slug: 'drawing', label: 'Menggambar', buildingName: 'Studio Seni', colorHex: '#F59E0B', primaryColor: 0xf59e0b, accentColor: 0xec4899, angle: Math.PI * 0.4, radius: 9.2 },
  { slug: 'shapes', label: 'Mengenal Bentuk', buildingName: 'Kebun Bentuk', colorHex: '#A855F7', primaryColor: 0xa855f7, accentColor: 0x4ade80, angle: Math.PI * 0.6, radius: 9.5 },
  { slug: 'alphabet', label: 'Huruf & Membaca', buildingName: 'Perpustakaan', colorHex: '#10B981', primaryColor: 0x10b981, accentColor: 0xfef08a, angle: Math.PI * 0.8, radius: 9.2 },
  { slug: 'animals', label: 'Hewan & Alam', buildingName: 'Kebun Binatang', colorHex: '#22C55E', primaryColor: 0x22c55e, accentColor: 0x854d0e, angle: Math.PI, radius: 9.4 },
  { slug: 'vehicles', label: 'Kendaraan & Profesi', buildingName: 'Kota Mini', colorHex: '#0EA5E9', primaryColor: 0x0ea5e9, accentColor: 0xef4444, angle: Math.PI * 1.2, radius: 9.2 },
  { slug: 'puzzle', label: 'Puzzle & Logika', buildingName: 'Taman Puzzle', colorHex: '#EC4899', primaryColor: 0xec4899, accentColor: 0x38bdf8, angle: Math.PI * 1.4, radius: 9.4 },
  { slug: 'health', label: 'Tubuh & Kesehatan', buildingName: 'Klinik Sehat', colorHex: '#14B8A6', primaryColor: 0xffffff, accentColor: 0xef4444, angle: Math.PI * 1.6, radius: 9.2 },
  { slug: 'music', label: 'Musik & Kreativitas', buildingName: 'Panggung Musik', colorHex: '#F97316', primaryColor: 0xf97316, accentColor: 0xfacc15, angle: Math.PI * 1.8, radius: 9.5 },
];

function makeSignTexture(title: string, colorHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(8, 8, 496, 144, 34);
  ctx.fill();

  ctx.lineWidth = 10;
  ctx.strokeStyle = colorHex;
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 42px Fredoka, Plus Jakarta Sans, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 82);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildCompositeBuilding(spec: BuildingSpec): { group: THREE.Group; hitbox: THREE.Mesh; animatedParts: THREE.Object3D[] } {
  const group = new THREE.Group();
  const animatedParts: THREE.Object3D[] = [];

  const wallMat = new THREE.MeshStandardMaterial({ color: spec.primaryColor, roughness: 0.6, metalness: 0.05 });
  const accentMat = new THREE.MeshStandardMaterial({ color: spec.accentColor, roughness: 0.35, metalness: 0.2 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.72, metalness: 0.02 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85, metalness: 0 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.15, metalness: 0.35 });

  // Base patio slab (grounded at y = 0)
  const patio = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.35, 0.25, 20), creamMat);
  patio.position.y = 0.125;
  patio.receiveShadow = true;
  group.add(patio);

  // Main building body (varies by theme)
  if (spec.slug === 'puzzle') {
    // Giant colorful Rubik cube pavilion
    const colors = [0xef4444, 0x3b82f6, 0xfacc15, 0x22c55e];
    for (let x = 0; x < 2; x++) {
      for (let y = 0; y < 2; y++) {
        for (let z = 0; z < 2; z++) {
          const cube = new THREE.Mesh(
            new THREE.BoxGeometry(0.92, 0.92, 0.92),
            new THREE.MeshStandardMaterial({ color: colors[(x + y + z) % colors.length], roughness: 0.45, metalness: 0.08 })
          );
          cube.position.set((x - 0.5) * 0.98, 0.72 + y * 0.98, (z - 0.5) * 0.98);
          cube.castShadow = true;
          group.add(cube);
        }
      }
    }
    const topper = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), accentMat);
    topper.position.y = 3.05;
    topper.castShadow = true;
    group.add(topper);
    animatedParts.push(topper);
  } else if (spec.slug === 'music') {
    // Open amphitheater stage
    const stageBase = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.9, 0.45, 24), wallMat);
    stageBase.position.y = 0.45;
    stageBase.castShadow = true;
    group.add(stageBase);

    const arch = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.2, 14, 32, Math.PI), accentMat);
    arch.position.set(0, 0.7, -0.35);
    arch.castShadow = true;
    group.add(arch);

    const noteOrb = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 16), glassMat);
    noteOrb.position.set(0, 2.3, -0.35);
    group.add(noteOrb);
    animatedParts.push(noteOrb);

    for (let i = -2; i <= 2; i++) {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.14, 0.65 - Math.abs(i) * 0.08),
        new THREE.MeshStandardMaterial({ color: [0xef4444, 0xf59e0b, 0x22c55e, 0x38bdf8, 0xa855f7][i + 2], roughness: 0.35 })
      );
      bar.position.set(i * 0.32, 0.76, 0.4);
      group.add(bar);
    }
  } else if (spec.slug === 'shapes') {
    // Geometric pavilion with rotating floating shapes
    const baseHall = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.65, 1.5, 6), creamMat);
    baseHall.position.y = 1.0;
    baseHall.castShadow = true;
    group.add(baseHall);

    const dome = new THREE.Mesh(new THREE.ConeGeometry(1.75, 1.35, 6), wallMat);
    dome.position.y = 2.4;
    dome.castShadow = true;
    group.add(dome);

    const floatingStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), accentMat);
    floatingStar.position.y = 3.55;
    group.add(floatingStar);
    animatedParts.push(floatingStar);
  } else {
    // Cozy 3D storybook cottage / pavilion with customized roof & props
    const bodyHeight = spec.slug === 'vehicles' ? 2.1 : 1.65;
    const houseBody = new THREE.Mesh(new THREE.BoxGeometry(2.3, bodyHeight, 2.0), creamMat);
    houseBody.position.y = 0.25 + bodyHeight / 2;
    houseBody.castShadow = true;
    houseBody.receiveShadow = true;
    group.add(houseBody);

    // Colorful corner trims
    const trim = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.22, 2.12), wallMat);
    trim.position.y = 0.25 + bodyHeight;
    group.add(trim);

    // Roof
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.95, 1.35, 4), wallMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 0.25 + bodyHeight + 0.72;
    roof.castShadow = true;
    group.add(roof);

    // Door
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.95, 0.12), woodMat);
    door.position.set(0, 0.72, 1.02);
    group.add(door);

    // Windows
    const winL = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.44, 0.12), glassMat);
    winL.position.set(-0.68, 1.2, 1.02);
    const winR = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.44, 0.12), glassMat);
    winR.position.set(0.68, 1.2, 1.02);
    group.add(winL, winR);

    // Theme-specific rooftop / side accent
    if (spec.slug === 'colors') {
      const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.8, 14), accentMat);
      chimney.position.set(0.65, 2.75, -0.35);
      group.add(chimney);
    } else if (spec.slug === 'drawing') {
      const brushHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 1.3, 12), accentMat);
      brushHandle.position.set(0, 3.3, 0);
      brushHandle.rotation.z = 0.22;
      group.add(brushHandle);
      animatedParts.push(brushHandle);
    } else if (spec.slug === 'counting') {
      const block = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 0.65), accentMat);
      block.position.set(0, 3.25, 0);
      group.add(block);
      animatedParts.push(block);
    } else if (spec.slug === 'health') {
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.22, 0.16), accentMat);
      crossH.position.set(0, 1.65, 1.05);
      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.7, 0.16), accentMat);
      crossV.position.set(0, 1.65, 1.05);
      group.add(crossH, crossV);
    } else if (spec.slug === 'alphabet') {
      const book1 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 0.8), accentMat);
      book1.position.set(0, 2.95, 0);
      const book2 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.22, 0.7), glassMat);
      book2.position.set(0, 3.18, 0);
      group.add(book1, book2);
    } else if (spec.slug === 'animals') {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.0, 10), woodMat);
      trunk.position.set(1.45, 0.7, 0.5);
      const leaves = new THREE.Mesh(new THREE.SphereGeometry(0.65, 14, 14), wallMat);
      leaves.position.set(1.45, 1.5, 0.5);
      group.add(trunk, leaves);
    } else if (spec.slug === 'vehicles') {
      const carBody = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.42, 0.55), accentMat);
      carBody.position.set(1.45, 0.46, 0.8);
      group.add(carBody);
      animatedParts.push(carBody);
    }
  }

  // Floating sign board facing outward
  const signTex = makeSignTexture(spec.buildingName, spec.colorHex);
  const signMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.5, 0.78),
    new THREE.MeshBasicMaterial({ map: signTex, transparent: true })
  );
  signMesh.position.set(0, 3.95, 0);
  group.add(signMesh);

  // Invisible proxy hitbox for reliable raycasting
  const hitbox = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 4.2, 3.4),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitbox.position.y = 2.1;
  hitbox.userData.categorySlug = spec.slug;
  hitbox.userData.buildingName = spec.buildingName;
  hitbox.userData.label = spec.label;
  group.add(hitbox);

  return { group, hitbox, animatedParts };
}

export function buildFantasyIslandScene(scene: THREE.Scene): IslandSceneHandles {
  // Lagoon water plane
  const lagoon = new THREE.Mesh(
    new THREE.CircleGeometry(46, 48),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.22, metalness: 0.15 })
  );
  lagoon.rotation.x = -Math.PI / 2;
  lagoon.position.y = -0.55;
  lagoon.receiveShadow = true;
  scene.add(lagoon);

  // Sandy beach ring
  const beach = new THREE.Mesh(
    new THREE.CylinderGeometry(14.5, 15.6, 0.65, 48),
    new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.9, metalness: 0 })
  );
  beach.position.y = -0.32;
  beach.receiveShadow = true;
  scene.add(beach);

  // Main grassy island plateau (top at y = 0)
  const grassIsland = new THREE.Mesh(
    new THREE.CylinderGeometry(13.2, 13.8, 0.6, 48),
    new THREE.MeshStandardMaterial({ color: 0x86efac, roughness: 0.85, metalness: 0 })
  );
  grassIsland.position.y = -0.3;
  grassIsland.receiveShadow = true;
  scene.add(grassIsland);

  // Central cobblestone plaza (slightly raised to avoid Z-fighting)
  const plaza = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 3.4, 0.08, 32),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.78, metalness: 0.02 })
  );
  plaza.position.y = 0.04;
  plaza.receiveShadow = true;
  scene.add(plaza);

  // Rainbow Arch spanning over the northern path
  const rainbowColors = [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x38bdf8, 0xa855f7];
  rainbowColors.forEach((col, i) => {
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(4.8 - i * 0.24, 0.14, 10, 42, Math.PI),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.4, metalness: 0.1 })
    );
    arc.position.set(0, 0, -5.8);
    scene.add(arc);
  });

  // Procedural decorative pine trees around outer ring (InstancedMesh for high Android FPS)
  const treeCount = 16;
  const trunkInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.18, 0.25, 1.1, 8),
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.9 }),
    treeCount
  );
  const foliageInst = new THREE.InstancedMesh(
    new THREE.ConeGeometry(0.88, 1.9, 10),
    new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.75 }),
    treeCount
  );
  const dummy = new THREE.Object3D();
  for (let i = 0; i < treeCount; i++) {
    const theta = (i / treeCount) * Math.PI * 2 + 0.11;
    const rad = 11.7 + (i % 2) * 0.7;
    const scale = 0.85 + (i % 3) * 0.15;
    dummy.position.set(Math.cos(theta) * rad, 0.55 * scale, Math.sin(theta) * rad);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.y = 1.65 * scale;
    dummy.updateMatrix();
    foliageInst.setMatrixAt(i, dummy.matrix);
    foliageInst.setColorAt(i, new THREE.Color(i % 2 === 0 ? 0x22c55e : 0x4ade80));
  }
  trunkInst.instanceMatrix.needsUpdate = true;
  foliageInst.instanceMatrix.needsUpdate = true;
  if (foliageInst.instanceColor) foliageInst.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  foliageInst.computeBoundingSphere();
  foliageInst.castShadow = true;
  scene.add(trunkInst, foliageInst);

  // Build 10 interactive buildings
  const zones: BuildingZone[] = [];
  const clickableHitboxes: THREE.Mesh[] = [];

  for (const spec of BUILDING_SPECS) {
    const pos = new THREE.Vector3(Math.cos(spec.angle) * spec.radius, 0, Math.sin(spec.angle) * spec.radius);
    const { group, hitbox, animatedParts } = buildCompositeBuilding(spec);
    group.position.copy(pos);
    // Face center plaza
    group.lookAt(0, 0, 0);
    scene.add(group);
    clickableHitboxes.push(hitbox);
    zones.push({
      slug: spec.slug,
      label: spec.label,
      buildingName: spec.buildingName,
      colorHex: spec.colorHex,
      position: pos,
      group,
      hitbox,
      animatedParts,
    });
  }

  // Fluffy floating clouds
  const clouds: THREE.Group[] = [];
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 });
  const cloudCoords = [
    [-14, 11, -12],
    [15, 12.5, -10],
    [-12, 10.5, 13],
    [13, 11.5, 12],
  ];
  for (const [cx, cy, cz] of cloudCoords) {
    const cloud = new THREE.Group();
    const p1 = new THREE.Mesh(new THREE.SphereGeometry(1.4, 14, 14), cloudMat);
    const p2 = new THREE.Mesh(new THREE.SphereGeometry(1.05, 14, 14), cloudMat);
    p2.position.set(1.2, -0.2, 0.2);
    const p3 = new THREE.Mesh(new THREE.SphereGeometry(1.0, 14, 14), cloudMat);
    p3.position.set(-1.15, -0.25, -0.1);
    cloud.add(p1, p2, p3);
    cloud.position.set(cx, cy, cz);
    scene.add(cloud);
    clouds.push(cloud);
  }

  // Smiling Golden Sun
  const sun = new THREE.Group();
  const sunBody = new THREE.Mesh(
    new THREE.SphereGeometry(2.2, 24, 24),
    new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xfacc15,
      emissiveIntensity: 0.5,
      roughness: 0.4,
    })
  );
  sun.add(sunBody);
  sun.position.set(-18, 17, -20);
  scene.add(sun);

  return { clickableHitboxes, zones, clouds, sun };
}
