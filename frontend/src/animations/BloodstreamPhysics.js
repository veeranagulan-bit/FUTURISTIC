import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { createHullVertices } from './BloodCell';
import { seededRandom } from './bloodstreamConfig';

const FIXED_TIMESTEP = 1 / 90;
let rapierInitPromise = null;

export function initRapier() {
  if (!rapierInitPromise) {
    rapierInitPromise = RAPIER.init();
  }
  return rapierInitPromise;
}

export function appearanceScale(z, appearanceRange = 22) {
  return THREE.MathUtils.smoothstep(z, -56, -56 + appearanceRange);
}

export function createLane(index) {
  const rand = seededRandom(index * 607 + 1049);
  const quadrant = index % 4;
  const sx = quadrant < 2 ? 1 : -1;
  const sy = quadrant % 2 === 0 ? 1 : -1;
  return {
    coverage: ((index * 7) % 10 + 0.5) / 10,
    outerX: sx * (0.4 + rand() * 0.43),
    outerY: sy * (0.4 + rand() * 0.43),
    innerX: (rand() - 0.5) * 1.05,
    innerY: (rand() - 0.5) * 1.05,
    phase: rand() * Math.PI * 2,
    frequency: 0.7 + rand() * 0.6,
  };
}

function viewBoundsAtZ(cameraSettings, aspect, z) {
  const tangent = Math.tan(THREE.MathUtils.degToRad(cameraSettings.fov) / 2) / cameraSettings.zoom;
  const halfH = Math.max(1.5, 16 - z) * tangent;
  return { width: halfH * aspect, height: halfH, tangent };
}

function sampleLane(lane, time, flow, isPeripheral) {
  const chaos = flow.chaos;
  const phase = lane.phase;
  const t = time * lane.frequency;
  const spreadFactor = THREE.MathUtils.clamp(0.85 + (flow.spread - 1) * 0.15, 0.75, 1.05);
  const baseX = isPeripheral ? lane.outerX : lane.innerX;
  const baseY = isPeripheral ? lane.outerY : lane.innerY;

  return {
    x: spreadFactor * baseX + chaos * (Math.sin(t * 0.24 + phase) * 0.115 + Math.sin(t * 0.51 + phase * 2) * 0.045),
    y: spreadFactor * baseY + chaos * (Math.cos(t * 0.21 + phase) * 0.11 + Math.sin(t * 0.43 + phase * 3) * 0.04),
    dx: chaos * lane.frequency * (Math.cos(t * 0.24 + phase) * 0.115 * 0.24 + Math.cos(t * 0.51 + phase * 2) * 0.045 * 0.51),
    dy: chaos * lane.frequency * (-Math.sin(t * 0.21 + phase) * 0.11 * 0.21 + Math.cos(t * 0.43 + phase * 3) * 0.04 * 0.43),
  };
}

function makePose() {
  return { position: new THREE.Vector3(), rotation: new THREE.Quaternion() };
}

function copyBodyPose(record, target) {
  const t = record.body.translation();
  const r = record.body.rotation();
  target.position.set(t.x, t.y, t.z);
  target.rotation.set(r.x, r.y, r.z, r.w);
}

/**
 * Rapier3D physics simulation for the bloodstream (hero cell + 65 primary + 85 small cells)
 * Preserved directly from blood-lab.html (class E).
 */
export class BloodstreamPhysics {
  constructor(settings, cellData, smallData, aspect = 16 / 9) {
    this.settings = settings;
    this.aspect = aspect;
    this.random = seededRandom(1938);
    this.world = new RAPIER.World({ x: 0, y: 0, z: 0 });
    this.world.timestep = FIXED_TIMESTEP;
    this.world.numSolverIterations = 6;
    this.world.maxCcdSubsteps = 4;
    this.events = new RAPIER.EventQueue(true);
    this.colliderRecords = new Map();
    this.accumulator = 0;
    this.time = 0;
    this.recycleCount = 0;
    this.heroHitCount = 0;
    this.heroLargeHitCount = 0;
    this.impactPulse = 0;
    this.heroRestRotation = new THREE.Quaternion();
    this.heroRotationError = new THREE.Quaternion();
    this.heroInverseRotation = new THREE.Quaternion();
    this.lastSpread = settings.flow.spread;

    this.hero = this.createBody({ x: 0, y: 0, z: 1.8, phase: 0, pace: 1 }, 'hero');
    this.cells = cellData.map((d, i) => this.createBody(d, 'cell', i));
    this.smallCells = smallData.map((d, i) => this.createBody(d, 'small', i));
    this.records = [...this.cells, ...this.smallCells];

    this.sync('all');
    this.records.forEach((rec) => {
      this.setFlowVelocity(rec);
      this.snap(rec);
    });
  }

  createBody(data, kind, index = 0) {
    const isHero = kind === 'hero';
    const rot = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(data.rx ?? data.phase, data.ry ?? data.phase * 0.7, data.rz ?? data.phase)
    );
    const desc = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(data.x * this.settings.flow.spread, data.y * this.settings.flow.spread, data.z)
      .setRotation(rot)
      .setCanSleep(false)
      .setCcdEnabled(true)
      .setAngularDamping(isHero ? 0 : 0.22)
      .setLinearDamping(0);

    return {
      body: this.world.createRigidBody(desc),
      data,
      kind,
      collider: null,
      active: true,
      scale: 1,
      colliderScale: 0,
      previous: makePose(),
      current: makePose(),
      rendered: makePose(),
      aimSeed: seededRandom(index * 119 + 37)(),
      hasHitHero: false,
      aimOffset: { x: Math.cos(data.phase * 1.7) * 0.95, y: Math.sin(data.phase * 1.7) * 0.7 },
      targetHero: false,
      lastHit: -10,
      passedHero: !!data.lane && data.z > 3.3,
    };
  }

  snap(rec) {
    copyBodyPose(rec, rec.current);
    rec.previous.position.copy(rec.current.position);
    rec.previous.rotation.copy(rec.current.rotation);
    rec.rendered.position.copy(rec.current.position);
    rec.rendered.rotation.copy(rec.current.rotation);
  }

  isPeripheral(rec) {
    return !!rec.data.lane && rec.data.lane.coverage < this.settings.flow.edgeCoverage;
  }

  setAspect(aspect) {
    this.aspect = aspect;
  }

  distribute() {
    for (const rec of this.records) {
      if (!rec.data.lane || !rec.active) continue;
      const pos = rec.body.translation();
      const next = this.streamPosition(rec, pos.z);
      rec.body.setTranslation(next, true);
      this.setFlowVelocity(rec);
      this.snap(rec);
    }
  }

  streamPosition(rec, z) {
    const { flow, camera, cell } = this.settings;
    if (rec.targetHero && z < this.heroAnchor.z - 1) {
      const dirRad = THREE.MathUtils.degToRad(flow.direction);
      const dz = this.heroAnchor.z - z;
      return {
        x: this.heroAnchor.x + rec.aimOffset.x - Math.cos(dirRad) * dz * 0.09,
        y: this.heroAnchor.y + rec.aimOffset.y - Math.sin(dirRad) * dz * 0.09,
        z,
      };
    }
    const laneSample = sampleLane(
      rec.data.lane,
      this.time,
      flow,
      this.isPeripheral(rec) || rec.hasHitHero || rec.passedHero
    );
    const bounds = viewBoundsAtZ(camera, this.aspect, z);
    const push = THREE.MathUtils.smoothstep(z, 2, 12) * cell.radius * rec.scale * 1.35;
    return {
      x: laneSample.x * bounds.width + Math.sign(rec.data.lane.outerX) * push,
      y: laneSample.y * bounds.height + Math.sign(rec.data.lane.outerY) * push,
      z,
    };
  }

  scaleFor(rec) {
    const { flow, particles } = this.settings;
    if (rec.kind === 'hero') return flow.heroScale;
    if (rec.kind === 'small') return rec.data.scale * particles.smallSize;
    return rec.data.scale * (1 + (rec.data.tint - 0.5) * flow.sizeVariation);
  }

  updateShape(rec, scale) {
    const verts = createHullVertices(this.settings.cell, Math.max(Math.min(rec.scale, 0.015), scale));
    if (rec.collider) {
      rec.collider.setShape(new RAPIER.ConvexPolyhedron(verts));
    } else {
      const desc = RAPIER.ColliderDesc.convexHull(verts);
      if (!desc) throw new Error('Could not create a cell collision hull');
      rec.collider = this.world.createCollider(desc, rec.body);
      this.colliderRecords.set(rec.collider.handle, rec);
      if (rec.kind === 'hero') {
        rec.collider.setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);
      }
    }
    rec.colliderScale = scale;
    rec.collider.setMass(rec.kind === 'hero' ? this.settings.physics.heroMass : Math.max(0.003, scale ** 3));
    rec.collider.setContactSkin(Math.min(0.012, this.settings.cell.radius * scale * 0.008));
    this.applyContactSettings(rec);
  }

  applyContactSettings(rec) {
    const { physics } = this.settings;
    rec.collider.setRestitution(physics.restitution);
    rec.collider.setFriction(physics.friction);
    rec.collider.setSensor(!physics.enabled || (rec.kind === 'hero' && !physics.heroCollisions));
  }

  sync(changedKey) {
    const { flow, physics } = this.settings;
    const shapeChanged =
      changedKey === 'all' ||
      [
        'cell.radius',
        'cell.thickness',
        'cell.dent',
        'cell.rim',
        'cell.asymmetry',
        'flow.heroScale',
        'flow.sizeVariation',
        'particles.smallSize',
      ].includes(changedKey);
    const spreadRatio = flow.spread / this.lastSpread;
    const all = [this.hero, ...this.records];

    for (const rec of all) {
      const enabled =
        rec.kind === 'hero' ||
        (!flow.single &&
          (rec.kind === 'cell'
            ? this.cells.indexOf(rec) < flow.count
            : this.smallCells.indexOf(rec) < this.settings.particles.smallCount));
      if (enabled && !rec.active) this.recycle(rec);
      rec.active = enabled;
      rec.body.setEnabled(enabled);

      if (rec.kind !== 'hero' && spreadRatio !== 1 && !rec.data.lane) {
        const pos = rec.body.translation();
        rec.body.setTranslation({ x: pos.x * spreadRatio, y: pos.y * spreadRatio, z: pos.z }, true);
        this.snap(rec);
      }

      rec.scale = this.scaleFor(rec);
      rec.targetHero =
        rec.kind === 'cell' &&
        !rec.hasHitHero &&
        !rec.passedHero &&
        !this.isPeripheral(rec) &&
        rec.aimSeed < physics.heroTargeting;

      if (shapeChanged || !rec.collider) {
        const app = rec.kind === 'hero' ? 1 : appearanceScale(rec.body.translation().z, physics.appearance);
        this.updateShape(rec, rec.scale * Math.max(0.015, app));
      }
      this.applyContactSettings(rec);
    }

    this.lastSpread = flow.spread;
    const anchor = { x: 0, y: 0, z: 1.8 };
    const resetHero =
      !this.heroAnchor ||
      changedKey === 'all' ||
      changedKey === 'flow.single' ||
      changedKey.startsWith('flow.heroTilt');
    this.heroAnchor = anchor;
    this.heroRestRotation.setFromEuler(
      new THREE.Euler(
        THREE.MathUtils.degToRad(flow.heroTiltX),
        THREE.MathUtils.degToRad(flow.heroTiltY),
        THREE.MathUtils.degToRad(flow.heroTiltZ)
      )
    );
    if (resetHero) {
      this.hero.body.setTranslation(anchor, true);
      this.hero.body.setRotation(this.heroRestRotation, true);
      this.hero.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      this.hero.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      this.snap(this.hero);
    }
    if (changedKey === 'physics.heroMass') {
      this.hero.collider.setMass(physics.heroMass);
    }
  }

  restoreHero() {
    const { heroReturn, heroDamping } = this.settings.physics;
    const body = this.hero.body;
    const pos = body.translation();
    const vel = body.linvel();
    const rot = body.rotation();
    const ang = body.angvel();

    const dx = this.heroAnchor.x - pos.x;
    const dy = this.heroAnchor.y - pos.y;
    const dz = this.heroAnchor.z - pos.z;

    this.heroInverseRotation.set(rot.x, rot.y, rot.z, rot.w).invert();
    const err = this.heroRotationError
      .copy(this.heroRestRotation)
      .multiply(this.heroInverseRotation)
      .normalize();
    if (err.w < 0) err.set(-err.x, -err.y, -err.z, -err.w);

    const sinHalf = Math.hypot(err.x, err.y, err.z);
    const angle = 2 * Math.atan2(sinHalf, err.w);
    const factor = sinHalf > 1e-8 ? angle / sinHalf : 2;

    if (
      Math.hypot(dx, dy, dz) < 15e-5 &&
      angle < 15e-5 &&
      Math.hypot(vel.x, vel.y, vel.z) < 0.001 &&
      Math.hypot(ang.x, ang.y, ang.z) < 0.001
    ) {
      body.setTranslation(this.heroAnchor, false);
      body.setRotation(this.heroRestRotation, false);
      body.setLinvel({ x: 0, y: 0, z: 0 }, false);
      body.setAngvel({ x: 0, y: 0, z: 0 }, false);
      return;
    }

    const stiffness = heroReturn * heroReturn;
    const damping = 2 * heroDamping * heroReturn;
    body.setLinvel(
      {
        x: vel.x + (dx * stiffness - vel.x * damping) * FIXED_TIMESTEP,
        y: vel.y + (dy * stiffness - vel.y * damping) * FIXED_TIMESTEP,
        z: vel.z + (dz * stiffness - vel.z * damping) * FIXED_TIMESTEP,
      },
      true
    );
    body.setAngvel(
      {
        x: ang.x + (err.x * factor * stiffness - ang.x * damping) * FIXED_TIMESTEP,
        y: ang.y + (err.y * factor * stiffness - ang.y * damping) * FIXED_TIMESTEP,
        z: ang.z + (err.z * factor * stiffness - ang.z * damping) * FIXED_TIMESTEP,
      },
      true
    );
  }

  flowVelocity(rec) {
    const { flow, particles } = this.settings;
    const isSmall = rec.kind === 'small';
    const speed = (isSmall ? particles.smallSpeed : flow.speed) * 3.6 * rec.data.pace;
    const dirRad = THREE.MathUtils.degToRad(flow.direction);
    const phase = rec.data.phase;
    const swirl = flow.swirl;
    const turb = isSmall ? particles.turbulence * 0.3 : flow.turbulence;
    const pos = rec.body.translation();

    const boundX = Math.max(0, Math.abs(pos.x) - 10 * flow.spread) * -Math.sign(pos.x) * 0.65;
    const boundY = Math.max(0, Math.abs(pos.y) - 7 * flow.spread) * -Math.sign(pos.y) * 0.65;

    const vel = {
      x:
        Math.cos(dirRad) * speed * 0.09 +
        Math.sin(this.time * 0.4 + phase) * swirl * 0.42 +
        Math.sin(this.time * 0.8 + phase * 2) * turb * 0.2 +
        boundX,
      y:
        Math.sin(dirRad) * speed * 0.09 +
        Math.cos(this.time * 0.32 + phase) * swirl * 0.3 +
        Math.cos(this.time * 0.7 + phase * 2) * turb * 0.16 +
        boundY,
      z: speed,
    };

    if (rec.data.lane && !rec.targetHero && speed > 0.01) {
      const sample = sampleLane(
        rec.data.lane,
        this.time,
        flow,
        this.isPeripheral(rec) || rec.hasHitHero || rec.passedHero
      );
      const bounds = viewBoundsAtZ(this.settings.camera, this.aspect, pos.z);
      const target = this.streamPosition(rec, pos.z);
      const c = THREE.MathUtils.clamp((pos.z - 2) / 10, 0, 1);
      const pushVel = ((6 * c * (1 - c)) / 10) * speed * this.settings.cell.radius * rec.scale * 1.35;

      vel.x =
        sample.dx * bounds.width -
        sample.x * bounds.tangent * this.aspect * speed +
        (target.x - pos.x) * 0.55 +
        Math.sign(rec.data.lane.outerX) * pushVel;
      vel.y =
        sample.dy * bounds.height -
        sample.y * bounds.tangent * speed +
        (target.y - pos.y) * 0.55 +
        Math.sign(rec.data.lane.outerY) * pushVel;
      vel.z = speed * (1 + Math.sin(this.time * 0.29 + phase) * flow.chaos * 0.14);
      return vel;
    }

    if (rec.targetHero && speed > 0.01 && pos.z < this.heroAnchor.z - 0.5) {
      const hPos = this.hero.body.translation();
      const timeToHero = Math.max((hPos.z - pos.z) / speed, 0.4);
      const vx = (hPos.x + rec.aimOffset.x - pos.x) / timeToHero;
      const vy = (hPos.y + rec.aimOffset.y - pos.y) / timeToHero;
      vel.x = THREE.MathUtils.lerp(vel.x, THREE.MathUtils.clamp(vx, -speed * 0.8, speed * 0.8), 0.92);
      vel.y = THREE.MathUtils.lerp(vel.y, THREE.MathUtils.clamp(vy, -speed * 0.8, speed * 0.8), 0.92);
    }

    return vel;
  }

  setFlowVelocity(rec) {
    rec.body.setLinvel(this.flowVelocity(rec), true);
    const rotSpeed = rec.kind === 'small' ? this.settings.particles.smallRotation : this.settings.flow.rotation;
    const phase = rec.data.phase;
    rec.body.setAngvel(
      {
        x: Math.sin(phase) * rotSpeed,
        y: Math.cos(phase) * rotSpeed * 0.7,
        z: Math.sin(phase * 2) * rotSpeed * 0.55,
      },
      true
    );
  }

  recycle(rec) {
    const { flow } = this.settings;
    const rand = this.random;
    rec.hasHitHero = false;
    rec.passedHero = false;
    rec.targetHero =
      rec.kind === 'cell' && !this.isPeripheral(rec) && rec.aimSeed < this.settings.physics.heroTargeting;

    const targetHero = rec.targetHero;
    const z = -58 - rand() * 5;
    const dirRad = THREE.MathUtils.degToRad(flow.direction);
    const dz = this.heroAnchor.z - z;
    const angle = rand() * Math.PI * 2;
    const aimR = this.settings.cell.radius * flow.heroScale * (0.25 + rand() * 0.55);

    rec.aimOffset.x = Math.cos(angle) * aimR;
    rec.aimOffset.y = Math.sin(angle) * aimR * 0.8;

    const x =
      this.heroAnchor.x +
      (targetHero ? rec.aimOffset.x + (rand() - 0.5) : (rand() - 0.5) * 23 * flow.spread) -
      (targetHero ? Math.cos(dirRad) * dz * 0.09 : 0);
    const y =
      this.heroAnchor.y +
      (targetHero ? rec.aimOffset.y + (rand() - 0.5) : (rand() - 0.5) * 15 * flow.spread) -
      (targetHero ? Math.sin(dirRad) * dz * 0.09 : 0);

    rec.body.setTranslation(rec.data.lane ? this.streamPosition(rec, z) : { x, y, z }, true);
    rec.body.setRotation(
      new THREE.Quaternion().setFromEuler(
        new THREE.Euler(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI)
      ),
      true
    );
    this.setFlowVelocity(rec);
    this.snap(rec);
    this.recycleCount++;
  }

  tick() {
    const { physics, flow, particles } = this.settings;
    const linLerp = 1 - Math.exp(-physics.drag * FIXED_TIMESTEP);
    const angLerp = 1 - Math.exp(-0.55 * FIXED_TIMESTEP);

    this.restoreHero();
    const prevHeroVel = this.hero.body.linvel();
    const prevHeroAng = this.hero.body.angvel();
    this.hero.previous.position.copy(this.hero.current.position);
    this.hero.previous.rotation.copy(this.hero.current.rotation);

    for (const rec of this.records) {
      if (!rec.active) continue;
      const pos = rec.body.translation();
      const bounds = viewBoundsAtZ(this.settings.camera, this.aspect, pos.z);
      if (rec.data.lane && pos.z > this.heroAnchor.z + 1.5) {
        rec.passedHero = true;
        rec.targetHero = false;
      }
      if (
        pos.z > 20 + this.settings.cell.radius * rec.scale ||
        Math.abs(pos.x) > Math.max(40, bounds.width * 1.6) ||
        Math.abs(pos.y) > Math.max(30, bounds.height * 1.6)
      ) {
        this.recycle(rec);
      }

      rec.previous.position.copy(rec.current.position);
      rec.previous.rotation.copy(rec.current.rotation);

      const curVel = rec.body.linvel();
      const targetVel = this.flowVelocity(rec);
      rec.body.setLinvel(
        {
          x: THREE.MathUtils.lerp(curVel.x, targetVel.x, linLerp),
          y: THREE.MathUtils.lerp(curVel.y, targetVel.y, linLerp),
          z: THREE.MathUtils.lerp(curVel.z, targetVel.z, linLerp),
        },
        true
      );

      const curAng = rec.body.angvel();
      const rotSpeed = rec.kind === 'small' ? particles.smallRotation : flow.rotation;
      const phase = rec.data.phase;
      rec.body.setAngvel(
        {
          x: THREE.MathUtils.lerp(curAng.x, Math.sin(phase) * rotSpeed, angLerp),
          y: THREE.MathUtils.lerp(curAng.y, Math.cos(phase) * rotSpeed * 0.7, angLerp),
          z: THREE.MathUtils.lerp(curAng.z, Math.sin(phase * 2) * rotSpeed * 0.55, angLerp),
        },
        true
      );

      const app = appearanceScale(rec.body.translation().z, physics.appearance);
      const desiredScale = rec.scale * Math.max(0.015, app);
      if (
        Math.abs(desiredScale - rec.colliderScale) > Math.max(0.001, rec.scale * 0.045) ||
        (app === 1 && rec.colliderScale !== rec.scale)
      ) {
        this.updateShape(rec, desiredScale);
      }
    }

    this.impactPulse *= Math.exp(-0.042222222222222223);
    this.world.step(this.events);

    let hitHero = false;
    this.events.drainCollisionEvents((h1, h2, started) => {
      if (!started || !physics.enabled || !physics.heroCollisions) return;
      const other =
        h1 === this.hero.collider.handle ? h2 : h2 === this.hero.collider.handle ? h1 : null;
      const rec = this.colliderRecords.get(other);
      if (!rec || rec.kind === 'hero' || this.time - rec.lastHit < 0.5) return;
      rec.hasHitHero = true;
      rec.targetHero = false;
      rec.lastHit = this.time;
      this.heroHitCount++;
      if (rec.kind === 'cell') this.heroLargeHitCount++;
      hitHero = true;
    });

    if (hitHero) {
      const hVel = this.hero.body.linvel();
      const hAng = this.hero.body.angvel();
      const imp = physics.heroImpact;
      const dVel = new THREE.Vector3(hVel.x - prevHeroVel.x, hVel.y - prevHeroVel.y, hVel.z - prevHeroVel.z).multiplyScalar(imp);
      const dAng = new THREE.Vector3(hAng.x - prevHeroAng.x, hAng.y - prevHeroAng.y, hAng.z - prevHeroAng.z).multiplyScalar(imp);
      this.impactPulse = Math.min(1, Math.max(this.impactPulse, dVel.length() * 2 + dAng.length()));
      dVel.add(new THREE.Vector3(prevHeroVel.x, prevHeroVel.y, prevHeroVel.z)).clampLength(0, 2.5);
      dAng.add(new THREE.Vector3(prevHeroAng.x, prevHeroAng.y, prevHeroAng.z)).clampLength(0, 2.2);
      this.hero.body.setLinvel(dVel, true);
      this.hero.body.setAngvel(dAng, true);
    }

    this.time += FIXED_TIMESTEP;
    copyBodyPose(this.hero, this.hero.current);
    for (const rec of this.records) {
      if (rec.active) copyBodyPose(rec, rec.current);
    }
  }

  step(dt) {
    this.accumulator += Math.min(Math.max(dt, 0), 0.1);
    while (this.accumulator + 1e-10 >= FIXED_TIMESTEP) {
      this.tick();
      this.accumulator = Math.max(0, this.accumulator - FIXED_TIMESTEP);
    }
    const alpha = this.accumulator / FIXED_TIMESTEP;
    for (const rec of [this.hero, ...this.records]) {
      if (rec.active) {
        rec.rendered.position.lerpVectors(rec.previous.position, rec.current.position, alpha);
        rec.rendered.rotation.slerpQuaternions(rec.previous.rotation, rec.current.rotation, alpha);
      }
    }
  }

  dispose() {
    this.events.free();
    this.world.free();
  }
}

// Vision HUD overlay (class M in blood-lab.html)
const MAX_CARDS = 16;
const MAX_GLYPHS = 700;
const formatSigned = (val) => `${val >= 0 ? '+' : '-'}${Math.abs(val).toFixed(2)}`;

class DynamicLines {
  constructor(capacity, color, opacity) {
    this.data = new Float32Array(capacity * 6);
    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(this.data, 3).setUsage(THREE.DynamicDrawUsage)
    );
    this.material = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthTest: true,
      depthWrite: false,
      toneMapped: false,
    });
    this.object = new THREE.LineSegments(this.geometry, this.material);
    this.object.frustumCulled = false;
    this.count = 0;
  }
  clear() {
    this.count = 0;
  }
  segment(x1, y1, x2, y2, z = 0) {
    const offset = this.count * 6;
    if (offset + 6 > this.data.length) return;
    this.data.set([x1, y1, z, x2, y2, z], offset);
    this.count++;
  }
  commit() {
    this.geometry.setDrawRange(0, this.count * 2);
    this.geometry.attributes.position.needsUpdate = true;
  }
}

function createGlyphAtlas() {
  const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ+-./:_%()[]?';
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  ctx.font = '600 48px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 48; i++) {
    ctx.fillText(chars[i], (i % 16) * 32 + 16, Math.floor(i / 16) * 64 + 48);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;

  const positions = new Float32Array(MAX_GLYPHS * 12);
  const uvs = new Float32Array(MAX_GLYPHS * 8);
  const indices = new Uint16Array(MAX_GLYPHS * 6);
  for (let i = 0; i < MAX_GLYPHS; i++) {
    indices.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2).setUsage(THREE.DynamicDrawUsage));
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));

  const material = new THREE.MeshBasicMaterial({
    map: texture,
    color: '#c2d2d5',
    transparent: true,
    opacity: 0.7,
    depthTest: true,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;

  return { chars, cols: 16, rows: 3, positions, uvs, geometry, material, mesh, texture, count: 0 };
}

export class VisionHUD {
  constructor(settings) {
    this.settings = settings;
    this.scene = new THREE.Scene();
    this.root = new THREE.Group();
    this.plane = new THREE.Group();
    this.scene.add(this.root);
    this.root.add(this.plane);

    this.random = seededRandom(513);
    this.nodes = [];
    this.analysisTime = 0;
    this.lastTime = 0;
    this.cameraLocal = new THREE.Vector3();
    this.inverse = new THREE.Quaternion();
    this.euler = new THREE.Euler();
    this.dummy = new THREE.Object3D();
    this.front = 1;

    this.frame = new DynamicLines(700, settings.vision.color, 0.4);
    this.ticks = new DynamicLines(250, settings.vision.color, 0.65);
    this.links = new DynamicLines(60, settings.vision.color, 0.2);
    this.markers = new DynamicLines(192, settings.vision.color, 0.8);
    this.scan = new DynamicLines(6, settings.vision.color, 0.3);
    this.links.object.renderOrder = 1;
    this.scan.object.renderOrder = 1;
    this.markers.object.renderOrder = 4;

    this.glyphs = createGlyphAtlas();
    this.cards = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        color: settings.vision.backgroundColor,
        transparent: true,
        opacity: 0.38,
        depthTest: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
      MAX_CARDS
    );
    this.cards.frustumCulled = false;
    this.cards.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.cards.renderOrder = 3;

    this.plane.add(
      this.frame.object,
      this.ticks.object,
      this.links.object,
      this.scan.object,
      this.cards,
      this.markers.object,
      this.glyphs.mesh
    );
    this.sync();
  }

  target(index) {
    const r = (0.4 + this.random() * 0.5) * this.settings.cell.radius;
    const step = (Math.PI * 2) / this.settings.vision.markers;
    const angle = index * step + (this.random() - 0.5) * step * 0.8;
    return { x: Math.cos(angle) * r, y: Math.sin(angle) * r };
  }

  sync() {
    const { vision, cell } = this.settings;
    this.half = cell.radius * vision.margin;
    this.frame.clear();
    this.ticks.clear();
    const h = this.half;
    const dash = h / 65;

    for (let x = -h; x < h; x += dash * 3) {
      this.frame.segment(x, h, Math.min(x + dash, h), h);
      this.frame.segment(x, -h, Math.min(x + dash, h), -h);
    }
    for (let y = -h; y < h; y += dash * 4) {
      this.frame.segment(-h, y, -h, Math.min(y + dash, h));
      this.frame.segment(h, y, h, Math.min(y + dash, h));
    }
    for (let i = 0; i <= vision.ticks; i++) {
      const x = -h + (i / vision.ticks) * h * 2;
      const len = h * (i % 10 === 0 ? 0.055 : i % 5 === 0 ? 0.033 : 0.015);
      this.ticks.segment(x, h, x, h + len);
      this.ticks.segment(x, -h, x, -h - len);
    }
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        this.ticks.segment(sx * h, sy * h, sx * (h - h * 0.085), sy * h);
        this.ticks.segment(sx * h, sy * h, sx * h, sy * (h - h * 0.085));
      }
    }
    this.frame.commit();
    this.ticks.commit();

    this.surfaceDepth = 0;
    for (let i = 0; i <= 64; i++) {
      const phi = ((i / 64) * Math.PI) / 2;
      const s2 = Math.sin(phi) ** 2;
      const prof = 1 - cell.dent + cell.dent * ((2.2 + cell.rim * 0.9) * s2 - (0.8 + cell.rim * 0.5) * s2 * s2);
      this.surfaceDepth = Math.max(this.surfaceDepth, cell.thickness * Math.cos(phi) * prof);
    }
    this.surfaceDepth *= 1 + cell.asymmetry;

    if (this.nodes.length !== vision.markers) {
      this.nodes = Array.from({ length: vision.markers }, (_, i) => {
        const angle = (i / vision.markers) * Math.PI * 2 + 0.1;
        const pos = { x: Math.cos(angle) * cell.radius * 0.68, y: Math.sin(angle) * cell.radius * 0.68 };
        return {
          ...pos,
          from: { ...pos },
          to: this.target(i),
          start: this.analysisTime,
          duration: 2 + this.random() * 3,
          phase: this.random() * 6.28,
        };
      });
    } else if (this.nodeRadius && this.nodeRadius !== cell.radius) {
      const ratio = cell.radius / this.nodeRadius;
      for (const n of this.nodes) {
        n.x *= ratio;
        n.y *= ratio;
        n.from.x *= ratio;
        n.from.y *= ratio;
        n.to.x *= ratio;
        n.to.y *= ratio;
      }
    }
    this.nodeRadius = cell.radius;

    for (const line of [this.frame, this.ticks, this.links, this.markers, this.scan]) {
      line.material.color.set(vision.color);
    }
    this.glyphs.material.color.set(vision.textColor);
    this.cards.material.color.set(vision.backgroundColor);
    this.root.visible = vision.enabled;
  }

  text(str, x, y, size) {
    const g = this.glyphs;
    const w = size * 0.6;
    for (const ch of str) {
      if (ch !== ' ' && g.count < MAX_GLYPHS) {
        const idx = Math.max(0, g.chars.indexOf(ch));
        const slot = g.count++;
        g.positions.set([x, y, 0.004, x + w, y, 0.004, x + w, y + size, 0.004, x, y + size, 0.004], slot * 12);
        const u0 = (idx % g.cols) / g.cols;
        const u1 = u0 + 1 / g.cols;
        const v1 = 1 - Math.floor(idx / g.cols) / g.rows;
        const v0 = v1 - 1 / g.rows;
        g.uvs.set([u0, v0, u1, v0, u1, v1, u0, v1], slot * 8);
      }
      x += w;
    }
    return str.length * w;
  }

  update(heroMesh, camera, time, impactPulse) {
    const { vision, cell } = this.settings;
    this.analysisTime += Math.max(0, time - this.lastTime) * vision.speed;
    this.lastTime = time;
    this.root.visible = vision.enabled;
    if (!vision.enabled) return;

    this.root.position.copy(heroMesh.position);
    this.root.quaternion.copy(heroMesh.quaternion);
    this.root.scale.copy(heroMesh.scale);
    this.inverse.copy(heroMesh.quaternion).invert();
    this.cameraLocal.copy(camera.position).sub(heroMesh.position).applyQuaternion(this.inverse);
    if (Math.abs(this.cameraLocal.z) > 0.3) this.front = Math.sign(this.cameraLocal.z);

    this.plane.position.z = this.front * (this.surfaceDepth + vision.offset);
    this.plane.rotation.y = this.front < 0 ? Math.PI : 0;

    const t = this.analysisTime;
    const opacity = Math.min(1, vision.opacity + impactPulse * 0.2);
    this.frame.material.opacity = opacity * 0.27;
    this.ticks.material.opacity = opacity * 0.72;
    this.markers.material.opacity = opacity * 0.95;
    this.links.material.opacity = opacity * vision.links;
    this.scan.material.opacity = opacity * 0.33;
    this.glyphs.material.opacity = opacity;
    this.cards.material.opacity = opacity * vision.backgroundOpacity;

    this.markers.clear();
    this.links.clear();
    this.scan.clear();
    this.glyphs.count = 0;
    this.cards.count = vision.labels ? this.nodes.length : 0;

    const r = cell.radius;
    const boxR = vision.fontSize * 0.67;
    const tickLen = boxR * 0.52;
    const stepped = Math.floor(t * 9) / 9;
    const placed = [];

    for (let i = 0; i < this.nodes.length; i++) {
      const node = this.nodes[i];
      if (t - node.start >= node.duration) {
        node.from = { x: node.x, y: node.y };
        node.to = this.target(i);
        node.start = t;
        node.duration = 2 + this.random() * 3;
      }
      const p = THREE.MathUtils.smoothstep(t - node.start, 0, node.duration);
      node.x = THREE.MathUtils.lerp(node.from.x, node.to.x, p);
      node.y = THREE.MathUtils.lerp(node.from.y, node.to.y, p);

      for (const sx of [-1, 1]) {
        for (const sy of [-1, 1]) {
          const cx = node.x + boxR * sx;
          const cy = node.y + boxR * sy;
          this.markers.segment(cx, cy, cx - tickLen * sx, cy);
          this.markers.segment(cx, cy, cx, cy - tickLen * sy);
        }
      }

      if (vision.labels) {
        const label = `${String(i + 1).padStart(2, '0')} ${formatSigned(node.x / r)} ${formatSigned(node.y / r)} ${formatSigned(Math.sin(stepped * 0.7 + node.phase) * 0.18)}`;
        const w = label.length * vision.fontSize * 0.6;
        const lx = THREE.MathUtils.clamp(node.x + boxR * 1.6, -this.half + 0.04, this.half - w - 0.04);
        const ly0 = Math.min(this.half - vision.fontSize, node.y + boxR * 1.3);
        let ly = ly0;
        for (
          let attempt = 0;
          attempt < 16 &&
          placed.some(
            (b) =>
              lx < b.x + b.width + 0.025 &&
              lx + w + 0.025 > b.x &&
              ly < b.y + vision.fontSize * 1.2 &&
              ly + vision.fontSize * 1.2 > b.y
          );
          attempt++
        ) {
          const offset = Math.ceil((attempt + 1) / 2) * vision.fontSize * 1.55 * (attempt % 2 ? -1 : 1);
          ly = THREE.MathUtils.clamp(ly0 + offset, -this.half + 0.04, this.half - vision.fontSize - 0.04);
        }
        placed.push({ x: lx, y: ly, width: w });
        if (Math.abs(ly - ly0) > 0.01) {
          this.links.segment(node.x, node.y, lx, ly + vision.fontSize * 0.5);
        }
        this.text(label, lx, ly, vision.fontSize);
        this.dummy.position.set(lx + w / 2, ly + vision.fontSize * 0.5, 0.002);
        this.dummy.quaternion.identity();
        this.dummy.scale.set(w + 0.035, vision.fontSize, 1);
        this.dummy.updateMatrix();
        this.cards.setMatrixAt(i, this.dummy.matrix);
      }
    }

    const seenPairs = new Set();
    for (let i = 0; i < this.nodes.length; i++) {
      const a = this.nodes[i];
      const nearest = this.nodes
        .map((b, j) => ({ index: j, distance: Math.hypot(a.x - b.x, a.y - b.y) }))
        .filter((d) => d.index !== i)
        .sort((x, y) => x.distance - y.distance)
        .slice(0, 2);
      for (const n of nearest) {
        const key = `${Math.min(i, n.index)}:${Math.max(i, n.index)}`;
        if (seenPairs.has(key)) continue;
        seenPairs.add(key);
        const b = this.nodes[n.index];
        this.links.segment(a.x, a.y, b.x, b.y);
      }
    }

    if (vision.scan) {
      const sy = Math.sin(t * 0.8) * r;
      const sx = Math.sqrt(Math.max(0, r * r - sy * sy));
      this.scan.segment(-sx, sy, sx, sy);
      this.scan.segment(-sx * 0.98, sy + 0.017, sx * 0.98, sy + 0.017);
    }

    this.euler.setFromQuaternion(heroMesh.quaternion, 'YXZ');
    const orbit = formatSigned(THREE.MathUtils.radToDeg(this.euler.y));
    this.text(`BLOODCONNECT / ORBIT ${orbit}`, -this.half, this.half + 0.12, vision.fontSize * 0.83);
    this.text(
      `${String(Math.floor(time * 24)).padStart(6, '0')} FRAMES  ${String(this.nodes.length).padStart(2, '0')} PTS`,
      -this.half,
      -this.half - 0.19,
      vision.fontSize * 0.83
    );
    const status = impactPulse > 0.15 ? 'IMPACT / TRACKING' : 'LIVE / TRACKING';
    this.text(status, this.half - status.length * vision.fontSize * 0.6 * 0.75, -this.half - 0.19, vision.fontSize * 0.75);

    this.markers.commit();
    this.links.commit();
    this.scan.commit();
    this.glyphs.geometry.setDrawRange(0, this.glyphs.count * 6);
    this.glyphs.geometry.attributes.position.needsUpdate = true;
    this.glyphs.geometry.attributes.uv.needsUpdate = true;
    this.cards.instanceMatrix.needsUpdate = true;
  }

  render(renderer, camera) {
    if (!this.root.visible) return;
    const prev = renderer.autoClear;
    renderer.autoClear = false;
    try {
      renderer.render(this.scene, camera);
    } finally {
      renderer.autoClear = prev;
    }
  }

  dispose() {
    const geos = new Set();
    const mats = new Set();
    this.scene.traverse((obj) => {
      if (obj.geometry) geos.add(obj.geometry);
      if (obj.material) mats.add(obj.material);
    });
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    this.glyphs.texture.dispose();
    this.cards.dispose();
  }
}
