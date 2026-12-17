import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ArenaHandle, buildArena } from './arena';
import type { EquippedCosmetics } from './catalog';
import { StageCollectiblePool } from './collectibles';
import {
  FIGHTERS,
  FighterProfile,
  MoveDefinition,
  MoveId,
  STAGES,
  StageConfig,
  StageId,
  StageVisualOverride,
} from './fighters';
import { preloadCommonHumanAssets } from './humanAssets';
import { applyFighterPose, buildFighterRig, FighterRig, RigPoseState } from './models';
import { soundEngine } from './sound';
import type { FighterCombatModifiers, GraphicsQuality } from './storage';

const BASE_MAX_HP = 240;
const BASE_MAX_STAMINA = 100;

const DEFAULT_COMBAT_MODIFIERS: FighterCombatModifiers = {
  damageMult: 1,
  speedMult: 1,
  defenseMult: 1,
  maxHpBonus: 0,
  specialMult: 1,
  powerRating: 1000,
};

export type GameScreenMode = 'title' | 'select' | 'playing';
export type PlayMode =
  | 'story'
  | 'career'
  | 'tournament'
  | 'survival'
  | 'ranked'
  | 'custom'
  | 'training';
export type Difficulty = 'easy' | 'normal' | 'hard';
export type RoundPhase = 'intro' | 'fight' | 'ko' | 'roundEnd' | 'matchEnd';

export interface NetFighterState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  exhausted: boolean;
  rageMeter: number;
  roundsWon: number;
  guarding: boolean;
  moveId: MoveId | null;
  moveTimer: number;
}

export interface NetCombatFrame {
  roundNumber: number;
  timer: number;
  phase: RoundPhase;
  winnerSide: 0 | 1 | 2;
  bannerText: string;
  p1: NetFighterState;
  p2: NetFighterState;
}

export interface FighterHudSnapshot {
  id: string;
  name: string;
  title: string;
  styleLabel: string;
  hp: number;
  maxHp: number;
  trailHp: number;
  stamina: number;
  maxStamina: number;
  exhausted: boolean;
  roundsWon: number;
  comboCount: number;
  maxCombo: number;
  hitsLanded: number;
  lastMoveName: string;
  hitCallout: string;
  guarding: boolean;
  rageReady: boolean;
  finisherReady: boolean;
  rageMeter: number;
  accentColor: string;
}

export interface BattleHudSnapshot {
  roundNumber: number;
  timer: number;
  phase: RoundPhase;
  bannerText: string;
  bannerSubtext: string;
  winnerSide: 0 | 1 | 2;
  isMatchOver: boolean;
  paused: boolean;
  hitFlash: number;
  p1: FighterHudSnapshot;
  p2: FighterHudSnapshot;
  playMode: PlayMode;
  stageId: StageId;
  stageName: string;
  fps: number;
  qualityTier: 'low' | 'medium' | 'high';
  matchGoldCollected: number;
  matchGemsCollected: number;
  matchPointsCollected: number;
  matchXpCollected: number;
  matchItemsCollected: number;
  matchThrowsLanded: number;
  matchCountersLanded: number;
  matchFinishersLanded: number;
  pickupToast: string;
  survivalWave: number;
}

interface FighterRuntime {
  side: 1 | 2;
  profile: FighterProfile;
  cosmeticsKey: string;
  modifiers: FighterCombatModifiers;
  rig: FighterRig;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  trailHp: number;
  stamina: number;
  maxStamina: number;
  staminaExhausted: boolean;
  staminaRegenDelay: number;
  forwardHoldTime: number;
  sprinting: boolean;
  rageMeter: number;
  roundsWon: number;
  comboCount: number;
  maxCombo: number;
  hitsLanded: number;
  comboResetTimer: number;
  lastMoveName: string;
  hitCallout: string;
  activeMove: MoveDefinition | null;
  moveTimer: number;
  moveHitConnected: boolean;
  queuedAction: 'lp' | 'rp' | 'lk' | 'rk' | null;
  bufferedAction: 'lp' | 'rp' | 'lk' | 'rk' | 'launcher' | 'sweep' | 'throw' | 'counter' | 'rageSpecial' | null;
  bufferedActionTimer: number;
  hitstunTimer: number;
  blockstunTimer: number;
  knockdownTimer: number;
  thrownTimer: number;
  sidestepTimer: number;
  sidestepDir: -1 | 1;
  flashTimer: number;
  guarding: boolean;
  juggled: boolean;
  aiDecisionTimer: number;
  aiAction: 'idle' | 'approach' | 'retreat' | 'guard' | 'sidestep' | 'attack';
  aiComboStep: number;
}

interface SparkParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  active: boolean;
}

interface ShockwaveRing {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  maxScale: number;
  active: boolean;
}

interface SlashArcEffect {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  active: boolean;
}

const STAGE_LIGHTING: Record<
  StageId,
  {
    hemiSky: number;
    hemiGround: number;
    keyColor: number;
    keyInt: number;
    rimColor: number;
    rimInt: number;
    exposure: number;
    bloomStrength: number;
  }
> = {
  temple: { hemiSky: 0x93c5fd, hemiGround: 0x291a16, keyColor: 0xffdfb8, keyInt: 2.45, rimColor: 0xf43f5e, rimInt: 1.75, exposure: 1.18, bloomStrength: 0.22 },
  rooftop: { hemiSky: 0x93c5fd, hemiGround: 0x1e293b, keyColor: 0xe2e8f0, keyInt: 2.35, rimColor: 0x38bdf8, rimInt: 1.85, exposure: 1.15, bloomStrength: 0.25 },
  arena: { hemiSky: 0xbae6fd, hemiGround: 0x0f172a, keyColor: 0xffffff, keyInt: 2.75, rimColor: 0x38bdf8, rimInt: 1.95, exposure: 1.22, bloomStrength: 0.26 },
  desert: { hemiSky: 0xfed7aa, hemiGround: 0x451a03, keyColor: 0xfff0d4, keyInt: 2.85, rimColor: 0xf97316, rimInt: 1.55, exposure: 1.24, bloomStrength: 0.2 },
  forest: { hemiSky: 0xa7f3d0, hemiGround: 0x064e3b, keyColor: 0xecfdf5, keyInt: 2.3, rimColor: 0x34d399, rimInt: 1.7, exposure: 1.16, bloomStrength: 0.2 },
  industrial: { hemiSky: 0xfdba74, hemiGround: 0x1c1917, keyColor: 0xffedd5, keyInt: 2.45, rimColor: 0xf97316, rimInt: 1.95, exposure: 1.18, bloomStrength: 0.28 },
  neoncity: { hemiSky: 0xc4b5fd, hemiGround: 0x090514, keyColor: 0xe0f2fe, keyInt: 2.15, rimColor: 0xe879f9, rimInt: 2.25, exposure: 1.22, bloomStrength: 0.36 },
  dojo: { hemiSky: 0xfde68a, hemiGround: 0x291509, keyColor: 0xfffbeb, keyInt: 2.5, rimColor: 0xf59e0b, rimInt: 1.65, exposure: 1.18, bloomStrength: 0.2 },
  cricketground: { hemiSky: 0xbfdbfe, hemiGround: 0x052e16, keyColor: 0xffffff, keyInt: 2.8, rimColor: 0x60a5fa, rimInt: 1.7, exposure: 1.24, bloomStrength: 0.22 },
  stadium: { hemiSky: 0xfef08a, hemiGround: 0x064e3b, keyColor: 0xffffff, keyInt: 2.85, rimColor: 0xfacc15, rimInt: 1.85, exposure: 1.25, bloomStrength: 0.24 },
  mountain: { hemiSky: 0xbae6fd, hemiGround: 0x1e293b, keyColor: 0xf8fafc, keyInt: 2.65, rimColor: 0x60a5fa, rimInt: 1.8, exposure: 1.2, bloomStrength: 0.22 },
  snow: { hemiSky: 0xe0f2fe, hemiGround: 0x334155, keyColor: 0xffffff, keyInt: 2.75, rimColor: 0x7dd3fc, rimInt: 1.9, exposure: 1.18, bloomStrength: 0.24 },
  underground: { hemiSky: 0xfde68a, hemiGround: 0x18181b, keyColor: 0xffedd5, keyInt: 2.35, rimColor: 0xf59e0b, rimInt: 1.95, exposure: 1.16, bloomStrength: 0.26 },
  futuristic: { hemiSky: 0xc4b5fd, hemiGround: 0x090514, keyColor: 0xe0f2fe, keyInt: 2.35, rimColor: 0xc084fc, rimInt: 2.3, exposure: 1.22, bloomStrength: 0.34 },
};

const ARENA_RADIUS = 8.4;
const GRAVITY = 23.5;

const _camTarget = new THREE.Vector3();
const _camPos = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _flashColor = new THREE.Color(0xffffff);
const _guardColor = new THREE.Color(0x38bdf8);
const _projVec = new THREE.Vector3();

const AttackMotionBlurShader = {
  uniforms: {
    tDiffuse: { value: null },
    blurAmount: { value: 0.0 },
    center: { value: new THREE.Vector2(0.5, 0.5) },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float blurAmount;
    uniform vec2 center;
    varying vec2 vUv;

    void main() {
      if (blurAmount <= 0.002) {
        gl_FragColor = texture2D(tDiffuse, vUv);
        return;
      }
      vec2 dir = vUv - center;
      vec4 sum = vec4(0.0);
      const float samples = 8.0;
      for (float i = 0.0; i < 8.0; i++) {
        float scale = 1.0 - blurAmount * (i / (samples - 1.0)) * 0.052;
        sum += texture2D(tDiffuse, center + dir * scale);
      }
      gl_FragColor = sum / samples;
    }
  `,
};

export class FightingGameEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private motionBlurPass: ShaderPass | null = null;
  private hemiLight!: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;
  private fillLight!: THREE.DirectionalLight;
  private impactFlashLight: THREE.PointLight;
  private isSoftwareGl: boolean;
  private arena: ArenaHandle | null = null;
  private collectibles: StageCollectiblePool;
  private currentStage: StageConfig = STAGES[0];
  private currentStageVisualKey = 'default';
  private currentStageVisualOverride?: StageVisualOverride;

  private p1!: FighterRuntime;
  private p2!: FighterRuntime;
  private sparks: SparkParticle[] = [];
  private sparkGeo: THREE.BufferGeometry;
  private shockwaves: ShockwaveRing[] = [];
  private shockwaveGeo: THREE.BufferGeometry;
  private slashArcs: SlashArcEffect[] = [];
  private slashArcGeo: THREE.BufferGeometry;

  private screenMode: GameScreenMode = 'title';
  private playMode: PlayMode = 'story';
  private difficulty: Difficulty = 'normal';
  private customVsCpu = true;
  private overrideTimerSeconds: number | null = null;
  private aiAggressionScale = 1.0;
  private matchSubtitle = '';
  private survivalWave = 1;
  private onlineRole: 'off' | 'host' | 'guest' = 'off';
  private onOnlineStateSync?: (frame: NetCombatFrame) => void;
  private onGuestInputSync?: (
    pkt: { type: 'move'; moveX: number; crouch: boolean; guard: boolean } | { type: 'action'; action: string },
  ) => void;
  private remoteMoveX = 0;
  private remoteCrouch = false;
  private remoteGuard = false;
  private guestMoveSentAt = 0;
  private netSyncAccum = 0;
  private paused = false;

  private roundNumber = 1;
  private roundTimer = 60;
  private phase: RoundPhase = 'intro';
  private phaseTimer = 0;
  private bannerText = 'ROUND 1';
  private bannerSubtext = 'GET READY';
  private winnerSide: 0 | 1 | 2 = 0;

  private hitstopTimer = 0;
  private slowMoTimer = 0;
  private slowMoScale = 0.24;
  private cameraShake = 0;
  private camZoomBoost = 0;
  private cinematicSweep = 0;
  private motionBlurStrength = 0;
  private targetFov = 42;
  private hitFlash = 0;
  private practiceHealTimer = 0;

  private matchGoldCollected = 0;
  private matchGemsCollected = 0;
  private matchPointsCollected = 0;
  private matchXpCollected = 0;
  private matchItemsCollected = 0;
  private matchThrowsLanded = 0;
  private matchCountersLanded = 0;
  private matchFinishersLanded = 0;
  private pickupToast = '';
  private pickupToastTimer = 0;

  private heldKeys = new Set<string>();
  private justPressedQueue: string[] = [];
  private touchMoveX = 0;
  private touchCrouch = false;
  private touchGuard = false;

  private qualityPreset: GraphicsQuality = 'auto';
  private resolvedQuality: 'low' | 'medium' | 'high' = 'high';
  private lowFpsStreak = 0;
  private useComposer = true;
  private targetFpsMode: '60' | '120' = '120';

  private frameId = 0;
  private lastTime = performance.now();
  private lastRenderTickMs = 0;
  private elapsed = 0;
  private fpsAccumTime = 0;
  private fpsFrames = 0;
  private currentFps = 60;
  private disposed = false;
  private hudEmitAccum = 0;
  private onHudUpdate: (snapshot: BattleHudSnapshot) => void;
  private onContextLost?: (lost: boolean) => void;

  constructor(
    container: HTMLElement,
    onHudUpdate: (snapshot: BattleHudSnapshot) => void,
    onContextLost?: (lost: boolean) => void,
  ) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.onContextLost = onContextLost;

    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.5),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight,
    );

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(this.currentStage.fogColor);
    this.scene.fog = new THREE.FogExp2(this.currentStage.fogColor, 0.02);

    if (!this.isSoftwareGl) {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    }

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 160);
    this.camera.position.set(0, 2.5, 8.2);

    this.hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x1e1b2e, 0.85);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffeedd, 2.5);
    this.keyLight.position.set(5.5, 11.5, 6.5);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 28;
    this.keyLight.shadow.camera.left = -8;
    this.keyLight.shadow.camera.right = 8;
    this.keyLight.shadow.camera.top = 7;
    this.keyLight.shadow.camera.bottom = -7;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x60a5fa, 1.55);
    this.rimLight.position.set(-4.5, 6.5, -8.5);
    this.scene.add(this.rimLight);

    this.fillLight = new THREE.DirectionalLight(0xdbeafe, 0.72);
    this.fillLight.position.set(-5.8, 3.6, 5.4);
    this.scene.add(this.fillLight);

    this.impactFlashLight = new THREE.PointLight(0xfef08a, 0, 7.5, 1.6);
    this.scene.add(this.impactFlashLight);

    this.sparkGeo = new THREE.OctahedronGeometry(0.115, 0);
    for (let i = 0; i < 32; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 1,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.sparkGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.sparks.push({
        mesh,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.3,
        active: false,
      });
    }

    this.shockwaveGeo = new THREE.RingGeometry(0.28, 0.42, 16);
    for (let i = 0; i < 6; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.shockwaveGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.shockwaves.push({
        mesh,
        life: 0,
        maxLife: 0.25,
        maxScale: 2.5,
        active: false,
      });
    }

    this.slashArcGeo = new THREE.TorusGeometry(0.88, 0.042, 6, 16, Math.PI * 0.85);
    for (let i = 0; i < 6; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.slashArcGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.slashArcs.push({
        mesh,
        life: 0,
        maxLife: 0.2,
        active: false,
      });
    }

    this.collectibles = new StageCollectiblePool(this.scene);

    preloadCommonHumanAssets();
    this.p1 = this.createFighterRuntime(1, FIGHTERS[0], -2.1, {});
    this.p2 = this.createFighterRuntime(2, FIGHTERS[1], 2.1, {});
    this.scene.add(this.p1.rig.root);
    this.scene.add(this.p2.rig.root);
    this.setStage(STAGES[0].id);

    if (!this.isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      this.composer.setSize(w, h);
      const renderPass = new RenderPass(this.scene, this.camera);
      this.bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.22, 0.35, 0.92);
      this.motionBlurPass = new ShaderPass(AttackMotionBlurShader);
      const outputPass = new OutputPass();
      this.composer.addPass(renderPass);
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(this.motionBlurPass);
      this.composer.addPass(outputPass);
      this.renderer.compile(this.scene, this.camera);
    }

    this.setGraphicsQuality('auto');

    this.bindEvents();
    this.emitHud();
    this.startLoop();
  }

  private resolveQualityTier(preset: GraphicsQuality): 'low' | 'medium' | 'high' {
    if (this.isSoftwareGl) return 'low';
    if (preset !== 'auto') return preset;
    const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
    const mem =
      typeof navigator !== 'undefined'
        ? ((navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 4)
        : 4;
    const isCoarsePointer =
      typeof window !== 'undefined' &&
      window.matchMedia('(pointer: coarse)').matches;
    if (cores <= 4 || mem <= 4) return 'low';
    if (isCoarsePointer) return 'medium';
    return 'high';
  }

  private applyResolvedQualityTier(tier: 'low' | 'medium' | 'high') {
    this.resolvedQuality = tier;

    const baseDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const dpr =
      tier === 'low'
        ? 1
        : tier === 'medium'
          ? Math.min(baseDpr, 1.2)
          : Math.min(baseDpr, 1.5);

    this.renderer.setPixelRatio(dpr);
    const shadowsOn = !this.isSoftwareGl && tier !== 'low';
    this.renderer.shadowMap.enabled = shadowsOn;
    this.keyLight.castShadow = shadowsOn;
    const desiredShadowSize = tier === 'high' ? 1024 : 512;
    if (shadowsOn && this.keyLight.shadow.mapSize.x !== desiredShadowSize) {
      this.keyLight.shadow.mapSize.set(desiredShadowSize, desiredShadowSize);
      this.keyLight.shadow.map?.dispose();
      this.keyLight.shadow.map = null;
    }

    this.useComposer = !this.isSoftwareGl && tier === 'high' && this.composer !== null;
    this.arena?.setReflectionsEnabled(!this.isSoftwareGl && tier === 'high');

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
    if (this.composer && this.useComposer) {
      this.composer.setPixelRatio(dpr);
      this.composer.setSize(w, h);
      this.bloomPass?.resolution.set(w, h);
    }
    this.emitHud();
  }

  public setGraphicsQuality(preset: GraphicsQuality) {
    this.qualityPreset = preset;
    this.lowFpsStreak = 0;
    const tier = this.resolveQualityTier(preset);
    this.applyResolvedQualityTier(tier);
  }

  public setTouchMoveState(moveX: number, crouch: boolean, guard: boolean) {
    this.touchMoveX = THREE.MathUtils.clamp(moveX, -1, 1);
    this.touchCrouch = crouch;
    this.touchGuard = guard;
  }

  public triggerTouchSidestep(dir: -1 | 1) {
    if (this.screenMode !== 'playing' || this.phase !== 'fight' || this.paused) return;
    const f = this.p1;
    const canAct =
      f.hitstunTimer <= 0 &&
      f.blockstunTimer <= 0 &&
      f.knockdownTimer <= 0 &&
      f.thrownTimer <= 0 &&
      !f.juggled;
    if (canAct && !f.activeMove && f.y <= 0.02 && f.sidestepTimer <= 0 && f.stamina >= 10) {
      f.sidestepTimer = 0.24;
      f.sidestepDir = dir;
      this.consumeStamina(f, 14);
      soundEngine.playSidestep();
      this.spawnSparks(f.x, 0.12, f.z, 0x94a3b8, 5);
    }
  }

  private createFighterRuntime(
    side: 1 | 2,
    profile: FighterProfile,
    startX: number,
    cosmetics: EquippedCosmetics,
    modifiers: FighterCombatModifiers = DEFAULT_COMBAT_MODIFIERS,
  ): FighterRuntime {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const rig = buildFighterRig(profile, side === 2, maxAniso, cosmetics);
    rig.root.position.set(startX, 0, 0);
    const facing: 1 | -1 = side === 1 ? 1 : -1;
    rig.root.rotation.y = facing === 1 ? Math.PI / 2 : -Math.PI / 2;
    const maxHp = BASE_MAX_HP + modifiers.maxHpBonus * 2;
    const maxStamina = BASE_MAX_STAMINA;

    return {
      side,
      profile,
      cosmeticsKey: JSON.stringify(cosmetics),
      modifiers,
      rig,
      x: startX,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      facing,
      hp: maxHp,
      maxHp,
      trailHp: maxHp,
      stamina: maxStamina,
      maxStamina,
      staminaExhausted: false,
      staminaRegenDelay: 0,
      forwardHoldTime: 0,
      sprinting: false,
      rageMeter: 0,
      roundsWon: 0,
      comboCount: 0,
      maxCombo: 0,
      hitsLanded: 0,
      comboResetTimer: 0,
      lastMoveName: '',
      hitCallout: '',
      activeMove: null,
      moveTimer: 0,
      moveHitConnected: false,
      queuedAction: null,
      bufferedAction: null,
      bufferedActionTimer: 0,
      hitstunTimer: 0,
      blockstunTimer: 0,
      knockdownTimer: 0,
      thrownTimer: 0,
      sidestepTimer: 0,
      sidestepDir: 1,
      flashTimer: 0,
      guarding: false,
      juggled: false,
      aiDecisionTimer: 0.25,
      aiAction: 'idle',
      aiComboStep: 0,
    };
  }

  public setFighters(
    p1Id: string,
    p2Id: string,
    p1Cosmetics: EquippedCosmetics = {},
    p2Cosmetics: EquippedCosmetics = {},
    p1Modifiers: FighterCombatModifiers = DEFAULT_COMBAT_MODIFIERS,
    p2Modifiers: FighterCombatModifiers = DEFAULT_COMBAT_MODIFIERS,
  ) {
    const prof1 = FIGHTERS.find((f) => f.id === p1Id) || FIGHTERS[0];
    const prof2 = FIGHTERS.find((f) => f.id === p2Id) || FIGHTERS[1];
    const k1 = JSON.stringify(p1Cosmetics);
    const k2 = JSON.stringify(p2Cosmetics);

    if (this.p1.profile.id !== prof1.id || this.p1.cosmeticsKey !== k1) {
      this.scene.remove(this.p1.rig.root);
      this.p1.rig.dispose();
      this.p1 = this.createFighterRuntime(1, prof1, -2.0, p1Cosmetics, p1Modifiers);
      this.scene.add(this.p1.rig.root);
    } else {
      this.p1.modifiers = p1Modifiers;
      this.p1.maxHp = BASE_MAX_HP + p1Modifiers.maxHpBonus * 2;
      this.p1.hp = Math.min(this.p1.hp, this.p1.maxHp);
      this.p1.trailHp = this.p1.hp;
    }

    if (this.p2.profile.id !== prof2.id || this.p2.cosmeticsKey !== k2) {
      this.scene.remove(this.p2.rig.root);
      this.p2.rig.dispose();
      this.p2 = this.createFighterRuntime(2, prof2, 2.0, p2Cosmetics, p2Modifiers);
      this.scene.add(this.p2.rig.root);
    } else {
      this.p2.modifiers = p2Modifiers;
      this.p2.maxHp = BASE_MAX_HP + p2Modifiers.maxHpBonus * 2;
      this.p2.hp = Math.min(this.p2.hp, this.p2.maxHp);
      this.p2.trailHp = this.p2.hp;
    }
    this.emitHud();
  }

  public setStage(stageId: StageId, visualOverride?: StageVisualOverride) {
    const stage = STAGES.find((s) => s.id === stageId) || STAGES[0];
    const nextVisualKey = visualOverride ? `${stage.id}:${visualOverride.moodLabel}` : stage.id;
    if (this.arena && this.currentVisualKeyMatch(nextVisualKey)) return;
    this.currentStage = stage;
    this.currentStageVisualKey = nextVisualKey;
    this.currentStageVisualOverride = visualOverride;
    if (this.arena) {
      this.scene.remove(this.arena.group);
      this.arena.dispose();
    }
    const fogHex = visualOverride?.fogColor ?? stage.fogColor;
    this.scene.background = new THREE.Color(fogHex);
    this.scene.fog = new THREE.FogExp2(fogHex, 0.018);

    const lightProfile = STAGE_LIGHTING[stage.id];
    this.hemiLight.color.setHex(lightProfile.hemiSky);
    this.hemiLight.groundColor.setHex(lightProfile.hemiGround);
    this.keyLight.color.setHex(visualOverride?.keyColor ?? lightProfile.keyColor);
    this.keyLight.intensity = lightProfile.keyInt;
    this.rimLight.color.setHex(visualOverride?.rimColor ?? lightProfile.rimColor);
    this.rimLight.intensity = lightProfile.rimInt;
    this.fillLight.color.setHex(lightProfile.hemiSky);
    this.renderer.toneMappingExposure = visualOverride?.exposure ?? lightProfile.exposure;
    if (this.bloomPass) {
      this.bloomPass.strength = lightProfile.bloomStrength;
    }

    this.arena = buildArena(
      stage,
      this.renderer.capabilities.getMaxAnisotropy(),
      this.isSoftwareGl,
      visualOverride,
    );
    this.arena.setReflectionsEnabled(!this.isSoftwareGl && this.resolvedQuality === 'high');
    this.scene.add(this.arena.group);
    this.emitHud();
  }

  private currentVisualKeyMatch(nextKey: string): boolean {
    return this.currentStageVisualKey === nextKey;
  }

  public setScreenMode(mode: GameScreenMode) {
    this.screenMode = mode;
    if (mode === 'title' || mode === 'select') {
      this.paused = false;
      this.collectibles.clearAll();
      this.resetFighterForRound(this.p1, -1.85);
      this.resetFighterForRound(this.p2, 1.85);
    }
    this.emitHud();
  }

  public setTargetFpsMode(mode: '60' | '120') {
    this.targetFpsMode = mode;
  }

  public startMatch(
    playMode: PlayMode,
    difficulty: Difficulty,
    p1Id: string,
    p2Id: string,
    stageId: StageId,
    rageStartBoost = false,
    p1Cosmetics: EquippedCosmetics = {},
    p2Cosmetics: EquippedCosmetics = {},
    p1Modifiers: FighterCombatModifiers = DEFAULT_COMBAT_MODIFIERS,
    p2Modifiers: FighterCombatModifiers = DEFAULT_COMBAT_MODIFIERS,
    matchOpts?: {
      customVsCpu?: boolean;
      overrideTimerSeconds?: number;
      aiAggressionScale?: number;
      matchSubtitle?: string;
      survivalWave?: number;
      stageVisualOverride?: StageVisualOverride;
      onlineRole?: 'off' | 'host' | 'guest';
      onOnlineStateSync?: (frame: NetCombatFrame) => void;
      onGuestInputSync?: (
        pkt:
          | { type: 'move'; moveX: number; crouch: boolean; guard: boolean }
          | { type: 'action'; action: string },
      ) => void;
    },
  ) {
    this.playMode = playMode;
    this.difficulty = difficulty;
    this.customVsCpu = matchOpts?.customVsCpu ?? (playMode !== 'custom');
    this.overrideTimerSeconds = matchOpts?.overrideTimerSeconds ?? null;
    this.aiAggressionScale = matchOpts?.aiAggressionScale ?? 1.0;
    this.matchSubtitle = matchOpts?.matchSubtitle ?? '';
    this.survivalWave = matchOpts?.survivalWave ?? 1;
    this.onlineRole = matchOpts?.onlineRole ?? 'off';
    this.onOnlineStateSync = matchOpts?.onOnlineStateSync;
    this.onGuestInputSync = matchOpts?.onGuestInputSync;
    this.remoteMoveX = 0;
    this.remoteCrouch = false;
    this.remoteGuard = false;

    this.setStage(stageId, matchOpts?.stageVisualOverride);
    this.setFighters(p1Id, p2Id, p1Cosmetics, p2Cosmetics, p1Modifiers, p2Modifiers);
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.p1.maxCombo = 0;
    this.p2.maxCombo = 0;
    this.p1.hitsLanded = 0;
    this.p2.hitsLanded = 0;
    this.matchGoldCollected = 0;
    this.matchGemsCollected = 0;
    this.matchPointsCollected = 0;
    this.matchXpCollected = 0;
    this.matchItemsCollected = 0;
    this.matchThrowsLanded = 0;
    this.matchCountersLanded = 0;
    this.matchFinishersLanded = 0;
    this.pickupToast = '';
    this.pickupToastTimer = 0;
    this.roundNumber = 1;
    this.paused = false;
    this.screenMode = 'playing';
    this.startRound(1);
    if (rageStartBoost) {
      this.p1.rageMeter = 100;
    }
    soundEngine.unlock();
    soundEngine.playRoundStart();
  }

  public advanceSurvivalWave(
    nextOpponentId: string,
    nextStageId: StageId,
    nextWave: number,
    p1Modifiers: FighterCombatModifiers,
    p1Cosmetics: EquippedCosmetics,
  ) {
    this.survivalWave = nextWave;
    const savedHpPct = Math.min(1, Math.max(0.28, this.p1.hp / this.p1.maxHp + 0.25));
    const savedRage = this.p1.rageMeter;
    const oppMod: FighterCombatModifiers = {
      damageMult: 0.9 + nextWave * 0.05,
      speedMult: 0.96 + Math.min(0.25, nextWave * 0.015),
      defenseMult: Math.max(0.7, 1 - nextWave * 0.02),
      maxHpBonus: nextWave * 6,
      specialMult: 1 + nextWave * 0.03,
      powerRating: 1000 + nextWave * 45,
    };
    this.aiAggressionScale = Math.min(1.45, 0.85 + nextWave * 0.05);
    this.setStage(nextStageId);
    this.setFighters(this.p1.profile.id, nextOpponentId, p1Cosmetics, {}, p1Modifiers, oppMod);
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.startRound(nextWave);
    this.p1.hp = Math.round(this.p1.maxHp * savedHpPct);
    this.p1.trailHp = this.p1.hp;
    this.p1.rageMeter = savedRage;
    soundEngine.playRoundStart();
  }

  public setPaused(paused: boolean) {
    if (this.screenMode !== 'playing') return;
    this.paused = paused;
    this.heldKeys.clear();
    this.emitHud();
  }

  public exportNetState(): NetCombatFrame {
    const pack = (f: FighterRuntime): NetFighterState => ({
      x: Number(f.x.toFixed(3)),
      y: Number(f.y.toFixed(3)),
      z: Number(f.z.toFixed(3)),
      vx: Number(f.vx.toFixed(2)),
      vy: Number(f.vy.toFixed(2)),
      facing: f.facing,
      hp: Math.round(f.hp),
      maxHp: f.maxHp,
      stamina: Math.round(f.stamina),
      maxStamina: f.maxStamina,
      exhausted: f.staminaExhausted,
      rageMeter: Math.round(f.rageMeter),
      roundsWon: f.roundsWon,
      guarding: f.guarding,
      moveId: f.activeMove ? f.activeMove.id : null,
      moveTimer: Number(f.moveTimer.toFixed(3)),
    });
    return {
      roundNumber: this.roundNumber,
      timer: Math.ceil(this.roundTimer),
      phase: this.phase,
      winnerSide: this.winnerSide,
      bannerText: this.bannerText,
      p1: pack(this.p1),
      p2: pack(this.p2),
    };
  }

  public applyNetFrame(frame: NetCombatFrame) {
    if (this.onlineRole !== 'guest') return;
    this.roundNumber = frame.roundNumber;
    this.roundTimer = frame.timer;
    this.phase = frame.phase;
    this.winnerSide = frame.winnerSide;
    this.bannerText = frame.bannerText;
    const apply = (f: FighterRuntime, s: NetFighterState) => {
      f.x = s.x;
      f.y = s.y;
      f.z = s.z;
      f.vx = s.vx;
      f.vy = s.vy;
      f.facing = s.facing;
      f.hp = s.hp;
      f.maxHp = s.maxHp;
      f.stamina = s.stamina;
      f.maxStamina = s.maxStamina;
      f.staminaExhausted = s.exhausted;
      f.rageMeter = s.rageMeter;
      f.roundsWon = s.roundsWon;
      f.guarding = s.guarding;
      f.activeMove = s.moveId ? f.profile.moves[s.moveId] : null;
      f.moveTimer = s.moveTimer;
      f.rig.root.position.set(f.x, f.y, f.z);
      f.rig.root.rotation.y = f.facing === 1 ? Math.PI / 2 : -Math.PI / 2;
    };
    apply(this.p1, frame.p1);
    apply(this.p2, frame.p2);
    this.emitHud();
  }

  public applyRemoteMoveState(moveX: number, crouch: boolean, guard: boolean) {
    this.remoteMoveX = Math.max(-1, Math.min(1, moveX));
    this.remoteCrouch = crouch;
    this.remoteGuard = guard;
  }

  public triggerTouchAction(
    side: 1 | 2,
    action:
      | 'lp'
      | 'rp'
      | 'lk'
      | 'rk'
      | 'special'
      | 'launcher'
      | 'sweep'
      | 'jump'
      | 'throw'
      | 'counter'
      | 'finisher',
  ) {
    if (this.screenMode !== 'playing' || this.phase !== 'fight' || this.paused) return;
    if (this.onlineRole === 'guest' && side === 1 && this.onGuestInputSync) {
      this.onGuestInputSync({ type: 'action', action });
      return;
    }
    const f = side === 1 ? this.p1 : this.p2;
    const opp = side === 1 ? this.p2 : this.p1;
    if (action === 'jump') {
      if (f.y <= 0.02 && !f.activeMove && f.hitstunTimer <= 0 && f.knockdownTimer <= 0) {
        f.vy = f.profile.jumpForce;
      }
      return;
    }
    if (action === 'special') {
      this.tryStartAttack(f, opp, 'rageSpecial');
    } else if (action === 'counter') {
      this.tryStartAttack(f, opp, 'counter');
    } else if (action === 'finisher') {
      this.tryStartFinisher(f, opp);
    } else if (action === 'throw') {
      this.tryStartAttack(f, opp, 'throw');
    } else if (action === 'launcher') {
      this.tryStartAttack(f, opp, 'launcher');
    } else if (action === 'sweep') {
      this.tryStartAttack(f, opp, 'sweep');
    } else {
      this.handleAttackButton(f, opp, action);
    }
  }

  private startRound(roundNum: number) {
    this.roundNumber = roundNum;
    this.roundTimer = this.overrideTimerSeconds ?? (this.playMode === 'ranked' ? 99 : 60);
    this.phase = 'intro';
    this.phaseTimer = 1.45;
    this.bannerText =
      this.playMode === 'training'
        ? 'TRAINING LAB'
        : this.playMode === 'survival'
          ? `WAVE ${this.survivalWave}`
          : `ROUND ${roundNum}`;
    this.bannerSubtext =
      this.matchSubtitle ||
      (this.playMode === 'tournament'
        ? 'CHAMPIONSHIP TOURNAMENT'
        : this.playMode === 'ranked'
          ? 'FAIR-PLAY RANKED ARENA'
          : 'GET READY');
    this.winnerSide = 0;
    this.hitstopTimer = 0;
    this.slowMoTimer = 0;
    this.slowMoScale = 0.24;
    this.camZoomBoost = 0;
    this.cinematicSweep = 0;
    this.hitFlash = 0;
    this.collectibles.clearAll();
    this.resetFighterForRound(this.p1, -2.0);
    this.resetFighterForRound(this.p2, 2.0);
    this.emitHud();
  }

  private resetFighterForRound(f: FighterRuntime, startX: number) {
    f.x = startX;
    f.y = 0;
    f.z = 0;
    f.vx = 0;
    f.vy = 0;
    f.vz = 0;
    f.facing = f.side === 1 ? 1 : -1;
    f.hp = f.maxHp;
    f.trailHp = f.maxHp;
    f.stamina = f.maxStamina;
    f.staminaExhausted = false;
    f.staminaRegenDelay = 0;
    f.forwardHoldTime = 0;
    f.sprinting = false;
    f.rageMeter = 0;
    f.comboCount = 0;
    f.comboResetTimer = 0;
    f.lastMoveName = '';
    f.hitCallout = '';
    f.activeMove = null;
    f.moveTimer = 0;
    f.moveHitConnected = false;
    f.queuedAction = null;
    f.bufferedAction = null;
    f.bufferedActionTimer = 0;
    f.hitstunTimer = 0;
    f.blockstunTimer = 0;
    f.knockdownTimer = 0;
    f.thrownTimer = 0;
    f.sidestepTimer = 0;
    f.flashTimer = 0;
    f.guarding = false;
    f.juggled = false;
    f.rig.root.position.set(startX, 0, 0);
    f.rig.root.rotation.y = f.facing === 1 ? Math.PI / 2 : -Math.PI / 2;
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    if (e.repeat) return;
    const code = e.code;
    this.heldKeys.add(code);
    this.justPressedQueue.push(code);

    if (code === 'Escape' && this.screenMode === 'playing') {
      this.setPaused(!this.paused);
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.heldKeys.delete(e.code);
  };

  private handleBlur = () => {
    this.heldKeys.clear();
  };

  private handleResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const baseDpr = window.devicePixelRatio || 1;
    const dpr =
      this.resolvedQuality === 'low'
        ? 1
        : this.resolvedQuality === 'medium'
          ? Math.min(baseDpr, 1.35)
          : Math.min(baseDpr, 2);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(dpr);
    if (this.composer && this.useComposer) {
      this.composer.setPixelRatio(dpr);
      this.composer.setSize(w, h);
      this.bloomPass?.resolution.set(w, h);
    }
  };

  private handleContextLostEvt = (e: Event) => {
    e.preventDefault();
    this.onContextLost?.(true);
  };

  private handleContextRestoredEvt = () => {
    this.onContextLost?.(false);
  };

  private bindEvents() {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    window.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLostEvt);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestoredEvt);
  }

  private startLoop() {
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      if (this.targetFpsMode === '60' && now - this.lastRenderTickMs < 15.2) {
        this.frameId = requestAnimationFrame(tick);
        return;
      }
      this.lastRenderTickMs = now;
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

      this.fpsAccumTime += rawDt;
      this.fpsFrames += 1;
      if (this.fpsAccumTime >= 0.5) {
        this.currentFps = Math.min(144, Math.round(this.fpsFrames / this.fpsAccumTime));
        this.fpsAccumTime = 0;
        this.fpsFrames = 0;

        if (
          this.qualityPreset === 'auto' &&
          this.screenMode === 'playing' &&
          !this.paused &&
          !this.isSoftwareGl
        ) {
          if (this.currentFps < 46) {
            this.lowFpsStreak += 1;
            if (this.lowFpsStreak >= 2 && this.resolvedQuality !== 'low') {
              this.lowFpsStreak = 0;
              this.applyResolvedQualityTier(this.resolvedQuality === 'high' ? 'medium' : 'low');
            }
          } else {
            this.lowFpsStreak = 0;
          }
        }
      }

      this.update(dt);
      if (this.composer && this.useComposer && !this.isSoftwareGl) {
        this.composer.render();
      } else {
        this.renderer.render(this.scene, this.camera);
      }

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private afterDraw(cb: () => void) {
    if (this.disposed) return;
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private update(dt: number) {
    this.elapsed += dt;
    this.arena?.update(dt, this.elapsed);
    this.updateSparks(dt);
    this.updateShockwaves(dt);
    this.updateSlashArcs(dt);

    if (this.pickupToastTimer > 0) {
      this.pickupToastTimer -= dt;
      if (this.pickupToastTimer <= 0) {
        this.pickupToast = '';
      }
    }

    if (this.impactFlashLight.intensity > 0.02) {
      this.impactFlashLight.intensity = THREE.MathUtils.damp(
        this.impactFlashLight.intensity,
        0,
        22,
        dt,
      );
    } else {
      this.impactFlashLight.intensity = 0;
    }

    if (this.hitFlash > 0.01) {
      this.hitFlash = Math.max(0, this.hitFlash - dt * 4.5);
    } else {
      this.hitFlash = 0;
    }

    if (this.motionBlurStrength > 0.002) {
      this.motionBlurStrength = THREE.MathUtils.damp(this.motionBlurStrength, 0, 10, dt);
    } else {
      this.motionBlurStrength = 0;
    }
    if (this.motionBlurPass) {
      this.motionBlurPass.uniforms.blurAmount.value = this.motionBlurStrength;
      _projVec
        .set(
          (this.p1.x + this.p2.x) * 0.5,
          Math.max(this.p1.y, this.p2.y) * 0.4 + 1.25,
          (this.p1.z + this.p2.z) * 0.5,
        )
        .project(this.camera);
      this.motionBlurPass.uniforms.center.value.set(
        THREE.MathUtils.clamp(_projVec.x * 0.5 + 0.5, 0.15, 0.85),
        THREE.MathUtils.clamp(_projVec.y * 0.5 + 0.5, 0.15, 0.85),
      );
    }

    if (this.screenMode === 'title') {
      this.targetFov = 42;
      if (Math.abs(this.camera.fov - this.targetFov) > 0.03) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, this.targetFov, 6, dt);
        this.camera.updateProjectionMatrix();
      }
      const angle = this.elapsed * 0.22;
      _camPos.set(
        Math.sin(angle) * 7.6,
        2.55 + Math.sin(this.elapsed * 0.5) * 0.3,
        Math.cos(angle) * 7.6,
      );
      this.camera.position.lerp(_camPos, 1 - Math.exp(-3 * dt));
      _lookTarget.set(0, 1.18, 0);
      this.camera.lookAt(_lookTarget);
      applyFighterPose(this.p1.rig, 'idle', this.elapsed, 0, dt, this.p1.profile.style, false);
      applyFighterPose(this.p2.rig, 'idle', this.elapsed + 1.2, 0, dt, this.p2.profile.style, false);
      this.justPressedQueue.length = 0;
      return;
    }

    if (this.screenMode === 'select') {
      this.targetFov = 36;
      if (Math.abs(this.camera.fov - this.targetFov) > 0.03) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, this.targetFov, 7, dt);
        this.camera.updateProjectionMatrix();
      }
      _camPos.set(0, 1.56, 4.95);
      this.camera.position.lerp(_camPos, 1 - Math.exp(-6 * dt));
      _lookTarget.set(0, 1.12, 0);
      this.camera.lookAt(_lookTarget);
      this.p1.rig.root.position.set(-1.42, 0, 0.52);
      this.p2.rig.root.position.set(1.42, 0, 0.52);
      this.p1.rig.root.rotation.y = THREE.MathUtils.damp(this.p1.rig.root.rotation.y, 0.38, 10, dt);
      this.p2.rig.root.rotation.y = THREE.MathUtils.damp(this.p2.rig.root.rotation.y, -0.38, 10, dt);
      applyFighterPose(this.p1.rig, 'idle', this.elapsed, 0, dt, this.p1.profile.style, false);
      applyFighterPose(this.p2.rig, 'idle', this.elapsed + 0.8, 0, dt, this.p2.profile.style, false);
      this.justPressedQueue.length = 0;
      return;
    }

    if (this.paused) {
      this.justPressedQueue.length = 0;
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.updateCamera(dt);
      this.justPressedQueue.length = 0;
      return;
    }

    const simDt = this.slowMoTimer > 0 ? dt * this.slowMoScale : dt;
    if (this.slowMoTimer > 0) {
      this.slowMoTimer -= dt;
    }

    if (this.onlineRole === 'guest') {
      const p1Pose = this.resolveFighterPoseState(this.p1);
      const p2Pose = this.resolveFighterPoseState(this.p2);
      applyFighterPose(this.p1.rig, p1Pose.pose, this.elapsed, p1Pose.progress, dt, this.p1.profile.style, this.p1.rageMeter >= 100 && this.p1.hp > 0);
      applyFighterPose(this.p2.rig, p2Pose.pose, this.elapsed, p2Pose.progress, dt, this.p2.profile.style, this.p2.rageMeter >= 100 && this.p2.hp > 0);
      this.updateCamera(dt);
      this.justPressedQueue.length = 0;
      return;
    }

    this.updateRoundState(dt);
    this.processPlayerInputs(simDt);

    const runCpuAi =
      this.onlineRole === 'off' &&
      this.phase === 'fight' &&
      (this.playMode === 'story' ||
        this.playMode === 'career' ||
        this.playMode === 'tournament' ||
        this.playMode === 'survival' ||
        this.playMode === 'ranked' ||
        (this.playMode === 'custom' && this.customVsCpu));

    if (runCpuAi) {
      this.updateAI(simDt);
    }

    this.updateFighter(this.p1, this.p2, simDt);
    this.updateFighter(this.p2, this.p1, simDt);
    this.resolveFighterSeparation();
    this.checkCombatHits(this.p1, this.p2);
    this.checkCombatHits(this.p2, this.p1);

    if (this.onlineRole === 'host' && this.onOnlineStateSync) {
      this.netSyncAccum += dt;
      if (this.netSyncAccum >= 0.033) {
        this.netSyncAccum = 0;
        this.onOnlineStateSync(this.exportNetState());
      }
    }

    if (this.phase === 'fight') {
      const intense =
        this.p1.hp <= this.p1.maxHp * 0.35 ||
        this.p2.hp <= this.p2.maxHp * 0.35 ||
        this.p1.rageMeter >= 100 ||
        this.p2.rageMeter >= 100;
      soundEngine.setCombatIntensity(intense);
    } else {
      soundEngine.setCombatIntensity(false);
    }

    const picked = this.collectibles.update(
      simDt,
      this.elapsed,
      this.phase === 'fight',
      this.p1,
      this.p2,
    );
    if (picked) {
      const collector = picked.collectorSide === 1 ? this.p1 : this.p2;
      if (picked.heal > 0) {
        collector.hp = Math.min(collector.maxHp, collector.hp + picked.heal);
      }
      if (picked.rage > 0) {
        collector.rageMeter = Math.min(100, collector.rageMeter + picked.rage);
      }
      if (picked.collectorSide === 1) {
        this.matchGoldCollected += picked.gold;
        this.matchGemsCollected += picked.gems;
        this.matchPointsCollected += picked.points;
        this.matchXpCollected += picked.xp;
        this.matchItemsCollected += 1;
        this.pickupToast = picked.label;
        this.pickupToastTimer = 2.1;
      } else {
        this.pickupToast = `CPU TOOK ${picked.kind.toUpperCase()}`;
        this.pickupToastTimer = 1.6;
      }
      soundEngine.playPickup();
      this.spawnSparks(collector.x, 1.0, collector.z, 0xfbbf24, 14);
      this.emitHud();
    }

    if (this.playMode === 'training' && this.phase === 'fight') {
      if (this.p2.hitstunTimer <= 0 && !this.p2.juggled && this.p2.hp < this.p2.maxHp) {
        this.practiceHealTimer += dt;
        if (this.practiceHealTimer > 1.2) {
          this.p2.hp = Math.min(this.p2.maxHp, this.p2.hp + 45 * dt);
        }
      } else {
        this.practiceHealTimer = 0;
      }
      if (this.p1.hp < this.p1.maxHp) {
        this.p1.hp = Math.min(this.p1.maxHp, this.p1.hp + 30 * dt);
      }
    }

    this.updateCamera(dt);

    this.justPressedQueue.length = 0;
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.04) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private updateRoundState(dt: number) {
    if (this.phase === 'intro') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0.55 && this.bannerText !== 'FIGHT!') {
        this.bannerText = 'FIGHT!';
        this.bannerSubtext = '';
        this.emitHud();
      }
      if (this.phaseTimer <= 0) {
        this.phase = 'fight';
        this.bannerText = '';
        this.bannerSubtext = '';
        this.emitHud();
      }
      return;
    }

    if (this.phase === 'fight') {
      if (this.playMode !== 'training') {
        this.roundTimer = Math.max(0, this.roundTimer - dt);
      }

      if (this.p1.hp <= 0 || this.p2.hp <= 0) {
        this.phase = 'ko';
        const roundsNeeded = this.playMode === 'survival' ? 1 : 2;
        const isFinalRound =
          (this.p2.hp <= 0 && this.p1.roundsWon + 1 >= roundsNeeded) ||
          (this.p1.hp <= 0 && this.p2.roundsWon + 1 >= roundsNeeded);
        this.phaseTimer = isFinalRound ? 2.45 : 2.05;
        this.slowMoTimer = isFinalRound ? 1.65 : 0.95;
        this.slowMoScale = isFinalRound ? 0.16 : 0.25;
        this.camZoomBoost = isFinalRound ? 2.15 : 1.55;
        this.cinematicSweep = isFinalRound ? 0.72 : 0.35;
        this.hitFlash = 0.88;
        soundEngine.playKO();

        if (this.p1.hp <= 0 && this.p2.hp <= 0) {
          this.winnerSide = 0;
          this.bannerText = 'DOUBLE K.O.';
          this.bannerSubtext = 'NO CONTEST';
        } else if (this.p2.hp <= 0) {
          this.winnerSide = 1;
          this.p1.roundsWon += 1;
          this.bannerText = isFinalRound ? 'FINAL K.O.!' : 'K.O.!';
          this.bannerSubtext =
            this.p1.hp >= 98
              ? 'PERFECT!'
              : this.p1.hp <= 15
                ? 'GREAT!'
                : `${this.p1.profile.name} WINS ROUND`;
        } else {
          this.winnerSide = 2;
          this.p2.roundsWon += 1;
          this.bannerText = isFinalRound ? 'FINAL K.O.!' : 'K.O.!';
          this.bannerSubtext =
            this.p2.hp >= 98
              ? 'PERFECT!'
              : this.p2.hp <= 15
                ? 'GREAT!'
                : `${this.p2.profile.name} WINS ROUND`;
        }
        this.emitHud();
      } else if (this.roundTimer <= 0) {
        this.phase = 'roundEnd';
        this.phaseTimer = 2.1;
        this.bannerText = 'TIME OVER';
        if (this.p1.hp > this.p2.hp) {
          this.winnerSide = 1;
          this.p1.roundsWon += 1;
          this.bannerSubtext = `${this.p1.profile.name} WINS`;
        } else if (this.p2.hp > this.p1.hp) {
          this.winnerSide = 2;
          this.p2.roundsWon += 1;
          this.bannerSubtext = `${this.p2.profile.name} WINS`;
        } else {
          this.winnerSide = 0;
          this.bannerSubtext = 'DRAW';
        }
        this.emitHud();
      }
      return;
    }

    if (this.phase === 'ko' || this.phase === 'roundEnd') {
      this.phaseTimer -= dt;
      const roundsNeeded = this.playMode === 'survival' ? 1 : 2;
      if (this.phaseTimer <= 0) {
        if (this.p1.roundsWon >= roundsNeeded || this.p2.roundsWon >= roundsNeeded) {
          this.phase = 'matchEnd';
          const champ = this.p1.roundsWon >= roundsNeeded ? this.p1 : this.p2;
          this.winnerSide = champ.side;
          this.bannerText = `${champ.profile.name} WINS`;
          this.bannerSubtext =
            this.playMode === 'tournament'
              ? 'TOURNAMENT BOUT SECURED'
              : this.playMode === 'survival'
                ? `SURVIVAL WAVE ${this.survivalWave} CLEARED`
                : 'KING OF THE IRON ARENA';
          soundEngine.playVictory();
          this.emitHud();
        } else {
          this.startRound(this.roundNumber + 1);
          soundEngine.playRoundStart();
        }
      }
    }
  }

  private consumeJustPressed(codes: string[]): boolean {
    for (const c of codes) {
      const idx = this.justPressedQueue.indexOf(c);
      if (idx !== -1) {
        this.justPressedQueue.splice(idx, 1);
        return true;
      }
    }
    return false;
  }

  private isHeld(codes: string[]): boolean {
    return codes.some((c) => this.heldKeys.has(c));
  }

  private processPlayerInputs(dt: number) {
    if (this.phase !== 'fight') return;

    if (this.onlineRole === 'guest') {
      const keyMoveX =
        (this.isHeld(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.isHeld(['KeyA', 'ArrowLeft']) ? 1 : 0);
      const moveX = Math.abs(this.touchMoveX) > 0.05 ? this.touchMoveX : keyMoveX;
      const crouch = this.isHeld(['KeyS', 'ArrowDown']) || this.touchCrouch;
      const guard = this.isHeld(['ShiftLeft', 'KeyB']) || this.touchGuard;
      const now = performance.now();
      if (this.onGuestInputSync && now - this.guestMoveSentAt >= 33) {
        this.guestMoveSentAt = now;
        this.onGuestInputSync({ type: 'move', moveX, crouch, guard });
      }
      const sendAct = (action: string) => this.onGuestInputSync?.({ type: 'action', action });
      if (this.consumeJustPressed(['Space'])) sendAct('jump');
      else if (this.consumeJustPressed(['KeyH'])) sendAct('finisher');
      else if (this.consumeJustPressed(['KeyR'])) sendAct('counter');
      else if (this.consumeJustPressed(['KeyE', 'KeyF'])) sendAct('throw');
      else if (this.consumeJustPressed(['KeyI', 'KeyQ'])) sendAct('special');
      else if (this.consumeJustPressed(['KeyJ', 'KeyZ'])) sendAct('lp');
      else if (this.consumeJustPressed(['KeyU', 'KeyX'])) sendAct('rp');
      else if (this.consumeJustPressed(['KeyK', 'KeyC'])) sendAct('lk');
      else if (this.consumeJustPressed(['KeyL', 'KeyV'])) sendAct('rk');
      return;
    }

    const isLocal2P = this.playMode === 'custom' && !this.customVsCpu && this.onlineRole === 'off';
    const singlePlayer = !isLocal2P;

    const p1Left = singlePlayer ? ['KeyA', 'ArrowLeft'] : ['KeyA'];
    const p1Right = singlePlayer ? ['KeyD', 'ArrowRight'] : ['KeyD'];
    const p1Up = singlePlayer ? ['KeyW', 'ArrowUp'] : ['KeyW'];
    const p1Down = singlePlayer ? ['KeyS', 'ArrowDown'] : ['KeyS'];
    const p1Jump = ['Space'];
    const p1Guard = ['ShiftLeft', 'KeyB'];

    this.applyControlToFighter(this.p1, this.p2, dt, {
      left: p1Left,
      right: p1Right,
      up: p1Up,
      down: p1Down,
      jump: p1Jump,
      guard: p1Guard,
      lp: singlePlayer ? ['KeyJ', 'KeyZ'] : ['KeyJ'],
      rp: singlePlayer ? ['KeyU', 'KeyX'] : ['KeyU'],
      lk: singlePlayer ? ['KeyK', 'KeyC'] : ['KeyK'],
      rk: singlePlayer ? ['KeyL', 'KeyV'] : ['KeyL'],
      special: singlePlayer ? ['KeyI', 'KeyQ'] : ['KeyI'],
      throwMove: singlePlayer ? ['KeyE', 'KeyF'] : ['KeyE'],
      counterMove: singlePlayer ? ['KeyR'] : ['KeyR'],
      finisherMove: singlePlayer ? ['KeyH'] : ['KeyH'],
    });

    if (this.onlineRole === 'host') {
      const f = this.p2;
      const canAct =
        f.hitstunTimer <= 0 &&
        f.blockstunTimer <= 0 &&
        f.knockdownTimer <= 0 &&
        f.thrownTimer <= 0 &&
        !f.juggled;
      const holdingBack = this.remoteMoveX !== 0 && Math.sign(this.remoteMoveX) === -f.facing;
      f.guarding = canAct && !f.activeMove && f.y <= 0.02 && (holdingBack || this.remoteGuard);
      if (canAct && !f.activeMove && f.y <= 0.02 && f.sidestepTimer <= 0) {
        const speedMult = holdingBack ? 0.75 : 1.0;
        const targetVx = this.remoteMoveX * f.profile.walkSpeed * f.modifiers.speedMult * speedMult;
        f.vx = THREE.MathUtils.damp(f.vx, targetVx, 18, dt);
      }
      void this.remoteCrouch;
    } else if (isLocal2P) {
      this.applyControlToFighter(this.p2, this.p1, dt, {
        left: ['ArrowLeft'],
        right: ['ArrowRight'],
        up: ['ArrowUp'],
        down: ['ArrowDown'],
        jump: ['ShiftRight', 'Numpad0'],
        guard: ['Backslash'],
        lp: ['Comma', 'Numpad1'],
        rp: ['Period', 'Numpad2'],
        lk: ['Slash', 'Numpad4'],
        rk: ['Semicolon', 'Numpad5'],
        special: ['Quote', 'Numpad6'],
        throwMove: ['BracketRight', 'Numpad3'],
        counterMove: ['BracketLeft', 'Numpad7'],
        finisherMove: ['Numpad9'],
      });
    }
  }

  private applyControlToFighter(
    f: FighterRuntime,
    opp: FighterRuntime,
    dt: number,
    keys: {
      left: string[];
      right: string[];
      up: string[];
      down: string[];
      jump: string[];
      guard: string[];
      lp: string[];
      rp: string[];
      lk: string[];
      rk: string[];
      special: string[];
      throwMove: string[];
      counterMove: string[];
      finisherMove: string[];
    },
  ) {
    const canAct =
      f.hitstunTimer <= 0 &&
      f.blockstunTimer <= 0 &&
      f.knockdownTimer <= 0 &&
      f.thrownTimer <= 0 &&
      !f.juggled;

    const keyMoveX = (this.isHeld(keys.right) ? 1 : 0) - (this.isHeld(keys.left) ? 1 : 0);
    const moveX = f.side === 1 && Math.abs(this.touchMoveX) > 0.05 ? this.touchMoveX : keyMoveX;
    const holdingForward = moveX !== 0 && Math.sign(moveX) === f.facing;
    const holdingBack = moveX !== 0 && Math.sign(moveX) === -f.facing;
    const holdingDown = this.isHeld(keys.down) || (f.side === 1 && this.touchCrouch);

    if (canAct && !f.activeMove && holdingForward && Math.abs(moveX) > 0.65 && f.y <= 0.02) {
      f.forwardHoldTime += dt;
    } else {
      f.forwardHoldTime = 0;
    }

    const wantSprint = f.forwardHoldTime > 0.28 && !f.staminaExhausted && f.stamina > 8;
    f.sprinting = Boolean(canAct && !f.activeMove && wantSprint && f.y <= 0.02 && !this.isHeld(keys.guard));

    f.guarding =
      canAct &&
      !f.activeMove &&
      f.y <= 0.02 &&
      (holdingBack || this.isHeld(keys.guard) || (f.side === 1 && this.touchGuard));

    if (canAct && !f.activeMove && f.y <= 0.02 && f.sidestepTimer <= 0 && f.stamina >= 10) {
      if (this.consumeJustPressed(keys.up)) {
        f.sidestepTimer = 0.24;
        f.sidestepDir = -1;
        this.consumeStamina(f, 14);
        soundEngine.playSidestep();
        this.spawnSparks(f.x, 0.12, f.z, 0x94a3b8, 5);
      } else if (this.consumeJustPressed(keys.down) && !this.isHeld(keys.lk)) {
        f.sidestepTimer = 0.24;
        f.sidestepDir = 1;
        this.consumeStamina(f, 14);
        soundEngine.playSidestep();
        this.spawnSparks(f.x, 0.12, f.z, 0x94a3b8, 5);
      }
    }

    if (canAct && !f.activeMove && f.y <= 0.02 && this.consumeJustPressed(keys.jump)) {
      f.vy = f.profile.jumpForce;
      f.vx = moveX * f.profile.walkSpeed * f.modifiers.speedMult * 0.8;
      this.consumeStamina(f, 8);
    }

    if (canAct && !f.activeMove && f.y <= 0.02 && f.sidestepTimer <= 0) {
      const speedMult = holdingBack ? 0.78 : f.sprinting ? 1.38 : f.staminaExhausted ? 0.85 : 1.0;
      if (f.sprinting) {
        this.consumeStamina(f, 13 * dt, false);
      }
      const targetVx = moveX * f.profile.walkSpeed * f.modifiers.speedMult * speedMult;
      f.vx = THREE.MathUtils.damp(f.vx, targetVx, 22, dt);
    }

    // Queue fresh button inputs into 120ms input buffer for snappy response
    if (this.consumeJustPressed(keys.finisherMove)) {
      if (canAct && !f.activeMove && f.y <= 0.02) {
        this.tryStartFinisher(f, opp);
      }
      return;
    }

    let freshAction: FighterRuntime['bufferedAction'] = null;
    if (this.consumeJustPressed(keys.counterMove)) freshAction = 'counter';
    else if (this.consumeJustPressed(keys.throwMove)) freshAction = 'throw';
    else if (this.consumeJustPressed(keys.special)) freshAction = 'rageSpecial';
    else if (this.consumeJustPressed(keys.rp)) freshAction = holdingForward && !f.activeMove && f.y <= 0.02 ? 'launcher' : 'rp';
    else if (this.consumeJustPressed(keys.lk)) freshAction = holdingDown && !f.activeMove && f.y <= 0.02 ? 'sweep' : 'lk';
    else if (this.consumeJustPressed(keys.rk)) {
      if (holdingForward && !f.activeMove && f.y <= 0.02) {
        if (canAct) this.tryStartAttack(f, opp, 'powerCrush');
        return;
      }
      freshAction = 'rk';
    } else if (this.consumeJustPressed(keys.lp)) freshAction = 'lp';

    if (freshAction) {
      if (f.activeMove && (freshAction === 'lp' || freshAction === 'rp' || freshAction === 'lk' || freshAction === 'rk')) {
        if (f.activeMove.chainNext && f.activeMove.chainNext[freshAction]) {
          f.queuedAction = freshAction;
          return;
        }
      }
      f.bufferedAction = freshAction;
      f.bufferedActionTimer = 0.14;
    }

    if (!canAct || f.activeMove) return;

    if (f.bufferedAction && f.bufferedActionTimer > 0) {
      const act = f.bufferedAction;
      f.bufferedAction = null;
      f.bufferedActionTimer = 0;
      if (act === 'lp' || act === 'rp' || act === 'lk' || act === 'rk') {
        this.handleAttackButton(f, opp, act);
      } else {
        this.tryStartAttack(f, opp, act);
      }
    }
  }

  private getMoveStaminaCost(moveId: MoveId): number {
    if (moveId === 'finisher') return 0;
    if (moveId === 'lp' || moveId === 'lp2' || moveId === 'lk') return 5;
    if (moveId === 'rp' || moveId === 'rk' || moveId === 'airKick') return 11;
    if (moveId === 'sweep' || moveId === 'launcher') return 14;
    if (moveId === 'powerCrush' || moveId === 'throw' || moveId === 'counter') return 17;
    return 22; // rageSpecial
  }

  private consumeStamina(f: FighterRuntime, amount: number, triggerDelay = true) {
    if (this.playMode === 'training') return;
    f.stamina = Math.max(0, f.stamina - amount);
    if (triggerDelay) {
      f.staminaRegenDelay = 0.42;
    }
    if (f.stamina <= 0.5) {
      f.stamina = 0;
      f.staminaExhausted = true;
    }
  }

  private handleAttackButton(
    f: FighterRuntime,
    opp: FighterRuntime,
    btn: 'lp' | 'rp' | 'lk' | 'rk',
  ) {
    if (f.y > 0.2 && !f.activeMove) {
      this.tryStartAttack(f, opp, 'airKick');
      return;
    }
    if (f.activeMove) {
      if (f.activeMove.chainNext && f.activeMove.chainNext[btn]) {
        f.queuedAction = btn;
      }
      return;
    }
    this.tryStartAttack(f, opp, btn);
  }

  private isFinisherReady(f: FighterRuntime, opp: FighterRuntime): boolean {
    return f.rageMeter >= 80 || opp.hp <= opp.maxHp * 0.35;
  }

  private tryStartFinisher(f: FighterRuntime, opp: FighterRuntime) {
    if (this.isFinisherReady(f, opp)) {
      this.tryStartAttack(f, opp, 'finisher');
    } else if (f.side === 1) {
      this.pickupToast = 'FINISHER NEEDS 80% RAGE OR OPP ≤ 35% HP';
      this.pickupToastTimer = 1.6;
      this.emitHud();
    }
  }

  private tryStartAttack(
    f: FighterRuntime,
    opp: FighterRuntime,
    moveId: MoveId,
  ) {
    const move = f.profile.moves[moveId];
    if (!move) return;

    const cost = this.getMoveStaminaCost(moveId);
    const isHeavy = cost >= 14;
    if (f.staminaExhausted && isHeavy) {
      if (f.side === 1) {
        this.pickupToast = 'LOW STAMINA · RECOVERING!';
        this.pickupToastTimer = 0.9;
      }
      return;
    }
    if (cost > 0) {
      this.consumeStamina(f, cost);
    }

    f.activeMove = move;
    f.moveTimer = 0;
    f.moveHitConnected = false;
    f.queuedAction = null;
    f.guarding = false;
    f.sprinting = false;
    f.lastMoveName = move.name;

    const dx = opp.x - f.x;
    const dist = Math.abs(dx);
    if (dist > 0.8 && f.y <= 0.02) {
      f.vx =
        f.facing *
        (moveId === 'rageSpecial' || moveId === 'powerCrush' || moveId === 'finisher' ? 4.5 : 2.35);
    }

    if (moveId === 'rageSpecial' || moveId === 'finisher') {
      this.cinematicSweep = Math.max(this.cinematicSweep, moveId === 'finisher' ? 0.72 : 0.42);
      if (moveId === 'finisher') {
        this.camZoomBoost = Math.max(this.camZoomBoost, 1.15);
      }
    }

    this.motionBlurStrength = Math.max(
      this.motionBlurStrength,
      move.soundWeight === 'electric'
        ? 0.85
        : move.soundWeight === 'launcher'
          ? 0.68
          : move.soundWeight === 'heavy'
            ? 0.52
            : 0.25,
    );

    soundEngine.playWhoosh(move.soundWeight !== 'light');
  }

  private updateAI(dt: number) {
    const ai = this.p2;
    const pl = this.p1;

    const canAct =
      ai.hitstunTimer <= 0 &&
      ai.blockstunTimer <= 0 &&
      ai.knockdownTimer <= 0 &&
      ai.thrownTimer <= 0 &&
      !ai.juggled;

    if (!canAct) {
      ai.guarding = false;
      return;
    }

    const dx = pl.x - ai.x;
    const absDx = Math.abs(dx);
    const dz = Math.abs(pl.z - ai.z);

    const reactionScale =
      (this.difficulty === 'easy' ? 1.5 : this.difficulty === 'normal' ? 1.0 : 0.65) /
      Math.max(0.6, this.aiAggressionScale);
    const aggro = Math.min(
      0.95,
      (this.difficulty === 'easy' ? 0.38 : this.difficulty === 'normal' ? 0.65 : 0.85) *
        this.aiAggressionScale,
    );

    ai.aiDecisionTimer -= dt;
    if (ai.aiDecisionTimer <= 0) {
      ai.aiDecisionTimer = (0.16 + Math.random() * 0.22) * reactionScale;
      const roll = Math.random();

      if (pl.activeMove && absDx < 2.5 && roll < aggro * 0.8) {
        ai.aiAction = roll < 0.28 ? 'sidestep' : 'guard';
      } else if (absDx > 2.15) {
        ai.aiAction = roll < 0.9 ? 'approach' : 'idle';
      } else if (absDx < 1.05 && roll < 0.16) {
        ai.aiAction = 'retreat';
      } else if (roll < aggro) {
        ai.aiAction = 'attack';
        ai.aiComboStep = 0;
      } else {
        ai.aiAction = roll < 0.68 ? 'guard' : 'approach';
      }
    }

    ai.guarding = ai.aiAction === 'guard' && !ai.activeMove && ai.y <= 0.02;

    if (ai.aiAction === 'sidestep' && !ai.activeMove && ai.sidestepTimer <= 0) {
      ai.sidestepTimer = 0.24;
      ai.sidestepDir = Math.random() > 0.5 ? 1 : -1;
      soundEngine.playSidestep();
      ai.aiAction = 'attack';
    }

    if (!ai.activeMove) {
      if (dz > 0.45 && ai.sidestepTimer <= 0) {
        ai.vz = Math.sign(pl.z - ai.z) * 2.2;
      }

      if (ai.aiAction === 'approach') {
        ai.vx = THREE.MathUtils.damp(ai.vx, ai.facing * ai.profile.walkSpeed * 0.9, 14, dt);
      } else if (ai.aiAction === 'retreat') {
        ai.vx = THREE.MathUtils.damp(ai.vx, -ai.facing * ai.profile.walkSpeed * 0.72, 14, dt);
      } else {
        ai.vx = THREE.MathUtils.damp(ai.vx, 0, 14, dt);
      }

      if (ai.aiAction === 'attack' && absDx <= 2.35) {
        const r = Math.random();
        if (pl.juggled) {
          this.tryStartAttack(ai, pl, r < 0.5 ? 'rk' : 'lp');
        } else if (this.isFinisherReady(ai, pl) && r < 0.22) {
          this.tryStartAttack(ai, pl, 'finisher');
        } else if (pl.activeMove && r < 0.24) {
          this.tryStartAttack(ai, pl, 'counter');
        } else if (pl.guarding && absDx <= 1.55 && r < 0.45) {
          this.tryStartAttack(ai, pl, 'throw');
        } else if (r < 0.32) {
          this.tryStartAttack(ai, pl, 'lp');
        } else if (r < 0.54) {
          this.tryStartAttack(ai, pl, 'lk');
        } else if (r < 0.7) {
          this.tryStartAttack(ai, pl, 'sweep');
        } else if (r < 0.84) {
          this.tryStartAttack(ai, pl, 'launcher');
        } else if (r < 0.93) {
          this.tryStartAttack(ai, pl, 'powerCrush');
        } else {
          this.tryStartAttack(ai, pl, 'rageSpecial');
        }
        ai.aiAction = 'idle';
      }
    } else if (
      ai.moveHitConnected &&
      ai.activeMove.chainNext &&
      ai.aiComboStep < 2 &&
      Math.random() < aggro
    ) {
      const options = Object.keys(ai.activeMove.chainNext) as Array<'lp' | 'rp' | 'lk' | 'rk'>;
      if (options.length > 0 && !ai.queuedAction) {
        ai.queuedAction = options[Math.floor(Math.random() * options.length)];
        ai.aiComboStep += 1;
      }
    }
  }

  private updateFighter(f: FighterRuntime, opp: FighterRuntime, dt: number) {
    if (
      !f.activeMove &&
      f.knockdownTimer <= 0 &&
      f.hitstunTimer <= 0 &&
      f.thrownTimer <= 0 &&
      f.y <= 0.02
    ) {
      f.facing = opp.x >= f.x ? 1 : -1;
    }

    if (f.trailHp > f.hp) {
      f.trailHp = Math.max(f.hp, f.trailHp - 44 * dt);
    } else {
      f.trailHp = f.hp;
    }

    if (f.bufferedActionTimer > 0) {
      f.bufferedActionTimer = Math.max(0, f.bufferedActionTimer - dt);
      if (f.bufferedActionTimer <= 0) f.bufferedAction = null;
    }

    if (f.staminaRegenDelay > 0) {
      f.staminaRegenDelay = Math.max(0, f.staminaRegenDelay - dt);
    } else if (!f.activeMove && !f.sprinting && f.hitstunTimer <= 0 && f.knockdownTimer <= 0) {
      const regenRate = f.guarding ? 9.5 : 24;
      f.stamina = Math.min(f.maxStamina, f.stamina + regenRate * dt);
      if (f.staminaExhausted && f.stamina >= 28) {
        f.staminaExhausted = false;
      }
    }

    if (f.comboResetTimer > 0) {
      f.comboResetTimer -= dt;
      if (f.comboResetTimer <= 0) {
        f.comboCount = 0;
        f.hitCallout = '';
      }
    }

    if (f.flashTimer > 0) {
      f.flashTimer -= dt;
      const intensity = Math.max(0, f.flashTimer / 0.14);
      const col = f.blockstunTimer > 0 ? _guardColor : _flashColor;
      f.rig.materialsToFlash.forEach((m, idx) => {
        m.emissive.copy(f.rig.baseEmissives[idx]).lerp(col, intensity * 0.9);
      });
    } else {
      f.rig.materialsToFlash.forEach((m, idx) => {
        m.emissive.copy(f.rig.baseEmissives[idx]);
      });
    }

    if (f.hitstunTimer > 0) f.hitstunTimer = Math.max(0, f.hitstunTimer - dt);
    if (f.blockstunTimer > 0) f.blockstunTimer = Math.max(0, f.blockstunTimer - dt);
    if (f.thrownTimer > 0) f.thrownTimer = Math.max(0, f.thrownTimer - dt);
    if (f.knockdownTimer > 0 && f.y <= 0.02 && this.phase === 'fight') {
      f.knockdownTimer = Math.max(0, f.knockdownTimer - dt);
    }

    if (f.sidestepTimer > 0) {
      f.sidestepTimer = Math.max(0, f.sidestepTimer - dt);
      f.vz = f.sidestepDir * f.profile.sidestepSpeed * f.modifiers.speedMult;
    } else {
      f.vz = THREE.MathUtils.damp(f.vz, 0, 16, dt);
    }

    if (f.activeMove) {
      f.moveTimer += dt;
      const total = f.activeMove.startup + f.activeMove.active + f.activeMove.recovery;
      f.vx = THREE.MathUtils.damp(f.vx, 0, 10, dt);

      const canChain =
        f.queuedAction &&
        f.activeMove.chainNext &&
        f.moveTimer >= f.activeMove.startup + f.activeMove.active * 0.68;
      if (canChain && f.queuedAction) {
        const nextId = f.activeMove.chainNext![f.queuedAction];
        if (nextId) {
          this.tryStartAttack(f, opp, nextId);
        }
      } else if (f.moveTimer >= total) {
        f.activeMove = null;
        f.moveTimer = 0;
        f.queuedAction = null;
      }
    } else if (
      f.hitstunTimer > 0 ||
      f.blockstunTimer > 0 ||
      f.knockdownTimer > 0 ||
      f.thrownTimer > 0
    ) {
      f.vx = THREE.MathUtils.damp(f.vx, 0, 7.5, dt);
    }

    f.x += f.vx * dt;
    f.z += f.vz * dt;

    if (f.y > 0 || f.vy !== 0) {
      const prevY = f.y;
      f.vy -= GRAVITY * dt;
      f.y += f.vy * dt;
      if (f.y <= 0) {
        f.y = 0;
        f.vy = 0;
        if (prevY > 0.35) {
          soundEngine.playLand();
          this.spawnSparks(f.x, 0.08, f.z, 0x94a3b8, 6);
        }
        if (f.juggled || f.thrownTimer > 0) {
          f.juggled = false;
          f.thrownTimer = 0;
          f.knockdownTimer = 0.65;
          this.spawnShockwave(f.x, 0.08, f.z, 0x94a3b8, 1.8, true);
        }
      }
    }

    const radial = Math.hypot(f.x, f.z);
    if (radial > ARENA_RADIUS) {
      const scale = ARENA_RADIUS / radial;
      f.x *= scale;
      f.z *= scale;
    }

    if (f.sidestepTimer <= 0 && Math.abs(f.z) > 2.2) {
      f.z = THREE.MathUtils.damp(f.z, Math.sign(f.z) * 2.2, 4, dt);
    }

    f.rig.root.position.set(f.x, f.y, f.z);
    const targetYaw = f.facing === 1 ? Math.PI / 2 : -Math.PI / 2;
    f.rig.root.rotation.y = THREE.MathUtils.damp(f.rig.root.rotation.y, targetYaw, 18, dt);

    f.rig.contactShadow.position.y = -f.y + 0.015;
    const shadowScale = Math.max(0.45, 1 - f.y * 0.22);
    f.rig.contactShadow.scale.setScalar(shadowScale);
    f.rig.rageGlowRing.position.y = -f.y + 0.025;

    const { pose, progress } = this.resolveFighterPoseState(f);

    applyFighterPose(
      f.rig,
      pose,
      this.elapsed,
      progress,
      dt,
      f.profile.style,
      f.rageMeter >= 100 && f.hp > 0,
    );
  }

  private resolveFighterPoseState(f: FighterRuntime): { pose: RigPoseState; progress: number } {
    let pose: RigPoseState = 'idle';
    let progress = 0;

    if (this.phase === 'matchEnd' && this.winnerSide === f.side) {
      pose = 'victory';
    } else if (f.hp <= 0 || f.knockdownTimer > 0) {
      pose = 'knockdown';
      if (f.hp <= 0) {
        progress = this.phase === 'ko' ? Math.min(1, Math.max(0, (2.2 - this.phaseTimer) / 1.15)) : 1;
      } else {
        progress = 1 - Math.min(1, f.knockdownTimer / 0.9);
      }
    } else if (f.thrownTimer > 0) {
      pose = 'thrown';
      progress = 1 - Math.min(1, f.thrownTimer / 0.55);
    } else if (f.juggled) {
      pose = 'juggled';
    } else if (f.hitstunTimer > 0) {
      pose = 'hitstun';
      progress = 1 - Math.min(1, f.hitstunTimer / 0.4);
    } else if (f.activeMove) {
      pose = f.activeMove.animType;
      const total = Math.max(0.08, f.activeMove.startup + f.activeMove.active + f.activeMove.recovery);
      progress = Math.min(1, f.moveTimer / total);
    } else if (this.phase === 'intro') {
      pose = 'intro';
      progress = 1 - Math.min(1, Math.max(0, this.phaseTimer / 1.45));
    } else if (f.y > 0.08) {
      pose = 'jump';
    } else if (f.blockstunTimer > 0) {
      pose = 'guardHit';
      progress = 1 - Math.min(1, f.blockstunTimer / 0.22);
    } else if (f.guarding) {
      pose = 'guard';
    } else if (f.sidestepTimer > 0) {
      pose = 'sidestep';
      progress = 1 - f.sidestepTimer / 0.24;
    } else if (Math.abs(f.vx) > 0.45) {
      const movingFwd = Math.sign(f.vx) === f.facing;
      pose = movingFwd ? (f.sprinting ? 'runFwd' : 'walkFwd') : 'walkBack';
    }

    return { pose, progress };
  }

  private resolveFighterSeparation() {
    const dx = this.p2.x - this.p1.x;
    const dz = this.p2.z - this.p1.z;
    const dist = Math.hypot(dx, dz);
    const minSep = 0.88;
    if (dist < minSep && Math.abs(this.p1.y - this.p2.y) < 1.1) {
      const push = (minSep - dist) * 0.5;
      const nx = dist > 0.001 ? dx / dist : 1;
      const nz = dist > 0.001 ? dz / dist : 0;
      this.p1.x -= nx * push;
      this.p1.z -= nz * push;
      this.p2.x += nx * push;
      this.p2.z += nz * push;
    }
  }

  private checkCombatHits(att: FighterRuntime, def: FighterRuntime) {
    if (this.phase !== 'fight') return;
    const move = att.activeMove;
    if (!move || att.moveHitConnected) return;

    if (
      att.moveTimer < move.startup ||
      att.moveTimer > move.startup + move.active
    ) {
      return;
    }

    if (def.knockdownTimer > 0 && def.y <= 0.05) return;

    const dx = def.x - att.x;
    const dz = Math.abs(def.z - att.z);
    const dy = Math.abs(def.y - att.y);

    const inFront = dx * att.facing > -0.25;
    const inReachX = Math.abs(dx) <= move.range;
    const inLaneZ =
      dz <= (move.animType === 'spinningKick' || move.animType === 'lariat' ? 1.15 : 0.78);
    const inHeightY = dy <= 1.45;

    if (!inFront || !inReachX || !inLaneZ || !inHeightY) return;

    // Unblockable Ground Grapple Throw!
    if (move.isThrow) {
      if (def.y > 0.25) return;
      att.moveHitConnected = true;
      const dmg = Math.round(move.damage * att.profile.damageMultiplier);
      def.hp = Math.max(0, def.hp - dmg);
      def.activeMove = null;
      def.queuedAction = null;
      def.guarding = false;
      def.flashTimer = 0.16;
      def.thrownTimer = 0.55;
      def.vy = 5.4;
      def.vx = att.facing * 4.6;
      att.rageMeter = Math.min(100, att.rageMeter + 22);
      def.rageMeter = Math.min(100, def.rageMeter + 22);
      att.comboCount += 1;
      att.hitsLanded += 1;
      att.maxCombo = Math.max(att.maxCombo, att.comboCount);
      att.comboResetTimer = 1.6;
      att.hitCallout = 'UNBLOCKABLE THROW!';

      if (att.side === 1) {
        this.matchThrowsLanded += 1;
      }

      soundEngine.playThrowSlam();
      soundEngine.playCrowdCheer('medium');
      this.hitstopTimer = 0.07;
      this.cameraShake = 0.26;
      this.camZoomBoost = 0.92;
      this.cinematicSweep = 0.55;
      this.hitFlash = 0.32;
      this.spawnSparks(def.x, 1.05, def.z, 0xf97316, 22);
      this.spawnShockwave(def.x, 0.25, def.z, 0xf97316, 2.9, true);
      this.triggerImpactLight(def.x, 1.1, def.z, 0xf97316, 7.0);
      this.emitHud();
      return;
    }

    att.moveHitConnected = true;
    const sparkX = (att.x + def.x) * 0.5;
    const sparkY = def.y + (move.height === 'low' ? 0.35 : move.height === 'mid' ? 1.15 : 1.55);
    const sparkZ = (att.z + def.z) * 0.5;

    const isBlocked = def.guarding && move.height !== 'low' && def.y <= 0.05 && !move.isFinisher;

    if (isBlocked) {
      const blockCost =
        move.soundWeight === 'electric' || move.soundWeight === 'launcher' ? 16 : move.soundWeight === 'heavy' ? 11 : 7;
      this.consumeStamina(def, blockCost);
      def.hp = Math.max(1, def.hp - Math.round(move.chipDamage * def.modifiers.defenseMult));

      if (def.stamina <= 0) {
        // GUARD BREAK when defending with depleted stamina
        def.guarding = false;
        def.hitstunTimer = 0.56;
        def.blockstunTimer = 0;
        att.hitCallout = 'GUARD BREAK!';
        def.vx = att.facing * move.knockbackX * 2.8;
        def.flashTimer = 0.16;
        soundEngine.playHit('heavy', true);
        this.spawnSparks(sparkX, sparkY, sparkZ, 0xf97316, 18);
        this.spawnShockwave(sparkX, sparkY, sparkZ, 0xf97316, 2.5, false);
        this.triggerImpactLight(sparkX, sparkY, sparkZ, 0xf97316, 6.0);
        this.hitstopTimer = 0.06;
        this.emitHud();
        return;
      }

      def.blockstunTimer = move.blockstun;
      def.vx = att.facing * move.knockbackX * 2.2;
      def.flashTimer = 0.1;
      soundEngine.playBlock();
      this.spawnSparks(sparkX, sparkY, sparkZ, 0x38bdf8, 10);
      this.spawnShockwave(sparkX, sparkY, sparkZ, 0x38bdf8, 1.9, false);
      this.triggerImpactLight(sparkX, sparkY, sparkZ, 0x38bdf8, 3.5);
      this.hitstopTimer = 0.032;
      this.emitHud();
      return;
    }

    const isCounter = def.activeMove !== null || Boolean(move.isCounter);
    const isFinisher = Boolean(move.isFinisher);
    const isRageBoost = att.rageMeter >= 100 && move.id === 'rageSpecial';
    const counterMult = move.isCounter && def.activeMove !== null ? 1.45 : isCounter ? 1.2 : 1.0;
    const rageMult = isRageBoost ? 1.25 : 1.0;
    const specialScale =
      move.id === 'rageSpecial' || move.id === 'finisher' ? att.modifiers.specialMult : 1.0;
    const rawDamage =
      move.damage *
      att.profile.damageMultiplier *
      att.modifiers.damageMult *
      specialScale *
      def.modifiers.defenseMult *
      counterMult *
      rageMult;
    const dmg = Math.max(1, Math.round(rawDamage));

    if (isRageBoost || isFinisher) {
      att.rageMeter = 0;
    }

    def.hp = Math.max(0, def.hp - dmg);
    def.activeMove = null;
    def.queuedAction = null;
    def.flashTimer = 0.14;
    att.rageMeter = Math.min(100, att.rageMeter + (isFinisher ? 0 : 12));
    def.rageMeter = Math.min(100, def.rageMeter + 15);

    att.comboCount += 1;
    att.hitsLanded += 1;
    att.maxCombo = Math.max(att.maxCombo, att.comboCount);
    att.comboResetTimer = 1.65;

    if (att.side === 1) {
      if (move.isCounter) this.matchCountersLanded += 1;
      if (isFinisher) this.matchFinishersLanded += 1;
    }

    if (isFinisher) {
      att.hitCallout = 'FINISHER ART!';
      this.slowMoTimer = Math.max(this.slowMoTimer, 0.58);
      this.slowMoScale = 0.16;
      this.camZoomBoost = Math.max(this.camZoomBoost, 1.05);
      this.cinematicSweep = Math.max(this.cinematicSweep, 0.88);
      soundEngine.playFinisherHit();
    } else if (move.isCounter) {
      att.hitCallout = def.activeMove !== null ? 'PARRY COUNTER!' : 'COUNTER STRIKE!';
      soundEngine.playCounterParry();
    } else if (isRageBoost) {
      att.hitCallout = 'RAGE BURST!';
      soundEngine.playCrowdCheer('roar');
    } else if (isCounter) {
      att.hitCallout = 'COUNTER HIT!';
    } else if (def.y > 0.25) {
      att.hitCallout = 'AIR JUGGLE!';
    } else if (move.height === 'low') {
      att.hitCallout = 'LOW SWEEP!';
    } else if (move.launchY >= 5) {
      att.hitCallout = 'LAUNCHER!';
    } else {
      att.hitCallout = '';
    }

    if (att.comboCount === 4 || att.comboCount === 7) {
      soundEngine.playCrowdCheer('medium');
    }

    if (move.launchY > 0 || def.y > 0.15) {
      def.juggled = true;
      def.vy = move.launchY > 0 ? move.launchY : 5.2;
      def.vx = att.facing * move.knockbackX * 2.1;
      def.hitstunTimer = move.hitstun;
    } else if (move.knockdown) {
      def.knockdownTimer = 0.9;
      def.vx = att.facing * move.knockbackX * 2.6;
      def.vy = 2.6;
    } else {
      def.hitstunTimer = move.hitstun;
      def.vx = att.facing * move.knockbackX * 2.5;
    }

    if (!isFinisher && !move.isCounter) {
      soundEngine.playHit(move.soundWeight, isCounter);
    }
    this.hitstopTimer =
      isFinisher
        ? 0.1
        : move.soundWeight === 'electric'
          ? 0.075
          : move.soundWeight === 'launcher'
            ? 0.064
            : move.soundWeight === 'heavy'
              ? 0.048
              : 0.025;
    this.cameraShake =
      isFinisher
        ? 0.36
        : move.soundWeight === 'electric'
          ? 0.28
          : move.soundWeight === 'launcher'
            ? 0.21
            : move.soundWeight === 'heavy'
              ? 0.12
              : 0.055;
    this.hitFlash =
      isFinisher || move.soundWeight === 'electric' || isCounter
        ? 0.5
        : move.soundWeight === 'launcher'
          ? 0.3
          : 0;
    this.motionBlurStrength = Math.max(
      this.motionBlurStrength,
      move.soundWeight === 'electric' || isCounter
        ? 0.96
        : move.soundWeight === 'launcher'
          ? 0.82
          : move.soundWeight === 'heavy'
            ? 0.6
            : 0.34,
    );
    if (move.soundWeight === 'electric' || move.soundWeight === 'launcher' || isCounter) {
      this.camZoomBoost = Math.max(this.camZoomBoost, 0.55);
    }

    const sparkColor =
      move.soundWeight === 'electric'
        ? 0xf43f5e
        : isCounter
          ? 0xf97316
          : 0xfef08a;

    this.spawnSparks(
      sparkX,
      sparkY,
      sparkZ,
      isFinisher ? 0xf59e0b : sparkColor,
      isFinisher ? 26 : move.soundWeight === 'light' ? 10 : 20,
    );
    if (isFinisher) {
      this.spawnSparks(sparkX, sparkY, sparkZ, 0xf43f5e, 14);
      this.spawnShockwave(def.x, 0.18, def.z, 0xfbbf24, 4.8, true);
    }
    if (move.soundWeight !== 'light' || isCounter || isFinisher || att.comboCount >= 3) {
      this.spawnShockwave(
        sparkX,
        sparkY,
        sparkZ,
        sparkColor,
        isFinisher ? 4.4 : move.soundWeight === 'electric' ? 3.4 : 2.5,
        false,
      );
      this.spawnSlashArc(
        sparkX,
        sparkY,
        sparkZ,
        sparkColor,
        att.facing,
      );
      this.triggerImpactLight(sparkX, sparkY, sparkZ, sparkColor, isFinisher ? 10.0 : 6.5);
    }

    this.emitHud();
  }

  private triggerImpactLight(x: number, y: number, z: number, colorHex: number, intensity: number) {
    this.impactFlashLight.position.set(x, y, z + 0.6);
    this.impactFlashLight.color.setHex(colorHex);
    this.impactFlashLight.intensity = intensity;
  }

  private spawnShockwave(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    maxScale: number,
    horizontal: boolean,
  ) {
    for (let i = 0; i < this.shockwaves.length; i++) {
      const sw = this.shockwaves[i];
      if (!sw.active) {
        sw.active = true;
        sw.life = 0;
        sw.maxLife = 0.26;
        sw.maxScale = maxScale;
        sw.mesh.visible = true;
        sw.mesh.position.set(x, y, z + 0.12);
        sw.mesh.rotation.set(horizontal ? -Math.PI / 2 : 0, 0, 0);
        sw.mesh.scale.setScalar(0.3);
        (sw.mesh.material as THREE.MeshBasicMaterial).color.setHex(colorHex);
        (sw.mesh.material as THREE.MeshBasicMaterial).opacity = 0.95;
        return;
      }
    }
  }

  private updateShockwaves(dt: number) {
    for (let i = 0; i < this.shockwaves.length; i++) {
      const sw = this.shockwaves[i];
      if (!sw.active) continue;
      sw.life += dt;
      if (sw.life >= sw.maxLife) {
        sw.active = false;
        sw.mesh.visible = false;
        continue;
      }
      const p = sw.life / sw.maxLife;
      const eased = 1 - Math.pow(1 - p, 2);
      sw.mesh.scale.setScalar(0.35 + eased * sw.maxScale);
      (sw.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.92;
    }
  }

  private spawnSparks(x: number, y: number, z: number, colorHex: number, count: number) {
    let spawned = 0;
    for (let i = 0; i < this.sparks.length && spawned < count; i++) {
      const s = this.sparks[i];
      if (!s.active) {
        s.active = true;
        s.life = 0;
        s.maxLife = 0.24 + Math.random() * 0.18;
        s.mesh.visible = true;
        s.mesh.position.set(x, y, z);
        s.mesh.scale.setScalar(0.85 + Math.random() * 0.95);
        (s.mesh.material as THREE.MeshBasicMaterial).color.setHex(colorHex);
        (s.mesh.material as THREE.MeshBasicMaterial).opacity = 1;
        const angle = Math.random() * Math.PI * 2;
        const speed = 3.1 + Math.random() * 5.2;
        s.vx = Math.cos(angle) * speed;
        s.vy = (Math.random() - 0.12) * speed;
        s.vz = Math.sin(angle) * speed * 0.65;
        spawned++;
      }
    }
  }

  private updateSparks(dt: number) {
    for (let i = 0; i < this.sparks.length; i++) {
      const s = this.sparks[i];
      if (!s.active) continue;
      s.life += dt;
      if (s.life >= s.maxLife) {
        s.active = false;
        s.mesh.visible = false;
        continue;
      }
      s.mesh.position.x += s.vx * dt;
      s.mesh.position.y += s.vy * dt;
      s.mesh.position.z += s.vz * dt;
      s.vy -= 9.5 * dt;
      const t = 1 - s.life / s.maxLife;
      s.mesh.scale.setScalar(t * 1.15);
      (s.mesh.material as THREE.MeshBasicMaterial).opacity = t;
    }
  }

  private spawnSlashArc(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    facing: 1 | -1,
  ) {
    for (let i = 0; i < this.slashArcs.length; i++) {
      const sa = this.slashArcs[i];
      if (!sa.active) {
        sa.active = true;
        sa.life = 0;
        sa.maxLife = 0.22;
        sa.mesh.visible = true;
        sa.mesh.position.set(x, y, z + 0.14);
        sa.mesh.rotation.set(
          (Math.random() - 0.5) * 0.85,
          facing === 1 ? 0.2 : Math.PI - 0.2,
          (Math.random() - 0.5) * 1.4,
        );
        sa.mesh.scale.setScalar(0.55);
        (sa.mesh.material as THREE.MeshBasicMaterial).color.setHex(colorHex);
        (sa.mesh.material as THREE.MeshBasicMaterial).opacity = 0.95;
        return;
      }
    }
  }

  private updateSlashArcs(dt: number) {
    for (let i = 0; i < this.slashArcs.length; i++) {
      const sa = this.slashArcs[i];
      if (!sa.active) continue;
      sa.life += dt;
      if (sa.life >= sa.maxLife) {
        sa.active = false;
        sa.mesh.visible = false;
        continue;
      }
      const p = sa.life / sa.maxLife;
      sa.mesh.scale.setScalar(0.6 + p * 1.35);
      sa.mesh.rotation.z += dt * 7.5;
      (sa.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.95;
    }
  }

  private updateCamera(dt: number) {
    if (this.phase === 'intro') {
      const introProgress = 1 - Math.min(1, Math.max(0, this.phaseTimer / 1.45));
      const eased = 1 - Math.pow(1 - introProgress, 3);
      this.targetFov = THREE.MathUtils.lerp(36, 42, eased);
      if (Math.abs(this.camera.fov - this.targetFov) > 0.03) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, this.targetFov, 7, dt);
        this.camera.updateProjectionMatrix();
      }
      const sweepAngle = THREE.MathUtils.lerp(-0.55, 0, eased);
      const radius = THREE.MathUtils.lerp(6.8, 7.65, eased);
      _camTarget.set(
        Math.sin(sweepAngle) * radius,
        THREE.MathUtils.lerp(1.42, 1.98, eased),
        Math.cos(sweepAngle) * radius,
      );
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camTarget.x, 7.5, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camTarget.y, 7.5, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camTarget.z, 7.5, dt);
      _lookTarget.set(0, 1.32, 0);
      this.camera.lookAt(_lookTarget);
      return;
    }

    if (this.phase === 'matchEnd' && this.winnerSide !== 0) {
      this.targetFov = 38;
      if (Math.abs(this.camera.fov - this.targetFov) > 0.03) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, this.targetFov, 5, dt);
        this.camera.updateProjectionMatrix();
      }
      const victor = this.winnerSide === 1 ? this.p1 : this.p2;
      const orbitAngle = Math.sin(this.elapsed * 0.7) * 0.55;
      _camTarget.set(
        victor.x + Math.sin(orbitAngle) * 3.4,
        1.75,
        victor.z + Math.cos(orbitAngle) * 3.6,
      );
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camTarget.x, 4.5, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camTarget.y, 4.5, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camTarget.z, 4.5, dt);
      _lookTarget.set(victor.x, 1.32, victor.z);
      this.camera.lookAt(_lookTarget);
      return;
    }

    const midX = (this.p1.x + this.p2.x) * 0.5;
    const midY = Math.max(this.p1.y, this.p2.y) * 0.4 + 1.48;
    const midZ = (this.p1.z + this.p2.z) * 0.5;
    const sep = Math.hypot(this.p2.x - this.p1.x, this.p2.z - this.p1.z);

    this.camZoomBoost = THREE.MathUtils.damp(this.camZoomBoost, 0, 4.2, dt);
    this.cinematicSweep = THREE.MathUtils.damp(this.cinematicSweep, 0, 3.6, dt);
    const desiredDist = THREE.MathUtils.clamp(4.48 + sep * 0.68 - this.camZoomBoost, 3.25, 9.6);

    const anyHeavyActive =
      this.p1.activeMove?.soundWeight === 'electric' ||
      this.p2.activeMove?.soundWeight === 'electric' ||
      this.p1.activeMove?.soundWeight === 'launcher' ||
      this.p2.activeMove?.soundWeight === 'launcher';
    this.targetFov =
      40 + (anyHeavyActive ? 3.0 : 0) + this.camZoomBoost * 2.0 - (this.phase === 'ko' ? 4.5 : 0);
    if (Math.abs(this.camera.fov - this.targetFov) > 0.03) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, this.targetFov, 7, dt);
      this.camera.updateProjectionMatrix();
    }

    const koOrbit = this.phase === 'ko' ? Math.sin(this.elapsed * 3.1) * 1.4 : 0;
    const dynamicDriftX =
      Math.sin(this.elapsed * 0.42) * 0.22 +
      (this.p1.z - this.p2.z) * 0.14 +
      Math.sin(this.elapsed * 2.2) * this.cinematicSweep * 2.1 +
      koOrbit;
    const lowAngleOffset = this.cinematicSweep * -0.42 - (this.phase === 'ko' ? 0.3 : 0);
    _camTarget.set(midX + dynamicDriftX, midY + 0.38 + lowAngleOffset, midZ + desiredDist);
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camTarget.x, 8.5, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camTarget.y, 8.5, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camTarget.z, 8.5, dt);

    if (this.cameraShake > 0.002) {
      this.camera.position.x += (Math.random() - 0.5) * this.cameraShake;
      this.camera.position.y += (Math.random() - 0.5) * this.cameraShake;
      this.cameraShake = THREE.MathUtils.damp(this.cameraShake, 0, 14, dt);
    } else {
      this.cameraShake = 0;
    }

    _lookTarget.set(midX, midY - 0.14, midZ);
    this.camera.lookAt(_lookTarget);
  }

  private toHudFighter(f: FighterRuntime, opp: FighterRuntime): FighterHudSnapshot {
    return {
      id: f.profile.id,
      name: f.profile.name,
      title: f.profile.title,
      styleLabel: f.profile.styleLabel,
      hp: Math.ceil(f.hp),
      maxHp: f.maxHp,
      trailHp: f.trailHp,
      stamina: Math.round(f.stamina),
      maxStamina: f.maxStamina,
      exhausted: f.staminaExhausted,
      roundsWon: f.roundsWon,
      comboCount: f.comboCount,
      maxCombo: f.maxCombo,
      hitsLanded: f.hitsLanded,
      lastMoveName: f.lastMoveName,
      hitCallout: f.hitCallout,
      guarding: f.guarding,
      rageReady: f.rageMeter >= 100,
      finisherReady: this.isFinisherReady(f, opp),
      rageMeter: f.rageMeter,
      accentColor: f.profile.palette.primary,
    };
  }

  private emitHud() {
    if (!this.p1 || !this.p2) return;
    this.onHudUpdate({
      roundNumber: this.roundNumber,
      timer: Math.ceil(this.roundTimer),
      phase: this.phase,
      bannerText: this.bannerText,
      bannerSubtext: this.bannerSubtext,
      winnerSide: this.winnerSide,
      isMatchOver: this.phase === 'matchEnd',
      paused: this.paused,
      hitFlash: this.hitFlash,
      p1: this.toHudFighter(this.p1, this.p2),
      p2: this.toHudFighter(this.p2, this.p1),
      playMode: this.playMode,
      stageId: this.currentStage.id,
      stageName: this.currentStage.name,
      fps: this.currentFps,
      qualityTier: this.resolvedQuality,
      matchGoldCollected: this.matchGoldCollected,
      matchGemsCollected: this.matchGemsCollected,
      matchPointsCollected: this.matchPointsCollected,
      matchXpCollected: this.matchXpCollected,
      matchItemsCollected: this.matchItemsCollected,
      matchThrowsLanded: this.matchThrowsLanded,
      matchCountersLanded: this.matchCountersLanded,
      matchFinishersLanded: this.matchFinishersLanded,
      pickupToast: this.pickupToast,
      survivalWave: this.survivalWave,
    });
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLostEvt);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestoredEvt);

    this.p1.rig.dispose();
    this.p2.rig.dispose();
    this.arena?.dispose();
    this.collectibles.dispose();
    this.sparkGeo.dispose();
    this.shockwaveGeo.dispose();
    this.slashArcGeo.dispose();
    this.sparks.forEach((s) => (s.mesh.material as THREE.Material).dispose());
    this.shockwaves.forEach((sw) => (sw.mesh.material as THREE.Material).dispose());
    this.slashArcs.forEach((sa) => (sa.mesh.material as THREE.Material).dispose());
    this.composer?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
