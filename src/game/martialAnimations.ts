import * as THREE from 'three';
import { BoneRestInfo } from './humanAssets';
import { CharacterStyle } from './fighters';

export type MartialClipKey =
  | 'combatIdle_karate'
  | 'combatIdle_boxing'
  | 'combatIdle_kick'
  | 'combatIdle_kunoichi'
  | 'guard'
  | 'guardHit'
  | 'intro'
  | 'jabLeft'
  | 'crossRight'
  | 'uppercut'
  | 'electricFist'
  | 'kickLeft'
  | 'roundhouse'
  | 'lowSweep'
  | 'spinningKick'
  | 'lariat'
  | 'counterParry'
  | 'finisherBurst'
  | 'jumpKick'
  | 'throwStart'
  | 'thrown'
  | 'hitstun'
  | 'juggled'
  | 'knockdown'
  | 'victory';

interface PoseKeyframe {
  t: number;
  rootDropY?: number;
  rootYaw?: number;
  rootPitch?: number;
  rootRoll?: number;
  pelvis?: [number, number, number];
  spine?: [number, number, number];
  chest?: [number, number, number];
  head?: [number, number, number];
  uArmL?: [number, number, number];
  uArmLRoll?: number;
  fArmL?: [number, number, number];
  fArmLRoll?: number;
  handL?: [number, number, number];
  uArmR?: [number, number, number];
  uArmRRoll?: number;
  fArmR?: [number, number, number];
  fArmRRoll?: number;
  handR?: [number, number, number];
  thighL?: [number, number, number];
  calfL?: [number, number, number];
  footL?: [number, number, number];
  thighR?: [number, number, number];
  calfR?: [number, number, number];
  footR?: [number, number, number];
  fistL?: number;
  fistR?: number;
}

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _q1 = new THREE.Quaternion();
const _q2 = new THREE.Quaternion();
const _q3 = new THREE.Quaternion();
const _e1 = new THREE.Euler(0, 0, 0, 'YXZ');

function deltaFromEuler(pitch: number, yaw: number, roll: number): THREE.Quaternion {
  _e1.set(pitch, yaw, roll, 'YXZ');
  return new THREE.Quaternion().setFromEuler(_e1);
}

function aimWorldFromRest(
  rest: BoneRestInfo,
  targetDirArr: [number, number, number],
  rollRad = 0,
): THREE.Quaternion {
  _v1.set(targetDirArr[0], targetDirArr[1], targetDirArr[2]).normalize();
  _q1.setFromUnitVectors(rest.restWorldDirY, _v1);
  if (rollRad !== 0) {
    _q2.setFromAxisAngle(_v1, rollRad);
    _q1.premultiply(_q2);
  }
  return _q1.multiply(rest.restWorldQuat).clone();
}

interface ResolvedFrame {
  rootPos: [number, number, number];
  rootQuat: THREE.Quaternion;
  quats: Record<string, THREE.Quaternion>;
}

const TRACKED_BONES = [
  'pelvis',
  'spine_01',
  'spine_02',
  'spine_03',
  'neck_01',
  'head',
  'clavicle_l',
  'upperarm_l',
  'lowerarm_l',
  'hand_l',
  'clavicle_r',
  'upperarm_r',
  'lowerarm_r',
  'hand_r',
  'thigh_l',
  'calf_l',
  'foot_l',
  'ball_l',
  'thigh_r',
  'calf_r',
  'foot_r',
  'ball_r',
  'index_01_l', 'index_02_l', 'index_03_l',
  'middle_01_l', 'middle_02_l', 'middle_03_l',
  'ring_01_l', 'ring_02_l', 'ring_03_l',
  'pinky_01_l', 'pinky_02_l', 'pinky_03_l',
  'thumb_01_l', 'thumb_02_l', 'thumb_03_l',
  'index_01_r', 'index_02_r', 'index_03_r',
  'middle_01_r', 'middle_02_r', 'middle_03_r',
  'ring_01_r', 'ring_02_r', 'ring_03_r',
  'pinky_01_r', 'pinky_02_r', 'pinky_03_r',
  'thumb_01_r', 'thumb_02_r', 'thumb_03_r',
] as const;

function solvePoseFrame(
  kf: PoseKeyframe,
  restBones: Map<string, BoneRestInfo>,
): ResolvedFrame {
  const worldQ = new Map<string, THREE.Quaternion>();
  const localQ: Record<string, THREE.Quaternion> = {};

  const rootRest = restBones.get('Root');
  if (!rootRest) {
    return { rootPos: [0, 0, 0], rootQuat: new THREE.Quaternion(), quats: {} };
  }

  // Root orientation: rotate Root around character-space YXZ
  const rootDelta = deltaFromEuler(kf.rootPitch ?? 0, kf.rootYaw ?? 0, kf.rootRoll ?? 0);
  const rootQuat = rootDelta.clone().multiply(rootRest.restLocalQuat);
  worldQ.set('Root', rootQuat.clone());

  const setChainBone = (
    name: string,
    parentName: string,
    desiredWorldQ: THREE.Quaternion,
  ) => {
    const pWorld = worldQ.get(parentName) || new THREE.Quaternion();
    const qLoc = pWorld.clone().invert().multiply(desiredWorldQ);
    localQ[name] = qLoc;
    worldQ.set(name, desiredWorldQ.clone());
  };

  const applyEulerBone = (
    name: string,
    parentName: string,
    euler: [number, number, number] | undefined,
    parentDeltaMult = 1,
    accParentRot?: THREE.Quaternion,
  ) => {
    const r = restBones.get(name);
    if (!r) return;
    const d = euler ? deltaFromEuler(euler[0], euler[1], euler[2]) : new THREE.Quaternion();
    // Apply root rotation + bone local character-space delta onto rest world orientation
    const wq = rootDelta.clone().multiply(d);
    if (accParentRot && parentDeltaMult > 0) {
      wq.multiply(accParentRot);
    }
    wq.multiply(r.restWorldQuat);
    setChainBone(name, parentName, wq);
  };

  const pRot = kf.pelvis ? deltaFromEuler(kf.pelvis[0], kf.pelvis[1], kf.pelvis[2]) : new THREE.Quaternion();
  const sRot = kf.spine ? deltaFromEuler(kf.spine[0], kf.spine[1], kf.spine[2]) : new THREE.Quaternion();
  const cRot = kf.chest ? deltaFromEuler(kf.chest[0], kf.chest[1], kf.chest[2]) : new THREE.Quaternion();
  const hRot = kf.head ? deltaFromEuler(kf.head[0], kf.head[1], kf.head[2]) : new THREE.Quaternion();

  const torsoAccum = pRot.clone().multiply(sRot).multiply(cRot);

  // Pelvis & Spine chain
  applyEulerBone('pelvis', 'Root', kf.pelvis);
  applyEulerBone('spine_01', 'pelvis', kf.spine, 1, pRot);
  applyEulerBone('spine_02', 'spine_01', undefined, 1, pRot.clone().multiply(sRot));
  applyEulerBone('spine_03', 'spine_02', kf.chest, 1, pRot.clone().multiply(sRot));
  // Neck & Head stay focused on opponent unless overridden by hitstun/knockdown
  const neckRest = restBones.get('neck_01');
  if (neckRest) {
    const wqNeck = rootDelta.clone().multiply(torsoAccum).slerp(rootDelta, 0.35).multiply(neckRest.restWorldQuat);
    setChainBone('neck_01', 'spine_03', wqNeck);
  }
  const headRest = restBones.get('head');
  if (headRest) {
    const wqHead = rootDelta.clone().multiply(hRot).multiply(headRest.restWorldQuat);
    setChainBone('head', 'neck_01', wqHead);
  }

  // Clavicles follow chest slightly + arm reach
  for (const side of ['l', 'r'] as const) {
    const clavName = `clavicle_${side}`;
    const uArmName = `upperarm_${side}`;
    const fArmName = `lowerarm_${side}`;
    const handName = `hand_${side}`;
    const clavRest = restBones.get(clavName);
    const uArmRest = restBones.get(uArmName);
    const fArmRest = restBones.get(fArmName);
    const handRest = restBones.get(handName);

    const uDir = side === 'l' ? kf.uArmL : kf.uArmR;
    const fDir = side === 'l' ? kf.fArmL : kf.fArmR;
    const uRoll = (side === 'l' ? kf.uArmLRoll : kf.uArmRRoll) ?? 0;
    const fRoll = (side === 'l' ? kf.fArmLRoll : kf.fArmRRoll) ?? 0;
    const hEuler = side === 'l' ? kf.handL : kf.handR;

    if (clavRest) {
      // Subtle clavicle shrug/forward protraction when arm punches forward
      const reachZ = uDir ? Math.max(0, uDir[2]) * 0.22 : 0;
      const reachY = uDir ? Math.max(0, uDir[1]) * 0.18 : 0;
      const clavDelta = deltaFromEuler(
        -reachY * 0.4,
        (side === 'l' ? 1 : -1) * reachZ,
        (side === 'l' ? 1 : -1) * reachY,
      );
      const wqClav = rootDelta.clone().multiply(torsoAccum).multiply(clavDelta).multiply(clavRest.restWorldQuat);
      setChainBone(clavName, 'spine_03', wqClav);
    }

    if (uArmRest && uDir) {
      const wqU = rootDelta.clone().multiply(aimWorldFromRest(uArmRest, uDir, uRoll));
      setChainBone(uArmName, clavName, wqU);
    } else if (uArmRest) {
      setChainBone(uArmName, clavName, (worldQ.get(clavName) || new THREE.Quaternion()).clone().multiply(uArmRest.restLocalQuat));
    }

    if (fArmRest && fDir) {
      const wqF = rootDelta.clone().multiply(aimWorldFromRest(fArmRest, fDir, fRoll));
      setChainBone(fArmName, uArmName, wqF);
    } else if (fArmRest) {
      setChainBone(fArmName, uArmName, (worldQ.get(uArmName) || new THREE.Quaternion()).clone().multiply(fArmRest.restLocalQuat));
    }

    if (handRest) {
      if (hEuler) {
        const dH = deltaFromEuler(hEuler[0], hEuler[1], hEuler[2]);
        const pW = worldQ.get(fArmName) || new THREE.Quaternion();
        localQ[handName] = handRest.restLocalQuat.clone().multiply(dH);
        worldQ.set(handName, pW.clone().multiply(localQ[handName]));
      } else {
        localQ[handName] = handRest.restLocalQuat.clone();
        const pW = worldQ.get(fArmName) || new THREE.Quaternion();
        worldQ.set(handName, pW.clone().multiply(localQ[handName]));
      }
    }

    // Finger curl (real 5-finger clenched fist vs open palm!)
    const curl = Math.max(0, Math.min(1, (side === 'l' ? kf.fistL : kf.fistR) ?? 0.92));
    const fingers = ['index', 'middle', 'ring', 'pinky'] as const;
    for (const fg of fingers) {
      for (const seg of ['01', '02', '03'] as const) {
        const bn = `${fg}_${seg}_${side}`;
        const br = restBones.get(bn);
        if (!br) continue;
        const ang = seg === '01' ? curl * 1.15 : seg === '02' ? curl * 1.38 : curl * 1.05;
        _e1.set(ang, 0, 0, 'XYZ');
        localQ[bn] = br.restLocalQuat.clone().multiply(_q3.setFromEuler(_e1));
      }
    }
    const sign = side === 'l' ? 1 : -1;
    for (const seg of ['01', '02', '03'] as const) {
      const bn = `thumb_${seg}_${side}`;
      const br = restBones.get(bn);
      if (!br) continue;
      if (seg === '01') _e1.set(curl * 0.55, 0, sign * curl * 0.42, 'XYZ');
      else if (seg === '02') _e1.set(curl * 0.78, 0, 0, 'XYZ');
      else _e1.set(curl * 0.65, 0, 0, 'XYZ');
      localQ[bn] = br.restLocalQuat.clone().multiply(_q3.setFromEuler(_e1));
    }
  }

  // Legs chain
  for (const side of ['l', 'r'] as const) {
    const thighName = `thigh_${side}`;
    const calfName = `calf_${side}`;
    const footName = `foot_${side}`;
    const ballName = `ball_${side}`;

    const tRest = restBones.get(thighName);
    const cRest = restBones.get(calfName);
    const fRest = restBones.get(footName);
    const bRest = restBones.get(ballName);

    const tDir = side === 'l' ? kf.thighL : kf.thighR;
    const cDir = side === 'l' ? kf.calfL : kf.calfR;
    const fEuler = side === 'l' ? kf.footL : kf.footR;

    if (tRest && tDir) {
      // Yaw foot/leg slightly outward with stance
      const wqT = rootDelta.clone().multiply(aimWorldFromRest(tRest, tDir, (side === 'l' ? 0.14 : -0.14)));
      setChainBone(thighName, 'pelvis', wqT);
    } else if (tRest) {
      setChainBone(thighName, 'pelvis', (worldQ.get('pelvis') || new THREE.Quaternion()).clone().multiply(tRest.restLocalQuat));
    }

    if (cRest && cDir) {
      const wqC = rootDelta.clone().multiply(aimWorldFromRest(cRest, cDir, 0));
      setChainBone(calfName, thighName, wqC);
    } else if (cRest) {
      setChainBone(calfName, thighName, (worldQ.get(thighName) || new THREE.Quaternion()).clone().multiply(cRest.restLocalQuat));
    }

    if (fRest) {
      if (fEuler) {
        const wqF = rootDelta.clone().multiply(deltaFromEuler(fEuler[0], fEuler[1], fEuler[2])).multiply(fRest.restWorldQuat);
        setChainBone(footName, calfName, wqF);
      } else {
        // Keep foot planted flat relative to floor if calf moved!
        _v2.set(0, -0.46, 0.89).normalize();
        if (cDir && cDir[1] > -0.25) {
          // Raised kick -> point toe along shin plane
          _v2.set(cDir[0], cDir[1] + 0.1, cDir[2]).normalize();
          setChainBone(footName, calfName, rootDelta.clone().multiply(aimWorldFromRest(fRest, [_v2.x, _v2.y, _v2.z], 0)));
        } else {
          // Planted foot stays level with ground & turned slightly to match pelvis yaw
          const footYaw = (kf.pelvis?.[1] ?? 0) * 0.65 + (side === 'l' ? 0.12 : -0.18);
          const wqF = rootDelta.clone().multiply(deltaFromEuler(0, footYaw, 0)).multiply(fRest.restWorldQuat);
          setChainBone(footName, calfName, wqF);
        }
      }
    }

    if (bRest) {
      localQ[ballName] = bRest.restLocalQuat.clone();
    }
  }

  return {
    rootPos: [0, (rootRest.restLocalPos.y) + (kf.rootDropY ?? 0), 0],
    rootQuat,
    quats: localQ,
  };
}

function buildClip(
  name: string,
  duration: number,
  keyframes: PoseKeyframe[],
  restBones: Map<string, BoneRestInfo>,
): THREE.AnimationClip {
  const times = keyframes.map((k) => k.t);
  const solved = keyframes.map((k) => solvePoseFrame(k, restBones));

  const tracks: THREE.KeyframeTrack[] = [];

  // Root position & quaternion
  const rootPosVals: number[] = [];
  const rootQuatVals: number[] = [];
  for (const s of solved) {
    rootPosVals.push(s.rootPos[0], s.rootPos[1], s.rootPos[2]);
    rootQuatVals.push(s.rootQuat.x, s.rootQuat.y, s.rootQuat.z, s.rootQuat.w);
  }
  tracks.push(new THREE.VectorKeyframeTrack('Root.position', times, rootPosVals));
  tracks.push(new THREE.QuaternionKeyframeTrack('Root.quaternion', times, rootQuatVals));

  for (const boneName of TRACKED_BONES) {
    const vals: number[] = [];
    let hasAll = true;
    for (const s of solved) {
      const q = s.quats[boneName];
      if (!q) {
        hasAll = false;
        break;
      }
      vals.push(q.x, q.y, q.z, q.w);
    }
    if (hasAll) {
      tracks.push(new THREE.QuaternionKeyframeTrack(`${boneName}.quaternion`, times, vals));
    }
  }

  const clip = new THREE.AnimationClip(name, duration, tracks);
  clip.optimize();
  return clip;
}

// Reusable orthodox martial arts base stance helper
function stancePose(
  t: number,
  bob = 0,
  variant: 'karate' | 'boxing' | 'kick' | 'kunoichi' = 'karate',
): PoseKeyframe {
  const compact = variant === 'boxing' ? 0.04 : variant === 'kunoichi' ? 0.06 : 0;
  const handsHigh = variant === 'boxing' ? 0.08 : 0;
  return {
    t,
    rootDropY: -0.075 - compact + bob,
    pelvis: [0.06, -0.46, 0.02],
    spine: [0.08 + compact * 0.6, 0.14, 0],
    chest: [0.08, 0.12, 0],
    head: [0.06, 0.04, 0],
    uArmL: [0.36, -0.46, 0.72],
    fArmL: [-0.26, 0.68 + handsHigh, 0.68],
    uArmR: [0.06, -0.62, 0.56],
    fArmR: [-0.32, 0.74 + handsHigh, 0.58],
    thighL: [0.22, -0.82, 0.52],
    calfL: [0.08, -0.96, -0.26],
    thighR: [-0.24, -0.84, -0.42],
    calfR: [-0.14, -0.86, -0.48],
    fistL: 0.94,
    fistR: 0.94,
  };
}

let cachedMartialClips: Map<MartialClipKey, THREE.AnimationClip> | null = null;

export function getMartialAnimationClips(
  restBones: Map<string, BoneRestInfo>,
): Map<MartialClipKey, THREE.AnimationClip> {
  if (cachedMartialClips) return cachedMartialClips;
  const map = new Map<MartialClipKey, THREE.AnimationClip>();

  // 1. Style Stances (looping martial arts idle stances with breathing & weight bounce)
  map.set(
    'combatIdle_karate',
    buildClip('combatIdle_karate', 1.5, [
      stancePose(0, 0, 'karate'),
      stancePose(0.38, -0.018, 'karate'),
      stancePose(0.75, 0.012, 'karate'),
      stancePose(1.12, -0.016, 'karate'),
      stancePose(1.5, 0, 'karate'),
    ], restBones),
  );
  map.set(
    'combatIdle_boxing',
    buildClip('combatIdle_boxing', 1.15, [
      stancePose(0, 0, 'boxing'),
      stancePose(0.29, -0.022, 'boxing'),
      stancePose(0.58, 0.014, 'boxing'),
      stancePose(0.87, -0.02, 'boxing'),
      stancePose(1.15, 0, 'boxing'),
    ], restBones),
  );
  map.set(
    'combatIdle_kick',
    buildClip('combatIdle_kick', 1.35, [
      stancePose(0, 0, 'kick'),
      stancePose(0.34, -0.015, 'kick'),
      stancePose(0.68, 0.016, 'kick'),
      stancePose(1.02, -0.015, 'kick'),
      stancePose(1.35, 0, 'kick'),
    ], restBones),
  );
  map.set(
    'combatIdle_kunoichi',
    buildClip('combatIdle_kunoichi', 1.25, [
      stancePose(0, 0, 'kunoichi'),
      stancePose(0.32, -0.02, 'kunoichi'),
      stancePose(0.64, 0.012, 'kunoichi'),
      stancePose(0.95, -0.018, 'kunoichi'),
      stancePose(1.25, 0, 'kunoichi'),
    ], restBones),
  );

  // 2. High Guard & Guard Hit
  map.set(
    'guard',
    buildClip('guard', 0.8, [
      {
        t: 0,
        rootDropY: -0.1,
        pelvis: [0.08, -0.35, 0],
        spine: [0.12, 0.1, 0],
        chest: [0.12, 0.1, 0],
        head: [0.14, 0, 0],
        uArmL: [0.22, -0.35, 0.86],
        fArmL: [-0.14, 0.92, 0.36],
        uArmR: [-0.22, -0.35, 0.86],
        fArmR: [0.14, 0.92, 0.36],
        thighL: [0.22, -0.8, 0.54],
        calfL: [0.1, -0.95, -0.28],
        thighR: [-0.24, -0.82, -0.44],
        calfR: [-0.12, -0.86, -0.5],
        fistL: 0.98,
        fistR: 0.98,
      },
      {
        t: 0.8,
        rootDropY: -0.1,
        pelvis: [0.08, -0.35, 0],
        spine: [0.12, 0.1, 0],
        chest: [0.12, 0.1, 0],
        head: [0.14, 0, 0],
        uArmL: [0.22, -0.35, 0.86],
        fArmL: [-0.14, 0.92, 0.36],
        uArmR: [-0.22, -0.35, 0.86],
        fArmR: [0.14, 0.92, 0.36],
        thighL: [0.22, -0.8, 0.54],
        calfL: [0.1, -0.95, -0.28],
        thighR: [-0.24, -0.82, -0.44],
        calfR: [-0.12, -0.86, -0.5],
        fistL: 0.98,
        fistR: 0.98,
      },
    ], restBones),
  );

  map.set(
    'guardHit',
    buildClip('guardHit', 0.25, [
      {
        t: 0,
        rootDropY: -0.11,
        pelvis: [-0.06, -0.35, 0],
        spine: [-0.12, 0.08, 0],
        chest: [-0.14, 0.08, 0],
        head: [0.1, 0, 0],
        uArmL: [0.2, -0.25, 0.88],
        fArmL: [-0.14, 0.92, 0.34],
        uArmR: [-0.2, -0.25, 0.88],
        fArmR: [0.14, 0.92, 0.34],
        thighL: [0.24, -0.78, 0.56],
        calfL: [0.12, -0.94, -0.32],
        thighR: [-0.26, -0.8, -0.48],
        calfR: [-0.14, -0.84, -0.52],
        fistL: 1,
        fistR: 1,
      },
      {
        t: 0.25,
        rootDropY: -0.1,
        pelvis: [0.08, -0.35, 0],
        spine: [0.12, 0.1, 0],
        chest: [0.12, 0.1, 0],
        head: [0.14, 0, 0],
        uArmL: [0.22, -0.35, 0.86],
        fArmL: [-0.14, 0.92, 0.36],
        uArmR: [-0.22, -0.35, 0.86],
        fArmR: [0.14, 0.92, 0.36],
        thighL: [0.22, -0.8, 0.54],
        calfL: [0.1, -0.95, -0.28],
        thighR: [-0.24, -0.82, -0.44],
        calfR: [-0.12, -0.86, -0.5],
        fistL: 0.98,
        fistR: 0.98,
      },
    ], restBones),
  );

  // 3. Lead Jab (LP)
  map.set(
    'jabLeft',
    buildClip('jabLeft', 0.34, [
      stancePose(0, 0),
      {
        t: 0.08,
        rootDropY: -0.09,
        pelvis: [0.08, -0.62, 0],
        spine: [0.1, -0.15, 0],
        chest: [0.1, -0.22, 0],
        head: [0.04, 0.05, 0],
        uArmL: [0.08, -0.08, 0.98],
        fArmL: [-0.05, 0.04, 0.99],
        uArmR: [-0.1, -0.48, 0.72],
        fArmR: [-0.18, 0.84, 0.48],
        thighL: [0.24, -0.78, 0.58],
        calfL: [0.08, -0.95, -0.28],
        thighR: [-0.24, -0.84, -0.44],
        calfR: [-0.14, -0.86, -0.48],
        fistL: 1,
        fistR: 0.96,
      },
      stancePose(0.34, 0),
    ], restBones),
  );

  // 4. Straight Cross (RP)
  map.set(
    'crossRight',
    buildClip('crossRight', 0.44, [
      stancePose(0, 0),
      {
        t: 0.08,
        rootDropY: -0.1,
        pelvis: [0.08, -0.78, 0],
        spine: [0.08, -0.16, 0],
        chest: [0.08, -0.18, 0],
        uArmL: [0.26, -0.4, 0.75],
        fArmL: [-0.2, 0.75, 0.55],
        uArmR: [-0.25, -0.45, -0.2],
        fArmR: [-0.2, 0.55, 0.7],
        thighL: [0.2, -0.82, 0.52],
        calfL: [0.08, -0.96, -0.26],
        thighR: [-0.24, -0.82, -0.44],
        calfR: [-0.14, -0.84, -0.5],
        fistL: 0.95,
        fistR: 1,
      },
      {
        t: 0.16,
        rootDropY: -0.11,
        pelvis: [0.1, 0.32, 0],
        spine: [0.12, 0.28, 0],
        chest: [0.14, 0.3, 0],
        head: [0.05, 0.02, 0],
        uArmL: [0.3, -0.58, 0.55],
        fArmL: [-0.12, 0.85, 0.48],
        uArmR: [-0.04, 0.06, 0.99],
        fArmR: [0.02, 0.08, 0.99],
        thighL: [0.24, -0.78, 0.62],
        calfL: [0.08, -0.95, -0.28],
        thighR: [-0.22, -0.8, -0.54],
        calfR: [-0.14, -0.82, -0.56],
        fistL: 0.95,
        fistR: 1,
      },
      stancePose(0.44, 0),
    ], restBones),
  );

  // 5. Rising Uppercut (Launcher)
  map.set(
    'uppercut',
    buildClip('uppercut', 0.52, [
      stancePose(0, 0),
      {
        t: 0.12,
        rootDropY: -0.2,
        pelvis: [0.16, -0.4, 0.1],
        spine: [0.24, -0.15, 0.08],
        chest: [0.22, -0.22, 0.08],
        uArmL: [0.24, -0.3, 0.82],
        fArmL: [-0.15, 0.82, 0.5],
        uArmR: [-0.36, -0.88, -0.22],
        fArmR: [-0.12, 0.35, 0.88],
        thighL: [0.26, -0.68, 0.68],
        calfL: [0.12, -0.9, -0.4],
        thighR: [-0.26, -0.72, -0.56],
        calfR: [-0.16, -0.78, -0.6],
        fistL: 0.95,
        fistR: 1,
      },
      {
        t: 0.24,
        rootDropY: -0.02,
        pelvis: [-0.06, 0.38, -0.06],
        spine: [-0.08, 0.25, -0.06],
        chest: [-0.1, 0.26, -0.06],
        head: [-0.04, 0, 0],
        uArmL: [0.32, -0.65, 0.45],
        fArmL: [-0.1, 0.82, 0.52],
        uArmR: [0.06, 0.55, 0.82],
        fArmR: [0.08, 0.92, 0.35],
        thighL: [0.18, -0.88, 0.42],
        calfL: [0.08, -0.98, -0.15],
        thighR: [-0.2, -0.88, -0.38],
        calfR: [-0.1, -0.92, -0.34],
        fistL: 0.95,
        fistR: 1,
      },
      stancePose(0.52, 0),
    ], restBones),
  );

  // 6. Electric Wind God Fist (rageSpecial)
  map.set(
    'electricFist',
    buildClip('electricFist', 0.56, [
      stancePose(0, 0),
      {
        t: 0.13,
        rootDropY: -0.24,
        pelvis: [0.18, -0.5, 0.08],
        spine: [0.28, -0.2, 0.08],
        chest: [0.24, -0.25, 0.08],
        uArmL: [0.28, -0.3, 0.82],
        fArmL: [-0.15, 0.85, 0.48],
        uArmR: [-0.42, -0.88, -0.25],
        fArmR: [-0.08, 0.25, 0.94],
        thighL: [0.28, -0.64, 0.72],
        calfL: [0.12, -0.88, -0.45],
        thighR: [-0.28, -0.7, -0.58],
        calfR: [-0.16, -0.76, -0.62],
        fistL: 0.98,
        fistR: 1,
      },
      {
        t: 0.24,
        rootDropY: 0.03,
        pelvis: [-0.08, 0.48, -0.08],
        spine: [-0.12, 0.3, -0.08],
        chest: [-0.12, 0.32, -0.08],
        head: [-0.06, 0, 0],
        uArmL: [0.42, -0.65, 0.32],
        fArmL: [0.1, 0.72, 0.65],
        uArmR: [0.05, 0.68, 0.72],
        fArmR: [0.06, 0.88, 0.45],
        thighL: [0.16, -0.88, 0.4],
        calfL: [0.08, -0.98, -0.14],
        thighR: [-0.2, -0.88, -0.36],
        calfR: [-0.1, -0.92, -0.32],
        fistL: 0.98,
        fistR: 1,
      },
      stancePose(0.56, 0),
    ], restBones),
  );

  // 7. Snapping Front Kick (kickLeft)
  map.set(
    'kickLeft',
    buildClip('kickLeft', 0.44, [
      stancePose(0, 0),
      {
        t: 0.09,
        rootDropY: -0.04,
        pelvis: [-0.12, -0.25, -0.06],
        spine: [-0.1, 0.15, 0],
        chest: [-0.08, 0.15, 0],
        uArmL: [0.32, -0.38, 0.78],
        fArmL: [-0.22, 0.78, 0.55],
        uArmR: [-0.12, -0.52, 0.68],
        fArmR: [-0.22, 0.82, 0.5],
        thighL: [0.12, 0.38, 0.91],
        calfL: [0.05, -0.88, -0.45],
        thighR: [-0.14, -0.94, -0.18],
        calfR: [-0.08, -0.98, -0.12],
        fistL: 0.95,
        fistR: 0.95,
      },
      {
        t: 0.19,
        rootDropY: -0.04,
        pelvis: [-0.22, -0.15, -0.08],
        spine: [-0.16, 0.12, 0],
        chest: [-0.12, 0.12, 0],
        uArmL: [0.4, -0.45, 0.68],
        fArmL: [-0.2, 0.76, 0.58],
        uArmR: [-0.18, -0.5, 0.68],
        fArmR: [-0.2, 0.82, 0.5],
        thighL: [0.06, 0.34, 0.94],
        calfL: [0.04, 0.18, 0.98],
        thighR: [-0.12, -0.96, -0.14],
        calfR: [-0.08, -0.98, -0.1],
        fistL: 0.95,
        fistR: 0.95,
      },
      stancePose(0.44, 0),
    ], restBones),
  );

  // 8. High Roundhouse Kick (rk)
  map.set(
    'roundhouse',
    buildClip('roundhouse', 0.52, [
      stancePose(0, 0),
      {
        t: 0.12,
        rootDropY: -0.04,
        pelvis: [-0.1, 0.38, 0.18],
        spine: [-0.08, -0.12, -0.1],
        chest: [-0.08, -0.15, -0.1],
        uArmL: [0.28, -0.38, 0.78],
        fArmL: [-0.18, 0.82, 0.52],
        uArmR: [-0.25, -0.5, 0.62],
        fArmR: [-0.15, 0.75, 0.62],
        thighL: [0.12, -0.95, 0.15],
        calfL: [0.08, -0.98, -0.1],
        thighR: [-0.72, 0.32, 0.62],
        calfR: [-0.3, -0.68, -0.65],
        fistL: 0.96,
        fistR: 0.96,
      },
      {
        t: 0.24,
        rootDropY: -0.04,
        pelvis: [-0.14, 0.68, 0.28],
        spine: [-0.14, -0.22, -0.22],
        chest: [-0.1, -0.24, -0.2],
        head: [0.06, -0.12, 0.12],
        uArmL: [0.42, -0.45, 0.68],
        fArmL: [-0.16, 0.84, 0.5],
        uArmR: [-0.45, -0.42, 0.45],
        fArmR: [-0.1, 0.72, 0.65],
        thighL: [0.12, -0.95, 0.15],
        calfL: [0.08, -0.98, -0.1],
        thighR: [-0.26, 0.36, 0.89],
        calfR: [-0.06, 0.28, 0.95],
        fistL: 0.96,
        fistR: 0.96,
      },
      stancePose(0.52, 0),
    ], restBones),
  );

  // 9. Low Sweep
  map.set(
    'lowSweep',
    buildClip('lowSweep', 0.52, [
      stancePose(0, 0),
      {
        t: 0.16,
        rootDropY: -0.42,
        pelvis: [0.22, 0.65, 0.18],
        spine: [0.22, -0.2, -0.12],
        chest: [0.18, -0.25, -0.1],
        uArmL: [0.35, -0.78, 0.35],
        fArmL: [0.22, -0.82, 0.35],
        uArmR: [-0.28, -0.35, 0.76],
        fArmR: [0.12, 0.78, 0.58],
        thighL: [0.18, -0.28, 0.88],
        calfL: [0.1, -0.85, -0.5],
        thighR: [-0.35, -0.35, 0.85],
        calfR: [-0.15, -0.2, 0.96],
        fistL: 0.3,
        fistR: 0.96,
      },
      {
        t: 0.28,
        rootDropY: -0.44,
        pelvis: [0.2, 1.15, 0.18],
        spine: [0.24, -0.35, -0.12],
        chest: [0.18, -0.35, -0.1],
        uArmL: [0.4, -0.78, 0.2],
        fArmL: [0.28, -0.85, 0.28],
        uArmR: [-0.3, -0.3, 0.8],
        fArmR: [0.15, 0.78, 0.58],
        thighL: [0.2, -0.3, 0.86],
        calfL: [0.1, -0.86, -0.48],
        thighR: [0.24, -0.24, 0.93],
        calfR: [0.2, -0.12, 0.97],
        fistL: 0.3,
        fistR: 0.96,
      },
      stancePose(0.52, 0),
    ], restBones),
  );

  // 10. 360 Spinning Heel Kick
  map.set(
    'spinningKick',
    buildClip('spinningKick', 0.62, [
      stancePose(0, 0),
      {
        t: 0.15,
        rootDropY: -0.05,
        rootYaw: Math.PI * 0.65,
        pelvis: [-0.08, 0, 0],
        spine: [0.05, 0.2, 0],
        chest: [0.05, 0.25, 0],
        uArmL: [0.35, -0.4, 0.7],
        fArmL: [-0.15, 0.85, 0.45],
        uArmR: [-0.35, -0.4, 0.7],
        fArmR: [0.15, 0.85, 0.45],
        thighL: [0.1, -0.96, 0.14],
        calfL: [0.06, -0.98, -0.1],
        thighR: [-0.25, -0.75, 0.55],
        calfR: [-0.15, -0.82, -0.52],
        fistL: 0.98,
        fistR: 0.98,
      },
      {
        t: 0.32,
        rootDropY: -0.05,
        rootYaw: Math.PI * 1.45,
        pelvis: [-0.15, 0, 0.25],
        spine: [-0.16, 0, -0.2],
        chest: [-0.16, 0, -0.2],
        uArmL: [0.48, -0.45, 0.45],
        fArmL: [0.2, 0.72, 0.65],
        uArmR: [-0.48, -0.45, 0.45],
        fArmR: [-0.2, 0.72, 0.65],
        thighL: [0.1, -0.96, 0.12],
        calfL: [0.06, -0.98, -0.08],
        thighR: [-0.08, 0.28, -0.95],
        calfR: [-0.05, 0.22, -0.97],
        fistL: 0.98,
        fistR: 0.98,
      },
      {
        ...stancePose(0.62, 0),
        rootYaw: Math.PI * 2,
      },
    ], restBones),
  );

  // 11. Spinning Lariat (powerCrush)
  map.set(
    'lariat',
    buildClip('lariat', 0.58, [
      stancePose(0, 0),
      {
        t: 0.14,
        rootDropY: -0.12,
        rootYaw: -0.55,
        pelvis: [0.1, -0.4, 0],
        spine: [0.14, -0.3, 0],
        chest: [0.14, -0.35, 0],
        uArmL: [0.35, -0.3, 0.78],
        fArmL: [-0.15, 0.8, 0.55],
        uArmR: [-0.95, 0.1, -0.28],
        fArmR: [-0.96, 0.15, 0.2],
        thighL: [0.22, -0.78, 0.56],
        calfL: [0.1, -0.94, -0.3],
        thighR: [-0.24, -0.82, -0.45],
        calfR: [-0.12, -0.86, -0.5],
        fistL: 0.98,
        fistR: 1,
      },
      {
        t: 0.28,
        rootDropY: -0.1,
        rootYaw: 0.68,
        pelvis: [0.1, 0.4, 0],
        spine: [0.14, 0.35, 0],
        chest: [0.14, 0.4, 0],
        uArmL: [0.45, -0.45, 0.55],
        fArmL: [0.1, 0.75, 0.65],
        uArmR: [0.15, 0.08, 0.98],
        fArmR: [0.42, 0.08, 0.9],
        thighL: [0.22, -0.78, 0.58],
        calfL: [0.1, -0.94, -0.3],
        thighR: [-0.24, -0.8, -0.48],
        calfR: [-0.12, -0.85, -0.5],
        fistL: 0.98,
        fistR: 1,
      },
      stancePose(0.58, 0),
    ], restBones),
  );

  // 12. Counter Parry
  map.set(
    'counterParry',
    buildClip('counterParry', 0.48, [
      stancePose(0, 0),
      {
        t: 0.1,
        rootDropY: -0.09,
        pelvis: [0.06, -0.25, 0],
        spine: [0.08, 0.25, 0],
        chest: [0.08, 0.3, 0],
        uArmL: [0.38, 0.2, 0.88],
        fArmL: [-0.28, 0.78, 0.55],
        uArmR: [-0.22, -0.45, 0.25],
        fArmR: [-0.15, 0.62, 0.75],
        thighL: [0.22, -0.8, 0.54],
        calfL: [0.08, -0.96, -0.26],
        thighR: [-0.24, -0.82, -0.44],
        calfR: [-0.14, -0.86, -0.48],
        fistL: 0.15,
        fistR: 1,
      },
      {
        t: 0.22,
        rootDropY: -0.1,
        pelvis: [0.08, 0.32, 0],
        spine: [0.12, 0.28, 0],
        chest: [0.12, 0.3, 0],
        uArmL: [0.32, -0.58, 0.45],
        fArmL: [-0.12, 0.82, 0.55],
        uArmR: [-0.04, 0.12, 0.99],
        fArmR: [0.02, 0.1, 0.99],
        thighL: [0.24, -0.78, 0.58],
        calfL: [0.08, -0.95, -0.28],
        thighR: [-0.22, -0.8, -0.48],
        calfR: [-0.14, -0.84, -0.52],
        fistL: 0.25,
        fistR: 1,
      },
      stancePose(0.48, 0),
    ], restBones),
  );

  // 13. Finisher Burst
  map.set(
    'finisherBurst',
    buildClip('finisherBurst', 0.72, [
      stancePose(0, 0),
      {
        t: 0.18,
        rootDropY: -0.24,
        pelvis: [0.18, -0.72, 0],
        spine: [0.22, -0.25, 0],
        chest: [0.22, -0.32, 0],
        uArmL: [0.24, -0.28, 0.86],
        fArmL: [-0.14, 0.86, 0.45],
        uArmR: [-0.46, -0.78, -0.35],
        fArmR: [-0.1, 0.25, 0.92],
        thighL: [0.26, -0.64, 0.72],
        calfL: [0.12, -0.88, -0.44],
        thighR: [-0.26, -0.7, -0.56],
        calfR: [-0.16, -0.76, -0.6],
        fistL: 1,
        fistR: 1,
      },
      {
        t: 0.34,
        rootDropY: 0.04,
        pelvis: [-0.06, 0.55, 0],
        spine: [0.06, 0.36, 0],
        chest: [0.08, 0.38, 0],
        uArmL: [0.46, -0.58, 0.45],
        fArmL: [0.1, 0.78, 0.58],
        uArmR: [-0.02, 0.24, 0.96],
        fArmR: [0.02, 0.32, 0.94],
        thighL: [0.18, -0.86, 0.46],
        calfL: [0.08, -0.98, -0.15],
        thighR: [-0.2, -0.86, -0.4],
        calfR: [-0.1, -0.92, -0.36],
        fistL: 1,
        fistR: 1,
      },
      stancePose(0.72, 0),
    ], restBones),
  );

  // 14. Flying Jump Kick
  map.set(
    'jumpKick',
    buildClip('jumpKick', 0.48, [
      {
        t: 0,
        rootDropY: 0.02,
        pelvis: [-0.1, 0.2, 0.15],
        spine: [-0.08, 0.15, -0.1],
        chest: [-0.08, 0.18, -0.1],
        uArmL: [0.4, -0.35, 0.75],
        fArmL: [-0.15, 0.85, 0.48],
        uArmR: [-0.4, -0.35, 0.75],
        fArmR: [0.15, 0.85, 0.48],
        thighL: [0.18, -0.3, 0.88],
        calfL: [0.1, -0.82, -0.54],
        thighR: [-0.2, 0.25, 0.94],
        calfR: [-0.1, 0.12, 0.98],
        fistL: 0.98,
        fistR: 0.98,
      },
      {
        t: 0.24,
        rootDropY: 0.02,
        pelvis: [-0.14, 0.35, 0.2],
        spine: [-0.1, 0.12, -0.12],
        chest: [-0.1, 0.12, -0.12],
        uArmL: [0.48, -0.45, 0.65],
        fArmL: [-0.15, 0.85, 0.48],
        uArmR: [-0.45, -0.45, 0.65],
        fArmR: [0.15, 0.85, 0.48],
        thighL: [0.18, -0.25, 0.92],
        calfL: [0.1, -0.78, -0.58],
        thighR: [-0.14, 0.28, 0.95],
        calfR: [-0.08, 0.18, 0.98],
        fistL: 0.98,
        fistR: 0.98,
      },
      stancePose(0.48, 0),
    ], restBones),
  );

  // 15. Throw Clinch
  map.set(
    'throwStart',
    buildClip('throwStart', 0.45, [
      stancePose(0, 0),
      {
        t: 0.14,
        rootDropY: -0.09,
        pelvis: [0.1, 0.05, 0],
        spine: [0.16, 0, 0],
        chest: [0.16, 0, 0],
        uArmL: [0.18, 0.08, 0.96],
        fArmL: [-0.12, 0.15, 0.98],
        uArmR: [-0.18, 0.08, 0.96],
        fArmR: [0.12, 0.15, 0.98],
        thighL: [0.22, -0.8, 0.54],
        calfL: [0.08, -0.96, -0.26],
        thighR: [-0.22, -0.82, -0.44],
        calfR: [-0.12, -0.88, -0.44],
        fistL: 0.35,
        fistR: 0.35,
      },
      {
        t: 0.28,
        rootDropY: -0.14,
        pelvis: [0.12, -0.65, 0],
        spine: [-0.12, -0.35, 0],
        chest: [-0.14, -0.35, 0],
        uArmL: [0.35, 0.65, 0.45],
        fArmL: [0.1, 0.8, 0.55],
        uArmR: [-0.15, 0.72, 0.45],
        fArmR: [0.05, 0.8, 0.55],
        thighL: [0.22, -0.76, 0.6],
        calfL: [0.1, -0.94, -0.32],
        thighR: [-0.24, -0.78, -0.52],
        calfR: [-0.14, -0.82, -0.54],
        fistL: 0.95,
        fistR: 0.95,
      },
      stancePose(0.45, 0),
    ], restBones),
  );

  // 16. Hitstun, Juggled, Thrown
  map.set(
    'hitstun',
    buildClip('hitstun', 0.34, [
      {
        t: 0,
        rootDropY: -0.06,
        pelvis: [-0.16, -0.22, 0],
        spine: [-0.22, -0.1, 0],
        chest: [-0.24, -0.1, 0],
        head: [-0.34, 0.14, 0],
        uArmL: [0.52, -0.35, 0.58],
        fArmL: [0.25, 0.65, 0.68],
        uArmR: [-0.52, -0.35, 0.58],
        fArmR: [-0.25, 0.65, 0.68],
        thighL: [0.2, -0.86, 0.45],
        calfL: [0.08, -0.96, -0.26],
        thighR: [-0.2, -0.86, -0.45],
        calfR: [-0.1, -0.88, -0.44],
        fistL: 0.3,
        fistR: 0.3,
      },
      stancePose(0.34, 0),
    ], restBones),
  );

  map.set(
    'juggled',
    buildClip('juggled', 0.4, [
      {
        t: 0,
        rootDropY: 0,
        rootPitch: -0.55,
        pelvis: [-0.2, 0, 0],
        spine: [-0.25, 0, 0],
        chest: [-0.22, 0, 0],
        head: [-0.25, 0, 0],
        uArmL: [0.68, 0.3, 0.35],
        fArmL: [0.45, 0.72, 0.3],
        uArmR: [-0.68, 0.3, 0.35],
        fArmR: [-0.45, 0.72, 0.3],
        thighL: [0.2, -0.45, 0.85],
        calfL: [0.1, -0.88, -0.45],
        thighR: [-0.2, -0.6, 0.76],
        calfR: [-0.1, -0.92, -0.35],
        fistL: 0.25,
        fistR: 0.25,
      },
      {
        t: 0.4,
        rootDropY: 0,
        rootPitch: -0.55,
        pelvis: [-0.2, 0, 0],
        spine: [-0.25, 0, 0],
        chest: [-0.22, 0, 0],
        head: [-0.25, 0, 0],
        uArmL: [0.68, 0.3, 0.35],
        fArmL: [0.45, 0.72, 0.3],
        uArmR: [-0.68, 0.3, 0.35],
        fArmR: [-0.45, 0.72, 0.3],
        thighL: [0.2, -0.45, 0.85],
        calfL: [0.1, -0.88, -0.45],
        thighR: [-0.2, -0.6, 0.76],
        calfR: [-0.1, -0.92, -0.35],
        fistL: 0.25,
        fistR: 0.25,
      },
    ], restBones),
  );

  map.set(
    'thrown',
    buildClip('thrown', 0.55, [
      {
        t: 0,
        rootDropY: 0.1,
        rootPitch: -0.45,
        pelvis: [-0.15, 0, 0],
        spine: [-0.2, 0, 0],
        uArmL: [0.7, 0.4, 0.2],
        fArmL: [0.4, 0.8, 0.2],
        uArmR: [-0.7, 0.4, 0.2],
        fArmR: [-0.4, 0.8, 0.2],
        thighL: [0.15, -0.35, 0.9],
        calfL: [0.05, -0.9, -0.4],
        thighR: [-0.15, -0.45, 0.86],
        calfR: [-0.05, -0.9, -0.4],
        fistL: 0.2,
        fistR: 0.2,
      },
      {
        t: 0.55,
        rootDropY: 0.14,
        rootPitch: -1.48,
        pelvis: [0, 0, 0],
        spine: [0.08, 0, 0],
        uArmL: [0.75, -0.6, 0],
        fArmL: [0.75, -0.5, 0.2],
        uArmR: [-0.75, -0.6, 0],
        fArmR: [-0.75, -0.5, 0.2],
        thighL: [0.12, -0.98, 0.12],
        calfL: [0.08, -0.98, -0.12],
        thighR: [-0.12, -0.98, 0.12],
        calfR: [-0.08, -0.98, -0.12],
        fistL: 0.2,
        fistR: 0.2,
      },
    ], restBones),
  );

  // 17. Knockdown (collapse flat onto back on mat!)
  map.set(
    'knockdown',
    buildClip('knockdown', 1.0, [
      {
        t: 0,
        rootDropY: -0.05,
        rootPitch: -0.25,
        pelvis: [-0.2, 0, 0],
        spine: [-0.25, 0, 0],
        head: [-0.25, 0, 0],
        uArmL: [0.65, -0.2, 0.55],
        fArmL: [0.4, 0.4, 0.7],
        uArmR: [-0.65, -0.2, 0.55],
        fArmR: [-0.4, 0.4, 0.7],
        thighL: [0.18, -0.82, 0.5],
        calfL: [0.1, -0.95, -0.28],
        thighR: [-0.18, -0.82, 0.4],
        calfR: [-0.1, -0.95, -0.28],
        fistL: 0.2,
        fistR: 0.2,
      },
      {
        t: 0.42,
        rootDropY: 0.14,
        rootPitch: -1.5,
        pelvis: [0.06, 0, 0],
        spine: [0.08, 0, 0],
        chest: [0.05, 0, 0],
        head: [0.12, 0.2, 0],
        uArmL: [0.76, -0.58, 0.12],
        fArmL: [0.68, -0.52, 0.35],
        uArmR: [-0.76, -0.58, 0.12],
        fArmR: [-0.68, -0.52, 0.35],
        thighL: [0.14, -0.98, 0.08],
        calfL: [0.1, -0.98, -0.1],
        thighR: [-0.14, -0.98, 0.08],
        calfR: [-0.1, -0.98, -0.1],
        fistL: 0.15,
        fistR: 0.15,
      },
      {
        t: 1.0,
        rootDropY: 0.14,
        rootPitch: -1.5,
        pelvis: [0.06, 0, 0],
        spine: [0.08, 0, 0],
        chest: [0.05, 0, 0],
        head: [0.12, 0.2, 0],
        uArmL: [0.76, -0.58, 0.12],
        fArmL: [0.68, -0.52, 0.35],
        uArmR: [-0.76, -0.58, 0.12],
        fArmR: [-0.68, -0.52, 0.35],
        thighL: [0.14, -0.98, 0.08],
        calfL: [0.1, -0.98, -0.1],
        thighR: [-0.14, -0.98, 0.08],
        calfR: [-0.1, -0.98, -0.1],
        fistL: 0.15,
        fistR: 0.15,
      },
    ], restBones),
  );

  // 18. Intro Salute & Victory Fist Pump
  map.set(
    'intro',
    buildClip('intro', 1.45, [
      {
        t: 0,
        rootDropY: -0.02,
        pelvis: [0, 0, 0],
        spine: [0.04, 0, 0],
        chest: [0.04, 0, 0],
        head: [0.06, 0, 0],
        uArmL: [0.22, -0.52, 0.72],
        fArmL: [-0.52, 0.62, 0.58],
        uArmR: [-0.22, -0.52, 0.72],
        fArmR: [0.52, 0.62, 0.58],
        thighL: [0.12, -0.97, 0.12],
        calfL: [0.06, -0.98, -0.12],
        thighR: [-0.12, -0.97, -0.12],
        calfR: [-0.06, -0.98, -0.12],
        fistL: 0.1,
        fistR: 1,
      },
      {
        t: 0.75,
        rootDropY: -0.04,
        pelvis: [0.04, -0.2, 0],
        spine: [0.14, 0, 0],
        chest: [0.12, 0, 0],
        head: [0.16, 0, 0],
        uArmL: [0.26, -0.42, 0.78],
        fArmL: [-0.5, 0.64, 0.58],
        uArmR: [-0.26, -0.42, 0.78],
        fArmR: [0.5, 0.64, 0.58],
        thighL: [0.16, -0.94, 0.2],
        calfL: [0.06, -0.98, -0.14],
        thighR: [-0.16, -0.94, -0.2],
        calfR: [-0.06, -0.98, -0.14],
        fistL: 0.1,
        fistR: 1,
      },
      stancePose(1.45, 0),
    ], restBones),
  );

  map.set(
    'victory',
    buildClip('victory', 1.6, [
      stancePose(0, 0),
      {
        t: 0.45,
        rootDropY: -0.01,
        pelvis: [-0.04, -0.15, 0],
        spine: [-0.06, 0, 0],
        chest: [-0.08, 0, 0],
        head: [-0.12, 0, 0],
        uArmL: [0.42, -0.78, 0.25],
        fArmL: [0.2, -0.58, 0.55],
        uArmR: [-0.18, 0.85, 0.35],
        fArmR: [-0.08, 0.96, 0.2],
        thighL: [0.16, -0.96, 0.14],
        calfL: [0.06, -0.98, -0.12],
        thighR: [-0.16, -0.96, -0.14],
        calfR: [-0.06, -0.98, -0.12],
        fistL: 0.75,
        fistR: 1,
      },
      {
        t: 1.6,
        rootDropY: -0.01,
        pelvis: [-0.04, -0.15, 0],
        spine: [-0.06, 0, 0],
        chest: [-0.08, 0, 0],
        head: [-0.12, 0, 0],
        uArmL: [0.42, -0.78, 0.25],
        fArmL: [0.2, -0.58, 0.55],
        uArmR: [-0.18, 0.85, 0.35],
        fArmR: [-0.08, 0.96, 0.2],
        thighL: [0.16, -0.96, 0.14],
        calfL: [0.06, -0.98, -0.12],
        thighR: [-0.16, -0.96, -0.14],
        calfR: [-0.06, -0.98, -0.12],
        fistL: 0.75,
        fistR: 1,
      },
    ], restBones),
  );

  cachedMartialClips = map;
  return map;
}

export function getCombatIdleKeyForStyle(style: CharacterStyle): MartialClipKey {
  if (style === 'taekwondo' || style === 'muaythai' || style === 'capoeira' || style === 'aerialStriker') {
    return 'combatIdle_kick';
  }
  if (style === 'kunoichi' || style === 'tangoPlaymaker') {
    return 'combatIdle_kunoichi';
  }
  if (style === 'dambeBrawler' || style === 'lucha' || style === 'paceBowler') {
    return 'combatIdle_boxing';
  }
  return 'combatIdle_karate';
}
