// What things are made of. Landmarks and houses carry a surface number in the alpha of their colour (see KIND in
// sculpt/mason.py); here each number becomes cut stone, brick, glass, gold leaf... worked out from where the point is.
import * as THREE from 'three';

type Shader = { vertexShader: string; fragmentShader: string; uniforms: Record<string, { value: unknown }> };

export const NOISE = `
  float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
  // courses of blocks: x = the dark of the joints, y = the shade of this block
  vec2 blocks(vec2 p, vec2 size, float gap, float wob) {
    float row = p.y / size.y + wob * (soft(vec2(p.x * 1.7, floor(p.y / size.y) * 3.1)) - 0.5), r = floor(row), cell = p.x / (size.x * (0.8 + 0.5 * h21(vec2(r, 9.0)))) + h21(vec2(r, 3.0)) * 7.0;
    vec2 f = vec2(fract(cell), fract(row)), w = fwidth(vec2(cell, row)) + 0.001, g = gap / size;
    float line = max(1.0 - smoothstep(g.x, g.x + w.x * 1.5, min(f.x, 1.0 - f.x) * 2.0), 1.0 - smoothstep(g.y, g.y + w.y * 1.5, min(f.y, 1.0 - f.y) * 2.0));
    float near = 1.0 - smoothstep(0.35, 0.9, w.y); return vec2(line * near, mix(0.5, h21(vec2(floor(cell), r)), near));
  }`;

const VARY = 'varying vec3 vSpot; varying vec3 vSide;';

/** a landmark is bare plaster until it is reached: `reach` is how high its colour has climbed (metres), `near` how far off it dissolves once it is passed */
export interface Dress { kind?: number; reach?: { value: number }; near?: { value: number }; tick?: { value: number } }

/** without `kind` the colour is one saved as it looks on screen, with the surface number in its alpha */
export function dress(shader: Shader, { kind, reach, near, tick }: Dress = {}) {
  const own = kind === undefined;
  shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${VARY}`)
    .replace('#include <project_vertex>', `#include <project_vertex>
      #ifdef USE_INSTANCING
        vSpot = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz; vSide = mat3(instanceMatrix) * normal;
      #else
        vSpot = transformed * length(modelMatrix[0].xyz); vSide = normal;
      #endif`);
  Object.assign(shader.uniforms, { tick: tick ?? { value: 0 }, reach: reach ?? { value: 99 }, nearby: near ?? { value: 0 } });
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\n${VARY}\nuniform float tick, reach, nearby;\n${NOISE}`)
    .replace('#include <color_fragment>', `
      if (nearby > 0.0) { float gone = smoothstep(nearby, nearby * 0.62, length(vViewPosition)); if (gone > 0.0 && h21(floor(gl_FragCoord.xy)) < gone) discard; }
      int kind = ${own ? 'int(vColor.a * 16.0 + 0.5)' : kind};
      #if defined(USE_COLOR) || defined(USE_COLOR_ALPHA) || defined(USE_INSTANCING_COLOR)
        diffuseColor.rgb *= ${own ? 'pow(vColor.rgb, vec3(2.2))' : 'vColor.rgb'};
      #endif
      vec3 sd = abs(normalize(vSide)); vec2 pq = sd.y > 0.7 ? vSpot.xz : sd.x > sd.z ? vSpot.zy : vSpot.xy;
      float wash = soft(pq * 2.3) * 0.6 + soft(pq * 9.0) * 0.4;
      if (kind == 1) { vec2 b = blocks(pq, vec2(0.5, 0.26), 0.022, 0.0); diffuseColor.rgb *= (0.92 + 0.13 * b.y) * (1.0 - 0.24 * b.x) * (0.95 + 0.09 * wash); }
      else if (kind == 2) { vec2 b = blocks(pq, vec2(0.2, 0.085), 0.02, 0.0); diffuseColor.rgb *= (0.9 + 0.17 * b.y) * (1.0 - 0.2 * b.x) * (0.93 + 0.12 * wash); }
      else if (kind == 3) { float bed = soft(vec2(pq.x * 0.9, pq.y * 9.0 + soft(pq * 1.3) * 4.0)), fine = soft(vec2(pq.x * 3.0, pq.y * 34.0)); diffuseColor.rgb *= 0.86 + 0.18 * bed + 0.1 * fine; }
      else if (kind == 4) { vec2 b = blocks(pq, vec2(0.3, 0.075), 0.018, 0.5); diffuseColor.rgb *= (0.8 + 0.34 * b.y) * (1.0 - 0.4 * b.x); }
      else if (kind == 8) { diffuseColor.rgb *= 0.84 + 0.24 * soft(vec2(pq.x * 30.0, pq.y * 2.0)); }
      else if (kind == 9) { diffuseColor.rgb *= 0.94 + 0.09 * wash; }
      else if (kind == 10) { diffuseColor.rgb *= 0.92 + 0.1 * soft(vec2(pq.x * 1.4, pq.y * 7.0 + soft(pq) * 5.0)) + 0.04 * h21(floor(pq * 60.0)); }
      else if (kind == 12) { float row = floor(pq.y / 0.36); vec2 b = blocks(pq, vec2(0.6, 0.36), 0.02, 0.0); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.045, 0.036, 0.034), step(0.5, fract(row * 0.5))) * (0.92 + 0.13 * b.y) * (1.0 - 0.2 * b.x); }
      else if (kind == 0) { diffuseColor.rgb *= 0.97 + 0.05 * wash; }
      ${own ? `float line = reach + (soft(vec2(atan(vSpot.z, vSpot.x) * 3.0, 1.0)) - 0.5) * 0.35, painted = 1.0 - smoothstep(line - 0.05, line + 0.05, vSpot.y);
      vec3 bare = vec3(dot(diffuseColor.rgb, vec3(0.32, 0.5, 0.18))); bare = mix(bare, vec3(0.8, 0.785, 0.77), 0.62) * vec3(1.0, 0.985, 0.97); diffuseColor.rgb = mix(bare, diffuseColor.rgb, painted);` : 'const float painted = 1.0;'}`)
    .replace('#include <opaque_fragment>', `
      if (painted > 0.5 && (kind == 5 || kind == 6 || kind == 7 || kind == 11)) {
        vec3 vv = normalize(vViewPosition), nn = normalize(vNormal);
        if (kind == 11) { float w1 = soft(vSpot.xz * 5.0 + tick * 0.5), w2 = soft(vSpot.xz * 9.0 - tick * 0.7); nn = normalize(nn + vec3(w1 - 0.5, 0.0, w2 - 0.5) * 0.35); }
        vec3 rr = reflect(-vv, nn); float up = rr.y * 0.5 + 0.5, edge = pow(1.0 - clamp(dot(nn, vv), 0.0, 1.0), 4.0);
        vec3 sky = mix(vec3(0.42, 0.36, 0.33), vec3(1.0, 0.97, 0.92), smoothstep(0.35, 0.56, up)); sky = mix(sky, vec3(0.46, 0.41, 0.39), smoothstep(0.6, 0.98, up));
        float glint = pow(clamp(dot(rr, normalize(vec3(-0.42, 0.72, 0.6))), 0.0, 1.0), 60.0), lum = clamp(dot(outgoingLight, vec3(0.35)) * 1.6, 0.2, 1.0);
        if (kind == 5) { float floors = vSpot.y / 0.2, bars = pq.x / 0.13; float fw = fwidth(floors), bw = fwidth(bars); float slab = (1.0 - smoothstep(0.16, 0.16 + fw * 1.5, abs(fract(floors) - 0.5) * 2.0)) * (1.0 - smoothstep(0.4, 1.0, fw)), bar = (1.0 - smoothstep(0.12, 0.12 + bw * 1.5, abs(fract(bars) - 0.5) * 2.0)) * (1.0 - smoothstep(0.35, 0.9, bw));
          float pane = h21(floor(vec2(bars + 0.5, floors + 0.5))); outgoingLight = mix(outgoingLight * 0.8, sky * lum, 0.42 + 0.3 * edge + 0.1 * pane * (1.0 - smoothstep(0.4, 1.0, fw))); outgoingLight = mix(outgoingLight, vec3(1.0, 0.985, 0.96) * lum, max(slab, bar * 0.6) * 0.6); }
        else if (kind == 6) outgoingLight = outgoingLight * (0.55 + 0.75 * smoothstep(0.3, 0.95, up)) + vec3(1.0, 0.88, 0.62) * (glint * 0.9 + edge * 0.3) * lum;
        else if (kind == 7) outgoingLight = mix(outgoingLight, sky * lum, 0.07 + 0.3 * edge) + vec3(glint * 0.35 * lum);
        else outgoingLight = mix(outgoingLight, sky * lum, 0.3 + 0.55 * edge) + vec3(glint * 0.6 * lum);
      }
      #include <opaque_fragment>`);
}

export const stonework = (o: Dress = {}) => { const m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.onBeforeCompile = (s) => dress(s as never, o); m.customProgramCacheKey = () => 'stonework'; return m; };

/** plain colours from the scene, given a surface */
export const built = (kind: number, extra: THREE.MeshLambertMaterialParameters = {}) => { const m = new THREE.MeshLambertMaterial(extra); m.onBeforeCompile = (s) => dress(s as never, { kind }); m.customProgramCacheKey = () => `built-${kind}-${!!extra.vertexColors}`; return m; };
