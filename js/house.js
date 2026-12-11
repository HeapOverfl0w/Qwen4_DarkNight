// ============ DARK NIGHT — the house itself ============
import * as THREE from 'three';
import { plankTexture, woodTexture, wallpaperTexture, frostTexture, glowTexture } from './textures.js';

export const WALL_H = 3.4;
const THICK = 0.4;

// Room quadrants (for reference):
//   study  x[0,12]   z[-12,0]      bedroom x[-12,0] z[-12,0]
//   foyer  x[0,12]   z[0,12]       living  x[-12,0] z[0,12]
// Front door: south wall, x=6. Interior doorways: 2.4 wide.

export function buildHouse(scene, colliders) {
  const root = new THREE.Group();
  scene.add(root);

  scene.background = new THREE.Color(0x04060c);
  scene.fog = new THREE.FogExp2(0x060910, 0.02);

  const wallMat = new THREE.MeshStandardMaterial({
    map: wallpaperTexture(), roughness: 0.92, metalness: 0,
  });
  const beamMat = new THREE.MeshStandardMaterial({
    map: woodTexture('#3a2c1e', '#241a10'), roughness: 0.95,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    map: woodTexture('#4a3826', '#2e2114'), roughness: 0.9,
  });

  const box = (w, h, d, mat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.castShadow = true; m.receiveShadow = true;
    return m;
  };

  // ---------- wall builder with openings ----------
  // axis 'x': runs along X at z=at.  axis 'z': runs along Z at x=at.
  function wall({ axis, at, from, to, openings = [], mat = wallMat }) {
    const g = new THREE.Group();
    const sorted = [...openings].sort((a, b) => a.center - b.center);
    let cursor = from;

    const addPanel = (a, b, y0, y1) => {
      const len = b - a, hgt = y1 - y0;
      if (len <= 0.01 || hgt <= 0.01) return;
      const m = axis === 'x'
        ? box(len, hgt, THICK, mat)
        : box(THICK, hgt, len, mat);
      const mid = (a + b) / 2, ymid = (y0 + y1) / 2;
      if (axis === 'x') m.position.set(mid, ymid, at);
      else m.position.set(at, ymid, mid);
      g.add(m);
      // only panels that reach the floor block walking; lintels above a
      // doorway/window must not seal the opening (colliders are 2D footprints)
      if (y0 < 1.8) colliders.push(axis === 'x'
        ? { x0: a, x1: b, z0: at - THICK / 2, z1: at + THICK / 2 }
        : { x0: at - THICK / 2, x1: at + THICK / 2, z0: a, z1: b });
    };

    for (const op of sorted) {
      const o0 = op.center - op.width / 2, o1 = op.center + op.width / 2;
      if (o0 > cursor) addPanel(cursor, o0, 0, WALL_H);
      const bottom = op.bottom ?? 0, top = op.top ?? WALL_H;
      if (bottom > 0.01) addPanel(o0, o1, 0, bottom);
      if (top < WALL_H - 0.01) addPanel(o0, o1, top, WALL_H);
      cursor = o1;
    }
    if (cursor < to) addPanel(cursor, to, 0, WALL_H);
    root.add(g);
    return g;
  }

  // ---------- windows ----------
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x9fc0d6, transparent: true, opacity: 0.13,
    roughness: 0.12, metalness: 0, side: THREE.DoubleSide,
  });
  const frostMat = new THREE.MeshBasicMaterial({
    map: frostTexture(), transparent: true, opacity: 0.55,
    depthWrite: false, side: THREE.DoubleSide,
  });

  function windowUnit({ axis, at, center, width, bottom, top, curtains = true }) {
    const g = new THREE.Group();
    const h = top - bottom, w = width;
    const inward = axis === 'x' ? (at > 0 ? -1 : 1) : (at > 0 ? -1 : 1);
    const faceZ = at + inward * (THICK / 2 + 0.02);

    // frame
    const ft = 0.12;
    const mk = (bw, bh, px, py) => {
      const m = axis === 'x' ? box(bw, bh, 0.16, trimMat) : box(0.16, bh, bw, trimMat);
      m.position.set(axis === 'x' ? px : at, py, axis === 'x' ? at : px);
      g.add(m);
    };
    if (axis === 'x') {
      mk(w + ft * 2, ft, center, bottom - ft / 2);
      mk(w + ft * 2, ft, center, top + ft / 2);
      mk(ft, h + ft * 2, center - w / 2 - ft / 2, bottom + h / 2);
      mk(ft, h + ft * 2, center + w / 2 + ft / 2, bottom + h / 2);
      // muntins
      const mv = box(0.05, h, 0.06, trimMat); mv.position.set(center, bottom + h / 2, at); g.add(mv);
      const mh = box(w, 0.05, 0.06, trimMat); mh.position.set(center, bottom + h / 2, at); g.add(mh);
      // glass
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glassMat);
      glass.position.set(center, bottom + h / 2, at);
      g.add(glass);
      const frost = new THREE.Mesh(new THREE.PlaneGeometry(w, h), frostMat);
      frost.position.set(center, bottom + h / 2, faceZ + inward * 0.015);
      g.add(frost);
      // sill
      const sill = box(w + 0.5, 0.09, THICK + 0.55, trimMat);
      sill.position.set(center, bottom - 0.02, at + inward * 0.18);
      g.add(sill);
      // curtains
      if (curtains) for (const s of [-1, 1]) {
        const c = box(0.55, h + 0.7, 0.14, new THREE.MeshStandardMaterial({ color: 0x5c2a2e, roughness: 0.95 }));
        c.position.set(center + s * (w / 2 + 0.28), bottom + h / 2 + 0.15, at + inward * 0.3);
        c.rotation.y = s * inward * 0.16;
        g.add(c);
      }
      // outdoor snow ledge
      const ledge = box(w + 0.3, 0.12, 0.5, new THREE.MeshStandardMaterial({ color: 0xaebccb, roughness: 1 }));
      ledge.position.set(center, bottom - 0.08, at - inward * 0.3);
      g.add(ledge);
    } else {
      // z-axis: widths run along z
      const f = (lenZ, lenY, pz, py) => {
        const m = box(0.16, lenY, lenZ, trimMat);
        m.position.set(at, py, pz);
        g.add(m);
      };
      f(w + ft * 2, ft, center, bottom - ft / 2);
      f(w + ft * 2, ft, center, top + ft / 2);
      f(ft, h + ft * 2, center - w / 2 - ft / 2, bottom + h / 2);
      f(ft, h + ft * 2, center + w / 2 + ft / 2, bottom + h / 2);
      const mv = box(0.06, h, 0.05, trimMat); mv.position.set(at, bottom + h / 2, center); g.add(mv);
      const mh = box(0.06, 0.05, w, trimMat); mh.position.set(at, bottom + h / 2, center); g.add(mh);
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glassMat);
      glass.rotation.y = Math.PI / 2;
      glass.position.set(at, bottom + h / 2, center);
      g.add(glass);
      const frost = new THREE.Mesh(new THREE.PlaneGeometry(w, h), frostMat);
      frost.rotation.y = Math.PI / 2;
      frost.position.set(at + inward * 0.035, bottom + h / 2, center);
      g.add(frost);
      const sill = box(THICK + 0.55, 0.09, w + 0.5, trimMat);
      sill.position.set(at + inward * 0.18, bottom - 0.02, center);
      g.add(sill);
      if (curtains) for (const s of [-1, 1]) {
        const c = box(0.14, h + 0.7, 0.55, new THREE.MeshStandardMaterial({ color: 0x5c2a2e, roughness: 0.95 }));
        c.position.set(at + inward * 0.3, bottom + h / 2 + 0.15, center + s * (w / 2 + 0.28));
        c.rotation.x = -s * inward * 0.12;
        g.add(c);
      }
      const ledge = box(0.5, 0.12, w + 0.3, new THREE.MeshStandardMaterial({ color: 0xaebccb, roughness: 1 }));
      ledge.position.set(at - inward * 0.3, bottom - 0.08, center);
      g.add(ledge);
    }
    root.add(g);
  }

  const W = { width: 2.4, bottom: 0.95, top: 2.55 };
  const S = { width: 1.5, bottom: 1.15, top: 2.45 };

  // ---------- exterior walls ----------
  // south (front door at x=6)
  wall({ axis: 'x', at: 12, from: -12.2, to: 12.2, openings: [
    { center: 6, width: 2.3, top: 2.65 },
    { center: -6, ...W },
    { center: 10.4, ...S },
  ]});
  // north
  wall({ axis: 'x', at: -12, from: -12.2, to: 12.2, openings: [
    { center: -6, ...W },
    { center: 6, ...W },
  ]});
  // west (bedroom window only — living room wall holds the fireplace)
  wall({ axis: 'z', at: -12, from: -12.2, to: 12.2, openings: [
    { center: -6, ...W },
  ]});
  // east
  wall({ axis: 'z', at: 12, from: -12.2, to: 12.2, openings: [
    { center: -6, ...W },
    { center: 6, ...S },
  ]});

  // ---------- interior walls ----------
  wall({ axis: 'z', at: 0, from: -12, to: 12, openings: [
    { center: -6, width: 2.4, top: 2.6 },   // bedroom <-> study
    { center: 6, width: 2.4, top: 2.6 },    // living <-> foyer
  ]});
  wall({ axis: 'x', at: 0, from: -12, to: 12, openings: [
    { center: -6, width: 2.4, top: 2.6 },   // bedroom <-> living
    { center: 6, width: 2.4, top: 2.6 },    // study <-> foyer
  ]});

  // doorway trim
  function doorwayTrim(axis, at, center) {
    const g = new THREE.Group();
    const JH = 2.6, JW = 2.4, t = 0.14;
    if (axis === 'x') {
      const l = box(t, JH, THICK + 0.1, trimMat); l.position.set(center - JW / 2 - t / 2, JH / 2, at);
      const r = box(t, JH, THICK + 0.1, trimMat); r.position.set(center + JW / 2 + t / 2, JH / 2, at);
      const top = box(JW + t * 2, t, THICK + 0.1, trimMat); top.position.set(center, JH + t / 2, at);
      g.add(l, r, top);
    } else {
      const l = box(THICK + 0.1, JH, t, trimMat); l.position.set(at, JH / 2, center - JW / 2 - t / 2);
      const r = box(THICK + 0.1, JH, t, trimMat); r.position.set(at, JH / 2, center + JW / 2 + t / 2);
      const top = box(THICK + 0.1, t, JW + t * 2, trimMat); top.position.set(at, JH + t / 2, center);
      g.add(l, r, top);
    }
    root.add(g);
  }
  doorwayTrim('z', 0, -6); doorwayTrim('z', 0, 6);
  doorwayTrim('x', 0, -6); doorwayTrim('x', 0, 6);
  doorwayTrim('x', 12, 6); // front door frame

  // ---------- windows ----------
  windowUnit({ axis: 'x', at: 12, center: -6, ...W });   // living, south
  windowUnit({ axis: 'x', at: 12, center: 10.4, ...S }); // foyer, south
  windowUnit({ axis: 'x', at: -12, center: -6, ...W });  // bedroom, north
  windowUnit({ axis: 'x', at: -12, center: 6, ...W });   // study, north
  windowUnit({ axis: 'z', at: -12, center: -6, ...W });  // bedroom, west
  windowUnit({ axis: 'z', at: 12, center: -6, ...W, curtains: false });  // study, east (bookshelf stands here; curtains would hide the poem card)
  windowUnit({ axis: 'z', at: 12, center: 6, ...S });    // foyer, east

  // ---------- floors & ceiling ----------
  const floorMat = new THREE.MeshStandardMaterial({
    map: plankTexture('#6a5138', '#4a3826'), roughness: 0.85, metalness: 0.02,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(24.4, 24.4), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(24.4, 24.4), new THREE.MeshStandardMaterial({
    map: woodTexture('#3a2c1e', '#241a10'), roughness: 1,
  }));
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = WALL_H;
  root.add(ceil);

  // ceiling beams
  for (const [cx, cz] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) {
    for (const off of [-3, 3]) {
      const b = box(23.6, 0.24, 0.34, beamMat);
      b.position.set(cx, WALL_H - 0.13, cz + off);
      b.castShadow = false;
      root.add(b);
    }
  }

  // ---------- the world outside ----------
  const snowGround = new THREE.Mesh(
    new THREE.CircleGeometry(170, 48),
    new THREE.MeshStandardMaterial({ color: 0x8b9cae, roughness: 1 })
  );
  snowGround.rotation.x = -Math.PI / 2;
  snowGround.position.y = -0.06;
  snowGround.receiveShadow = true;
  root.add(snowGround);

  // drifts against the house (kept entirely outside the wall faces at ±12.2)
  const driftMat = new THREE.MeshStandardMaterial({ color: 0x9fadbe, roughness: 1 });
  for (const [x, z, sx, sz] of [
    [-13.3, 4, 1.1, 4.5], [13.3, -4, 1.1, 3.5], [-4, 13.3, 4.5, 1.1], [3, -13.3, 4, 1.1],
    [-13.3, -8, 1.1, 3], [8, 13.3, 2.6, 1.1], [6.2, 13.6, 2.0, 1.0],
  ]) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), driftMat);
    d.scale.set(sx, 0.55, sz);
    d.position.set(x, 0.02, z);
    d.receiveShadow = true;
    root.add(d);
  }

  // dead trees
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x232c38, roughness: 1 });
  function deadTree(x, z, s) {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * s, 0.3 * s, 4.4 * s, 6), barkMat);
    trunk.position.y = 2.2 * s;
    trunk.castShadow = true;
    g.add(trunk);
    const n = 5 + (Math.random() * 4 | 0);
    for (let i = 0; i < n; i++) {
      const len = (1.2 + Math.random() * 2.2) * s;
      const br = new THREE.Mesh(new THREE.CylinderGeometry(0.02 * s, 0.08 * s, len, 5), barkMat);
      const a = Math.random() * Math.PI * 2;
      const tilt = 0.5 + Math.random() * 0.9;
      br.position.set(Math.cos(a) * len * 0.3 * Math.sin(tilt), (1.6 + Math.random() * 2.4) * s, Math.sin(a) * len * 0.3 * Math.sin(tilt));
      br.rotation.z = Math.cos(a) * tilt;
      br.rotation.x = -Math.sin(a) * tilt;
      g.add(br);
    }
    g.position.set(x, 0, z);
    g.rotation.y = Math.random() * 7;
    root.add(g);
  }
  const treeSpots = [
    [-26, 18, 1.4], [-38, -6, 1.8], [-24, -30, 1.5], [6, -34, 1.7], [30, -20, 1.3],
    [36, 8, 1.6], [24, 30, 1.2], [-8, 36, 1.5], [-34, 30, 1.3], [44, -34, 2], [-48, 10, 1.6],
  ];
  for (const [x, z, s] of treeSpots) deadTree(x, z, s);

  // moon + glow + stars
  const moon = new THREE.Mesh(
    new THREE.CircleGeometry(7, 32),
    new THREE.MeshBasicMaterial({ color: 0xe9eef5, fog: false })
  );
  moon.position.set(-90, 62, -130);
  moon.lookAt(0, 0, 0);
  root.add(moon);

  const moonGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture('210,225,240'), transparent: true, opacity: 0.55, fog: false, depthWrite: false,
  }));
  moonGlow.scale.set(70, 70, 1);
  moonGlow.position.copy(moon.position);
  root.add(moonGlow);

  {
    const starGeo = new THREE.BufferGeometry();
    const pos = new Float32Array(900 * 3);
    for (let i = 0; i < 900; i++) {
      const a = Math.random() * Math.PI * 2;
      const e = Math.random() * Math.PI * 0.48 + 0.06;
      const r = 260;
      pos[i * 3] = Math.cos(a) * Math.cos(e) * r;
      pos[i * 3 + 1] = Math.sin(e) * r;
      pos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * r;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({
      color: 0xcfd8e4, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.75, fog: false, depthWrite: false,
    }));
    root.add(stars);
  }

  // moonlight — casts window-shaped light pools through the glass
  const moonLight = new THREE.DirectionalLight(0x93a9c8, 1.7);
  moonLight.position.set(-52, 38, -74);
  moonLight.target.position.set(4, 0, 4);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(2048, 2048);
  moonLight.shadow.camera.left = -20; moonLight.shadow.camera.right = 20;
  moonLight.shadow.camera.top = 20; moonLight.shadow.camera.bottom = -20;
  moonLight.shadow.camera.near = 20; moonLight.shadow.camera.far = 180;
  moonLight.shadow.bias = -0.0004;
  moonLight.shadow.normalBias = 0.03;
  scene.add(moonLight, moonLight.target);

  // lantern outside the front door
  const lanternPost = new THREE.Group();
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 2.5, 6), barkMat);
  post.position.y = 1.25; post.castShadow = true;
  const lamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.4, 0.3),
    new THREE.MeshStandardMaterial({ color: 0x2a2018, emissive: 0xffb46a, emissiveIntensity: 1.6, roughness: 0.6 })
  );
  lamp.position.y = 2.55;
  const lanternLight = new THREE.PointLight(0xffa860, 6, 18, 2);
  lanternLight.position.set(0, 2.55, 0);
  lanternPost.add(post, lamp, lanternLight);
  lanternPost.position.set(8.4, 0, 13.6);
  root.add(lanternPost);

  // ---------- falling snow ----------
  const SNOW_N = 2400;
  const snowGeo = new THREE.BufferGeometry();
  const snowPos = new Float32Array(SNOW_N * 3);
  const snowVel = new Float32Array(SNOW_N);
  const snowPhase = new Float32Array(SNOW_N);
  for (let i = 0; i < SNOW_N; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * 150;
    snowPos[i * 3 + 1] = Math.random() * 40;
    snowPos[i * 3 + 2] = (Math.random() - 0.5) * 150;
    snowVel[i] = 1.1 + Math.random() * 1.6;
    snowPhase[i] = Math.random() * Math.PI * 2;
  }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({
    color: 0xe4ecf4, size: 0.15, transparent: true, opacity: 0.85,
    depthWrite: false, sizeAttenuation: true,
  }));
  root.add(snow);

  // ---------- indoor dust ----------
  const DUST_N = 420;
  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(DUST_N * 3);
  for (let i = 0; i < DUST_N; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 23;
    dustPos[i * 3 + 1] = 0.2 + Math.random() * 3;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 23;
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
    color: 0xbfae94, size: 0.026, transparent: true, opacity: 0.16, depthWrite: false,
  }));
  root.add(dust);

  // ---------- per-frame ----------
  function update(t, dt) {
    // snowfall
    const p = snowGeo.attributes.position.array;
    for (let i = 0; i < SNOW_N; i++) {
      p[i * 3 + 1] -= snowVel[i] * dt;
      p[i * 3] += Math.sin(t * 0.7 + snowPhase[i]) * dt * 0.55;
      if (p[i * 3 + 1] < 0) {
        p[i * 3 + 1] = 40;
        p[i * 3] = (Math.random() - 0.5) * 150;
        p[i * 3 + 2] = (Math.random() - 0.5) * 150;
      }
    }
    snowGeo.attributes.position.needsUpdate = true;

    // dust drift
    const dp = dustGeo.attributes.position.array;
    for (let i = 0; i < DUST_N; i++) {
      dp[i * 3 + 1] += Math.sin(t * 0.3 + i) * dt * 0.02;
      dp[i * 3] += Math.cos(t * 0.2 + i * 1.7) * dt * 0.015;
    }
    dustGeo.attributes.position.needsUpdate = true;

    // lantern flicker (weak, it's dying in the cold)
    lanternLight.intensity = 6 + Math.sin(t * 9.3) * 0.35 + Math.sin(t * 23.7) * 0.2;
  }

  return { root, update, moonLight, lanternLight };
}