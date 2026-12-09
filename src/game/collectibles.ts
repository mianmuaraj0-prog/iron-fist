import * as THREE from 'three';

export type CollectibleKind = 'gold' | 'points' | 'rage' | 'health' | 'gem' | 'surge';

export interface CollectiblePickupEvent {
  kind: CollectibleKind;
  collectorSide: 1 | 2;
  gold: number;
  gems: number;
  points: number;
  xp: number;
  rage: number;
  heal: number;
  label: string;
}

interface CollectibleSlot {
  active: boolean;
  kind: CollectibleKind;
  x: number;
  z: number;
  ttl: number;
  group: THREE.Group;
  tokenMesh: THREE.Mesh;
  haloMesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
}

const KIND_CONFIG: Record<
  CollectibleKind,
  {
    color: number;
    emissive: number;
    label: string;
    gold: number;
    gems: number;
    points: number;
    xp: number;
    rage: number;
    heal: number;
  }
> = {
  gold: {
    color: 0xfbbf24,
    emissive: 0xd97706,
    label: '+35 GOLD · +40 PTS',
    gold: 35,
    gems: 0,
    points: 40,
    xp: 12,
    rage: 0,
    heal: 0,
  },
  points: {
    color: 0x38bdf8,
    emissive: 0x0284c7,
    label: '+100 PTS · +22 XP',
    gold: 12,
    gems: 0,
    points: 100,
    xp: 22,
    rage: 0,
    heal: 0,
  },
  rage: {
    color: 0xf43f5e,
    emissive: 0xe11d48,
    label: 'RAGE ORB (+45%)',
    gold: 15,
    gems: 0,
    points: 50,
    xp: 15,
    rage: 45,
    heal: 0,
  },
  health: {
    color: 0x34d399,
    emissive: 0x059669,
    label: 'VITALITY TONIC (+20 HP)',
    gold: 10,
    gems: 0,
    points: 45,
    xp: 14,
    rage: 0,
    heal: 20,
  },
  gem: {
    color: 0x22d3ee,
    emissive: 0x0891b2,
    label: '+2 GEMS · +65 PTS',
    gold: 18,
    gems: 2,
    points: 65,
    xp: 18,
    rage: 0,
    heal: 0,
  },
  surge: {
    color: 0xc084fc,
    emissive: 0x9333ea,
    label: 'ARENA SURGE (+25% RAGE · +120 PTS)',
    gold: 25,
    gems: 1,
    points: 120,
    xp: 25,
    rage: 25,
    heal: 0,
  },
};

export class StageCollectiblePool {
  private slots: CollectibleSlot[] = [];
  private sharedTokenGeo: THREE.OctahedronGeometry;
  private sharedHaloGeo: THREE.TorusGeometry;
  private sharedRingGeo: THREE.RingGeometry;
  private spawnTimer = 1.9;

  constructor(scene: THREE.Scene) {
    this.sharedTokenGeo = new THREE.OctahedronGeometry(0.28, 1);
    this.sharedHaloGeo = new THREE.TorusGeometry(0.38, 0.025, 6, 20);
    this.sharedRingGeo = new THREE.RingGeometry(0.32, 0.46, 24);

    for (let i = 0; i < 5; i++) {
      const group = new THREE.Group();
      const tokenMat = new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xd97706,
        emissiveIntensity: 1.25,
        roughness: 0.18,
        metalness: 0.88,
      });
      const tokenMesh = new THREE.Mesh(this.sharedTokenGeo, tokenMat);
      tokenMesh.position.y = 0.74;
      group.add(tokenMesh);

      const haloMat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const haloMesh = new THREE.Mesh(this.sharedHaloGeo, haloMat);
      haloMesh.position.y = 0.74;
      group.add(haloMesh);

      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const ringMesh = new THREE.Mesh(this.sharedRingGeo, ringMat);
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.y = 0.03;
      group.add(ringMesh);

      group.visible = false;
      scene.add(group);
      this.slots.push({
        active: false,
        kind: 'gold',
        x: 0,
        z: 0,
        ttl: 0,
        group,
        tokenMesh,
        haloMesh,
        ringMesh,
      });
    }
  }

  public clearAll() {
    this.spawnTimer = 1.9;
    for (const s of this.slots) {
      s.active = false;
      s.group.visible = false;
    }
  }

  public update(
    dt: number,
    elapsed: number,
    activeCombat: boolean,
    p1: { x: number; y: number; z: number; hp: number },
    p2: { x: number; y: number; z: number; hp: number },
  ): CollectiblePickupEvent | null {
    if (!activeCombat) {
      return null;
    }

    this.spawnTimer -= dt;
    const activeCount = this.slots.filter((s) => s.active).length;
    if (this.spawnTimer <= 0 && activeCount < 3) {
      this.spawnTimer = 3.8 + Math.random() * 2.1;
      this.spawnRandom(p1, p2);
    }

    let pickedEvent: CollectiblePickupEvent | null = null;

    for (const slot of this.slots) {
      if (!slot.active) continue;
      slot.ttl -= dt;
      if (slot.ttl <= 0) {
        slot.active = false;
        slot.group.visible = false;
        continue;
      }

      const bob = 0.74 + Math.sin(elapsed * 4.2 + slot.x) * 0.14;
      slot.tokenMesh.rotation.y = elapsed * 2.8;
      slot.tokenMesh.position.y = bob;
      slot.haloMesh.position.y = bob;
      slot.haloMesh.rotation.x = Math.PI * 0.35 + Math.sin(elapsed * 2.1) * 0.25;
      slot.haloMesh.rotation.z = -elapsed * 2.2;
      const pulse = 1 + Math.sin(elapsed * 5.4) * 0.12;
      slot.ringMesh.scale.set(pulse, pulse, 1);

      const d1 = Math.hypot(p1.x - slot.x, p1.z - slot.z);
      const d2 = Math.hypot(p2.x - slot.x, p2.z - slot.z);

      if (d1 < 0.98 && p1.y < 1.35) {
        pickedEvent = this.consumeSlot(slot, 1);
        break;
      } else if (d2 < 0.98 && p2.y < 1.35) {
        pickedEvent = this.consumeSlot(slot, 2);
        break;
      }
    }

    return pickedEvent;
  }

  private spawnRandom(
    p1: { x: number; hp: number },
    p2: { x: number; hp: number },
  ) {
    const slot = this.slots.find((s) => !s.active);
    if (!slot) return;

    const r = Math.random();
    let kind: CollectibleKind = 'gold';
    if (r < 0.28) kind = 'gold';
    else if (r < 0.56) kind = 'points';
    else if (r < 0.72) kind = 'rage';
    else if (r < 0.84) kind = 'gem';
    else if (r < 0.92) kind = 'surge';
    else kind = p1.hp < 84 || p2.hp < 84 ? 'health' : 'gold';

    const midX = (p1.x + p2.x) * 0.5;
    const offsetX = (Math.random() - 0.5) * 6.4;
    const x = THREE.MathUtils.clamp(midX + offsetX, -6.4, 6.4);
    const z = (Math.random() - 0.5) * 3.0;

    const cfg = KIND_CONFIG[kind];
    slot.kind = kind;
    slot.x = x;
    slot.z = z;
    slot.ttl = 12.0;
    slot.active = true;
    slot.group.position.set(x, 0, z);
    slot.group.visible = true;

    const tMat = slot.tokenMesh.material as THREE.MeshStandardMaterial;
    tMat.color.setHex(cfg.color);
    tMat.emissive.setHex(cfg.emissive);
    const hMat = slot.haloMesh.material as THREE.MeshBasicMaterial;
    hMat.color.setHex(cfg.color);
    const rMat = slot.ringMesh.material as THREE.MeshBasicMaterial;
    rMat.color.setHex(cfg.color);
  }

  private consumeSlot(slot: CollectibleSlot, side: 1 | 2): CollectiblePickupEvent {
    const cfg = KIND_CONFIG[slot.kind];
    slot.active = false;
    slot.group.visible = false;
    return {
      kind: slot.kind,
      collectorSide: side,
      gold: cfg.gold,
      gems: cfg.gems,
      points: cfg.points,
      xp: cfg.xp,
      rage: cfg.rage,
      heal: cfg.heal,
      label: cfg.label,
    };
  }

  public dispose() {
    this.sharedTokenGeo.dispose();
    this.sharedHaloGeo.dispose();
    this.sharedRingGeo.dispose();
    for (const s of this.slots) {
      (s.tokenMesh.material as THREE.Material).dispose();
      (s.haloMesh.material as THREE.Material).dispose();
      (s.ringMesh.material as THREE.Material).dispose();
    }
  }
}
