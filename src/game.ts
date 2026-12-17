import * as THREE from 'three';
import {
  createAutoRickshaw,
  createChaiCart,
  createChaiPowerup,
  createCitySkyline,
  createCoin,
  createCow,
  createCowPoop,
  createCrashingCar,
  createOverheadBarrier,
  createPedestrian,
  createPlayer,
  createPothole,
  createRallyStage,
  createScooterBiker,
  createSkyDome,
  createStreetSegment,
  createZebraCrosswalk,
  PedestrianRig,
  PlayerRig,
  RallyStageRig,
} from './assets3d';
import { sound } from './audio';

export type GameState = 'START' | 'PLAYING' | 'PAUSED' | 'DYING' | 'GAMEOVER';

const PARTICLE_GEO = new THREE.BoxGeometry(0.16, 0.16, 0.16);
const PARTICLE_MATS = new Map<number, THREE.MeshBasicMaterial>();
function getParticleMat(color: number): THREE.MeshBasicMaterial {
  let mat = PARTICLE_MATS.get(color);
  if (!mat) {
    mat = new THREE.MeshBasicMaterial({ color });
    PARTICLE_MATS.set(color, mat);
  }
  return mat;
}

type ObstacleKind = 'cow' | 'car' | 'pothole' | 'auto' | 'cart' | 'barrier' | 'poop' | 'bike';

interface ObstacleEntity {
  kind: ObstacleKind;
  mesh: THREE.Group;
  lane: number; // 0, 1, 2
  z: number;
  width: number;
  depth: number;
  minY: number; // bottom of hitbox
  maxY: number; // top of hitbox (jumpable if playerY >= maxY - 0.15)
  passed: boolean;
  smashed: boolean;
  velY?: number;
  velX?: number;
  rotSpeed?: number;
  // Special behaviors
  tail?: THREE.Mesh;
  flies?: THREE.Group;
  startX?: number;
  targetX?: number;
  swerveTriggered?: boolean;
  crashed?: boolean;
  crashBounceY?: number;
  crashVelY?: number;
  cowWalkDir?: number;
  bikeSpeed?: number;
}

interface CollectibleEntity {
  kind: 'coin' | 'chai';
  mesh: THREE.Object3D;
  lane: number;
  y: number;
  z: number;
  collected: boolean;
}

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
}

const LANE_X = [-2.4, 0, 2.4];
const SEG_LEN = 24;
const NUM_SEGS = 7;

const TROLL_REASONS: Record<ObstacleKind, string[]> = {
  cow: [
    'Moo-ve over! You disturbed the boss of the sidewalk.',
    'Gau Mata said: "No VIP pass for you today!"',
    'Tried to outrun a sacred cow on a footpath. Bold choice.',
  ],
  car: [
    'Selmon Bhai moment! Look both ways even on the footpath!',
    'That car really wanted your parking spot on the sidewalk.',
    'Surprise road-to-footpath drift! Better jump higher next time.',
  ],
  pothole: [
    'Welcome to Indian Roads! Watch that 4-foot pothole.',
    'Fell straight into a BMC surprise pit!',
    'Gravity: 1, Your Ankles: 0.',
  ],
  auto: [
    'Auto-wala said: "Meter down, game over!"',
    'Squeezed by a 3-wheeler on a 2-wheeler footpath.',
    '"Bhaiya side do!" — Famous last words.',
  ],
  cart: [
    'Spilled Sharma ji ki special Cutting Chai!',
    'Crashed into the chai tapri. Everyone is judging you.',
    'No free samosas for crashing the cart!',
  ],
  barrier: [
    'BONK! "Metro Work in Progress" — try sliding next time!',
    'Headbutted a metal barricade at 40 km/h.',
    'Swipe DOWN to duck, my friend!',
  ],
  poop: [
    'GOBAR ALERT! You stepped right into fresh Gau Mata blessing!',
    'Squish!! Better wash those sneakers with Ganga jal.',
    'That was NOT a chocolate brownie on the footpath!',
  ],
  bike: [
    'Crosswalk pe Activa! Look out for speeding footpath bikers!',
    'Uncle on scooter said: "Helmet hai, brake nahi!"',
    'Zebra crossing is now a MotoGP track!',
  ],
};

export interface GameCallbacks {
  onHudUpdate: (data: {
    score: number;
    distance: number;
    coins: number;
    multiplier: number;
    chaiRatio: number;
  }) => void;
  onToast: (text: string) => void;
  onCarWarning: (show: boolean) => void;
  onGameOver: (data: {
    score: number;
    distance: number;
    coins: number;
    best: number;
    isNewBest: boolean;
    reason: string;
  }) => void;
}

export class IndianRunnerGame {
  private canvas: HTMLCanvasElement;
  private cb: GameCallbacks;

  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;

  private player: PlayerRig;
  private segments: THREE.Group[] = [];
  private bgTraffic: { mesh: THREE.Group; speed: number }[] = [];
  private pedestrians: { rig: PedestrianRig; z: number; walkSpeed: number; phase: number }[] = [];
  private rallyStages: { rig: RallyStageRig; z: number }[] = [];
  private crosswalks: THREE.Group[] = [];
  private obstacles: ObstacleEntity[] = [];
  private collectibles: CollectibleEntity[] = [];
  private particles: Particle[] = [];

  public state: GameState = 'START';
  private rafId = 0;
  private lastTime = 0;

  // Player physics
  private lane = 1;
  private playerX = 0;
  private playerY = 0;
  private velY = 0;
  private isJumping = false;
  private isSliding = false;
  private slideTimer = 0;
  private jumpBufferTimer = 0;
  private runCycle = 0;

  // World & scoring
  private speed = 18;
  private distance = 0;
  private bonusScore = 0;
  private coins = 0;
  private bestScore = 0;
  private chaiTimer = 0;
  private spawnZ = -42;
  private shakeTimer = 0;
  private warningTimer = 0;
  private deathTimer = 0;
  private deathKind: ObstacleKind = 'cow';

  // Touch input
  private touchStartX = 0;
  private touchStartY = 0;
  private touchHandled = false;

  constructor(canvas: HTMLCanvasElement, cb: GameCallbacks) {
    this.canvas = canvas;
    this.cb = cb;
    this.bestScore = Number(localStorage.getItem('isr_best') || '0');

    // Scene setup (warm golden-hour Indian evening sky)
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x3b185f);
    this.scene.fog = new THREE.FogExp2(0x3b185f, 0.0095);

    this.camera = new THREE.PerspectiveCamera(
      62,
      window.innerWidth / window.innerHeight,
      0.1,
      180
    );
    this.camera.position.set(0, 4.4, 7.2);
    this.camera.lookAt(0, 1.5, -8);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.BasicShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;

    this.setupLights();
    this.setupEnvironment();

    this.player = createPlayer();
    this.scene.add(this.player.group);

    this.bindEvents();
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  public getBestScore(): number {
    return this.bestScore;
  }

  private setupLights(): void {
    const hemi = new THREE.HemisphereLight(0xffd180, 0x311b92, 0.95);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffb74d, 1.5);
    sun.position.set(12, 22, 10);
    sun.castShadow = true;
    sun.shadow.mapSize.set(512, 512);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 70;
    sun.shadow.camera.left = -16;
    sun.shadow.camera.right = 16;
    sun.shadow.camera.top = 20;
    sun.shadow.camera.bottom = -20;
    this.scene.add(sun);

    // Subtle cool rim light from behind-left for character/vehicle pop
    const rim = new THREE.DirectionalLight(0x7c4dff, 0.65);
    rim.position.set(-10, 8, -14);
    this.scene.add(rim);
  }

  private setupEnvironment(): void {
    this.scene.add(createSkyDome());
    this.scene.add(createCitySkyline());

    for (let i = 0; i < NUM_SEGS; i++) {
      const seg = createStreetSegment(SEG_LEN);
      seg.position.z = -i * SEG_LEN + 10;
      this.segments.push(seg);
      this.scene.add(seg);
    }

    // Live background traffic on the adjacent road
    for (let i = 0; i < 3; i++) {
      const isAuto = i === 1;
      const mesh = isAuto ? createAutoRickshaw() : createCrashingCar(i === 2);
      const laneX = i % 2 === 0 ? 7.2 : 11.4;
      mesh.position.set(laneX, -0.35, -25 - i * 42);
      this.scene.add(mesh);
      this.bgTraffic.push({ mesh, speed: isAuto ? 14 : 22 });
    }
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    // Keyboard controls
    window.addEventListener('keydown', (e) => {
      if (this.state !== 'PLAYING') return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') this.moveLane(-1);
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') this.moveLane(1);
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') this.jump();
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') this.slide();
    });

    // Touch swipe controls (low-latency)
    this.canvas.addEventListener(
      'touchstart',
      (e) => {
        if (this.state !== 'PLAYING') return;
        const t = e.touches[0];
        this.touchStartX = t.clientX;
        this.touchStartY = t.clientY;
        this.touchHandled = false;
      },
      { passive: true }
    );

    this.canvas.addEventListener(
      'touchmove',
      (e) => {
        if (this.state !== 'PLAYING' || this.touchHandled) return;
        const t = e.touches[0];
        const dx = t.clientX - this.touchStartX;
        const dy = t.clientY - this.touchStartY;
        const threshold = 26;

        if (Math.abs(dx) > threshold || Math.abs(dy) > threshold) {
          this.touchHandled = true;
          if (Math.abs(dx) > Math.abs(dy)) {
            this.moveLane(dx > 0 ? 1 : -1);
          } else if (dy < 0) {
            this.jump();
          } else {
            this.slide();
          }
        }
      },
      { passive: true }
    );
  }

  public start(): void {
    sound.unlock();
    this.resetWorld();
    this.state = 'PLAYING';
    sound.startBeat();
  }

  public pause(): void {
    if (this.state === 'PLAYING') {
      this.state = 'PAUSED';
      sound.stopBeat();
    }
  }

  public resume(): void {
    if (this.state === 'PAUSED') {
      this.state = 'PLAYING';
      this.lastTime = performance.now();
      sound.startBeat();
    }
  }

  private resetWorld(): void {
    this.obstacles.forEach((o) => this.scene.remove(o.mesh));
    this.collectibles.forEach((c) => this.scene.remove(c.mesh));
    this.particles.forEach((p) => this.scene.remove(p.mesh));
    this.pedestrians.forEach((p) => this.scene.remove(p.rig.mesh));
    this.rallyStages.forEach((r) => this.scene.remove(r.rig.mesh));
    this.crosswalks.forEach((c) => this.scene.remove(c));
    this.obstacles = [];
    this.collectibles = [];
    this.particles = [];
    this.pedestrians = [];
    this.rallyStages = [];
    this.crosswalks = [];

    this.lane = 1;
    this.playerX = 0;
    this.playerY = 0;
    this.velY = 0;
    this.isJumping = false;
    this.isSliding = false;
    this.slideTimer = 0;
    this.jumpBufferTimer = 0;

    this.player.group.position.set(0, 0, 0);
    this.player.group.rotation.set(0, 0, 0);
    this.player.body.rotation.set(0, 0, 0);
    this.player.head.rotation.set(0, 0, 0);
    this.player.body.scale.set(1, 1, 1);
    this.player.aura.visible = false;

    this.speed = 18.5;
    this.distance = 0;
    this.bonusScore = 0;
    this.coins = 0;
    this.chaiTimer = 0;
    this.spawnZ = -40;
    this.shakeTimer = 0;
    this.warningTimer = 0;
    this.cb.onCarWarning(false);

    // Pre-populate initial obstacles
    for (let i = 0; i < 4; i++) {
      this.spawnWave();
    }
  }

  private moveLane(dir: -1 | 1): void {
    const next = Math.max(0, Math.min(2, this.lane + dir));
    if (next !== this.lane) {
      this.lane = next;
    }
  }

  private jump(): void {
    if (!this.isJumping) {
      this.isJumping = true;
      this.isSliding = false;
      this.velY = 14.8;
      sound.playJump();
      this.emitBurst(this.playerX, 0.2, 0, 0xd7ccc8, 6);
    } else {
      this.jumpBufferTimer = 0.16;
    }
  }

  private slide(): void {
    if (this.isJumping) {
      // Fast-fall!
      this.velY = Math.min(this.velY, -24);
    }
    this.isSliding = true;
    this.slideTimer = 0.65;
    sound.playSlide();
  }

  private spawnWave(): void {
    const gap = Math.max(15, 25 - (this.speed - 18) * 0.28);
    const z = this.spawnZ;
    this.spawnZ -= gap;

    const roll = Math.random();
    const lane = Math.floor(Math.random() * 3);

    // Spawn sidewalk pedestrians on outer edges
    if (Math.random() < 0.75) {
      const rig = createPedestrian();
      const sideX = Math.random() < 0.5 ? -3.65 : 3.65;
      rig.mesh.position.set(sideX, 0, z - 4);
      if (Math.random() < 0.5) rig.mesh.rotation.y = Math.PI;
      this.scene.add(rig.mesh);
      this.pedestrians.push({
        rig,
        z: z - 4,
        walkSpeed: (Math.random() < 0.5 ? 1 : -1) * (1.8 + Math.random() * 1.4),
        phase: Math.random() * Math.PI * 2,
      });
    }

    // Spawn Election Rally Stage with dancing politicians periodically!
    if (Math.random() < 0.22) {
      const rig = createRallyStage();
      rig.mesh.position.set(-5.3, 0, z - 2);
      this.scene.add(rig.mesh);
      this.rallyStages.push({ rig, z: z - 2 });
    }

    // Choose obstacle type with Cows, Cow Poop, Crashing Cars & Crosswalk Bikes!
    if (roll < 0.20) {
      // Sacred Cow + occasional Cow Poop behind/beside it!
      this.addObstacle('cow', lane, z);
      if (Math.random() < 0.6) {
        this.addObstacle('poop', (lane + 1) % 3, z - 3);
      }
      this.spawnCoinArc(lane, z, true);
    } else if (roll < 0.32) {
      // Cow Poop on sidewalk/road
      this.addObstacle('poop', lane, z);
      this.spawnCoinArc(lane, z, true);
    } else if (roll < 0.48 && this.distance > 35) {
      // Realistic Crashing Car from the road onto sidewalk!
      this.addObstacle('car', lane, z);
      this.spawnCoinArc(lane, z, true);
    } else if (roll < 0.60 && this.distance > 25) {
      // Scooter/Bike crossing on Zebra Crosswalk!
      const cw = createZebraCrosswalk();
      cw.position.set(0, 0, z);
      this.scene.add(cw);
      this.crosswalks.push(cw);
      this.addObstacle('bike', lane, z);
      this.spawnCoinLine((lane + 1) % 3, z);
    } else if (roll < 0.72) {
      // Pothole (jump over)
      this.addObstacle('pothole', lane, z);
      this.spawnCoinLine((lane + 1) % 3, z);
    } else if (roll < 0.83) {
      // Overhead Barrier (slide under)
      this.addObstacle('barrier', lane, z);
      this.spawnCoinLine(lane, z);
    } else if (roll < 0.93) {
      // Auto-Rickshaw + maybe a cow in another lane!
      this.addObstacle('auto', lane, z);
      if (this.distance > 120 && Math.random() < 0.55) {
        const other = (lane + 1 + Math.floor(Math.random() * 2)) % 3;
        this.addObstacle('cow', other, z - 2);
      }
      const freeLane = [0, 1, 2].find((l) => l !== lane) ?? 0;
      this.spawnCoinLine(freeLane, z);
    } else {
      // Chai Cart
      this.addObstacle('cart', lane, z);
      if (Math.random() < 0.4) {
        const freeLane = (lane + 1) % 3;
        this.addPowerup(freeLane, z);
      }
    }
  }

  private addObstacle(kind: ObstacleKind, lane: number, z: number): void {
    let mesh: THREE.Group;
    let width = 1.4;
    let depth = 1.4;
    let minY = 0;
    let maxY = 1.2;
    let tail: THREE.Mesh | undefined;
    let flies: THREE.Group | undefined;
    let startX = LANE_X[lane];
    let targetX = LANE_X[lane];
    let bikeSpeed = 0;

    switch (kind) {
      case 'cow': {
        const c = createCow();
        mesh = c.mesh;
        tail = c.tail;
        width = 1.45;
        depth = 1.5;
        maxY = 1.25;
        break;
      }
      case 'poop': {
        const p = createCowPoop();
        mesh = p.mesh;
        flies = p.flies;
        width = 0.9;
        depth = 0.9;
        maxY = 0.65;
        break;
      }
      case 'bike': {
        mesh = createScooterBiker();
        const fromRight = Math.random() < 0.5;
        startX = fromRight ? 7.5 : -6.5;
        bikeSpeed = fromRight ? -5.5 : 5.5;
        mesh.rotation.y = fromRight ? Math.PI / 2 : -Math.PI / 2;
        width = 1.2;
        depth = 0.85;
        maxY = 1.4;
        break;
      }
      case 'car': {
        mesh = createCrashingCar(Math.random() < 0.45);
        // Starts on the adjacent road on the right, crashes onto target lane!
        startX = 10.5;
        targetX = LANE_X[lane];
        mesh.rotation.y = 0.35;
        width = 1.65;
        depth = 2.8;
        maxY = 1.25; // Jumpable over the hood!
        break;
      }
      case 'pothole': {
        mesh = createPothole();
        width = 1.3;
        depth = 1.3;
        maxY = 0.72;
        break;
      }
      case 'auto': {
        mesh = createAutoRickshaw();
        width = 1.45;
        depth = 2.1;
        maxY = 2.3; // Must dodge
        break;
      }
      case 'cart': {
        mesh = createChaiCart();
        width = 1.55;
        depth = 1.4;
        maxY = 2.5; // Must dodge
        break;
      }
      case 'barrier': {
        mesh = createOverheadBarrier();
        width = 1.8;
        depth = 0.6;
        minY = 1.15; // Slide under!
        maxY = 2.5;
        break;
      }
    }

    mesh.position.set(startX, 0, z);
    this.scene.add(mesh);

    this.obstacles.push({
      kind,
      mesh,
      lane,
      z,
      width,
      depth,
      minY,
      maxY,
      passed: false,
      smashed: false,
      tail,
      flies,
      startX,
      targetX,
      swerveTriggered: false,
      crashed: false,
      crashBounceY: 0,
      crashVelY: 0,
      cowWalkDir: kind === 'cow' && this.distance > 160 && Math.random() < 0.35 ? (lane === 0 ? 1 : -1) : 0,
      bikeSpeed,
    });
  }

  private spawnCoinArc(lane: number, z: number, high: boolean): void {
    for (let i = -2; i <= 2; i++) {
      const mesh = createCoin();
      const y = high ? 2.2 - Math.abs(i) * 0.35 : 0.75;
      const cz = z + i * 1.4;
      mesh.position.set(LANE_X[lane], y, cz);
      this.scene.add(mesh);
      this.collectibles.push({ kind: 'coin', mesh, lane, y, z: cz, collected: false });
    }
  }

  private spawnCoinLine(lane: number, z: number): void {
    for (let i = -1; i <= 2; i++) {
      const mesh = createCoin();
      const cz = z + i * 1.6;
      mesh.position.set(LANE_X[lane], 0.75, cz);
      this.scene.add(mesh);
      this.collectibles.push({ kind: 'coin', mesh, lane, y: 0.75, z: cz, collected: false });
    }
  }

  private addPowerup(lane: number, z: number): void {
    const mesh = createChaiPowerup();
    mesh.position.set(LANE_X[lane], 0.7, z);
    this.scene.add(mesh);
    this.collectibles.push({ kind: 'chai', mesh, lane, y: 0.7, z, collected: false });
  }

  private emitBurst(x: number, y: number, z: number, color: number, count: number): void {
    if (this.particles.length >= 40) return;
    const mat = getParticleMat(color);
    const n = Math.min(count, 40 - this.particles.length);
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(PARTICLE_GEO, mat);
      m.position.set(x, y, z);
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 7,
        vy: Math.random() * 6 + 2,
        vz: (Math.random() - 0.5) * 7,
        life: 0.5 + Math.random() * 0.25,
      });
    }
  }

  private loop = (now: number): void => {
    this.rafId = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    if (this.state === 'PLAYING') {
      this.updatePlaying(dt);
    } else if (this.state === 'DYING') {
      this.updateDying(dt);
    } else if (this.state === 'START') {
      this.runCycle += dt * 6;
      this.animatePlayer(dt);
      this.camera.position.x = Math.sin(now * 0.0008) * 0.6;
      this.camera.lookAt(0, 1.5, -8);
    }

    this.renderer.render(this.scene, this.camera);
  };

  private updatePlaying(dt: number): void {
    // Speed & distance ramp
    this.speed = Math.min(44, this.speed + dt * 0.38);
    const mult = this.chaiTimer > 0 ? 2 : 1;
    const dz = this.speed * dt;
    this.distance += dz;
    this.spawnZ += dz;

    if (this.chaiTimer > 0) {
      this.chaiTimer = Math.max(0, this.chaiTimer - dt);
      this.player.aura.visible = true;
      this.player.aura.rotation.z += dt * 6;
    } else {
      this.player.aura.visible = false;
    }

    if (this.warningTimer > 0) {
      this.warningTimer -= dt;
      if (this.warningTimer <= 0) this.cb.onCarWarning(false);
    }

    // Spawn new waves
    while (this.spawnZ > -95) {
      this.spawnWave();
    }

    // Scroll street segments
    for (const seg of this.segments) {
      seg.position.z += dz;
      if (seg.position.z > SEG_LEN + 10) {
        seg.position.z -= NUM_SEGS * SEG_LEN;
      }
    }

    // Live background traffic on road
    for (const t of this.bgTraffic) {
      t.mesh.position.z += (dz + t.speed * dt);
      if (t.mesh.position.z > 18) {
        t.mesh.position.z = -120 - Math.random() * 40;
      }
    }

    // Sidewalk pedestrians walking
    for (let i = this.pedestrians.length - 1; i >= 0; i--) {
      const p = this.pedestrians[i];
      p.z += dz + p.walkSpeed * dt;
      p.rig.mesh.position.z = p.z;
      p.phase += dt * 9;
      const swing = Math.sin(p.phase) * 0.55;
      p.rig.leftLeg.rotation.x = swing;
      p.rig.rightLeg.rotation.x = -swing;
      p.rig.leftKnee.rotation.x = Math.max(0, -swing * 0.9);
      p.rig.rightKnee.rotation.x = Math.max(0, swing * 0.9);
      p.rig.leftArm.rotation.x = -swing * 0.7;
      p.rig.rightArm.rotation.x = swing * 0.7;
      p.rig.leftElbow.rotation.x = -0.35;
      p.rig.rightElbow.rotation.x = -0.35;
      if (p.z > 14) {
        this.scene.remove(p.rig.mesh);
        this.pedestrians.splice(i, 1);
      }
    }

    // Election rally stages with dancing politicians!
    for (let i = this.rallyStages.length - 1; i >= 0; i--) {
      const r = this.rallyStages[i];
      r.z += dz;
      r.rig.mesh.position.z = r.z;
      const t = performance.now() * 0.008;
      r.rig.dancers.forEach((d, idx) => {
        const bounce = Math.abs(Math.sin(t + idx * 1.1)) * 0.22;
        d.group.position.y = 0.7 + bounce;
        d.group.rotation.z = Math.sin(t * 0.7 + idx) * 0.12;
        d.leftArm.rotation.z = -1.9 - Math.sin(t * 1.4 + idx) * 0.65;
        d.rightArm.rotation.z = 1.9 + Math.cos(t * 1.4 + idx) * 0.65;
        d.leftElbow.rotation.z = -0.5;
        d.rightElbow.rotation.z = 0.5;
        d.leftKnee.rotation.x = bounce * 1.4;
        d.rightKnee.rotation.x = bounce * 1.4;
      });
      if (r.z > 18) {
        this.scene.remove(r.rig.mesh);
        this.rallyStages.splice(i, 1);
      }
    }

    // Zebra crosswalks scrolling
    for (let i = this.crosswalks.length - 1; i >= 0; i--) {
      const cw = this.crosswalks[i];
      cw.position.z += dz;
      if (cw.position.z > 14) {
        this.scene.remove(cw);
        this.crosswalks.splice(i, 1);
      }
    }

    // Player lateral movement + banking tilt
    const targetX = LANE_X[this.lane];
    const dx = targetX - this.playerX;
    this.playerX += dx * Math.min(1, dt * 15);
    this.player.group.position.x = this.playerX;
    this.player.group.rotation.z = -dx * 0.11;

    // Player vertical physics
    if (this.isJumping) {
      this.velY -= 38 * dt;
      this.playerY += this.velY * dt;
      if (this.playerY <= 0) {
        this.playerY = 0;
        this.velY = 0;
        this.isJumping = false;
        if (this.jumpBufferTimer > 0) {
          this.jumpBufferTimer = 0;
          this.jump();
        }
      }
    }
    this.player.group.position.y = this.playerY;
    this.player.shadow.position.y = -this.playerY + 0.03;
    const shadowScale = Math.max(0.35, 1 - this.playerY * 0.2);
    this.player.shadow.scale.set(shadowScale, shadowScale, 1);

    if (!this.isJumping && Math.random() < 0.25) {
      this.emitBurst(this.playerX + (Math.random() - 0.5) * 0.3, 0.08, 0.2, 0xbcaaa4, 1);
    }

    if (this.jumpBufferTimer > 0) this.jumpBufferTimer -= dt;

    // Slide timer
    if (this.isSliding) {
      this.slideTimer -= dt;
      if (this.slideTimer <= 0) this.isSliding = false;
    }

    this.runCycle += dt * this.speed * 0.65;
    this.animatePlayer(dt);

    // Player hitbox
    const pMinY = this.playerY;
    const pMaxY = this.playerY + (this.isSliding ? 0.85 : 1.85);
    const pHalfW = 0.42;

    // Update obstacles
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const o = this.obstacles[i];
      if (o.smashed) {
        o.mesh.position.y += (o.velY ?? 12) * dt;
        o.mesh.position.x += (o.velX ?? 0) * dt;
        o.mesh.position.z -= 25 * dt;
        o.mesh.rotation.x += (o.rotSpeed ?? 8) * dt;
        o.mesh.rotation.z += (o.rotSpeed ?? 6) * dt;
        if (o.mesh.position.y > 22) {
          this.scene.remove(o.mesh);
          this.obstacles.splice(i, 1);
        }
        continue;
      }

      o.z += dz;
      o.mesh.position.z = o.z;

      // Cow tail swish & troll sideways walk
      if (o.kind === 'cow') {
        if (o.tail) o.tail.rotation.z = Math.sin(this.runCycle * 0.7) * 0.4;
        if (o.cowWalkDir && o.z > -26 && o.z < -4) {
          o.mesh.position.x += o.cowWalkDir * dt * 1.4;
        }
      }

      // Cow Poop buzzing flies
      if (o.kind === 'poop' && o.flies) {
        o.flies.rotation.y += dt * 7;
        o.flies.position.y = Math.sin(this.runCycle) * 0.06;
      }

      // Scooter/Bike crossing on Zebra Crosswalk!
      if (o.kind === 'bike' && o.z > -35) {
        o.mesh.position.x += (o.bikeSpeed ?? 0) * dt;
      }

      // Realistic Crashing Car from road onto sidewalk!
      if (o.kind === 'car') {
        if (!o.swerveTriggered && o.z > -42) {
          o.swerveTriggered = true;
          sound.playHorn();
          this.warningTimer = 1.3;
          this.cb.onCarWarning(true);
        }
        if (o.swerveTriggered && o.targetX !== undefined) {
          const curX = o.mesh.position.x;
          const diff = o.targetX - curX;
          o.mesh.position.x += diff * Math.min(1, dt * 5.2);

          // Trigger violent curb-impact crash when hitting the sidewalk!
          if (!o.crashed && curX <= 4.35) {
            o.crashed = true;
            o.crashVelY = 6.2;
            o.crashBounceY = 0;
            this.shakeTimer = 0.22;
            sound.playCrash();
            // Fireball + smoke + sparks burst!
            this.emitBurst(curX, 0.8, o.z, 0xff3d00, 12);
            this.emitBurst(curX, 1.1, o.z, 0xffd54f, 8);
            this.emitBurst(curX, 1.3, o.z, 0x212121, 8);
          }

          if (o.crashed) {
            // Bounce & tilt violently onto sidewalk
            o.crashVelY = (o.crashVelY ?? 0) - 24 * dt;
            o.crashBounceY = Math.max(0, (o.crashBounceY ?? 0) + o.crashVelY * dt);
            if (o.crashBounceY === 0 && (o.crashVelY ?? 0) < -2) {
              o.crashVelY = Math.abs(o.crashVelY ?? 0) * 0.35;
            }
            o.mesh.position.y = o.crashBounceY;
            o.mesh.rotation.z = Math.sin(o.z * 0.6) * 0.26 + (Math.abs(diff) > 0.4 ? 0.25 : 0.08);
            o.mesh.rotation.y = Math.min(0.65, Math.abs(diff) * 0.16);
            if (Math.random() < 0.6) {
              this.emitBurst(curX, 0.5, o.z, Math.random() < 0.5 ? 0xff5722 : 0x333333, 1);
            }
          } else {
            o.mesh.rotation.y = Math.max(0, diff * 0.08);
          }
        }
      }

      // Collision check (player is at z = 0)
      const zOverlap = Math.abs(o.z) < o.depth * 0.5 + 0.35;
      const xOverlap = Math.abs(o.mesh.position.x - this.playerX) < o.width * 0.5 + pHalfW;

      if (zOverlap && xOverlap) {
        const yOverlap = pMaxY > o.minY + 0.08 && pMinY < o.maxY - 0.08;
        if (yOverlap) {
          if (this.chaiTimer > 0) {
            // CHAI RUSH SMASH!
            o.smashed = true;
            o.velY = 14 + Math.random() * 6;
            o.velX = (Math.random() - 0.5) * 14;
            o.rotSpeed = 10;
            this.bonusScore += 150;
            this.shakeTimer = 0.16;
            sound.playCrash();
            this.emitBurst(o.mesh.position.x, 1, 0, 0xffd54f, 12);
            this.cb.onToast('💥 CHAI SMASH! +150');
          } else {
            this.triggerGameOver(o.kind);
            return;
          }
        }
      }

      // Near-miss bonus when jumping cleanly over cow or car
      if (!o.passed && o.z > 1.4) {
        o.passed = true;
        if ((o.kind === 'cow' || o.kind === 'car') && Math.abs(o.mesh.position.x - this.playerX) < 1.2) {
          this.bonusScore += o.kind === 'car' ? 100 : 75;
          sound.playNearMiss();
          this.cb.onToast(o.kind === 'car' ? '🚗 CAR JUMPER! +100' : '🐄 COW JUMPER! +75');
        }
      }

      if (o.z > 14) {
        this.scene.remove(o.mesh);
        this.obstacles.splice(i, 1);
      }
    }

    // Update collectibles (Swept Z + generous jump-arc overlap + magnetic pull)
    for (let i = this.collectibles.length - 1; i >= 0; i--) {
      const c = this.collectibles[i];
      c.z += dz;
      c.mesh.position.z = c.z;
      c.mesh.rotation.z += dt * 4;
      if (c.kind === 'chai') c.mesh.rotation.y += dt * 3;

      const xDist = Math.abs(c.mesh.position.x - this.playerX);
      // Slight magnetic pull when close so jump-arc coins never miss mid-air!
      if (!c.collected && c.z > -3.5 && c.z < 1.5 && xDist < 1.55) {
        c.mesh.position.x += (this.playerX - c.mesh.position.x) * Math.min(1, dt * 12);
      }

      const zHit = c.z >= -1.35 && c.z <= 1.35 + dz;
      const xHit = Math.abs(c.mesh.position.x - this.playerX) < 1.25;
      const yHit = c.y >= this.playerY - 0.5 && c.y <= this.playerY + 2.55;

      if (!c.collected && zHit && xHit && yHit) {
        c.collected = true;
        this.scene.remove(c.mesh);
        if (c.kind === 'coin') {
          this.coins += 1;
          this.bonusScore += 15 * mult;
          sound.playCoin();
          this.emitBurst(this.playerX, c.y, 0, 0xffd54f, 4);
        } else {
          this.chaiTimer = 5.5;
          this.bonusScore += 100;
          sound.playChai();
          this.cb.onToast('☕ CHAI RUSH! 2X & SMASH!');
          this.emitBurst(this.playerX, 1, 0, 0xff9800, 10);
        }
        this.collectibles.splice(i, 1);
        continue;
      }

      if (c.z > 12) {
        this.scene.remove(c.mesh);
        this.collectibles.splice(i, 1);
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.vy -= 18 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.scale.setScalar(Math.max(0.01, p.life * 1.5));
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
      }
    }

    // Dynamic camera follow + speed FOV + shake
    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTimer > 0) {
      this.shakeTimer -= dt;
      shakeX = (Math.random() - 0.5) * 0.45;
      shakeY = (Math.random() - 0.5) * 0.45;
    }
    this.camera.position.x = this.playerX * 0.55 + shakeX;
    this.camera.position.y = 4.4 + this.playerY * 0.35 + shakeY;
    this.camera.fov = 62 + Math.min(12, (this.speed - 18) * 0.45);
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(this.playerX * 0.3, 1.5 + this.playerY * 0.3, -8);

    const score = Math.floor(this.distance * mult) + this.bonusScore;
    this.cb.onHudUpdate({
      score,
      distance: Math.floor(this.distance),
      coins: this.coins,
      multiplier: mult,
      chaiRatio: this.chaiTimer / 5.5,
    });
  }

  private animatePlayer(dt: number): void {
    // Smooth scale for sliding
    const targetScaleY = this.isSliding ? 0.52 : 1;
    const targetScaleX = this.isSliding ? 1.18 : 1;
    this.player.body.scale.y += (targetScaleY - this.player.body.scale.y) * Math.min(1, dt * 18);
    this.player.body.scale.x += (targetScaleX - this.player.body.scale.x) * Math.min(1, dt * 18);

    if (this.isJumping) {
      this.player.body.rotation.x = 0.08;
      this.player.leftLeg.rotation.x = 0.65;
      this.player.rightLeg.rotation.x = -0.55;
      this.player.leftKnee.rotation.x = 0.85;
      this.player.rightKnee.rotation.x = 0.45;
      this.player.leftArm.rotation.x = -1.1;
      this.player.rightArm.rotation.x = -1.1;
      this.player.leftElbow.rotation.x = -0.6;
      this.player.rightElbow.rotation.x = -0.6;
    } else if (this.isSliding) {
      this.player.body.rotation.x = 0.35;
      this.player.leftLeg.rotation.x = -1.1;
      this.player.rightLeg.rotation.x = -1.1;
      this.player.leftKnee.rotation.x = 0.2;
      this.player.rightKnee.rotation.x = 0.2;
      this.player.leftArm.rotation.x = 0.8;
      this.player.rightArm.rotation.x = 0.8;
      this.player.leftElbow.rotation.x = -0.3;
      this.player.rightElbow.rotation.x = -0.3;
    } else {
      const s = Math.sin(this.runCycle);
      this.player.body.rotation.x = -0.14;
      this.player.body.position.y = Math.abs(s) * 0.08;
      this.player.leftLeg.rotation.x = s * 0.85;
      this.player.rightLeg.rotation.x = -s * 0.85;
      this.player.leftKnee.rotation.x = Math.max(0.08, -s * 1.05);
      this.player.rightKnee.rotation.x = Math.max(0.08, s * 1.05);
      this.player.leftArm.rotation.x = -s * 0.75;
      this.player.rightArm.rotation.x = s * 0.75;
      this.player.leftElbow.rotation.x = -0.85 - Math.max(0, s * 0.35);
      this.player.rightElbow.rotation.x = -0.85 - Math.max(0, -s * 0.35);
    }
  }

  private triggerGameOver(kind: ObstacleKind): void {
    this.state = 'DYING';
    this.deathTimer = 2.15;
    this.deathKind = kind;
    sound.stopBeat();
    this.cb.onCarWarning(false);

    if (kind === 'cow') {
      sound.playMoo();
      this.cb.onToast('🐄 MOOOO! DISRESPECTED!');
    } else if (kind === 'poop') {
      sound.playSplat();
      sound.playScream();
      this.cb.onToast('💩 NOOOOO!! GAU MATA WHY?!');
    } else if (kind === 'pothole') {
      sound.playSplat();
      this.cb.onToast('🕳️ BYE BYE ANKLES!');
    } else {
      sound.playCrash();
      this.cb.onToast('💥 OUCH!!');
    }
  }

  private updateDying(dt: number): void {
    this.deathTimer -= dt;
    const elapsed = 2.15 - this.deathTimer; // 0 -> 2.15s
    const px = this.playerX;

    // Reset scale
    this.player.body.scale.set(1, 1, 1);

    if (this.deathKind === 'poop') {
      // Turn to face camera (+Z), drop to knees, look up at sky & scream!
      this.player.body.rotation.y = Math.min(Math.PI, elapsed * 9);
      this.player.body.rotation.x = 0;
      this.player.group.position.y = Math.max(-0.36, -elapsed * 1.2);
      this.player.leftLeg.rotation.x = 1.3;
      this.player.rightLeg.rotation.x = 1.3;
      this.player.leftKnee.rotation.x = -1.4;
      this.player.rightKnee.rotation.x = -1.4;
      // Head thrown back looking at sky!
      this.player.head.rotation.x = -0.85;
      // Arms raised shaking in despair
      const shake = Math.sin(elapsed * 26) * 0.2;
      this.player.leftArm.rotation.x = -2.6 + shake;
      this.player.rightArm.rotation.x = -2.6 - shake;
      this.player.leftArm.rotation.z = -0.4;
      this.player.rightArm.rotation.z = 0.4;

      // Camera: dramatic zoom IN to horrified face (0..0.75s), then zoom OUT (0.75..2.15s)!
      if (elapsed < 0.75) {
        const k = elapsed / 0.75;
        this.camera.position.set(px, 2.0 - k * 0.55, 4.5 - k * 2.55);
      } else {
        const k = (elapsed - 0.75) / 1.4;
        this.camera.position.set(px + k * 1.2, 1.45 + k * 4.5, 1.95 + k * 7.2);
      }
      this.camera.lookAt(px, 1.25, 0);
    } else if (this.deathKind === 'car' || this.deathKind === 'auto' || this.deathKind === 'bike') {
      // Launched spinning into the air!
      this.player.group.position.y = Math.max(0, Math.sin(Math.min(1, elapsed / 1.5) * Math.PI) * 4.2);
      this.player.body.rotation.x -= dt * 7.5;
      this.player.body.rotation.z += dt * 4.5;
      this.player.leftArm.rotation.x = -2.2;
      this.player.rightArm.rotation.x = -2.2;
      this.camera.position.set(px + 1.5, 3.2 + elapsed * 1.4, 5.5 + elapsed * 2.2);
      this.camera.lookAt(px, this.player.group.position.y + 0.8, 0);
    } else if (this.deathKind === 'pothole') {
      // Sinks into the pothole waving hands goodbye!
      this.player.body.rotation.y = Math.min(Math.PI, elapsed * 8);
      this.player.group.position.y = Math.max(-1.25, -elapsed * 1.4);
      this.player.leftArm.rotation.x = -2.8 + Math.sin(elapsed * 18) * 0.3;
      this.player.rightArm.rotation.x = -2.8 - Math.sin(elapsed * 18) * 0.3;
      this.camera.position.set(px, 2.2 + elapsed * 1.5, 3.2 + elapsed * 2.5);
      this.camera.lookAt(px, 0.5, 0);
    } else {
      // Cow / Cart / Barrier: sits down sad holding head, camera zooms in then out!
      this.player.body.rotation.y = Math.min(Math.PI, elapsed * 8);
      this.player.group.position.y = Math.max(-0.42, -elapsed * 1.1);
      this.player.leftLeg.rotation.x = -1.45;
      this.player.rightLeg.rotation.x = -1.45;
      this.player.head.rotation.x = 0.4 + Math.sin(elapsed * 8) * 0.12;
      this.player.leftArm.rotation.x = -2.1;
      this.player.rightArm.rotation.x = -2.1;
      this.player.leftElbow.rotation.x = -1.4;
      this.player.rightElbow.rotation.x = -1.4;

      if (elapsed < 0.75) {
        const k = elapsed / 0.75;
        this.camera.position.set(px, 2.2 - k * 0.7, 4.5 - k * 2.3);
      } else {
        const k = (elapsed - 0.75) / 1.4;
        this.camera.position.set(px, 1.5 + k * 3.8, 2.2 + k * 6.5);
      }
      this.camera.lookAt(px, 1.0, 0);
    }

    if (this.deathTimer <= 0) {
      this.finishGameOver();
    }
  }

  private finishGameOver(): void {
    this.state = 'GAMEOVER';
    const kind = this.deathKind;

    const mult = this.chaiTimer > 0 ? 2 : 1;
    const finalScore = Math.floor(this.distance * mult) + this.bonusScore;
    const isNewBest = finalScore > this.bestScore;
    if (isNewBest) {
      this.bestScore = finalScore;
      localStorage.setItem('isr_best', String(finalScore));
    }

    const list = TROLL_REASONS[kind];
    const reason = list[Math.floor(Math.random() * list.length)];

    this.cb.onGameOver({
      score: finalScore,
      distance: Math.floor(this.distance),
      coins: this.coins,
      best: this.bestScore,
      isNewBest,
      reason,
    });
  }

  public destroy(): void {
    cancelAnimationFrame(this.rafId);
    sound.stopBeat();
    this.renderer.dispose();
  }
}
