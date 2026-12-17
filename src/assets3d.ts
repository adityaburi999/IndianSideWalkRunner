import * as THREE from 'three';
import { cloneGlb, glbModels } from './models';

// Subway-Surfers-style Curved World vertex shader!
function applyCurvedWorld(mat: THREE.Material): void {
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `
      vec4 mvPosition = vec4( transformed, 1.0 );
      #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition;
      #endif
      vec4 worldPos = modelMatrix * mvPosition;
      float distZ = max(0.0, -worldPos.z);
      worldPos.y -= distZ * distZ * 0.0022;
      worldPos.x += distZ * distZ * 0.0007;
      mvPosition = viewMatrix * worldPos;
      gl_Position = projectionMatrix * mvPosition;
      `
    );
  };
}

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

// ==========================================
// CACHED TEXTURES & SHARED MATERIALS (ZERO RUNTIME SHADER STUTTER!)
// ==========================================
let sidewalkTex: THREE.CanvasTexture | null = null;
let roadTex: THREE.CanvasTexture | null = null;
let cowTex: THREE.CanvasTexture | null = null;
let hazardTex: THREE.CanvasTexture | null = null;
let rupeeTex: THREE.CanvasTexture | null = null;
let glowTex: THREE.CanvasTexture | null = null;
let shadowTex: THREE.CanvasTexture | null = null;
let hornOkTex: THREE.CanvasTexture | null = null;
const signTexCache = new Map<string, THREE.CanvasTexture>();

function getSidewalkTex(): THREE.CanvasTexture {
  if (sidewalkTex) return sidewalkTex;
  sidewalkTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#6e6862';
    ctx.fillRect(0, 0, w, h);
    const bw = 32;
    const bh = 22;
    for (let row = 0; row < h / bh + 1; row++) {
      const offset = (row % 2) * (bw / 2);
      for (let col = -1; col < w / bw + 1; col++) {
        const x = col * bw + offset;
        const y = row * bh;
        ctx.fillStyle = (row + col) % 3 === 0 ? '#984c42' : '#908d87';
        ctx.fillRect(x + 2, y + 2, bw - 4, bh - 4);
      }
    }
    ctx.fillStyle = '#f9a825';
    ctx.fillRect(w - 26, 0, 16, h);
  }, 1, 3);
  return sidewalkTex;
}

function getRoadTex(): THREE.CanvasTexture {
  if (roadTex) return roadTex;
  roadTex = makeCanvasTex(128, 256, (ctx, w, h) => {
    ctx.fillStyle = '#1f2229';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillRect(6, 0, 4, h);
    ctx.fillStyle = '#ffd54f';
    for (let y = 12; y < h; y += 64) {
      ctx.fillRect(w * 0.5 - 3, y, 6, 34);
    }
  }, 1, 2);
  return roadTex;
}

function getCowTex(): THREE.CanvasTexture {
  if (cowTex) return cowTex;
  cowTex = makeCanvasTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#faf6ee';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#4e342e';
    [
      [28, 32, 18],
      [88, 42, 21],
      [48, 88, 19],
      [102, 98, 16],
    ].forEach(([x, y, r]) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    });
  });
  return cowTex;
}

function getHazardTex(): THREE.CanvasTexture {
  if (hazardTex) return hazardTex;
  hazardTex = makeCanvasTex(128, 32, (ctx, w, h) => {
    ctx.fillStyle = '#ffb300';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#181818';
    for (let x = -32; x < w + 32; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 12, 0);
      ctx.lineTo(x - 6, h);
      ctx.lineTo(x - 18, h);
      ctx.closePath();
      ctx.fill();
    }
  });
  return hazardTex;
}

function getRupeeTex(): THREE.CanvasTexture {
  if (rupeeTex) return rupeeTex;
  rupeeTex = makeCanvasTex(64, 64, (ctx, w, h) => {
    ctx.fillStyle = '#ffc107';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ff6f00';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 25, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#5d2900';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('₹', w / 2, h / 2 + 2);
  });
  return rupeeTex;
}

function getHornOkTex(): THREE.CanvasTexture {
  if (hornOkTex) return hornOkTex;
  hornOkTex = makeCanvasTex(128, 48, (ctx, w, h) => {
    ctx.fillStyle = '#fbc02d';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#d50000';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    ctx.fillStyle = '#1b5e20';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('HORN OK PLEASE', w / 2, h / 2);
  });
  return hornOkTex;
}

export function getGlowTex(): THREE.CanvasTexture {
  if (glowTex) return glowTex;
  glowTex = makeCanvasTex(64, 64, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255, 235, 150, 0.95)');
    g.addColorStop(0.4, 'rgba(255, 183, 77, 0.4)');
    g.addColorStop(1, 'rgba(255, 152, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
  return glowTex;
}

export function getShadowTex(): THREE.CanvasTexture {
  if (shadowTex) return shadowTex;
  shadowTex = makeCanvasTex(64, 64, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 3, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
    g.addColorStop(0.6, 'rgba(0, 0, 0, 0.25)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
  return shadowTex;
}

function makeSignTex(title: string, bg: string, fg: string): THREE.CanvasTexture {
  const key = `${title}|${bg}|${fg}`;
  const cached = signTexCache.get(key);
  if (cached) return cached;
  const tex = makeCanvasTex(192, 64, (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = fg;
    ctx.lineWidth = 4;
    ctx.strokeRect(3, 3, w - 6, h - 6);
    ctx.fillStyle = fg;
    ctx.font = 'bold 19px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, w / 2, h / 2);
  });
  signTexCache.set(key, tex);
  return tex;
}

// Shared Materials (reused across all spawns!)
const matCache = new Map<string, THREE.Material>();
function sharedMat(key: string, create: () => THREE.Material): THREE.Material {
  let m = matCache.get(key);
  if (!m) {
    m = create();
    if (m instanceof THREE.MeshStandardMaterial) {
      applyCurvedWorld(m);
    }
    matCache.set(key, m);
  }
  return m;
}
function stdMat(color: number, roughness = 0.6, metalness = 0): THREE.MeshStandardMaterial {
  return sharedMat(`std_${color}_${roughness}_${metalness}`, () =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness })
  ) as THREE.MeshStandardMaterial;
}

// Shared Geometries
const COIN_GEO = new THREE.CylinderGeometry(0.4, 0.4, 0.09, 12);
let coinMat: THREE.MeshStandardMaterial | null = null;
function getCoinMat(): THREE.MeshStandardMaterial {
  if (!coinMat) {
    coinMat = new THREE.MeshStandardMaterial({
      map: getRupeeTex(),
      metalness: 0.55,
      roughness: 0.25,
      emissive: 0xffa000,
      emissiveIntensity: 0.3,
    });
  }
  return coinMat;
}

// ==========================================
// SKY DOME & DISTANT INDIAN CITY SKYLINE
// ==========================================
export function createSkyDome(): THREE.Mesh {
  const skyTex = makeCanvasTex(32, 256, (ctx, w, h) => {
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
  return new THREE.Mesh(
    new THREE.SphereGeometry(130, 16, 12),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
  );
}

export function createCitySkyline(): THREE.Group {
  const skyline = new THREE.Group();
  const bldgMat = new THREE.MeshBasicMaterial({ color: 0x160d2e, fog: false });
  const winMat = new THREE.MeshBasicMaterial({ color: 0xffca28, fog: false });

  for (let i = 0; i < 18; i++) {
    const x = -60 + i * 7.2;
    const w = 3.8 + (i % 3) * 1.4;
    const h = 12 + ((i * 7) % 20);
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 3), bldgMat);
    b.position.set(x, h / 2 - 2, -108);
    skyline.add(b);

    for (let wy = 4; wy < h - 3; wy += 5) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.8), winMat);
      win.position.set(x, wy, -106.4);
      skyline.add(win);
    }
  }
  return skyline;
}

// ==========================================
// 1. ANATOMICAL HUMAN RIG BUILDER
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

  const skinMat = stdMat(s.skin, 0.55);
  const shirtMat = stdMat(s.shirt, 0.5);
  const pantsMat = stdMat(s.pants, 0.68);
  const shoeMat = stdMat(s.shoe, 0.4);
  const hairMat = stdMat(s.hair, 0.75);

  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.18, 10), pantsMat);
  pelvis.scale.set(1.15, 1, 0.78);
  pelvis.position.y = 0.86;
  body.add(pelvis);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.54, 10), shirtMat);
  chest.scale.set(1.15, 1, 0.74);
  chest.position.y = 1.21;
  body.add(chest);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 0.14, 8), skinMat);
  neck.position.y = 1.53;
  body.add(neck);

  if (s.backpack) {
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.2), stdMat(0x263238, 0.55));
    bag.position.set(0, 1.22, -dir * 0.22);
    body.add(bag);
  }

  const head = new THREE.Group();
  head.position.set(0, 1.74, 0);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), skinMat);
  skull.scale.set(0.92, 1.08, 0.98);
  head.add(skull);

  [-0.19, 0.19].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), skinMat);
    ear.position.set(ex, 0.0, 0);
    head.add(ear);
  });

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.09, 6), skinMat);
  nose.rotation.x = dir * (Math.PI / 2);
  nose.position.set(0, -0.01, dir * 0.21);
  head.add(nose);

  if (s.shades) {
    const shades = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.085, 0.07), stdMat(0x0d0d0d, 0.2, 0.8));
    shades.position.set(0, 0.035, dir * 0.19);
    head.add(shades);
  } else {
    const eyeW = stdMat(0xffffff, 0.4);
    const eyeP = stdMat(0x1a1a1a, 0.4);
    [-0.072, 0.072].forEach((ex) => {
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), eyeW);
      sclera.position.set(ex, 0.04, dir * 0.185);
      head.add(sclera);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), eyeP);
      pupil.position.set(ex, 0.04, dir * 0.205);
      head.add(pupil);
    });
    if (s.specs) {
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.02, 0.04), stdMat(0x212121));
      bridge.position.set(0, 0.045, dir * 0.205);
      head.add(bridge);
    }
  }

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.222, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  hair.scale.set(0.94, 1.06, 1.0);
  hair.position.y = 0.02;
  head.add(hair);

  if (s.cap !== undefined) {
    const visor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.22, 0.035, 10, 1, false, -Math.PI * 0.4, Math.PI * 0.8),
      stdMat(s.cap, 0.45)
    );
    visor.position.set(0, 0.09, dir * 0.14);
    if (s.facingNegZ) visor.rotation.y = Math.PI;
    head.add(visor);
  }

  if (s.beard) {
    const beard = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), hairMat);
    beard.scale.set(0.92, 0.95, 0.78);
    beard.position.set(0, -0.1, dir * 0.07);
    head.add(beard);
  }

  if (s.topi) {
    const topi = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.14, 8), stdMat(0xfafafa, 0.7));
    topi.position.y = 0.24;
    head.add(topi);
  }

  body.add(head);

  const makeArm = (x: number) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(x, 1.44, 0);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.062, 0.28, 8), shirtMat);
    upper.position.y = -0.14;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.y = -0.28;
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.048, 0.26, 8), skinMat);
    forearm.position.y = -0.13;
    elbow.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.062, 6, 6), skinMat);
    hand.position.y = -0.28;
    elbow.add(hand);

    shoulder.add(elbow);
    body.add(shoulder);
    return { shoulder, elbow };
  };
  const lA = makeArm(-0.32);
  const rA = makeArm(0.32);

  const makeLeg = (x: number) => {
    const hip = new THREE.Group();
    hip.position.set(x, 0.82, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.082, 0.38, 8), pantsMat);
    thigh.position.y = -0.19;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.38;
    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.06, 0.38, 8), pantsMat);
    calf.position.y = -0.19;
    knee.add(calf);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.12, 0.28), shoeMat);
    shoe.position.set(0, -0.4, dir * 0.05);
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
  jetpack: THREE.Group;
  tauntFinger: THREE.Mesh;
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

  // Diwali Rocket Jetpack (hidden unless active)
  const jetpack = new THREE.Group();
  const rocketBody = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.75, 8), stdMat(0xd50000, 0.4));
  rocketBody.position.set(0, 1.25, 0.34);
  jetpack.add(rocketBody);
  const rocketCone = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.28, 8), stdMat(0xffeb3b, 0.4));
  rocketCone.position.set(0, 1.74, 0.34);
  jetpack.add(rocketCone);
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.14, 0.45, 8),
    new THREE.MeshBasicMaterial({ color: 0xff9100 })
  );
  flame.rotation.x = Math.PI;
  flame.position.set(0, 0.68, 0.34);
  jetpack.add(flame);
  jetpack.visible = false;
  limbs.body.add(jetpack);

  // Cheeky taunt finger on right hand for intro story!
  const tauntFinger = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.16, 6), stdMat(0xc68642, 0.55));
  tauntFinger.position.set(0, -0.22, -0.05);
  tauntFinger.rotation.x = -Math.PI / 2;
  tauntFinger.visible = false;
  limbs.rightElbow.add(tauntFinger);

  const aura = new THREE.Mesh(
    new THREE.TorusGeometry(0.85, 0.06, 6, 20),
    new THREE.MeshBasicMaterial({ color: 0xffd54f, transparent: true, opacity: 0.85 })
  );
  aura.rotation.x = Math.PI / 2;
  aura.position.y = 0.2;
  aura.visible = false;
  group.add(aura);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.5),
    new THREE.MeshBasicMaterial({ map: getShadowTex(), transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  return { group, ...limbs, aura, shadow, jetpack, tauntFinger };
}

// ==========================================
// 2. SACRED COW
// ==========================================
export function createCow(): { mesh: THREE.Group; tail: THREE.Mesh } {
  const cow = new THREE.Group();
  const hideMat = sharedMat('cow_hide', () => new THREE.MeshStandardMaterial({ map: getCowTex(), roughness: 0.65 }));
  const whiteMat = stdMat(0xfaf6ee, 0.65);
  const hornMat = stdMat(0xd7ccc8, 0.35);
  const darkMat = stdMat(0x2c1b18, 0.6);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.46, 0.9, 6, 10), hideMat);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, 0.9, 0);
  cow.add(torso);

  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), whiteMat);
  hump.scale.set(0.85, 1.15, 1.0);
  hump.position.set(0, 1.38, -0.32);
  cow.add(hump);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), whiteMat);
  head.scale.set(0.9, 0.95, 1.2);
  head.position.set(0, 1.2, -0.96);
  cow.add(head);

  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.22), stdMat(0xffab91, 0.5));
  snout.position.set(0, 1.08, -1.26);
  cow.add(snout);

  [-0.18, 0.18].forEach((x) => {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.36, 6), hornMat);
    horn.position.set(x, 1.5, -0.92);
    horn.rotation.z = x < 0 ? 0.42 : -0.42;
    cow.add(horn);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.048, 6, 6), darkMat);
    eye.position.set(x * 1.05, 1.26, -1.18);
    cow.add(eye);
  });

  const garland = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.065, 6, 12), stdMat(0xff9100, 0.6));
  garland.position.set(0, 1.02, -0.68);
  garland.rotation.x = 0.35;
  cow.add(garland);

  [
    [-0.28, -0.52],
    [0.28, -0.52],
    [-0.28, 0.52],
    [0.28, 0.52],
  ].forEach(([x, z]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.56, 6), whiteMat);
    leg.position.set(x, 0.28, z);
    cow.add(leg);
  });

  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.58, 6), darkMat);
  tail.position.set(0, 0.85, 0.78);
  tail.rotation.x = 0.25;
  cow.add(tail);

  cow.rotation.y = Math.PI * 0.38;
  return { mesh: cow, tail };
}

// ==========================================
// 3. CRASHING CAR
// ==========================================
export function createCrashingCar(isTaxi = false): THREE.Group {
  const glb = isTaxi ? glbModels.carGreen : glbModels.carRed;
  if (glb) {
    const car = cloneGlb(glb);
    car.scale.setScalar(1.15);
    return car;
  }
  const car = new THREE.Group();
  const bodyMat = stdMat(isTaxi ? 0xfdd835 : 0xe53935, 0.3, 0.4);
  const roofMat = stdMat(isTaxi ? 0x1a1a1a : 0xe53935, 0.3, 0.3);
  const glassMat = stdMat(0x111c26, 0.15, 0.8);
  const wheelMat = stdMat(0x141414, 0.85);
  const hlMat = sharedMat('hl_emissive', () => new THREE.MeshBasicMaterial({ color: 0xfff59d }));

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.54, 3.25), bodyMat);
  chassis.position.y = 0.52;
  car.add(chassis);

  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.22, 1.05), bodyMat);
  hood.position.set(0, 0.76, 1.02);
  hood.rotation.x = 0.14;
  car.add(hood);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.52, 1.6), roofMat);
  cabin.position.set(0, 1.05, -0.1);
  car.add(cabin);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.46, 1.66), glassMat);
  windshield.position.set(0, 1.04, -0.1);
  car.add(windshield);

  [-0.58, 0.58].forEach((x) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), hlMat);
    hl.position.set(x, 0.56, 1.64);
    car.add(hl);
  });

  [
    [-0.86, 0.96],
    [0.86, 0.96],
    [-0.86, -0.96],
    [0.86, -0.96],
  ].forEach(([x, z]) => {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 10), wheelMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(x, 0.32, z);
    car.add(wheel);
  });

  return car;
}

// ==========================================
// 4. AUTO-RICKSHAW
// ==========================================
export function createAutoRickshaw(): THREE.Group {
  const auto = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.72, 2.05), stdMat(0x2e7d32, 0.4));
  base.position.y = 0.62;
  auto.add(base);

  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.26, 2.08), stdMat(0xfbc02d, 0.4));
  topTrim.position.y = 0.96;
  auto.add(topTrim);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.68, 1.8), stdMat(0x1a1a1a, 0.7));
  canopy.position.set(0, 1.4, 0.12);
  auto.add(canopy);

  const plateMat = sharedMat('horn_ok_mat', () => new THREE.MeshStandardMaterial({ map: getHornOkTex() }));
  const plate = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.38, 0.08), plateMat);
  plate.position.set(0, 0.72, 1.05);
  auto.add(plate);

  const wheelMat = stdMat(0x151515, 0.8);
  [
    [0, -0.78],
    [-0.72, 0.7],
    [0.72, 0.7],
  ].forEach(([x, z]) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.18, 10), wheelMat);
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
  const rim = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.98, 14), stdMat(0x373737, 0.95));
  rim.rotation.x = -Math.PI / 2;
  rim.position.y = 0.025;
  g.add(rim);

  const pit = new THREE.Mesh(new THREE.CircleGeometry(0.64, 14), sharedMat('pit_black', () => new THREE.MeshBasicMaterial({ color: 0x07060a })));
  pit.rotation.x = -Math.PI / 2;
  pit.position.y = 0.03;
  g.add(pit);

  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 8), stdMat(0xff5722, 0.35));
  cone.position.set(0.75, 0.3, 0.35);
  g.add(cone);

  return g;
}

// ==========================================
// 6. CHAI CART
// ==========================================
export function createChaiCart(): THREE.Group {
  const cart = new THREE.Group();
  const woodMat = stdMat(0x6d4c41, 0.8);
  const table = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.82, 1.35), woodMat);
  table.position.y = 0.72;
  cart.add(table);

  const kettle = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.34, 8), stdMat(0xffb300, 0.3, 0.7));
  kettle.position.set(-0.35, 1.3, 0.1);
  cart.add(kettle);

  const signMat = sharedMat('chai_sign', () => new THREE.MeshStandardMaterial({ map: makeSignTex('SHARMA CHAI', '#ff6f00', '#ffffff') }));
  const sign = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.4, 0.08), signMat);
  sign.position.set(0, 0.78, 0.7);
  cart.add(sign);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.65, 6), stdMat(0xcfd8dc, 0.3, 0.6));
  pole.position.set(0.35, 1.82, 0);
  cart.add(pole);

  const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.46, 8), stdMat(0xd50000, 0.55));
  canopy.position.set(0.35, 2.62, 0);
  cart.add(canopy);

  return cart;
}

// ==========================================
// 7. OVERHEAD BARRIER
// ==========================================
export function createOverheadBarrier(): THREE.Group {
  const g = new THREE.Group();
  const poleMat = stdMat(0x90a4ae, 0.4, 0.5);
  const boardMat = sharedMat('hazard_board', () => new THREE.MeshStandardMaterial({ map: getHazardTex(), roughness: 0.45 }));

  [-0.95, 0.95].forEach((x) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.45, 6), poleMat);
    post.position.set(x, 1.22, 0);
    g.add(post);
  });

  const board = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.95, 0.25), boardMat);
  board.position.set(0, 1.82, 0);
  g.add(board);

  return g;
}

// ==========================================
// 8. COLLECTIBLES & SUPERPOWERS
// ==========================================
export function createCoin(): THREE.Mesh {
  const coin = new THREE.Mesh(COIN_GEO, getCoinMat());
  coin.rotation.x = Math.PI / 2;
  return coin;
}

export function createPowerupMesh(kind: 'chai' | 'jetpack' | 'magnet' | 'spring'): THREE.Group {
  const g = new THREE.Group();
  if (kind === 'chai') {
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.52, 10), stdMat(0xff9800, 0.2));
    glass.position.y = 0.26;
    g.add(glass);
  } else if (kind === 'jetpack') {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.65, 8), stdMat(0xd50000, 0.3));
    r.position.y = 0.35;
    g.add(r);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.28, 8), stdMat(0xffeb3b, 0.3));
    tip.position.y = 0.78;
    g.add(tip);
  } else if (kind === 'magnet') {
    const u = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.08, 6, 12, Math.PI), stdMat(0xe53935, 0.3));
    u.position.y = 0.35;
    g.add(u);
  } else {
    // Super Chappal Jump!
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.62), stdMat(0x00e5ff, 0.3));
    sole.position.y = 0.32;
    g.add(sole);
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.04, 6, 10, Math.PI), stdMat(0xff1744, 0.4));
    strap.position.set(0, 0.38, -0.08);
    g.add(strap);
  }

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.48, 0.045, 6, 16),
    sharedMat(`ring_${kind}`, () =>
      new THREE.MeshBasicMaterial({
        color: kind === 'jetpack' ? 0xff3d00 : kind === 'magnet' ? 0x00e5ff : kind === 'spring' ? 0x76ff03 : 0xffeb3b,
      })
    )
  );
  ring.position.y = 0.35;
  g.add(ring);

  return g;
}

// ==========================================
// 9. OPTIMIZED STREET SEGMENT (~10 draw calls!)
// ==========================================
const SHOP_SIGNS = [
  ['SHARMA CHAI', '#ff6f00', '#ffffff'],
  ['GUPTA MOBILES', '#1565c0', '#ffeb3b'],
  ['DELHI DARBAR', '#b71c1c', '#ffd54f'],
  ['RAJU PAAN', '#2e7d32', '#ffffff'],
  ['XEROX & PRINT', '#4a148c', '#fff59d'],
];

function getBuildingMat(idx: number): THREE.MeshStandardMaterial {
  const palettes = [
    ['#e67e22', '#d35400', '#fff3e0'],
    ['#00897b', '#00695c', '#e0f2f1'],
    ['#c0392b', '#922b21', '#fdebd0'],
    ['#5e35b1', '#4527a0', '#ede7f6'],
  ];
  const [wall, trim, lit] = palettes[idx % palettes.length];
  return sharedMat(`bldg_${idx % palettes.length}`, () => {
    const tex = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = wall;
      ctx.fillRect(0, 0, w, h);
      // Horizontal floor trim bands
      ctx.fillStyle = trim;
      for (let y = 0; y < h; y += 64) {
        ctx.fillRect(0, y, w, 8);
      }
      // Ground floor shop shutters
      ctx.fillStyle = '#37474f';
      ctx.fillRect(16, h - 56, 96, 54);
      ctx.fillRect(144, h - 56, 96, 54);
      ctx.strokeStyle = '#546e7a';
      ctx.lineWidth = 2;
      for (let sy = h - 50; sy < h; sy += 7) {
        ctx.beginPath();
        ctx.moveTo(16, sy);
        ctx.lineTo(112, sy);
        ctx.moveTo(144, sy);
        ctx.lineTo(240, sy);
        ctx.stroke();
      }
      // Upper floor windows (lit & dark)
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 4; col++) {
          const wx = 18 + col * 60;
          const wy = 16 + row * 64;
          ctx.fillStyle = trim;
          ctx.fillRect(wx - 3, wy - 3, 42, 42);
          ctx.fillStyle = (row + col) % 2 === 0 ? lit : '#1a237e';
          ctx.fillRect(wx, wy, 36, 36);
          // Window pane cross
          ctx.fillStyle = trim;
          ctx.fillRect(wx + 16, wy, 4, 36);
          ctx.fillRect(wx, wy + 16, 36, 4);
        }
      }
    });
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 });
  }) as THREE.MeshStandardMaterial;
}

export function createStreetSegment(length = 26): THREE.Group {
  const seg = new THREE.Group();

  const swMat = sharedMat('sw_mat', () => new THREE.MeshStandardMaterial({ map: getSidewalkTex(), roughness: 0.85 }));
  const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.4, length), swMat);
  sidewalk.position.set(0, -0.2, 0);
  seg.add(sidewalk);

  const curbMat = sharedMat('curb_mat', () => new THREE.MeshStandardMaterial({ map: getHazardTex(), roughness: 0.6 }));
  const curb = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.46, length), curbMat);
  curb.position.set(4.2, -0.17, 0);
  seg.add(curb);

  const rMat = sharedMat('road_mat', () => new THREE.MeshStandardMaterial({ map: getRoadTex(), roughness: 0.88 }));
  const road = new THREE.Mesh(new THREE.PlaneGeometry(10.5, length), rMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(9.6, -0.35, 0);
  seg.add(road);

  for (let i = 0; i < 2; i++) {
    const z = -length * 0.25 + i * (length * 0.5);
    const h = 7.5 + (i % 2) * 3.5;
    const bIdx = Math.floor(Math.random() * 4);
    const building = new THREE.Mesh(new THREE.BoxGeometry(4.8, h, 10.8), getBuildingMat(bIdx));
    building.position.set(-7.0, h / 2 - 0.2, z);
    seg.add(building);

    // Rooftop parapet trim + Indian overhead water tank
    const roof = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.45, 11.1), stdMat(0x263238, 0.7));
    roof.position.set(-7.0, h - 0.1, z);
    seg.add(roof);

    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.1, 8), stdMat(0x0288d1, 0.5));
    tank.position.set(-6.5, h + 0.65, z - 2);
    seg.add(tank);

    // Shop awning
    const awning = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 7.6), stdMat(0xd32f2f, 0.6));
    awning.position.set(-4.3, 2.55, z);
    awning.rotation.z = -0.24;
    seg.add(awning);

    const [title, bg, fg] = SHOP_SIGNS[Math.floor(Math.random() * SHOP_SIGNS.length)];
    const signMat = sharedMat(`sign_${title}`, () =>
      new THREE.MeshStandardMaterial({ map: makeSignTex(title, bg, fg), emissive: 0x221100 })
    );
    const sign = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.1, 4.4), signMat);
    sign.position.set(-4.45, 3.2, z);
    seg.add(sign);
  }

  // Neem Tree
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 3.2, 6), stdMat(0x4e342e, 0.9));
  trunk.position.set(-4.4, 1.4, 0);
  seg.add(trunk);

  const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(1.45, 0), stdMat(0x2e7d32, 0.8));
  leaf.position.set(-4.4, 3.5, 0);
  seg.add(leaf);

  // Streetlamp + Halo
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 5.4, 6), stdMat(0x37474f, 0.6));
  pole.position.set(4.15, 2.5, 0);
  seg.add(pole);

  const haloMat = sharedMat('lamp_halo', () =>
    new THREE.SpriteMaterial({ map: getGlowTex(), color: 0xffd54f, transparent: true, blending: THREE.AdditiveBlending })
  ) as THREE.SpriteMaterial;
  const halo = new THREE.Sprite(haloMat);
  halo.scale.set(3.2, 3.2, 1);
  halo.position.set(4.5, 5.1, 0);
  seg.add(halo);

  return seg;
}

// ==========================================
// 10. COW POOP, SCOOTER BIKER, PEDESTRIANS, RALLY, CROSSWALK, GANGSTERS
// ==========================================
export function createCowPoop(): { mesh: THREE.Group; flies: THREE.Group } {
  const g = new THREE.Group();
  const poopMat = stdMat(0x4e342e, 0.35);

  [
    [0.42, 0.14, 0.08],
    [0.29, 0.12, 0.22],
    [0.16, 0.1, 0.34],
  ].forEach(([r, tube, y]) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 6, 10), poopMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    g.add(ring);
  });

  const flies = new THREE.Group();
  const flyMat = sharedMat('fly_mat', () => new THREE.MeshBasicMaterial({ color: 0x111111 }));
  for (let i = 0; i < 3; i++) {
    const fly = new THREE.Mesh(new THREE.SphereGeometry(0.04, 4, 4), flyMat);
    const ang = (i / 3) * Math.PI * 2;
    fly.position.set(Math.cos(ang) * 0.42, 0.65 + i * 0.08, Math.sin(ang) * 0.42);
    flies.add(fly);
  }
  g.add(flies);

  return { mesh: g, flies };
}

export function createScooterBiker(isGangster = false): THREE.Group {
  const g = new THREE.Group();
  if (glbModels.motorcycle) {
    const bike = cloneGlb(glbModels.motorcycle);
    g.add(bike);
  } else {
    const bikeMat = stdMat(isGangster ? 0x1a1a1a : 0x0288d1, 0.35, 0.4);
    const darkMat = stdMat(0x141414, 0.7);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.35, 1.45), bikeMat);
    deck.position.y = 0.42;
    g.add(deck);

    const frontShield = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.75, 0.24), bikeMat);
    frontShield.position.set(0, 0.75, -0.55);
    frontShield.rotation.x = -0.2;
    g.add(frontShield);

    const hl = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 6, 6),
      sharedMat('hl_white', () => new THREE.MeshBasicMaterial({ color: 0xfff9c4 }))
    );
    hl.position.set(0, 0.96, -0.68);
    g.add(hl);

    [-0.55, 0.55].forEach((z) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 8), darkMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(0, 0.24, z);
      g.add(w);
    });
  }

  const rider = buildHumanAnatomy({
    skin: 0xc68642,
    shirt: isGangster ? 0xb71c1c : 0x455a64,
    pants: 0x1a1a1a,
    shoe: 0x111111,
    hair: 0x111111,
    facingNegZ: true,
    shades: isGangster,
    cap: isGangster ? undefined : 0xfdd835,
  });
  rider.body.scale.setScalar(0.85);
  rider.body.position.set(0, 0.25, 0.1);
  g.add(rider.body);

  return g;
}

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

export interface DancingPolitician extends HumanLimbs {
  group: THREE.Group;
}

export interface RallyStageRig {
  mesh: THREE.Group;
  dancers: DancingPolitician[];
}

function createPolitician(jacketColor: number, hasBeard: boolean, hasTopi: boolean): DancingPolitician {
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
  const deck = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.7, 6.2), stdMat(0x5d4037, 0.8));
  deck.position.y = 0.35;
  stage.add(deck);

  const bannerMat = sharedMat('rally_banner', () =>
    new THREE.MeshStandardMaterial({ map: makeSignTex('CHUNAV RALLY!', '#1a237e', '#ffeb3b'), emissive: 0x222222 })
  );
  const banner = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.4, 5.6), bannerMat);
  banner.position.set(-1.82, 2.5, 0);
  banner.rotation.y = Math.PI / 2;
  stage.add(banner);

  const p1 = createPolitician(0xff6d00, true, false);
  p1.group.position.set(0.2, 0.7, 0);
  p1.group.rotation.y = Math.PI / 2;
  stage.add(p1.group);

  const p2 = createPolitician(0x1565c0, false, true);
  p2.group.position.set(0.1, 0.7, -1.7);
  p2.group.rotation.y = Math.PI / 2;
  stage.add(p2.group);

  const p3 = createPolitician(0x2e7d32, false, false);
  p3.group.position.set(0.1, 0.7, 1.7);
  p3.group.rotation.y = Math.PI / 2;
  stage.add(p3.group);

  return { mesh: stage, dancers: [p1, p2, p3] };
}

export function createZebraCrosswalk(): THREE.Group {
  const g = new THREE.Group();
  const stripeMat = stdMat(0xfafafa, 0.7);
  for (let x = -3.4; x <= 3.4; x += 1.35) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.03, 2.6), stripeMat);
    stripe.position.set(x, 0.02, 0);
    g.add(stripe);
  }
  return g;
}

// ==========================================
// 11. INTRO STORY GANGSTERS CHILLING ON BIKES
// ==========================================
export interface IntroGangScene {
  group: THREE.Group;
  gangsters: HumanLimbs[];
}

export function createIntroGangScene(): IntroGangScene {
  const group = new THREE.Group();
  const gangsters: HumanLimbs[] = [];

  // 2 Parked Gangster Bikes
  [-1.6, 1.8].forEach((x) => {
    const bike = createScooterBiker(true);
    bike.position.set(x, 0, 0);
    bike.rotation.y = Math.PI; // Facing +Z toward player
    group.add(bike);
  });

  // 3 Tapori Gangsters standing/chilling
  [
    [-2.4, 0.4, 0xb71c1c],
    [0.0, 0.0, 0x212121],
    [2.5, 0.3, 0x4a148c],
  ].forEach(([x, z, shirt]) => {
    const g = buildHumanAnatomy({
      skin: 0xc68642,
      shirt,
      pants: 0x1a1a1a,
      shoe: 0xffffff,
      hair: 0x111111,
      facingNegZ: false,
      shades: true,
    });
    g.body.position.set(x, 0, z);
    group.add(g.body);
    gangsters.push(g);
  });

  return { group, gangsters };
}
