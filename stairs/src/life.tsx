// Everything alive on the stairs: the walker and the cat (sculpted in sculpt/*.py) and the plants.
import { useFrame, useLoader } from '@react-three/fiber';
import { useMemo, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { unpack } from './unpack';
import { BEFORE, RISE, RUN, dice, type Path } from './path';
import type { View } from './view';

const clay = (rim: string) => {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.uniforms.rim = { value: new THREE.Color(rim) };
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 rim;')
      .replace('#include <opaque_fragment>', 'float edge = pow(1.0 - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0), 3.2);\noutgoingLight += rim * edge * (0.25 + 0.75 * clamp(normalize(vNormal).y * 0.7 + 0.5, 0.0, 1.0));\n#include <opaque_fragment>');
  };
  return m;
};

function useFigure(file: string, rim: string) {
  const gltf = useLoader(GLTFLoader, file, unpack);
  return useMemo(() => {
    const bones: Record<string, THREE.Object3D> = {}, mat = clay(rim);
    gltf.scene.traverse((o) => {
      bones[o.name] = o;
      if ((o as THREE.Mesh).isMesh) { const m = o as THREE.Mesh; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.material = mat; }
    });
    return { scene: gltf.scene, bones };
  }, [gltf, rim]);
}

/** two bones reaching for a point in front of the body; returns how far each swings forward */
function reach(f: number, u: number, a: number, b: number, bend: 1 | -1): [number, number] {
  const d = Math.min(Math.hypot(f, u), (a + b) * 0.999), base = Math.atan2(f, -u);
  const p = Math.acos(THREE.MathUtils.clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), q = Math.acos(THREE.MathUtils.clamp((b * b + d * d - a * a) / (2 * b * d), -1, 1));
  return [base + bend * p, base - bend * q];
}

const SIZE = 1.02, HIP = 0.915, THIGH = 0.42, SHIN = 0.403;

export function Walker({ path, days, clean, view, base }: { path: Path; days: number; clean: boolean; view: RefObject<View>; base: string }) {
  const { scene, bones: b } = useFigure(`${base}walker.glb`, '#ffcf9e');
  const st = useRef({ sit: 0, hop: 0, was: clean, air: 0, at: { x: 0, y: 0, z: 0 } });
  const seat = useMemo(() => {
    // sitting on the front of a step, feet on the step below
    const hip = 0.1, foot: [number, number] = [0.5, -(RISE / SIZE) - hip + 0.092], [thigh, shin] = reach(foot[0], foot[1], THIGH, SHIN, 1);
    const knee: [number, number] = [Math.sin(thigh) * THIGH, -Math.cos(thigh) * THIGH], lean = 0.13;
    const hand: [number, number] = [knee[0] - 0.03, knee[1] + 0.1 - (1.355 - HIP)], [arm, fore] = reach(hand[0], hand[1], 0.255, 0.24, -1);
    return { hip, thigh, shin, arm, fore, lean };
  }, []);
  useFrame(({ clock }, dt) => {
    const v = view.current!, o = st.current, t = clock.elapsedTime, mix = THREE.MathUtils.lerp;
    const s = v.intro ? Math.min(v.s, days) : days, walking = v.intro && v.s < days - 0.04;
    path.at(s, o.at);
    if (clean && !o.was) o.hop = 1;
    o.was = clean; o.hop = Math.max(0, o.hop - dt * 1.3);
    o.sit += ((v.rest ? 1 : 0) - o.sit) * Math.min(1, dt * 4);
    const k = o.sit, up = 1 - k, hop = Math.abs(Math.sin(o.hop * Math.PI * 2)) * o.hop * 0.42, joy = o.hop > 0 ? Math.sin(o.hop * Math.PI) : 0;
    o.air += ((v.breath === null ? Math.sin(t * 1.5) : v.breath * 2 - 1) - o.air) * Math.min(1, dt * 6);
    const air = o.air, stride = walking ? Math.sin(o.at.z * 2.1) : 0;
    scene.position.set(o.at.x + 0.1, o.at.y + hop - k * (HIP - seat.hip) * SIZE, o.at.z + 0.02 + k * (RUN / 2 - 0.26));
    scene.rotation.y = Math.PI * up * up * (3 - 2 * up) + (walking ? 0 : Math.sin(t * 0.45) * 0.07 * up);
    for (const [q, side] of [['L', 1], ['R', -1]] as const) {
      const swing = stride * side;
      b[`thigh${q}`].rotation.set(mix(-Math.max(0, swing) * 1.05 + Math.max(0, -swing) * 0.35, -seat.thigh, k), side * 0.16 * k, side * 0.03);
      b[`shin${q}`].rotation.x = mix(Math.max(0, swing) * 1.15 + 0.03, seat.thigh - seat.shin, k);
      b[`foot${q}`].rotation.x = mix(0, seat.shin, k);
      b[`arm${q}`].rotation.set(mix(swing * 0.8 - 0.06 - joy * 2.7, -seat.arm + seat.lean, k), 0, side * mix(0.05 + joy * 0.25, 0.05, k));
      b[`fore${q}`].rotation.set(mix(-0.22 - Math.abs(stride) * 0.7 - joy * 0.3, seat.arm - seat.fore, k), 0, 0);
      b[`hand${q}`].rotation.set(mix(-0.1, -0.35, k), side * mix(0, 1.15, k), 0);
    }
    b.spine.rotation.x = mix(0.03, seat.lean * 0.5, k); b.chest.rotation.x = mix(0.02, seat.lean * 0.5, k) - air * 0.012;
    b.chest.scale.set(1 + air * 0.008, 1 + air * 0.004, 1 + air * mix(0.012, 0.045, k));
    b.head.rotation.set(mix(-0.05, 0.02 - air * 0.035, k), walking ? 0 : Math.sin(t * 0.37) * 0.28 * up, 0);
  });
  return <primitive object={scene} scale={SIZE} />;
}

export function Cat({ path, days, base }: { path: Path; days: number; base: string }) {
  const { scene, bones: b } = useFigure(`${base}cat.glb`, '#e5a548'), k = days + BEFORE - 2;
  useFrame(({ clock }) => {
    const t = clock.elapsedTime, flick = Math.max(0, Math.sin(t * 0.9)) ** 3;
    b.tail2.rotation.y = Math.sin(t * 1.1) * 0.1; b.tail3.rotation.set(0, Math.sin(t * 1.9 + 1) * 0.3 * flick, 0);
    b.head.rotation.set(Math.sin(t * 0.6) * 0.05, Math.sin(t * 0.38) * 0.5, Math.sin(t * 0.38 + 0.6) * 0.09);
    const a = Math.sin(t * 2.1) * 0.01; b.chest.scale.set(1 + a, 1, 1 + a);
  });
  return <primitive object={scene} scale={1.42} position={[path.x[k] - 0.78, path.y[k], path.z[k] + 0.1]} rotation-y={0.32} />;
}

function made(pos: number[], nor: number[], col: number[]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

/** leaves are thin: light them the same from both sides */
export const leafy = (s: { fragmentShader: string }) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); };

/** one tuft of bougainvillea: papery folded bracts turned every way, lit as one soft mass */
export function bloom() {
  const r = dice(77), pos: number[] = [], nor: number[] = [], col: number[] = [], c = new THREE.Vector3(), n = new THREE.Vector3(), a = new THREE.Vector3(), t = new THREE.Vector3(), v = new THREE.Vector3(), w = new THREE.Vector3();
  for (let i = 0; i < 52; i++) {
    const y = 1 - (2 * (i + 0.5)) / 52, q = i * 2.39996, m = Math.sqrt(1 - y * y), far = 0.62 + r() * 0.42;
    n.set(m * Math.cos(q), y, m * Math.sin(q)); c.copy(n).multiplyScalar(far);
    a.set(r() - 0.5, r() - 0.5, r() - 0.5).cross(n).normalize(); t.crossVectors(n, a);
    const long = 0.27 + r() * 0.11, broad = 0.17 + r() * 0.06, shade = 0.5 + 0.52 * far + (r() - 0.5) * 0.2;
    const at = (al: number, br: number, out: number) => v.copy(c).addScaledVector(a, al * long).addScaledVector(t, br * broad).addScaledVector(n, out).toArray();
    const root = at(-1, 0, -0.1), tip = at(1, 0, 0.16), left = at(-0.1, 1, 0.12), right = at(-0.1, -1, 0.12);
    for (const [p, sh] of [[root, 0.8], [left, 1], [tip, 1.08], [root, 0.8], [tip, 1.08], [right, 0.94]] as const) { pos.push(...p); w.fromArray(p).normalize().addScaledVector(n, 1.4).normalize(); nor.push(w.x, w.y, w.z); const k = Math.min(1.12, shade * sh); col.push(k, k, k); }
  }
  return made(pos, nor, col);
}

/** a cypress: a tall flame of small upright tufts, darker inside */
export function cypress() {
  const r = dice(5), g = new THREE.CylinderGeometry(0.02, 0.02, 1, 26, 26, true), p = g.attributes.position, col: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const u = p.getY(i) + 0.5, q = Math.atan2(p.getZ(i), p.getX(i)), full = Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(u * 0.96 + 0.03, 0.62))), 0.8);
    const lump = Math.sin(q * 5 + u * 13) * 0.07 + Math.sin(q * 9 - u * 37) * 0.06 + (r() - 0.5) * 0.09, rad = Math.max(0.012, full * (0.92 + lump));
    p.setXYZ(i, Math.cos(q) * rad, u - 0.5, Math.sin(q) * rad); const k = 0.78 + lump * 2.1 + u * 0.18; col.push(k, k, k);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  return g;
}
