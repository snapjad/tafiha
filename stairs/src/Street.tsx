import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { Component, Suspense, memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { Events, Options, Sky, Station } from './types';
import { buildHills, buildTown, zoneOf, type Item, type Name } from './build';
import { LANDS, T } from './lands';
import { Cat, Walker, bloom, cypress, leafy } from './life';
import { disc, medal, patterns, plate } from './paint';
import { BEFORE, LAND, RISE, RUN, SPAN, WIDE, makePath, type Path, type Stop } from './path';
import { bay, dome, frame, hip, palm, pane, stair, tooth } from './shapes';
import { NOISE, built, stonework } from './surface';
import { unpack } from './unpack';
import type { View } from './view';

type Props = Options & Events & { view: RefObject<View> };

/** a model that cannot be fetched (no internet) leaves an empty place, not a broken page */
class Safe extends Component<{ children: ReactNode }, { off: boolean }> { state = { off: false }; static getDerivedStateFromError() { return { off: true }; } render() { return this.state.off ? null : this.props.children; } }

interface Air { fog: string; smog: string; sun: string; power: number; up: string; down: string; fill: number; pane: string; lit: string; glow: number; lamp: string; hills: string; birds: string }
const AIR: Record<Sky, Air> = {
  day: { fog: '#f7f1e8', smog: '#c4beb9', sun: '#fff4e2', power: 2.4, up: '#ffffff', down: '#e8cdb0', fill: 1.9, pane: '#2f2623', lit: '#5d4a3e', glow: 1, lamp: '#ffffff', hills: '#efe3d3', birds: '#4a403c' },
  dusk: { fog: '#fbc48e', smog: '#b48e7b', sun: '#ffc896', power: 2.3, up: '#ffc7a0', down: '#93493a', fill: 1.55, pane: '#3a1c18', lit: '#ffdd9c', glow: 1.7, lamp: '#fff0c8', hills: '#ee9a63', birds: '#5a1a14' },
  night: { fog: '#46362f', smog: '#443f3c', sun: '#ffe6cc', power: 1.35, up: '#b5a69c', down: '#5c4034', fill: 1.5, pane: '#191312', lit: '#ffcb6b', glow: 2.6, lamp: '#ffe2a0', hills: '#51403a', birds: '#b9b4b0' },
};
/** how tall each landmark is, so the camera looks up in time (metres) */
const HIGH: Record<string, number> = { petra: 11.2, baalbek: 8.6, samarra: 9.3, kuwait: 11.6, riyadh: 12.6, bahrain: 11.6, dubai: 18.1, algiers: 10.7, djibouti: 8.5, moroni: 8.7, sanaa: 8 };

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), K = new THREE.Color();
const ZONE = 48;

interface ManyProps { items: Item[]; geometry: THREE.BufferGeometry; material: THREE.Material; cast?: boolean; receive?: boolean; tint?: Record<string, string>; glow?: number }
/** one drawing call for a whole list, cut into lengths of street so what is out of sight costs nothing */
function Many(p: ManyProps) {
  const cuts = useMemo(() => { const m = new Map<number, Item[]>(); for (const it of p.items) { const n = Math.floor(-it.p[2] / ZONE); if (m.has(n)) m.get(n)!.push(it); else m.set(n, [it]); } return [...m]; }, [p.items]);
  return <>{cuts.map(([n, items]) => <Cut key={n} {...p} items={items} zone={n} />)}</>;
}
function Cut({ items, geometry, material, cast, receive, tint, glow = 1, zone }: ManyProps & { zone: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current!;
    items.forEach((it, i) => {
      M.compose(P.set(...it.p), Q.setFromEuler(E.set(0, it.r ?? 0, it.tilt ?? 0)), it.s ? S.set(...it.s) : S.set(1, 1, 1)); mesh.setMatrixAt(i, M);
      if (it.c) { K.set(tint?.[it.c] ?? it.c); if (glow > 1 && (it.c === 'lit' || it.c === 'amber' || it.c === 'ember')) K.multiplyScalar(glow); mesh.setColorAt(i, K); }
    });
    mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [items, tint, glow]);
  return <instancedMesh ref={ref} args={[geometry, material, items.length]} castShadow={cast} receiveShadow={receive} userData={{ zone }} />;
}

/** worn stone treads: slabs, a lighter lip, and the soft dark where a step meets the next one and the walls */
function tread(shader: { vertexShader: string; fragmentShader: string }) {
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 spot; varying vec4 vIn; varying vec3 vFace; varying vec3 vAt;').replace('#include <project_vertex>', '#include <project_vertex>\nvIn = spot; vFace = normal; vAt = transformed;');
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vIn; varying vec3 vFace; varying vec3 vAt;\n${NOISE}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      // spot: metres in from the nearer edge, metres back from the lip, metres to the next riser, height up a riser
      float side = 1.0 - 0.3 * exp(-vIn.x * 5.0), turn = floor(vAt.y * 4.17 + 0.5);
      if (vFace.y > 0.5) {
        vec2 b = blocks(vec2(vAt.x + h21(vec2(turn, 3.0)) * 5.0, vAt.z), vec2(0.72, 0.72), 0.018, 0.0);
        float slab = vAt.x / 0.72 + h21(vec2(turn, 3.0)) * 5.0, w = fwidth(slab) + 0.002, joint = vIn.y + vIn.z > 2.0 ? b.x : 1.0 - smoothstep(0.012, 0.012 + w, min(fract(slab), 1.0 - fract(slab)));
        float worn = soft(vAt.xz * 5.0) * 0.6 + soft(vAt.xz * 17.0) * 0.4;
        diffuseColor.rgb *= (1.0 - 0.34 * exp(-vIn.z * 7.0)) * side * (0.945 + worn * 0.075) * (1.0 - joint * 0.12) * (0.975 + h21(vec2(floor(slab), turn)) * 0.04);
        diffuseColor.rgb += (1.0 - smoothstep(0.015, 0.045, vIn.y)) * 0.05;
      } else diffuseColor.rgb *= side * mix(0.72, 0.97, smoothstep(0.0, 0.85, vIn.w));`);
}

/** the stairs themselves, bending with the road, and the kerb the houses stand on */
function stairs(path: Path) {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], spot: number[] = [], { x, y, z, xAt } = path, half = WIDE / 2, c = new THREE.Color();
  const quad = (n: number[], v: number[][], s: number[][]) => { for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...v[i]); nor.push(...n); col.push(c.r, c.g, c.b); spot.push(...s[i]); } };
  for (let k = 0; k < x.length - 1; k++) {
    const f = z[k] + RUN / 2, b = z[k + 1] + RUN / 2, d = f - b, parts = d > 2 ? 10 : 1, fx = xAt(f), h = y[k], stop = path.stops.find((s) => s.day === k - BEFORE);
    c.set(k % 3 ? '#f8f5f0' : '#f0ebe4');
    for (const m of [-1, 1]) quad([0, 0, 1], m < 0 ? [[fx - half, h - RISE, f], [fx, h - RISE, f], [fx, h, f], [fx - half, h, f]] : [[fx, h - RISE, f], [fx + half, h - RISE, f], [fx + half, h, f], [fx, h, f]], m < 0 ? [[0, 0, 9, 0], [half, 0, 9, 0], [half, 0, 9, 1], [0, 0, 9, 1]] : [[half, 0, 9, 0], [0, 0, 9, 0], [0, 0, 9, 1], [half, 0, 9, 1]]);
    for (let i = 0; i < parts; i++) {
      const q0 = f - (d * i) / parts, q1 = f - (d * (i + 1)) / parts, x0 = xAt(q0), x1 = xAt(q1), a = f - q0, e = f - q1;
      c.set(k % 3 ? '#f8f5f0' : '#f0ebe4');
      quad([0, 1, 0], [[x0 - half, h, q0], [x0, h, q0], [x1, h, q1], [x1 - half, h, q1]], [[0, a, d - a, 0], [half, a, d - a, 0], [half, e, d - e, 0], [0, e, d - e, 0]]);
      quad([0, 1, 0], [[x0, h, q0], [x0 + half, h, q0], [x1 + half, h, q1], [x1, h, q1]], [[half, a, d - a, 0], [0, a, d - a, 0], [0, e, d - e, 0], [half, e, d - e, 0]]);
      c.set('#ffffff');
      for (const m of [-1, 1]) {
        const top = h + (stop && stop.side === m ? 0.012 : 0.13), i0 = x0 + m * half, i1 = x1 + m * half, o0 = i0 + m * 1.5, o1 = i1 + m * 1.5, s = [[2, 2, 9, 1], [2, 2, 9, 1], [2, 2, 9, 1], [2, 2, 9, 1]];
        quad([0, 1, 0], m > 0 ? [[i0, top, q0], [o0, top, q0], [o1, top, q1], [i1, top, q1]] : [[o0, top, q0], [i0, top, q0], [i1, top, q1], [o1, top, q1]], s);
        quad([-m, 0, 0], m > 0 ? [[i1, h - 0.4, q1], [i0, h - 0.4, q0], [i0, top, q0], [i1, top, q1]] : [[i0, h - 0.4, q0], [i1, h - 0.4, q1], [i1, top, q1], [i0, top, q0]], s);
        if (!i) quad([0, 0, 1], m > 0 ? [[i0, h - 0.5, q0], [o0, h - 0.5, q0], [o0, top, q0], [i0, top, q0]] : [[o0, h - 0.5, q0], [i0, h - 0.5, q0], [i0, top, q0], [o0, top, q0]], s);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  for (const [name, list, n] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['spot', spot, 4]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
  return g;
}

function Town({ path, stations, days, sky, view }: { path: Path; stations: Station[]; days: number; sky: Sky; view: RefObject<View> }) {
  const L = useMemo(() => buildTown(path, stations, days), [path, stations, days]);
  const G = useMemo(() => ({ box: new THREE.BoxGeometry(), ball: new THREE.SphereGeometry(1, 12, 8), rod: new THREE.CylinderGeometry(1, 1, 1, 14), drum: new THREE.CylinderGeometry(1, 1, 1, 24), dome: dome(), petal: bloom(), cone: cypress(), palm: palm(), hip: hip(), tooth: tooth(), stair: stair(), bay: bay() }), []);
  const holes = useMemo(() => (['arch', 'point', 'rect', 'half', 'tri'] as const).map((n) => ({ n, frame: frame(n), pane: pane(n) })), []);
  const m = useMemo(() => {
    const plain = new THREE.MeshLambertMaterial(), leaf = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); leaf.onBeforeCompile = leafy as never; leaf.customProgramCacheKey = () => 'leaf';
    const step = new THREE.MeshLambertMaterial({ vertexColors: true }); step.onBeforeCompile = tread as never; step.customProgramCacheKey = () => 'tread';
    return { plain, leaf, step, tree: new THREE.MeshLambertMaterial({ vertexColors: true }), bark: new THREE.MeshLambertMaterial({ color: '#7a5a44' }), rail: new THREE.MeshLambertMaterial({ color: T.ember }), lamp: new THREE.MeshBasicMaterial(), white: built(9), trim: built(0), wood: built(8), bay: built(8, { vertexColors: true }), tile: built(2), walls: Object.fromEntries(Object.keys(L.walls).map((k) => [k, built(+k)])) as Record<string, THREE.Material> };
  }, [L]);
  const solid = useMemo(() => stairs(path), [path]);
  const rails = useMemo(() => {
    const line: THREE.Vector3[][] = [[]], posts: Item[] = [];
    for (let k = 0; k < path.x.length - 1; k++) {
      const q = path.z[k], stop = path.stops.find((s) => q < s.front + 0.3 && q > s.back - 0.3); if (stop) { if (line[line.length - 1].length) line.push([]); continue; }
      const px = path.xAt(q) + WIDE / 2 - 0.1; line[line.length - 1].push(new THREE.Vector3(px, path.y[k] + 0.86, q)); if (k % 2 === 0) posts.push({ p: [px, path.y[k] + 0.42, q], s: [0.02, 0.84, 0.02] });
    }
    return { posts, tubes: line.filter((l) => l.length > 1).map((l) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l), l.length * 2, 0.034, 7)) };
  }, [path]);
  const air = AIR[sky], tint = useMemo(() => ({ lit: air.lit, dark: air.pane, amber: T.filter, ember: '#c8321f', lamp: air.lamp }), [air]);
  const all = useRef<THREE.Group>(null), at = useRef({ x: 0, y: 0, z: 0 });
  useFrame(() => { path.at(view.current!.s, at.current); for (const c of all.current!.children) { const z = c.userData.zone as number | undefined; if (z !== undefined) c.visible = -(z + 1) * ZONE < at.current.z + 18 && -z * ZONE > at.current.z - 86; } });
  const list = (n: Name, geometry: THREE.BufferGeometry, material: THREE.Material, cast = true) => <Many key={n} items={L.parts[n]} geometry={geometry} material={material} cast={cast} receive tint={tint} glow={air.glow} />;
  return (
    <group ref={all}>
      <mesh geometry={solid} material={m.step} receiveShadow />
      {Object.entries(L.walls).map(([k, items]) => <Many key={k} items={items} geometry={G.box} material={m.walls[k]} cast receive />)}
      {list('trims', G.box, m.trim)}{list('drums', G.drum, m.white)}{list('domes', G.dome, m.white)}{list('teeth', G.tooth, m.white)}{list('stairs', G.stair, m.white)}{list('roofs', G.hip, m.tile)}
      {list('bays', G.bay, m.bay)}{list('shutters', G.box, m.wood, false)}{list('tanks', G.rod, m.plain)}{list('leaves', G.petal, m.leaf, false)}{list('trees', G.cone, m.tree)}{list('palms', G.palm, m.leaf)}
      {list('trunks', G.rod, m.bark)}{list('poles', G.rod, m.plain)}{list('globes', G.ball, m.lamp, false)}{list('pots', G.rod, m.plain)}
      {holes.flatMap((h) => [list(h.n, h.frame, m.trim, false), list(`${h.n}-in`, h.pane, m.plain, false)])}
      <Many items={rails.posts} geometry={G.rod} material={m.rail} cast />
      {rails.tubes.map((g, i) => <mesh key={i} geometry={g} material={m.rail} castShadow />)}
    </group>
  );
}

function FarHills({ path, sky, view }: { path: Path; sky: Sky; view: RefObject<View> }) {
  const items = useMemo(buildHills, []), box = useMemo(() => new THREE.BoxGeometry(), []), ref = useRef<THREE.InstancedMesh>(null), at = useRef({ x: 0, y: 0, z: 0 });
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ fog: false }), []);
  mat.color.set(AIR[sky].hills);
  useLayoutEffect(() => { items.forEach((it, i) => { ref.current!.setMatrixAt(i, M.compose(P.set(...it.p), Q.identity(), S.set(...it.s!))); ref.current!.setColorAt(i, K.set(it.c!)); }); }, [items]);
  useFrame(() => { path.at(view.current!.s, at.current); ref.current!.position.set(at.current.x * 0.8, at.current.y + 2, at.current.z); });
  return <instancedMesh ref={ref} args={[box, mat, items.length]} frustumCulled={false} />;
}

/** the coloured steps: one for every logged smoke-free day, in the craft of the country it is in */
function Paint({ path, stations, days, clean, bare }: { path: Path; stations: Station[]; days: number; clean: boolean; bare: number[] }) {
  const mats = useMemo(() => patterns().map((map) => new THREE.MeshLambertMaterial({ map })), []), star = useMemo(medal, []);
  const plane = useMemo(() => new THREE.PlaneGeometry(WIDE - 0.02, RISE - 0.01), []), motif = (d: number) => LANDS[zoneOf(stations, d).id].motif[d % 2];
  const spot = (d: number, off: number): [number, number, number] => { const k = d + BEFORE, q = path.z[k] + RUN / 2; return [path.xAt(q), path.y[k] - RISE / 2, q + off]; };
  const sets = useMemo(() => mats.map((_, n) => { const out: Item[] = []; for (let d = 1; d < days; d++) if (motif(d) === n && !bare.includes(d)) out.push({ p: spot(d, 0.018) }); return out; }), [mats, days, path, bare]);
  const fresh = useRef<THREE.Mesh>(null), own = useMemo(() => { const t = mats[motif(days)].map!.clone(); t.wrapS = THREE.ClampToEdgeWrapping; return t; }, [mats, days]), here = spot(days, 0.02);
  useFrame((_, dt) => {
    const f = fresh.current!, to = clean ? 1 : 0, w = f.scale.x + (to - f.scale.x) * Math.min(1, dt * 5);
    f.scale.x = Math.abs(to - w) < 0.002 ? to : w; f.visible = w > 0.003; f.position.x = here[0] + ((WIDE - 0.02) / 2) * (1 - f.scale.x);
    own.repeat.x = f.scale.x; own.offset.x = 1 - f.scale.x;
  });
  return (
    <>
      {sets.map((items, n) => items.length > 0 && <Many key={n} items={items} geometry={plane} material={mats[n]} receive />)}
      <mesh ref={fresh} geometry={plane} position={here} scale-x={clean ? 1 : 0.001}><meshLambertMaterial map={own} /></mesh>
      {path.stops.map((s) => { const q = s.front - (RUN + LAND) / 2; return <mesh key={s.day} position={[path.xAt(q), s.y + 0.012, q]} rotation-x={-Math.PI / 2} receiveShadow><circleGeometry args={[1.22, 40]} /><meshLambertMaterial map={star} polygonOffset polygonOffsetFactor={-2} /></mesh>; })}
    </>
  );
}

/** a landmark takes its colour from the ground up: a little more with every day on the way to it */
function Landmark({ station, stop, prev, next, view, reached, still, base }: { station: Station; stop: Stop; prev: number; next: number; view: RefObject<View>; reached: number; still: boolean; base: string }) {
  const gltf = useLoader(GLTFLoader, `${base}world/${station.id}.glb`, unpack);
  const land = LANDS[station.id], made = useMemo(() => {
    const reach = { value: 0 }, turning = { value: 0 }, near = { value: 0 }, tick = { value: 0 }, body = stonework({ reach, near, tick }), loose = stonework({ reach: turning, near, tick }), parts: THREE.Object3D[] = [], b = new THREE.Box3().setFromObject(gltf.scene);
    gltf.scene.traverse((o) => { const mesh = o as THREE.Mesh, moves = /wheel|rotor/.test(o.name); if (moves) parts.push(o); if (mesh.isMesh) { mesh.castShadow = mesh.receiveShadow = true; mesh.material = moves ? loose : body; } });
    return { reach, turning, tick, near, parts, top: b.max.y * land.size, out: Math.max(0, Math.max(-b.min.x, b.max.x) * land.size - SPAN + 0.3) };
  }, [gltf, land]);
  const group = useRef<THREE.Group>(null), grown = useRef(still ? 1 : 0);
  useEffect(() => { view.current!.loaded++; view.current!.touched = performance.now(); }, [view]);
  useFrame(({ clock }, dt) => {
    const v = view.current!, day = v.intro ? v.s : Math.max(reached, v.s), share = THREE.MathUtils.clamp((day - prev) / (station.day - prev), 0, 1), to = share >= 1 ? made.top + 2 : share * made.top;
    made.reach.value = still ? to : made.reach.value + (to - made.reach.value) * (1 - Math.exp(-dt * (v.intro ? 9 : 3))); made.turning.value = made.reach.value > made.parts[0]?.position.y * land.size ? 99 : -99;
    grown.current = Math.min(1, grown.current + dt * 1.6); const g = 1 - (1 - grown.current) ** 3; group.current!.scale.set(land.size, land.size * Math.max(0.02, g), land.size);
    // once it is behind, it dissolves so the next one can be seen
    const gone = v.s > station.day + (next - station.day < 9 ? 0.9 : 4) ? 46 : 0; made.near.value = still || !gone && made.near.value < 0.5 ? gone : made.near.value + (gone - made.near.value) * (1 - Math.exp(-dt * 3)); group.current!.visible = made.near.value < 44;
    made.tick.value = clock.elapsedTime; if (!still) for (const o of made.parts) o.rotation.z = clock.elapsedTime * (o.name.startsWith('wheel') ? 0.22 : 1.5);
  });
  return <group ref={group} position={[stop.x + stop.side * made.out, stop.y, stop.z]} rotation-y={-stop.side * (0.26 + (land.turn ?? 0))}><primitive object={gltf.scene} /></group>;
}

function Landmarks({ path, stations, view, reached, still, base, rtl }: { path: Path; stations: Station[]; view: RefObject<View>; reached: number; still: boolean; base: string; rtl: boolean }) {
  const [near, setNear] = useState<number[]>([]), at = useRef({ x: 0, y: 0, z: 0 }), key = useRef('');
  useFrame(() => {
    const v = view.current!, seen: number[] = [], from = [v.intro || Math.abs(v.target - v.s) < 45 ? v.s : v.target];
    for (const s of from) { path.at(s, at.current); path.stops.forEach((q, i) => { if (q.z < at.current.z + 14 && q.z > at.current.z - 78) seen.push(i); }); }
    const now = seen.join(); if (now !== key.current) { key.current = now; setNear(seen); }
  });
  const signs = useMemo(() => stations.map((s) => plate(s.country, s.name, rtl)), [stations, rtl]);
  return (
    <>
      {near.map((i) => <Safe key={i}><Suspense fallback={null}><Landmark station={stations[i]} stop={path.stops[i]} prev={i ? stations[i - 1].day : 0} next={stations[i + 1]?.day ?? 999} view={view} reached={reached} still={still} base={base} /></Suspense></Safe>)}
      {near.filter((i) => stations[i].country).map((i) => { const s = path.stops[i]; return (
        <group key={i} position={[path.xAt(s.front) + s.side * (WIDE / 2 + 1.75), s.y + 0.6, s.front - 0.16]} rotation-y={-s.side * 0.1}>
          <mesh castShadow receiveShadow><boxGeometry args={[2.5, 1.06, 0.24]} /><meshLambertMaterial color="#ffffff" /></mesh>
          <mesh position-z={0.126}><planeGeometry args={[2.36, 0.968]} /><meshLambertMaterial map={signs[i]} /></mesh>
        </group>); })}
    </>
  );
}

function Marker({ path, days, side, badge }: { path: Path; days: number; side: number; badge: string }) {
  const map = useMemo(() => disc(badge), [badge]), k = days + BEFORE;
  return (
    <group position={[path.x[k] + side * (WIDE / 2 + 0.36), path.y[k] + 0.1, path.z[k]]}>
      <mesh position-y={0.6} castShadow><cylinderGeometry args={[0.024, 0.024, 1.2, 8]} /><meshLambertMaterial color={T.ink} /></mesh>
      <mesh position={[0, 1.42, 0.03]} castShadow><circleGeometry args={[0.36, 40]} /><meshLambertMaterial map={map} side={THREE.DoubleSide} /></mesh>
    </group>
  );
}

const bird = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0.22, 0.5, 1, 0.02, 0, 0, -0.16, 0, 0, 0.22, 0, 0, -0.16, -0.5, 1, 0.02, -0.06, 0, 0.2, 0.06, 0, 0.2, 0, 0, -0.34]), 3)); g.computeVertexNormals(); return g; };
function Pigeons({ path, view, sky }: { path: Path; view: RefObject<View>; sky: Sky }) {
  const N = 14, ref = useRef<THREE.InstancedMesh>(null), geo = useMemo(bird, []), at = useRef({ x: 0, y: 0, z: 0 });
  useFrame(({ clock }) => {
    const t = clock.elapsedTime; path.at(view.current!.s, at.current);
    for (let i = 0; i < N; i++) {
      const a = t * 0.36 + (i % 7) * 0.13 + Math.sin(i * 7.1) * 0.35, rad = 6.2 + Math.sin(i * 3.3) * 1.1;
      P.set(at.current.x + Math.cos(a) * rad, at.current.y + 11.2 + Math.sin(a * 2 + i) * 0.35 + Math.cos(i * 5.7) * 0.9, at.current.z - 26 + Math.sin(a) * rad);
      ref.current!.setMatrixAt(i, M.compose(P, Q.setFromEuler(E.set(0, -a, 0.35)), S.set(0.42, Math.sin(t * 9 + i * 1.7) * 0.16 + 0.04, 0.42)));
    }
    ref.current!.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[geo, undefined, N]} frustumCulled={false}><meshBasicMaterial color={AIR[sky].birds} side={THREE.DoubleSide} fog={false} /></instancedMesh>;
}

function Eye({ path, stations, days, view, sky, still, from: start, seconds, shift, level, onStep, onArrive, onReady }: Props & { path: Path }) {
  const { camera, scene, size, gl } = useThree(), light = useRef<THREE.DirectionalLight>(null), last = useRef({ step: -1, lit: -99, t: 0, wait: 0, rest: 0, settle: 0, turn: 0, shown: false }), a = useRef({ x: 0, y: 0, z: 0 });
  const fog = useMemo(() => ({ clear: new THREE.Color(), smog: new THREE.Color() }), []), wide = size.width > size.height * 1.05;
  useLayoutEffect(() => {
    const cam = camera as THREE.PerspectiveCamera; cam.fov = wide ? 40 : 46;
    if (shift[0] || shift[1]) cam.setViewOffset(size.width, size.height, size.width * shift[0], size.height * shift[1], size.width, size.height); else cam.clearViewOffset();
    cam.updateProjectionMatrix();
  }, [camera, size, wide, shift]);
  useLayoutEffect(() => { const s = light.current!.shadow, n = level ? 1024 : 2048; if (s.mapSize.x !== n) { s.mapSize.set(n, n); s.map?.dispose(); s.map = null; } last.current.lit = -99; last.current.settle = 0; }, [level]);
  useLayoutEffect(() => { scene.fog = new THREE.Fog('#fff', 14, 60); scene.add(light.current!.target); gl.shadowMap.autoUpdate = false; last.current.lit = -99; last.current.settle = 0; }, [scene, gl, sky]);
  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05), w = view.current!, l = last.current;
    if (w.intro) {
      l.wait += raw; if (l.t || w.loaded > 1 || l.wait > 2.5) l.t += Math.min(raw, 0.12);
      const u = Math.min(1, l.t / seconds), e = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2, from = path.z[start + BEFORE], to = path.z[days + BEFORE];
      w.s = w.target = u >= 1 ? days : path.sAt(from + (to - from) * e);
      if (u >= 1) { w.intro = false; onArrive(); }
    } else { const d = w.target - w.s; w.s = Math.abs(d) < 0.003 || still ? w.target : w.s + d * (1 - Math.exp(-dt * (Math.abs(d) > 20 ? 2.6 : 4.2))); }
    l.rest += ((w.rest ? 1 : 0) - l.rest) * (still ? 1 : 1 - Math.exp(-dt * 2.6));
    const step = Math.round(w.s);
    if (step !== l.step) { l.step = step; onStep(step); }
    if (!l.shown && w.loaded > 0) { l.shown = true; onReady(); }
    path.at(w.s, a.current);
    // look between the road and the landmark coming up, higher when it is tall
    let sum = 0.62, aim = path.xAt(a.current.z - 6) * 0.62, lift = 0;
    path.stops.forEach((s, i) => { const d = (a.current.z - 6 - s.z) / 6.5, g = Math.exp(-d * d); sum += g; aim += g * s.x; lift += g * Math.max(0, (HIGH[stations[i].id] ?? 6) * LANDS[stations[i].id].size - 7); });
    aim /= sum; lift /= sum;
    // sitting down brings the eye close, so what it can see must start closer too
    const cam = camera as THREE.PerspectiveCamera, from = 4.4 - 3 * Math.min(1, l.rest * 1.6); if (Math.abs(cam.near - from) > 0.01) { cam.near = from; cam.updateProjectionMatrix(); }
    const mix = THREE.MathUtils.lerp, D = mix((wide ? 14.5 : 15) + lift * 0.75, wide ? 5.9 : 6.6, l.rest), H = mix(wide ? 2.5 : 2.7, 1.1, l.rest), pitch = mix((wide ? 0.015 : 0.02) + lift * 0.015, -0.02, l.rest);
    camera.position.set(mix(mix(a.current.x, aim, 0.45), a.current.x, l.rest), a.current.y + H, a.current.z + D);
    camera.lookAt(mix(aim, a.current.x, l.rest), camera.position.y + Math.tan(pitch) * 22, camera.position.z - 22);
    // the air: smog at the bottom of the stairs, clearer with every step
    const clean = Math.min(1, Math.sqrt(Math.max(0, w.s) / 60)), air = AIR[sky], f = scene.fog as THREE.Fog;
    f.color.copy(fog.smog.set(air.smog)).lerp(fog.clear.set(air.fog), Math.min(1, clean * 1.35)); f.near = 15 + clean * 14; f.far = 38 + clean * 42;
    gl.domElement.closest<HTMLElement>('.street')?.style.setProperty('--smog', Math.max(0, 1 - clean * 1.35).toFixed(3));
    // shadows are redrawn only while something moves, and then every other frame
    const L = light.current!; l.settle += dt; l.turn ^= 1;
    if (level < 2 && l.turn && (Math.abs(w.s - l.lit) > 0.02 || w.intro || w.rest || l.rest > 0.01 || l.settle < 6 || path.stops.some((s) => Math.abs(s.day - w.s) < 9 && /hama|bahrain/.test(stations[path.stops.indexOf(s)].id)))) {
      L.position.set(a.current.x - 9, a.current.y + 15, a.current.z + 14); L.target.position.set(a.current.x, a.current.y + 1.5, a.current.z - 6); L.target.updateMatrixWorld(); gl.shadowMap.needsUpdate = true;
      if (Math.abs(w.s - l.lit) > 0.02) l.settle = Math.min(l.settle, 4); l.lit = w.s;
    }
  });
  const air = AIR[sky];
  return (
    <>
      <hemisphereLight args={[air.up, air.down, air.fill]} />
      <directionalLight ref={light} color={air.sun} intensity={air.power} castShadow={level < 2} shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.03} shadow-radius={3}
        shadow-camera-left={-13} shadow-camera-right={13} shadow-camera-top={16} shadow-camera-bottom={-10} shadow-camera-near={1} shadow-camera-far={56} />
    </>
  );
}

const PIXELS = [1.6, 1.1, 0.8];
/** draws every frame while something moves, every other frame while it stands still, and nothing when out of sight.
    A phone that cannot keep up gets fewer pixels, then no shadows, and then the page shows a picture instead. */
function Pace({ view, still, level, onLevel, onWeak }: Props) {
  const { invalidate, setDpr, gl } = useThree(), now = useRef({ level, onLevel, onWeak }); now.current = { level, onLevel, onWeak };
  useEffect(() => { setDpr(Math.min(devicePixelRatio || 1, PIXELS[level] ?? 0.8)); }, [level, setDpr]);
  useEffect(() => {
    // frames are counted in stretches of two and a half seconds, after a moment to load and settle
    let id = 0, odd = false, n = 0, from = 0;
    const tick = (t: number) => {
      id = requestAnimationFrame(tick); const v = view.current!;
      if (!v.run || document.hidden || !v.loaded) { from = 0; return; }
      if (!from) { from = t + 1200; n = 0; }
      if (t > from) n++;
      if (t - from > 2500 && !still) {
        const rate = (n * 1000) / (t - from), { level: at, onLevel: lower, onWeak: stop } = now.current; from = 0;
        if (rate < 9 || (rate < 24 && at >= 2)) stop(); else if (rate < 26) lower(at + 1);
      }
      odd = !odd; if (v.intro || v.rest || Math.abs(v.target - v.s) > 0.01 || t - v.touched < 1500 || (odd && !still)) invalidate();
    };
    id = requestAnimationFrame(tick);
    const lost = (e: Event) => { e.preventDefault(); now.current.onWeak(); }; gl.domElement.addEventListener('webglcontextlost', lost);
    return () => { cancelAnimationFrame(id); gl.domElement.removeEventListener('webglcontextlost', lost); };
  }, [gl, invalidate, still, view]);
  return null;
}

export const Street = memo(function Street(p: Props) {
  const { stations, days, view, sky, still, base } = p, path = useMemo(() => makePath(stations.map((s) => s.day)), [stations]);
  const ahead = path.stops.find((s) => s.day >= days) ?? path.stops[path.stops.length - 1];
  return (
    <Canvas flat frameloop="demand" shadows="percentage" dpr={1} gl={{ alpha: true, antialias: true, powerPreference: 'default' }} camera={{ fov: 46, near: 4.4, far: 150, position: [0, 4, 14] }} resize={{ scroll: false }} aria-hidden>
      <Pace {...p} />
      <Eye {...p} path={path} />
      <FarHills path={path} sky={sky} view={view} />
      <Town path={path} stations={stations} days={days} sky={sky} view={view} />
      <Paint path={path} stations={stations} days={days} clean={p.clean} bare={p.bare} />
      <Landmarks path={path} stations={stations} view={view} reached={days + (p.clean ? 1 : 0)} still={still} base={base} rtl={p.rtl} />
      {p.badge && <Marker path={path} days={days} side={-ahead.side} badge={p.badge} />}
      <Safe><Suspense fallback={null}><Walker path={path} days={days} clean={p.clean} view={view} base={base} /></Suspense></Safe>
      <Safe><Suspense fallback={null}><Cat path={path} days={days} base={base} /></Suspense></Safe>
      <Pigeons path={path} view={view} sky={sky} />
    </Canvas>
  );
});
