import * as THREE from 'three';

// Shared geometry & texture helpers for high-FPS 3D rendering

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

// Cached textures
let sidewalkTex: THREE.CanvasTexture | null = null;
let roadTex: THREE.CanvasTexture | null = null;
let cowTex: THREE.CanvasTexture | null = null;
let hazardTex: THREE.CanvasTexture | null = null;
let rupeeTex: THREE.CanvasTexture | null = null;

function getSidewalkTex(): THREE.CanvasTexture {
  if (sidewalkTex) return sidewalkTex;
  sidewalkTex = makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#9e978e';
    ctx.fillRect(0, 0, w, h);

    // Concrete tile grid
    ctx.strokeStyle = '#6d675f';
    ctx.lineWidth = 4;
    const step = 64;
    for (let x = 0; x <= w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Subtle grime & speckles
    for (let i = 0; i < 450; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(60,55,50,0.18)' : 'rgba(220,215,205,0.15)';
      ctx.fillRect(Math.random() * w, Math.random() * h, 4, 4);
    }

    // Yellow tactile strip near right curb
    ctx.fillStyle = '#fbc02d';
    ctx.fillRect(w - 42, 0, 26, h);
    ctx.fillStyle = '#e0a800';
    for (let y = 8; y < h; y += 24) {
      ctx.fillRect(w - 38, y, 18, 10);
    }
  }, 1, 2);
  return sidewalkTex;
}

function getRoadTex(): THREE.CanvasTexture {
  if (roadTex) return roadTex;
  roadTex = makeCanvasTex(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#2b2d34';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 300; i++) {
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      ctx.fillRect(Math.random() * w, Math.random() * h, 3, 3);
    }
    // Dashed white road divider
    ctx.fillStyle = '#f5f5f5';
    for (let y = 20; y < h; y += 110) {
      ctx.fillRect(w * 0.5 - 6, y, 12, 60);
    }
  }, 1, 2);
  return roadTex;
}

function getCowTex(): THREE.CanvasTexture {
  if (cowTex) return cowTex;
  cowTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f7f3eb';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#4e342e';
    const spots = [
      [50, 60, 38],
      [170, 90, 44],
      [95, 180, 42],
      [210, 200, 34],
      [30, 190, 26],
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
    ctx.fillStyle = '#1a1a1a';
    for (let x = -64; x < w + 64; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 24, 0);
      ctx.lineTo(x - 12, h);
      ctx.lineTo(x - 36, h);
      ctx.closePath();
      ctx.fill();
    }
  });
  return hazardTex;
}

function getRupeeTex(): THREE.CanvasTexture {
  if (rupeeTex) return rupeeTex;
  rupeeTex = makeCanvasTex(128, 128, (ctx, w, h) => {
    const grad = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, 62);
    grad.addColorStop(0, '#fff59d');
    grad.addColorStop(0.7, '#ffc107');
    grad.addColorStop(1, '#ff8f00');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#ff6f00';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 52, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#6d3b00';
    ctx.font = 'bold 68px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('₹', w / 2, h / 2 + 4);
  });
  return rupeeTex;
}

function makeSignTex(title: string, bg: string, fg: string): THREE.CanvasTexture {
  return makeCanvasTex(256, 96, (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = fg;
    ctx.lineWidth = 6;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.fillStyle = fg;
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, w / 2, h / 2);
  });
}

// ==========================================
// 1. PLAYER CHARACTER (Articulated 3D Runner)
// ==========================================
export interface PlayerRig {
  group: THREE.Group;
  body: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  head: THREE.Group;
  aura: THREE.Mesh;
}

export function createPlayer(): PlayerRig {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc68642, roughness: 0.6 });
  const hoodieMat = new THREE.MeshStandardMaterial({ color: 0xff6d00, roughness: 0.5 }); // Saffron hoodie
  const jeansMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.7 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0xff1744, roughness: 0.5 });
  const bagMat = new THREE.MeshStandardMaterial({ color: 0x263238, roughness: 0.6 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.8 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.8, roughness: 0.2 });

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.78, 0.36), hoodieMat);
  torso.position.y = 1.15;
  torso.castShadow = true;
  body.add(torso);

  // Backpack
  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.56, 0.22), bagMat);
  backpack.position.set(0, 1.16, 0.26);
  backpack.castShadow = true;
  body.add(backpack);

  // Head group
  const head = new THREE.Group();
  head.position.set(0, 1.72, 0);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), skinMat);
  skull.castShadow = true;
  head.add(skull);

  const hair = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 0.45), hairMat);
  hair.position.y = 0.18;
  head.add(hair);

  // Cool sunglasses facing -Z (forward)
  const shades = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 0.06), glassMat);
  shades.position.set(0, 0.04, -0.21);
  head.add(shades);
  body.add(head);

  // Arms
  const makeArm = (x: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 1.46, 0);
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.45, 0.2), hoodieMat);
    sleeve.position.y = -0.22;
    sleeve.castShadow = true;
    pivot.add(sleeve);
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.16), skinMat);
    hand.position.y = -0.5;
    pivot.add(hand);
    body.add(pivot);
    return pivot;
  };
  const leftArm = makeArm(-0.42);
  const rightArm = makeArm(0.42);

  // Legs
  const makeLeg = (x: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.76, 0);
    const pant = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.56, 0.24), jeansMat);
    pant.position.y = -0.28;
    pant.castShadow = true;
    pivot.add(pant);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.36), shoeMat);
    shoe.position.set(0, -0.62, -0.05);
    shoe.castShadow = true;
    pivot.add(shoe);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.05, 0.37), soleMat);
    sole.position.set(0, -0.71, -0.05);
    pivot.add(sole);
    body.add(pivot);
    return pivot;
  };
  const leftLeg = makeLeg(-0.17);
  const rightLeg = makeLeg(0.17);

  // Chai Rush golden aura
  const aura = new THREE.Mesh(
    new THREE.TorusGeometry(0.85, 0.06, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0xffd54f, transparent: true, opacity: 0.8 })
  );
  aura.rotation.x = Math.PI / 2;
  aura.position.y = 0.2;
  aura.visible = false;
  group.add(aura);

  return { group, body, leftArm, rightArm, leftLeg, rightLeg, head, aura };
}

// ==========================================
// 2. SACRED COW OBSTACLE (Jump over or dodge!)
// ==========================================
export function createCow(): { mesh: THREE.Group; tail: THREE.Mesh } {
  const cow = new THREE.Group();
  const hideMat = new THREE.MeshStandardMaterial({ map: getCowTex(), roughness: 0.7 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf7f3eb, roughness: 0.7 });
  const hornMat = new THREE.MeshStandardMaterial({ color: 0xd7ccc8, roughness: 0.4 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x2c1b18, roughness: 0.6 });
  const bellMat = new THREE.MeshStandardMaterial({ color: 0xffd54f, metalness: 0.7, roughness: 0.3 });

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 1.55), hideMat);
  torso.position.set(0, 0.92, 0);
  torso.castShadow = true;
  cow.add(torso);

  // Indian Zebu Hump
  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), whiteMat);
  hump.scale.set(0.85, 1.1, 1.0);
  hump.position.set(0, 1.42, -0.32);
  hump.castShadow = true;
  cow.add(hump);

  // Neck + Head facing -Z (or sideways across lane)
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.52, 0.62), whiteMat);
  head.position.set(0, 1.18, -0.95);
  head.castShadow = true;
  cow.add(head);

  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.26, 0.25), new THREE.MeshStandardMaterial({ color: 0xffab91 }));
  snout.position.set(0, 1.05, -1.32);
  cow.add(snout);

  // Horns
  [-0.22, 0.22].forEach((x) => {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.34, 8), hornMat);
    horn.position.set(x, 1.52, -0.92);
    horn.rotation.z = x < 0 ? 0.35 : -0.35;
    cow.add(horn);

    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.14), darkMat);
    ear.position.set(x * 1.6, 1.28, -0.88);
    cow.add(ear);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), darkMat);
    eye.position.set(x * 0.9, 1.26, -1.24);
    cow.add(eye);
  });

  // Brass neck bell
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 6, 16), new THREE.MeshStandardMaterial({ color: 0xd32f2f }));
  collar.position.set(0, 1.05, -0.68);
  cow.add(collar);
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), bellMat);
  bell.position.set(0, 0.72, -0.78);
  cow.add(bell);

  // 4 Legs
  [
    [-0.32, -0.55],
    [0.32, -0.55],
    [-0.32, 0.55],
    [0.32, 0.55],
  ].forEach(([x, z]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.56, 0.2), whiteMat);
    leg.position.set(x, 0.28, z);
    leg.castShadow = true;
    cow.add(leg);
  });

  // Swishing tail
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.55, 0.08), darkMat);
  tail.position.set(0, 0.95, 0.82);
  tail.rotation.x = 0.25;
  cow.add(tail);

  // Rotate cow slightly diagonally so it looks like it's blocking the sidewalk!
  cow.rotation.y = Math.PI * 0.38;
  return { mesh: cow, tail };
}

// ==========================================
// 3. CRASHING CAR (Swerves onto sidewalk!)
// ==========================================
export function createCrashingCar(isTaxi = false): THREE.Group {
  const car = new THREE.Group();
  const bodyColor = isTaxi ? 0xfdd835 : 0xe53935;
  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, metalness: 0.35, roughness: 0.35 });
  const roofMat = new THREE.MeshStandardMaterial({ color: isTaxi ? 0x1a1a1a : bodyColor, metalness: 0.3, roughness: 0.35 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1c2833, metalness: 0.7, roughness: 0.15 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x181818, roughness: 0.8 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xb0bec5, metalness: 0.6 });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfffde7,
    emissive: 0xfff59d,
    emissiveIntensity: 1.5,
  });

  // Lower chassis
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.62, 3.2), bodyMat);
  chassis.position.y = 0.55;
  chassis.castShadow = true;
  car.add(chassis);

  // Cabin
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.54, 1.65), roofMat);
  cabin.position.set(0, 1.08, 0.15);
  cabin.castShadow = true;
  car.add(cabin);

  // Windshield
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.44, 1.7), glassMat);
  windshield.position.set(0, 1.07, 0.15);
  car.add(windshield);

  // Headlights (facing +Z toward player)
  [-0.58, 0.58].forEach((x) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.08), headlightMat);
    hl.position.set(x, 0.6, 1.6);
    car.add(hl);
  });

  // Bumper
  const bumper = new THREE.Mesh(
    new THREE.BoxGeometry(1.76, 0.18, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x263238 })
  );
  bumper.position.set(0, 0.34, 1.6);
  car.add(bumper);

  // 4 Wheels
  [
    [-0.86, 0.95],
    [0.86, 0.95],
    [-0.86, -0.95],
    [0.86, -0.95],
  ].forEach(([x, z]) => {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 14), wheelMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(x, 0.32, z);
    wheel.castShadow = true;
    car.add(wheel);

    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.24, 10), rimMat);
    rim.rotation.z = Math.PI / 2;
    rim.position.set(x, 0.32, z);
    car.add(rim);
  });

  return car;
}

// ==========================================
// 4. AUTO-RICKSHAW (Iconic Green & Yellow!)
// ==========================================
export function createAutoRickshaw(): THREE.Group {
  const auto = new THREE.Group();
  const greenMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.4 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfbc02d, roughness: 0.4 });
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.7 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x151515 });

  // Lower body
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.75, 2.1), greenMat);
  base.position.y = 0.62;
  base.castShadow = true;
  auto.add(base);

  // Yellow stripe/top
  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.28, 2.12), yellowMat);
  topTrim.position.y = 0.98;
  auto.add(topTrim);

  // Canopy roof
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.72, 1.8), canopyMat);
  canopy.position.set(0, 1.46, 0.12);
  canopy.castShadow = true;
  auto.add(canopy);

  // Front windshield
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 0.52, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x80deea, transparent: true, opacity: 0.55 })
  );
  glass.position.set(0, 1.38, -0.82);
  auto.add(glass);

  // Single bright headlight
  const hl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.12, 12),
    new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff59d, emissiveIntensity: 1.5 })
  );
  hl.rotation.x = Math.PI / 2;
  hl.position.set(0, 0.75, -1.08);
  auto.add(hl);

  // 3 Wheels
  [
    [0, -0.78],
    [-0.72, 0.7],
    [0.72, 0.7],
  ].forEach(([x, z]) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.18, 12), wheelMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(x, 0.26, z);
    auto.add(w);
  });

  return auto;
}

// ==========================================
// 5. OPEN POTHOLE / MANHOLE (Jump over!)
// ==========================================
export function createPothole(): THREE.Group {
  const g = new THREE.Group();
  const rim = new THREE.Mesh(
    new THREE.RingGeometry(0.62, 0.95, 16),
    new THREE.MeshStandardMaterial({ color: 0x424242, side: THREE.DoubleSide, roughness: 0.9 })
  );
  rim.rotation.x = -Math.PI / 2;
  rim.position.y = 0.02;
  g.add(rim);

  const pit = new THREE.Mesh(
    new THREE.CircleGeometry(0.64, 16),
    new THREE.MeshBasicMaterial({ color: 0x0a090d })
  );
  pit.rotation.x = -Math.PI / 2;
  pit.position.y = 0.03;
  g.add(pit);

  // Muddy water sheen
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(0.5, 16),
    new THREE.MeshStandardMaterial({ color: 0x3e2723, roughness: 0.1, metalness: 0.5 })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.035;
  g.add(water);

  // Traffic cone next to it
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 0.58, 10),
    new THREE.MeshStandardMaterial({ color: 0xff5722, roughness: 0.4 })
  );
  cone.position.set(0.75, 0.29, 0.35);
  cone.castShadow = true;
  g.add(cone);

  return g;
}

// ==========================================
// 6. CHAI CART (Tall obstacle - Dodge!)
// ==========================================
export function createChaiCart(): THREE.Group {
  const cart = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6d4c41, roughness: 0.8 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xcfd8dc, metalness: 0.7, roughness: 0.3 });
  const umbMat = new THREE.MeshStandardMaterial({ color: 0xd50000, roughness: 0.6 });

  const table = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.85, 1.35), woodMat);
  table.position.y = 0.72;
  table.castShadow = true;
  cart.add(table);

  // Tea kettle
  const kettle = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.34, 12), metalMat);
  kettle.position.set(-0.3, 1.32, 0);
  cart.add(kettle);

  // "CHAI" sign
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 0.38, 0.08),
    new THREE.MeshStandardMaterial({ map: makeSignTex('SHARMA CHAI', '#ff6f00', '#ffffff') })
  );
  sign.position.set(0, 0.78, 0.7);
  cart.add(sign);

  // Umbrella pole + canopy
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 8), metalMat);
  pole.position.set(0.35, 1.8, 0);
  cart.add(pole);

  const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.05, 0.45, 8), umbMat);
  canopy.position.set(0.35, 2.6, 0);
  canopy.castShadow = true;
  cart.add(canopy);

  // Wheels
  [-0.82, 0.82].forEach((x) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.1, 12), woodMat);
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
  const poleMat = new THREE.MeshStandardMaterial({ color: 0xd7ccc8, roughness: 0.7 });
  const boardMat = new THREE.MeshStandardMaterial({ map: getHazardTex(), roughness: 0.5 });

  [-0.95, 0.95].forEach((x) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.4, 8), poleMat);
    post.position.set(x, 1.2, 0);
    post.castShadow = true;
    g.add(post);
  });

  // High bar (must slide under!)
  const board = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.95, 0.25), boardMat);
  board.position.set(0, 1.82, 0);
  board.castShadow = true;
  g.add(board);

  return g;
}

// ==========================================
// 8. COLLECTIBLES (Rupee Coin & Cutting Chai)
// ==========================================
export function createCoin(): THREE.Mesh {
  const mat = new THREE.MeshStandardMaterial({
    map: getRupeeTex(),
    metalness: 0.55,
    roughness: 0.25,
    emissive: 0xffa000,
    emissiveIntensity: 0.25,
  });
  const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.08, 18), mat);
  coin.rotation.x = Math.PI / 2;
  coin.castShadow = true;
  return coin;
}

export function createChaiPowerup(): THREE.Group {
  const g = new THREE.Group();
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.16, 0.5, 12),
    new THREE.MeshStandardMaterial({
      color: 0xd7ccc8,
      emissive: 0xff9800,
      emissiveIntensity: 0.65,
      roughness: 0.2,
    })
  );
  glass.position.y = 0.25;
  g.add(glass);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.45, 0.04, 8, 20),
    new THREE.MeshBasicMaterial({ color: 0xffeb3b })
  );
  ring.position.y = 0.25;
  g.add(ring);

  return g;
}

// ==========================================
// 9. INDIAN STREET ENVIRONMENT CHUNK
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

  // Main 3-lane Sidewalk (width 8.4)
  const sidewalk = new THREE.Mesh(
    new THREE.BoxGeometry(8.4, 0.4, length),
    new THREE.MeshStandardMaterial({ map: getSidewalkTex(), roughness: 0.85 })
  );
  sidewalk.position.set(0, -0.2, 0);
  sidewalk.receiveShadow = true;
  seg.add(sidewalk);

  // Curbstone painted yellow & black on the right edge (adjacent to road)
  const curb = new THREE.Mesh(
    new THREE.BoxGeometry(0.35, 0.44, length),
    new THREE.MeshStandardMaterial({ map: getHazardTex(), roughness: 0.6 })
  );
  curb.position.set(4.2, -0.18, 0);
  curb.receiveShadow = true;
  seg.add(curb);

  // Adjacent Busy Road on the right (x = 4.4 to 13.4)
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(9.5, length),
    new THREE.MeshStandardMaterial({ map: getRoadTex(), roughness: 0.9 })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(9.1, -0.35, 0);
  road.receiveShadow = true;
  seg.add(road);

  // Left-side Indian Shops & Buildings
  const wallColors = [0xffcc80, 0x80cbc4, 0xf48fb1, 0xffe082, 0xb39ddb];
  for (let z = -length / 2 + 4; z < length / 2; z += 8) {
    const color = wallColors[Math.floor(Math.random() * wallColors.length)];
    const h = 5 + Math.random() * 4.5;
    const building = new THREE.Mesh(
      new THREE.BoxGeometry(4.5, h, 7.2),
      new THREE.MeshStandardMaterial({ color, roughness: 0.85 })
    );
    building.position.set(-6.8, h / 2 - 0.2, z);
    building.receiveShadow = true;
    seg.add(building);

    // Corrugated tin awning
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.14, 6.4),
      new THREE.MeshStandardMaterial({ color: 0x37474f, roughness: 0.6 })
    );
    awning.position.set(-4.3, 2.5, z);
    awning.rotation.z = -0.22;
    seg.add(awning);

    // Glowing shop sign
    const [title, bg, fg] = SHOP_SIGNS[Math.floor(Math.random() * SHOP_SIGNS.length)];
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.95, 3.6),
      new THREE.MeshStandardMaterial({
        map: makeSignTex(title, bg, fg),
        emissive: 0x222222,
      })
    );
    sign.position.set(-4.45, 3.25, z);
    seg.add(sign);
  }

  // Streetlamp on the right curb
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.11, 5.2, 8),
    new THREE.MeshStandardMaterial({ color: 0x455a64, metalness: 0.5 })
  );
  pole.position.set(4.15, 2.4, 0);
  seg.add(pole);

  const arm = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 0.08, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x455a64 })
  );
  arm.position.set(4.7, 4.95, 0);
  seg.add(arm);

  const bulb = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.12, 0.22),
    new THREE.MeshStandardMaterial({ color: 0xfff9c4, emissive: 0xffeb3b, emissiveIntensity: 2 })
  );
  bulb.position.set(5.2, 4.88, 0);
  seg.add(bulb);

  return seg;
}
