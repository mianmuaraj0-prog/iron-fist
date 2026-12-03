import * as THREE from 'three';

export type CollectibleKind = 'gold' | 'points' | 'rage' | 'health';

export interface CollectiblePickupEvent {
  kind: CollectibleKind;
  collectorSide: 1 | 2;
  gold: number;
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
  ringMesh: THREE.Mesh;
}

const KIND_CONFIG: Record<
  CollectibleKind,
  { color: number; emissive: number; label: string; gold: number; points: number; xp: number; rage: number; heal: number }
> = {
  gold: {
    color: 0xfbbf24,
    emissive: 0xd97706,
    label: '+30 GOLD',
    gold: 30,
    points: 35,
    xp: 12,
    rage: 0,
    heal: 0,
  },
  points: {
    color: 0x38bdf8,
    emissive: 0x0284c7,
    label: '+90 PTS · +20 XP',
    gold: 10,
    points: 90,
    xp: 20,
    rage: 0,
    heal: 0,
  },
  rage: {
    color: 0xf43f5e,
    emissive: 0xe11d48,
    label: 'RAGE ORB (+45%)',
    gold: 15,
    points: 45,
    xp: 15,
    rage: 45,
    heal: 0,
  },
  health: {
    color: 0x34d399,
    emissive: 0x059669,
    label: 'VITALITY TONIC (+18 HP)',
    gold: 10,
    points: 40,
    xp: 12,
    rage: 0,
    heal: 18,
  },
};

export class StageCollectiblePool {
  private slots: CollectibleSlot[] = [];
  private sharedTokenGeo: THREE.OctahedronGeometry;
  private sharedRingGeo: THREE.RingGeometry;
  private spawnTimer = 2.4;

  constructor(scene: THREE.Scene) {
    this.sharedTokenGeo = new THREE.OctahedronGeometry(0.28, 1);
    this.sharedRingGeo = new THREE.RingGeometry(0.32, 0.44, 24);

    for (let i = 0; i < 4; i++) {
      const group = new THREE.Group();
      const tokenMat = new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xd97706,
        emissiveIntensity: 1.15,
        roughness: 0.2,
        metalness: 0.85,
      });
      const tokenMesh = new THREE.Mesh(this.sharedTokenGeo, tokenMat);
      tokenMesh.position.y = 0.72;
      group.add(tokenMesh);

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
        ringMesh,
      });
    }
  }

  public clearAll() {
    this.spawnTimer = 2.2;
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
    if (this.spawnTimer <= 0 && activeCount < 2) {
      this.spawnTimer = 4.8 + Math.random() * 2.5;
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

      slot.tokenMesh.rotation.y = elapsed * 2.6;
      slot.tokenMesh.position.y = 0.72 + Math.sin(elapsed * 4.2 + slot.x) * 0.14;
      const pulse = 1 + Math.sin(elapsed * 5.4) * 0.12;
      slot.ringMesh.scale.set(pulse, pulse, 1);

      const d1 = Math.hypot(p1.x - slot.x, p1.z - slot.z);
      const d2 = Math.hypot(p2.x - slot.x, p2.z - slot.z);

      if (d1 < 0.95 && p1.y < 1.35) {
        pickedEvent = this.consumeSlot(slot, 1);
        break;
      } else if (d2 < 0.95 && p2.y < 1.35) {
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
    if (r < 0.36) kind = 'gold';
    else if (r < 0.68) kind = 'points';
    else if (r < 0.85) kind = 'rage';
    else kind = p1.hp < 82 || p2.hp < 82 ? 'health' : 'gold';

    const midX = (p1.x + p2.x) * 0.5;
    const offsetX = (Math.random() - 0.5) * 6.2;
    const x = THREE.MathUtils.clamp(midX + offsetX, -6.2, 6.2);
    const z = (Math.random() - 0.5) * 3.0;

    const cfg = KIND_CONFIG[kind];
    slot.kind = kind;
    slot.x = x;
    slot.z = z;
    slot.ttl = 11.5;
    slot.active = true;
    slot.group.position.set(x, 0, z);
    slot.group.visible = true;

    const tMat = slot.tokenMesh.material as THREE.MeshStandardMaterial;
    tMat.color.setHex(cfg.color);
    tMat.emissive.setHex(cfg.emissive);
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
      points: cfg.points,
      xp: cfg.xp,
      rage: cfg.rage,
      heal: cfg.heal,
      label: cfg.label,
    };
  }

  public dispose() {
    this.sharedTokenGeo.dispose();
    this.sharedRingGeo.dispose();
    for (const s of this.slots) {
      (s.tokenMesh.material as THREE.Material).dispose();
      (s.ringMesh.material as THREE.Material).dispose();
    }
  }
}
