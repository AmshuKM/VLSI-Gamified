// The city as a scene: silent until its chips are mended, then lit by the learner's own drawings. The stage draws it.
import {
  BoxGeometry, CircleGeometry, ConeGeometry, DirectionalLight, Group, HemisphereLight, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera,
  PlaneGeometry, PointLight, Raycaster, Scene, SphereGeometry, SpotLight, TorusGeometry, Vector2, Vector3, type Material, type Object3D,
} from 'three';
import { aim, onScreen, type Look, type Rect, type View } from '../../../src/scene/camera';
import { glowSprite } from '../../../src/scene/models';
import { add, ball, brass, canvasTexture, paint, random, rod, softBox, steel, strokes, turned } from '../../../src/scene/paint';
import type { ChipId, District } from '../game/game';
import { charcoal, cream, enamel, teal, thingFor, wood, type Thing } from './models';

export interface CityState { district: District; next: ChipId | null; awake: ChipId[]; /** How brightly each mended chip is working its thing. */ power: Partial<Record<ChipId, number>> }
export interface CityView extends View {
  show(state: CityState): void;
  /** Where a chip's label goes, in window pixels. */
  where(id: ChipId): { x: number; y: number } | null;
  pick(x: number, y: number): ChipId | null;
  towards(id: ChipId): void;
  approach(near: number): void;
}

const WHOLE: Look = { at: new Vector3(0, 1.05, 0.1), yaw: 0.4, pitch: 0.36, halfWidth: 4.95, halfHeight: 3.35 }, ROUND = 4.6;
/** Which part of the city each thing is in, where it is, how big, how far above it its label sits, and how far a tap reaches. */
const PLACES: Record<ChipId, { in: District; at: [number, number, number]; size: number; label: number; reach: number }> = {
  lamp: { in: 1, at: [-1.62, 0.06, 1.12], size: 1.25, label: -0.24, reach: 0.55 },
  sign: { in: 1, at: [-2.55, 1.32, 0.72], size: 0.8, label: 1.12, reach: 0.6 },
  bakery: { in: 1, at: [-0.72, 0.2, 0.7], size: 1.02, label: 1.32, reach: 0.65 },
  alarm: { in: 1, at: [1.12, 1.02, 0.68], size: 0.62, label: 1.3, reach: 0.55 },
  tram: { in: 1, at: [3.02, 0.06, 1.02], size: 1.2, label: 1.6, reach: 0.6 },
  board: { in: 2, at: [-0.35, 0.02, 2.2], size: 0.95, label: -0.22, reach: 0.6 },
  tickets: { in: 2, at: [-3.05, 0.08, 0.95], size: 0.95, label: 1.3, reach: 0.55 },
  fare: { in: 2, at: [-1.75, 0.08, 1.0], size: 0.95, label: -0.24, reach: 0.6 },
  news: { in: 2, at: [1.6, 0.02, 1.55], size: 1, label: 1.3, reach: 0.65 },
  library: { in: 2, at: [3.1, 0.2, 0.95], size: 0.8, label: 1.95, reach: 0.6 },
  first: { in: 3, at: [-1.05, 0.02, 2.15], size: 0.95, label: -0.22, reach: 0.55 },
  watch: { in: 3, at: [-2.95, 0.14, 0.95], size: 0.85, label: 1.35, reach: 0.55 },
  roof: { in: 3, at: [0.35, 1.9, 0.05], size: 1.15, label: 1.3, reach: 0.65 },
  bargain: { in: 3, at: [3.05, 0.02, 1.25], size: 0.95, label: 1.15, reach: 0.6 },
  inverter: { in: 3, at: [0.35, 0.06, 0.95], size: 1, label: 1.62, reach: 0.6 },
  bell: { in: 4, at: [-3.15, 0.06, 1.05], size: 1, label: 1.4, reach: 0.6 },
  crier: { in: 4, at: [-1.5, 0.02, 2.0], size: 0.95, label: -0.2, reach: 0.6 },
  line: { in: 4, at: [0.55, 0.02, 1.0], size: 1, label: 1.4, reach: 0.6 },
  phone: { in: 4, at: [-0.72, 0.02, 0.88], size: 0.85, label: 2.3, reach: 0.5 },
  market: { in: 4, at: [1.6, 0.02, 1.95], size: 0.95, label: -0.22, reach: 0.65 },
  coats: { in: 5, at: [-3.15, 0.1, 1.0], size: 0.95, label: 1.4, reach: 0.6 },
  turnstile: { in: 5, at: [1.75, 0.04, 1.25], size: 0.95, label: -0.22, reach: 0.65 },
  tower: { in: 5, at: [-0.65, 0, -0.35], size: 3.5, label: 3.35, reach: 0.95 },
  station: { in: 5, at: [3.15, 0.1, 1.1], size: 1, label: 1.5, reach: 0.6 },
  adder: { in: 5, at: [-1.2, 0.34, 1.75], size: 0.85, label: -0.5, reach: 0.6 },
  door: { in: 6, at: [-0.35, 0.3, 0.72], size: 0.8, label: 1.3, reach: 0.55 },
  ballots: { in: 6, at: [-1.75, 0.02, 1.85], size: 0.95, label: -0.22, reach: 0.6 },
  lift: { in: 6, at: [-3.2, 0.04, 0.85], size: 1.05, label: 1.6, reach: 0.65 },
  crossroads: { in: 6, at: [0.95, 0.02, 2.0], size: 0.95, label: -0.22, reach: 0.6 },
  gum: { in: 6, at: [1.72, 0.02, 0.95], size: 0.85, label: 1.35, reach: 0.45 },
  post: { in: 6, at: [3.05, 0.08, 1.0], size: 0.95, label: -0.24, reach: 0.6 },
  warehouse: { in: 7, at: [-2.55, 0.02, 1.0], size: 0.95, label: 1.15, reach: 0.65 },
  quay: { in: 7, at: [-0.95, 0.02, 1.05], size: 1, label: -0.2, reach: 0.6 },
  shipbell: { in: 7, at: [0.55, 0.02, 0.85], size: 0.9, label: 1.35, reach: 0.6 },
  customs: { in: 7, at: [2.85, 0.02, 0.95], size: 0.95, label: 1.2, reach: 0.6 },
  ship: { in: 7, at: [0.6, 0, 2.35], size: 1.25, label: -0.22, reach: 0.75 },
  signal: { in: 4, at: [3.2, 0.5, 0.65], size: 0.95, label: 1.5, reach: 0.6 },
};
const IDS = Object.keys(PLACES) as ChipId[], idsIn = (district: District) => IDS.filter(id => PLACES[id].in === district);
const { lerp } = MathUtils, { sin } = Math;

const brick = () => paint('#b0573a', { contrast: 0.06, angle: 0, wobble: 0.1 }), slate = () => paint('#2c5560', { contrast: 0.07, angle: 0.2 }), stone = () => paint('#d9d2bd', { contrast: 0.04 });
// the districts in the distance: everything in one cold colour, so they stand back
const far = () => paint('#3a5966', { contrast: 0.05 }), farther = () => paint('#2f4a57', { contrast: 0.05 }), farRoof = () => paint('#27404c', { contrast: 0.05 }), dark = new MeshStandardMaterial({ color: '#14242c', roughness: 0.4 });

const block = (parent: Object3D, w: number, h: number, d: number, m: Material, x: number, y: number, z: number, soft = 0.03) => add(parent, softBox(w, h, d, soft), m, x, y + h / 2, z);
/** A roof with two slopes, its ridge running from left to right. */
function roof(parent: Object3D, w: number, h: number, d: number, m: Material, x: number, y: number, z: number) {
  const r = add(parent, new ConeGeometry(Math.SQRT1_2, 1, 4, 1), m, x, y + h / 2, z);
  r.geometry.rotateY(Math.PI / 4);
  r.scale.set(w, h, d);
}

/** The round base, painted by whoever stands on it. */
function base(world: Group, paintOn: (g: CanvasRenderingContext2D, at: { px: number; unit: number; to(n: number): number; area(colour: string, x: number, z: number, w: number, d: number): void }) => void) {
  const px = 1400, unit = px / (ROUND * 2), to = (n: number) => px / 2 + n * unit;
  const top = canvasTexture(px, px, g => {
    strokes(g, '#4d7a5a', { count: 1500, contrast: 0.05, wobble: 3, length: 34 });
    const area = (colour: string, x: number, z: number, w: number, d: number) => { g.fillStyle = colour; g.fillRect(to(x), to(z), w * unit, d * unit); };
    paintOn(g, { px, unit, to, area });
  });
  add(world, turned([[0, -0.55], [ROUND - 0.35, -0.55], [ROUND - 0.05, -0.4], [ROUND, -0.08], [ROUND, 0], [0, 0]], 80), paint('#213f45', { contrast: 0.05 }), 0, -0.012, 0);
  add(world, new CircleGeometry(ROUND - 0.02, 80), new MeshStandardMaterial({ map: top, roughness: 0.92 })).rotation.x = -Math.PI / 2;
}

const streetGround = (world: Group) => base(world, (g, { px, unit, to, area }) => {
    area('#9a9684', -ROUND, 0.55, ROUND * 2, 0.95); // the pavement
    area('#8b8878', -ROUND, 2.55, ROUND * 2, 0.35);
    area('#3c474c', -ROUND, 1.5, ROUND * 2, 1.05); // the road
    area('#46585a', -ROUND, -1.35, ROUND * 2, 0.5); // the road to the other districts
    g.strokeStyle = '#00000024'; // paving stones
    g.lineWidth = 2;
    for (let x = -ROUND; x < ROUND; x += 0.32) { g.beginPath(); g.moveTo(to(x), to(0.55)); g.lineTo(to(x), to(1.5)); g.stroke(); }
    g.beginPath(); g.moveTo(0, to(1.03)); g.lineTo(px, to(1.03)); g.stroke();
    for (let i = 0; i < 260; i++) { g.fillStyle = random() > 0.5 ? '#ffffff0d' : '#0000000d'; g.fillRect(random() * px, to(0.55) + random() * 2.35 * unit, 14 + random() * 40, 5); }
    g.lineWidth = 7; // tram lines
    for (const z of [1.82, 2.22]) { g.strokeStyle = '#1d262a'; g.beginPath(); g.moveTo(0, to(z) + 3); g.lineTo(px, to(z) + 3); g.stroke(); g.strokeStyle = '#a5b1b3'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, to(z)); g.lineTo(px, to(z)); g.stroke(); g.lineWidth = 7; }
});

/** A paved square, ruled like a drawing. */
const squareGround = (world: Group) => base(world, (g, { px, unit, to, area }) => {
  area('#46585a', -ROUND, -1.35, ROUND * 2, 0.5);
  area('#b3ab93', -ROUND, 0.5, ROUND * 2, 2.55);
  g.strokeStyle = '#6f6a5a55';
  g.lineWidth = 3;
  for (let n = -ROUND; n < ROUND; n += 0.425) { g.beginPath(); g.moveTo(to(n), to(0.5)); g.lineTo(to(n), to(3.05)); g.stroke(); if (n > 0.5 && n < 3.05) { g.beginPath(); g.moveTo(0, to(n)); g.lineTo(px, to(n)); g.stroke(); } }
  for (let i = 0; i < 200; i++) { g.fillStyle = random() > 0.5 ? '#ffffff14' : '#0000000d'; g.fillRect(random() * px, to(0.5) + random() * 2.5 * unit, 20 + random() * 36, 8); }
  g.strokeStyle = '#1d6a6899'; // a pair of compasses has been this way
  g.lineWidth = 9;
  for (const r of [0.62, 0.78]) { g.beginPath(); g.arc(to(0.6), to(1.85), r * unit, 0, 7); g.stroke(); }
});

/** The square outside the Drawing Office: a station, the office with its glass roof, and a library. */
function square(world: Group, windows: Material) {
  const frame = cream(), pane = (x: number, y: number, z: number, w: number, h: number, bars = 1) => {
    block(world, w + 0.09, h + 0.09, 0.05, frame, x, y - 0.045, z); add(world, new PlaneGeometry(w, h), windows, x, y + h / 2, z + 0.03);
    for (let i = 1; i <= bars; i++) add(world, new BoxGeometry(0.025, h, 0.02), frame, x - w / 2 + (i * w) / (bars + 1), y + h / 2, z + 0.035);
    add(world, new BoxGeometry(w, 0.025, 0.02), frame, x, y + h / 2, z + 0.035);
  };
  // the station, with a canopy over the machine and the gate
  block(world, 2.35, 1.3, 1, brick(), -2.45, 0, -0.1); block(world, 2.5, 0.1, 1.15, cream(), -2.45, 1.3, -0.1);
  block(world, 2.5, 0.06, 1.2, stone(), -2.45, 0, 0.9);
  block(world, 2.5, 0.07, 0.95, teal(), -2.45, 1.62, 0.82); for (const x of [-3.62, -1.18]) add(world, rod(0.035, 0.035, 1.56), charcoal(), x, 0.84, 1.22);
  pane(-2.95, 0.5, 0.41, 0.6, 0.5); pane(-1.85, 0.5, 0.41, 0.6, 0.5);
  // the office: tall windows for the light, and a saw-toothed glass roof
  block(world, 2.3, 1.75, 1.25, stone(), 0.35, 0, -0.15); block(world, 2.42, 0.1, 1.36, cream(), 0.35, 1.75, -0.15);
  for (const x of [-0.42, 0.35, 1.12]) pane(x, 0.82, 0.49, 0.52, 0.74, 1);
  block(world, 0.5, 0.7, 0.05, frame, 0.35, 0.02, 0.49); block(world, 0.4, 0.62, 0.06, enamel(), 0.35, 0.02, 0.5); add(world, ball(0.028, 10), brass, 0.47, 0.32, 0.56);
  for (const x of [-0.42, 0.35, 1.12]) { const slope = add(world, new BoxGeometry(0.76, 0.6, 0.04), windows, x, 2.05, 0.18); slope.rotation.x = -0.75; const back = add(world, new BoxGeometry(0.78, 0.5, 0.05), slate(), x, 2.06, -0.22); back.rotation.x = 0.55; for (const side of [-0.385, 0.385]) { const bar = add(world, new BoxGeometry(0.03, 0.62, 0.06), frame, x + side, 2.05, 0.18); bar.rotation.x = -0.75; } }
  // a pair of compasses over the door
  for (const turn of [-0.32, 0.32]) { const leg = add(world, rod(0.02, 0.008, 0.42, 8), brass, 0.35 + turn * 0.62, 2.55, 0.5); leg.rotation.z = turn; }
  add(world, ball(0.045, 14), brass, 0.35, 2.76, 0.5);
  // the library
  block(world, 1.65, 1.5, 1, cream(), 3, 0.14, -0.1); block(world, 1.85, 0.14, 1.75, stone(), 3, 0, 0.35); block(world, 1.8, 0.12, 1.12, stone(), 3, 1.64, -0.1);
  roof(world, 1.8, 0.45, 1.12, slate(), 3, 1.76, -0.1);
  pane(2.52, 0.55, 0.41, 0.36, 0.72); pane(3.5, 0.55, 0.41, 0.36, 0.72); pane(3.01, 0.95, 0.41, 0.36, 0.42);
  for (const [x, z, s] of [[-3.95, 1.55, 0.7], [2.35, 2.35, 0.72], [-1.5, -0.55, 1.05]] as const) {
    add(world, rod(0.035 * s, 0.06 * s, 0.6 * s, 10), wood(), x, 0.3 * s, z);
    for (const [dx, y, dz, r] of [[0, 0.85, 0, 0.32], [0.17, 0.7, 0.08, 0.22], [-0.17, 0.72, -0.04, 0.23]] as const) add(world, ball(r * s, 14), paint('#4f8152', { contrast: 0.09, wobble: 2 }), x + dx * s, y * s, z + dz * s);
  }
  block(world, 0.95, 0.05, 0.24, wood(), -2.2, 0.26, 2.25); block(world, 0.95, 0.2, 0.04, wood(), -2.2, 0.4, 2.12);
  for (const x of [-2.56, -1.84]) block(world, 0.05, 0.27, 0.2, charcoal(), x, 0, 2.25);
}

/** The Foundry's yard: a watchmaker's shop, the foundry itself with a wafer-shaped window, and a stall. */
const yardGround = (world: Group) => base(world, (g, { px, unit, to, area }) => {
  area('#46585a', -ROUND, -1.35, ROUND * 2, 0.5);
  area('#7d7466', -ROUND, 0.5, ROUND * 2, 2.55);
  for (let row = 0; row < 14; row++) for (let i = 0; i < 52; i++) { const x = -ROUND + i * 0.18 + (row % 2) * 0.09, tone = random(); g.fillStyle = tone > 0.66 ? '#8d8373' : tone > 0.33 ? '#857b6c' : '#756c5f'; g.fillRect(to(x) + 2, to(0.5 + row * 0.182) + 2, 0.18 * unit - 4, 0.182 * unit - 4); } // cobbles
  g.strokeStyle = '#1d262a'; g.lineWidth = 7; for (const z of [1.62, 1.86]) { g.beginPath(); g.moveTo(to(0.35), to(z)); g.lineTo(px, to(z)); g.stroke(); } // rails for the trucks
});
function yard(world: Group, windows: Material) {
  const frame = cream(), pane = (x: number, y: number, z: number, w: number, h: number) => { block(world, w + 0.09, h + 0.09, 0.05, frame, x, y - 0.045, z); add(world, new PlaneGeometry(w, h), windows, x, y + h / 2, z + 0.03); add(world, new BoxGeometry(0.025, h, 0.02), frame, x, y + h / 2, z + 0.035); add(world, new BoxGeometry(w, 0.025, 0.02), frame, x, y + h / 2, z + 0.035); };
  // the watchmaker's
  block(world, 1.5, 1.55, 1.1, teal(), -2.9, 0, -0.1); roof(world, 1.7, 0.65, 1.3, enamel(), -2.9, 1.55, -0.1);
  block(world, 0.75, 0.14, 0.5, stone(), -2.95, 0, 0.92); block(world, 0.4, 0.74, 0.05, frame, -2.38, 0.02, 0.46); block(world, 0.31, 0.66, 0.06, enamel(), -2.38, 0.02, 0.47); add(world, ball(0.025, 10), brass, -2.28, 0.36, 0.53);
  pane(-3.2, 1, 0.46, 0.34, 0.36); pane(-2.62, 1, 0.46, 0.34, 0.36);
  // the foundry
  block(world, 2.7, 1.8, 1.3, brick(), 0.35, 0, -0.2); block(world, 2.84, 0.1, 1.44, stone(), 0.35, 1.8, -0.2);
  for (const x of [-0.6, 1.3]) pane(x, 0.95, 0.46, 0.42, 0.56);
  add(world, rod(0.36, 0.36, 0.06, 40), frame, 0.35, 1.42, 0.46).rotation.x = Math.PI / 2; add(world, new CircleGeometry(0.3, 40), windows, 0.35, 1.42, 0.495);
  for (const i of [-1, 0, 1]) { add(world, new BoxGeometry(0.02, 0.6 - Math.abs(i) * 0.06, 0.02), frame, 0.35 + i * 0.15, 1.42, 0.5); add(world, new BoxGeometry(0.6 - Math.abs(i) * 0.06, 0.02, 0.02), frame, 0.35, 1.42 + i * 0.15, 0.5); }
  for (const x of [-0.72, 1.42]) add(world, rod(0.13, 0.18, 1.35, 16), brick(), x, 2.5, -0.5);
  // the stall, with its awning, and a store behind it
  block(world, 1.4, 1.2, 0.9, stone(), 3.05, 0, -0.15); roof(world, 1.55, 0.5, 1.05, slate(), 3.05, 1.2, -0.15); pane(3.05, 0.5, 0.31, 0.6, 0.42);
  for (const x of [2.45, 3.65]) add(world, rod(0.025, 0.025, 1.15), charcoal(), x, 0.58, 1.65);
  const cloth = add(world, new BoxGeometry(1.35, 0.04, 0.95), new MeshStandardMaterial({ map: canvasTexture(256, 64, g => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fbeccb' : '#c98a2c'; g.fillRect(i * 32, 0, 32, 64); } }), roughness: 0.9 }), 3.05, 1.2, 1.2); cloth.rotation.x = 0.16;
  // a truck of sand, which is where silicon comes from
  block(world, 0.62, 0.28, 0.42, charcoal(), 1.75, 0.12, 1.74); const sand = add(world, ball(0.27, 18), paint('#dcc48c', { contrast: 0.06 }), 1.75, 0.38, 1.74); sand.scale.set(1.05, 0.5, 0.7);
  for (const x of [1.55, 1.95]) for (const z of [1.54, 1.94]) add(world, rod(0.08, 0.08, 0.04, 16), brass, x, 0.09, z).rotation.x = Math.PI / 2;
  for (const [x, z, s] of [[-4, 1.1, 0.75], [-1.62, -0.45, 1.05]] as const) {
    add(world, rod(0.035 * s, 0.06 * s, 0.6 * s, 10), wood(), x, 0.3 * s, z);
    for (const [dx, y, dz, r] of [[0, 0.85, 0, 0.32], [0.17, 0.7, 0.08, 0.22], [-0.17, 0.72, -0.04, 0.23]] as const) add(world, ball(r * s, 14), paint('#4f8152', { contrast: 0.09, wobble: 2 }), x + dx * s, y * s, z + dz * s);
  }
}

/** Outside the Power House: a square for the crier, a market, and a hill with a signal on it. */
const powerGround = (world: Group) => base(world, (g, { px, unit, to, area }) => {
  area('#46585a', -ROUND, -1.35, ROUND * 2, 0.5);
  area('#a89c83', -ROUND, 0.5, ROUND * 2, 0.95);
  area('#3c474c', -ROUND, 1.35, 2.35, 0.62); // the tram comes this far
  g.fillStyle = '#b8ad95';
  g.beginPath(); g.arc(to(0.1), to(2.05), 2.05 * unit, 0, 7); g.fill();
  g.strokeStyle = '#6f6a5a55';
  g.lineWidth = 3;
  for (const r of [0.5, 0.95, 1.4, 1.85]) { g.beginPath(); g.arc(to(0.1), to(2.05), r * unit, 0, 7); g.stroke(); }
  for (let i = 0; i < 28; i++) { const a = (i * Math.PI) / 14; g.beginPath(); g.moveTo(to(0.1) + Math.cos(a) * 0.5 * unit, to(2.05) + Math.sin(a) * 0.5 * unit); g.lineTo(to(0.1) + Math.cos(a) * 2 * unit, to(2.05) + Math.sin(a) * 2 * unit); g.stroke(); }
  for (const z of [1.5, 1.8]) { g.strokeStyle = '#a5b1b3'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, to(z)); g.lineTo(to(-2.3), to(z)); g.stroke(); }
});
function powerYard(world: Group, windows: Material) {
  const frame = cream(), pane = (x: number, y: number, z: number, w: number, h: number) => { block(world, w + 0.09, h + 0.09, 0.05, frame, x, y - 0.045, z); add(world, new PlaneGeometry(w, h), windows, x, y + h / 2, z + 0.03); for (const n of [-1, 1]) add(world, new BoxGeometry(0.022, h, 0.02), frame, x + (n * w) / 6, y + h / 2, z + 0.035); for (const n of [1, 2]) add(world, new BoxGeometry(w, 0.022, 0.02), frame, x, y + (h * n) / 3, z + 0.035); };
  // the hall, with tall windows and a saw-toothed roof
  block(world, 4.1, 1.65, 1.35, brick(), -0.75, 0, -0.25); block(world, 4.22, 0.1, 1.46, stone(), -0.75, 1.65, -0.25);
  for (const x of [-2.25, -1.25, -0.25, 0.75]) { pane(x, 0.45, 0.43, 0.56, 0.95); roof(world, 0.98, 0.5, 1.36, slate(), x, 1.75, -0.25); }
  for (const [x, h] of [[-2.55, 2.5], [-1.95, 2.9]] as const) { add(world, rod(0.13, 0.19, h, 20), brick(), x, 1.5 + h / 2 - 0.2, -0.75); add(world, rod(0.17, 0.17, 0.1, 20), stone(), x, 1.3 + h - 0.12, -0.75); }
  // a dynamo in the yard, to show for it
  add(world, rod(0.24, 0.24, 0.5, 28), teal(), 1.72, 0.32, 0.72).rotation.z = Math.PI / 2; for (const x of [1.48, 1.96]) add(world, rod(0.28, 0.28, 0.05, 28), brass, x, 0.32, 0.72).rotation.z = Math.PI / 2; block(world, 0.66, 0.1, 0.5, charcoal(), 1.72, 0, 0.72);
  // the hill, and the line that goes up it
  const hill = add(world, new SphereGeometry(1.35, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), paint('#55835c', { contrast: 0.06, wobble: 3 }), 3.15, -0.03, 0.2); hill.scale.set(1, 0.42, 1);
  const poles: [number, number, number][] = [[0.55, 1.2, 1.0], [1.45, 1.22, 0.1], [2.35, 1.5, -0.1], [3.0, 1.72, 0.2]];
  for (const [x, y, z] of poles.slice(1)) { add(world, rod(0.028, 0.042, 1.25, 10), wood(), x, y - 0.6, z); add(world, new BoxGeometry(0.4, 0.04, 0.04), wood(), x, y - 0.1, z); }
  poles.slice(1).forEach(([bx, by, bz], i) => { const [ax, ay, az] = poles[i]!; for (const off of [-0.14, 0.14]) for (let n = 0; n < 6; n++) { // a wire that sags a little
    const at = (t: number) => new Vector3(ax + (bx - ax) * t + off, ay - 0.06 + (by - ay) * t - Math.sin(t * Math.PI) * 0.14, az + (bz - az) * t), a = at(n / 6), b = at((n + 1) / 6), bit = add(world, rod(0.007, 0.007, a.distanceTo(b), 5), charcoal());
    bit.position.copy(a).add(b).multiplyScalar(0.5); bit.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), b.sub(a).normalize());
  } });
  // the crowd that the crier has to reach
  const coats = ['#1f6d6a', '#c98a2c', '#3f6f9a', '#8d3a30', '#5f7a4c', '#d9d2bd'];
  for (let i = 0; i < 11; i++) { const a = 0.75 + i * 0.34, r = 0.92 + (i % 2) * 0.2, x = -0.85 + Math.cos(a) * r * 0.8, z = 2.35 + Math.sin(a) * r * 0.62; if (Math.hypot(x, z) > ROUND - 0.3 || Math.hypot(x + 1.5, z - 2) < 0.42) continue; add(world, turned([[0, 0], [0.09, 0], [0.085, 0.05], [0.05, 0.22], [0, 0.25]], 14), paint(coats[i % 6]!, { contrast: 0.04 }), x, 0, z); add(world, ball(0.055, 12), paint(i % 3 ? '#c98f68' : '#8a5a3c', { contrast: 0.03 }), x, 0.29, z); }
  block(world, 1.15, 0.07, 0.6, stone(), -3.2, 0, 0.95); block(world, 0.62, 0.05, 0.2, wood(), -3.45, 0.28, 0.72);
  for (const [x, z, s] of [[-3.9, 0.2, 1], [-2.95, -0.75, 0.9], [2.45, 1.35, 0.62]] as const) {
    add(world, rod(0.035 * s, 0.06 * s, 0.6 * s, 10), wood(), x, 0.3 * s, z);
    for (const [dx, y, dz, r] of [[0, 0.85, 0, 0.32], [0.17, 0.7, 0.08, 0.22], [-0.17, 0.72, -0.04, 0.23]] as const) add(world, ball(r * s, 14), paint('#4f8152', { contrast: 0.09, wobble: 2 }), x + dx * s, y * s, z + dz * s);
  }
}

/** The square under the Clock Tower: the hours laid out in the paving, a cloakroom, a bank and a station. */
const towerGround = (world: Group) => base(world, (g, { px, unit, to, area }) => {
  area('#46585a', -ROUND, -1.35, ROUND * 2, 0.5);
  area('#a39a86', -ROUND, 0.5, ROUND * 2, 2.55);
  g.strokeStyle = '#6f6a5a44'; g.lineWidth = 3;
  for (let n = -ROUND; n < ROUND; n += 0.36) { g.beginPath(); g.moveTo(to(n), to(0.5)); g.lineTo(to(n), to(3.05)); g.stroke(); }
  for (let n = 0.86; n < 3; n += 0.36) { g.beginPath(); g.moveTo(0, to(n)); g.lineTo(px, to(n)); g.stroke(); }
  const x = to(0.35), z = to(2), r = 0.92 * unit;
  g.fillStyle = '#c9bfa6'; g.beginPath(); g.arc(x, z, r * 1.12, 0, 7); g.fill();
  g.strokeStyle = '#1d6a68'; g.lineWidth = 12; g.beginPath(); g.arc(x, z, r * 1.12, 0, 7); g.stroke();
  g.lineCap = 'round';
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; g.lineWidth = i % 3 ? 9 : 17; g.beginPath(); g.moveTo(x + Math.sin(a) * r, z - Math.cos(a) * r); g.lineTo(x + Math.sin(a) * r * (i % 3 ? 0.88 : 0.76), z - Math.cos(a) * r * (i % 3 ? 0.88 : 0.76)); g.stroke(); }
  g.strokeStyle = '#a5b1b3'; g.lineWidth = 5; for (const n of [-0.42, -0.16]) { g.beginPath(); g.moveTo(to(1.6), to(n)); g.lineTo(px, to(n)); g.stroke(); }
});
function towerSquare(world: Group, windows: Material) {
  const frame = cream(), pane = (x: number, y: number, z: number, w: number, h: number) => { block(world, w + 0.09, h + 0.09, 0.05, frame, x, y - 0.045, z); add(world, new PlaneGeometry(w, h), windows, x, y + h / 2, z + 0.03); add(world, new BoxGeometry(0.025, h, 0.02), frame, x, y + h / 2, z + 0.035); add(world, new BoxGeometry(w, 0.025, 0.02), frame, x, y + h / 2, z + 0.035); };
  // the theatre, where the cloakroom is
  block(world, 1.7, 1.35, 1.1, enamel(), -3.0, 0, -0.1); roof(world, 1.85, 0.55, 1.25, slate(), -3.0, 1.35, -0.1); block(world, 1.5, 0.1, 0.62, stone(), -3.05, 0, 0.85);
  for (const x of [-3.55, -2.45]) pane(x, 0.5, 0.46, 0.34, 0.5); block(world, 0.52, 0.86, 0.05, frame, -3.0, 0.08, 0.46); block(world, 0.42, 0.78, 0.06, teal(), -3.0, 0.08, 0.47);
  // two wings for the tower to stand between
  for (const [x, w] of [[-1.62, 0.72], [0.45, 0.92]] as const) { block(world, w, 1.05, 0.95, stone(), x, 0, -0.35); block(world, w + 0.1, 0.09, 1.05, cream(), x, 1.05, -0.35); pane(x, 0.4, 0.13, w * 0.5, 0.42); }
  // the station, with a canopy, and a train that's waiting for the right time
  block(world, 1.75, 1, 0.7, brick(), 2.75, 0, 0.3); roof(world, 1.95, 0.42, 0.95, slate(), 2.75, 1, 0.3); for (const x of [2.25, 3.25]) pane(x, 0.42, 0.66, 0.4, 0.4); block(world, 1.9, 0.09, 0.75, stone(), 2.75, 0, 1.0);
  for (const [x, w, h] of [[2.35, 0.62, 0.34], [3.05, 0.62, 0.34]] as const) { block(world, w, h, 0.34, teal(), x, 0.12, -0.29); block(world, w * 0.86, 0.09, 0.28, windows, x, 0.3, -0.29); }
  // a table for the adding machine
  block(world, 0.95, 0.05, 0.7, wood(), -1.2, 0.29, 1.75); for (const x of [-1.6, -0.8]) for (const z of [1.47, 2.03]) add(world, rod(0.025, 0.03, 0.29, 8), wood(), x, 0.145, z);
  for (const [x, z, s] of [[-2.15, 2.55, 0.7], [2.6, 2.25, 0.75], [1.35, -0.55, 1]] as const) {
    add(world, rod(0.035 * s, 0.06 * s, 0.6 * s, 10), wood(), x, 0.3 * s, z);
    for (const [dx, y, dz, r] of [[0, 0.85, 0, 0.32], [0.17, 0.7, 0.08, 0.22], [-0.17, 0.72, -0.04, 0.23]] as const) add(world, ball(r * s, 14), paint('#4f8152', { contrast: 0.09, wobble: 2 }), x + dx * s, y * s, z + dz * s);
  }
}

/** In front of the Town Hall, where two roads cross. */
const hallGround = (world: Group) => base(world, (g, { unit, to, area }) => {
  area('#46585a', -ROUND, -1.35, ROUND * 2, 0.5); area('#aaa08a', -ROUND, 0.5, ROUND * 2, 0.95); area('#3c474c', -ROUND, 2.35, ROUND * 2, 0.62); area('#3c474c', 1.25, 0.4, 0.62, 4);
  g.strokeStyle = '#6f6a5a44'; g.lineWidth = 3; for (let n = -ROUND; n < ROUND; n += 0.36) { g.beginPath(); g.moveTo(to(n), to(0.5)); g.lineTo(to(n), to(1.45)); g.stroke(); }
  g.fillStyle = '#d9d2bd'; for (let i = 0; i < 6; i++) { g.fillRect(to(0.95), to(2.38 + i * 0.1), 0.22 * unit, 0.05 * unit); g.fillRect(to(1.29 + i * 0.1), to(2.08), 0.05 * unit, 0.22 * unit); }
});
function hallSquare(world: Group, windows: Material) {
  const frame = cream(), pane = (x: number, y: number, z: number, w: number, h: number) => { block(world, w + 0.09, h + 0.09, 0.05, frame, x, y - 0.045, z); add(world, new PlaneGeometry(w, h), windows, x, y + h / 2, z + 0.03); add(world, new BoxGeometry(0.025, h, 0.02), frame, x, y + h / 2, z + 0.035); add(world, new BoxGeometry(w, 0.025, 0.02), frame, x, y + h / 2, z + 0.035); };
  block(world, 3.1, 1.55, 1.25, stone(), -0.35, 0.18, -0.2); block(world, 3.3, 0.18, 1.7, stone(), -0.35, 0, 0); block(world, 3.24, 0.12, 1.4, cream(), -0.35, 1.73, -0.2); roof(world, 1.7, 0.5, 1.5, slate(), -0.35, 1.85, -0.2);
  for (const n of [1, 2]) block(world, 1.3, 0.09 * (3 - n), 0.2, stone(), -0.35, 0, 0.82 + n * 0.17);
  add(world, rod(0.5, 0.54, 0.4, 28), cream(), -0.35, 2.3, -0.2); add(world, new SphereGeometry(0.52, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), paint('#3f8f7f', { contrast: 0.06 }), -0.35, 2.5, -0.2); add(world, rod(0.015, 0.03, 0.5, 8), brass, -0.35, 3.2, -0.2);
  for (const x of [-1.55, -1.05, 0.35, 0.85]) { add(world, turned([[0, 0], [0.1, 0], [0.1, 0.06], [0.068, 0.09], [0.06, 1.42], [0.1, 1.46], [0.1, 1.55], [0, 1.55]], 20), cream(), x, 0.18, 0.56); } for (const x of [-1.3, 0.6]) pane(x, 0.62, 0.44, 0.32, 0.62);
  block(world, 1.25, 1.75, 0.95, brick(), -3.15, 0, -0.1); roof(world, 1.4, 0.5, 1.1, slate(), -3.15, 1.75, -0.1); for (const y of [0.5, 1.12]) pane(-2.75, y, 0.39, 0.24, 0.34);
  block(world, 1.55, 1.1, 0.95, enamel(), 3.0, 0, -0.05); roof(world, 1.7, 0.45, 1.1, slate(), 3.0, 1.1, -0.05); for (const x of [2.55, 3.45]) pane(x, 0.45, 0.44, 0.3, 0.4); block(world, 1.5, 0.08, 0.6, stone(), 3.05, 0, 0.9);
  for (const [x, z, s] of [[-3.95, 1.5, 0.7], [2.35, 2.05, 0.7], [1.75, -0.5, 1]] as const) { add(world, rod(0.035 * s, 0.06 * s, 0.6 * s, 10), wood(), x, 0.3 * s, z); for (const [dx, y, dz, r] of [[0, 0.85, 0, 0.32], [0.17, 0.7, 0.08, 0.22], [-0.17, 0.72, -0.04, 0.23]] as const) add(world, ball(r * s, 14), paint('#4f8152', { contrast: 0.09, wobble: 2 }), x + dx * s, y * s, z + dz * s); }
}

/** The quay, with the water in front of it. */
const harbourGround = (world: Group) => base(world, (g, { unit, to, area }) => {
  area('#8f8a78', -ROUND, -0.2, ROUND * 2, 1.75); g.strokeStyle = '#5f5a4e55'; g.lineWidth = 3; for (let n = -ROUND; n < ROUND; n += 0.42) { g.beginPath(); g.moveTo(to(n), to(-0.2)); g.lineTo(to(n), to(1.55)); g.stroke(); }
  area('#d9d2bd', -ROUND, 1.45, ROUND * 2, 0.12); area('#1b5468', -ROUND, 1.57, ROUND * 2, 4);
  g.strokeStyle = '#7fb3bd66'; g.lineWidth = 0.025 * unit; for (let i = 0; i < 40; i++) { const x = -4 + ((i * 1.73) % 8), z = 1.8 + ((i * 0.61) % 2.4); g.beginPath(); g.moveTo(to(x), to(z)); g.quadraticCurveTo(to(x + 0.15), to(z - 0.06), to(x + 0.3), to(z)); g.stroke(); }
});
function harbourQuay(world: Group, windows: Material) {
  const frame = cream(), pane = (x: number, y: number, z: number, w: number, h: number) => { block(world, w + 0.09, h + 0.09, 0.05, frame, x, y - 0.045, z); add(world, new PlaneGeometry(w, h), windows, x, y + h / 2, z + 0.03); add(world, new BoxGeometry(0.025, h, 0.02), frame, x, y + h / 2, z + 0.035); };
  for (const x of [-3.05, -1.95]) { block(world, 1.08, 1.4, 1.1, brick(), x, 0, -0.3); roof(world, 1.2, 0.55, 1.25, slate(), x, 1.4, -0.3); block(world, 0.5, 0.8, 0.05, teal(), x, 0, 0.26); pane(x, 0.98, 0.26, 0.34, 0.24); }
  block(world, 1.35, 1.05, 0.95, cream(), 2.95, 0, -0.25); roof(world, 1.5, 0.45, 1.1, enamel(), 2.95, 1.05, -0.25); for (const x of [2.6, 3.3]) pane(x, 0.42, 0.24, 0.3, 0.36);
  // the crane, which reaches out over the ship
  for (const x of [1.05, 1.65]) for (const z of [-0.75, -0.15]) add(world, rod(0.04, 0.055, 2.1, 8), teal(), x, 1.05, z); for (const y of [0.7, 1.4, 2.1]) { for (const z of [-0.75, -0.15]) block(world, 0.68, 0.06, 0.05, teal(), 1.35, y, z); for (const x of [1.05, 1.65]) block(world, 0.05, 0.06, 0.66, teal(), x, y, -0.45); }
  block(world, 0.62, 0.42, 0.6, enamel(), 1.35, 2.14, -0.45); pane(1.35, 2.28, -0.14, 0.32, 0.18); const jib = add(world, softBox(0.09, 0.09, 2.7, 0.02), brass, 1.35, 2.75, 0.55); jib.rotation.x = -0.16; add(world, rod(0.007, 0.007, 0.9, 5), charcoal(), 1.35, 2.5, 1.8); block(world, 0.2, 0.14, 0.2, charcoal(), 1.35, 1.95, 1.8);
  for (const x of [-3.3, -1.75, -0.3, 1.75, 3.2]) add(world, turned([[0, 0], [0.07, 0], [0.05, 0.1], [0.085, 0.14], [0.08, 0.18], [0, 0.19]], 16), charcoal(), x, 0, 1.42);
  for (const [x, z, s] of [[-0.75, -0.7, 1.1], [0.15, -0.95, 0.9]] as const) { add(world, rod(0.035 * s, 0.06 * s, 0.6 * s, 10), wood(), x, 0.3 * s, z); for (const [dx, y, dz, r] of [[0, 0.85, 0, 0.32], [0.17, 0.7, 0.08, 0.22], [-0.17, 0.72, -0.04, 0.23]] as const) add(world, ball(r * s, 14), paint('#4f8152', { contrast: 0.09, wobble: 2 }), x + dx * s, y * s, z + dz * s); }
}

/** Lantern Street. The windows warm up as its chips are mended. */
function street(world: Group, windows: Material) {
  const frame = cream(), door = (x: number, z: number, m: Material, y = 0.06) => { block(world, 0.42, 0.78, 0.05, frame, x, y, z); block(world, 0.32, 0.7, 0.06, m, x, y, z + 0.01); add(world, ball(0.025, 10), brass, x + 0.1, y + 0.36, z + 0.06); };
  const pane = (x: number, y: number, z: number, w = 0.3, h = 0.36) => { block(world, w + 0.09, h + 0.09, 0.05, frame, x, y - 0.045, z); add(world, new PlaneGeometry(w, h), windows, x, y + h / 2, z + 0.03); add(world, new BoxGeometry(0.025, h, 0.02), frame, x, y + h / 2, z + 0.035); add(world, new BoxGeometry(w, 0.025, 0.02), frame, x, y + h / 2, z + 0.035); };
  // the fishmonger's
  block(world, 1.45, 2.05, 1.2, teal(), -2.75, 0, -0.05);
  roof(world, 1.65, 0.72, 1.4, enamel(), -2.75, 2.05, -0.05);
  block(world, 0.22, 0.6, 0.22, brick(), -3.12, 2.2, -0.2);
  door(-3.1, 0.56, enamel()); pane(-2.42, 0.32, 0.56, 0.46, 0.44); pane(-3.1, 1.32, 0.56);
  add(world, softBox(0.5, 0.035, 0.035, 0.01), charcoal(), -2.4, 1.98, 0.62);
  // the bakery
  block(world, 1.72, 1.45, 1.2, brick(), -0.92, 0, -0.05);
  roof(world, 1.92, 0.75, 1.4, slate(), -0.92, 1.45, -0.05);
  block(world, 0.26, 0.75, 0.26, brick(), -1.4, 1.62, -0.1);
  door(-1.52, 0.56, teal()); block(world, 0.5, 0.06, 0.28, stone(), -1.52, 0, 0.72);
  // the bank
  block(world, 1.62, 1.75, 1.2, stone(), 1.12, 0.12, -0.05);
  block(world, 1.86, 0.12, 1.5, stone(), 1.12, 0, 0);
  block(world, 1.8, 0.14, 1.36, cream(), 1.12, 1.87, -0.02);
  roof(world, 1.8, 0.5, 1.36, slate(), 1.12, 2, -0.02);
  for (const x of [0.46, 0.8, 1.44, 1.78]) add(world, turned([[0, 0], [0.1, 0], [0.1, 0.06], [0.068, 0.09], [0.06, 1.62], [0.1, 1.66], [0.1, 1.75], [0, 1.75]], 20), cream(), x, 0.12, 0.62);
  door(1.12, 0.56, charcoal(), 0.12);
  // the tram stop
  block(world, 1.16, 0.06, 0.62, stone(), 3.18, 0, 0.88);
  for (const x of [2.72, 3.66]) add(world, rod(0.03, 0.03, 1.02), charcoal(), x, 0.55, 0.64);
  block(world, 1.18, 0.05, 0.62, teal(), 3.19, 1.05, 0.82);
  block(world, 0.72, 0.05, 0.2, wood(), 3.35, 0.3, 0.72); block(world, 0.72, 0.18, 0.04, wood(), 3.35, 0.42, 0.62);
  for (const x of [3.05, 3.65]) block(world, 0.05, 0.26, 0.16, charcoal(), x, 0.05, 0.72);
  // trees, and a postbox to walk into
  for (const [x, z, s] of [[0.02, 1.12, 0.8], [2.35, -0.1, 1.15], [-3.85, 0.85, 0.85]] as const) {
    add(world, rod(0.035 * s, 0.06 * s, 0.6 * s, 10), wood(), x, 0.3 * s, z);
    for (const [dx, y, dz, r] of [[0, 0.85, 0, 0.32], [0.17, 0.7, 0.08, 0.22], [-0.17, 0.72, -0.04, 0.23]] as const) add(world, ball(r * s, 14), paint('#4f8152', { contrast: 0.09, wobble: 2 }), x + dx * s, y * s, z + dz * s);
  }
  add(world, turned([[0, 0], [0.1, 0], [0.1, 0.05], [0.085, 0.06], [0.085, 0.4], [0.11, 0.42], [0.1, 0.47], [0, 0.52]]), enamel(), -2.02, 0, 1.3);
  add(world, new BoxGeometry(0.09, 0.016, 0.02), dark, -2.02, 0.36, 1.385);
}

/** The other districts, as they look from here. */
function skyline(world: Group, office: Group, power: Group, clock: Group, hall: Group, harbour: Group) {
  const pane = (x: number, y: number, z: number, w = 0.16, h = 0.24) => add(world, new PlaneGeometry(w, h), dark, x, y, z);
  // the clock tower
  block(clock, 0.92, 2.9, 0.92, far(), -2.35, 0, -2.35); block(clock, 1.08, 0.12, 1.08, farther(), -2.35, 2.05, -2.35); block(clock, 1.08, 0.12, 1.08, farther(), -2.35, 2.9, -2.35);
  roof(clock, 1.02, 1.1, 1.02, farRoof(), -2.35, 3.02, -2.35);
  add(clock, new CircleGeometry(0.32, 32), paint('#8fa5a6', { contrast: 0.03 }), -2.35, 2.52, -1.885); add(clock, new TorusGeometry(0.33, 0.03, 8, 40), farther(), -2.35, 2.52, -1.88);
  for (const [turn, long] of [[0.5, 0.2], [2.2, 0.26]] as const) { const hand = add(clock, new BoxGeometry(0.025, long, 0.01), dark, -2.35 + sin(turn) * long * 0.5, 2.52 + Math.cos(turn) * long * 0.5, -1.875); hand.rotation.z = -turn; }
  // the town hall
  block(hall, 1.9, 1.35, 1, farther(), -0.35, 0, -2.75); block(hall, 2.02, 0.1, 1.12, far(), -0.35, 1.35, -2.75);
  add(hall, rod(0.5, 0.54, 0.4, 24), far(), -0.35, 1.65, -2.75); add(hall, new SphereGeometry(0.52, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), farRoof(), -0.35, 1.84, -2.75); add(hall, rod(0.02, 0.03, 0.42, 8), farther(), -0.35, 2.52, -2.75);
  for (let i = 0; i < 5; i++) add(hall, new PlaneGeometry(0.16, 0.4), dark, -1.03 + i * 0.34, 0.75, -2.245);
  // the power house
  block(power, 1.55, 1.1, 0.95, far(), 1.85, 0, -2.35);
  for (const i of [0, 1, 2]) roof(power, 0.52, 0.34, 0.95, farRoof(), 1.33 + i * 0.52, 1.1, -2.35);
  for (const [x, h] of [[2.35, 2.9], [2.02, 2.5]] as const) { add(power, rod(0.11, 0.17, h, 18), farther(), x, h / 2, -2.95); add(power, rod(0.13, 0.13, 0.1, 18), farRoof(), x, h - 0.12, -2.95); }
  for (let i = 0; i < 4; i++) add(power, new PlaneGeometry(0.22, 0.34), dark, 1.32 + i * 0.36, 0.62, -1.87);
  // the foundry, behind the shop, and the drawing office, with a window in its roof
  block(world, 0.9, 0.85, 0.8, farther(), -3.55, 0, -1.55); add(world, rod(0.09, 0.13, 1.5, 14), far(), -3.8, 1.2, -1.7); add(world, new CircleGeometry(0.16, 20), dark, -3.5, 0.45, -1.145);
  block(office, 0.95, 0.8, 0.7, far(), 0.72, 0, -3.35); const skylight = add(office, new PlaneGeometry(0.75, 0.4), dark, 0.72, 0.99, -3.1); skylight.rotation.x = -0.75;
  // the harbour
  add(harbour, new BoxGeometry(1.3, 0.02, 1.5), new MeshStandardMaterial({ color: '#17475a', roughness: 0.15, metalness: 0.2 }), 3.42, 0.005, -1.1).receiveShadow = true;
  for (const [x, z] of [[2.95, -0.62], [3.35, -0.62]] as const) add(harbour, rod(0.04, 0.05, 1.7, 8), farther(), x, 0.85, z);
  block(harbour, 0.62, 0.3, 0.34, far(), 3.15, 1.62, -0.62); const jib = block(harbour, 1.5, 0.07, 0.07, farther(), 3.35, 1.98, -0.62); jib.rotation.z = 0.12;
  add(harbour, rod(0.008, 0.008, 0.95, 5), charcoal(), 3.95, 1.6, -0.62);
  for (const [x, z, m] of [[3.78, -0.62, far()], [3.5, -1.62, farther()]] as const) block(harbour, 0.42, 0.22, 0.24, m, x, 0.06, z);
}

/** A cat, asleep on the bakery's step until there's something worth getting up for. */
function cat(world: Group) {
  const all = new Group(), fur = paint('#33393d', { contrast: 0.05 }), head = new Group(), eyes = new Group();
  all.position.set(-1.14, 0, 0.98);
  all.rotation.y = 0.5;
  all.scale.setScalar(0.82);
  world.add(all);
  add(all, ball(0.15, 16), fur, 0, 0.12, 0).scale.set(0.95, 0.85, 1.25);
  const tail = add(all, new TorusGeometry(0.15, 0.028, 8, 20, 3.4), fur, 0.02, 0.04, 0.02);
  tail.rotation.x = Math.PI / 2;
  all.add(head);
  add(head, ball(0.1, 16), fur);
  for (const x of [-0.055, 0.055]) { add(head, new ConeGeometry(0.035, 0.075, 4), fur, x, 0.1, 0); add(eyes, ball(0.018, 8), new MeshStandardMaterial({ color: '#f0b93a', emissive: '#f0b93a', emissiveIntensity: 0.9 }), x * 0.75, 0.02, 0.09); }
  head.add(eyes);
  return { head, eyes, tail };
}

function tramCar(world: Group, lit: Material) {
  const car = new Group();
  car.position.set(-2.9, 0, 2.02);
  world.add(car);
  block(car, 1.75, 0.34, 0.56, enamel(), 0, 0.14, 0, 0.05); block(car, 1.7, 0.36, 0.54, cream(), 0, 0.46, 0, 0.03); block(car, 1.8, 0.08, 0.6, teal(), 0, 0.82, 0, 0.03);
  for (let i = 0; i < 5; i++) for (const side of [1, -1]) { const w = add(car, new PlaneGeometry(0.24, 0.25), lit, -0.62 + i * 0.31, 0.65, side * 0.275); if (side < 0) w.rotation.y = Math.PI; }
  for (const x of [-0.55, 0.55]) for (const z of [-0.2, 0.2]) { const wheel = add(car, rod(0.1, 0.1, 0.05, 18), charcoal(), x, 0.1, z); wheel.rotation.x = Math.PI / 2; }
  const front = add(car, new CircleGeometry(0.06, 16), lit, 0.88, 0.3, 0); front.rotation.y = Math.PI / 2;
  const pole = add(car, rod(0.012, 0.012, 0.5, 6), steel, -0.2, 1.05, 0); pole.rotation.z = 0.7;
  return car;
}

export function createCityView(calm: boolean): CityView {
  const scene = new Scene(), camera = new PerspectiveCamera(24, 1, 1, 300), world = new Group(), parts: Record<District, Group> = { 1: new Group(), 2: new Group(), 3: new Group(), 4: new Group(), 5: new Group(), 6: new Group(), 7: new Group() }, powerAway = new Group(), clockAway = new Group(), hallAway = new Group(), harbourAway = new Group();
  scene.add(world, powerAway, clockAway, hallAway, harbourAway, ...Object.values(parts));
  const windows = new MeshStandardMaterial({ color: '#27414a', emissive: '#ffb84d', emissiveIntensity: 0, roughness: 0.4 }), inTram = windows.clone();
  skyline(world, parts[1], powerAway, clockAway, hallAway, harbourAway);
  streetGround(parts[1]); street(parts[1], windows);
  squareGround(parts[2]); square(parts[2], windows);
  yardGround(parts[3]); yard(parts[3], windows);
  powerGround(parts[4]); powerYard(parts[4], windows);
  towerGround(parts[5]); towerSquare(parts[5], windows);
  hallGround(parts[6]); hallSquare(parts[6], windows);
  harbourGround(parts[7]); harbourQuay(parts[7], windows);
  const pet = cat(parts[1]), car = tramCar(parts[1], inTram);
  const things = Object.fromEntries(IDS.map(id => { const t = thingFor(id), { at, size, in: part } = PLACES[id]; t.group.position.set(...at); t.group.scale.setScalar(size); parts[part].add(t.group); return [id, t]; })) as Record<ChipId, Thing>;
  const middle = Object.fromEntries(IDS.map(id => [id, new Vector3(...PLACES[id].at).add(new Vector3(0, PLACES[id].size * 0.55, 0.1))])) as Record<ChipId, Vector3>;

  const sky = new HemisphereLight('#9cc8dc', '#2b3a3a', 1.1), fill = new DirectionalLight('#8fb8d8', 0.7), moon = new SpotLight('#b5dcf7', 900, 40, 0.42, 0.5, 2);
  fill.position.set(6, 5, 9);
  moon.position.set(-7.5, 13, 9);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  moon.shadow.bias = -0.0005;
  moon.shadow.normalBias = 0.02;
  moon.shadow.camera.near = 5;
  const lights = (['lamp', 'sign', 'bakery', 'tram', 'board', 'library', 'roof', 'inverter', 'line', 'market', 'phone', 'station', 'door', 'quay', 'ship'] as const).map(id => { const light = new PointLight('#ffb768', 0, 0, 2); light.position.copy(middle[id]).add(new Vector3(0.05, id === 'lamp' || id === 'tram' ? 0.25 : -0.1, 0.45)); return { id, light }; });
  scene.add(sky, fill, moon, moon.target, ...lights.map(l => l.light));

  const beacon = glowSprite(); // draws the eye to the suggested next thing
  beacon.material.depthTest = false;
  beacon.renderOrder = 1;
  scene.add(beacon);
  const targets = IDS.map(id => { // what a tap can land on: never drawn, only hit
    const target = new Mesh(new SphereGeometry(PLACES[id].reach, 12, 8), new MeshBasicMaterial());
    target.position.copy(middle[id]);
    target.visible = false;
    target.updateMatrixWorld();
    return { id, target };
  });

  let state: CityState = { district: 1, next: null, awake: [], power: {} }, near = 0, by: ChipId = 'lamp', time = 0, first = true, changed = true, beckon = 0, warm = 0, up = 0, drive = 0;
  const power = Object.fromEntries(IDS.map(id => [id, 0])) as Record<ChipId, number>;

  function tick(dt: number): ReturnType<View['tick']> {
    const ringing = (state.district === 1 && ((state.power.alarm ?? 0) > 0 || power.alarm > 0)) || (state.district === 3 && power.watch > 0) || (state.district === 4 && power.bell + power.crier > 0) || (state.district === 5 && power.turnstile + power.tower + power.station + power.adder > 0) || (state.district === 6 && state.awake.includes('crossroads')) || (state.district === 7 && power.shipbell + power.ship > 0), // or a clock going round
       alive = !calm && (state.awake.length > 0 || state.next !== null);
    if (!changed && !alive && !ringing) return 'still';
    if (!calm) time += dt;
    const ease = (now: number, goal: number, speed: number) => (calm || first || Math.abs(goal - now) < 0.003 ? goal : now + (goal - now) * (1 - Math.exp(-dt * speed)));
    const goals = { warm: state.awake.length / idsIn(state.district).length, beckon: +!!state.next, up: +state.awake.includes('bakery'), drive: state.power.tram ?? 0 };
    let settled = true;
    for (const id of IDS) { power[id] = ease(power[id], state.power[id] ?? 0, 7); if (power[id] !== (state.power[id] ?? 0)) settled = false; things[id].show(power[id], calm ? 0 : time); }
    warm = ease(warm, goals.warm, 2.5); beckon = ease(beckon, goals.beckon, 4); up = ease(up, goals.up, 4); drive = ease(drive, goals.drive, 1.6);
    settled &&= warm === goals.warm && beckon === goals.beckon && up === goals.up && drive === goals.drive;
    first = false;
    const was = changed;
    changed = !settled;

    windows.emissiveIntensity = warm * 1.1;
    inTram.emissiveIntensity = drive * 1.3;
    for (const { id, light } of lights) light.intensity = PLACES[id].in === state.district ? power[id] * (id === 'lamp' || id === 'tram' ? 5 : 3.4) : 0;
    sky.intensity = 1.1 + warm * 0.6;
    fill.intensity = 0.7 + warm * 0.35;
    car.position.x = lerp(-2.9, 2.1, drive);
    beacon.visible = beckon > 0;
    if (state.next) { beacon.position.copy(middle[state.next]); beacon.scale.setScalar(2.1); }
    beacon.material.opacity = beckon * (calm ? 0.6 : 0.55 + 0.25 * sin(time * 1.7));
    pet.eyes.visible = up > 0.5;
    pet.head.position.set(0, lerp(0.13, 0.28, up), lerp(0.2, 0.16, up));
    pet.head.rotation.y = up * sin(time * 0.6) * 0.5;
    return was || !settled || (!calm && (up > 0 || ringing)) ? 'moving' : 'lively';
  }

  const look: Look = { ...WHOLE, at: new Vector3() };
  function point(free: Rect) {
    look.at.copy(WHOLE.at).lerp(middle[by], near);
    look.halfWidth = lerp(WHOLE.halfWidth, 1.2, near);
    look.halfHeight = lerp(WHOLE.halfHeight, 1.1, near);
    aim(camera, free, look);
  }
  const v = new Vector3(), ray = new Raycaster(), pointer = new Vector2();
  return {
    scene, camera, tick, point,
    show(to) {
      if (to.district !== state.district) first = true; // another part of the city is as it is, and doesn't wake up while you watch
      state = to;
      for (const part of [1, 2, 3, 4, 5, 6, 7] as const) parts[part].visible = part === to.district;
      powerAway.visible = to.district !== 4;
      clockAway.visible = to.district !== 5;
      hallAway.visible = to.district !== 6;
      harbourAway.visible = to.district !== 7;
      changed = true;
    },
    towards(id) { by = id; },
    approach(to) { near = to; },
    where(id) { const [x, y, z] = PLACES[id].at; return onScreen(v.set(x, y + PLACES[id].label, z), camera); },
    pick(x, y) {
      ray.setFromCamera(pointer.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), camera);
      const hit = ray.intersectObjects(targets.filter(t => PLACES[t.id].in === state.district).map(t => t.target))[0]?.object;
      return targets.find(t => t.target === hit)?.id ?? null;
    },
  };
}
