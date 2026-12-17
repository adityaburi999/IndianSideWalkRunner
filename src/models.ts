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

function normalizeModel(root: THREE.Group, targetHeight: number, rotY = 0): THREE.Group {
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
  // 1. Rigged Human Runner (Michelle.glb)
  loader.load(
    './models/runner.glb',
    (gltf) => {
      const normalized = normalizeModel(gltf.scene, 1.9, Math.PI);
      glbModels.runnerScene = normalized;
      glbModels.runnerClips = gltf.animations || [];
      if (onRunnerReady) onRunnerReady();
    },
    undefined,
    () => {}
  );

  // 2. Stylized Kenney Cars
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
