import {
  EnemyEntity,
  FloatingTextEntity,
  GameMode,
  ParticleEntity,
  ProjectileEntity,
  StarEntity,
} from '../types/game';

export interface RenderContextState {
  mode: GameMode;
  width: number;
  height: number;
  waveOffset: number;
  boatRecoil: number;
  screenShake: number;
  activeEnemyId: number | null;
  enemies: EnemyEntity[];
  projectiles: ProjectileEntity[];
  particles: ParticleEntity[];
  floatingTexts: FloatingTextEntity[];
  stars: StarEntity[];
}

export function getWaterSurfaceY(canvasHeight: number): number {
  return Math.max(115, canvasHeight * 0.30);
}

export function getPlayerAnchor(
  mode: GameMode,
  canvasWidth: number,
  canvasHeight: number
): { x: number; y: number } {
  const x = Math.max(75, Math.min(132, canvasWidth * 0.13));
  if (mode === 'sea') {
    return { x, y: getWaterSurfaceY(canvasHeight) - 6 };
  }
  return { x, y: canvasHeight * 0.54 };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export function renderGameCanvas(
  ctx: CanvasRenderingContext2D,
  state: RenderContextState
): void {
  const { width, height, mode, screenShake } = state;

  ctx.save();
  if (screenShake > 0) {
    const mag = screenShake * 8;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }

  if (mode === 'sea') {
    drawSeaBackground(ctx, width, height, state.waveOffset);
    drawFishermanBoat(ctx, width, height, state.waveOffset, state.boatRecoil);
  } else {
    drawSpaceBackground(ctx, width, height, state.waveOffset, state.stars);
    drawSpaceship(ctx, width, height, state.waveOffset, state.boatRecoil);
  }

  drawProjectiles(ctx, state.projectiles);

  // Draw untargeted enemies first, then active targeted enemy on top so its badge is never covered
  const orderedEnemies = [...state.enemies].sort((a, b) => {
    const aTarget = a.id === state.activeEnemyId ? 1 : 0;
    const bTarget = b.id === state.activeEnemyId ? 1 : 0;
    return aTarget - bTarget;
  });

  const playerPos = getPlayerAnchor(mode, width, height);

  for (const enemy of orderedEnemies) {
    drawEnemyEntity(ctx, enemy, mode, enemy.id === state.activeEnemyId, playerPos.x);
  }

  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  for (const ft of state.floatingTexts) {
    ctx.globalAlpha = Math.max(0, ft.life);
    ctx.font = '700 22px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4;
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.globalAlpha = 1;

  ctx.restore();
}

function drawSeaBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  waveOffset: number
): void {
  const waterY = getWaterSurfaceY(height);

  // Sky gradient (top 30%)
  const skyGrad = ctx.createLinearGradient(0, 0, 0, waterY);
  skyGrad.addColorStop(0, '#38bdf8');
  skyGrad.addColorStop(1, '#bae6fd');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, waterY + 12);

  // Warm sun with soft halo
  const sunX = width - 78;
  const sunY = Math.min(54, waterY * 0.45);
  ctx.fillStyle = 'rgba(253, 224, 71, 0.25)';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(253, 224, 71, 0.45)';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 24, 0, Math.PI * 2);
  ctx.fill();

  // Gentle drifting cartoon clouds
  drawCloud(ctx, ((width * 0.28 + waveOffset * 8) % (width + 180)) - 90, sunY - 6, 0.78);
  drawCloud(ctx, ((width * 0.66 + waveOffset * 5) % (width + 180)) - 90, sunY + 12, 0.65);

  // Deep ocean gradient (bottom 70%)
  const seaGrad = ctx.createLinearGradient(0, waterY, 0, height);
  seaGrad.addColorStop(0, '#0ea5e9');
  seaGrad.addColorStop(0.45, '#0284c7');
  seaGrad.addColorStop(1, '#172554');
  ctx.fillStyle = seaGrad;
  ctx.fillRect(0, waterY, width, height - waterY);

  // Subtle underwater sunbeams
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const beamX = width * (0.2 + i * 0.22) + Math.sin(waveOffset * 0.5 + i) * 18;
    const beamGrad = ctx.createLinearGradient(beamX, waterY, beamX - 40, height);
    beamGrad.addColorStop(0, 'rgba(186, 230, 253, 0.14)');
    beamGrad.addColorStop(1, 'rgba(186, 230, 253, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(beamX, waterY);
    ctx.lineTo(beamX + 55, waterY);
    ctx.lineTo(beamX - 10, height);
    ctx.lineTo(beamX - 85, height);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Animated wave crests
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.moveTo(0, waterY + 20);
  for (let x = 0; x <= width + 40; x += 32) {
    const y = waterY + Math.sin(x * 0.018 + waveOffset) * 7;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(width, waterY + 26);
  ctx.lineTo(0, waterY + 26);
  ctx.closePath();
  ctx.fill();

  // White foam highlight on surface
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let x = 0; x <= width + 40; x += 32) {
    const y = waterY + Math.sin(x * 0.018 + waveOffset) * 7;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Swaying seabed flora
  for (let k = 0; k < width; k += 125) {
    const sway = Math.sin(waveOffset * 1.2 + k) * 9;
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(k + 30, height);
    ctx.quadraticCurveTo(k + 30 + sway, height - 36, k + 24 - sway, height - 68);
    ctx.stroke();

    ctx.strokeStyle = '#059669';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(k + 46, height);
    ctx.quadraticCurveTo(k + 46 - sway * 0.8, height - 24, k + 52 + sway * 0.6, height - 46);
    ctx.stroke();
  }

  // Rising underwater bubbles
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  for (let b = 0; b < 12; b++) {
    const bx = (b * 167 + waveOffset * 14) % width;
    const by = waterY + 42 + ((b * 93) % Math.max(40, height - waterY - 58));
    ctx.beginPath();
    ctx.arc(bx, by, 3.5 + (b % 4) * 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.arc(22, -6, 26, 0, Math.PI * 2);
  ctx.arc(46, 0, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFishermanBoat(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  waveOffset: number,
  boatRecoil: number
): void {
  const pos = getPlayerAnchor('sea', width, height);
  const bobY = Math.sin(waveOffset * 1.5) * 6;
  const tilt = Math.sin(waveOffset * 1.2) * 0.05;
  const recoilX = -boatRecoil * 12;

  ctx.save();
  ctx.translate(pos.x + recoilX, pos.y + bobY);
  ctx.rotate(tilt);

  // Mast & sail
  ctx.fillStyle = '#78350f';
  ctx.fillRect(-8, -88, 7, 72);

  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.moveTo(-2, -85);
  ctx.quadraticCurveTo(32, -55, -2, -26);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Sail stripe
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.moveTo(-2, -62);
  ctx.lineTo(14, -56);
  ctx.lineTo(12, -48);
  ctx.lineTo(-2, -52);
  ctx.closePath();
  ctx.fill();

  // Cheerful fisherman
  ctx.fillStyle = '#ef4444';
  drawRoundedRect(ctx, 8, -38, 22, 24, 6);
  ctx.fill();

  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(19, -47, 11, 0, Math.PI * 2);
  ctx.fill();

  // Eyes
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(23, -48, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // Fisherman hat
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.ellipse(19, -55, 17, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(19, -56, 9, Math.PI, 0);
  ctx.fill();

  // Harpoon launcher
  ctx.fillStyle = '#475569';
  ctx.fillRect(24, -28, 32, 8);
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.moveTo(56, -32);
  ctx.lineTo(72, -24);
  ctx.lineTo(56, -16);
  ctx.closePath();
  ctx.fill();

  // Wooden hull
  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.moveTo(-55, -16);
  ctx.lineTo(62, -16);
  ctx.lineTo(44, 22);
  ctx.lineTo(-42, 22);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(-52, -16, 110, 7);

  ctx.restore();
}

function drawSpaceBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  waveOffset: number,
  stars: StarEntity[]
): void {
  const spaceGrad = ctx.createLinearGradient(0, 0, width, height);
  spaceGrad.addColorStop(0, '#070b14');
  spaceGrad.addColorStop(0.5, '#17153b');
  spaceGrad.addColorStop(1, '#26103a');
  ctx.fillStyle = spaceGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle nebula glow
  const nebGrad = ctx.createRadialGradient(
    width * 0.72,
    height * 0.28,
    20,
    width * 0.72,
    height * 0.28,
    Math.max(width, height) * 0.45
  );
  nebGrad.addColorStop(0, 'rgba(99, 102, 241, 0.18)');
  nebGrad.addColorStop(0.5, 'rgba(168, 85, 247, 0.08)');
  nebGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = nebGrad;
  ctx.fillRect(0, 0, width, height);

  // Twinkling stars
  for (const s of stars) {
    const twinkle = 0.55 + Math.sin(waveOffset * 3 + s.twinklePhase) * 0.45;
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Ringed Saturn-like planet
  const planetX = width * 0.82;
  const planetY = height * 0.22;
  ctx.fillStyle = 'rgba(244, 114, 182, 0.25)';
  ctx.beginPath();
  ctx.arc(planetX, planetY, 44, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(253, 224, 71, 0.38)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(planetX, planetY, 70, 16, -0.25, 0, Math.PI * 2);
  ctx.stroke();
}

function drawSpaceship(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  waveOffset: number,
  boatRecoil: number
): void {
  const pos = getPlayerAnchor('space', width, height);
  const hoverY = Math.sin(waveOffset * 1.8) * 8;
  const recoilX = -boatRecoil * 14;

  ctx.save();
  ctx.translate(pos.x + recoilX, pos.y + hoverY);

  // Thruster flame
  const flameLen = 26 + Math.sin(waveOffset * 14) * 9;
  ctx.fillStyle = '#f97316';
  ctx.beginPath();
  ctx.moveTo(-42, -12);
  ctx.lineTo(-42 - flameLen, 0);
  ctx.lineTo(-42, 12);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.moveTo(-42, -6);
  ctx.lineTo(-42 - flameLen * 0.62, 0);
  ctx.lineTo(-42, 6);
  ctx.closePath();
  ctx.fill();

  // Top & bottom rocket fins
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.moveTo(-25, -18);
  ctx.lineTo(-48, -38);
  ctx.lineTo(-5, -18);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-25, 18);
  ctx.lineTo(-48, 38);
  ctx.lineTo(-5, 18);
  ctx.closePath();
  ctx.fill();

  // Rocket body
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.ellipse(6, 0, 52, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Nose cone
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.moveTo(46, -11);
  ctx.lineTo(66, 0);
  ctx.lineTo(46, 11);
  ctx.closePath();
  ctx.fill();

  // Cockpit window
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.ellipse(16, -3, 18, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.ellipse(20, -6, 7, 3, -0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawProjectiles(
  ctx: CanvasRenderingContext2D,
  projectiles: ProjectileEntity[]
): void {
  for (const p of projectiles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;

    if (p.mode === 'sea') {
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 4]);
      ctx.beginPath();
      ctx.moveTo(p.startX, p.startY);
      ctx.lineTo(p.targetX, p.targetY);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.targetX, p.targetY, 10, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.startX, p.startY);
      ctx.lineTo(p.targetX, p.targetY);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(p.startX, p.startY);
      ctx.lineTo(p.targetX, p.targetY);
      ctx.stroke();
    }

    ctx.restore();
  }
}

function drawEnemyEntity(
  ctx: CanvasRenderingContext2D,
  e: EnemyEntity,
  mode: GameMode,
  isTargeted: boolean,
  playerX: number
): void {
  const shakeX = e.shakeTimer > 0 ? Math.sin(e.shakeTimer * 60) * 6 : 0;
  const isDanger = !e.isFalling && e.x - e.radius < playerX + 165;

  ctx.save();
  ctx.translate(e.x + shakeX, e.y);

  // Subtle target lock ring behind targeted enemy
  if (isTargeted && !e.isFalling) {
    ctx.save();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, e.radius + 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.rotate(e.rotation);
  if (mode === 'sea') {
    drawSeaCreatureBody(ctx, e);
  } else {
    drawSpaceEnemyBody(ctx, e);
  }
  ctx.restore();

  if (!e.isFalling) {
    drawWordBadge(ctx, e, isTargeted, isDanger);
  }

  ctx.restore();
}

function drawSeaCreatureBody(ctx: CanvasRenderingContext2D, e: EnemyEntity): void {
  const r = e.radius;
  ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : e.color;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 3;

  if (e.type === 'octopus') {
    for (let t = -2; t <= 2; t++) {
      ctx.beginPath();
      ctx.arc(t * (r * 0.32), r * 0.55, r * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, -4, r * 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (e.type === 'turtle') {
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.ellipse(-r * 0.3, r * 0.45, r * 0.35, r * 0.16, 0.4, 0, Math.PI * 2);
    ctx.ellipse(r * 0.3, r * 0.45, r * 0.3, r * 0.14, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(-r * 0.85, 4, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : e.color;
    ctx.beginPath();
    ctx.arc(0, 4, r * 0.82, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (e.type === 'puffer') {
    const spikes = 12;
    for (let s = 0; s < spikes; s++) {
      const ang = (Math.PI * 2 * s) / spikes;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * (r * 0.85), Math.sin(ang) * (r * 0.85));
      ctx.lineTo(Math.cos(ang) * (r + 10), Math.sin(ang) * (r + 10));
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (e.type === 'shark' || e.type === 'whale') {
    ctx.beginPath();
    ctx.moveTo(r * 0.75, 0);
    ctx.lineTo(r + 28, -r * 0.55);
    ctx.lineTo(r + 16, 0);
    ctx.lineTo(r + 28, r * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-10, -r * 0.65);
    ctx.lineTo(8, -r - 18);
    ctx.lineTo(22, -r * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, 0, r + 14, r * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = e.accent;
    ctx.beginPath();
    ctx.ellipse(-4, r * 0.25, r * 0.85, r * 0.32, 0, 0, Math.PI);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(r - 4, 0);
    ctx.lineTo(r + 18, -14);
    ctx.lineTo(r + 13, 0);
    ctx.lineTo(r + 18, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, 0, r + 6, r * 0.76, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (e.type === 'clownfish') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-6, -r * 0.68, 8, r * 1.36);
    }
  }

  const eyeX = -r * 0.55;
  const eyeY = -r * 0.22;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(eyeX, eyeY, Math.max(5, r * 0.15), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(eyeX - 2, eyeY, Math.max(2.5, r * 0.08), 0, Math.PI * 2);
  ctx.fill();
}

function drawSpaceEnemyBody(ctx: CanvasRenderingContext2D, e: EnemyEntity): void {
  const r = e.radius;
  if (e.type === 'meteor') {
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.85);
    ctx.lineTo(r + 28, 0);
    ctx.lineTo(0, r * 0.85);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#9a3412';
    ctx.strokeStyle = '#fdba74';
    ctx.lineWidth = 3;
    ctx.beginPath();
    const sides = 8;
    for (let s = 0; s < sides; s++) {
      const ang = (Math.PI * 2 * s) / sides;
      const rad = r * (0.85 + (s % 2) * 0.2);
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.arc(0, -10, r * 0.55, Math.PI, 0);
    ctx.fill();

    ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : e.color;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 2, r + 12, r * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fde047';
    [-18, 0, 18].forEach((lx) => {
      ctx.beginPath();
      ctx.arc(lx, 3, 4, 0, Math.PI * 2);
      ctx.fill();
    });
  }
}

function drawWordBadge(
  ctx: CanvasRenderingContext2D,
  e: EnemyEntity,
  isTargeted: boolean,
  isDanger: boolean
): void {
  const displayWord = e.word.toUpperCase();
  ctx.font = '800 20px Nunito, sans-serif';
  const textWidth = ctx.measureText(displayWord).width;
  const boxW = Math.max(60, textWidth + 26);
  const boxH = 36;
  const boxY = -e.radius - 30;

  ctx.fillStyle = isDanger
    ? 'rgba(136, 19, 55, 0.94)'
    : isTargeted
      ? '#0f172a'
      : 'rgba(15, 23, 42, 0.9)';
  ctx.strokeStyle = isDanger ? '#fb7185' : isTargeted ? '#facc15' : '#e2e8f0';
  ctx.lineWidth = isTargeted || isDanger ? 3.5 : 2;
  drawRoundedRect(ctx, -boxW / 2, boxY, boxW, boxH, 10);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  let cursorX = -textWidth / 2;
  const centerY = boxY + boxH / 2 + 1;

  for (let idx = 0; idx < displayWord.length; idx++) {
    const ch = displayWord[idx];
    const chW = ctx.measureText(ch).width;
    if (idx < e.typedIndex) {
      ctx.fillStyle = '#4ade80';
    } else if (idx === e.typedIndex && isTargeted) {
      ctx.fillStyle = '#facc15';
    } else {
      ctx.fillStyle = '#ffffff';
    }
    ctx.fillText(ch, cursorX, centerY);
    cursorX += chW;
  }
}
