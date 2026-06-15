/**
 * Procedural Green Screen Simulation Generators
 * These generate custom graphic entities on a pure green background to test Chroma Key calculations
 */

export function drawGreenScreenBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
) {
  // A perfect, uniform chroma-key green (pure green)
  ctx.fillStyle = '#00FF00';
  ctx.fillRect(0, 0, width, height);
}

/**
 * Simulator 1: Cosmic Voyager
 * Features a high-tech orbital droid with HUD displays, rotating rings, and energetic particle trails.
 */
export function renderCosmicVoyager(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeMs: number
) {
  const t = timeMs / 1000;
  const cx = width / 2;
  const cy = height / 2;

  // 1. Draw green screen backing
  drawGreenScreenBackground(ctx, width, height);

  // Rotate entire HUD
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(t * 0.15);

  // 2. Outer Technical Alignment Circle
  ctx.strokeStyle = 'rgba(6, 182, 212, 0.9)'; // Neon Cyan
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 140, 0, Math.PI * 2);
  ctx.stroke();

  // Dashed segment
  ctx.strokeStyle = 'rgba(244, 63, 94, 0.85)'; // Neon Rose
  ctx.lineWidth = 1.5;
  ctx.setLineDash([8, 12]);
  ctx.beginPath();
  ctx.arc(0, 0, 155, -t, Math.PI * 2 - t);
  ctx.stroke();
  ctx.setLineDash([]); // Reset

  // 3. Tech HUD ticks
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI) / 6;
    const startR = 125;
    const endR = 135;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * startR, Math.sin(angle) * startR);
    ctx.lineTo(Math.cos(angle) * endR, Math.sin(angle) * endR);
    ctx.stroke();
  }

  ctx.restore();

  // 4. Draw central floating droid (does not rotate fully with HUD)
  const dy = cy + Math.sin(t * 2) * 18; // Float up & down
  const dx = cx + Math.cos(t * 0.8) * 35; // Bob left & right

  // Hovering energy thruster glow (orange-cyan)
  const thrustHeight = 25 + Math.sin(t * 15) * 8;
  const gradient = ctx.createLinearGradient(dx, dy + 25, dx, dy + 25 + thrustHeight);
  gradient.addColorStop(0, 'rgba(249, 115, 22, 1)'); // Deep orange
  gradient.addColorStop(0.5, 'rgba(234, 179, 8, 0.6)'); // Yellow
  gradient.addColorStop(1, 'rgba(234, 179, 8, 0)'); // Transparent
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(dx - 12, dy + 25);
  ctx.quadraticCurveTo(dx, dy + 25 + thrustHeight + 5, dx + 12, dy + 25);
  ctx.closePath();
  ctx.fill();

  // Droid main body
  ctx.fillStyle = '#1e293b'; // Slate armor (foreground)
  ctx.strokeStyle = '#38bdf8'; // Sky blue border
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(dx, dy, 32, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Visor background (dark cyber space)
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(dx, dy - 2, 24, Math.PI * 0.1, Math.PI * 0.9);
  ctx.lineTo(dx + 20, dy - 8);
  ctx.lineTo(dx - 20, dy - 8);
  ctx.closePath();
  ctx.fill();

  // Visor glowing eye
  const blink = Math.sin(t * 4.5);
  if (blink > -0.92) {
    const eyeGrad = ctx.createRadialGradient(dx, dy + 2, 2, dx, dy + 2, 12);
    eyeGrad.addColorStop(0, '#ffffff');
    eyeGrad.addColorStop(0.3, '#38bdf8');
    eyeGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = eyeGrad;
    ctx.beginPath();
    ctx.arc(dx, dy + 2, 12, 0, Math.PI * 2);
    ctx.fill();
  }

  // Energy core pulsing chest
  const pulsingSize = 4 + Math.sin(t * 8) * 2;
  ctx.fillStyle = '#f43f5e';
  ctx.beginPath();
  ctx.arc(dx - 12, dy - 18, pulsingSize, 0, Math.PI * 2);
  ctx.fill();

  // Antennas
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(dx - 15, dy - 28);
  ctx.lineTo(dx - 22, dy - 48);
  ctx.moveTo(dx + 15, dy - 28);
  ctx.lineTo(dx + 22, dy - 48);
  ctx.stroke();

  // Glow nodes on antennae
  ctx.fillStyle = '#22c55e'; // green dot
  ctx.beginPath();
  ctx.arc(dx - 22, dy - 48, 3, 0, Math.PI * 2);
  ctx.arc(dx + 22, dy - 48, 3, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Simulator 2: Kinetic Particle Nebula
 * Renders swirling particle ribbons with transparency gradients - perfect for verifying feathering curves.
 */
export function renderKineticNebula(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeMs: number
) {
  const t = timeMs / 1000;
  const cx = width / 2;
  const cy = height / 2;

  // 1. Fill chroma key green
  drawGreenScreenBackground(ctx, width, height);

  // 2. Render spinning cyber star center
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-t * 0.4);

  const starSides = 6;
  ctx.fillStyle = 'rgba(168, 85, 247, 0.85)'; // Purple neon
  ctx.strokeStyle = '#e9d5ff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i = 0; i < starSides * 2; i++) {
    const angle = (i * Math.PI) / starSides;
    const r = i % 2 === 0 ? 45 : 18;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 3. Render 32 orbiting particle nodes with overlapping semi-transparent orbits
  const numParticles = 36;
  for (let i = 0; i < numParticles; i++) {
    const angleOffset = (i * Math.PI * 2) / numParticles;
    // Layered orbital math
    const orbitRadius = 130 + Math.sin(t + i * 0.4) * 45;
    const currentAngle = t * 0.8 + angleOffset;
    
    const px = cx + Math.cos(currentAngle) * orbitRadius;
    const py = cy + Math.sin(currentAngle) * orbitRadius * Math.cos(t * 0.3); // squashed 3d perspective

    // Particle size changes dynamically
    const size = 6 + Math.sin(t * 2.5 + i) * 3.5;

    // Outer glow
    const glow = ctx.createRadialGradient(px, py, 1, px, py, size * 2.2);
    // Alternate violet, fuschia, lime
    let colorStart = 'rgba(236, 72, 153, 1)'; // pink
    let colorEnd = 'rgba(236, 72, 153, 0)';
    if (i % 3 === 1) {
      colorStart = 'rgba(6, 182, 212, 1)'; // cyan
      colorEnd = 'rgba(6, 182, 212, 0)';
    } else if (i % 3 === 2) {
      colorStart = 'rgba(234, 179, 8, 1)'; // gold yellow
      colorEnd = 'rgba(234, 179, 8, 0)';
    }

    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(0.3, colorStart);
    glow.addColorStop(1, colorEnd);

    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(px, py, size * 2.2, 0, Math.PI * 2);
    ctx.fill();
    
    // Tiny hard center core to trace transparency edges
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px, py, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Dynamic connecting laser vectors (with shifting alphas)
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a1 = t * 0.5 + (i * Math.PI) / 4;
    const a2 = t * 0.5 + ((i + 1) * Math.PI) / 4;
    const radius = 100 + Math.sin(t * 2 + i) * 20;

    const x1 = cx + Math.cos(a1) * radius;
    const y1 = cy + Math.sin(a1) * radius;
    const x2 = cx + Math.cos(a2) * radius;
    const y2 = cy + Math.sin(a2) * radius;
    
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
  }
  ctx.stroke();
}

/**
 * Simulator 3: Hyperactive Pixel Hero
 * Classic pixel art robot playing dynamic bouncing and running cycle animations.
 */
export function renderPixelHero(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeMs: number
) {
  const t = timeMs / 1000;
  const cx = width / 2;
  const cy = height / 2;

  // 1. Draw green screen backing
  drawGreenScreenBackground(ctx, width, height);

  // 2. Floating Bounce coordinates
  const bounceY = cy + Math.abs(Math.sin(t * 4)) * -40 + 15;
  const rx = cx + Math.sin(t * 0.9) * 120; // wander horizontally
  const ry = bounceY;

  // Draw shadow on the green floor (it's part of the subject, dark grey overlay)
  ctx.fillStyle = 'rgba(0, 50, 0, 0.25)';
  ctx.beginPath();
  const shadowWidth = 55 - (cy - ry) * 0.3;
  ctx.ellipse(rx, cy + 45, shadowWidth, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  const pxSize = 4; // Pixel scaling mesh

  // Draw a charming retro robot pixel art!
  // Body blueprint coordinates relative to (rx, ry)
  ctx.save();
  ctx.translate(rx, ry);

  // Wobble frame rotation
  ctx.rotate(Math.sin(t * 8) * 0.05);

  // Robot Ears/Antennae (Pixel block grid)
  ctx.fillStyle = '#a8a29e'; // stone grey
  // Left antenna
  ctx.fillRect(-22, -45, 6, 12);
  ctx.fillRect(-22, -45, 14, 6);
  // Right antenna
  ctx.fillRect(16, -45, 6, 12);
  ctx.fillRect(8, -45, 14, 6);

  // Antenna tips (pulsating Red & Cyan lights)
  const pulseLeft = Math.sin(t * 12) > 0 ? '#ef4444' : '#b91c1c';
  const pulseRight = Math.sin(t * 12) < 0 ? '#06b6d4' : '#0891b2';
  ctx.fillStyle = pulseLeft;
  ctx.fillRect(-22, -53, 6, 8);
  ctx.fillStyle = pulseRight;
  ctx.fillRect(16, -53, 6, 8);

  // Robot Head (Boxy steel helmet)
  ctx.fillStyle = '#e2e8f0'; // bright metal
  ctx.fillRect(-26, -33, 52, 34);
  
  // Helmet secondary color highlights (Brushed metal side guards)
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(-26, -33, 6, 34);
  ctx.fillRect(20, -33, 6, 34);

  // Visor Panel
  ctx.fillStyle = '#1e293b'; // dark glass visor
  ctx.fillRect(-18, -26, 36, 16);

  // Glowing eyes
  const isEyeBlowing = Math.sin(t * 1.5) > 0.88;
  if (!isEyeBlowing) {
    ctx.fillStyle = '#22c55e'; // glowing green eyes
    ctx.fillRect(-12, -22, 8, 8);
    ctx.fillRect(4, -22, 8, 8);
    // Pupil highlights
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-10, -22, 3, 3);
    ctx.fillRect(6, -22, 3, 3);
  } else {
    // Closed blink lines
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, -18);
    ctx.lineTo(-4, -18);
    ctx.moveTo(4, -18);
    ctx.lineTo(12, -18);
    ctx.stroke();
  }

  // Mouth/Grille
  ctx.fillStyle = '#64748b';
  ctx.fillRect(-10, -6, 20, 3);

  // Neck joint
  ctx.fillStyle = '#475569';
  ctx.fillRect(-6, 1, 12, 6);

  // Torso / Body (Chassis with power core)
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(-28, 7, 56, 40);
  
  // Side stripes
  ctx.fillStyle = '#f43f5e'; // red stripes
  ctx.fillRect(-28, 12, 4, 30);
  ctx.fillRect(24, 12, 4, 30);

  // Power Core Panel in Chest (Spinning color wheel matrix)
  const coreAnimIdx = Math.floor(t * 6) % 4;
  let coreColor = '#eab308'; // yellow
  if (coreAnimIdx === 1) coreColor = '#3b82f6'; // blue
  else if (coreAnimIdx === 2) coreColor = '#ec4899'; // magenta
  else if (coreAnimIdx === 3) coreColor = '#10b981'; // emerald
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-14, 15, 28, 18);
  ctx.fillStyle = coreColor;
  ctx.fillRect(-8, 19, 16, 10);

  // Jetpack on Back left/right
  ctx.fillStyle = '#64748b';
  ctx.fillRect(-35, 15, 7, 24);
  ctx.fillRect(28, 15, 7, 24);

  // Fire thrusters from bottom of feet / base during bounce high!
  const isHigh = ry < cy - 8;
  if (isHigh) {
    const fireAnim = Math.sin(t * 22) > 0;
    ctx.fillStyle = fireAnim ? '#f97316' : '#ef4444';
    ctx.fillRect(-20, 47, 8, 15);
    ctx.fillRect(12, 47, 8, 15);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(-18, 47, 4, 8);
    ctx.fillRect(14, 47, 4, 8);
  } else {
    // Normal legs standing block
    ctx.fillStyle = '#475569';
    ctx.fillRect(-18, 47, 8, 6);
    ctx.fillRect(10, 47, 8, 6);
  }

  ctx.restore();
}
