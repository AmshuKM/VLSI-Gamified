// The Harbour's mat as a scene: the whole chip from above, its power, its timing or its tests, whichever is on show. The stage draws it.
import { DirectionalLight, Group, HemisphereLight, Mesh, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, PointLight, Raycaster, Scene, SpotLight, Vector2, Vector3, type Material, type Object3D } from 'three';
import { aim, type Rect, type View } from '../../../src/scene/camera';
import { matModel } from '../../../src/scene/models';
import { add, ball, brass, copper, rod, softBox, steel } from '../../../src/scene/paint';
import { shift, WHOLE, type Zoom } from '../../../src/scene/zoom';
import { LIMITS, patternsOf, type Dock } from '../dock/dock';
import { beside, BLOCKS, clockIt, FAULTS, light, missed, NEEDS, place, ROOM, SIDE, spotOf, WIRES_BY } from '../dock/sims';
import type { ChipId } from '../game/game';
import { sign } from './codeView';
import { charcoal, cream, enamel, teal, thingFor, type Thing } from './models';

export interface DockView extends View { show(dock: Dock): void; placeAt(x: number, y: number): number | null; zoom(to: Zoom): void }
const X = -0.75, Z = 0.12, TICK = 0.17, START = -2.05;

export function createDockView(calm: boolean): DockView {
  const scene = new Scene(), camera = new PerspectiveCamera(26, 1, 0.5, 60), drawn = new Group(), around = new Group();
  scene.add(matModel(5.9, 3.2), drawn, around);
  const sky = new HemisphereLight('#d6e8ea', '#4a4036', 1.5), fill = new DirectionalLight('#bcd8e6', 1), work = new SpotLight('#fff1da', 150, 24, 0.55, 0.7, 2), glow = new PointLight('#ffb768', 0, 0, 2);
  fill.position.set(3, 4, 9); work.position.set(-3.4, 8.5, 5.5); work.castShadow = true; work.shadow.mapSize.set(1024, 1024); work.shadow.bias = -0.0006; work.shadow.normalBias = 0.02; glow.position.set(2.35, 1.1, 1);
  scene.add(sky, fill, work, work.target, glow);
  const lamps = Array.from({ length: SIDE * SIDE }, () => new MeshStandardMaterial({ color: '#8fa6a3', emissive: '#ffb84d', emissiveIntensity: 0, roughness: 0.35 }));

  let dock: Dock | null = null, thing: Thing | null = null, built: ChipId | null = null, laid = '', targets: { at: number; o: Object3D }[] = [], bars: Object3D[] = [], sent = -1, grown = 1, power = 0, time = 0, changed = true, zoom = WHOLE;
  /** A little sign, lying down or standing up. */
  const label = (text: string, x: number, y: number, z: number, wide: number, small = false, flat = false) => { const o = add(drawn, new PlaneGeometry(wide, wide * (small ? 1 / 3 : 0.75)), sign(text, small), x, y, z); if (flat) o.rotation.x = -Math.PI / 2; return o; };

  const lay: Record<Dock['show'], (g: Dock) => void> = {
    order(g) {
      const at = (p: number) => { const [x, y] = spotOf(p); return [X + (x - 1) * 1.38, Z + (y - 0.5) * 1.22] as const; }, { streets } = place(g.order!);
      add(drawn, softBox(4.05, 0.07, 2.35, 0.03), charcoal(), X, 0.07, Z);
      g.order!.forEach((b, p) => {
        const [x, z] = at(p), up = g.at === p ? 0.3 : 0, o = add(drawn, softBox(0.8, 0.26, 0.68, 0.04), g.at === p ? brass : b === 0 ? enamel() : teal(), x, 0.24 + up, z);
        o.castShadow = true; targets.push({ at: p, o }); label(BLOCKS[b]!, x, 0.376 + up, z, 0.72, true, true);
      });
      for (const [key, n] of streets) {
        const [x, y, way] = key.split(' '), across = way === 'across', [fromX, fromZ] = at(+y! * 3 + +x!), wide = 0.045 * n, jam = n > ROOM, cx = fromX + (across ? 0.69 : 0), cz = fromZ + (across ? 0 : 0.61);
        add(drawn, softBox(across ? 0.6 : wide, jam ? 0.09 : 0.04, across ? wide : 0.56, 0.01), jam ? enamel() : copper, cx, 0.13, cz);
        label(`${n}`, cx, 0.19 + +jam * 0.03, cz, 0.26, false, true);
      }
    },
    straps(g) {
      const v = light(g.straps!), at = (n: number) => [X + ((n % SIDE) - 2) * 0.82, Z + (Math.floor(n / SIDE) - 2) * 0.52] as const;
      for (let line = 0; line < SIDE * 2; line++) { const wide = g.straps![line], row = line < SIDE, n = line % SIDE, m: Material = wide ? brass : copper; add(drawn, softBox(row ? 3.34 : wide ? 0.2 : 0.035, wide ? 0.06 : 0.03, row ? (wide ? 0.2 : 0.035) : 2.14, 0.01), m, row ? X : at(n)[0], 0.08, row ? at(n * SIDE)[1] : Z); }
      v.forEach((volts, i) => { const [x, z] = at(i), part = Math.max(0, (volts - 0.62) / 0.38); lamps[i]!.emissiveIntensity = part ** 1.6 * 1.9; add(drawn, rod(0.022, 0.03, 0.2, 8), charcoal(), x, 0.18, z); add(drawn, ball(0.055 + part * 0.03, 14), lamps[i]!, x, 0.33, z); });
      label('power in', X - 1.64, 0.09, Z - 1.42, 0.62, true, true);
      const low = v.indexOf(Math.min(...v)), [x, z] = at(low); label(`${Math.floor(v[low]! * 100)}%`, x + 0.3, 0.42, z + 0.1, 0.34);
      if (v[low]! < LIMITS.light) add(drawn, softBox(0.36, 0.03, 0.05, 0.01), enamel(), x + 0.3, 0.27, z + 0.1);
    },
    time(g) {
      clockIt(g.beat!, g.pads!).forEach((t, i) => {
        const z = Z - 0.85 + i * 0.84; label(['hot', 'planned', 'cold'][i]!, START - 0.42, 0.09, z + 0.1, 0.62, true, true);
        const bar = (long: number, ok: boolean, dz: number) => { const b = new Group(); b.position.set(START, 0.13, z + dz); drawn.add(b); add(b, softBox(long * TICK, 0.12, 0.17, 0.02), ok ? teal() : enamel(), (long * TICK) / 2, 0, 0); bars.push(b); };
        bar(t.long, t.inTime, 0); bar(t.short, t.holds, 0.26);
        if (!t.inTime) label('late', START + t.long * TICK + 0.2, 0.3, z, 0.44, true); if (!t.holds) label('early', START + t.short * TICK + 0.34, 0.24, z + 0.28, 0.44, true);
        for (const [tick, dz] of [[g.beat!, 0], [NEEDS, 0.26]] as const) add(drawn, softBox(0.03, 0.3, 0.22, 0.008), brass, START + tick * TICK, 0.18, z + dz);
      });
      label(`${g.beat}`, START + g.beat! * TICK, 0.52, Z - 0.95, 0.3);
    },
    tracks(g) {
      const all = beside(g.tracks!), wide = 0.46, from = X - 3.5 * wide;
      add(drawn, softBox(8 * wide + 0.14, 0.06, 2.5, 0.03), charcoal(), X, 0.06, Z);
      g.tracks!.forEach((w, i) => {
        const x = from + i * wide, up = g.at === i ? 0.22 : 0, { name, way } = WIRES_BY[w]!, { hears, ticks } = all[i]!, bad = hears > LIMITS.hears || ticks > LIMITS.alone;
        const o = add(drawn, softBox(w === 7 ? 0.36 : 0.2, w === 7 ? 0.02 : 0.16, 2.1, 0.02), w === 7 ? steel : w === 6 ? brass : bad ? enamel() : way ? copper : cream(), x, 0.17 + up, Z - 0.1);
        o.castShadow = true; targets.push({ at: i, o }); if (w === 7) o.scale.x = 0.12;
        label(name, x, 0.1 + up, Z + 1.1, 0.43, true, true);
        if (way) label(way > 0 ? '▲' : '▼', x, 0.262 + up, Z + 0.62, 0.17, false, true);
        if (hears || ticks) label(hears ? `${Math.round(hears * 100)}%` : String(ticks), x, 0.4 + up, Z - 0.75, 0.32);
      });
    },
    tests(g) {
      const left = new Set(missed(patternsOf(g.tests!)).map(f => f.says));
      FAULTS.forEach((f, i) => {
        const x = X + 0.2 + (f.wire - 2.5) * 0.64, z = Z - 0.32 + f.to * 0.84, through = left.has(f.says), o = new Group(); o.position.set(x, 0.14, z); drawn.add(o);
        add(o, softBox(0.46, 0.1, 0.42, 0.02), through ? enamel() : charcoal()); for (const side of [-1, 1]) for (const n of [-1, 0, 1]) add(o, softBox(0.08, 0.03, 0.05, 0.005), steel, side * 0.26, -0.03, n * 0.13);
        const mark = add(o, new PlaneGeometry(0.34, 0.255), sign(through ? '?' : '✓'), 0, 0.056, 0); mark.rotation.x = -Math.PI / 2;
        if (!f.to) label(f.says.replace(' stuck at 0', ''), x, 0.07, Z - 0.8, 0.6, true, true);
        if (!f.wire) label(`at ${f.to}`, x - 0.52, 0.07, z, 0.46, true, true);
      });
    },
  };
  function tick(dt: number): ReturnType<View['tick']> {
    if (!dock || !thing) return 'still';
    if (!calm) time += dt;
    const goal = +(dock.word === 'works'), next = calm || Math.abs(goal - power) < 0.004 ? goal : power + (goal - power) * (1 - Math.exp(-dt * 6)), was = changed, lively = next !== power, growing = grown < 1;
    power = next; changed = false;
    grown = calm ? 1 : Math.min(1, grown + dt * 1.4);
    for (const b of bars) b.scale.x = Math.max(0.001, grown);
    thing.show(power, calm ? 0 : time);
    glow.intensity = thing.glows ? power * 3 : 0;
    return was || growing || lively || (!calm && thing.moves && power > 0) ? 'moving' : 'still';
  }
  const ray = new Raycaster(), pointer = new Vector2();
  return {
    scene, camera, tick,
    point(free: Rect) {
      aim(camera, free, { at: new Vector3(0, 0.3, 0.1), yaw: 0, pitch: 0.78, halfWidth: free.width < 500 ? 2.95 : 3.35, halfHeight: 1.35 }, 0.6);
      if (zoom.by === 1) return;
      const { x, y } = shift(zoom, free), { offsetX, offsetY } = camera.view!;
      camera.setViewOffset(innerWidth, innerHeight, offsetX - x / zoom.by, offsetY - y / zoom.by, innerWidth / zoom.by, innerHeight / zoom.by);
    },
    show(next) {
      if (built !== next.chip.id) { around.clear(); thing = thingFor(next.chip.id); thing.group.position.set(2.35, 0, 0.35); around.add(thing.group); built = next.chip.id; power = 0; sent = next.sent; }
      const key = `${next.chip.id} ${next.show} ${next.drawing} ${next.at}`;
      if (key !== laid) { drawn.traverse(o => { if (o instanceof Mesh) o.geometry.dispose(); }); drawn.clear(); targets = []; bars = []; lay[next.show](next); laid = key; }
      if (next.sent !== sent) { sent = next.sent; grown = 0; }
      dock = next; changed = true;
    },
    zoom(to) { zoom = to; changed = true; },
    placeAt(x, y) {
      ray.setFromCamera(pointer.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), camera);
      const hit = targets.map(t => ({ at: t.at, far: ray.intersectObject(t.o)[0]?.distance ?? Infinity })).sort((a, b) => a.far - b.far)[0];
      return hit && hit.far < Infinity ? hit.at : null;
    },
  };
}
