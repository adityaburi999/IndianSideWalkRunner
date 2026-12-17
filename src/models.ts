import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';

export interface LoadedModels {
  runnerScene: THREE.Group | null;
  runnerClips: THREE.AnimationClip[];
  carRed: THREE.Group | null;
  carGreen: THREE.Group | null;
  motorcycle: THREE.Group | null;
}

export const glbModels: LoadedModels = {
  runnerScene: null,
  runnerClips: [],
  carRed: null,
  carGreen: null,
  motorcycle: null,
};

const loader = new GLTFLoader();

function fixMaterials(root: THREE.Group, tintHex?: number): void {
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        if (m instanceof THREE.MeshStandardMaterial) {
          m.metalness = 0.08;
          m.roughness = 0.65;
          if (m.map) {
            m.map.colorSpace = THREE.SRGBColorSpace;
            m.map.needsUpdate = true;
          }
          if (tintHex !== undefined) {
            m.color.setHex(tintHex);
          } else if (m.map) {
            m.color.setHex(0xffffff);
          }
          m.needsUpdate = true;
        }
      });
    }
  });
}

function normalizeModel(root: THREE.Group, targetHeight: number, rotY = 0, tintHex?: number): THREE.Group {
  fixMaterials(root, tintHex);
  root.rotation.y = rotY;
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  box.getSize(size);
  const scale = size.y > 0.001 ? targetHeight / size.y : 1;
  root.scale.multiplyScalar(scale);
  root.updateMatrixWorld(true);

  const box2 = new THREE.Box3().setFromObject(root);
  const center = new THREE.Vector3();
  box2.getCenter(center);
  root.position.x -= center.x;
  root.position.z -= center.z;
  root.position.y -= box2.min.y;

  const wrapper = new THREE.Group();
  wrapper.add(root);
  return wrapper;
}

export function preloadModels(onRunnerReady?: () => void): void {
  // 1. Rigged Human Runner (Soldier.glb: Idle, Walk, Run)
  loader.load(
    './models/runner.glb',
    (gltf) => {
      const normalized = normalizeModel(gltf.scene, 1.9, 0);
      glbModels.runnerScene = normalized;
      glbModels.runnerClips = gltf.animations || [];
      if (onRunnerReady) onRunnerReady();
    },
    undefined,
    () => {}
  );

  // 2. Stylized Kenney Cars (with full color texture!)
  loader.load(
    './models/car-red.glb',
    (gltf) => {
      glbModels.carRed = normalizeModel(gltf.scene, 1.45, 0);
    },
    undefined,
    () => {}
  );

  loader.load(
    './models/car-green.glb',
    (gltf) => {
      glbModels.carGreen = normalizeModel(gltf.scene, 1.45, 0);
    },
    undefined,
    () => {}
  );

  // 3. Stylized Kenney Motorcycle
  loader.load(
    './models/motorcycle.glb',
    (gltf) => {
      glbModels.motorcycle = normalizeModel(gltf.scene, 1.25, Math.PI);
    },
    undefined,
    () => {}
  );
}

export function cloneGlb(group: THREE.Group): THREE.Group {
  return cloneSkinned(group) as THREE.Group;
}
