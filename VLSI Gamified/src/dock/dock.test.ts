import { expect, test } from 'vitest';
import { CHIPS, isDock } from '../chips/city';
import { customs, quay, ship, shipbell, warehouse } from '../chips/harbour';
import { say } from '../game/story';
import { dockStep, fitsDock, playDock, resumeDock, startDock, type Dock, type DockAction } from './dock';
import { phone } from '../chips/phone';
import { beside, clockIt, light, missed } from './sims';

const go = (g: Dock, ...a: DockAction[]) => a.reduce(playDock, g), id = (g: Dock) => dockStep(g).id, send: DockAction = { type: 'send' };
const choose = (g: Dock, label: string) => { const index = dockStep(g).choices?.findIndex(c => c.label === label) ?? -1; if (index < 0) throw new Error(`no "${label}" on ${id(g)}`); return playDock(g, { type: 'choose', index }); };
const swap = (g: Dock, to: number[]) => to.reduce((g, b, i) => { const at = g.order!.indexOf(b); return at === i ? g : go(g, { type: 'pick', at: i }, { type: 'pick', at }); }, g);
const straps = (...n: number[]) => n.map((at): DockAction => ({ type: 'strap', at })), tests = (...n: number[]) => n.map((at): DockAction => ({ type: 'test', at })), slower: DockAction = { type: 'beat', by: 1 }, more: DockAction = { type: 'pads', by: 1 };

test('power falls off with distance, and straps by the gate do the most', () => { const v = light(Array(10).fill(false)); expect(v[0]).toBe(1); expect(Math.min(...v)).toBe(v[24]); });
test('the numbers that the cards quote are the ones the table shows', () => {
  const is = (g: Dock) => g.rows[0]!.is; expect(is(startDock(quay))).toBe('67%'); expect(is(go(startDock(quay), ...straps(4, 9)))).toBe('70%'); expect(missed([0, 3, 7]).map(f => f.says)).toEqual(['B stuck at 1']);
});
test('a slower beat never cures a path that is too quick', () => { for (const beat of [12, 16, 18, 99]) expect(clockIt(beat, 1)[2]!.holds).toBe(false); });
test('four tests catch every fault, and none of them can be spared', () => { expect(missed([0, 3, 5, 7])).toEqual([]); for (const out of [0, 3, 5, 7]) expect(missed([0, 3, 5, 7].filter(p => p !== out)).length).toBeGreaterThan(0); });
test('all four, from the first card to the last, just as their hints say', () => {
  const run = (g: Dock, wrong: string, right: string, mend: (g: Dock) => Dock, ask: string, guess: string, then: (g: Dock) => Dock) => { expect(g.word).not.toBe('works'); g = go(g, send); expect(id(g)).toBe('blame'); g = choose(choose(g, wrong), right); g = mend(g); expect(g.word).toBe('works'); expect(id(g)).toBe('works'); g = then(choose(choose(g, ask), guess)); expect(g.word).not.toBe('works'); expect(id(g)).toBe('answer'); expect(id(choose(g, 'Finish'))).toBe('end'); }, draw = (g: Dock) => choose(g, 'Draw it for me');
  run(startDock(warehouse), 'It makes no difference', 'Next to each other', g => swap(g, [2, 0, 1, 5, 3, 4]), 'What if I only make the wires short?', 'No, a street is jammed', draw);
  run(startDock(quay), 'The same everywhere', 'Near the gate, where it comes in', g => go(g, ...straps(0, 5, 2)), 'What if I had put them where it was dark?', 'All it needs', draw);
  run(startDock(shipbell), 'Both', 'Only the long one', g => go(g, slower, slower, slower, more), 'What if I had only slowed it down?', "It's too late", draw);
  run(startDock(customs), 'Only when every input is 1', 'When the answer comes out different', g => go(g, ...tests(3, 5)), 'What if I leave one out?', 'Every broken chip', g => go(g, ...tests(5)));
});
test('the telephone, from the first card to the last, and only one kind of order will do', () => {
  const to = (g: Dock, all: number[]) => all.reduce((g, w, i) => { const at = g.tracks!.indexOf(w); return at === i ? g : go(g, { type: 'pick', at: i }, { type: 'pick', at }); }, g);
  let g = go(startDock(phone), send); expect(g.rows.map(r => r.is)).toEqual(['60%', '60%', '15']); expect(id(g)).toBe('blame'); g = choose(choose(g, 'A slower clock'), 'A different neighbour'); g = to(g, [0, 1, 6, 2, 3, 7, 4, 5]); expect(g.word).toBe('works'); expect(id(g)).toBe('works');
  g = choose(choose(g, 'What if ground and empty change places?'), 'No, the bank hears a click again'); expect(id(g)).toBe('try'); g = choose(g, 'Draw it for me'); expect(g.rows.map(r => r.right)).toEqual([true, false, true]); expect(id(g)).toBe('answer'); expect(id(choose(g, 'Finish'))).toBe('end');
  const orders = (left: number[]): number[][] => (left.length ? left.flatMap(x => orders(left.filter(y => y !== x)).map(o => [x, ...o])) : [[]]), kind = (w: number) => (w < 2 ? 'q' : w < 4 ? 'u' : w < 6 ? 'd' : w === 6 ? 'g' : '.');
  const good = orders([0, 1, 2, 3, 4, 5, 6, 7]).filter(o => beside(o).every((b, i) => (o[i]! < 2 ? b.hears <= 0.08 : b.ticks <= 10))); expect(new Set(good.map(o => o.map(kind).join('')))).toEqual(new Set(['qqguu.dd', 'qqgdd.uu', 'uu.ddgqq', 'dd.uugqq']));
  expect(beside([2, 3, 7, 0, 6, 1, 4, 5])[0]!.ticks).toBe(7); expect(fitsDock(phone, 'w01234566')).toBe(false); expect(fitsDock(phone, 'o012345')).toBe(false);
});
test('the ship sails when all four checks pass, and not before', () => {
  let g = startDock(ship); expect(id(g)).toBe('blank'); expect(g.fails).toHaveLength(4); expect(go(g, { type: 'show', check: 'time' }).show).toBe('time'); expect(go(startDock(quay), { type: 'show', check: 'time' }).show).toBe('straps'); g = swap(g, [2, 0, 1, 5, 3, 4]); expect(say(dockStep(g).body, g)).toContain('1 of the four checks passes'); g = go(g, ...straps(0, 2, 5), slower, slower, slower, slower, more, more); expect(g.fails).toEqual(['tests']);
  g = go(g, ...tests(0, 3, 5, 7)); expect(g.word).toBe('works'); expect(id(g)).toBe('works'); expect(resumeDock(ship, { drawing: g.drawing, did: [], step: 'works' }).word).toBe('works');
});
test('a block goes back if it is pressed twice, undo works, and nonsense is no plan', () => {
  const g = startDock(warehouse); expect(go(g, { type: 'pick', at: 1 }, { type: 'pick', at: 1 })).toMatchObject({ drawing: g.drawing, at: -1 }); expect(go(swap(g, [2, 0, 1, 5, 3, 4]), { type: 'undo' }).drawing).not.toBe('o201534');
  for (const bad of ['', 'o012344', 'o01234', 's0000000000', 'o012345 t13,1', 'x']) expect(fitsDock(warehouse, bad)).toBe(false); expect(fitsDock(shipbell, 't19,1')).toBe(false); for (const c of CHIPS.filter(isDock)) expect(fitsDock(c, c.drawing)).toBe(true);
});
