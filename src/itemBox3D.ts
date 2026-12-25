import Phaser from 'phaser';

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface Vec2 {
  x: number;
  y: number;
}

interface ProjectedFace {
  verts: Vec2[];
  innerVerts: Vec2[];
  depth: number;
  shade: number;
  faceIndex: number;
}

const CUBE_VERTS: Vec3[] = [
  { x: -1, y: -1, z: -1 },
  { x: 1, y: -1, z: -1 },
  { x: 1, y: 1, z: -1 },
  { x: -1, y: 1, z: -1 },
  { x: -1, y: -1, z: 1 },
  { x: 1, y: -1, z: 1 },
  { x: 1, y: 1, z: 1 },
  { x: -1, y: 1, z: 1 },
];

// Six faces with outward CCW winding (in screen coordinates where +Y is down, +Z is toward viewer)
const CUBE_FACES: Array<[number, number, number, number]> = [
  [4, 5, 6, 7], // front (+Z)
  [1, 0, 3, 2], // back (-Z)
  [5, 1, 2, 6], // right (+X)
  [0, 4, 7, 3], // left (-X)
  [0, 1, 5, 4], // top (-Y)
  [7, 6, 2, 3], // bottom (+Y)
];

// Directional light (normalized top-left-front)
const LIGHT_X = -0.34;
const LIGHT_Y = -0.66;
const LIGHT_Z = 0.67;

function hsvToRgb(h: number, s: number, v: number): [number, number, number] {
  const hue = ((h % 360) + 360) % 360;
  const c = v * s;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = v - c;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hue < 60) [r, g, b] = [c, x, 0];
  else if (hue < 120) [r, g, b] = [x, c, 0];
  else if (hue < 180) [r, g, b] = [0, c, x];
  else if (hue < 240) [r, g, b] = [0, x, c];
  else if (hue < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [
    Math.min(255, Math.max(0, Math.round((r + m) * 255))),
    Math.min(255, Math.max(0, Math.round((g + m) * 255))),
    Math.min(255, Math.max(0, Math.round((b + m) * 255))),
  ];
}

function rgbToHex(r: number, g: number, b: number): number {
  return ((r & 0xff) << 16) | ((g & 0xff) << 8) | (b & 0xff);
}

function computeVisibleFaces(
  cx: number,
  cy: number,
  radiusPx: number,
  phase: number
): ProjectedFace[] {
  const yaw = phase * 1.18;
  const pitch = 0.54 + Math.sin(phase * 0.75) * 0.12;
  const roll = 0.36;

  const cyaw = Math.cos(yaw);
  const syaw = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const cr = Math.cos(roll);
  const sr = Math.sin(roll);

  const camDist = 4.6;
  const rotated: Vec3[] = new Array(8);
  const proj: Vec2[] = new Array(8);

  for (let i = 0; i < 8; i++) {
    const v = CUBE_VERTS[i];
    // 1. Rotate around Y (spin)
    const x1 = v.x * cyaw + v.z * syaw;
    const y1 = v.y;
    const z1 = -v.x * syaw + v.z * cyaw;

    // 2. Rotate around X (tilt forward)
    const x2 = x1;
    const y2 = y1 * cp - z1 * sp;
    const z2 = y1 * sp + z1 * cp;

    // 3. Rotate around Z (classic diamond-corner cant)
    const x3 = x2 * cr - y2 * sr;
    const y3 = x2 * sr + y2 * cr;
    const z3 = z2;

    rotated[i] = { x: x3, y: y3, z: z3 };
    const persp = camDist / (camDist - z3);
    proj[i] = {
      x: cx + x3 * radiusPx * persp,
      y: cy + y3 * radiusPx * persp,
    };
  }

  const visible: ProjectedFace[] = [];

  for (let f = 0; f < CUBE_FACES.length; f++) {
    const [i0, i1, i2, i3] = CUBE_FACES[f];
    const p0 = proj[i0];
    const p1 = proj[i1];
    const p2 = proj[i2];
    const p3 = proj[i3];

    // 2D signed area for backface culling
    const cross2d = (p1.x - p0.x) * (p2.y - p0.y) - (p1.y - p0.y) * (p2.x - p0.x);
    if (cross2d <= 0) continue;

    const r0 = rotated[i0];
    const r1 = rotated[i1];
    const r2 = rotated[i2];
    const r3 = rotated[i3];

    // 3D outward face normal for directional lighting
    const ux = r1.x - r0.x;
    const uy = r1.y - r0.y;
    const uz = r1.z - r0.z;
    const vx = r2.x - r0.x;
    const vy = r2.y - r0.y;
    const vz = r2.z - r0.z;
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const nLen = Math.hypot(nx, ny, nz) || 1;
    nx /= nLen;
    ny /= nLen;
    nz /= nLen;
    // Ensure normal faces viewer (+Z)
    if (nz < 0) {
      nx = -nx;
      ny = -ny;
      nz = -nz;
    }

    const dot = Math.max(0, nx * LIGHT_X + ny * LIGHT_Y + nz * LIGHT_Z);
    const shade = 0.56 + 0.44 * dot;
    const depth = (r0.z + r1.z + r2.z + r3.z) * 0.25;

    const fcx = (p0.x + p1.x + p2.x + p3.x) * 0.25;
    const fcy = (p0.y + p1.y + p2.y + p3.y) * 0.25;
    const bevel = 0.72;
    const verts = [p0, p1, p2, p3];
    const innerVerts = verts.map((p) => ({
      x: fcx + (p.x - fcx) * bevel,
      y: fcy + (p.y - fcy) * bevel,
    }));

    visible.push({ verts, innerVerts, depth, shade, faceIndex: f });
  }

  // Painter's sort: farthest face first (lowest Z first)
  visible.sort((a, b) => a.depth - b.depth);
  return visible;
}

/**
 * Draws a genuinely 3D-projected, rotating, beveled rainbow prism item cube
 * with a glowing golden "?" core onto a Phaser Graphics object.
 */
export function draw3DItemBoxPhaser(
  gfx: Phaser.GameObjects.Graphics,
  cx: number,
  cy: number,
  radiusPx: number,
  phase: number
): void {
  gfx.clear();
  if (radiusPx < 2.5) return;

  const faces = computeVisibleFaces(cx, cy, radiusPx, phase);
  const baseHue = (phase * 58) % 360;

  // Soft outer prism aura
  const auraR = radiusPx * 1.42;
  const [ar, ag, ab] = hsvToRgb((baseHue + 40) % 360, 0.75, 1.0);
  gfx.fillStyle(rgbToHex(ar, ag, ab), 0.16);
  gfx.fillCircle(cx, cy, auraR);

  const edgeWidth = Math.max(1.2, Math.min(3.2, radiusPx * 0.095));

  for (const face of faces) {
    const faceHue = (baseHue + face.faceIndex * 55) % 360;
    const [r, g, b] = hsvToRgb(faceHue, 0.72, Math.min(1, face.shade * 0.96));
    const [ir, ig, ib] = hsvToRgb((faceHue + 28) % 360, 0.52, Math.min(1, face.shade * 1.12));

    // Outer shaded crystal face
    gfx.fillStyle(rgbToHex(r, g, b), 0.88);
    gfx.beginPath();
    gfx.moveTo(face.verts[0].x, face.verts[0].y);
    gfx.lineTo(face.verts[1].x, face.verts[1].y);
    gfx.lineTo(face.verts[2].x, face.verts[2].y);
    gfx.lineTo(face.verts[3].x, face.verts[3].y);
    gfx.closePath();
    gfx.fillPath();

    // Inner beveled prism facet
    gfx.fillStyle(rgbToHex(ir, ig, ib), 0.78);
    gfx.beginPath();
    gfx.moveTo(face.innerVerts[0].x, face.innerVerts[0].y);
    gfx.lineTo(face.innerVerts[1].x, face.innerVerts[1].y);
    gfx.lineTo(face.innerVerts[2].x, face.innerVerts[2].y);
    gfx.lineTo(face.innerVerts[3].x, face.innerVerts[3].y);
    gfx.closePath();
    gfx.fillPath();

    // Bevel corner struts connecting outer corners to inner bevel
    gfx.lineStyle(Math.max(1, edgeWidth * 0.65), 0xffffff, 0.45);
    for (let k = 0; k < 4; k++) {
      gfx.beginPath();
      gfx.moveTo(face.verts[k].x, face.verts[k].y);
      gfx.lineTo(face.innerVerts[k].x, face.innerVerts[k].y);
      gfx.strokePath();
    }

    // Crisp specular border around the face
    gfx.lineStyle(edgeWidth, 0x0f172a, 0.75);
    gfx.beginPath();
    gfx.moveTo(face.verts[0].x, face.verts[0].y);
    gfx.lineTo(face.verts[1].x, face.verts[1].y);
    gfx.lineTo(face.verts[2].x, face.verts[2].y);
    gfx.lineTo(face.verts[3].x, face.verts[3].y);
    gfx.closePath();
    gfx.strokePath();

    gfx.lineStyle(Math.max(1, edgeWidth * 0.55), 0xfef9c3, 0.85);
    gfx.beginPath();
    gfx.moveTo(face.innerVerts[0].x, face.innerVerts[0].y);
    gfx.lineTo(face.innerVerts[1].x, face.innerVerts[1].y);
    gfx.lineTo(face.innerVerts[2].x, face.innerVerts[2].y);
    gfx.lineTo(face.innerVerts[3].x, face.innerVerts[3].y);
    gfx.closePath();
    gfx.strokePath();
  }

  // Glowing golden "?" emblem floating inside the 3D crystal cube
  const qScale = radiusPx * 0.54;
  if (qScale >= 2.2) {
    const pulse = 1 + Math.sin(phase * 5.2) * 0.08;
    const s = qScale * pulse;

    // Warm radiant core behind "?"
    gfx.fillStyle(0xfef08a, 0.34);
    gfx.fillCircle(cx, cy, s * 1.15);

    const drawQShape = (ox: number, oy: number, thick: number, color: number) => {
      gfx.lineStyle(thick, color, 1);
      gfx.beginPath();
      // Top hook of "?"
      gfx.moveTo(cx + ox - s * 0.44, cy + oy - s * 0.34);
      gfx.lineTo(cx + ox - s * 0.24, cy + oy - s * 0.64);
      gfx.lineTo(cx + ox + s * 0.26, cy + oy - s * 0.64);
      gfx.lineTo(cx + ox + s * 0.46, cy + oy - s * 0.34);
      gfx.lineTo(cx + ox + s * 0.34, cy + oy - s * 0.04);
      gfx.lineTo(cx + ox + s * 0.0, cy + oy + s * 0.1);
      gfx.lineTo(cx + ox + s * 0.0, cy + oy + s * 0.32);
      gfx.strokePath();

      // Bottom dot of "?"
      gfx.fillStyle(color, 1);
      gfx.fillCircle(cx + ox, cy + oy + s * 0.62, Math.max(1.2, thick * 0.58));
    };

    const mainThick = Math.max(1.8, s * 0.34);
    // Crisp dark outline
    drawQShape(0, s * 0.06, mainThick * 1.68, 0x1e1b4b);
    // Bright gold body
    drawQShape(0, 0, mainThick, 0xfde047);
    // White specular highlight
    drawQShape(-s * 0.05, -s * 0.05, mainThick * 0.42, 0xffffff);
  }
}

/**
 * Draws the same rotating 3D beveled item cube onto a 2D CanvasRenderingContext2D
 * (used by 2-player local split-screen).
 */
export function draw3DItemBoxCanvas(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radiusPx: number,
  phase: number
): void {
  if (radiusPx < 2.5) return;

  const faces = computeVisibleFaces(cx, cy, radiusPx, phase);
  const baseHue = (phase * 58) % 360;

  ctx.save();
  // Soft outer aura
  const [ar, ag, ab] = hsvToRgb((baseHue + 40) % 360, 0.75, 1.0);
  ctx.fillStyle = `rgba(${ar},${ag},${ab},0.18)`;
  ctx.beginPath();
  ctx.arc(cx, cy, radiusPx * 1.4, 0, Math.PI * 2);
  ctx.fill();

  const edgeWidth = Math.max(1.1, Math.min(3.0, radiusPx * 0.095));

  for (const face of faces) {
    const faceHue = (baseHue + face.faceIndex * 55) % 360;
    const [r, g, b] = hsvToRgb(faceHue, 0.72, Math.min(1, face.shade * 0.96));
    const [ir, ig, ib] = hsvToRgb((faceHue + 28) % 360, 0.52, Math.min(1, face.shade * 1.12));

    ctx.fillStyle = `rgba(${r},${g},${b},0.88)`;
    ctx.beginPath();
    ctx.moveTo(face.verts[0].x, face.verts[0].y);
    ctx.lineTo(face.verts[1].x, face.verts[1].y);
    ctx.lineTo(face.verts[2].x, face.verts[2].y);
    ctx.lineTo(face.verts[3].x, face.verts[3].y);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = `rgba(${ir},${ig},${ib},0.78)`;
    ctx.beginPath();
    ctx.moveTo(face.innerVerts[0].x, face.innerVerts[0].y);
    ctx.lineTo(face.innerVerts[1].x, face.innerVerts[1].y);
    ctx.lineTo(face.innerVerts[2].x, face.innerVerts[2].y);
    ctx.lineTo(face.innerVerts[3].x, face.innerVerts[3].y);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = Math.max(1, edgeWidth * 0.65);
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.moveTo(face.verts[k].x, face.verts[k].y);
      ctx.lineTo(face.innerVerts[k].x, face.innerVerts[k].y);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(15,23,42,0.75)';
    ctx.lineWidth = edgeWidth;
    ctx.beginPath();
    ctx.moveTo(face.verts[0].x, face.verts[0].y);
    ctx.lineTo(face.verts[1].x, face.verts[1].y);
    ctx.lineTo(face.verts[2].x, face.verts[2].y);
    ctx.lineTo(face.verts[3].x, face.verts[3].y);
    ctx.closePath();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(254,249,195,0.85)';
    ctx.lineWidth = Math.max(1, edgeWidth * 0.55);
    ctx.beginPath();
    ctx.moveTo(face.innerVerts[0].x, face.innerVerts[0].y);
    ctx.lineTo(face.innerVerts[1].x, face.innerVerts[1].y);
    ctx.lineTo(face.innerVerts[2].x, face.innerVerts[2].y);
    ctx.lineTo(face.innerVerts[3].x, face.innerVerts[3].y);
    ctx.closePath();
    ctx.stroke();
  }

  // Glowing golden "?" emblem
  const qScale = radiusPx * 0.54;
  if (qScale >= 2.2) {
    const pulse = 1 + Math.sin(phase * 5.2) * 0.08;
    const s = qScale * pulse;

    ctx.fillStyle = 'rgba(254,240,138,0.34)';
    ctx.beginPath();
    ctx.arc(cx, cy, s * 1.15, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const drawQ = (ox: number, oy: number, thick: number, color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = thick;
      ctx.beginPath();
      ctx.moveTo(cx + ox - s * 0.44, cy + oy - s * 0.34);
      ctx.lineTo(cx + ox - s * 0.24, cy + oy - s * 0.64);
      ctx.lineTo(cx + ox + s * 0.26, cy + oy - s * 0.64);
      ctx.lineTo(cx + ox + s * 0.46, cy + oy - s * 0.34);
      ctx.lineTo(cx + ox + s * 0.34, cy + oy - s * 0.04);
      ctx.lineTo(cx + ox + s * 0.0, cy + oy + s * 0.1);
      ctx.lineTo(cx + ox + s * 0.0, cy + oy + s * 0.32);
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(cx + ox, cy + oy + s * 0.62, Math.max(1.2, thick * 0.58), 0, Math.PI * 2);
      ctx.fill();
    };

    const mainThick = Math.max(1.8, s * 0.34);
    drawQ(0, s * 0.06, mainThick * 1.68, '#1e1b4b');
    drawQ(0, 0, mainThick, '#fde047');
    drawQ(-s * 0.05, -s * 0.05, mainThick * 0.42, '#ffffff');
  }

  ctx.restore();
}
