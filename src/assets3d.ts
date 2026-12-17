import * as THREE from 'three';

function makeCanvasTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

let sidewalkTex: THREE.CanvasTexture | null = null;
let roadTex: THREE.CanvasTexture | null = null;
let cowTex: THREE.CanvasTexture | null = null;
let hazardTex: THREE.CanvasTexture | null = null;
let rupeeTex: THREE.CanvasTexture | null = null;
let glowTex: THREE.CanvasTexture | null = null;
let shadowTex: THREE.CanvasTexture | null = null;
let hornOkTex: THREE.CanvasTexture | null = null;

function getSidewalkTex(): THREE.CanvasTexture {
  if (sidewalkTex) return sidewalkTex;
  // Classic Indian interlocking red/grey concrete paver blocks
  sidewalkTex = makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#6e6862';
    ctx.fillRect(0, 0, w, h);

    const bw = 42;
    const bh = 28;
    for (let row = 0; row < h / bh + 1; row++) {
      const offset = (row % 2) * (bw / 2);
      for (let col = -1; col < w / bw + 1; col++) {
        const x = col * bw + offset;
        const y = row * bh;
        const isRed = (row + col) % 3 === 0;
        const shade = (Math.random() - 0.5) * 18;
        if (isRed) {
          ctx.fillStyle = `rgb(${152 + shade}, ${76 + shade * 0.5}, ${66 + shade * 0.5})`;
        } else {
          ctx.fillStyle = `rgb(${145 + shade}, ${142 + shade}, ${136 + shade})`;
        }
        ctx.fillRect(x + 2, y + 2, bw - 4, bh - 4);
        // Subtle bevel highlight
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(x + 2, y + 2, bw - 4, 3);
      }
    }

    // Yellow tactile blind-guide strip near curb
    ctx.fillStyle = '#f9a825';
    ctx.fillRect(w - 46, 0, 30, h);
    ctx.fillStyle = '#ffd54f';
    for (let y = 6; y < h; y += 20) {
      ctx.fillRect(w - 41, y, 20, 8);
    }
  }, 1, 3);
  return sidewalkTex;
}

function getRoadTex(): THREE.CanvasTexture {
  if (roadTex) return roadTex;
  roadTex = makeCanvasTex(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#1f2229';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 600; i++) {
      const v = 25 + Math.random() * 25;
      ctx.fillStyle = `rgb(${v},${v},${v + 4})`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 3, 3);
    }
    // White edge line & dashed center divider
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillRect(10, 0, 6, h);
    ctx.fillStyle = '#ffd54f';
    for (let y = 20; y < h; y += 110) {
      ctx.fillRect(w * 0.5 - 5, y, 10, 58);
    }
  }, 1, 2);
  return roadTex;
}

function getCowTex(): THREE.CanvasTexture {
  if (cowTex) return cowTex;
  cowTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#faf6ee';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#4e342e';
    const spots = [
      [55, 65, 36],
      [175, 85, 42],
      [95, 175, 38],
      [205, 195, 32],
      [32, 195, 24],
    ];
    spots.forEach(([x, y, r]) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    });
  });
  return cowTex;
}

function getHazardTex(): THREE.CanvasTexture {
  if (hazardTex) return hazardTex;
  hazardTex = makeCanvasTex(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#ffb300';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#181818';
    for (let x = -64; x < w + 64; x += 44) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 22, 0);
      ctx.lineTo(x - 10, h);
      ctx.lineTo(x - 32, h);
      ctx.closePath();
      ctx.fill();
    }
  });
  return hazardTex;
}

function getRupeeTex(): THREE.CanvasTexture {
  if (rupeeTex) return rupeeTex;
  rupeeTex = makeCanvasTex(128, 128, (ctx, w, h) => {
    const grad = ctx.createRadialGradient(w / 2, h / 2, 8, w / 2, h / 2, 62);
    grad.addColorStop(0, '#fff9c4');
    grad.addColorStop(0.65, '#ffc107');
    grad.addColorStop(1, '#e65100');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#ff6f00';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 50, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#5d2900';
    ctx.font = 'bold 66px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('₹', w / 2, h / 2 + 4);
  });
  return rupeeTex;
}

function getHornOkTex(): THREE.CanvasTexture {
  if (hornOkTex) return hornOkTex;
  hornOkTex = makeCanvasTex(256, 96, (ctx, w, h) => {
    ctx.fillStyle = '#fbc02d';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#d50000';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#1b5e20';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('HORN OK PLEASE', w / 2, h / 2);
  });
  return hornOkTex;
}

export function getGlowTex(): THREE.CanvasTexture {
  if (glowTex) return glowTex;
  glowTex = makeCanvasTex(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255, 235, 150, 0.95)');
    g.addColorStop(0.35, 'rgba(255, 183, 77, 0.45)');
    g.addColorStop(1, 'rgba(255, 152, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
  return glowTex;
}

export function getShadowTex(): THREE.CanvasTexture {
  if (shadowTex) return shadowTex;
  shadowTex = makeCanvasTex(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 6, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
    g.addColorStop(0.6, 'rgba(0, 0, 0, 0.25)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
  return shadowTex;
}

const signTexCache = new Map<string, THREE.CanvasTexture>();

function makeSignTex(title: string, bg: string, fg: string): THREE.CanvasTexture {
  const key = `${title}|${bg}|${fg}`;
  const cached = signTexCache.get(key);
  if (cached) return cached;
  const tex = makeCanvasTex(256, 96, (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = fg;
    ctx.lineWidth = 6;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.fillStyle = fg;
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, w / 2, h / 2);
  });
  signTexCache.set(key, tex);
  return tex;
}

// ==========================================
// SKY DOME & DISTANT INDIAN CITY SKYLINE
// ==========================================
export function createSkyDome(): THREE.Mesh {
  const skyTex = makeCanvasTex(64, 512, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0.0, '#0d0824');
    grad.addColorStop(0.32, '#2a1659');
    grad.addColorStop(0.55, '#7b1fa2');
    grad.addColorStop(0.72, '#e65100');
    grad.addColorStop(0.84, '#ffb74d');
    grad.addColorStop(1.0, '#2a1659');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  });
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(130, 24, 16),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
  );
  return dome;
}

export function createCitySkyline(): THREE.Group {
  const skyline = new THREE.Group();
  const bldgMat = new THREE.MeshBasicMaterial({ color: 0x160d2e, fog: false });
  const winMat = new THREE.MeshBasicMaterial({ color: 0xffca28, fog: false });

  for (let i = 0; i < 24; i++) {
    const x = -65 + i * 5.8 + (Math.random() - 0.5) * 2;
    const w = 3.2 + Math.random() * 3.5;
    const h = 10 + Math.random() * 24;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 3), bldgMat);
    b.position.set(x, h / 2 - 2, -108 - Math.random() * 12);
    skyline.add(b);

    // Tiny lit windows
    for (let wy = 3; wy < h - 2; wy += 3.2) {
      if (Math.random() < 0.6) {
        const win = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.7), winMat);
        win.position.set(x + (Math.random() - 0.5) * (w * 0.5), wy, b.position.z + 1.55);
        skyline.add(win);
      }
    }
  }
  return skyline;
}

// ==========================================
// 1. ANATOMICAL HUMAN RIG BUILDER (Blender-style proportions)
// ==========================================
export interface HumanLimbs {
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftElbow: THREE.Group;
  rightElbow: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftKnee: THREE.Group;
  rightKnee: THREE.Group;
}

interface HumanStyle {
  skin: number;
  shirt: number;
  pants: number;
  shoe: number;
  hair: number;
  facingNegZ: boolean;
  shades?: boolean;
  cap?: number;
  backpack?: boolean;
  beard?: boolean;
  topi?: boolean;
  specs?: boolean;
}

function buildHumanAnatomy(s: HumanStyle): HumanLimbs {
  const body = new THREE.Group();
  const dir = s.facingNegZ ? -1 : 1;

  const skinMat = new THREE.MeshStandardMaterial({ color: s.skin, roughness: 0.55 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: s.shirt, roughness: 0.5 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: s.pants, roughness: 0.68 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: s.shoe, roughness: 0.4 });
  const hairMat = new THREE.MeshStandardMaterial({ color: s.hair, roughness: 0.75 });

  // Pelvis / Hips
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.18, 12), pantsMat);
  pelvis.scale.set(1.15, 1, 0.78);
  pelvis.position.y = 0.86;
  pelvis.castShadow = true;
  body.add(pelvis);

  // Tapered Chest / Torso (broader shoulders, narrower waist)
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.54, 14), shirtMat);
  chest.scale.set(1.15, 1, 0.74);
  chest.position.y = 1.21;
  chest.castShadow = true;
  body.add(chest);

  // Rounded Shoulders
  [-0.27, 0.27].forEach((sx) => {
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 10), shirtMat);
    sh.position.set(sx, 1.44, 0);
    body.add(sh);
  });

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 0.14, 10), skinMat);
  neck.position.y = 1.53;
  body.add(neck);

  // Backpack (optional)
  if (s.backpack) {
    const bagMat = new THREE.MeshStandardMaterial({ color: 0x263238, roughness: 0.55 });
    const bag = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.26, 6, 10), bagMat);
    bag.scale.set(1.15, 1, 0.6);
    bag.position.set(0, 1.22, -dir * 0.22);
    bag.castShadow = true;
    body.add(bag);
  }

  // Detailed Sculpted Head & Face
  const head = new THREE.Group();
  head.position.set(0, 1.74, 0);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 16), skinMat);
  skull.scale.set(0.92, 1.08, 0.98);
  skull.castShadow = true;
  head.add(skull);

  // Ears
  [-0.19, 0.19].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), skinMat);
    ear.scale.set(0.6, 1.1, 0.7);
    ear.position.set(ex, 0.0, 0);
    head.add(ear);
  });

  // Nose
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.09, 8), skinMat);
  nose.rotation.x = dir * (Math.PI / 2);
  nose.position.set(0, -0.01, dir * 0.21);
  head.add(nose);

  // Eyes (or shades)
  if (s.shades) {
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0d0d0d, metalness: 0.9, roughness: 0.15 });
    const shades = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.085, 0.07), glassMat);
    shades.position.set(0, 0.035, dir * 0.19);
    head.add(shades);
  } else {
    const eyeW = new THREE.MeshStandardMaterial({ color: 0xffffff });
    const eyeP = new THREE.MeshStandardMaterial({ color: 0x1a1a1a });
    [-0.072, 0.072].forEach((ex) => {
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeW);
      sclera.position.set(ex, 0.04, dir * 0.185);
      head.add(sclera);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), eyeP);
      pupil.position.set(ex, 0.04, dir * 0.205);
      head.add(pupil);
    });
    if (s.specs) {
      const rimMat = new THREE.MeshStandardMaterial({ color: 0x212121 });
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.02, 0.04), rimMat);
      bridge.position.set(0, 0.045, dir * 0.205);
      head.add(bridge);
    }
  }

  // Hair / Beard / Cap / Topi
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.222, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  hair.scale.set(0.94, 1.06, 1.0);
  hair.position.y = 0.02;
  head.add(hair);

  if (s.cap !== undefined) {
    const capMat = new THREE.MeshStandardMaterial({ color: s.cap, roughness: 0.45 });
    const visor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.22, 0.035, 14, 1, false, -Math.PI * 0.4, Math.PI * 0.8),
      capMat
    );
    visor.position.set(0, 0.09, dir * 0.14);
    if (s.facingNegZ) visor.rotation.y = Math.PI;
    head.add(visor);
  }

  if (s.beard) {
    const beard = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), hairMat);
    beard.scale.set(0.92, 0.95, 0.78);
    beard.position.set(0, -0.1, dir * 0.07);
    head.add(beard);
  }

  if (s.topi) {
    const topiMat = new THREE.MeshStandardMaterial({ color: 0xfafafa, roughness: 0.7 });
    const topi = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.14, 12), topiMat);
    topi.position.y = 0.24;
    head.add(topi);
  }

  body.add(head);

  // 2-Segment Articulated Arms (Shoulder -> Upper Arm -> Elbow -> Forearm -> Hand)
  const makeArm = (x: number) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(x, 1.44, 0);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.062, 0.28, 10), shirtMat);
    upper.position.y = -0.14;
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.y = -0.28;
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.048, 0.26, 10), skinMat);
    forearm.position.y = -0.13;
    forearm.castShadow = true;
    elbow.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.062, 8, 8), skinMat);
    hand.position.y = -0.28;
    elbow.add(hand);

    shoulder.add(elbow);
    body.add(shoulder);
    return { shoulder, elbow };
  };
  const lA = makeArm(-0.32);
  const rA = makeArm(0.32);

  // 2-Segment Articulated Legs (Hip -> Thigh -> Knee -> Calf -> Shoe)
  const makeLeg = (x: number) => {
    const hip = new THREE.Group();
    hip.position.set(x, 0.82, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.082, 0.38, 10), pantsMat);
    thigh.position.y = -0.19;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.38;

    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.06, 0.38, 10), pantsMat);
    calf.position.y = -0.19;
    calf.castShadow = true;
    knee.add(calf);

    const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.16, 4, 8), shoeMat);
    shoe.rotation.x = Math.PI / 2;
    shoe.position.set(0, -0.4, dir * 0.05);
    shoe.castShadow = true;
    knee.add(shoe);

    hip.add(knee);
    body.add(hip);
    return { hip, knee };
  };
  const lL = makeLeg(-0.13);
  const rL = makeLeg(0.13);

  return {
    body,
    head,
    leftArm: lA.shoulder,
    rightArm: rA.shoulder,
    leftElbow: lA.elbow,
    rightElbow: rA.elbow,
    leftLeg: lL.hip,
    rightLeg: rL.hip,
    leftKnee: lL.knee,
    rightKnee: rL.knee,
  };
}

export interface PlayerRig extends HumanLimbs {
  group: THREE.Group;
  aura: THREE.Mesh;
  shadow: THREE.Mesh;
}

export function createPlayer(): PlayerRig {
  const group = new THREE.Group();
  const limbs = buildHumanAnatomy({
    skin: 0xc68642,
    shirt: 0xff6d00,
    pants: 0x1a365d,
    shoe: 0xfafafa,
    hair: 0x141414,
    facingNegZ: true,
    shades: true,
    cap: 0xffeb3b,
    backpack: true,
  });
  group.add(limbs.body);

  // Chai Rush golden aura
  const aura = new THREE.Mesh(
    new THREE.TorusGeometry(0.85, 0.06, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0xffd54f, transparent: true, opacity: 0.85 })
  );
  aura.rotation.x = Math.PI / 2;
  aura.position.y = 0.2;
  aura.visible = false;
  group.add(aura);

  // Ground shadow blob
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.5),
    new THREE.MeshBasicMaterial({ map: getShadowTex(), transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  return { group, ...limbs, aura, shadow };
}

// ==========================================
// 2. SACRED COW (Organic Zebu Cow + Marigold Garland)
// ==========================================
export function createCow(): { mesh: THREE.Group; tail: THREE.Mesh } {
  const cow = new THREE.Group();
  const hideMat = new THREE.MeshStandardMaterial({ map: getCowTex(), roughness: 0.65 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfaf6ee, roughness: 0.65 });
  const hornMat = new THREE.MeshStandardMaterial({ color: 0xd7ccc8, roughness: 0.35 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x2c1b18, roughness: 0.6 });
  const bellMat = new THREE.MeshStandardMaterial({ color: 0xffd54f, metalness: 0.8, roughness: 0.25 });
  const marigoldMat = new THREE.MeshStandardMaterial({ color: 0xff9100, roughness: 0.6 });

  // Rounded Torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.46, 0.9, 8, 14), hideMat);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, 0.9, 0);
  torso.castShadow = true;
  cow.add(torso);

  // Zebu Hump
  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), whiteMat);
  hump.scale.set(0.85, 1.15, 1.0);
  hump.position.set(0, 1.38, -0.32);
  hump.castShadow = true;
  cow.add(hump);

  // Neck + Rounded Head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.5, 10), whiteMat);
  neck.position.set(0, 1.05, -0.68);
  neck.rotation.x = -0.45;
  cow.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 12), whiteMat);
  head.scale.set(0.9, 0.95, 1.2);
  head.position.set(0, 1.2, -0.96);
  head.castShadow = true;
  cow.add(head);

  const snout = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.16, 0.16, 6, 10),
    new THREE.MeshStandardMaterial({ color: 0xffab91, roughness: 0.5 })
  );
  snout.rotation.z = Math.PI / 2;
  snout.position.set(0, 1.08, -1.26);
  cow.add(snout);

  // Curved Horns, Ears, Eyes
  [-0.18, 0.18].forEach((x) => {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.36, 10), hornMat);
    horn.position.set(x, 1.5, -0.92);
    horn.rotation.z = x < 0 ? 0.42 : -0.42;
    cow.add(horn);

    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.16, 4, 8), darkMat);
    ear.rotation.z = x < 0 ? 1.1 : -1.1;
    ear.position.set(x * 1.85, 1.26, -0.88);
    cow.add(ear);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), darkMat);
    eye.position.set(x * 1.05, 1.26, -1.18);
    cow.add(eye);
  });

  // Marigold garland & brass bell
  const garland = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.065, 8, 18), marigoldMat);
  garland.position.set(0, 1.02, -0.68);
  garland.rotation.x = 0.35;
  cow.add(garland);

  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), bellMat);
  bell.position.set(0, 0.7, -0.82);
  cow.add(bell);

  // 4 Capsule Legs with hooves
  [
    [-0.28, -0.52],
    [0.28, -0.52],
    [-0.28, 0.52],
    [0.28, 0.52],
  ].forEach(([x, z]) => {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.44, 4, 8), whiteMat);
    leg.position.set(x, 0.32, z);
    leg.castShadow = true;
    cow.add(leg);
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.08, 8), darkMat);
    hoof.position.set(x, 0.04, z);
    cow.add(hoof);
  });

  // Swishing tail
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.58, 6), darkMat);
  tail.position.set(0, 0.85, 0.78);
  tail.rotation.x = 0.25;
  cow.add(tail);

  cow.rotation.y = Math.PI * 0.38;
  return { mesh: cow, tail };
}

// ==========================================
// 3. CRASHING CAR (Sleek Indian Taxi / Hatchback + Headlight Beams)
// ==========================================
export function createCrashingCar(isTaxi = false): THREE.Group {
  const car = new THREE.Group();
  const bodyColor = isTaxi ? 0xfdd835 : 0xe53935;
  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, metalness: 0.45, roughness: 0.28 });
  const roofMat = new THREE.MeshStandardMaterial({ color: isTaxi ? 0x1a1a1a : bodyColor, metalness: 0.35, roughness: 0.3 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x111c26, metalness: 0.85, roughness: 0.1 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.85 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcfd8dc, metalness: 0.75, roughness: 0.25 });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfff59d,
    emissiveIntensity: 2.2,
  });

  // Lower body
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.54, 3.25), bodyMat);
  chassis.position.y = 0.52;
  chassis.castShadow = true;
  car.add(chassis);

  // Sloped hood front (+Z)
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.22, 1.05), bodyMat);
  hood.position.set(0, 0.76, 1.02);
  hood.rotation.x = 0.14;
  car.add(hood);

  // Cabin
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.52, 1.6), roofMat);
  cabin.position.set(0, 1.05, -0.1);
  cabin.castShadow = true;
  car.add(cabin);

  // Angled windshield
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.46, 1.66), glassMat);
  windshield.position.set(0, 1.04, -0.1);
  car.add(windshield);

  // Taxi roof sign
  if (isTaxi) {
    const taxiSign = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.18, 0.24),
      new THREE.MeshStandardMaterial({ color: 0xffeb3b, emissive: 0xffa000, emissiveIntensity: 0.8 })
    );
    taxiSign.position.set(0, 1.4, -0.05);
    car.add(taxiSign);
  }

  // Grille & Bumper
  const grille = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 0.22, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x212121, metalness: 0.5 })
  );
  grille.position.set(0, 0.52, 1.64);
  car.add(grille);

  const bumper = new THREE.Mesh(
    new THREE.BoxGeometry(1.78, 0.18, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x263238 })
  );
  bumper.position.set(0, 0.3, 1.62);
  car.add(bumper);

  // Headlights + Translucent Light Cones!
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfff59d,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  [-0.58, 0.58].forEach((x) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), headlightMat);
    hl.position.set(x, 0.56, 1.64);
    car.add(hl);

    const beam = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.8, 12, 1, true), beamMat);
    beam.rotation.x = -Math.PI / 2;
    beam.position.set(x, 0.45, 3.05);
    car.add(beam);
  });

  // 4 Wheels
  [
    [-0.86, 0.96],
    [0.86, 0.96],
    [-0.86, -0.96],
    [0.86, -0.96],
  ].forEach(([x, z]) => {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 16), wheelMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(x, 0.32, z);
    wheel.castShadow = true;
    car.add(wheel);

    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.24, 12), rimMat);
    rim.rotation.z = Math.PI / 2;
    rim.position.set(x, 0.32, z);
    car.add(rim);
  });

  return car;
}

// ==========================================
// 4. AUTO-RICKSHAW (Iconic Green & Yellow + "HORN OK PLEASE")
// ==========================================
export function createAutoRickshaw(): THREE.Group {
  const auto = new THREE.Group();
  const greenMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, metalness: 0.2, roughness: 0.35 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfbc02d, metalness: 0.2, roughness: 0.35 });
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.7 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x151515 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.72, 2.05), greenMat);
  base.position.y = 0.62;
  base.castShadow = true;
  auto.add(base);

  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.26, 2.08), yellowMat);
  topTrim.position.y = 0.96;
  auto.add(topTrim);

  // Rounded canopy roof
  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.85, 12, 1, false, 0, Math.PI), canopyMat);
  canopy.rotation.z = Math.PI / 2;
  canopy.rotation.y = Math.PI / 2;
  canopy.position.set(0, 1.38, 0.08);
  canopy.castShadow = true;
  auto.add(canopy);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.6, 0.14), canopyMat);
  backWall.position.set(0, 1.35, 0.95);
  auto.add(backWall);

  // Rear "HORN OK PLEASE" plate facing +Z (toward player)
  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.38, 0.08),
    new THREE.MeshStandardMaterial({ map: getHornOkTex() })
  );
  plate.position.set(0, 0.72, 1.05);
  auto.add(plate);

  // Taillights
  [-0.55, 0.55].forEach((x) => {
    const tl = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.12, 0.06),
      new THREE.MeshStandardMaterial({ color: 0xff1744, emissive: 0xd50000, emissiveIntensity: 1.5 })
    );
    tl.position.set(x, 0.55, 1.04);
    auto.add(tl);
  });

  // 3 Wheels
  [
    [0, -0.78],
    [-0.72, 0.7],
    [0.72, 0.7],
  ].forEach(([x, z]) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.18, 14), wheelMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(x, 0.26, z);
    auto.add(w);
  });

  return auto;
}

// ==========================================
// 5. OPEN POTHOLE / MANHOLE
// ==========================================
export function createPothole(): THREE.Group {
  const g = new THREE.Group();
  const rim = new THREE.Mesh(
    new THREE.RingGeometry(0.62, 0.98, 18),
    new THREE.MeshStandardMaterial({ color: 0x373737, side: THREE.DoubleSide, roughness: 0.95 })
  );
  rim.rotation.x = -Math.PI / 2;
  rim.position.y = 0.025;
  g.add(rim);

  const pit = new THREE.Mesh(
    new THREE.CircleGeometry(0.64, 18),
    new THREE.MeshBasicMaterial({ color: 0x07060a })
  );
  pit.rotation.x = -Math.PI / 2;
  pit.position.y = 0.03;
  g.add(pit);

  const water = new THREE.Mesh(
    new THREE.CircleGeometry(0.5, 16),
    new THREE.MeshStandardMaterial({ color: 0x4e342e, roughness: 0.08, metalness: 0.65 })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.035;
  g.add(water);

  // Safety cone with white reflective stripe
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 0.6, 12),
    new THREE.MeshStandardMaterial({ color: 0xff5722, roughness: 0.35 })
  );
  cone.position.set(0.75, 0.3, 0.35);
  cone.castShadow = true;
  g.add(cone);

  const stripe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.145, 0.12, 12),
    new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.3 })
  );
  stripe.position.set(0.75, 0.34, 0.35);
  g.add(stripe);

  return g;
}

// ==========================================
// 6. CHAI CART (Bazaar Umbrella + Kettle + Samosa Box)
// ==========================================
export function createChaiCart(): THREE.Group {
  const cart = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6d4c41, roughness: 0.8 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xcfd8dc, metalness: 0.75, roughness: 0.25 });
  const umbMat = new THREE.MeshStandardMaterial({ color: 0xd50000, roughness: 0.55 });

  const table = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.82, 1.35), woodMat);
  table.position.y = 0.72;
  table.castShadow = true;
  cart.add(table);

  // Brass tea kettle
  const kettle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.24, 0.34, 14),
    new THREE.MeshStandardMaterial({ color: 0xffb300, metalness: 0.8, roughness: 0.25 })
  );
  kettle.position.set(-0.35, 1.3, 0.1);
  cart.add(kettle);

  // Glass samosa display box
  const glassBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.38, 0.48),
    new THREE.MeshStandardMaterial({ color: 0xe0f7fa, transparent: true, opacity: 0.45 })
  );
  glassBox.position.set(0.32, 1.32, 0.15);
  cart.add(glassBox);

  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(1.24, 0.4, 0.08),
    new THREE.MeshStandardMaterial({ map: makeSignTex('SHARMA CHAI', '#ff6f00', '#ffffff') })
  );
  sign.position.set(0, 0.78, 0.7);
  cart.add(sign);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.65, 8), metalMat);
  pole.position.set(0.35, 1.82, 0);
  cart.add(pole);

  const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.46, 8), umbMat);
  canopy.position.set(0.35, 2.62, 0);
  canopy.castShadow = true;
  cart.add(canopy);

  [-0.82, 0.82].forEach((x) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.1, 14), woodMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(x, 0.3, 0);
    cart.add(w);
  });

  return cart;
}

// ==========================================
// 7. OVERHEAD BARRIER (Slide under!)
// ==========================================
export function createOverheadBarrier(): THREE.Group {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x90a4ae, metalness: 0.5, roughness: 0.4 });
  const boardMat = new THREE.MeshStandardMaterial({ map: getHazardTex(), roughness: 0.45 });

  [-0.95, 0.95].forEach((x) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.45, 10), poleMat);
    post.position.set(x, 1.22, 0);
    post.castShadow = true;
    g.add(post);
  });

  const board = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.95, 0.25), boardMat);
  board.position.set(0, 1.82, 0);
  board.castShadow = true;
  g.add(board);

  // Blinking-style amber warning lamps on top
  [-0.75, 0.75].forEach((x) => {
    const lamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xffab00, emissive: 0xff6d00, emissiveIntensity: 2.2 })
    );
    lamp.position.set(x, 2.38, 0);
    g.add(lamp);
  });

  return g;
}

// ==========================================
// 8. COLLECTIBLES (Rupee Coin & Cutting Chai)
// ==========================================
export function createCoin(): THREE.Mesh {
  const mat = new THREE.MeshStandardMaterial({
    map: getRupeeTex(),
    metalness: 0.65,
    roughness: 0.2,
    emissive: 0xffa000,
    emissiveIntensity: 0.35,
  });
  const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.09, 20), mat);
  coin.rotation.x = Math.PI / 2;
  coin.castShadow = true;
  return coin;
}

export function createChaiPowerup(): THREE.Group {
  const g = new THREE.Group();
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.16, 0.52, 14),
    new THREE.MeshStandardMaterial({
      color: 0xd7ccc8,
      emissive: 0xff9800,
      emissiveIntensity: 0.85,
      roughness: 0.15,
    })
  );
  glass.position.y = 0.26;
  g.add(glass);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.46, 0.045, 8, 22),
    new THREE.MeshBasicMaterial({ color: 0xffeb3b })
  );
  ring.position.y = 0.26;
  g.add(ring);

  return g;
}

// ==========================================
// 9. INDIAN STREET ENVIRONMENT CHUNK (Trees, Glowing Shops, Streetlamps)
// ==========================================
const SHOP_SIGNS = [
  ['SHARMA CHAI', '#ff6f00', '#ffffff'],
  ['GUPTA MOBILES', '#1565c0', '#ffeb3b'],
  ['DELHI DARBAR', '#b71c1c', '#ffd54f'],
  ['RAJU PAAN', '#2e7d32', '#ffffff'],
  ['XEROX & PRINT', '#4a148c', '#fff59d'],
];

export function createStreetSegment(length = 24): THREE.Group {
  const seg = new THREE.Group();

  // Main 3-lane Interlocking Paver Sidewalk
  const sidewalk = new THREE.Mesh(
    new THREE.BoxGeometry(8.4, 0.4, length),
    new THREE.MeshStandardMaterial({ map: getSidewalkTex(), roughness: 0.82 })
  );
  sidewalk.position.set(0, -0.2, 0);
  sidewalk.receiveShadow = true;
  seg.add(sidewalk);

  // Curbstone painted yellow & black
  const curb = new THREE.Mesh(
    new THREE.BoxGeometry(0.35, 0.46, length),
    new THREE.MeshStandardMaterial({ map: getHazardTex(), roughness: 0.6 })
  );
  curb.position.set(4.2, -0.17, 0);
  curb.receiveShadow = true;
  seg.add(curb);

  // Adjacent Busy Road
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(10.5, length),
    new THREE.MeshStandardMaterial({ map: getRoadTex(), roughness: 0.88 })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(9.6, -0.35, 0);
  road.receiveShadow = true;
  seg.add(road);

  // Left-side Indian Shops, Awnings & Roadside Trees
  const wallColors = [0xffcc80, 0x80cbc4, 0xf48fb1, 0xffe082, 0xb39ddb];
  for (let z = -length / 2 + 4; z < length / 2; z += 8) {
    const color = wallColors[Math.floor(Math.random() * wallColors.length)];
    const h = 5.5 + Math.random() * 5.0;
    const building = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, h, 7.2),
      new THREE.MeshStandardMaterial({ color, roughness: 0.85 })
    );
    building.position.set(-6.9, h / 2 - 0.2, z);
    building.receiveShadow = true;
    seg.add(building);

    // Corrugated awning
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.14, 6.4),
      new THREE.MeshStandardMaterial({ color: 0x263238, roughness: 0.5 })
    );
    awning.position.set(-4.3, 2.55, z);
    awning.rotation.z = -0.24;
    seg.add(awning);

    // Glowing shop sign
    const [title, bg, fg] = SHOP_SIGNS[Math.floor(Math.random() * SHOP_SIGNS.length)];
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.95, 3.6),
      new THREE.MeshStandardMaterial({
        map: makeSignTex(title, bg, fg),
        emissive: 0x332211,
      })
    );
    sign.position.set(-4.45, 3.3, z);
    seg.add(sign);

    // Warm bazaar string bulbs under awning
    for (let bz = z - 2.4; bz <= z + 2.4; bz += 1.2) {
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 6, 6),
        new THREE.MeshBasicMaterial({ color: 0xffe082 })
      );
      bulb.position.set(-3.75, 2.35, bz);
      seg.add(bulb);
    }
  }

  // Neem Tree on the left edge
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.28, 3.2, 8),
    new THREE.MeshStandardMaterial({ color: 0x4e342e, roughness: 0.9 })
  );
  trunk.position.set(-4.4, 1.4, -length * 0.25);
  trunk.castShadow = true;
  seg.add(trunk);

  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.8 });
  [
    [-4.4, 3.5, -length * 0.25, 1.25],
    [-3.8, 3.1, -length * 0.25 + 0.5, 0.95],
    [-4.9, 3.2, -length * 0.25 - 0.4, 0.95],
  ].forEach(([x, y, z, r]) => {
    const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), foliageMat);
    leaf.position.set(x, y, z);
    leaf.castShadow = true;
    seg.add(leaf);
  });

  // Streetlamp on the right curb with warm glow halo
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.12, 5.4, 8),
    new THREE.MeshStandardMaterial({ color: 0x37474f, metalness: 0.6 })
  );
  pole.position.set(4.15, 2.5, 0);
  seg.add(pole);

  const arm = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 0.08, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x37474f })
  );
  arm.position.set(4.75, 5.15, 0);
  seg.add(arm);

  const bulb = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.12, 0.22),
    new THREE.MeshBasicMaterial({ color: 0xfff9c4 })
  );
  bulb.position.set(5.25, 5.08, 0);
  seg.add(bulb);

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: getGlowTex(), color: 0xffd54f, transparent: true, blending: THREE.AdditiveBlending })
  );
  halo.scale.set(3.2, 3.2, 1);
  halo.position.set(5.25, 5.0, 0);
  seg.add(halo);

  return seg;
}


// ==========================================
// 10. COW POOP (Gobar Hazard + Buzzing Flies)
// ==========================================
export function createCowPoop(): { mesh: THREE.Group; flies: THREE.Group } {
  const g = new THREE.Group();
  const poopMat = new THREE.MeshStandardMaterial({
    color: 0x4e342e,
    roughness: 0.35,
    metalness: 0.05,
  });

  // Coiled 3D spiral mound
  [
    [0.42, 0.14, 0.08],
    [0.29, 0.12, 0.22],
    [0.16, 0.1, 0.34],
  ].forEach(([r, tube, y]) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, 14), poopMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    ring.castShadow = true;
    g.add(ring);
  });

  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.22, 8), poopMat);
  tip.position.y = 0.45;
  g.add(tip);

  // Buzzing flies
  const flies = new THREE.Group();
  const flyMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
  for (let i = 0; i < 3; i++) {
    const fly = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), flyMat);
    const ang = (i / 3) * Math.PI * 2;
    fly.position.set(Math.cos(ang) * 0.42, 0.65 + i * 0.08, Math.sin(ang) * 0.42);
    flies.add(fly);
  }
  g.add(flies);

  return { mesh: g, flies };
}

// ==========================================
// 11. SCOOTER / BIKE ON CROSSWALK
// ==========================================
export function createScooterBiker(): THREE.Group {
  const g = new THREE.Group();
  const bikeMat = new THREE.MeshStandardMaterial({ color: 0x0288d1, metalness: 0.45, roughness: 0.3 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.7 });
  const riderMat = new THREE.MeshStandardMaterial({ color: 0x455a64, roughness: 0.6 });
  const helmetMat = new THREE.MeshStandardMaterial({ color: 0xfdd835, metalness: 0.3, roughness: 0.3 });

  // Scooter body
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.35, 1.45), bikeMat);
  deck.position.y = 0.42;
  deck.castShadow = true;
  g.add(deck);

  const frontShield = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.75, 0.24), bikeMat);
  frontShield.position.set(0, 0.75, -0.55);
  frontShield.rotation.x = -0.2;
  g.add(frontShield);

  // Handlebar + glowing headlight
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.65, 8), darkMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.15, -0.48);
  g.add(bar);

  const hl = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xfff9c4 })
  );
  hl.position.set(0, 0.96, -0.68);
  g.add(hl);

  // Wheels
  [-0.55, 0.55].forEach((z) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 12), darkMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(0, 0.24, z);
    g.add(w);
  });

  // Rider
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.42, 4, 8), riderMat);
  torso.position.set(0, 1.05, 0.08);
  torso.rotation.x = 0.22;
  torso.castShadow = true;
  g.add(torso);

  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 10), helmetMat);
  helmet.position.set(0, 1.52, -0.02);
  g.add(helmet);

  return g;
}

// ==========================================
// 12. SIDEWALK PEDESTRIANS (Anatomical NPC Humans)
// ==========================================
export interface PedestrianRig extends HumanLimbs {
  mesh: THREE.Group;
}

const NPC_COLORS = [0x00897b, 0xd81b60, 0x3949ab, 0xfb8c00, 0x8e24aa, 0x43a047];

export function createPedestrian(): PedestrianRig {
  const shirtColor = NPC_COLORS[Math.floor(Math.random() * NPC_COLORS.length)];
  const limbs = buildHumanAnatomy({
    skin: 0xc68642,
    shirt: shirtColor,
    pants: 0x263238,
    shoe: 0x3e2723,
    hair: 0x111111,
    facingNegZ: false,
    backpack: Math.random() < 0.4,
  });
  return { mesh: limbs.body, ...limbs };
}

// ==========================================
// 13. ELECTION RALLY STAGE + DANCING POLITICIANS
// ==========================================
export interface DancingPolitician extends HumanLimbs {
  group: THREE.Group;
}

export interface RallyStageRig {
  mesh: THREE.Group;
  dancers: DancingPolitician[];
}

function createPolitician(
  jacketColor: number,
  hasBeard: boolean,
  hasTopi: boolean
): DancingPolitician {
  const limbs = buildHumanAnatomy({
    skin: 0xd49b6a,
    shirt: jacketColor,
    pants: 0xfafafa,
    shoe: 0x212121,
    hair: hasBeard ? 0xeeeeee : 0x212121,
    facingNegZ: false,
    beard: hasBeard,
    topi: hasTopi,
    specs: true,
  });
  return { group: limbs.body, ...limbs };
}

export function createRallyStage(): RallyStageRig {
  const stage = new THREE.Group();

  // Raised wooden platform on the left roadside
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.7, 6.2),
    new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.8 })
  );
  deck.position.y = 0.35;
  deck.receiveShadow = true;
  stage.add(deck);

  // Tricolor-inspired stage backdrop
  const back = new THREE.Mesh(
    new THREE.BoxGeometry(0.25, 3.2, 6.0),
    new THREE.MeshStandardMaterial({ color: 0xff6f00, roughness: 0.6 })
  );
  back.position.set(-1.95, 2.2, 0);
  stage.add(back);

  const banner = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 1.1, 5.4),
    new THREE.MeshStandardMaterial({
      map: makeSignTex('CHUNAV RALLY!', '#1a237e', '#ffeb3b'),
      emissive: 0x222222,
    })
  );
  banner.position.set(-1.82, 2.9, 0);
  banner.rotation.y = Math.PI / 2;
  stage.add(banner);

  // 3 Dancing Indian Politicians facing the sidewalk (+X)
  const p1 = createPolitician(0xff6d00, true, false); // Saffron Nehru jacket + white beard
  p1.group.position.set(0.2, 0.7, 0);
  p1.group.rotation.y = Math.PI / 2;
  stage.add(p1.group);

  const p2 = createPolitician(0x1565c0, false, true); // Blue vest + Gandhi topi
  p2.group.position.set(0.1, 0.7, -1.7);
  p2.group.rotation.y = Math.PI / 2;
  stage.add(p2.group);

  const p3 = createPolitician(0x2e7d32, false, false); // Green vest
  p3.group.position.set(0.1, 0.7, 1.7);
  p3.group.rotation.y = Math.PI / 2;
  stage.add(p3.group);

  return { mesh: stage, dancers: [p1, p2, p3] };
}

// ==========================================
// 14. ZEBRA CROSSWALK STRIPES
// ==========================================
export function createZebraCrosswalk(): THREE.Group {
  const g = new THREE.Group();
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xfafafa, roughness: 0.7 });
  for (let x = -3.4; x <= 3.4; x += 1.35) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.03, 2.6), stripeMat);
    stripe.position.set(x, 0.02, 0);
    stripe.receiveShadow = true;
    g.add(stripe);
  }
  return g;
}
