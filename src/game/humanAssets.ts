import * as THREE from 'three';
import { GLTF, GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';

export type ClothingPartId =
  | 'tshirt'
  | 'shirt'
  | 'hoodie'
  | 'jacket'
  | 'jeans'
  | 'shorts'
  | 'shoes'
  | 'boots';

export type HairPartId =
  | 'short02'
  | 'short04'
  | 'bob01'
  | 'long01'
  | 'ponytail01'
  | 'braid01'
  | 'afro01';

export interface BoneRestInfo {
  name: string;
  restLocalPos: THREE.Vector3;
  restLocalQuat: THREE.Quaternion;
  restWorldQuat: THREE.Quaternion;
  restParentWorldQuat: THREE.Quaternion;
  restWorldDirY: THREE.Vector3;
  restWorldDirZ: THREE.Vector3;
}

export interface LoadedHumanBase {
  gltf: GLTF;
  restBones: Map<string, BoneRestInfo>;
  locomotionClips: Map<string, THREE.AnimationClip>;
}

const MODEL_BASE_PATH = '/src/assets/models';
const gltfLoader = new GLTFLoader();

let baseLoadPromise: Promise<LoadedHumanBase> | null = null;
const clothingPromises = new Map<ClothingPartId, Promise<GLTF>>();
const hairPromises = new Map<HairPartId, Promise<GLTF>>();

function loadGlb(url: string): Promise<GLTF> {
  return new Promise((resolve, reject) => {
    gltfLoader.load(
      url,
      (gltf) => resolve(gltf),
      undefined,
      (err) => reject(err instanceof Error ? err : new Error(`Failed to load GLB: ${url}`)),
    );
  });
}

function sanitizeLocomotionClip(clip: THREE.AnimationClip, lockRootVertical = false): THREE.AnimationClip {
  const cloned = clip.clone();
  for (let i = cloned.tracks.length - 1; i >= 0; i--) {
    const track = cloned.tracks[i];
    if (track.name.endsWith('Root.position')) {
      const vals = track.values;
      for (let j = 0; j < vals.length; j += 3) {
        vals[j] = 0;
        if (lockRootVertical) {
          vals[j + 1] = 0;
        }
        vals[j + 2] = 0;
      }
    }
  }
  return cloned;
}

function extractRestBones(scene: THREE.Object3D): Map<string, BoneRestInfo> {
  scene.updateMatrixWorld(true);
  const map = new Map<string, BoneRestInfo>();
  const qWorld = new THREE.Quaternion();
  const qParentWorld = new THREE.Quaternion();
  const dirY = new THREE.Vector3();
  const dirZ = new THREE.Vector3();

  scene.traverse((obj) => {
    if (!obj.name) return;
    const isBoneLike =
      (obj as THREE.Bone).isBone ||
      obj.name === 'Root' ||
      obj.name === 'pelvis' ||
      obj.name.startsWith('spine_') ||
      obj.name.startsWith('neck_') ||
      obj.name === 'head' ||
      obj.name.startsWith('clavicle_') ||
      obj.name.startsWith('upperarm_') ||
      obj.name.startsWith('lowerarm_') ||
      obj.name.startsWith('hand_') ||
      obj.name.startsWith('thigh_') ||
      obj.name.startsWith('calf_') ||
      obj.name.startsWith('foot_') ||
      obj.name.startsWith('ball_') ||
      obj.name.startsWith('index_') ||
      obj.name.startsWith('middle_') ||
      obj.name.startsWith('ring_') ||
      obj.name.startsWith('pinky_') ||
      obj.name.startsWith('thumb_');

    if (!isBoneLike || map.has(obj.name)) return;

    obj.getWorldQuaternion(qWorld);
    if (obj.parent) {
      obj.parent.getWorldQuaternion(qParentWorld);
    } else {
      qParentWorld.identity();
    }
    dirY.set(0, 1, 0).applyQuaternion(qWorld).normalize();
    dirZ.set(0, 0, 1).applyQuaternion(qWorld).normalize();

    map.set(obj.name, {
      name: obj.name,
      restLocalPos: obj.position.clone(),
      restLocalQuat: obj.quaternion.clone(),
      restWorldQuat: qWorld.clone(),
      restParentWorldQuat: qParentWorld.clone(),
      restWorldDirY: dirY.clone(),
      restWorldDirZ: dirZ.clone(),
    });
  });

  return map;
}

export function loadHumanBase(): Promise<LoadedHumanBase> {
  if (!baseLoadPromise) {
    baseLoadPromise = loadGlb(`${MODEL_BASE_PATH}/base_body_anim.glb`).then((gltf) => {
      const restBones = extractRestBones(gltf.scene);
      const locomotionClips = new Map<string, THREE.AnimationClip>();
      for (const clip of gltf.animations) {
        const lockY = clip.name === 'jump' || clip.name === 'fall' || clip.name === 'land';
        locomotionClips.set(clip.name, sanitizeLocomotionClip(clip, lockY));
      }
      return { gltf, restBones, locomotionClips };
    });
  }
  return baseLoadPromise;
}

export function loadClothingGlb(id: ClothingPartId): Promise<GLTF> {
  let pending = clothingPromises.get(id);
  if (!pending) {
    pending = loadGlb(`${MODEL_BASE_PATH}/clothing_${id}.glb`);
    clothingPromises.set(id, pending);
  }
  return pending;
}

export function loadHairGlb(id: HairPartId): Promise<GLTF> {
  let pending = hairPromises.get(id);
  if (!pending) {
    pending = loadGlb(`${MODEL_BASE_PATH}/hair_${id}.glb`);
    hairPromises.set(id, pending);
  }
  return pending;
}

export function cloneSkinnedScene(scene: THREE.Object3D): THREE.Object3D {
  return SkeletonUtils.clone(scene);
}

export function preloadCommonHumanAssets(): void {
  void loadHumanBase().catch(() => {});
  const warmCloth: ClothingPartId[] = ['tshirt', 'shorts', 'jeans', 'shoes'];
  const warmHair: HairPartId[] = ['short02', 'ponytail01'];
  for (const c of warmCloth) void loadClothingGlb(c).catch(() => {});
  for (const h of warmHair) void loadHairGlb(h).catch(() => {});
}
