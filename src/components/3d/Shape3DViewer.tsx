import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export type ShapeKey =
  | 'lingkaran'
  | 'segitiga'
  | 'persegi'
  | 'persegi_panjang'
  | 'oval'
  | 'bintang'
  | 'hati';

interface Shape3DViewerProps {
  shape: ShapeKey;
  colorHex: string;
}

function createShapeMesh(shape: ShapeKey, colorHex: string): THREE.Mesh {
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.3,
    metalness: 0.12,
  });

  if (shape === 'lingkaran') {
    return new THREE.Mesh(new THREE.SphereGeometry(1.35, 32, 32), mat);
  }
  if (shape === 'segitiga') {
    const geo = new THREE.ConeGeometry(1.4, 2.2, 3);
    return new THREE.Mesh(geo, mat);
  }
  if (shape === 'persegi') {
    return new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.0, 2.0), mat);
  }
  if (shape === 'persegi_panjang') {
    return new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.5, 1.4), mat);
  }
  if (shape === 'oval') {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1.25, 32, 32), mat);
    mesh.scale.set(1.45, 0.92, 0.92);
    return mesh;
  }
  if (shape === 'bintang') {
    const starShape = new THREE.Shape();
    const outerR = 1.45;
    const innerR = 0.65;
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = -Math.sin(a) * r;
      if (i === 0) starShape.moveTo(x, y);
      else starShape.lineTo(x, y);
    }
    starShape.closePath();
    const geo = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.45,
      bevelEnabled: true,
      bevelThickness: 0.12,
      bevelSize: 0.1,
      bevelSegments: 3,
    });
    geo.center();
    return new THREE.Mesh(geo, mat);
  }

  // Hati
  const heartShape = new THREE.Shape();
  heartShape.moveTo(0, 0.4);
  heartShape.bezierCurveTo(0, 0.4, -0.2, 1.1, -0.85, 1.1);
  heartShape.bezierCurveTo(-1.5, 1.1, -1.5, 0.2, -1.5, 0.2);
  heartShape.bezierCurveTo(-1.5, -0.5, -0.8, -1.0, 0, -1.45);
  heartShape.bezierCurveTo(0.8, -1.0, 1.5, -0.5, 1.5, 0.2);
  heartShape.bezierCurveTo(1.5, 0.2, 1.5, 1.1, 0.85, 1.1);
  heartShape.bezierCurveTo(0.2, 1.1, 0, 0.4, 0, 0.4);
  const heartGeo = new THREE.ExtrudeGeometry(heartShape, {
    depth: 0.45,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.1,
    bevelSegments: 3,
  });
  heartGeo.center();
  return new THREE.Mesh(heartGeo, mat);
}

export const Shape3DViewer: React.FC<Shape3DViewerProps> = ({ shape, colorHex }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const meshRef = useRef<THREE.Mesh | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: !isSoftwareGl, alpha: true });
    } catch {
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth || 320, container.clientHeight || 260);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, (container.clientWidth || 320) / (container.clientHeight || 260), 0.1, 50);
    camera.position.set(0, 1.1, 4.6);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;

    const hemi = new THREE.HemisphereLight(0xffffff, 0xe2e8f0, 0.9);
    const key = new THREE.DirectionalLight(0xffffff, 1.3);
    key.position.set(4, 6, 5);
    scene.add(hemi, key);

    const mesh = createShapeMesh(shape, colorHex);
    meshRef.current = mesh;
    scene.add(mesh);

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.1);
      if (meshRef.current) {
        meshRef.current.rotation.y += dt * 0.85;
      }
      controls.update();
      renderer.render(scene, camera);
      if (isSoftwareGl) {
        frameId = window.setTimeout(tick, 90);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (meshRef.current) {
      scene.remove(meshRef.current);
      meshRef.current.geometry.dispose();
      (meshRef.current.material as THREE.Material).dispose();
    }
    const next = createShapeMesh(shape, colorHex);
    meshRef.current = next;
    scene.add(next);
  }, [shape, colorHex]);

  return (
    <div
      ref={mountRef}
      className="h-64 w-full cursor-grab active:cursor-grabbing rounded-3xl bg-gradient-to-b from-sky-50 to-white border border-sky-100"
      aria-label={`Model 3D bentuk ${shape}`}
    />
  );
};
