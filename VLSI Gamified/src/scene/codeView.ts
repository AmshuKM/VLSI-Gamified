// The Town Hall's mat as a scene: a chip in its package, with a plate for everything that goes in and comes out, a beat at a time. The stage draws it.
import { BoxGeometry, DirectionalLight, Group, HemisphereLight, Mesh, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, PointLight, Scene, SpotLight, Vector3 } from 'three';
import { aim, type Rect, type View } from '../../../src/scene/camera';
import { matModel } from '../../../src/scene/models';
import { add, ball, brass, canvasTexture, copper, paint, rod, softBox, steel, strokes, through, tube } from '../../../src/scene/paint';
import { shift, WHOLE, type Zoom } from '../../../src/scene/zoom';
import type { Beat } from '../code/verilog';
import type { ChipId } from '../game/game';
import { charcoal, cream, thingFor, type Thing } from './models';

/** As much as this has to know: which signals to show, and what they were on each beat of the run that's picked. */
export interface OnChip { chip: { id: ChipId; shows: string[] }; runs: Beat[][]; at: number; word: string; sent: number }
export interface CodeView extends View { show(page: OnChip): void; zoom(to: Zoom): void }
const X = -0.75, Z = 0.3, PACE = 1.5; // the chip's middle, and beats in a second
const signs = new Map<string, MeshStandardMaterial>();
export const sign = (text: string, small = false) => {
  const key = `${text} ${small}`;
  if (!signs.has(key)) signs.set(key, new MeshStandardMaterial({ roughness: 0.6, emissive: '#ffffff', emissiveIntensity: 0.1, map: canvasTexture(small ? 192 : 128, small ? 64 : 96, g => { strokes(g, small ? '#1d6a68' : '#f7ecd0', { count: 30, contrast: 0.02 }); g.fillStyle = small ? '#fffdf5' : '#17302f'; g.font = `700 ${small ? 38 : text.length > 2 ? 50 : 68}px "Atkinson Hyperlegible", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, small ? 96 : 64, small ? 34 : 52); }) }));
  return signs.get(key)!;
};

export function createCodeView(calm: boolean): CodeView {
  const scene = new Scene(), camera = new PerspectiveCamera(26, 1, 0.5, 60), drawn = new Group(), around = new Group();
  scene.add(matModel(5.9, 3.2), drawn, around);
  const sky = new HemisphereLight('#d6e8ea', '#4a4036', 1.5), fill = new DirectionalLight('#bcd8e6', 1), work = new SpotLight('#fff1da', 150, 24, 0.55, 0.7, 2), glow = new PointLight('#ffb768', 0, 0, 2), lamp = new MeshStandardMaterial({ color: '#8fa6a3', emissive: '#ffb84d', emissiveIntensity: 0, roughness: 0.35 });
  fill.position.set(3, 4, 9); work.position.set(-3.4, 8.5, 5.5); work.castShadow = true; work.shadow.mapSize.set(1024, 1024); work.shadow.bias = -0.0006; work.shadow.normalBias = 0.02; glow.position.set(2.35, 1.1, 1);
  scene.add(sky, fill, work, work.target, glow);

  let page: OnChip | null = null, thing: Thing | null = null, built: ChipId | null = null, sent = -1, clock = 0, power = 0, time = 0, changed = true, running = false, zoom = WHOLE;
  let boards: { name: string; board: Mesh }[] = [];
  function draw(g: OnChip) {
    drawn.traverse(o => { if (o instanceof Mesh) o.geometry.dispose(); });
    drawn.clear();
    boards = [];
    const outs = new Set(['left', 'right', 'floor', 'north', 'east', 'next', 'full', 'open', 'gum']), sides = [g.chip.shows.filter(n => !outs.has(n)), g.chip.shows.filter(n => outs.has(n))], deep = 1.5;
    add(drawn, softBox(1.5, 0.34, deep, 0.05), charcoal(), X, 0.24, Z); add(drawn, softBox(1.12, 0.03, 1.1, 0.02), paint('#3a4f70', { contrast: 0.04 }), X, 0.42, Z); add(drawn, new PlaneGeometry(0.9, 0.3), sign(g.chip.id === 'door' ? 'door' : g.chip.id, true), X, 0.44, Z + 0.2).rotation.x = -Math.PI / 2; add(drawn, ball(0.06, 14), lamp, X - 0.4, 0.44, Z - 0.38);
    for (const side of [-1, 1]) for (let i = 0; i < 6; i++) { const leg = add(drawn, softBox(0.22, 0.03, 0.09, 0.008), steel, X + side * 0.84, 0.13, Z - 0.6 + i * 0.24); leg.rotation.z = side * -0.5; }
    sides.forEach((names, s) => names.forEach((name, i) => {
      const side = s ? 1 : -1, z = Z + (i - (names.length - 1) / 2) * (names.length > 2 ? 0.62 : 0.8), x = X + side * 1.38;
      add(drawn, tube(through([X + side * 0.93, 0.07, Z + (z - Z) * 0.7], [X + side * 1.12, 0.05, z], [x, 0.05, z]), 0.02, 16), copper); add(drawn, rod(0.014, 0.018, 0.26, 8), brass, x, 0.13, z);
      const back = add(drawn, softBox(0.44, 0.46, 0.03, 0.01), cream(), x, 0.44, z); back.castShadow = true;
      const board = add(drawn, new PlaneGeometry(0.36, 0.27), sign('0'), x, 0.5, z + 0.018); add(drawn, new PlaneGeometry(0.4, 0.133), sign(name, true), x, 0.29, z + 0.018);
      boards.push({ name, board });
    }));
  }
  function tick(dt: number): ReturnType<View['tick']> {
    if (!page || !thing) return 'still';
    if (!calm) time += dt;
    const run = page.runs[page.at], end = (run?.length ?? 1) - 0.01, was = changed;
    if (running) { clock = calm ? end : Math.min(end, clock + dt * PACE); running = clock < end; }
    changed = false;
    const beat = run?.[Math.floor(clock)];
    for (const { name, board } of boards) board.material = sign(beat ? String(beat[name] ?? '?') : '-');
    lamp.emissiveIntensity = run && clock % 1 < 0.5 ? 1.4 : 0;
    const goal = +(page.word === 'works'), next = calm || Math.abs(goal - power) < 0.004 ? goal : power + (goal - power) * (1 - Math.exp(-dt * 6)), lively = next !== power;
    power = next;
    thing.show(power, calm ? 0 : time);
    glow.intensity = thing.glows ? power * 3 : 0;
    return was || running || lively || (!calm && thing.moves && power > 0) ? 'moving' : 'still';
  }
  return {
    scene, camera, tick,
    point(free: Rect) {
      aim(camera, free, { at: new Vector3(0, 0.42, 0.1), yaw: 0, pitch: 0.55, halfWidth: free.width < 500 ? 2.95 : 3.35, halfHeight: 1.15 }, 0.6);
      if (zoom.by === 1) return;
      const { x, y } = shift(zoom, free), { offsetX, offsetY } = camera.view!;
      camera.setViewOffset(innerWidth, innerHeight, offsetX - x / zoom.by, offsetY - y / zoom.by, innerWidth / zoom.by, innerHeight / zoom.by);
    },
    show(next) {
      page = next;
      if (built !== next.chip.id) { around.clear(); thing = thingFor(next.chip.id); thing.group.position.set(2.35, 0, 0.35); around.add(thing.group); built = next.chip.id; power = 0; clock = 0; running = false; sent = next.sent; draw(next); }
      if (next.sent !== sent) { clock = 0; running = next.sent > 0; sent = next.sent; }
      changed = true;
    },
    zoom(to) { zoom = to; changed = true; },
  };
}
