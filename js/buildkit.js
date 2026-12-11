// ============ DARK NIGHT — build kit: materials, tweens, flames, tokens ============
import * as THREE from 'three';
import { glowTexture, woodTexture } from './textures.js';

// shared time uniform for flame shaders (one object, many materials)
export const timeUniform = { value: 0 };

const matCache = new Map();
export function woodMat(base = '#5a4632', key) {
  const k = key || base;
  if (!matCache.has(k)) {
    matCache.set(k, new THREE.MeshStandardMaterial({ map: woodTexture(base), roughness: 0.88, metalness: 0.02 }));
  }
  return matCache.get(k);
}

export const MAT = {
  brass:  new THREE.MeshStandardMaterial({ color: 0x8a6d3a, roughness: 0.35, metalness: 0.85 }),
  iron:   new THREE.MeshStandardMaterial({ color: 0x565a62, roughness: 0.55, metalness: 0.75 }),
  velvetRed:  new THREE.MeshStandardMaterial({ color: 0x6e2428, roughness: 0.95 }),
  velvetGreen: new THREE.MeshStandardMaterial({ color: 0x2e5a38, roughness: 0.95 }),
  fabricDark: new THREE.MeshStandardMaterial({ color: 0x4e4a46, roughness: 1 }),
  snow:   new THREE.MeshStandardMaterial({ color: 0xaebccb, roughness: 1 }),
  paper:  new THREE.MeshStandardMaterial({ color: 0xd9cfb6, roughness: 0.9 }),
  glassDim: new THREE.MeshPhysicalMaterial({ color: 0x9fc0d6, transparent: true, opacity: 0.1, roughness: 0.15, side: THREE.DoubleSide }),
};

export function box(w, h, d, mat, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.castShadow = cast; m.receiveShadow = receive;
  return m;
}

export function cyl(rt, rb, h, mat, seg = 12) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

export function sphere(r, mat, seg = 14) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, seg), mat);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

export function pushCollider(colliders, x0, z0, x1, z1) {
  colliders.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1) });
}

// ---------- tiny tween system ----------
export const tweens = [];
export function easeInOut(k) { return k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; }
export function easeOut(k) { return 1 - Math.pow(1 - k, 3); }

export function tween(dur, fn, { ease = easeInOut, onDone = null } = {}) {
  const tw = { t: 0, dur, fn, ease, onDone, dead: false };
  tweens.push(tw);
  return tw;
}

export function updateTweens(dt) {
  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i];
    if (tw.dead) { tweens.splice(i, 1); continue; }
    tw.t += dt;
    const k = Math.min(1, tw.t / tw.dur);
    tw.fn(tw.ease(k));
    if (k >= 1) {
      tweens.splice(i, 1);
      if (tw.onDone) tw.onDone();
    }
  }
}

// ---------- flame shader ----------
export function makeFlameMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: timeUniform },
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec2 vUv;
      void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform float uTime; varying vec2 vUv;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float noise(vec2 p){
        vec2 i = floor(p); vec2 f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), f.x),
                   mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
      }
      float fbm(vec2 p){
        float v = 0.0; float a = 0.5;
        for(int i=0;i<4;i++){ v += a*noise(p); p *= 2.03; a *= 0.5; }
        return v;
      }
      void main(){
        vec2 uv = vUv;
        float t = uTime * 1.9;
        float n = fbm(vec2(uv.x*5.0, uv.y*3.0 - t));
        n += 0.5 * fbm(vec2(uv.x*13.0 + 7.0, uv.y*6.5 - t*1.6));
        float body = smoothstep(0.12, 0.8, n + (1.0-uv.y)*0.5 - uv.y*0.95);
        vec3 col = mix(vec3(0.45,0.05,0.0), vec3(1.0,0.42,0.05), body);
        col = mix(col, vec3(1.0,0.85,0.4), smoothstep(0.62, 0.95, body));
        float alpha = body * (1.0 - smoothstep(0.72, 1.0, uv.y)) * 0.85;
        alpha *= smoothstep(0.0, 0.12, uv.y);
        gl_FragColor = vec4(col * 1.5, alpha);
      }`,
  });
}

export function flameQuad(w, h, mat) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.y = h / 2;
  return m;
}

// ---------- candle ----------
export function makeCandle(height = 0.22, radius = 0.035, flameMat = null) {
  const g = new THREE.Group();
  const wax = cyl(radius * 0.9, radius, height, new THREE.MeshStandardMaterial({ color: 0xd8cdb4, roughness: 0.7 }));
  wax.position.y = height / 2;
  g.add(wax);
  // drips
  for (let i = 0; i < 3; i++) {
    const d = new THREE.Mesh(new THREE.CapsuleGeometry(radius * 0.22, height * 0.4, 3, 6),
      new THREE.MeshStandardMaterial({ color: 0xcfc2a4, roughness: 0.6 }));
    const a = Math.random() * Math.PI * 2;
    d.position.set(Math.cos(a) * radius * 0.95, height * (0.3 + Math.random() * 0.4), Math.sin(a) * radius * 0.95);
    g.add(d);
  }
  const wick = cyl(0.004, 0.004, 0.03, new THREE.MeshStandardMaterial({ color: 0x1a1a1a }));
  wick.position.y = height + 0.015;
  g.add(wick);
  if (flameMat) {
    const f1 = flameQuad(0.09, 0.16, flameMat); f1.position.y = height + 0.02;
    const f2 = flameQuad(0.09, 0.16, flameMat); f2.position.y = height + 0.02; f2.rotation.y = Math.PI / 2;
    const fg = new THREE.Group(); fg.add(f1, f2); g.add(fg);
    g.userData.flame = fg;
  }
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture('255,190,110'), transparent: true, opacity: 0.5, depthWrite: false,
  }));
  glow.scale.set(0.34, 0.34, 1);
  glow.position.y = height + 0.07;
  g.add(glow);
  g.userData.glow = glow;
  return g;
}

// ---------- tokens ----------
const tokenMats = {};
function tokenMat(kind) {
  if (!tokenMats[kind]) {
    const conf = {
      star:      { color: 0xc9a35c, emissive: 0xffc46a, ei: 1.4, metal: 0.8 },
      bell:      { color: 0xb08d4a, emissive: 0xd8a850, ei: 1.0, metal: 0.9 },
      tree:      { color: 0x2f7a3d, emissive: 0x4fd07a, ei: 0.9, metal: 0.1 },
      snowflake: { color: 0x9fc4d8, emissive: 0xbfe4ff, ei: 1.3, metal: 0.2 },
    }[kind];
    tokenMats[kind] = new THREE.MeshStandardMaterial({
      color: conf.color, emissive: conf.emissive, emissiveIntensity: conf.ei,
      roughness: 0.3, metalness: conf.metal,
    });
  }
  return tokenMats[kind];
}

export function makeToken(kind) {
  const g = new THREE.Group();
  const mat = tokenMat(kind);
  let core;
  if (kind === 'star') {
    core = new THREE.Mesh(new THREE.OctahedronGeometry(0.085), mat);
  } else if (kind === 'bell') {
    core = new THREE.Group();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), mat);
    dome.position.y = 0.02;
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), mat);
    crown.position.y = 0.095;
    const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), mat);
    clapper.position.y = -0.045;
    core.add(dome, crown, clapper);
  } else if (kind === 'tree') {
    core = new THREE.Group();
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.1, 8), mat); c1.position.y = 0.0;
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.09, 8), mat); c2.position.y = 0.07;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.04, 6), MAT.brass); trunk.position.y = -0.06;
    core.add(c1, c2, trunk);
  } else {
    core = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.17, 0.015), mat);
      arm.rotation.z = (i * Math.PI) / 3;
      core.add(arm);
      for (const s of [-1, 1]) {
        const tip = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.012, 0.012), mat);
        tip.position.set(Math.sin(arm.rotation.z) * 0.055 * s, Math.cos(arm.rotation.z) * 0.055 * s, 0);
        tip.rotation.z = arm.rotation.z + Math.PI / 4;
        core.add(tip);
      }
    }
  }
  core.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
  g.add(core);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture(kind === 'snowflake' ? '190,230,255' : kind === 'tree' ? '120,230,150' : '255,210,130'),
    transparent: true, opacity: 0.65, depthWrite: false,
  }));
  glow.scale.set(0.55, 0.55, 1);
  g.add(glow);
  g.userData.glow = glow;
  g.userData.core = core;
  return g;
}

// ---------- small helpers ----------
export function glowSprite(colorRGB, scale = 0.5, opacity = 0.5) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture(colorRGB), transparent: true, opacity, depthWrite: false,
  }));
  s.scale.set(scale, scale, 1);
  return s;
}

export function plane(w, h, mat) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  return m;
}