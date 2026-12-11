// ============ DARK NIGHT — foyer & living room props + puzzles ============
import * as THREE from 'three';
import { registerInteract } from './interaction.js';
import {
  box, cyl, sphere, pushCollider, tween, easeOut, MAT, woodMat,
  makeFlameMaterial, makeCandle, makeToken, glowSprite, timeUniform,
} from './buildkit.js';
import { plankTexture, rugTexture, clockFaceTexture, paperTexture, paintingTexture, doorPlaqueTexture, brickTexture } from './textures.js';
import { state, save, tokensHeld, LORE_TOTAL } from './state.js';
import * as UI from './ui.js';
import { sfx } from './audio.js';

export const TREE_SEQUENCE = ['green', 'red', 'gold', 'white'];

export function buildFoyerAndLiving(scene, colliders) {
  const animators = [];
  const root = new THREE.Group();
  scene.add(root);
  const flameMat = makeFlameMaterial();
  const applyStateFns = [];

  const say = (t, d) => UI.showToast(t, d);

  function lore(id, text) {
    if (!state.loreFound.includes(id)) {
      state.loreFound.push(id);
      save();
      UI.setLore(state.loreFound.length, LORE_TOTAL);
      say(text, 7600);
    } else say(text, 5600);
  }

  function objective() {
    const n = tokensHeld();
    if (state.doorOpen) return '';
    if (n === 0) return 'Four sockets bar the front door. The house is full of what it keeps.';
    if (n < 4) return `${n} of 4 tokens — the door is waiting for the rest.`;
    return 'All four tokens. The front door is listening.';
  }
  function refreshObjective() { UI.setObjective(objective()); }

  function pickupToken(kind, mesh, msg) {
    state.tokens[kind] = true;
    save();
    UI.addToken(kind);
    sfx.tokenGet();
    say(msg, 6500);
    refreshObjective();
    const g = mesh;
    tween(0.9, k => {
      g.scale.setScalar(1 - k);
      g.rotation.y += 0.12;
      g.position.y += 0.004;
    }, { onDone: () => g.parent && g.parent.remove(g) });
  }

  // ============================================================
  //  FOYER
  // ============================================================

  // ---------- grandfather clock (east wall, faces -x) ----------
  {
    const g = new THREE.Group();
    g.position.set(11.35, 0, 6);
    g.rotation.y = -Math.PI / 2;
    root.add(g);

    const caseMat = woodMat('#4a3826');
    const back = box(1.1, 2.7, 0.09, caseMat); back.position.set(0, 1.35, -0.2);
    const sideL = box(0.09, 2.7, 0.5, caseMat); sideL.position.set(-0.52, 1.35, 0);
    const sideR = sideL.clone(); sideR.position.x = 0.52;
    const base = box(1.24, 0.55, 0.56, caseMat); base.position.set(0, 0.275, 0);
    const midTrim = box(1.16, 0.09, 0.54, caseMat); midTrim.position.set(0, 1.62, 0);
    const crown = box(1.3, 0.16, 0.6, caseMat); crown.position.set(0, 2.78, 0);
    const crownTop = box(1.1, 0.1, 0.5, caseMat); crownTop.position.set(0, 2.9, 0);
    g.add(back, sideL, sideR, base, midTrim, crown, crownTop);

    // face (cylinder cap: UVs land rotated, so spin the texture upright)
    const faceTex = clockFaceTexture();
    faceTex.center.set(0.5, 0.5);
    faceTex.rotation = Math.PI / 2;
    const faceMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.6 });
    const face = cyl(0.42, 0.42, 0.05, faceMat, 32);
    face.rotation.x = Math.PI / 2;
    face.position.set(0, 2.12, 0.24);
    g.add(face);
    const faceRing = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.03, 8, 32), MAT.brass);
    faceRing.position.set(0, 2.12, 0.26);
    g.add(faceRing);

    // hands (pivot groups)
    const handMat = new THREE.MeshStandardMaterial({ color: 0x14100c, roughness: 0.6 });
    const hourPivot = new THREE.Group();
    const hourHand = box(0.035, 0.2, 0.014, handMat, { cast: false });
    hourHand.position.y = 0.09;
    hourPivot.add(hourHand);
    hourPivot.position.set(0, 2.12, 0.28);
    const minPivot = new THREE.Group();
    const minHand = box(0.024, 0.31, 0.014, handMat, { cast: false });
    minHand.position.y = 0.145;
    minPivot.add(minHand);
    minPivot.position.set(0, 2.12, 0.29);
    g.add(hourPivot, minPivot);

    // pendulum chamber + glass
    const pendPivot = new THREE.Group();
    const rod = cyl(0.012, 0.012, 0.75, MAT.brass, 6); rod.position.y = -0.375;
    const bob = cyl(0.13, 0.13, 0.03, MAT.brass, 20);
    bob.rotation.x = Math.PI / 2; bob.position.y = -0.75;
    pendPivot.add(rod, bob);
    pendPivot.position.set(0, 1.55, 0.05);
    g.add(pendPivot);
    const glass = box(0.94, 1.25, 0.02, MAT.glassDim, { cast: false });
    glass.position.set(0, 1.05, 0.26);
    g.add(glass);

    // base compartment door (hinged at bottom)
    const compPivot = new THREE.Group();
    compPivot.position.set(0, 0.14, 0.29);
    const compDoor = box(0.7, 0.28, 0.03, caseMat);
    compDoor.position.y = 0.14;
    const knob = sphere(0.02, MAT.brass); knob.position.set(0, 0.24, 0.02);
    compPivot.add(compDoor, knob);
    g.add(compPivot);

    // snowflake token inside (hidden until solved)
    const tokenMesh = makeToken('snowflake');
    tokenMesh.position.set(0, 0.3, 0.44);
    tokenMesh.visible = false;
    g.add(tokenMesh);
    let tokenItem = null;

    function setClockAngles(fromH, toH, toM, dur = 0.5) {
      const h0 = hourPivot.rotation.z, m0 = minPivot.rotation.z;
      const h1 = -((toH % 12) / 12) * Math.PI * 2;
      const m1 = -(toM / 60) * Math.PI * 2;
      tween(dur, k => {
        hourPivot.rotation.z = h0 + (h1 - h0) * k;
        minPivot.rotation.z = m0 + (m1 - m0) * k;
      });
    }
    // initial: stopped at 8:00
    hourPivot.rotation.z = -(8 / 12) * Math.PI * 2;
    minPivot.rotation.z = 0;

    let clockBusy = false;
    registerInteract(g, {
      name: 'Grandfather clock',
      handler: () => {
        if (state.clockSolved) { say('The clock reads nine. Its voice is steady now.', 4000); return; }
        if (clockBusy) return;
        clockBusy = true;
        state.clockHalfHours++;
        save();
        sfx.click();
        setTimeout(() => sfx.click(), 140);
        const totalMin = 8 * 60 + state.clockHalfHours * 30;
        const H = Math.floor(totalMin / 60), M = totalMin % 60;
        setClockAngles(H, H, M, 0.55);
        setTimeout(() => {
          clockBusy = false;
          if (H === 9 && M === 0) {
            state.clockSolved = true;
            save();
            // the hour strikes
            [0, 0.9, 1.8].forEach(d => setTimeout(() => {
              sfx.thud();
              setTimeout(() => sfx.thud(), 60);
            }, d * 1000));
            setTimeout(() => {
              say('Nine. The strike rolls through the case — and somewhere below, a latch gives.', 6500);
              // compartment opens
              tween(1.1, k => { compPivot.rotation.x = k * 1.9; }, {
                onDone: () => {
                  tokenMesh.visible = true;
                  tokenItem = registerInteract(tokenMesh, {
                    name: 'A snowflake token',
                    handler: () => {
                      tokenItem = null;
                      pickupToken('snowflake', tokenMesh, 'The snowflake token. Cold, and it stays that way.');
                    },
                  });
                },
              });
              refreshObjective();
            }, 2600);
          } else {
            const t = ((H % 12) === 0 ? 12 : H % 12) + ':' + String(M).padStart(2, '0');
            say(`The hands drag forward. It reads ${t}. The mechanism resists, then accepts.`, 4200);
          }
        }, 650);
      },
    });

    pushCollider(colliders, 10.9, 5.3, 11.8, 6.7);

    animators.push((t) => {
      if (state.clockSolved) {
        pendPivot.rotation.z = Math.sin(t * 2.4) * 0.14;
      }
    });

    applyStateFns.push(() => {
      const totalMin = 8 * 60 + state.clockHalfHours * 30;
      const H = Math.floor(totalMin / 60), M = totalMin % 60;
      hourPivot.rotation.z = -(((H % 12) + M / 60) / 12) * Math.PI * 2;
      minPivot.rotation.z = -(M / 60) * Math.PI * 2;
      if (state.clockSolved) {
        compPivot.rotation.x = 1.9;
        if (!state.tokens.snowflake) {
          tokenMesh.visible = true;
          registerInteract(tokenMesh, {
            name: 'A snowflake token',
            handler: () => pickupToken('snowflake', tokenMesh, 'The snowflake token. Cold, and it stays that way.'),
          });
        }
      }
    });
  }

  // ---------- front door (south wall, x=6) ----------
  {
    const hinge = new THREE.Group();
    hinge.position.set(4.85, 0, 11.95);
    root.add(hinge);

    // the closed door blocks its own doorway; dropped once it opens
    const doorCollider = { x0: 4.8, x1: 7.2, z0: 11.75, z1: 12.2 };
    colliders.push(doorCollider);
    const dropDoorCollider = () => {
      const i = colliders.indexOf(doorCollider);
      if (i >= 0) colliders.splice(i, 1);
    };

    const doorMat = woodMat('#40301e');
    const door = box(2.3, 2.6, 0.11, doorMat);
    door.position.set(1.15, 1.3, 0);
    hinge.add(door);
    // iron bands
    for (const y of [0.62, 1.95]) {
      const band = box(2.26, 0.13, 0.14, MAT.iron);
      band.position.set(1.15, y, 0);
      hinge.add(band);
      for (const x of [0.3, 1.15, 2.0]) {
        const rivet = sphere(0.025, MAT.iron, 8);
        rivet.position.set(x, y, -0.08);
        hinge.add(rivet);
      }
    }
    // handle
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 8, 20), MAT.iron);
    handle.position.set(2.02, 1.25, -0.09);
    hinge.add(handle);

    // four sockets on the inner face
    const socketDefs = [
      { kind: 'star', x: 1.15, y: 1.98 },
      { kind: 'bell', x: 0.52, y: 1.3 },
      { kind: 'tree', x: 1.78, y: 1.3 },
      { kind: 'snowflake', x: 1.15, y: 0.62 },
    ];
    const sockets = [];
    for (const s of socketDefs) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.022, 8, 24), MAT.brass.clone());
      ring.position.set(s.x, s.y, -0.065);
      hinge.add(ring);
      const plug = cyl(0.09, 0.09, 0.03, new THREE.MeshStandardMaterial({
        color: 0x0a0a0c, roughness: 0.9, emissive: 0x000000,
      }), 16);
      plug.rotation.x = Math.PI / 2;
      plug.position.set(s.x, s.y, -0.06);
      hinge.add(plug);
      sockets.push({ ...s, ring, plug });
    }

    // plaque above (inner side, on the wall)
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(1.7, 0.62),
      new THREE.MeshStandardMaterial({ map: doorPlaqueTexture(), roughness: 0.7 })
    );
    plaque.position.set(6, 2.98, 11.76);
    plaque.rotation.y = Math.PI;
    root.add(plaque);
    registerInteract(plaque, {
      name: 'A brass plaque',
      handler: () => say('FOUR TOKENS OPEN THE WAY — ✶ 🔔 🎄 ❄', 5000),
    });

    let unlocking = false;
    registerInteract(hinge, {
      name: 'The front door',
      dist: 3.0,
      handler: () => {
        if (state.doorOpen) { say('The doorway is open. The snow is waiting.', 4000); return; }
        if (unlocking) return;
        const n = tokensHeld();
        if (n < 4) {
          sfx.deny();
          const missing = socketDefs.filter(s => !state.tokens[s.kind]).map(s => s.kind);
          say(`Four sockets, ${n} filled. Still missing: ${missing.join(', ')}. The door does not bargain.`, 6000);
          return;
        }
        unlocking = true;
        state.doorOpen = true;
        dropDoorCollider();
        save();
        refreshObjective();
        sfx.rumble(2.6);
        say('You press each token home. The door drinks them all, and thinks.', 6000);
        // sockets light in sequence
        sockets.forEach((s, i) => {
          setTimeout(() => {
            s.plug.material.emissive.set(0xffc46a);
            s.plug.material.emissiveIntensity = 2.2;
            s.ring.material.emissive = new THREE.Color(0xffc46a);
            s.ring.material.emissiveIntensity = 1.4;
            sfx.chime();
          }, 500 + i * 420);
        });
        setTimeout(() => {
          // door swings inward
          tween(3.0, k => { hinge.rotation.y = -k * 1.75; }, { ease: easeOut });
          sfx.creak();
          // cold storm light pours in
          const storm = new THREE.PointLight(0xcfe0ee, 0, 30, 1.6);
          storm.position.set(6, 1.8, 13.6);
          root.add(storm);
          tween(2.8, k => { storm.intensity = k * 9; });
          setTimeout(() => {
            UI.fade(true, { white: true, dur: 2600 });
            setTimeout(() => { UI.showScreen('end-screen'); UI.showEnding(state.loreFound.length >= LORE_TOTAL); }, 2400);
          }, 3400);
        }, 2500);
      },
    });
    applyStateFns.push(() => {
      if (state.doorOpen) {
        hinge.rotation.y = -1.75;
        dropDoorCollider();
        for (const s of sockets) {
          s.plug.material.emissive.set(0xffc46a);
          s.plug.material.emissiveIntensity = 2.2;
          s.ring.material.emissive = new THREE.Color(0xffc46a);
          s.ring.material.emissiveIntensity = 1.4;
        }
        const storm = new THREE.PointLight(0xcfe0ee, 9, 30, 1.6);
        storm.position.set(6, 1.8, 13.6);
        root.add(storm);
      }
    });
  }

  // ---------- console table + candelabra + note (foyer, east wall) ----------
  {
    const g = new THREE.Group();
    g.position.set(11.1, 0, 9.3);
    root.add(g);
    const tmat = woodMat('#54402c');
    const top = box(0.55, 0.06, 1.5, tmat); top.position.y = 0.86;
    g.add(top);
    for (const [dx, dz] of [[-0.2, -0.65], [0.2, -0.65], [-0.2, 0.65], [0.2, 0.65]]) {
      const leg = box(0.05, 0.86, 0.05, tmat);
      leg.position.set(dx, 0.43, dz);
      g.add(leg);
    }
    // candelabra
    const cand = new THREE.Group();
    cand.position.set(0, 0.89, -0.35);
    const stem = cyl(0.025, 0.05, 0.34, MAT.brass, 8); stem.position.y = 0.17;
    cand.add(stem);
    const heights = [0.5, 0.62, 0.5];
    heights.forEach((h, i) => {
      const arm = new THREE.Group();
      const a = (i - 1) * 0.9;
      arm.position.set(Math.sin(a) * 0.14, h - 0.12, Math.cos(a) * 0.05);
      const cup = cyl(0.035, 0.02, 0.05, MAT.brass, 8);
      arm.add(cup);
      const c = makeCandle(0.16 + i * 0.03, 0.028, flameMat);
      c.position.y = 0.03;
      arm.add(c);
      cand.add(arm);
    });
    g.add(cand);
    const candleLight = new THREE.PointLight(0xffa050, 6, 12, 2);
    candleLight.position.set(11.1, 1.55, 8.95);
    root.add(candleLight);
    // small warm light over the front door so the entry reads
    const doorLight = new THREE.PointLight(0xffc080, 3, 8, 2);
    doorLight.position.set(6, 2.7, 11.1);
    root.add(doorLight);

    // note on the table
    const note = new THREE.Mesh(
      new THREE.PlaneGeometry(0.42, 0.42),
      new THREE.MeshStandardMaterial({
        map: paperTexture(['Don’t wait up.', 'The storm will pass.', '', '— M'], { font: 'italic 40px Georgia' }),
        roughness: 0.9,
      })
    );
    note.rotation.x = -Math.PI / 2;
    note.rotation.z = 0.3;
    note.position.set(0.05, 0.9, 0.42);
    g.add(note);
    // paperweight
    const pw = sphere(0.045, new THREE.MeshStandardMaterial({ color: 0x5a5f66, roughness: 0.3, metalness: 0.4 }));
    pw.position.set(0.12, 0.92, 0.36);
    g.add(pw);

    registerInteract(note, {
      name: 'A note, weighted with a stone',
      handler: () => lore('foyer-note', '“Don’t wait up. The storm will pass. — M.” The ink has faded to the color of dust.'),
    });
    registerInteract(cand, {
      name: 'Candelabra',
      handler: () => say('The wax has run down the stems like tears. The wicks are cold — but the room smells of them anyway.', 6000),
    });
    pushCollider(colliders, 10.7, 8.4, 11.5, 10.2);

    animators.push((t) => {
      candleLight.intensity = 6 + Math.sin(t * 11.3) * 0.5 + Math.sin(t * 27.1) * 0.3;
      doorLight.intensity = 3 + Math.sin(t * 7.7 + 3) * 0.15;
    });
  }

  // ---------- coat rack (foyer, by the door) ----------
  {
    const g = new THREE.Group();
    g.position.set(2.2, 0, 11.1);
    root.add(g);
    const pole = cyl(0.035, 0.05, 1.95, woodMat('#4a3826'), 8);
    pole.position.y = 0.975;
    g.add(pole);
    const foot = cyl(0.22, 0.26, 0.06, woodMat('#4a3826'), 10);
    foot.position.y = 0.03;
    g.add(foot);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const hook = cyl(0.014, 0.014, 0.18, MAT.brass, 6);
      hook.position.set(Math.cos(a) * 0.09, 1.82, Math.sin(a) * 0.09);
      hook.rotation.z = Math.cos(a) * 0.9;
      hook.rotation.x = -Math.sin(a) * 0.9;
      g.add(hook);
    }
    // the coat
    const coatMat = new THREE.MeshStandardMaterial({ color: 0x39424e, roughness: 1 });
    const coat = box(0.44, 1.05, 0.2, coatMat);
    coat.position.set(0.16, 1.28, 0.1);
    coat.rotation.z = 0.06;
    g.add(coat);
    const collar = box(0.34, 0.1, 0.24, coatMat);
    collar.position.set(0.16, 1.8, 0.1);
    g.add(collar);
    // hat on a hook
    const hat = new THREE.Group();
    const brim = cyl(0.16, 0.16, 0.02, new THREE.MeshStandardMaterial({ color: 0x46403a, roughness: 1 }), 16);
    const topH = cyl(0.09, 0.1, 0.12, new THREE.MeshStandardMaterial({ color: 0x46403a, roughness: 1 }), 12);
    topH.position.y = 0.07;
    hat.add(brim, topH);
    hat.position.set(-0.14, 1.86, -0.1);
    hat.rotation.z = 0.25;
    g.add(hat);

    registerInteract(g, {
      name: 'A heavy coat',
      handler: () => lore('coat', 'You check the coat pocket. A key, cold enough to burn your palm. Every door in this house opens from the inside — this one opens nothing.'),
    });
    pushCollider(colliders, 1.9, 10.8, 2.5, 11.4);
  }

  // ---------- rug + painting (foyer) ----------
  {
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.7), new THREE.MeshStandardMaterial({
      map: rugTexture('#33202a', '#5c4630'), roughness: 1,
    }));
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(6.4, 0.012, 10.3);
    rug.receiveShadow = true;
    root.add(rug);
    registerInteract(rug, {
      name: 'A welcome rug',
      handler: () => say('Snowmelt has left dark rings in the wool. The pattern is worn smooth at the doorway — years of boots coming in, and none going out.', 6500),
    });

    const frame = box(1.24, 1.56, 0.06, MAT.brass);
    frame.position.set(4.2, 1.95, 0.26);
    root.add(frame);
    const painting = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 1.4), new THREE.MeshStandardMaterial({
      map: paintingTexture(), roughness: 0.85,
    }));
    painting.position.set(4.2, 1.95, 0.3);
    root.add(painting);
    registerInteract(painting, {
      name: 'A family portrait',
      handler: () => say('Three figures in formal dress. Their faces have been worn smooth — not by scratch, but by time, the way a stone wears. You cannot remember if they were ever here.', 7000),
    });
  }

  // ============================================================
  //  LIVING ROOM
  // ============================================================

  // ---------- fireplace (west wall, centered z=6) ----------
  const fireLight = new THREE.PointLight(0xff7a2a, 8, 14, 2);
  {
    const g = new THREE.Group();
    g.position.set(-11.72, 0, 6);
    g.rotation.y = Math.PI / 2; // faces +x (into the room)
    root.add(g);

    const brickMat = new THREE.MeshStandardMaterial({ map: brickTexture(), roughness: 1 });

    const pierL = box(0.5, 2.35, 0.62, brickMat); pierL.position.set(-1.1, 1.175, 0);
    const pierR = box(0.5, 2.35, 0.62, brickMat); pierR.position.set(1.1, 1.175, 0);
    const lintel = box(2.7, 0.55, 0.62, brickMat); lintel.position.set(0, 2.07, 0);
    const chimney = box(2.2, 3.4 - 2.35, 0.5, brickMat); chimney.position.set(0, (2.35 + 3.4) / 2, -0.06);
    const mantel = box(3.1, 0.13, 0.85, woodMat('#42301e')); mantel.position.set(0, 2.4, 0.08);
    const hearth = box(3.1, 0.09, 1.25, new THREE.MeshStandardMaterial({ color: 0x4a4a50, roughness: 0.9 }));
    hearth.position.set(0, 0.045, 0.45);
    // firebox cavity (dark)
    const cavity = box(1.7, 1.5, 0.5, new THREE.MeshStandardMaterial({ color: 0x060606, roughness: 1 }), { cast: false });
    cavity.position.set(0, 0.8, -0.15);
    g.add(pierL, pierR, lintel, chimney, mantel, hearth, cavity);

    // logs
    const logMat = new THREE.MeshStandardMaterial({ color: 0x3e2c1c, roughness: 1 });
    for (const [ry, x, z, tilt] of [[0.3, 0, 0.1, 0.4], [-0.5, 0.15, -0.05, -0.3], [1.2, -0.1, 0.02, 0.1]]) {
      const log = cyl(0.09, 0.11, 0.95, logMat, 7);
      log.rotation.z = Math.PI / 2;
      log.rotation.y = ry;
      log.rotation.x = tilt;
      log.position.set(x, 0.22, z);
      g.add(log);
    }
    // embers
    const emberMat = new THREE.MeshStandardMaterial({ color: 0x1a0a04, emissive: 0xff5a1a, emissiveIntensity: 0.9, roughness: 1 });
    for (let i = 0; i < 7; i++) {
      const e = sphere(0.02 + Math.random() * 0.025, emberMat, 6);
      e.position.set((Math.random() - 0.5) * 0.7, 0.12 + Math.random() * 0.08, (Math.random() - 0.5) * 0.3);
      g.add(e);
    }
    // flames: crossed quads, wide hearth blaze
    const f1 = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.25), flameMat);
    f1.position.set(0, 0.62, 0.05);
    const f2 = f1.clone(); f2.rotation.y = Math.PI / 2;
    const f3 = f1.clone(); f3.scale.set(0.65, 0.75, 1); f3.rotation.y = Math.PI / 4;
    g.add(f1, f2, f3);

    fireLight.position.set(-11.2, 0.8, 6);
    fireLight.castShadow = true;
    fireLight.shadow.mapSize.set(512, 512);
    fireLight.shadow.bias = -0.005;
    root.add(fireLight);

    // stockings on the mantel
    const stockColors = [0x9a2a2e, 0x2e6a3e, 0xa8a294];
    const stockings = [];
    stockColors.forEach((c, i) => {
      const s = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 });
      const leg = box(0.17, 0.36, 0.06, mat);
      const foot = box(0.17, 0.13, 0.24, mat);
      foot.position.set(0, -0.22, 0.09);
      const cuff = box(0.21, 0.1, 0.09, new THREE.MeshStandardMaterial({ color: 0xd8d2c4, roughness: 1 }));
      cuff.position.y = 0.2;
      s.add(leg, foot, cuff);
      s.position.set(-0.75 + i * 0.75, 2.05, 0.42);
      s.rotation.z = (Math.random() - 0.5) * 0.14;
      g.add(s);
      stockings.push(s);
    });

    // mantel candle
    const mc = makeCandle(0.3, 0.04, flameMat);
    mc.position.set(1.25, 2.47, 0.1);
    g.add(mc);
    const mcLight = new THREE.PointLight(0xffa050, 2.5, 6, 2);
    mcLight.position.set(-11.3, 2.9, 7.1);
    root.add(mcLight);

    // the hint card above the mantel
    const card = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.52), new THREE.MeshStandardMaterial({
      map: paperTexture([
        'the song of the lights —',
        'green of the pine ·',
        'red of the cranberry ·',
        'gold of the candle ·',
        'silver of the snow',
      ], { font: 'italic 34px Georgia', w: 512, h: 384 }),
      roughness: 0.9,
    }));
    card.position.set(0, 2.86, 0.33);
    g.add(card);

    registerInteract(g, {
      name: 'The fireplace',
      dist: 3.4,
      handler: () => say('The fire has been out for years — and yet the embers hold their color, and the soot above the opening is polished by nothing you can see.', 7000),
    });
    for (const st of stockings) {
      registerInteract(st, {
        name: 'Three stockings',
        handler: () => say('One hangs full of nothing but cold air. One holds a single peanut, ancient. The third is heavy — heavy with what? You do not lift it. You are not sure you want to know.', 7500),
      });
    }
    registerInteract(card, {
      name: 'A card in a child’s hand',
      handler: () => say('“the song of the lights — green of the pine · red of the cranberry · gold of the candle · silver of the snow.” The letters lean like they were written in a hurry, or in the dark.', 8000),
      dist: 3.2,
    });

    pushCollider(colliders, -12, 4.3, -11.1, 7.7);

    let crackleTimer = 3;
    animators.push((t, dt) => {
      fireLight.intensity = 8 + Math.sin(t * 12.7) * 1.0 + Math.sin(t * 29.3) * 0.7 + Math.sin(t * 3.1) * 0.5;
      mcLight.intensity = 2.5 + Math.sin(t * 15.1 + 2) * 0.25;
      crackleTimer -= dt;
      if (crackleTimer <= 0) {
        crackleTimer = 3 + Math.random() * 7;
        sfx.fireCrackle();
      }
    });
  }

  // ---------- the christmas tree (corner by the south window) ----------
  {
    const g = new THREE.Group();
    g.position.set(-9.6, 0, 9.6);
    root.add(g);

    // stand
    const stand = box(0.72, 0.34, 0.72, woodMat('#42301e'));
    stand.position.y = 0.17;
    g.add(stand);
    const trunk = cyl(0.11, 0.14, 0.5, woodMat('#2a1d12'), 8);
    trunk.position.y = 0.4;
    g.add(trunk);

    // tiers
    const tiers = [
      { r: 1.32, h: 0.95, y: 0.75 },
      { r: 1.08, h: 0.9, y: 1.35 },
      { r: 0.84, h: 0.85, y: 1.9 },
      { r: 0.6, h: 0.78, y: 2.4 },
      { r: 0.38, h: 0.7, y: 2.85 },
    ];
    const tierMatBase = { color: 0x2a5230, roughness: 1, flatShading: true };
    tiers.forEach((tier, i) => {
      const m = new THREE.Mesh(new THREE.ConeGeometry(tier.r, tier.h, 9), new THREE.MeshStandardMaterial({
        color: new THREE.Color(tierMatBase.color).offsetHSL(0, 0, (i % 2) * 0.02),
        roughness: tierMatBase.roughness, flatShading: true,
      }));
      m.position.y = tier.y;
      m.castShadow = true; m.receiveShadow = true;
      g.add(m);
    });

    // ornaments (own materials so they can light up)
    const ornaments = [];
    const ornColors = [0x8a1f24, 0xc9a35c, 0xb8bcc4];
    for (let i = 0; i < 14; i++) {
      const tier = tiers[1 + (i % 4)];
      const a = Math.random() * Math.PI * 2;
      const yy = tier.y - tier.h * 0.25 + Math.random() * tier.h * 0.4;
      const rr = tier.r * (0.55 + 0.3 * Math.random());
      const mat = new THREE.MeshStandardMaterial({
        color: ornColors[i % 3], roughness: 0.25, metalness: 0.65,
        emissive: ornColors[i % 3], emissiveIntensity: 0,
      });
      const o = sphere(0.05 + Math.random() * 0.02, mat, 10);
      o.position.set(Math.cos(a) * rr, yy, Math.sin(a) * rr);
      g.add(o);
      ornaments.push(o);
    }

    // the four sequence bulbs
    const bulbDefs = [
      { kind: 'green', color: 0x3fae5a, pos: [0.62, 1.05, 0.72] },
      { kind: 'red', color: 0xd43a3a, pos: [-0.68, 1.55, 0.55] },
      { kind: 'gold', color: 0xe8b84a, pos: [0.5, 2.05, -0.5] },
      { kind: 'white', color: 0xdfe8f0, pos: [-0.15, 2.5, 0.35] },
    ];
    const bulbs = [];
    for (const b of bulbDefs) {
      const mat = new THREE.MeshStandardMaterial({
        color: 0x11141a, roughness: 0.35, emissive: b.color, emissiveIntensity: 0,
      });
      const bulb = sphere(0.06, mat, 10);
      bulb.position.set(...b.pos);
      bulb.userData.kind = b.kind;
      g.add(bulb);
      const glow = glowSprite(b.kind === 'white' ? '230,240,250' : '255,220,150', 0.4, 0);
      glow.position.copy(bulb.position);
      g.add(glow);
      const entry = { ...b, mesh: bulb, mat, glow };
      bulbs.push(entry);

      registerInteract(bulb, {
        name: `A ${b.kind} bulb`,
        dist: 3.0,
        handler: () => onBulb(entry),
      });
    }

    // star on top
    const starMat = new THREE.MeshStandardMaterial({ color: 0x6a5836, roughness: 0.4, metalness: 0.7, emissive: 0xffc46a, emissiveIntensity: 0 });
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.15), starMat);
    star.position.y = 3.32;
    star.castShadow = true;
    g.add(star);

    // hidden box in the stand (holds the small iron key)
    const boxG = new THREE.Group();
    boxG.position.set(1.13, 0, 1.13);
    const crate = box(0.3, 0.2, 0.26, woodMat('#5a4632'));
    crate.position.y = 0.1;
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.2, -0.13);
    const lid = box(0.3, 0.03, 0.26, woodMat('#6e5638'));
    lid.position.set(0, 0.015, 0.13);
    lidPivot.add(lid);
    const keyMesh = new THREE.Group();
    const keyShaft = cyl(0.012, 0.012, 0.14, MAT.iron, 6);
    keyShaft.rotation.z = Math.PI / 2;
    const keyBow = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 6, 12), MAT.iron);
    keyBow.position.x = -0.08;
    keyMesh.add(keyShaft, keyBow);
    keyMesh.position.y = 0.26;
    keyMesh.visible = false;
    // invisible pick proxy so the little key is comfortably clickable
    const keyProxy = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 8, 6),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    keyProxy.position.y = 0;
    keyMesh.add(keyProxy);
    boxG.add(crate, lidPivot, keyMesh);
    g.add(boxG);

    let keyItem = null;
    let starTaken = false;

    function onBulb(b) {
      if (state.treeLit) { say('The tree is singing with light. You do not touch it again.', 4200); return; }
      const expected = TREE_SEQUENCE[state.treeProgress];
      if (b.kind === expected) {
        state.treeProgress++;
        save();
        b.mat.emissiveIntensity = 2.6;
        b.glow.material.opacity = 0.8;
        sfx.click();
        setTimeout(() => sfx.chime(), 120);
        if (state.treeProgress >= 4) {
          lightTree();
        } else {
          say(`The ${b.kind} bulb takes the light. ${4 - state.treeProgress} to go. The card by the fire remembers the order.`, 4600);
        }
      } else {
        // wrong — reset
        if (state.treeProgress > 0) {
          state.treeProgress = 0;
          save();
          for (const bb of bulbs) { bb.mat.emissiveIntensity = 0; bb.glow.material.opacity = 0; }
          sfx.deny();
          say('The lights gutter out, one by one, like they were never asked. Somewhere above you, a branch settles.', 6000);
        } else {
          sfx.deny();
          say('The bulb stays dark. The song has an order — the card above the fire knows it.', 5000);
        }
      }
    }

    function lightTree() {
      state.treeLit = true;
      save();
      sfx.chime();
      setTimeout(() => sfx.tokenGet(), 300);
      say('Green. Red. Gold. Silver. The tree takes the whole song at once — and every ornament remembers it was made to be seen.', 8000);
      // light all ornaments
      ornaments.forEach((o, i) => {
        tween(1.2 + i * 0.05, k => { o.material.emissiveIntensity = k * 0.7; });
      });
      starMat.emissiveIntensity = 2.4;
      // colored lights around the tree
      const l1 = new THREE.PointLight(0xffc46a, 4, 8, 2); l1.position.set(0.6, 1.3, 0.7);
      const l2 = new THREE.PointLight(0x5fb878, 2.5, 7, 2); l2.position.set(-0.7, 0.9, -0.5);
      const l3 = new THREE.PointLight(0x7a9fd8, 2.5, 7, 2); l3.position.set(0.2, 2.2, -0.6);
      g.add(l1, l2, l3);
      animators.push((t) => {
        l1.intensity = 4 + Math.sin(t * 2.2) * 0.6;
        l2.intensity = 2.5 + Math.sin(t * 1.7 + 2) * 0.4;
        l3.intensity = 2.5 + Math.sin(t * 2.9 + 4) * 0.4;
        star.rotation.y = t * 0.4;
      });
      // open the stand box
      setTimeout(() => {
        tween(0.8, k => { lidPivot.rotation.x = -k * 1.9; }, {
          onDone: () => {
            keyMesh.visible = true;
            keyItem = registerInteract(keyMesh, {
              name: 'A small iron key',
              handler: () => {
                keyItem = null;
                state.hasSmallKey = true;
                save();
                sfx.tokenGet();
                say('A small iron key, cold enough to burn. It fits nothing you have seen — yet.', 6000);
                tween(0.6, k => keyMesh.scale.setScalar(1 - k), { onDone: () => keyMesh.parent && keyMesh.parent.remove(keyMesh) });
                refreshObjective();
              },
            });
          },
        });
      }, 1600);
      // the star becomes takeable
      setTimeout(() => {
        registerInteract(star, {
          name: 'The star, warm to the touch',
          dist: 3.4,
          handler: () => {
            if (starTaken) return;
            starTaken = true;
            starMat.emissiveIntensity = 0.4;
            star.scale.setScalar(0.999);
            pickupToken('star', star, 'The star comes away in your hand, warm as a coal that never cooled. It was never decoration. It was a key.');
          },
        });
      }, 1200);
      refreshObjective();
    }

    pushCollider(colliders, -10.6, 8.6, -8.6, 10.6);

    animators.push((t) => {
      if (!state.treeLit) {
        // faint dead shimmer so bulbs read as objects, not holes
        for (const b of bulbs) {
          b.mesh.rotation.y = t * 0.1;
        }
      }
    });

    applyStateFns.push(() => {
      if (state.treeLit) {
        for (const b of bulbs) { b.mat.emissiveIntensity = 2.6; b.glow.material.opacity = 0.8; }
        for (const o of ornaments) o.material.emissiveIntensity = 0.7;
        starMat.emissiveIntensity = 2.4;
        const l1 = new THREE.PointLight(0xffc46a, 4, 8, 2); l1.position.set(0.6, 1.3, 0.7);
        const l2 = new THREE.PointLight(0x5fb878, 2.5, 7, 2); l2.position.set(-0.7, 0.9, -0.5);
        const l3 = new THREE.PointLight(0x7a9fd8, 2.5, 7, 2); l3.position.set(0.2, 2.2, -0.6);
        g.add(l1, l2, l3);
        lidPivot.rotation.x = -1.9;
        if (!state.hasSmallKey) {
          keyMesh.visible = true;
          registerInteract(keyProxy, {
            name: 'A small iron key',
            dist: 4.5,
            handler: () => {
              state.hasSmallKey = true;
              save();
              sfx.tokenGet();
              say('A small iron key, cold enough to burn. It fits nothing you have seen — yet.', 6000);
              tween(0.6, k => keyMesh.scale.setScalar(Math.max(0.001, 1 - k)), { onDone: () => keyMesh.parent && keyMesh.parent.remove(keyMesh) });
              refreshObjective();
            },
          });
        }
        if (!state.tokens.star) {
          registerInteract(star, {
            name: 'The star, warm to the touch',
            dist: 3.4,
            handler: () => {
              if (starTaken) return;
              starTaken = true;
              pickupToken('star', star, 'The star comes away in your hand, warm as a coal that never cooled.');
            },
          });
        }
      }
    });
  }

  // ---------- presents under the tree ----------
  {
    const defs = [
      { x: -8.7, z: 8.6, s: 0.42, c: 0x6e2428, open: false },
      { x: -9.0, z: 10.5, s: 0.34, c: 0x2e5a38, open: false },
      { x: -10.4, z: 8.7, s: 0.5, c: 0x565a62, open: true },
      { x: -8.5, z: 9.6, s: 0.3, c: 0x8a6a44, open: false },
    ];
    for (const d of defs) {
      const p = new THREE.Group();
      p.position.set(d.x, 0, d.z);
      p.rotation.y = Math.random() * 0.8;
      root.add(p);
      const mat = new THREE.MeshStandardMaterial({ color: d.c, roughness: 0.8 });
      const b = box(d.s, d.s * 0.8, d.s, mat);
      b.position.y = d.s * 0.4;
      p.add(b);
      // ribbon
      const ribMat = new THREE.MeshStandardMaterial({ color: 0xc9a35c, roughness: 0.5, metalness: 0.3 });
      const r1 = box(d.s + 0.02, d.s * 0.8 + 0.02, 0.05, ribMat); r1.position.y = d.s * 0.4;
      const r2 = box(0.05, d.s * 0.8 + 0.02, d.s + 0.02, ribMat); r2.position.y = d.s * 0.4;
      p.add(r1, r2);
      if (d.open) {
        const lid = box(d.s + 0.04, 0.04, d.s + 0.04, mat);
        lid.position.set(d.s * 0.3, d.s * 0.85, -d.s * 0.3);
        lid.rotation.z = 0.9;
        p.add(lid);
        const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.14), new THREE.MeshStandardMaterial({
          map: paperTexture(['to whomever', 'is left.', 'open me first'], { font: 'italic 44px Georgia', w: 256, h: 160 }),
          roughness: 0.9, side: THREE.DoubleSide,
        }));
        tag.position.set(0.1, d.s * 0.82, 0.12);
        tag.rotation.x = -1.2;
        p.add(tag);
        registerInteract(tag, {
          name: 'A gift tag',
          handler: () => lore('gift', '“To whomever is left. Open me first.” The box is empty. The ribbon has been cut from the inside.'),
        });
      } else {
        registerInteract(p, {
          name: 'A present',
          handler: () => say('No name on the ribbon. It is lighter than it should be — whatever was inside has been gone a long time.', 5600),
        });
      }
    }
  }

  // ---------- sofa (facing the fire) ----------
  {
    const g = new THREE.Group();
    g.position.set(-5.6, 0, 6);
    g.rotation.y = -Math.PI / 2;
    root.add(g);
    const fab = new THREE.MeshStandardMaterial({ color: 0x46584a, roughness: 1 });
    const base = box(2.3, 0.42, 0.95, fab); base.position.y = 0.32;
    const back = box(2.3, 0.75, 0.24, fab); back.position.set(0, 0.85, -0.36);
    const armL = box(0.3, 0.62, 0.95, fab); armL.position.set(-1.15, 0.52, 0);
    const armR = armL.clone(); armR.position.x = 1.15;
    g.add(base, back, armL, armR);
    for (let i = -1; i <= 1; i++) {
      const cush = box(0.66, 0.16, 0.72, new THREE.MeshStandardMaterial({ color: 0x50645a, roughness: 1 }));
      cush.position.set(i * 0.7, 0.58, 0.05);
      cush.rotation.z = (Math.random() - 0.5) * 0.06;
      g.add(cush);
    }
    // a thrown blanket
    const blanket = box(0.8, 0.05, 1.1, new THREE.MeshStandardMaterial({ color: 0x6e2428, roughness: 1 }));
    blanket.position.set(0.7, 0.68, 0.1);
    blanket.rotation.z = 0.12;
    g.add(blanket);
    registerInteract(g, {
      name: 'The sofa',
      handler: () => say('The cushions still hold the shape of someone. Not yours. The blanket has been folded once, carefully, by someone who intended to come back and fold it again.', 7000),
    });
    pushCollider(colliders, -6.2, 4.7, -5.0, 7.3);
  }

  // ---------- coffee table with the unfinished game ----------
  {
    const g = new THREE.Group();
    g.position.set(-8.3, 0, 6);
    root.add(g);
    const tmat = woodMat('#54402c');
    const top = box(1.25, 0.07, 0.75, tmat); top.position.y = 0.46;
    g.add(top);
    for (const [dx, dz] of [[-0.55, -0.3], [0.55, -0.3], [-0.55, 0.3], [0.55, 0.3]]) {
      const leg = box(0.06, 0.46, 0.06, tmat);
      leg.position.set(dx, 0.23, dz);
      g.add(leg);
    }
    // game board
    const boardCanvas = document.createElement('canvas');
    boardCanvas.width = boardCanvas.height = 128;
    const bctx = boardCanvas.getContext('2d');
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      bctx.fillStyle = (x + y) % 2 ? '#3a2f22' : '#6b5a3e';
      bctx.fillRect(x * 16, y * 16, 16, 16);
    }
    const boardTex = new THREE.CanvasTexture(boardCanvas);
    boardTex.colorSpace = THREE.SRGBColorSpace;
    const board = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.56), new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.8 }));
    board.rotation.x = -Math.PI / 2;
    board.position.y = 0.5;
    g.add(board);
    // dice
    const diceMat = new THREE.MeshStandardMaterial({ color: 0xd8d2c4, roughness: 0.4 });
    const d1 = box(0.055, 0.055, 0.055, diceMat); d1.position.set(0.42, 0.53, 0.12); d1.rotation.y = 0.4;
    const d2 = box(0.055, 0.055, 0.055, diceMat); d2.position.set(0.48, 0.53, 0.2); d2.rotation.y = 1.1;
    g.add(d1, d2);
    // pieces
    const pieceColors = [0x8a1f24, 0x2e6a3e, 0xc9a35c];
    pieceColors.forEach((c, i) => {
      const p = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.07, 8), new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 }));
      p.position.set(-0.2 + i * 0.08, 0.535, -0.15 + (i % 2) * 0.1);
      g.add(p);
    });
    registerInteract(g, {
      name: 'A game, mid-play',
      handler: () => say('A board game mid-play. The dice show doubles — the same doubles, twice. Dust says no one has rolled them in years.', 6500),
    });
    pushCollider(colliders, -9.0, 5.5, -7.6, 6.5);
  }

  // ---------- armchair by the south window ----------
  {
    const g = new THREE.Group();
    g.position.set(-3.1, 0, 9.9);
    g.rotation.y = -2.2;
    root.add(g);
    const fab = new THREE.MeshStandardMaterial({ color: 0x5a4450, roughness: 1 });
    const seat = box(0.85, 0.4, 0.8, fab); seat.position.y = 0.32;
    const back = box(0.85, 0.85, 0.2, fab); back.position.set(0, 0.85, -0.3);
    const aL = box(0.2, 0.55, 0.8, fab); aL.position.set(-0.5, 0.5, 0);
    const aR = aL.clone(); aR.position.x = 0.5;
    g.add(seat, back, aL, aR);
    registerInteract(g, {
      name: 'An armchair',
      handler: () => say('It faces the fire. Of course it does. The seat is cold in the exact shape of a person.', 5600),
    });
    pushCollider(colliders, -3.7, 9.3, -2.5, 10.5);
  }

  // ---------- dead floor lamp ----------
  {
    const g = new THREE.Group();
    g.position.set(-1.6, 0, 11.0);
    root.add(g);
    const pole = cyl(0.025, 0.04, 1.6, MAT.brass, 8);
    pole.position.y = 0.8;
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.34, 12, 1, true), new THREE.MeshStandardMaterial({
      color: 0x4a4238, roughness: 1, side: THREE.DoubleSide,
    }));
    shade.position.y = 1.68;
    const foot = cyl(0.16, 0.2, 0.04, MAT.brass, 10);
    foot.position.y = 0.02;
    g.add(pole, shade, foot);
    registerInteract(g, {
      name: 'A floor lamp',
      handler: () => say('Dead. The shade is thick with dust, and the bulb inside is dark and intact — it never burned out. It was never turned on.', 6000),
    });
    pushCollider(colliders, -1.9, 10.7, -1.3, 11.3);
  }

  // ---------- living room rug ----------
  {
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.4), new THREE.MeshStandardMaterial({
      map: rugTexture('#2a2433', '#5c4630'), roughness: 1,
    }));
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(-7.6, 0.012, 6);
    rug.receiveShadow = true;
    root.add(rug);
  }

  return { root, animators, refreshObjective, applyState: () => applyStateFns.forEach(f => f()) };
}