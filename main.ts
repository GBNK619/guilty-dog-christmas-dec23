// Caught Red-Pawed
// A deterministic 1024x1024 PNG painted pixel by pixel in pure TypeScript.
// The turkey attacked first. The gravy paw prints are purely circumstantial.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const W = 1024;
const H = 1024;
type Col = [number, number, number];
const img = new Uint8Array(W * H * 3);

function put(x: number, y: number, c: Col, a = 1): void {
  const xi = Math.round(x);
  const yi = Math.round(y);
  if (xi < 0 || yi < 0 || xi >= W || yi >= H) return;
  const i = (yi * W + xi) * 3;
  img[i] = Math.round(img[i] * (1 - a) + c[0] * a);
  img[i + 1] = Math.round(img[i + 1] * (1 - a) + c[1] * a);
  img[i + 2] = Math.round(img[i + 2] * (1 - a) + c[2] * a);
}
function box(x0: number, y0: number, x1: number, y1: number, c: Col, a = 1): void {
  for (let y = Math.floor(y0); y < y1; y++)
    for (let x = Math.floor(x0); x < x1; x++) put(x, y, c, a);
}
function ell(cx: number, cy: number, rx: number, ry: number, c: Col, a = 1): void {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) put(x, y, c, a);
    }
}
function disc(cx: number, cy: number, r: number, c: Col, a = 1): void {
  ell(cx, cy, r, r, c, a);
}
function ring(cx: number, cy: number, rx: number, ry: number, w: number, c: Col, a = 1): void {
  for (let y = Math.floor(cy - ry - w); y <= cy + ry + w; y++)
    for (let x = Math.floor(cx - rx - w); x <= cx + rx + w; x++) {
      const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
      if (Math.abs(d - 1) * Math.min(rx, ry) <= w / 2) put(x, y, c, a);
    }
}
function arc(cx: number, cy: number, rx: number, ry: number, w: number,
             a0: number, a1: number, c: Col, a = 1): void {
  for (let y = Math.floor(cy - ry - w); y <= cy + ry + w; y++)
    for (let x = Math.floor(cx - rx - w); x <= cx + rx + w; x++) {
      const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
      if (Math.abs(d - 1) * Math.min(rx, ry) > w / 2) continue;
      let t = Math.atan2((y - cy) / ry, (x - cx) / rx);
      if (t < 0) t += Math.PI * 2;
      if (t >= a0 && t <= a1) put(x, y, c, a);
    }
}
function stroke(x0: number, y0: number, x1: number, y1: number, w: number, c: Col, a = 1): void {
  const steps = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
  for (let s = 0; s <= steps; s++)
    disc(x0 + ((x1 - x0) * s) / steps, y0 + ((y1 - y0) * s) / steps, w / 2, c, a);
}
function poly(pts: [number, number][], c: Col, a = 1): void {
  const ys = pts.map((p) => p[1]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
    const hits: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [xa, ya] = pts[i];
      const [xb, yb] = pts[(i + 1) % pts.length];
      if ((ya <= y && yb > y) || (yb <= y && ya > y))
        hits.push(xa + ((y - ya) / (yb - ya)) * (xb - xa));
    }
    hits.sort((p, q) => p - q);
    for (let i = 0; i + 1 < hits.length; i += 2)
      for (let x = Math.ceil(hits[i]); x <= hits[i + 1]; x++) put(x, y, c, a);
  }
}
function sparkle(x: number, y: number, r: number, c: Col): void {
  poly([[x, y - r], [x + r * 0.26, y - r * 0.26], [x + r, y], [x + r * 0.26, y + r * 0.26],
        [x, y + r], [x - r * 0.26, y + r * 0.26], [x - r, y], [x - r * 0.26, y - r * 0.26]], c, 0.95);
}
function pawPrint(x: number, y: number, s: number, c: Col, a: number): void {
  ell(x, y, 17 * s, 13 * s, c, a);
  for (const [dx, dy] of [[-21, -13], [-7, -19], [7, -19], [21, -13]] as const)
    ell(x + dx * s, y + dy * s, 6.5 * s, 8.5 * s, c, a);
}

// Palette
const WALL_TOP: Col = [24, 74, 82];
const WALL_LOW: Col = [46, 112, 104];
const FLOOR: Col = [150, 92, 54];
const FLOOR_D: Col = [112, 64, 36];
const RUG: Col = [168, 40, 48];
const RUG_D: Col = [128, 28, 38];
const FUR: Col = [226, 164, 92];
const FUR_L: Col = [248, 204, 142];
const FUR_D: Col = [170, 106, 54];
const CREAM: Col = [255, 244, 220];
const PINK: Col = [244, 150, 164];
const RED: Col = [214, 44, 44];
const RED_D: Col = [160, 28, 34];
const GRAVY: Col = [104, 58, 26];
const GRAVY_L: Col = [156, 96, 44];
const TURKEY: Col = [176, 102, 48];
const TURKEY_D: Col = [132, 70, 32];
const GOLD: Col = [252, 202, 64];
const GREEN: Col = [34, 128, 72];
const GREEN_D: Col = [22, 94, 54];
const GREEN_L: Col = [62, 168, 96];
const WHITE: Col = [255, 255, 255];
const INK: Col = [40, 32, 30];
const SILVER: Col = [216, 226, 232];

// ---- Wall: deep teal, warm glow behind the suspect ----
for (let y = 0; y < 720; y++) {
  const t = y / 720;
  box(0, y, W, y + 1, [
    Math.round(WALL_TOP[0] + (WALL_LOW[0] - WALL_TOP[0]) * t),
    Math.round(WALL_TOP[1] + (WALL_LOW[1] - WALL_TOP[1]) * t),
    Math.round(WALL_TOP[2] + (WALL_LOW[2] - WALL_TOP[2]) * t),
  ]);
}
ell(470, 470, 430, 400, [255, 214, 140], 0.13);
ell(470, 470, 300, 280, [255, 226, 160], 0.12);
// Snowy window, top right — it was a silent night, briefly
box(760, 70, 972, 330, [92, 56, 36]);
box(780, 90, 952, 310, [26, 44, 84]);
disc(892, 150, 34, [252, 240, 200]);
disc(878, 140, 30, [26, 44, 84], 0.55);
for (const [sx, sy] of [[812, 122], [842, 196], [812, 262], [920, 238], [936, 118], [866, 286]] as const)
  disc(sx, sy, 5, WHITE, 0.9);
box(858, 90, 874, 310, [92, 56, 36]);
box(780, 192, 952, 208, [92, 56, 36]);
ell(866, 316, 96, 18, WHITE, 0.95);

// ---- Garland + string lights across the top ----
for (let x = -20; x <= W + 20; x += 14) {
  const y = 44 + Math.sin((x / W) * Math.PI * 3) * 26;
  disc(x, y, 17, GREEN_D);
  disc(x + 6, y - 6, 11, GREEN);
}
const BULBS: Col[] = [RED, GOLD, [96, 200, 250], PINK, GREEN_L];
for (let i = 0; i < 15; i++) {
  const x = 40 + i * 66;
  const y = 58 + Math.sin((x / W) * Math.PI * 3) * 26;
  disc(x, y + 16, 15, BULBS[i % BULBS.length], 0.28);
  disc(x, y + 16, 8, BULBS[i % BULBS.length]);
  disc(x - 3, y + 12, 2.6, WHITE, 0.95);
}

// ---- Christmas tree, left ----
box(128, 648, 176, 724, [104, 62, 36]);
poly([[152, 96], [58, 330], [246, 330]], GREEN_D);
poly([[152, 210], [36, 500], [268, 500]], GREEN);
poly([[152, 350], [16, 676], [288, 676]], GREEN_D);
poly([[152, 390], [52, 650], [252, 650]], GREEN, 0.55);
sparkle(152, 88, 40, GOLD);
disc(152, 88, 10, [255, 232, 150]);
for (const [bx, by, bc] of [[152, 210, RED], [110, 300, GOLD], [196, 292, [96, 200, 250]],
                            [84, 430, PINK], [160, 408, RED], [226, 446, GOLD],
                            [70, 570, GOLD], [148, 548, [96, 200, 250]], [232, 586, RED],
                            [116, 640, RED], [196, 640, PINK]] as const) {
  disc(bx, by, 17, bc, 0.3);
  disc(bx, by, 11, bc);
  disc(bx - 4, by - 4, 3.5, WHITE, 0.95);
}
arc(152, 300, 78, 44, 6, 0.25, 2.9, GOLD, 0.85);
arc(152, 470, 104, 56, 6, 0.25, 2.9, GOLD, 0.85);
arc(152, 620, 122, 58, 6, 0.25, 2.9, GOLD, 0.85);
// Presents under the tree, one already investigated
box(28, 724, 132, 806, RED); box(72, 724, 88, 806, GOLD); box(28, 758, 132, 772, GOLD);
box(140, 748, 228, 820, [52, 120, 180]); box(176, 748, 190, 820, WHITE); box(140, 778, 228, 790, WHITE);
poly([[28, 724], [66, 688], [96, 724]], RED_D);

// ---- Floor + rug ----
box(0, 720, W, H, FLOOR);
box(0, 720, W, 736, [186, 124, 76]);
for (let y = 792; y < H; y += 72) box(0, y, W, y + 5, FLOOR_D, 0.5);
ell(512, 918, 470, 104, RUG);
ell(512, 918, 424, 88, RUG_D);
ell(512, 918, 384, 74, RUG);
ring(512, 918, 404, 81, 5, GOLD, 0.75);

// ---- Overturned chair, right: it never stood a chance ----
stroke(806, 640, 946, 560, 26, [120, 72, 40]);
stroke(830, 700, 972, 626, 26, [120, 72, 40]);
stroke(806, 640, 830, 700, 26, [104, 60, 34]);
stroke(946, 560, 972, 626, 26, [104, 60, 34]);
stroke(820, 668, 958, 592, 15, [150, 94, 54]);
stroke(806, 640, 742, 724, 20, [120, 72, 40]);
stroke(946, 560, 906, 668, 20, [120, 72, 40]);
stroke(830, 700, 786, 800, 20, [104, 60, 34]);
stroke(972, 626, 966, 736, 20, [104, 60, 34]);
disc(742, 724, 13, [84, 48, 28]); disc(786, 800, 13, [84, 48, 28]);
disc(966, 736, 13, [84, 48, 28]);

// Soft shadow under the suspect
ell(462, 958, 282, 44, [70, 36, 22], 0.38);

// ---- Gravy catastrophe, foreground right ----
ell(770, 908, 228, 62, GRAVY);
ell(706, 890, 132, 40, GRAVY_L, 0.55);
ell(852, 922, 104, 32, GRAVY_L, 0.4);
stroke(650, 894, 770, 880, 8, WHITE, 0.32);
for (const [dx, dy, dr] of [[560, 876, 14], [596, 940, 11], [958, 872, 13],
                            [986, 934, 10], [720, 968, 12], [892, 968, 9]] as const)
  ell(dx, dy, dr, dr * 0.55, GRAVY, 0.92);
// Scattered peas, carrots, sprouts — the vegetables fled first
for (const [px, py] of [[612, 852], [664, 968], [918, 846], [972, 900], [556, 916], [838, 972]] as const) {
  disc(px, py, 13, GREEN_L); disc(px - 4, py - 4, 4, WHITE, 0.8);
}
for (const [cx, cy, rot] of [[640, 824, 0.6], [936, 958, 2.2], [584, 966, 1.4]] as const) {
  poly([[cx, cy], [cx + Math.cos(rot) * 52, cy + Math.sin(rot) * 20],
        [cx + Math.cos(rot + 1.2) * 20, cy + Math.sin(rot + 1.2) * 20]], [240, 128, 44]);
  disc(cx, cy, 9, GREEN_L);
}

// ---- Toppled platter + turkey, upside down beside him ----
ell(782, 838, 168, 46, SILVER);
ell(782, 830, 146, 38, [238, 244, 248]);
ell(782, 832, 112, 28, [196, 208, 218]);
ell(768, 788, 128, 76, TURKEY);
ell(724, 760, 78, 44, [198, 124, 62], 0.8);
ell(812, 806, 66, 38, TURKEY_D, 0.65);
stroke(688, 748, 790, 724, 9, WHITE, 0.35);
// Drumsticks akimbo, bones pointing at the culprit
stroke(676, 812, 606, 764, 34, TURKEY_D);
disc(600, 758, 17, CREAM); disc(584, 770, 15, CREAM);
stroke(852, 742, 922, 690, 34, TURKEY_D);
disc(930, 684, 17, CREAM); disc(914, 672, 15, CREAM);
// One lone sprout balanced on top, untouched. Obviously.
disc(768, 706, 19, GREEN_L);
arc(768, 706, 12, 12, 4, 0.4, 4.6, GREEN_D, 0.8);
// Broken plate shards
poly([[596, 856], [648, 838], [640, 876]], SILVER);
poly([[930, 856], [982, 874], [940, 890]], SILVER);
stroke(612, 856, 636, 850, 4, [150, 166, 178]);

// ---- Tail, thumping guiltily behind him ----
arc(252, 880, 92, 62, 48, 2.4, 5.6, FUR);
arc(252, 880, 92, 62, 48, 3.1, 3.7, FUR_D);
disc(196, 828, 27, FUR_L);

// ---- Body: sitting very still, like a statue of innocence ----
ell(462, 748, 218, 226, FUR);
ell(462, 800, 132, 166, CREAM);
// Festive bow tie, now gravy-splattered
poly([[462, 648], [396, 616], [396, 680]], RED);
poly([[462, 648], [528, 616], [528, 680]], RED);
disc(462, 648, 19, RED_D);
disc(420, 640, 7, GRAVY, 0.85); disc(500, 660, 6, GRAVY, 0.85);
// Feet: left clean, right Exhibit A
ell(336, 946, 92, 42, FUR);
ell(592, 946, 92, 42, FUR);
for (const fx of [302, 336, 370, 558, 592, 626])
  stroke(fx, 922, fx, 948, 6, FUR_D, 0.7);
ell(622, 936, 48, 24, GRAVY, 0.8);
ell(588, 922, 22, 13, GRAVY, 0.65);

// ---- One paw raised in surrender; the other was just... there ----
stroke(300, 700, 222, 540, 78, FUR);
disc(214, 496, 60, FUR);
disc(214, 496, 51, FUR_L);
ell(214, 512, 25, 19, PINK);
for (const [tx, ty] of [[-35, -23], [-12, -36], [12, -36], [35, -23]] as const)
  ell(214 + tx, 496 + ty, 10.5, 13.5, PINK);
arc(214, 496, 88, 88, 7, 2.6, 3.7, FUR_D, 0.75);
arc(214, 496, 108, 108, 7, 2.7, 3.6, FUR_D, 0.45);
stroke(626, 716, 686, 836, 76, FUR);
disc(694, 862, 56, FUR);
ell(694, 862, 52, 44, GRAVY, 0.55);
for (const tx of [-30, -10, 10, 30]) ell(694 + tx, 896, 11, 9, GRAVY, 0.85);

// ---- Head: enormous, expressive, caught mid-blink of denial ----
ell(288, 470, 74, 168, FUR_D);           // floppy ears, pinned back
ell(636, 470, 74, 168, FUR_D);
ell(300, 492, 42, 128, [140, 82, 42]);
ell(624, 492, 42, 128, [140, 82, 42]);
disc(462, 446, 196, FUR);
ell(462, 330, 150, 92, FUR_L, 0.65);
// Eyebrow spots, raised to maximum innocence
ell(376, 366, 42, 20, FUR_L);
ell(548, 366, 42, 20, FUR_L);
arc(376, 356, 40, 24, 8, 3.6, 5.8, FUR_D);
arc(548, 356, 40, 24, 8, 3.6, 5.8, FUR_D);
// Huge wide eyes, glancing AWAY from the turkey
for (const ex of [380, 544]) {
  ell(ex, 438, 52, 64, WHITE);
  ell(ex - 16, 424, 36, 46, [92, 58, 34]);
  ell(ex - 19, 418, 19, 29, INK);
  disc(ex - 30, 400, 11, WHITE);
  disc(ex - 4, 438, 5.5, WHITE, 0.9);
}
// Muzzle with gravy on the chin — he has no idea how it got there
ell(462, 548, 122, 80, CREAM);
ell(462, 520, 46, 34, INK);
ell(446, 508, 15, 9, WHITE, 0.55);
arc(462, 556, 34, 22, 7, 0.4, 2.7, INK);
// Wavy guilty mouth
for (let i = 0; i < 4; i++)
  arc(424 + i * 26, 592, 14, 10, 6, i % 2 ? 3.3 : 0.2, i % 2 ? 6.0 : 2.9, INK);
ell(500, 614, 34, 18, GRAVY, 0.8);
disc(522, 636, 9, GRAVY, 0.85);
stroke(528, 640, 528, 664, 8, GRAVY, 0.8);
disc(528, 670, 8, GRAVY);
// Blush + sweat: the interrogation is working
ell(322, 540, 36, 19, PINK, 0.55);
ell(602, 540, 36, 19, PINK, 0.55);
for (const [sx, sy] of [[238, 322], [690, 306]] as const) {
  poly([[sx, sy - 36], [sx + 18, sy + 9], [sx - 18, sy + 9]], [140, 206, 236]);
  disc(sx, sy + 9, 18, [140, 206, 236]);
  disc(sx - 6, sy + 2, 5.5, WHITE, 0.9);
}

// ---- Santa hat, askew — it slipped during the incident ----
poly([[352, 300], [612, 238], [700, 96], [560, 150], [430, 196]], RED);
poly([[430, 196], [560, 150], [700, 96], [612, 238]], RED_D, 0.45);
stroke(352, 300, 612, 238, 52, WHITE);
for (const hx of [392, 462, 532, 592]) disc(hx, 292 - (hx - 392) * 0.24, 27, WHITE);
disc(706, 92, 40, WHITE);
disc(694, 80, 13, [232, 238, 244]);
// Tiny tilted halo above it all. He is an angel. Allegedly.
ring(430, 168, 92, 24, 14, GOLD, 0.95);
ring(430, 168, 92, 24, 5, [255, 228, 146]);
sparkle(322, 140, 18, GOLD);
sparkle(548, 128, 15, GOLD);

// ---- Gravy paw prints: platter -> dog -> fleeing the scene ----
pawPrint(648, 934, 1.05, GRAVY, 0.8);
pawPrint(540, 974, 1.0, GRAVY, 0.62);
pawPrint(428, 996, 0.95, GRAVY, 0.45);
pawPrint(716, 884, 0.9, GRAVY, 0.7);

// Steam still rising off the evidence
function wisp(cx: number, baseY: number, h: number, phase: number): void {
  for (let t = 0; t <= 1; t += 0.02) {
    const x = cx + Math.sin(t * 7 + phase) * 15 * (0.4 + t);
    disc(x, baseY - t * h, 5 - t * 2, WHITE, 0.24 * (1 - t * 0.6));
  }
}
wisp(712, 716, 96, 0.8);
wisp(836, 722, 110, 2.6);
sparkle(120, 150, 15, GOLD);
sparkle(700, 430, 14, GOLD);
sparkle(962, 470, 16, GOLD);

// ---- PNG encoder (CRC32 + zlib, 8-bit RGB, filter 0) ----
const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
const raw = Buffer.alloc(H * (1 + W * 3));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 3)] = 0;
  raw.set(img.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 2; // truecolor RGB
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', ihdr),
  chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);
if (W !== 1024 || H !== 1024) throw new Error(`canvas must be 1024x1024, got ${W}x${H}`);
if (png.length > 1024 * 1024) throw new Error(`entry.png too large: ${png.length} bytes > 1 MiB`);
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, 'entry.png');
fs.writeFileSync(outPath, png);
const pctOfLimit = ((png.length / (1024 * 1024)) * 100).toFixed(1);
console.log(`wrote ${outPath} ${W}x${H} ${png.length} bytes (${pctOfLimit}% of the 1 MiB limit)`);
