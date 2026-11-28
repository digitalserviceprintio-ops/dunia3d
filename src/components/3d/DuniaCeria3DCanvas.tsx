import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, Hand, PartyPopper, Smile, Sparkles } from 'lucide-react';
import type { LearningCategory } from '../../types';
import { createCeriMascot3D, updateCeriAnimation, type CeriAnimState } from './ceriBuilder';
import { buildFantasyIslandScene, type BuildingZone } from './islandBuilder';
import { soundEngine } from '../../lib/audio/soundEngine';

interface DuniaCeria3DCanvasProps {
  categories: LearningCategory[];
  onSelectCategory: (slug: string) => void;
}

const _vec2 = new THREE.Vector2();
const _camGoal = new THREE.Vector3();
const _targetGoal = new THREE.Vector3();

export const DuniaCeria3DCanvas: React.FC<DuniaCeria3DCanvasProps> = ({
  categories,
  onSelectCategory,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const onSelectRef = useRef(onSelectCategory);
  onSelectRef.current = onSelectCategory;

  const ceriStateRef = useRef<CeriAnimState>('wave');
  const focusZoneRef = useRef<BuildingZone | null>(null);
  const zonesRef = useRef<BuildingZone[]>([]);
  const resetCamFlagRef = useRef(false);

  const focusTimerRef = useRef<number | null>(null);

  const [ceriState, setCeriState] = useState<CeriAnimState>('wave');
  const [hoveredBuilding, setHoveredBuilding] = useState<{ slug: string; name: string; label: string } | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [dockOpen, setDockOpen] = useState(true);

  const triggerCeri = (next: CeriAnimState, speech?: string) => {
    setCeriState(next);
    ceriStateRef.current = next;
    soundEngine.playPop();
    if (speech) soundEngine.speak(speech);
  };

  const focusBuilding = (slug: string) => {
    const found = zonesRef.current.find((z) => z.slug === slug);
    if (!found) return;
    soundEngine.playPop();
    soundEngine.speak(`Ayo masuk ke ${found.buildingName} untuk belajar ${found.label}!`);
    focusZoneRef.current = found;
    if (focusTimerRef.current !== null) {
      window.clearTimeout(focusTimerRef.current);
    }
    focusTimerRef.current = window.setTimeout(() => {
      focusTimerRef.current = null;
      onSelectRef.current(slug);
    }, 650);
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Software WebGL guard
    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('Perangkat ini tidak mendukung WebGL 3D. Gunakan daftar kategori di bawah untuk belajar.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xbae6fd);
    scene.fog = new THREE.FogExp2(0xbae6fd, 0.012);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      48,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.1,
      160
    );
    camera.position.set(0, 12.5, 21.5);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 8;
    controls.maxDistance = 32;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI * 0.45;
    controls.target.set(0, 1.2, 0);

    // Three-point warm/cool lighting rig
    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x4ade80, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.5);
    keyLight.position.set(14, 24, 16);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -16;
    keyLight.shadow.camera.right = 16;
    keyLight.shadow.camera.top = 16;
    keyLight.shadow.camera.bottom = -16;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.55);
    rimLight.position.set(-14, 10, -14);
    scene.add(rimLight);

    // Build island & 10 buildings
    const island = buildFantasyIslandScene(scene);
    zonesRef.current = island.zones;

    // Build Mascot Ceri in the center plaza
    const ceri = createCeriMascot3D();
    ceri.group.position.set(0, 0.08, 0);
    ceri.group.scale.setScalar(1.25);
    scene.add(ceri.group);

    // Hitbox for Ceri
    const ceriHitbox = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.1, 3.2, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    ceriHitbox.position.y = 1.6;
    ceriHitbox.userData.isCeri = true;
    ceri.group.add(ceriHitbox);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const raycaster = new THREE.Raycaster();
    const clickables = [...island.clickableHitboxes, ceriHitbox];
    let pointerDownPos = { x: 0, y: 0 };
    let lastMoveRaycast = 0;
    let activeHoverSlug: string | null = null;

    const updateMouseNDC = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _vec2.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _vec2.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastMoveRaycast < 60) return;
      lastMoveRaycast = now;

      updateMouseNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(_vec2, camera);
      const hits = raycaster.intersectObjects(clickables, false);

      if (hits.length > 0) {
        const hit = hits[0].object;
        if (hit.userData.isCeri) {
          renderer.domElement.style.cursor = 'pointer';
          if (activeHoverSlug !== 'ceri') {
            activeHoverSlug = 'ceri';
            setHoveredBuilding({ slug: 'ceri', name: 'Maskot Ceri', label: 'Klik untuk menyapa Ceri!' });
          }
          return;
        }
        const slug = String(hit.userData.categorySlug || '');
        if (slug) {
          renderer.domElement.style.cursor = 'pointer';
          if (activeHoverSlug !== slug) {
            activeHoverSlug = slug;
            setHoveredBuilding({
              slug,
              name: String(hit.userData.buildingName || ''),
              label: String(hit.userData.label || ''),
            });
          }
          return;
        }
      }

      if (activeHoverSlug !== null) {
        activeHoverSlug = null;
        renderer.domElement.style.cursor = 'grab';
        setHoveredBuilding(null);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 10) return; // Was dragging camera, not clicking

      updateMouseNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(_vec2, camera);
      const hits = raycaster.intersectObjects(clickables, false);
      if (hits.length === 0) return;

      const hit = hits[0].object;
      if (hit.userData.isCeri) {
        triggerCeri('celebrate', 'Halo teman-teman! Yuk, kita belajar sambil bermain!');
        return;
      }
      const slug = String(hit.userData.categorySlug || '');
      if (slug) {
        focusBuilding(slug);
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('Tampilan 3D terhenti sementara. Memulihkan dunia...');
    };
    const onContextRestored = () => setWebglError(null);

    const onControlsStart = () => {
      focusZoneRef.current = null;
      resetCamFlagRef.current = false;
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);
    controls.addEventListener('start', onControlsStart);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext | null;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      updateCeriAnimation(ceri, ceriStateRef.current, elapsed);

      // Animate floating props & hover scale on buildings
      for (const zone of island.zones) {
        const isHovered = activeHoverSlug === zone.slug;
        const targetScale = isHovered ? 1.09 : 1.0;
        zone.group.scale.x = THREE.MathUtils.damp(zone.group.scale.x, targetScale, 8, delta);
        zone.group.scale.y = THREE.MathUtils.damp(zone.group.scale.y, targetScale, 8, delta);
        zone.group.scale.z = THREE.MathUtils.damp(zone.group.scale.z, targetScale, 8, delta);

        for (const part of zone.animatedParts) {
          part.rotation.y += delta * 1.4;
          part.position.y += Math.sin(elapsed * 2.5) * 0.002;
        }
      }

      // Gentle cloud drift
      island.clouds.forEach((cloud, idx) => {
        cloud.position.x += Math.sin(elapsed * 0.25 + idx) * 0.006;
      });
      island.sun.rotation.y = elapsed * 0.2;

      // Smooth camera transition to clicked building
      if (focusZoneRef.current) {
        const zPos = focusZoneRef.current.position;
        _camGoal.set(zPos.x * 0.55, 5.2, zPos.z * 0.55 + 4.5);
        _targetGoal.set(zPos.x, 1.5, zPos.z);
        camera.position.lerp(_camGoal, 1 - Math.exp(-5 * delta));
        controls.target.lerp(_targetGoal, 1 - Math.exp(-5 * delta));
      } else if (resetCamFlagRef.current) {
        _camGoal.set(0, 12.5, 21.5);
        _targetGoal.set(0, 1.2, 0);
        camera.position.lerp(_camGoal, 1 - Math.exp(-5 * delta));
        controls.target.lerp(_targetGoal, 1 - Math.exp(-5 * delta));
        if (camera.position.distanceTo(_camGoal) < 0.15) {
          resetCamFlagRef.current = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      if (focusTimerRef.current !== null) {
        window.clearTimeout(focusTimerRef.current);
      }
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  if (webglError) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-sky-50 p-6 text-center">
        <p className="font-display text-xl font-bold text-slate-800">{webglError}</p>
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-5 gap-3 max-w-4xl">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.slug)}
              className="rounded-2xl bg-white p-4 text-sm font-bold text-slate-800 shadow-sm border border-sky-200 hover:bg-sky-100"
            >
              {cat.building_name}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-sky-200 select-none">
      {/* Dedicated isolated WebGL canvas mount */}
      <div ref={mountRef} className="h-full w-full" />

      {/* Minimal Top-Center Hover Callout (never blocks 3D island) */}
      {hoveredBuilding && (
        <div className="pointer-events-none absolute top-4 left-1/2 z-10 -translate-x-1/2 rounded-2xl bg-slate-900/85 px-5 py-2.5 text-center text-white shadow-lg">
          <div className="font-display text-base font-bold">{hoveredBuilding.name}</div>
          <div className="text-xs text-sky-200">{hoveredBuilding.label}</div>
        </div>
      )}

      {/* Unified Collapsible Bottom Control Dock */}
      <div className="absolute bottom-4 left-1/2 z-20 w-[min(940px,95vw)] -translate-x-1/2 flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="mb-1.5 inline-flex items-center gap-1.5 rounded-t-2xl bg-white/95 px-4 py-1.5 text-xs font-bold text-slate-700 shadow-md border border-sky-200"
        >
          {dockOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
          {dockOpen ? 'Sembunyikan Kontrol' : 'Tampilkan Kontrol Dunia 3D'}
        </button>

        {dockOpen && (
          <div className="w-full rounded-3xl border border-sky-200 bg-white/95 p-3 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-bold text-slate-500 mr-1">Ceri:</span>
                <button
                  type="button"
                  onClick={() => triggerCeri('wave', 'Halo teman-teman! Yuk, kita belajar sambil bermain!')}
                  className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    ceriState === 'wave' ? 'bg-amber-400 text-slate-900' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <Hand className="h-3.5 w-3.5" /> Lambaikan
                </button>
                <button
                  type="button"
                  onClick={() => triggerCeri('happy', 'Wah, kamu hebat sekali!')}
                  className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    ceriState === 'happy' ? 'bg-emerald-400 text-slate-900' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <Smile className="h-3.5 w-3.5" /> Senang
                </button>
                <button
                  type="button"
                  onClick={() => triggerCeri('celebrate', 'Hore! Ayo kita rayakan keberhasilanmu!')}
                  className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    ceriState === 'celebrate' ? 'bg-pink-400 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <PartyPopper className="h-3.5 w-3.5" /> Rayakan
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  focusZoneRef.current = null;
                  resetCamFlagRef.current = true;
                  soundEngine.playPop();
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-sky-100 px-3 py-1.5 text-xs font-bold text-sky-800 hover:bg-sky-200 whitespace-nowrap shrink-0"
              >
                <Sparkles className="h-3.5 w-3.5" /> Reset Kamera
              </button>
            </div>

            {/* Quick-jump buildings strip */}
            <div className="mt-2.5 flex items-center gap-2 overflow-x-auto pb-1">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => focusBuilding(cat.slug)}
                  className="tactile-btn inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-sky-50 hover:border-sky-300 whitespace-nowrap shrink-0"
                >
                  <span
                    className="h-3 w-3 rounded-full shrink-0"
                    style={{ backgroundColor: cat.color_hex }}
                  />
                  {cat.building_name}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
