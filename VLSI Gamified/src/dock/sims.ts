// Four checks that a whole chip has to pass before it's sent off: where its blocks go, its power, its timing, and its tests. Nothing here knows about lessons.

// ---- where the blocks go: six places, three across and two down
export const BLOCKS = ['Brain', 'Store', 'Radio', 'Sound', 'Lamps', 'Doors'];
const NETS: [a: number, b: number, wires: number][] = [[0, 1, 6], [0, 2, 3], [0, 3, 2], [1, 4, 1], [2, 5, 2], [3, 4, 1]]; // how many wires go from one block to another
export const ROOM = 7; // wires that fit in one street
export const spotOf = (place: number) => [place % 3, Math.floor(place / 3)] as const;
export interface Placed { wire: number; streets: Map<string, number>; jams: number }
/** The order says which block is in each place. Wires go across first, then down. */
export function place(order: number[]): Placed {
  const streets = new Map<string, number>(), where = (b: number) => spotOf(order.indexOf(b));
  let wire = 0;
  for (const [a, b, n] of NETS) {
    let [x, y] = where(a); const [tx, ty] = where(b);
    while (x !== tx || y !== ty) { const [nx, ny] = x !== tx ? [x + Math.sign(tx - x), y] : [x, y + Math.sign(ty - y)], key = [Math.min(x, nx), Math.min(y, ny), x !== nx ? 'across' : 'down'].join(' '); streets.set(key, (streets.get(key) ?? 0) + n); wire += n; [x, y] = [nx, ny]; }
  }
  return { wire, streets, jams: [...streets.values()].filter(n => n > ROOM).length };
}

// ---- power: a grid of five by five, fed at one corner, with a wide strap along any row or column
export const SIDE = 5;
/** How much of the full voltage reaches each crossing. The first five straps are rows, the last five columns. */
export function light(straps: boolean[]): number[] {
  const v = Array<number>(SIDE * SIDE).fill(1), eases = (line: number) => (straps[line] ? 14 : 1);
  for (let n = 0; n < 600; n++) for (let y = 0; y < SIDE; y++) for (let x = 0; x < SIDE; x++) {
    if (!x && !y) continue; // where the power comes in
    let sum = -0.012, all = 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= SIDE || ny >= SIDE) continue; const g = eases(dx ? y : SIDE + x); sum += g * v[ny * SIDE + nx]!; all += g; }
    v[y * SIDE + x] = sum / all;
  }
  return v;
}

// ---- timing: one long path and one short one, on chips that come out slow, usual and fast
export const KINDS = [{ name: 'Hot and slow', times: 1.3 }, { name: 'As planned', times: 1 }, { name: 'Cold and fast', times: 0.7 }];
const LONG = 10, SHORT = 1, PAD = 2, LATE = 2, SETTLE = 1; // LATE: how much later the beat reaches the far side
export const NEEDS = LATE + SETTLE; // the short path mustn't arrive before this
export interface Timed { long: number; short: number; inTime: boolean; holds: boolean }
/** The long path has to arrive before the next beat. The short one mustn't arrive before the far side has finished with this one. */
export const clockIt = (beat: number, pads: number): Timed[] => KINDS.map(({ times }) => { const long = LONG * times + SETTLE + LATE, short = (SHORT + pads * PAD) * times; return { long, short, inTime: long <= beat, holds: short >= NEEDS }; });

// ---- tests: a small circuit, (a and b) or not c, with one of its wires stuck
const WIRES = ['A', 'B', 'C', 'A and B', 'not C', 'out'];
export const FAULTS = WIRES.flatMap((wire, i) => [0, 1].map(to => ({ says: `${wire} stuck at ${to}`, wire: i, to })));
function out(pattern: number, stuck?: { wire: number; to: number }): number {
  const at = (i: number, v: number) => (stuck?.wire === i ? stuck.to : v), a = at(0, (pattern >> 2) & 1), b = at(1, (pattern >> 1) & 1), c = at(2, pattern & 1);
  return at(5, at(3, a & b) | at(4, 1 - c));
}
/** The faults that none of these patterns shows up. */
export const missed = (patterns: number[]) => FAULTS.filter(f => patterns.every(p => out(p) === out(p, f)));

// ---- neighbours: eight tracks side by side. A wire that changes drags at the wires beside it
/** way: which way it changes on the beat. 0 means that it should be holding still. */
export const WIRES_BY = [{ name: 'Phone', way: 0 }, { name: 'Bank', way: 0 }, { name: 'Clock', way: 1 }, { name: 'Trams', way: 1 }, { name: 'Doors', way: -1 }, { name: 'Lamps', way: -1 }, { name: 'Ground', way: 0 }, { name: 'Empty', way: 0 }] as const;
const GROUND = 6, EMPTY = 7, HEARS = [0.3, 0.1, 0.05], DRAGS = [5, 2, 1], HELPS = [3, 1, 0], ALONE = 10; // by how many empty tracks are in between
export interface Beside { hears: number; ticks: number }
/** The order says which wire is in each track. For each track: how much of a neighbour's change a still wire hears, and how long a changing one takes. */
export const beside = (order: number[]): Beside[] => order.map((wire, at) => {
  const { way } = WIRES_BY[wire]!, moves = wire < GROUND && way !== 0;
  let hears = 0, ticks = moves ? ALONE : 0;
  for (const step of [-1, 1]) {
    let far = at + step, gaps = 0;
    while (order[far] === EMPTY) { far += step; gaps++; }
    const next = order[far];
    if (next === undefined || gaps > 2 || wire >= GROUND || !WIRES_BY[next]!.way) continue; // the edge, a wire to ground, or one that holds still
    if (!moves) hears += HEARS[gaps]!; else ticks += WIRES_BY[next]!.way === way ? -HELPS[gaps]! : DRAGS[gaps]!;
  }
  return { hears, ticks };
});
