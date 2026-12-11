// ============ DARK NIGHT — main ============
import * as THREE from 'three';
import { buildHouse } from './house.js';
import { buildFoyerAndLiving } from './props.js';
import { buildStudyAndBedroom } from './rooms.js';
import { createPicker } from './interaction.js';
import { timeUniform, updateTweens } from './buildkit.js';
import * as UI from './ui.js';
import { state, save, load, hasSave, resetProgress, tokensHeld, LORE_TOTAL } from './state.js';
import { initAudio, resumeContext, setVolume, sfx, startMusicBoxLoop } from './audio.js';

const EYE = 1.62;
const RADIUS = 0.34;

// ---------- renderer / scene ----------
const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.55;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.05, 600);
camera.rotation.order = 'YXZ';

// base fill so unlit corners aren't pure void
scene.add(new THREE.HemisphereLight(0x44566e, 0x191a20, 2.5));
scene.add(new THREE.AmbientLight(0x232a38, 0.85));

// faint bounce lights, one per room, so geometry reads in the dark
const bounce = [
  [6, 2.6, 6, 0x5a6a80, 2.2, 11],     // foyer
  [-6, 2.6, 6, 0x6a5a48, 2.6, 11],     // living (warm, from the fire)
  [6, 2.6, -6, 0x5a6070, 2.0, 11],     // study
  [-6, 2.5, -6, 0x6a7a94, 3.6, 11],   // bedroom (cold)
];
for (const [x, y, z, c, i, d] of bounce) {
  const bl = new THREE.PointLight(c, i, d, 2);
  bl.position.set(x, y, z);
  scene.add(bl);
}

// ---------- build the world ----------
const colliders = [];
const house = buildHouse(scene, colliders);
const p1 = buildFoyerAndLiving(scene, colliders);
const p2 = buildStudyAndBedroom(scene, colliders);

const picker = createPicker(camera);
{
  const blockers = [];
  for (const r of [house.root, p1.root, p2.root]) {
    r.traverse(o => {
      if (o.isMesh && o.material && !o.material.transparent && o.material.type !== 'ShaderMaterial') {
        blockers.push(o);
      }
    });
  }
  // manual list for the picker (it keeps its own copy)
  picker.setBlockersFromList(blockers);
}

// ---------- player ----------
const player = { x: 6, z: 10.6, yaw: 0, pitch: 0 };
const keys = new Set();
let mode = 'title'; // title | play | pause | end
let locked = false;
let sensitivity = 1.0;
let bobDist = 0;
let stepAlt = false;

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

function movePlayer(dx, dz) {
  let px = player.x + dx, pz = player.z + dz;
  for (let iter = 0; iter < 2; iter++) {
    for (const c of colliders) {
      const cx = clamp(px, c.x0, c.x1);
      const cz = clamp(pz, c.z0, c.z1);
      const ddx = px - cx, ddz = pz - cz;
      const d2 = ddx * ddx + ddz * ddz;
      if (d2 < RADIUS * RADIUS) {
        if (d2 > 1e-8) {
          const d = Math.sqrt(d2);
          px = cx + (ddx / d) * RADIUS;
          pz = cz + (ddz / d) * RADIUS;
        } else {
          // dead center inside: push out along smallest penetration
          const pushL = px - c.x0 + RADIUS, pushR = c.x1 - px + RADIUS;
          const pushB = pz - c.z0 + RADIUS, pushF = c.z1 - pz + RADIUS;
          const m = Math.min(pushL, pushR, pushB, pushF);
          if (m === pushL) px = c.x0 - RADIUS;
          else if (m === pushR) px = c.x1 + RADIUS;
          else if (m === pushB) pz = c.z0 - RADIUS;
          else pz = c.z1 + RADIUS;
        }
      }
    }
  }
  player.x = clamp(px, -11.55, 11.55);
  player.z = clamp(pz, -11.55, 11.55);
}

// ---------- pointer lock ----------
function requestLock() {
  canvas.requestPointerLock = canvas.requestPointerLock || canvas.mozRequestPointerLock;
  canvas.requestPointerLock();
}

document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === canvas;
  if (locked) {
    if (mode === 'pause' || mode === 'title') {
      mode = 'play';
      UI.showScreen(null);
      UI.setHint(true);
      setTimeout(() => UI.setHint(false), 14000);
    }
  } else if (mode === 'play') {
    mode = 'pause';
    UI.showScreen('pause-screen');
  }
});

document.addEventListener('mousemove', (e) => {
  if (!locked || mode !== 'play') return;
  player.yaw -= e.movementX * 0.0022 * sensitivity;
  player.pitch -= e.movementY * 0.0022 * sensitivity;
  player.pitch = clamp(player.pitch, -1.45, 1.45);
});

// ---------- input ----------
const TEST_MODE = new URLSearchParams(location.search).has('test');

// test-only state jump so browser resets don't cost a full re-setup
if (TEST_MODE) {
  const jump = new URLSearchParams(location.search).get('state');
  if (jump) {
    const has = (k) => jump.split(',').includes(k);
    if (has('clock')) { state.clockSolved = true; state.clockHalfHours = 2; }
    if (has('snow')) state.tokens.snowflake = true;
    if (has('tree')) { state.treeLit = true; state.treeProgress = 4; }
    if (has('books')) { state.booksPulled = [0, 1, 2]; state.booksSolved = true; }
    if (has('key')) state.hasSmallKey = true;
    if (has('drawer')) state.drawerOpen = true;
    if (has('star')) state.tokens.star = true;
    if (has('bell')) state.tokens.bell = true;
    if (has('treetoken')) state.tokens.tree = true;
    if (has('door')) state.doorOpen = true;
    save();
  }
}

document.addEventListener('keydown', (e) => {
  if (e.code === 'F3') { e.preventDefault(); debugOn = !debugOn; return; }
  if (mode === 'pause' && e.code === 'Escape') { resumeGame(); return; }
  if (TEST_MODE) {
    if (e.code === 'KeyG') { // test: place at the foyer side of the living doorway, face it
      player.x = 2; player.z = 6; player.yaw = Math.PI / 2; player.pitch = 0;
      return;
    }
    if (e.code === 'KeyH') { // test: walk 0.7m forward through whatever lies ahead
      const sin = Math.sin(player.yaw), cos = Math.cos(player.yaw);
      movePlayer(-sin * 0.7, -cos * 0.7);
      UI.showToast(`nudged to ${player.x.toFixed(2)}, ${player.z.toFixed(2)}`, 2500);
      return;
    }
    if (e.code === 'ArrowLeft') { player.yaw += 0.22; return; }
    if (e.code === 'ArrowRight') { player.yaw -= 0.22; return; }
    if (e.code === 'ArrowUp' && e.shiftKey) { player.pitch = Math.min(1.45, player.pitch + 0.15); return; }
    if (e.code === 'ArrowDown' && e.shiftKey) { player.pitch = Math.max(-1.45, player.pitch - 0.15); return; }
    if (e.code === 'KeyR') {
      scene.traverse(o => {
        if (o.isMesh && o.geometry && o.geometry.type === 'PlaneGeometry' && o.position.y < 0.05) {
          o.visible = !o.visible;
        }
      });
      return;
    }
    if (e.code === 'KeyY') {
      scene.traverse(o => {
        if (o.isMesh && o.material && o.material.type === 'ShaderMaterial') o.visible = !o.visible;
      });
      return;
    }
    const spots = {
      Digit1: [6, 10.6, 0],
      Digit2: [-6, 6, Math.PI / 2],        // living, facing the fire
      Digit3: [6, -6, 0],                  // study, facing the desk
      Digit4: [-6, -6, Math.PI / 2],       // bedroom, facing the bed
      Digit5: [-8.3, 8.1, -8.98, 1.05, 10.32],   // tree stand, aim green bulb
      Digit6: [8.2, 6, 11.11, 2.12, 6],            // at the clock, aim face
      Digit7: [6, 9.3, 6, 1.4, 11.95],            // at the front door
      Digit8: [9.8, -6, 11.53, 2.28, -6.9],       // at the bookshelf, aim blank book
      Digit9: [-9.6, -4.4, -10.89, 0.5, -4.3],    // at the nightstand, aim drawer
      Digit0: [-6, 9.5, Math.PI],          // living, facing the south window
    };
    const aimAt = (tx, ty, tz) => {
      const dx = tx - player.x, dy = ty - EYE, dz = tz - player.z;
      player.yaw = Math.atan2(-dx, -dz);
      player.pitch = Math.atan2(dy, Math.hypot(dx, dz));
    };
    const aims = {
      F4: [-11.2, 10.9, -10.28, 1.55, 10.15],  // west side of tree, red bulb
      F5: [-8.5, 8.5, -9.1, 2.05, 9.1],        // south-east side, gold bulb
      F6: [-9.9, 10.7, -9.75, 2.5, 9.95],      // south side, white bulb
      F7: [-8.45, 8.45, -9.6, 3.3, 9.6],  // star on the tree, steep stand
      F8: [11.53, 1.24, -5.6],    // red book
      F9: [11.53, 0.61, -6.5],    // green book
      F10: [-7.6, 7.6, -8.21, 0.62, 10.64],  // stand back from tree, aim key on box rim
      F11: [-9.3, 1.55, 9.35],    // opened stand box body
      F12: [10.91, 0.3, 6],       // snowflake token on the clock base
      F13: [-7.4, 6.6, -9.6, 1.9, 9.6],   // step back from the lit tree
      F14: [9.9, -6, 11.05, 0.2, -6],   // bookshelf stand, aim bell in tray (low)
      F15: [-10.3, -4.4, -10.68, 0.5, -4.3],  // nightstand, steep aim at token in opened drawer
      F16: [9.6, -3.4, 11.74, 1.75, -4.1],    // study, look at the poem card on the east wall
    };
    const s = spots[e.code];
    if (s) {
      player.x = s[0]; player.z = s[1];
      if (s.length === 5) aimAt(s[2], s[3], s[4]); else { player.yaw = s[2]; player.pitch = 0; }
      return;
    }
    const a = aims[e.code];
    if (a) {
      if (a.length === 5) { player.x = a[0]; player.z = a[1]; aimAt(a[2], a[3], a[4]); }
      else aimAt(a[0], a[1], a[2]);
      return;
    }
  }
  keys.add(e.code);
  if ((e.code === 'KeyE' || e.code === 'Enter') && mode === 'play' && (locked || TEST_MODE) && hovered) {
    doInteract();
  }
});
document.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => keys.clear());

canvas.addEventListener('mousedown', (e) => {
  if (e.button !== 0) return;
  if (mode === 'play' && !locked) { requestLock(); return; }
  if (mode === 'play' && locked && hovered) doInteract();
});
canvas.addEventListener('contextmenu', e => e.preventDefault());

function doInteract() {
  if (!hovered) return;
  sfx.click();
  try { hovered.item.handler(); } catch (err) { console.error(err); }
}

// ---------- hover / highlight ----------
let hovered = null;
let hoverTimer = 0;

function updateHover(dt) {
  hoverTimer -= dt;
  if (hoverTimer > 0) return;
  hoverTimer = 1 / 30; // 30 Hz
  const hit = ((mode === 'play' && locked) || TEST_MODE) ? picker.pick() : null;
  const name = hit ? hit.item.name : null;
  if ((hovered ? hovered.item.name : null) !== name) {
    hovered = hit;
    UI.setInteractLabel(name);
    UI.setCrosshairHot(!!hit);
    if (hit) sfx.hover();
  }
}

// ---------- flow ----------
function beginGame(fresh) {
  initAudio();
  resumeContext();
  if (fresh) resetProgress();
  UI.buildInventory();
  p1.applyState();
  p2.applyState();
  p1.refreshObjective();
  UI.setLore(state.loreFound.length, LORE_TOTAL);
  player.x = 6; player.z = 10.6; player.yaw = 0; player.pitch = 0;
  if (state.doorOpen) {
    mode = 'end';
    UI.showScreen('end-screen');
    UI.showEnding(state.loreFound.length >= LORE_TOTAL);
    return;
  }
  mode = 'play';
  UI.showScreen(null);
  UI.setHint(true);
  setTimeout(() => UI.setHint(false), 14000);
  UI.showToast(state.loreFound.length === 0
    ? 'The door locked itself behind you. The house is cold, the storm is bad, and the front door wants four tokens you have not met yet.'
    : 'You are back. The house remembers.', 8000);
  requestLock();
}

function resumeGame() {
  if (mode !== 'pause') return;
  mode = 'play';
  UI.showScreen(null);
  requestLock();
}

UI.initUI({
  onBegin: () => beginGame(true),
  onContinue: () => { load(); beginGame(false); },
  onResume: resumeGame,
  onReset: () => { resetProgress(); location.reload(); },
  onTitle: () => {
    mode = 'title';
    if (document.pointerLockElement) document.exitPointerLock();
    UI.showScreen('title-screen');
    UI.setInteractLabel(null);
  },
  onAgain: () => {
    UI.fade(false, { dur: 1500 });
    mode = 'play';
    UI.showScreen(null);
    UI.setHint(true);
    setTimeout(() => UI.setHint(false), 8000);
    requestLock();
  },
  onVolume: (v) => setVolume(v),
  onSens: (v) => { sensitivity = v; },
});

if (hasSave()) {
  document.getElementById('btn-continue').classList.remove('hidden');
}
UI.showScreen('title-screen');

// ---------- debug ----------
let debugOn = false;
let fpsSmooth = 60;

// ---------- ambient creaks ----------
let creakTimer = 18 + Math.random() * 30;

// ---------- main loop ----------
const clock = new THREE.Clock();
let elapsed = 0;
let titleAngle = 0.6;

function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;
  timeUniform.value = elapsed;

  updateTweens(dt);
  house.update(elapsed, dt);
  for (const f of p1.animators) f(elapsed, dt);
  for (const f of p2.animators) f(elapsed, dt);

  if (mode === 'title') {
    // slow drift through the foyer behind the title card
    titleAngle += dt * 0.05;
    const cx = 6.2 + Math.cos(titleAngle) * 3.4;
    const cz = 6.5 + Math.sin(titleAngle) * 3.4;
    camera.position.set(cx, 1.7 + Math.sin(titleAngle * 0.7) * 0.15, cz);
    camera.lookAt(7.5, 1.35, 4.5);
  } else if (mode === 'play') {
    // movement
    let fx = 0, fz = 0;
    if (keys.has('KeyW') || keys.has('ArrowUp')) fz += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) fz -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) fx += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) fx -= 1;
    const speed = (keys.has('ShiftLeft') || keys.has('ShiftRight')) ? 1.55 : 3.1;
    if (fx || fz) {
      const len = Math.hypot(fx, fz);
      fx /= len; fz /= len;
      const sin = Math.sin(player.yaw), cos = Math.cos(player.yaw);
      const forward = { x: -sin, z: -cos };
      const right = { x: cos, z: -sin };
      const mx = (right.x * fx + forward.x * fz) * speed * dt;
      const mz = (right.z * fx + forward.z * fz) * speed * dt;
      movePlayer(mx, mz);
      // footsteps + bob
      bobDist += Math.hypot(mx, mz);
      if (bobDist > 0.62) {
        bobDist = 0;
        stepAlt = !stepAlt;
        sfx.step(stepAlt);
      }
    }
    const bob = (fx || fz) ? Math.sin(elapsed * 9.2) * 0.018 : 0;
    camera.position.set(player.x, EYE + bob, player.z);
    camera.rotation.y = player.yaw;
    camera.rotation.x = player.pitch;

    state.playTime += dt;
    creakTimer -= dt;
    if (creakTimer <= 0) {
      creakTimer = 25 + Math.random() * 45;
      if (Math.random() < 0.7) sfx.creak();
    }
  } else if (mode === 'pause' || mode === 'end') {
    camera.position.set(player.x, EYE, player.z);
    camera.rotation.y = player.yaw;
    camera.rotation.x = player.pitch;
  }

  updateHover(dt);

  // fps
  fpsSmooth = fpsSmooth * 0.95 + (1 / Math.max(dt, 1e-4)) * 0.05;
  if (debugOn) {
    const flags = [
      `clock:${state.clockHalfHours}${state.clockSolved ? '✓' : ''}`,
      `tree:${state.treeProgress}/4${state.treeLit ? '✓' : ''}`,
      `books:${state.booksPulled.length}${state.booksSolved ? '✓' : ''}`,
      `key:${state.hasSmallKey ? 1 : 0}`,
      `drawer:${state.drawerOpen ? 1 : 0}`,
      `tok:${tokensHeld()}`,
      `lore:${state.loreFound.length}`,
      `calls:${renderer.info.render.calls}`,
      `tris:${renderer.info.render.triangles}`,
    ].join(' ');
    const cd = new THREE.Vector3();
    camera.getWorldDirection(cd);
    UI.setDebug(
      `DARK NIGHT debug — ${fpsSmooth.toFixed(0)} fps\n` +
      `pos ${player.x.toFixed(2)}, ${player.z.toFixed(2)}  yaw ${player.yaw.toFixed(2)}  pitch ${player.pitch.toFixed(2)}\n` +
      `hover ${hovered ? hovered.item.name : '-'}  dir ${cd.x.toFixed(2)},${cd.y.toFixed(2)},${cd.z.toFixed(2)}\n` +
      `mode ${mode}  ${flags}`
    );
  } else {
    UI.setDebug(null);
  }

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

frame();