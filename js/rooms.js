// ============ DARK NIGHT — study & bedroom props + puzzles ============
import * as THREE from 'three';
import { registerInteract } from './interaction.js';
import {
  box, cyl, sphere, pushCollider, tween, MAT, woodMat,
  makeCandle, makeToken, glowSprite,
} from './buildkit.js';
import { rugTexture, paperTexture, bookTexture } from './textures.js';
import { state, save, tokensHeld, LORE_TOTAL } from './state.js';
import * as UI from './ui.js';
import { sfx, playMusicBoxPhrase, startMusicBoxLoop } from './audio.js';

const BOOK_SEQ = ['blank', 'red', 'green'];

const BOOK_TITLES = [
  'A Winter Bestiary', 'The Glass Harbor', 'Letters to the Cold', 'A Child’s Almanac',
  'Snowbound', 'The Quiet House', 'Candles for Long Nights', 'The Ninth Hour',
  'Frostwork', 'The Tin Soldier’s Friend', 'Salt and Ember', 'The Long Dark',
];

export function buildStudyAndBedroom(scene, colliders) {
  const animators = [];
  const root = new THREE.Group();
  scene.add(root);

  // faint cold fill so the bedroom reads as "moonlit and empty"
  const bedFill = new THREE.PointLight(0x7a92b0, 4.6, 12, 2);
  bedFill.position.set(-6, 2.5, -6);
  root.add(bedFill);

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
    tween(0.9, k => {
      mesh.scale.setScalar(Math.max(0.001, 1 - k));
      mesh.rotation.y += 0.12;
    }, { onDone: () => mesh.parent && mesh.parent.remove(mesh) });
  }

  // ============================================================
  //  STUDY
  // ============================================================

  // ---------- desk by the north window ----------
  {
    const g = new THREE.Group();
    g.position.set(6, 0, -10.5);
    root.add(g);
    const tmat = woodMat('#54402c');
    const top = box(1.7, 0.07, 0.85, tmat); top.position.y = 0.78;
    g.add(top);
    // pedestal drawers (right side)
    const ped = box(0.5, 0.72, 0.8, tmat); ped.position.set(0.55, 0.39, 0);
    g.add(ped);
    for (const dy of [0.22, 0.55]) {
      const face = box(0.46, 0.26, 0.03, woodMat('#42301e'));
      face.position.set(0.55, dy, 0.42);
      const knob = sphere(0.022, MAT.brass);
      knob.position.set(0.55, dy, 0.45);
      g.add(face, knob);
    }
    // legs (left)
    for (const dz of [-0.32, 0.32]) {
      const leg = box(0.06, 0.78, 0.06, tmat);
      leg.position.set(-0.75, 0.39, dz);
      g.add(leg);
    }

    // candle
    const candle = makeCandle(0.26, 0.038);
    candle.position.set(-0.55, 0.82, -0.2);
    g.add(candle);
    const deskLight = new THREE.PointLight(0xffa050, 6, 10, 2);
    deskLight.position.set(5.45, 1.35, -10.7);
    root.add(deskLight);

    // inkwell + quill
    const ink = cyl(0.045, 0.055, 0.07, new THREE.MeshStandardMaterial({ color: 0x10141c, roughness: 0.3 }), 10);
    ink.position.set(-0.15, 0.85, -0.25);
    g.add(ink);
    const quill = cyl(0.004, 0.01, 0.42, new THREE.MeshStandardMaterial({ color: 0xcfc6b0, roughness: 0.8 }), 6);
    quill.position.set(-0.05, 0.95, -0.22);
    quill.rotation.z = -0.9;
    g.add(quill);

    // the unfinished letter  (lore)
    const letter = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.55), new THREE.MeshStandardMaterial({
      map: paperTexture([
        '…and the house keeps',
        'what we leave behind.',
        'I tried to tell you',
        'it would. The clock —',
      ], { font: 'italic 34px Georgia' }),
      roughness: 0.9, side: THREE.DoubleSide,
    }));
    letter.rotation.x = -Math.PI / 2;
    letter.rotation.z = -0.2;
    letter.position.set(0.05, 0.825, 0.12);
    g.add(letter);
    registerInteract(letter, {
      name: 'An unfinished letter',
      handler: () => lore('letter', '“…and the house keeps what we leave behind. I tried to tell you it would. The clock —” The pen stopped mid-stroke. The ink has gone the color of old blood.'),
    });

    // the clock-hint list
    const list = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.4), new THREE.MeshStandardMaterial({
      map: paperTexture([
        'nine o’clock sharp.',
        'the clock stopped at eight —',
        'the hour the guests left.',
        'wind it to nine; the base',
        'keeps what the hour hides.',
      ], { font: 'italic 30px Georgia', w: 384, h: 512 }),
      roughness: 0.9, side: THREE.DoubleSide,
    }));
    list.rotation.x = -Math.PI / 2;
    list.rotation.z = 0.35;
    list.position.set(0.42, 0.825, 0.22);
    g.add(list);
    registerInteract(list, {
      name: 'A list, pinned under the inkwell',
      handler: () => say('“Nine o’clock sharp. The clock stopped at eight — the hour the guests left. Wind it to nine; the base keeps what the hour hides.”', 7500),
    });

    registerInteract(g, {
      name: 'The desk',
      dist: 2.8,
      handler: () => say('The desk drawers hold dry matches and a bundle of letters tied with string — all of them addressed to you. None of them were ever sent.', 7000),
    });
    pushCollider(colliders, 5.0, -11.1, 7.0, -9.9);

    animators.push((t) => {
      deskLight.intensity = 6 + Math.sin(t * 10.1 + 1) * 0.5 + Math.sin(t * 23.7) * 0.3;
    });
  }

  // ---------- bookshelf with the three-books puzzle (east wall) ----------
  const bookPuzzles = [];
  {
    const g = new THREE.Group();
    g.position.set(11.55, 0, -6);
    g.rotation.y = -Math.PI / 2; // faces -x, into the study
    root.add(g);

    const frameMat = woodMat('#4a3826');
    const sideL = box(0.07, 2.56, 0.46, frameMat); sideL.position.set(-1.33, 1.28, 0);
    const sideR = sideL.clone(); sideR.position.x = 1.33;
    const topB = box(2.73, 0.07, 0.46, frameMat); topB.position.set(0, 2.53, 0);
    const back = box(2.66, 2.5, 0.035, frameMat); back.position.set(0, 1.28, -0.21);
    g.add(sideL, sideR, topB, back);

    const shelfYs = [0.32, 0.94, 1.5, 2.0];
    for (const y of shelfYs) {
      const b = box(2.66, 0.055, 0.44, frameMat);
      b.position.set(0, y, 0);
      g.add(b);
    }

    // hidden drawer under the bottom shelf
    const tray = new THREE.Group();
    tray.position.set(0, 0.16, 0);
    const trayFront = box(0.64, 0.27, 0.05, woodMat('#42301e'));
    trayFront.position.z = 0.2;
    const trayBottom = box(0.6, 0.035, 0.4, woodMat('#2a1d12'));
    trayBottom.position.y = -0.11;
    const velvet = box(0.54, 0.03, 0.34, new THREE.MeshStandardMaterial({ color: 0x3d1f24, roughness: 1 }));
    velvet.position.y = -0.08;
    tray.add(trayFront, trayBottom, velvet);
    g.add(tray);

    const bellToken = makeToken('bell');
    bellToken.position.set(0, 0.0, 0.02);
    bellToken.visible = false;
    tray.add(bellToken);
    let bellItem = null;
    let trayOpened = false;

    // ---------- books ----------
    const normalColors = [0x5a1f1f, 0x1f3a5a, 0x3a3226, 0x243a2a, 0x4a2438, 0x4e4a46, 0x54432a];
    function makeBook(x, shelfTopY, opts = {}) {
      const { special = null, color = null, w = 0.09, h = 0.55, tilt = 0 } = opts;
      let mesh;
      if (special === 'blank') {
        mesh = box(w, h, 0.32, new THREE.MeshStandardMaterial({ color: 0xb0aa9c, roughness: 0.9 }));
      } else {
        const c = color || normalColors[(Math.random() * normalColors.length) | 0];
        mesh = box(w, h, 0.32, new THREE.MeshStandardMaterial({ map: bookTexture('#' + new THREE.Color(c).getHexString()), roughness: 0.85 }));
      }
      mesh.position.set(x, shelfTopY + h / 2, 0.02);
      mesh.rotation.z = tilt;
      g.add(mesh);
      return mesh;
    }

    const specials = {};
    // fill shelves with normal books, leaving the specials' spots
    for (let s = 0; s < 4; s++) {
      const boardY = shelfYs[s];
      let x = -1.2;
      while (x < 1.15) {
        // leave gaps for specials on their shelves
        const reserved = [];
        if (s === 3 && Math.abs(x - (-0.9)) < 0.16) reserved.push('blank');
        if (s === 1 && Math.abs(x - 0.4) < 0.16) reserved.push('red');
        if (s === 0 && Math.abs(x - (-0.5)) < 0.16) reserved.push('green');
        if (reserved.length) {
          // skip this slot; special placed after
          x += 0.16;
          continue;
        }
        if (Math.random() < 0.12) { x += 0.12; continue; } // gap
        const w = 0.07 + Math.random() * 0.06;
        const h = 0.42 + Math.random() * 0.16;
        const tilt = Math.random() < 0.1 ? (Math.random() - 0.5) * 0.16 : 0;
        const mesh = makeBook(x + w / 2, boardY + 0.03, { w, h, tilt });
        registerInteract(mesh, {
          name: 'A book',
          dist: 3.0,
          handler: () => {
            if (state.booksSolved) { say('The shelf is quiet now. It gave up what it was keeping.', 4200); return; }
            sfx.click();
            say(`You pull “${BOOK_TITLES[(Math.random() * BOOK_TITLES.length) | 0]}.” It slides free — nothing behind it. You push it back into the row.`, 4800);
          },
        });
        x += w + 0.015;
      }
    }
    // specials
    specials.blank = makeBook(-0.9, shelfYs[3] + 0.03, { special: 'blank', w: 0.1, h: 0.5 });
    specials.red = makeBook(0.4, shelfYs[1] + 0.03, { special: 'red', color: 0x7a1f1f, w: 0.11, h: 0.54 });
    specials.green = makeBook(-0.5, shelfYs[0] + 0.03, { special: 'green', color: 0x1f4a2a, w: 0.1, h: 0.52 });

    const specialNames = {
      blank: 'A book with no name on its spine',
      red: 'A red-spined book',
      green: 'A green-spined book',
    };

    function resetBooks() {
      for (const key of BOOK_SEQ) {
        const m = specials[key];
        tween(0.35, k => { m.position.z = 0.3 * (1 - k); });
      }
      state.booksPulled = [];
      save();
    }

    function openTray() {
      state.booksSolved = true;
      save();
      sfx.unlock();
      setTimeout(() => sfx.chime(), 250);
      say('The third book slides free — and the shelf itself answers. A false bottom under the lowest row drifts out like a held breath.', 7500);
      tween(1.2, k => {
        tray.position.z = k * 0.5;
      }, {
        onDone: () => {
          trayOpened = true;
          bellToken.visible = true;
          bellItem = registerInteract(bellToken, {
            name: 'A bell token',
            handler: () => {
              bellItem = null;
              pickupToken('bell', bellToken, 'The bell token. It makes no sound at all — which, in this house, is the loudest thing you have heard.');
            },
          });
        },
      });
    }

    for (const key of BOOK_SEQ) {
      const m = specials[key];
      registerInteract(m, {
        name: specialNames[key],
        dist: 3.0,
        handler: () => {
          if (state.booksSolved) { say('The empty slot keeps its shape. Nothing more is hidden here.', 4200); return; }
          const expected = BOOK_SEQ[state.booksPulled.length];
          if (key === expected) {
            state.booksPulled.push(key);
            save();
            sfx.click();
            tween(0.4, k => { m.position.z = k * 0.3; });
            if (state.booksPulled.length >= 3) {
              openTray();
            } else {
              say(`The ${key === 'blank' ? 'nameless' : key} book slides further out than it should. ${3 - state.booksPulled.length} remain.`, 5000);
            }
          } else {
            sfx.deny();
            if (state.booksPulled.length > 0) {
              say('The books refuse the order. One by one they slide back into the row, patient as anything that has waited this long.', 6200);
              resetBooks();
            } else {
              say('Not this one. The poem on the card is precise: no name, then blood, then winter pine — in that order.', 6200);
            }
          }
        },
      });
    }

    // the poem card, pinned on the wall beside the shelf
    const card = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.62), new THREE.MeshStandardMaterial({
      map: paperTexture([
        'three books',
        'keep the bell:',
        'the first that',
        'bears no name,',
        'then the one the',
        'color of blood,',
        'then the color',
        'of winter pine.',
      ], { font: 'italic 32px Georgia', w: 384, h: 480 }),
      roughness: 0.9, side: THREE.DoubleSide,
    }));
    card.position.set(11.74, 1.75, -4.1);
    card.rotation.y = -Math.PI / 2;
    root.add(card);
    registerInteract(card, {
      name: 'A poem, pinned at eye level',
      handler: () => say('“Three books keep the bell: the first that bears no name, then the one the color of blood, then the color of winter pine.” Pinned with a brass tack, straight and sure.', 8000),
      dist: 3.0,
    });

    pushCollider(colliders, 11.2, -7.5, 11.9, -4.5);

    // expose for save-restore
    bookPuzzles.push({ specials, tray, bellToken, resetBooks, openTray });
  }

  // ---------- globe ----------
  {
    const g = new THREE.Group();
    g.position.set(3.1, 0, -3.3);
    root.add(g);
    const legMat = woodMat('#4a3826');
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const leg = cyl(0.02, 0.03, 0.7, legMat, 6);
      leg.position.set(Math.cos(a) * 0.18, 0.35, Math.sin(a) * 0.18);
      leg.rotation.z = Math.cos(a) * 0.35;
      leg.rotation.x = -Math.sin(a) * 0.35;
      g.add(leg);
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.015, 8, 28), MAT.brass);
    ring.position.y = 0.86;
    ring.rotation.x = 0.4;
    g.add(ring);
    const globe = sphere(0.27, new THREE.MeshStandardMaterial({ color: 0x33475c, roughness: 0.55, metalness: 0.1 }));
    globe.position.y = 0.86;
    g.add(globe);
    // faint landmasses
    const landMat = new THREE.MeshStandardMaterial({ color: 0x5a6e52, roughness: 0.8 });
    for (let i = 0; i < 7; i++) {
      const land = sphere(0.05 + Math.random() * 0.05, landMat, 6);
      const a = Math.random() * Math.PI * 2, p = Math.random() * Math.PI;
      land.position.set(Math.sin(p) * Math.cos(a) * 0.26, 0.86 + Math.cos(p) * 0.26, Math.sin(p) * Math.sin(a) * 0.26);
      land.scale.y = 0.4;
      globe.add(land);
      land.position.sub(globe.position);
    }
    registerInteract(g, {
      name: 'A globe',
      handler: () => say('The stand’s casters have scored a ring in the dust — someone spun it often. The map is of a country you almost recognize, drawn with borders that no longer exist.', 6800),
    });
    pushCollider(colliders, 2.7, -3.7, 3.5, -2.9);
    animators.push((t, dt) => { globe.rotation.y += dt * 0.05; });
  }

  // ---------- armchair + side table with the music box ----------
  {
    const chair = new THREE.Group();
    chair.position.set(4.0, 0, -4.4);
    chair.rotation.y = 2.5;
    root.add(chair);
    const fab = new THREE.MeshStandardMaterial({ color: 0x4a4452, roughness: 1 });
    const seat = box(0.8, 0.4, 0.75, fab); seat.position.y = 0.32;
    const back = box(0.8, 0.8, 0.18, fab); back.position.set(0, 0.82, -0.28);
    const aL = box(0.18, 0.52, 0.75, fab); aL.position.set(-0.48, 0.48, 0);
    const aR = aL.clone(); aR.position.x = 0.48;
    chair.add(seat, back, aL, aR);
    registerInteract(chair, {
      name: 'A reading chair',
      handler: () => say('A book lies face-down on the seat, unread for years. You do not open it. Some things are better left mid-sentence.', 5600),
    });
    pushCollider(colliders, 3.4, -5.0, 4.6, -3.8);

    const table = new THREE.Group();
    table.position.set(2.3, 0, -2.7);
    root.add(table);
    const ttop = cyl(0.4, 0.4, 0.05, woodMat('#54402c'), 14); ttop.position.y = 0.62;
    const tleg = cyl(0.05, 0.07, 0.62, woodMat('#4a3826'), 8); tleg.position.y = 0.31;
    const tfoot = cyl(0.2, 0.24, 0.04, woodMat('#4a3826'), 10); tfoot.position.y = 0.02;
    table.add(ttop, tleg, tfoot);

    // music box
    const mb = new THREE.Group();
    mb.position.set(0, 0.65, 0);
    const mbBody = box(0.34, 0.2, 0.24, woodMat('#6a4a2c'));
    mbBody.position.y = 0.1;
    const mbTrim = box(0.36, 0.03, 0.26, MAT.brass);
    mbTrim.position.y = 0.19;
    const mbTree = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.08, 7), new THREE.MeshStandardMaterial({ color: 0x2e6a3e, roughness: 0.6 }));
    mbTree.position.y = 0.24;
    const crank = cyl(0.008, 0.008, 0.09, MAT.brass, 6);
    crank.rotation.z = Math.PI / 2;
    crank.position.set(0.2, 0.1, 0);
    const crankKnob = sphere(0.018, MAT.brass);
    crankKnob.position.set(0.25, 0.1, 0);
    mb.add(mbBody, mbTrim, mbTree, crank, crankKnob);
    table.add(mb);
    registerInteract(mb, {
      name: 'A music box',
      dist: 2.6,
      handler: () => {
        playMusicBoxPhrase();
        startMusicBoxLoop();
        say('You wind it. It plays — slightly flat, like everything in this house. The lid is stamped with a tree, worn smooth at the edges from being opened. And closed.', 6800);
      },
    });
    pushCollider(colliders, 1.9, -3.1, 2.7, -2.3);
  }

  // ---------- study rug ----------
  {
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.0), new THREE.MeshStandardMaterial({
      map: rugTexture('#26303a', '#5c4630'), roughness: 1,
    }));
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(6.5, 0.012, -5.5);
    rug.receiveShadow = true;
    root.add(rug);
  }

  // ============================================================
  //  BEDROOM
  // ============================================================

  // ---------- bed ----------
  {
    const g = new THREE.Group();
    g.position.set(-10.7, 0, -6);
    root.add(g);
    const frameMat = woodMat('#4a3826');
    const head = box(0.12, 1.15, 1.6, frameMat); head.position.set(-1.05, 0.75, 0);
    const foot = box(0.1, 0.55, 1.6, frameMat); foot.position.set(1.0, 0.45, 0);
    const railL = box(2.1, 0.1, 0.08, frameMat); railL.position.set(0, 0.5, -0.76);
    const railR = railL.clone(); railR.position.z = 0.76;
    g.add(head, foot, railL, railR);
    const mattress = box(1.95, 0.24, 1.45, new THREE.MeshStandardMaterial({ color: 0xa8a294, roughness: 1 }));
    mattress.position.y = 0.52;
    g.add(mattress);
    const blanket = box(1.35, 0.12, 1.5, new THREE.MeshStandardMaterial({ color: 0x46536b, roughness: 1 }));
    blanket.position.set(0.25, 0.66, 0);
    blanket.rotation.z = 0.02;
    g.add(blanket);
    const pillow = box(0.42, 0.14, 0.72, new THREE.MeshStandardMaterial({ color: 0xb8b2a4, roughness: 1 }));
    pillow.position.set(-0.7, 0.7, 0);
    pillow.rotation.z = 0.05;
    g.add(pillow);

    registerInteract(g, {
      name: 'The bed',
      dist: 2.6,
      handler: () => say('The sheets are cold. The pillow holds an indentation, as if someone left in a hurry — or was never allowed to stay long enough to lie down.', 6800),
    });

    // paper under the bed (lore)
    const underPaper = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.24), new THREE.MeshStandardMaterial({
      map: paperTexture([
        'a house. a tree.',
        'a star above it.',
        'and a hand, scribbled',
        'out so hard the paper',
        'tore.',
      ], { font: 'italic 28px Georgia', w: 320, h: 256 }),
      roughness: 0.9, side: THREE.DoubleSide,
    }));
    underPaper.rotation.x = -Math.PI / 2;
    underPaper.position.set(-0.35, 0.015, 0.55);
    g.add(underPaper);
    registerInteract(underPaper, {
      name: 'A paper under the bed',
      dist: 3.0,
      handler: () => lore('drawing', 'A child’s drawing, folded small and opened often. A house. A tree. A star above it. One hand has been scribbled out so hard the paper tore through.'),
    });
    pushCollider(colliders, -11.85, -6.9, -9.5, -5.1);
  }

  // ---------- nightstand with the locked drawer ----------
  {
    const g = new THREE.Group();
    g.position.set(-11.15, 0, -4.3);
    g.rotation.y = Math.PI / 2; // drawer faces +x (into the room)
    root.add(g);
    const nmat = woodMat('#54402c');
    const body = box(0.55, 0.62, 0.5, nmat); body.position.y = 0.31;
    g.add(body);
    const topPlate = box(0.6, 0.04, 0.55, woodMat('#42301e')); topPlate.position.y = 0.64;
    g.add(topPlate);

    // drawer (slides out along local +z)
    const drawer = new THREE.Group();
    drawer.position.set(0, 0.42, 0);
    const dFront = box(0.48, 0.2, 0.04, woodMat('#42301e'));
    dFront.position.z = 0.26;
    const dBox = box(0.44, 0.16, 0.42, woodMat('#5a4632'));
    dBox.position.z = 0.03;
    dBox.position.y = -0.01;
    const keyholePlate = new THREE.Mesh(new THREE.CircleGeometry(0.035, 12), MAT.brass);
    keyholePlate.position.set(0, 0, 0.285);
    const keyhole = new THREE.Mesh(new THREE.CircleGeometry(0.012, 8), new THREE.MeshStandardMaterial({ color: 0x050505 }));
    keyhole.position.set(0, 0, 0.287);
    drawer.add(dFront, dBox, keyholePlate, keyhole);
    g.add(drawer);

    // tree token hidden inside
    const treeToken = makeToken('tree');
    treeToken.position.set(0, 0.02, 0.05);
    treeToken.visible = false;
    drawer.add(treeToken);
    let treeItem = null;
    let drawerOpened = false;

    registerInteract(g, {
      name: 'A nightstand',
      dist: 2.8,
      handler: () => {
        if (state.drawerOpen) {
          if (!state.tokens.tree) say('The drawer is open. Whatever it kept is still there, glowing faintly green.', 4200);
          else say('The drawer stands open, holding nothing now but the shape of the token.', 4200);
          return;
        }
        if (!state.hasSmallKey) {
          sfx.deny();
          say('Locked. A small keyhole, no bigger than a fingernail. The wood around it is worn — someone opened this often, long ago.', 6200);
          return;
        }
        // unlock
        sfx.unlock();
        state.drawerOpen = true;
        save();
        say('The small iron key turns with a click like a tooth loosening. The drawer comes free a fraction — then gives.', 6200);
        tween(0.9, k => { drawer.position.z = k * 0.42; }, {
          onDone: () => {
            drawerOpened = true;
            treeToken.visible = true;
            treeItem = registerInteract(treeToken, {
              name: 'A tree token',
              handler: () => {
                treeItem = null;
                pickupToken('tree', treeToken, 'The tree token. Green as the day it was cut, and just as cold. It smells faintly of pine and old rooms.');
              },
            });
          },
        });
      },
    });
    pushCollider(colliders, -11.5, -4.65, -10.8, -3.95);

    // expose for save-restore
    bookPuzzles.push({ drawer, treeToken, kind: 'drawer' });
  }

  // ---------- dresser + locket + nutcrackers ----------
  {
    const g = new THREE.Group();
    g.position.set(-4.6, 0, -11.45);
    root.add(g);
    const dmat = woodMat('#4a3826');
    const body = box(1.7, 1.05, 0.55, dmat); body.position.y = 0.55;
    const top = box(1.8, 0.06, 0.62, woodMat('#5a4632')); top.position.y = 1.1;
    g.add(body, top);
    for (const dy of [0.3, 0.62, 0.9]) {
      const face = box(1.56, 0.24, 0.03, woodMat('#54402c'));
      face.position.set(0, dy, 0.29);
      for (const dx of [-0.4, 0.4]) {
        const knob = sphere(0.022, MAT.brass);
        knob.position.set(dx, dy, 0.32);
        g.add(knob);
      }
      g.add(face);
    }

    // locket (lore)
    const locket = new THREE.Group();
    const locketBody = sphere(0.035, MAT.brass, 10);
    locketBody.scale.y = 1.2;
    const chain = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.006, 6, 16), MAT.brass);
    chain.rotation.x = 1.2;
    locket.add(locketBody, chain);
    locket.position.set(0.55, 1.16, 0.1);
    g.add(locket);
    registerInteract(locket, {
      name: 'A silver locket',
      dist: 2.4,
      handler: () => lore('locket', 'A silver locket on a chain. Inside: a lock of hair, and a folded slip in a careful hand — “Remember us. Not the house.”'),
    });

    // three nutcrackers
    function nutcracker(h, opts = {}) {
      const ng = new THREE.Group();
      const coat = new THREE.MeshStandardMaterial({ color: 0x9a2a2e, roughness: 0.7 });
      const black = new THREE.MeshStandardMaterial({ color: 0x14100c, roughness: 0.8 });
      const white = new THREE.MeshStandardMaterial({ color: 0xd8d2c4, roughness: 0.9 });
      const skin = new THREE.MeshStandardMaterial({ color: 0xcfc0a8, roughness: 0.8 });
      const s = h / 0.5; // scale factor around the base build

      const legL = box(0.09 * s, 0.18 * s, 0.13 * s, black); legL.position.set(-0.07 * s, 0.09 * s, 0);
      const legR = legL.clone(); legR.position.x = 0.07 * s;
      const torso = box(0.24 * s, 0.2 * s, 0.16 * s, coat); torso.position.y = 0.28 * s;
      const belt = box(0.25 * s, 0.045 * s, 0.17 * s, black); belt.position.y = 0.235 * s;
      const buckle = box(0.05 * s, 0.035 * s, 0.02 * s, MAT.brass); buckle.position.set(0, 0.235 * s, 0.09 * s);
      const armL = box(0.06 * s, 0.17 * s, 0.07 * s, coat); armL.position.set(-0.15 * s, 0.3 * s, 0); armL.rotation.z = 0.12;
      const armR = armL.clone(); armR.position.x = 0.15 * s; armR.rotation.z = -0.12;
      const head = box(0.15 * s, 0.13 * s, 0.14 * s, skin); head.position.y = 0.45 * s;
      const beard = box(0.13 * s, 0.09 * s, 0.04 * s, white); beard.position.set(0, 0.415 * s, 0.08 * s);
      const mustache = box(0.1 * s, 0.025 * s, 0.03 * s, white); mustache.position.set(0, 0.445 * s, 0.085 * s);
      const eyeL = box(0.02 * s, 0.02 * s, 0.01 * s, black); eyeL.position.set(-0.035 * s, 0.475 * s, 0.075 * s);
      const eyeR = eyeL.clone(); eyeR.position.x = 0.035 * s;
      const hat = box(0.17 * s, 0.13 * s, 0.16 * s, black); hat.position.y = 0.575 * s;
      const hatBand = box(0.175 * s, 0.025 * s, 0.165 * s, MAT.brass); hatBand.position.y = 0.52 * s;
      ng.add(legL, legR, torso, belt, buckle, armL, armR, head, beard, mustache, eyeL, eyeR, hat, hatBand);

      if (opts.sword) {
        // a sword raised in the right hand — snapped at the hilt
        const sword = box(0.02 * s, 0.3 * s, 0.035 * s, MAT.iron);
        sword.position.set(0.19 * s, 0.52 * s, 0.02 * s);
        sword.rotation.z = -0.5;
        ng.add(sword);
        const stub = box(0.02 * s, 0.05 * s, 0.035 * s, woodMat('#6e5638'));
        stub.position.set(0.165 * s, 0.4 * s, 0.02 * s);
        stub.rotation.z = -0.5;
        ng.add(stub);
      }
      if (opts.jawOpen) {
        // replace beard with an open jaw
        ng.remove(beard);
        const jaw = box(0.13 * s, 0.05 * s, 0.1 * s, white);
        jaw.position.set(0, 0.36 * s, 0.05 * s);
        jaw.rotation.x = 0.7;
        ng.add(jaw);
      }
      return ng;
    }

    const nc1 = nutcracker(0.52, { sword: true });
    nc1.position.set(-0.5, 1.13, 0.02);
    nc1.rotation.y = 0.15;
    g.add(nc1);
    const nc2 = nutcracker(0.46);
    nc2.position.set(0.02, 1.13, -0.05);
    nc2.rotation.y = -0.3;
    g.add(nc2);
    const nc3 = nutcracker(0.4, { jawOpen: true });
    nc3.position.set(0.12, 1.13, 0.14);
    nc3.rotation.y = 0.5;
    g.add(nc3);

    registerInteract(nc1, {
      name: 'The nutcracker with the sword',
      dist: 2.6,
      handler: () => say('The soldier with the sword. His blade is gone — snapped at the hilt. The break in the wood looks old, and the paint around it is worn by a thumb, over and over.', 6800),
    });
    registerInteract(nc2, {
      name: 'The middle nutcracker',
      dist: 2.6,
      handler: () => say('Its paint is chipped along one shoulder, where something leaned against it. Night after night. Whatever it was, it waited.', 5600),
    });
    registerInteract(nc3, {
      name: 'The nutcracker with the open jaw',
      dist: 2.6,
      handler: () => say('Its jaw hangs open. Inside: nothing. Only the shape of a nut that isn’t there — and a faint rub-mark, as if it was opened and closed, opened and closed.', 6800),
    });

    pushCollider(colliders, -5.55, -11.85, -3.65, -11.05);
  }

  // ---------- bedroom rug ----------
  {
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.8), new THREE.MeshStandardMaterial({
      map: rugTexture('#33262e', '#4a3a2a'), roughness: 1,
    }));
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(-6.2, 0.012, -4.8);
    rug.receiveShadow = true;
    root.add(rug);
  }

  // ---------- save-restore ----------
  function applyState() {
    // book puzzle
    const bp = bookPuzzles.find(b => b.specials);
    if (bp) {
      for (const key of state.booksPulled) {
        bp.specials[key].position.z = 0.3;
      }
      if (state.booksSolved) {
        bp.tray.position.z = 0.5;
        bp.bellToken.visible = !state.tokens.bell;
        if (!state.tokens.bell) {
          registerInteract(bp.bellToken, {
            name: 'A bell token',
            handler: () => {
              pickupToken('bell', bp.bellToken, 'The bell token. It makes no sound at all — which, in this house, is the loudest thing you have heard.');
            },
          });
        }
      }
    }
    // drawer
    const dr = bookPuzzles.find(b => b.kind === 'drawer');
    if (dr) {
      if (state.drawerOpen) {
        dr.drawer.position.z = 0.42;
        dr.treeToken.visible = !state.tokens.tree;
        if (!state.tokens.tree) {
          registerInteract(dr.treeToken, {
            name: 'A tree token',
            handler: () => {
              pickupToken('tree', dr.treeToken, 'The tree token. Green as the day it was cut, and just as cold.');
            },
          });
        }
      }
    }
  }

  return { root, animators, applyState, refreshObjective };
}