import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CameraPreset,
  EnemyEntity,
  FloatingScoreBadge,
  GameMode,
  ProjectedEnemyLabel,
} from '../types/game';
import {
  createEnemyMesh3D,
  createFishermanBoat3D,
  createSpaceship3D,
  createTargetLockRing3D,
} from './actors4D';
import { getAtmosphereInfo } from '../data/gameData';

// Pre-allocated math helpers to keep zero GC pressure in the 60fps loop
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _vecC = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _targetColor = new THREE.Color();
const _fogColor = new THREE.Color();

interface BeamFX {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

interface ShockwaveFX {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  maxScale: number;
}

interface Particle3D {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  color: THREE.Color;
}

interface FloatingWorldScore {
  id: number;
  text: string;
  subtext?: string;
  color: string;
  x: number;
  y: number;
  z: number;
  life: number;
  maxLife: number;
}

interface StarData {
  x: number;
  y: number;
  z: number;
  speed: number;
  scale: number;
}

interface BubbleData {
  x: number;
  y: number;
  z: number;
  speed: number;
  scale: number;
  phase: number;
}

export function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class Scene4DEngine {
  public readonly renderer: THREE.WebGLRenderer;
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly isSoftwareGl: boolean;

  private container: HTMLElement;
  private width = 800;
  private height = 500;
  private mode: GameMode = 'sea';
  private cameraPreset: CameraPreset = 'cinematic4d';
  private atmospherePhase = 0;

  // Lights
  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private impactLight: THREE.PointLight;
  private envTexture: THREE.Texture | null = null;

  // Environment groups
  private seaEnvGroup = new THREE.Group();
  private spaceEnvGroup = new THREE.Group();
  private waterMesh: THREE.Mesh | null = null;
  private waterBasePositions: Float32Array | null = null;
  private sunMesh: THREE.Mesh | null = null;
  private cloudGroup = new THREE.Group();
  private kelpGroup = new THREE.Group();
  private bubbleMesh: THREE.InstancedMesh | null = null;
  private bubbles: BubbleData[] = [];

  private starMesh: THREE.InstancedMesh | null = null;
  private stars: StarData[] = [];
  private saturnGroup = new THREE.Group();
  private nebulaRings = new THREE.Group();

  // Player actors
  private boatHero: THREE.Group;
  private shipHero: THREE.Group;
  private targetLockRing: THREE.Group;

  // Dynamic enemies & chain links
  private enemyMeshes = new Map<number, THREE.Group>();
  private chainLinkGroup = new THREE.Group();
  private chainLinkGeos: THREE.BufferGeometry[] = [];
  private chainLinkMat: THREE.MeshBasicMaterial;

  // Effects
  private beams: BeamFX[] = [];
  private shockwaves: ShockwaveFX[] = [];
  private particles: Particle3D[] = [];
  private particleMesh: THREE.InstancedMesh;
  private floatingScores: FloatingWorldScore[] = [];

  // 4D camera parallax & impulse state
  private pointerX = 0;
  private pointerY = 0;
  private recoil = 0;
  private screenShake = 0;
  private fovKick = 0;
  private elapsed = 0;

  private onContextLostBound: (e: Event) => void;
  private onContextRestoredBound: () => void;

  constructor(container: HTMLElement) {
    this.container = container;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

    this.onContextLostBound = (e: Event) => {
      e.preventDefault();
    };
    this.onContextRestoredBound = () => {
      this.resize();
    };
    canvas.addEventListener('webglcontextlost', this.onContextLostBound, false);
    canvas.addEventListener('webglcontextrestored', this.onContextRestoredBound, false);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x38bdf8);
    this.scene.fog = new THREE.FogExp2(0x38bdf8, 0.015);

    this.camera = new THREE.PerspectiveCamera(48, 16 / 9, 0.2, 160);
    this.camera.position.set(0.5, 4.6, 17.5);
    this.camera.lookAt(0.5, 0.5, 0);

    // Mandatory studio environment map for crisp metallic/clearcoat reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTexture;
    pmrem.dispose();

    // 3-point warm/cool lighting rig + impact flash light
    this.hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x0c4a6e, 1.05);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff7ed, 2.2);
    this.keyLight.position.set(12, 18, 14);
    if (!this.isSoftwareGl) {
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.set(1024, 1024);
      this.keyLight.shadow.camera.left = -18;
      this.keyLight.shadow.camera.right = 18;
      this.keyLight.shadow.camera.top = 12;
      this.keyLight.shadow.camera.bottom = -12;
      this.keyLight.shadow.bias = -0.0005;
      this.keyLight.shadow.normalBias = 0.02;
    }
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x38bdf8, 1.1);
    this.rimLight.position.set(-14, 7, -12);
    this.scene.add(this.rimLight);

    this.impactLight = new THREE.PointLight(0xfacc15, 0, 22);
    this.scene.add(this.impactLight);

    // Build Environments
    this.buildSeaEnvironment();
    this.buildSpaceEnvironment();
    this.scene.add(this.seaEnvGroup);
    this.scene.add(this.spaceEnvGroup);

    // Build Heroes
    this.boatHero = createFishermanBoat3D();
    this.boatHero.position.set(-8.6, 2.2, 0.6);
    this.scene.add(this.boatHero);

    this.shipHero = createSpaceship3D();
    this.shipHero.position.set(-8.6, 0.2, 0.6);
    this.scene.add(this.shipHero);

    // Target lock ring & chain connector group
    this.targetLockRing = createTargetLockRing3D();
    this.scene.add(this.targetLockRing);

    this.chainLinkMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.72,
    });
    this.scene.add(this.chainLinkGroup);

    // Pooled 3D particle instanced mesh (120 volumetric sparks)
    const pGeo = new THREE.OctahedronGeometry(0.18, 0);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, 120);
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleMesh.frustumCulled = false;
    this.particleMesh.count = 0;
    this.scene.add(this.particleMesh);

    this.setMode('sea', 1);
    this.resize();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private buildSeaEnvironment(): void {
    // 1. Animated 3D Ocean Surface at Y = 2.0
    const waterGeo = new THREE.PlaneGeometry(66, 36, 42, 22);
    waterGeo.rotateX(-Math.PI / 2);
    this.waterBasePositions = new Float32Array(waterGeo.attributes.position.array);

    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0x0ea5e9,
      roughness: 0.16,
      metalness: 0.12,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
    });
    this.waterMesh = new THREE.Mesh(waterGeo, waterMat);
    this.waterMesh.position.set(0, 2.0, -4);
    this.waterMesh.receiveShadow = true;
    this.seaEnvGroup.add(this.waterMesh);

    // 2. Deep underwater backdrop plane & sandy seabed floor
    const seabed = new THREE.Mesh(
      new THREE.PlaneGeometry(76, 40),
      new THREE.MeshStandardMaterial({
        color: 0x0c4a6e,
        roughness: 0.92,
        metalness: 0.0,
      })
    );
    seabed.rotation.x = -Math.PI / 2;
    seabed.position.set(0, -6.2, -4);
    this.seaEnvGroup.add(seabed);

    // 3. Glowing Sun orb in the sky
    this.sunMesh = new THREE.Mesh(
      new THREE.SphereGeometry(2.2, 20, 20),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    this.sunMesh.position.set(16, 11.5, -24);
    this.seaEnvGroup.add(this.sunMesh);

    // 4. Stylized 3D Clouds
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      metalness: 0.0,
    });
    const cloudSpots = [
      [-10, 8.8, -15, 1.1],
      [2, 9.6, -18, 1.35],
      [13, 8.2, -16, 0.95],
      [-2, 7.6, -22, 1.2],
    ];
    for (const [cx, cy, cz, sc] of cloudSpots) {
      const c = new THREE.Group();
      const p1 = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 10), cloudMat);
      const p2 = new THREE.Mesh(new THREE.SphereGeometry(1.4, 12, 10), cloudMat);
      p2.position.set(1.1, 0.3, 0);
      const p3 = new THREE.Mesh(new THREE.SphereGeometry(1.0, 12, 10), cloudMat);
      p3.position.set(2.2, 0, 0);
      c.add(p1, p2, p3);
      c.position.set(cx, cy, cz);
      c.scale.setScalar(sc);
      this.cloudGroup.add(c);
    }
    this.seaEnvGroup.add(this.cloudGroup);

    // 5. Swaying 3D Seabed Kelp & Coral Clusters
    const kelpMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.7 });
    const coralMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.65 });
    for (let i = 0; i < 14; i++) {
      const kx = -18 + i * 2.9;
      const kz = -6 - (i % 3) * 3.5;
      const stalk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.24, 2.2 + (i % 3) * 0.7, 7),
        i % 4 === 0 ? coralMat : kelpMat
      );
      stalk.position.set(kx, -5.0, kz);
      stalk.userData.phase = i * 0.9;
      this.kelpGroup.add(stalk);
    }
    this.seaEnvGroup.add(this.kelpGroup);

    // 6. Rising underwater 3D Bubbles (InstancedMesh)
    const bGeo = new THREE.SphereGeometry(0.16, 8, 8);
    const bMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      roughness: 0.1,
      metalness: 0.1,
      transparent: true,
      opacity: 0.45,
    });
    const bCount = 48;
    this.bubbleMesh = new THREE.InstancedMesh(bGeo, bMat, bCount);
    this.bubbleMesh.frustumCulled = false;
    for (let i = 0; i < bCount; i++) {
      this.bubbles.push({
        x: (Math.random() - 0.5) * 34,
        y: -5.8 + Math.random() * 7.4,
        z: -9 + Math.random() * 11,
        speed: 0.7 + Math.random() * 1.1,
        scale: 0.45 + Math.random() * 1.1,
        phase: Math.random() * Math.PI * 2,
      });
    }
    this.seaEnvGroup.add(this.bubbleMesh);
  }

  private buildSpaceEnvironment(): void {
    // 1. 3D Warp Starfield (InstancedMesh)
    const starCount = 220;
    const starGeo = new THREE.OctahedronGeometry(0.09, 0);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.starMesh = new THREE.InstancedMesh(starGeo, starMat, starCount);
    this.starMesh.frustumCulled = false;
    const palette = [0xffffff, 0xfde047, 0x7dd3fc, 0xf0abfc];
    const tmpCol = new THREE.Color();

    for (let i = 0; i < starCount; i++) {
      this.stars.push({
        x: (Math.random() - 0.5) * 56,
        y: (Math.random() - 0.5) * 28,
        z: -32 + Math.random() * 34,
        speed: 4.5 + Math.random() * 14,
        scale: 0.55 + Math.random() * 1.6,
      });
      tmpCol.setHex(palette[i % palette.length]);
      this.starMesh.setColorAt(i, tmpCol);
    }
    if (this.starMesh.instanceColor) this.starMesh.instanceColor.needsUpdate = true;
    this.spaceEnvGroup.add(this.starMesh);

    // 2. Giant Ringed Saturn Planet
    const planet = new THREE.Mesh(
      new THREE.SphereGeometry(3.4, 24, 20),
      new THREE.MeshStandardMaterial({
        color: 0xe879f9,
        roughness: 0.55,
        metalness: 0.15,
        emissive: 0x581c87,
        emissiveIntensity: 0.25,
      })
    );
    this.saturnGroup.add(planet);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(4.4, 6.8, 36),
      new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide,
      })
    );
    ring.rotation.x = Math.PI * 0.42;
    ring.rotation.y = 0.28;
    this.saturnGroup.add(ring);
    this.saturnGroup.position.set(14.5, 5.5, -24);
    this.spaceEnvGroup.add(this.saturnGroup);

    // 3. Atmospheric Cosmic Warp Rings in deep background
    for (let i = 0; i < 4; i++) {
      const rMesh = new THREE.Mesh(
        new THREE.TorusGeometry(10 + i * 4.2, 0.06, 8, 48),
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0x38bdf8 : 0xc084fc,
          transparent: true,
          opacity: 0.16,
        })
      );
      rMesh.position.set(2, 0, -14 - i * 6);
      this.nebulaRings.add(rMesh);
    }
    this.spaceEnvGroup.add(this.nebulaRings);
  }

  public setMode(mode: GameMode, level: number): void {
    this.mode = mode;
    this.seaEnvGroup.visible = mode === 'sea';
    this.spaceEnvGroup.visible = mode === 'space';
    this.boatHero.visible = mode === 'sea';
    this.shipHero.visible = mode === 'space';
    this.updateAtmosphere(level);
  }

  public updateAtmosphere(level: number): void {
    const info = getAtmosphereInfo(this.mode, level);
    this.atmospherePhase = info.phaseIndex;
  }

  public setCameraPreset(preset: CameraPreset): void {
    this.cameraPreset = preset;
  }

  public setPointerOffset(nx: number, ny: number): void {
    this.pointerX = THREE.MathUtils.clamp(nx, -1, 1);
    this.pointerY = THREE.MathUtils.clamp(ny, -1, 1);
  }

  public triggerRecoil(intensity = 1.0): void {
    this.recoil = Math.max(this.recoil, intensity);
    this.fovKick = Math.min(6.5, this.fovKick + 2.4);
  }

  public triggerScreenShake(intensity = 1.0): void {
    this.screenShake = Math.max(this.screenShake, intensity);
  }

  public spawnShotFX(
    targetX: number,
    targetY: number,
    targetZ: number,
    colorHex: string,
    isChainBonus: boolean
  ): void {
    const origin =
      this.mode === 'sea'
        ? _vecA.set(this.boatHero.position.x + 1.9, this.boatHero.position.y + 0.78, this.boatHero.position.z)
        : _vecA.set(this.shipHero.position.x + 1.6, this.shipHero.position.y, this.shipHero.position.z);

    const dest = _vecB.set(targetX, targetY, targetZ);
    const dist = origin.distanceTo(dest);

    // 1. 3D Harpoon Rope or Plasma Laser Beam
    const beamGeo = new THREE.CylinderGeometry(
      this.mode === 'sea' ? 0.06 : 0.11,
      this.mode === 'sea' ? 0.06 : 0.11,
      dist,
      8
    );
    const beamMat = new THREE.MeshBasicMaterial({
      color: this.mode === 'sea' ? 0xfde047 : isChainBonus ? 0xfacc15 : 0x22d3ee,
      transparent: true,
      opacity: 0.95,
    });
    const beamMesh = new THREE.Mesh(beamGeo, beamMat);
    _mid.addVectors(origin, dest).multiplyScalar(0.5);
    beamMesh.position.copy(_mid);
    _vecC.subVectors(dest, origin).normalize();
    beamMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), _vecC);
    this.scene.add(beamMesh);
    this.beams.push({ mesh: beamMesh, life: 0.28, maxLife: 0.28 });

    // 2. Expanding 4D Shockwave Ring
    const ringGeo = new THREE.TorusGeometry(0.65, 0.09, 8, 24);
    const ringMat = new THREE.MeshBasicMaterial({
      color: isChainBonus ? 0xfde047 : new THREE.Color(colorHex),
      transparent: true,
      opacity: 0.9,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.position.set(targetX, targetY, targetZ);
    ringMesh.lookAt(this.camera.position);
    this.scene.add(ringMesh);
    this.shockwaves.push({
      mesh: ringMesh,
      life: 0.45,
      maxLife: 0.45,
      maxScale: isChainBonus ? 4.4 : 3.2,
    });

    // 3. Dynamic Impact Light Burst
    this.impactLight.position.set(targetX, targetY, targetZ + 1.5);
    this.impactLight.color.set(isChainBonus ? 0xfacc15 : colorHex);
    this.impactLight.intensity = 10;

    // 4. 3D Volumetric Particle Burst
    this.spawnBurstParticles(targetX, targetY, targetZ, colorHex, isChainBonus ? 28 : 20);
  }

  public spawnBurstParticles(
    x: number,
    y: number,
    z: number,
    mainColorHex: string,
    count = 20
  ): void {
    const palette = [
      new THREE.Color(mainColorHex),
      new THREE.Color(0xfde047),
      new THREE.Color(0xffffff),
      new THREE.Color(0x38bdf8),
    ];

    for (let i = 0; i < count; i++) {
      if (this.particles.length >= 120) this.particles.shift();
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;
      const speed = 3.2 + Math.random() * 6.5;
      this.particles.push({
        x,
        y,
        z,
        vx: Math.sin(phi) * Math.cos(theta) * speed,
        vy: Math.cos(phi) * speed + 2.2,
        vz: Math.sin(phi) * Math.sin(theta) * speed,
        life: 0.55 + Math.random() * 0.35,
        maxLife: 0.9,
        size: 0.65 + Math.random() * 1.1,
        color: palette[i % palette.length],
      });
    }
  }

  public spawnFloatingScore(
    x: number,
    y: number,
    z: number,
    text: string,
    color: string,
    subtext?: string
  ): void {
    this.floatingScores.push({
      id: Date.now() + Math.random(),
      text,
      subtext,
      color,
      x,
      y,
      z,
      life: 1.05,
      maxLife: 1.05,
    });
  }

  public clearDynamicActors(): void {
    for (const mesh of this.enemyMeshes.values()) {
      this.scene.remove(mesh);
      this.disposeObject(mesh);
    }
    this.enemyMeshes.clear();
    this.clearChainLinks();
    this.floatingScores = [];
    this.targetLockRing.visible = false;
  }

  private clearChainLinks(): void {
    while (this.chainLinkGroup.children.length > 0) {
      this.chainLinkGroup.remove(this.chainLinkGroup.children[0]);
    }
    for (const g of this.chainLinkGeos) {
      g.dispose();
    }
    this.chainLinkGeos = [];
  }

  public resize(): void {
    const rect = this.container.getBoundingClientRect();
    this.width = Math.max(300, rect.width);
    this.height = Math.max(220, rect.height);
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.width, this.height, false);
  }

  public updateAndRender(
    dt: number,
    enemies: EnemyEntity[],
    activeEnemyId: number | null,
    nextExpectedChainIndex: number,
    chainCombo: number,
    isPlaying: boolean
  ): {
    labels: ProjectedEnemyLabel[];
    scores: FloatingScoreBadge[];
  } {
    this.elapsed += dt;

    // 1. Smooth 4D Atmosphere Color Morphing
    this.applyAtmosphereTransition(dt);

    // 2. Smooth 4D Camera Choreography (Parallax + Preset + FOV Pulse + Shake)
    this.updateCamera(dt, chainCombo);

    // 3. Animate Environments
    if (this.mode === 'sea') {
      this.animateSeaWorld(dt);
      this.animateBoatHero(dt);
    } else {
      this.animateSpaceWorld(dt, chainCombo);
      this.animateShipHero(dt, chainCombo);
    }

    // 4. Sync Enemy 3D Meshes & Animate Sub-Parts
    const activeIds = new Set<number>();
    let lockedEnemyMesh: THREE.Group | null = null;
    let lockedEnemyScale = 1;

    for (const enemy of enemies) {
      activeIds.add(enemy.id);
      let mesh = this.enemyMeshes.get(enemy.id);
      if (!mesh) {
        mesh = createEnemyMesh3D(enemy.type, enemy.color, enemy.accent);
        mesh.scale.setScalar(enemy.scale3D);
        this.scene.add(mesh);
        this.enemyMeshes.set(enemy.id, mesh);
      }

      const shakeX = enemy.shakeTimer > 0 ? Math.sin(enemy.shakeTimer * 55) * 0.25 : 0;
      mesh.position.set(enemy.x + shakeX, enemy.y, enemy.z);

      if (enemy.isFalling) {
        mesh.rotation.set(enemy.rotationX, enemy.rotationY, enemy.rotationZ);
      } else {
        mesh.rotation.set(
          Math.sin(enemy.bobPhase * 0.8) * 0.08,
          Math.sin(enemy.bobPhase * 0.6) * 0.14,
          Math.sin(enemy.bobPhase) * 0.06
        );
      }

      // Animate swimming tail / flippers / tentacles / UFO spin
      if (mesh.userData.animTail) {
        (mesh.userData.animTail as THREE.Group).rotation.y = Math.sin(this.elapsed * 9 + enemy.bobPhase) * 0.42;
      }
      if (mesh.userData.animFlippers) {
        (mesh.userData.animFlippers as THREE.Group).rotation.z = Math.sin(this.elapsed * 5 + enemy.bobPhase) * 0.28;
      }
      if (mesh.userData.animTentacles) {
        (mesh.userData.animTentacles as THREE.Group).rotation.y = this.elapsed * 1.4 + enemy.bobPhase;
      }
      if (mesh.userData.spinRock) {
        const rock = mesh.userData.spinRock as THREE.Mesh;
        rock.rotation.x += dt * 1.4;
        rock.rotation.y += dt * 1.1;
      }
      if (mesh.userData.spinLights) {
        (mesh.userData.spinLights as THREE.Group).rotation.y += dt * 2.6;
      }

      // Hit flash feedback
      const bodyMat = mesh.userData.bodyMat as THREE.MeshPhysicalMaterial | undefined;
      if (bodyMat) {
        if (enemy.hitFlash > 0.01) {
          bodyMat.emissive.setHex(0xffffff);
          bodyMat.emissiveIntensity = enemy.hitFlash * 0.85;
        } else if (enemy.id === activeEnemyId && !enemy.isFalling) {
          bodyMat.emissive.setHex(0xfacc15);
          bodyMat.emissiveIntensity = 0.22;
        } else {
          bodyMat.emissive.setHex(0x000000);
          bodyMat.emissiveIntensity = 0;
        }
      }

      if (enemy.id === activeEnemyId && !enemy.isFalling) {
        lockedEnemyMesh = mesh;
        lockedEnemyScale = enemy.scale3D;
      }
    }

    // Remove meshes for enemies no longer present
    for (const [id, mesh] of this.enemyMeshes.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(mesh);
        this.disposeObject(mesh);
        this.enemyMeshes.delete(id);
      }
    }

    // Position 3D Target Lock Halo Ring
    if (lockedEnemyMesh) {
      this.targetLockRing.visible = true;
      this.targetLockRing.position.copy(lockedEnemyMesh.position);
      this.targetLockRing.scale.setScalar(lockedEnemyScale * 1.05);
      this.targetLockRing.lookAt(this.camera.position);
      this.targetLockRing.rotateZ(this.elapsed * 2.2);
    } else {
      this.targetLockRing.visible = false;
    }

    // 5. Render 3D Energy Chain Connectors linking consecutive words (#1 -> #2 -> #3)
    this.updateChainLinks(enemies);

    // 6. Update Beams, Shockwaves, Impact Light & Particles
    if (isPlaying) {
      this.updateEffects(dt);
    }

    // 7. Render the 3D/4D WebGL Frame
    this.renderer.render(this.scene, this.camera);

    // 8. Project 3D Positions to Screen Coordinates for Crisp DOM Word Badges & Score Popups
    const labels = this.projectEnemyLabels(enemies, activeEnemyId, nextExpectedChainIndex);
    const scores = this.projectFloatingScores(dt, isPlaying);

    return { labels, scores };
  }

  private applyAtmosphereTransition(dt: number): void {
    const speed = 1.6;
    if (this.mode === 'sea') {
      if (this.atmospherePhase === 0) {
        _targetColor.setHex(0x38bdf8);
        _fogColor.setHex(0x0284c7);
        this.keyLight.color.lerp(new THREE.Color(0xfffbeb), dt * speed);
        this.hemiLight.intensity = THREE.MathUtils.damp(this.hemiLight.intensity, 1.15, speed, dt);
      } else if (this.atmospherePhase === 1) {
        _targetColor.setHex(0xfb923c);
        _fogColor.setHex(0x0369a1);
        this.keyLight.color.lerp(new THREE.Color(0xfdba74), dt * speed);
        this.hemiLight.intensity = THREE.MathUtils.damp(this.hemiLight.intensity, 1.0, speed, dt);
      } else {
        _targetColor.setHex(0x0f172a);
        _fogColor.setHex(0x082f49);
        this.keyLight.color.lerp(new THREE.Color(0x7dd3fc), dt * speed);
        this.hemiLight.intensity = THREE.MathUtils.damp(this.hemiLight.intensity, 0.9, speed, dt);
      }
    } else {
      if (this.atmospherePhase === 0) {
        _targetColor.setHex(0x070b18);
        _fogColor.setHex(0x0b1026);
        this.keyLight.color.lerp(new THREE.Color(0xe0f2fe), dt * speed);
      } else if (this.atmospherePhase === 1) {
        _targetColor.setHex(0x140a2a);
        _fogColor.setHex(0x1e103d);
        this.keyLight.color.lerp(new THREE.Color(0xf0abfc), dt * speed);
      } else {
        _targetColor.setHex(0x051424);
        _fogColor.setHex(0x082032);
        this.keyLight.color.lerp(new THREE.Color(0x67e8f9), dt * speed);
      }
      this.hemiLight.intensity = THREE.MathUtils.damp(this.hemiLight.intensity, 0.85, speed, dt);
    }

    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.lerp(_targetColor, Math.min(1, dt * speed));
    }
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.lerp(_fogColor, Math.min(1, dt * speed));
    }
  }

  private updateCamera(dt: number, chainCombo: number): void {
    this.recoil = Math.max(0, this.recoil - dt * 4.2);
    this.screenShake = Math.max(0, this.screenShake - dt * 3.8);
    this.fovKick = THREE.MathUtils.damp(this.fovKick, 0, 6.5, dt);

    let baseX = 0.6;
    let baseY = this.mode === 'sea' ? 3.8 : 2.2;
    let baseZ = 18.2;
    let lookX = 0.8;
    let lookY = this.mode === 'sea' ? -0.4 : 0.1;

    if (this.cameraPreset === 'action') {
      baseX = -4.2;
      baseY = this.mode === 'sea' ? 4.4 : 2.6;
      baseZ = 15.2;
      lookX = 2.6;
      lookY = this.mode === 'sea' ? -0.7 : 0.0;
    } else if (this.cameraPreset === 'classic') {
      baseX = 0.4;
      baseY = this.mode === 'sea' ? 1.8 : 0.6;
      baseZ = 19.6;
      lookX = 0.4;
      lookY = this.mode === 'sea' ? -0.5 : 0.0;
    }

    const parallaxX = this.pointerX * (this.cameraPreset === 'classic' ? 0.35 : 1.35);
    const parallaxY = this.pointerY * (this.cameraPreset === 'classic' ? 0.2 : 0.85);
    const breathY = Math.sin(this.elapsed * 1.1) * 0.16;

    const shakeMag = this.screenShake * 0.45;
    const shakeX = shakeMag > 0.005 ? (Math.random() - 0.5) * shakeMag : 0;
    const shakeY = shakeMag > 0.005 ? (Math.random() - 0.5) * shakeMag : 0;

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, baseX + parallaxX, 4.5, dt) + shakeX;
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, baseY + parallaxY + breathY, 4.5, dt) + shakeY;
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, baseZ, 4.5, dt);

    const targetFov = 48 + Math.min(6, chainCombo * 0.85) + this.fovKick;
    if (Math.abs(this.camera.fov - targetFov) > 0.04) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
      this.camera.updateProjectionMatrix();
    }

    this.camera.lookAt(lookX, lookY, 0);
  }

  private animateSeaWorld(dt: number): void {
    // Animate ocean wave geometry vertices
    if (this.waterMesh && this.waterBasePositions) {
      const posAttr = this.waterMesh.geometry.attributes.position as THREE.BufferAttribute;
      const base = this.waterBasePositions;
      const t = this.elapsed * 2.1;
      for (let i = 0; i < posAttr.count; i++) {
        const bx = base[i * 3];
        const bz = base[i * 3 + 2];
        const wave =
          Math.sin(bx * 0.32 + t) * 0.24 +
          Math.cos(bz * 0.45 + t * 0.85) * 0.14;
        posAttr.setY(i, wave);
      }
      posAttr.needsUpdate = true;
      this.waterMesh.geometry.computeVertexNormals();
    }

    // Drift clouds gently
    this.cloudGroup.children.forEach((c, idx) => {
      c.position.x -= dt * (0.35 + idx * 0.08);
      if (c.position.x < -22) c.position.x = 22;
    });

    // Sway seabed kelp
    this.kelpGroup.children.forEach((stalk) => {
      const ph = Number(stalk.userData.phase || 0);
      stalk.rotation.z = Math.sin(this.elapsed * 1.6 + ph) * 0.16;
    });

    // Rise underwater bubbles
    if (this.bubbleMesh) {
      for (let i = 0; i < this.bubbles.length; i++) {
        const b = this.bubbles[i];
        b.y += b.speed * dt;
        if (b.y > 1.8) {
          b.y = -5.8;
          b.x = (Math.random() - 0.5) * 34;
        }
        _dummy.position.set(b.x + Math.sin(this.elapsed * 2 + b.phase) * 0.22, b.y, b.z);
        _dummy.scale.setScalar(b.scale);
        _dummy.rotation.set(0, 0, 0);
        _dummy.updateMatrix();
        this.bubbleMesh.setMatrixAt(i, _dummy.matrix);
      }
      this.bubbleMesh.instanceMatrix.needsUpdate = true;
    }

    if (this.sunMesh) {
      this.sunMesh.position.y =
        this.atmospherePhase === 1 ? 6.2 : this.atmospherePhase === 2 ? -8 : 11.5;
    }
  }

  private animateBoatHero(dt: number): void {
    const bob = Math.sin(this.elapsed * 2.4) * 0.22;
    const roll = Math.sin(this.elapsed * 1.9) * 0.08;
    const pitch = Math.cos(this.elapsed * 2.1) * 0.06;
    this.boatHero.position.set(-8.6 - this.recoil * 0.75, 2.05 + bob, 0.8);
    this.boatHero.rotation.set(roll, 0.12, pitch + this.recoil * 0.12);

    const sail = this.boatHero.userData.sail as THREE.Mesh | undefined;
    if (sail) {
      sail.scale.z = 1 + Math.sin(this.elapsed * 3.5) * 0.08 + dt * 0;
    }
  }

  private animateSpaceWorld(dt: number, chainCombo: number): void {
    const warpMult = 1 + Math.min(2.8, chainCombo * 0.35);

    if (this.starMesh) {
      for (let i = 0; i < this.stars.length; i++) {
        const s = this.stars[i];
        s.x -= s.speed * warpMult * dt;
        if (s.x < -28) {
          s.x = 28;
          s.y = (Math.random() - 0.5) * 28;
        }
        _dummy.position.set(s.x, s.y, s.z);
        _dummy.scale.set(s.scale * (1 + warpMult * 0.65), s.scale * 0.7, s.scale * 0.7);
        _dummy.rotation.set(0, 0, 0);
        _dummy.updateMatrix();
        this.starMesh.setMatrixAt(i, _dummy.matrix);
      }
      this.starMesh.instanceMatrix.needsUpdate = true;
    }

    this.saturnGroup.rotation.y += dt * 0.14;
    this.nebulaRings.children.forEach((ring, idx) => {
      ring.rotation.z += dt * (idx % 2 === 0 ? 0.15 : -0.12);
    });
  }

  private animateShipHero(_dt: number, chainCombo: number): void {
    const hoverY = Math.sin(this.elapsed * 2.8) * 0.32;
    const bankX = Math.sin(this.elapsed * 1.6) * 0.12;
    this.shipHero.position.set(-8.6 - this.recoil * 0.85, 0.25 + hoverY, 0.8);
    this.shipHero.rotation.set(bankX, 0.08, Math.sin(this.elapsed * 2.2) * 0.05);

    const flames = this.shipHero.userData.flames as THREE.Group | undefined;
    if (flames) {
      const stretch = 1 + Math.sin(this.elapsed * 28) * 0.22 + Math.min(0.8, chainCombo * 0.12);
      flames.scale.set(stretch, 1, 1);
    }
  }

  private updateChainLinks(enemies: EnemyEntity[]): void {
    this.clearChainLinks();

    const living = enemies
      .filter((e) => !e.isFalling)
      .sort((a, b) => a.chainIndex - b.chainIndex);

    if (living.length < 2) return;

    for (let i = 0; i < living.length - 1; i++) {
      const curr = living[i];
      const next = living[i + 1];
      if (next.chainIndex !== curr.chainIndex + 1) continue;

      const p1 = new THREE.Vector3(curr.x, curr.y, curr.z);
      const p2 = new THREE.Vector3(next.x, next.y, next.z);
      const mid = new THREE.Vector3()
        .addVectors(p1, p2)
        .multiplyScalar(0.5);
      mid.y += 0.85 + Math.sin(this.elapsed * 4 + i) * 0.2;

      const curve = new THREE.QuadraticBezierCurve3(p1, mid, p2);
      const tubeGeo = new THREE.TubeGeometry(curve, 14, 0.045, 6, false);
      this.chainLinkGeos.push(tubeGeo);

      const tubeMesh = new THREE.Mesh(tubeGeo, this.chainLinkMat);
      this.chainLinkGroup.add(tubeMesh);
    }
  }

  private updateEffects(dt: number): void {
    // Impact light decay
    if (this.impactLight.intensity > 0.05) {
      this.impactLight.intensity = THREE.MathUtils.damp(this.impactLight.intensity, 0, 9, dt);
    } else {
      this.impactLight.intensity = 0;
    }

    // Beams
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.life -= dt;
      if (b.life <= 0) {
        this.scene.remove(b.mesh);
        b.mesh.geometry.dispose();
        (b.mesh.material as THREE.Material).dispose();
        this.beams.splice(i, 1);
      } else {
        (b.mesh.material as THREE.MeshBasicMaterial).opacity = b.life / b.maxLife;
      }
    }

    // 4D Shockwave Rings
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        this.scene.remove(sw.mesh);
        sw.mesh.geometry.dispose();
        (sw.mesh.material as THREE.Material).dispose();
        this.shockwaves.splice(i, 1);
      } else {
        const progress = 1 - sw.life / sw.maxLife;
        const scale = 0.5 + progress * sw.maxScale;
        sw.mesh.scale.setScalar(scale);
        (sw.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - progress) * 0.85;
      }
    }

    // 3D Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vy -= 7.2 * dt;
    }

    this.particleMesh.count = this.particles.length;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const frac = Math.max(0.01, p.life / p.maxLife);
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.scale.setScalar(p.size * frac);
      _dummy.rotation.set(this.elapsed * 4 + i, this.elapsed * 3, 0);
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummy.matrix);
      this.particleMesh.setColorAt(i, p.color);
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    if (this.particleMesh.instanceColor) {
      this.particleMesh.instanceColor.needsUpdate = true;
    }
  }

  private projectEnemyLabels(
    enemies: EnemyEntity[],
    activeEnemyId: number | null,
    nextExpectedChainIndex: number
  ): ProjectedEnemyLabel[] {
    const out: ProjectedEnemyLabel[] = [];

    for (const e of enemies) {
      if (e.isFalling) continue;
      _vecA.set(e.x, e.y + e.radius + 0.72, e.z);
      _vecA.project(this.camera);

      const visible = _vecA.z >= -1 && _vecA.z <= 1;
      const sx = (_vecA.x * 0.5 + 0.5) * this.width;
      const sy = (-_vecA.y * 0.5 + 0.5) * this.height;
      const depthScale = THREE.MathUtils.clamp(1.06 + e.z * 0.035, 0.86, 1.15);

      out.push({
        id: e.id,
        chainIndex: e.chainIndex,
        word: e.word,
        typedIndex: e.typedIndex,
        screenX: sx,
        screenY: sy,
        scale: depthScale,
        isTargeted: e.id === activeEnemyId,
        isNextInChain: e.chainIndex === nextExpectedChainIndex,
        isDanger: e.x < -4.2,
        shakeOffset: e.shakeTimer > 0 ? Math.sin(e.shakeTimer * 55) * 6 : 0,
        visible,
      });
    }

    return out;
  }

  private projectFloatingScores(dt: number, isPlaying: boolean): FloatingScoreBadge[] {
    const out: FloatingScoreBadge[] = [];

    for (let i = this.floatingScores.length - 1; i >= 0; i--) {
      const fs = this.floatingScores[i];
      if (isPlaying) {
        fs.life -= dt;
        fs.y += dt * 1.9;
      }
      if (fs.life <= 0) {
        this.floatingScores.splice(i, 1);
        continue;
      }

      _vecA.set(fs.x, fs.y, fs.z);
      _vecA.project(this.camera);
      out.push({
        id: fs.id,
        text: fs.text,
        subtext: fs.subtext,
        color: fs.color,
        screenX: (_vecA.x * 0.5 + 0.5) * this.width,
        screenY: (-_vecA.y * 0.5 + 0.5) * this.height,
        opacity: Math.min(1, fs.life / (fs.maxLife * 0.65)),
      });
    }

    return out;
  }

  private disposeObject(obj: THREE.Object3D): void {
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });
  }

  public dispose(): void {
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('webglcontextlost', this.onContextLostBound);
    canvas.removeEventListener('webglcontextrestored', this.onContextRestoredBound);

    this.clearDynamicActors();
    this.disposeObject(this.seaEnvGroup);
    this.disposeObject(this.spaceEnvGroup);
    this.disposeObject(this.boatHero);
    this.disposeObject(this.shipHero);
    this.disposeObject(this.targetLockRing);
    this.particleMesh.geometry.dispose();
    (this.particleMesh.material as THREE.Material).dispose();
    this.chainLinkMat.dispose();
    this.envTexture?.dispose();
    this.renderer.dispose();

    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
