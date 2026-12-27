import { expect, test } from 'vitest';
import { tryAll } from '../chip/circuit';
import type { Spot, Tool } from '../chip/drawing';
import { fits, outputOf, play, resume, say, start, stepOf, type Action, type Chip, type ChipId, type Game } from '../game/game';
import { RETURNS } from './again';
import { alarm, nor } from './alarm';
import { weakThenGood } from './bakery';
import { chip, CHIPS as ALL, cityCard, startsIn, suggested, type AnyChip } from './city';
import { nameOf } from './library';
import { ruleChecks } from './shared';
import { emptySave, type Save } from '../save/record';

/** The squares from one to another, along a row or down a column. */
const line = ([ax, ay]: Spot, [bx, by]: Spot): Spot[] => Array.from({ length: Math.max(Math.abs(bx - ax), Math.abs(by - ay)) + 1 }, (_, i) => [ax + Math.sign(bx - ax) * i, ay + Math.sign(by - ay) * i]);
type Stroke = [tool: Tool, from: Spot, to?: Spot];
const go = (g: Game, ...actions: Action[]) => actions.reduce(play, g);
const strokes = (g: Game, ...list: Stroke[]) => list.reduce((g, [tool, from, to = from]) => go(g, { type: 'tool', tool }, { type: 'draw', spots: line(from, to), start: true }), g);
const press = (g: Game, ...indexes: number[]) => indexes.reduce((g, index) => play(g, { type: 'input', index }), g);
const look = (g: Game, ...spots: Spot[]) => strokes(g, ...spots.map((s): Stroke => ['look', s]));
const pick = (g: Game, label: string) => { const index = stepOf(g).choices?.findIndex(c => c.label === label) ?? -1; if (index < 0) throw new Error(`no "${label}" on ${stepOf(g).id}`); return play(g, { type: 'choose', index }); };
const isDrawn = (c: AnyChip): c is Chip => !('bench' in c), CHIPS = ALL.filter(isDrawn);
const found = (id: ChipId) => start(CHIPS.find(c => c.id === id)!);

const block = (tool: Tool, x: number, y: number): Stroke[] => [[tool, [x, y], [x + 4, y]], [tool, [x, y + 1], [x + 4, y + 1]]];
const SWAP: Stroke[] = [...block('yellow', 3, 2), ...block('green', 3, 7)];
const USE_SPARE: Stroke[] = [['rub', [14, 5]], ['blue', [15, 4], [15, 6]]];
const SIDE_BY_SIDE: Stroke[] = [['rub', [10, 3]], ['rub', [10, 3]], ['blue', [10, 1], [10, 2]], ['joint', [10, 2]], ['joint', [6, 3]], ['blue', [6, 4], [10, 4]]];
const INVERTER: Stroke[] = [
  ...block('yellow', 13, 2), ...block('green', 13, 7), ['red', [15, 1], [15, 9]], ['blue', [13, 1], [13, 2]], ['joint', [13, 2]], ['joint', [17, 3]], ['joint', [17, 7]],
  ['blue', [17, 3], [17, 7]], ['blue', [17, 5], [20, 5]], ['blue', [12, 5], [15, 5]], ['joint', [15, 5]],
];

test('every chip starts broken in the way its story says, and fits its own rules', () => {
  expect(CHIPS.map(c => [c.id, start(c).word])).toEqual([['lamp', 'never on'], ['sign', 'fights'], ['bakery', 'weak'], ['alarm', 'adrift'], ['tram', 'adrift'], ['board', 'fights'], ['tickets', 'jams'], ['fare', 'wrong'], ['news', 'wide'], ['library', 'adrift']]);
  for (const c of CHIPS) {
    expect(fits(c, c.drawing)).toBe(true);
    expect(c.pads.filter(p => p.is === 'input').map(p => p.name)).toEqual(c.inputs.map(i => i.name));
    expect([c.starts.length, c.usually.length, c.visit.inputs.length]).toEqual(Array(3).fill(c.inputs.length));
    expect(c.steps.some(s => s.id === 'works')).toBe(true);
  }
});

test('the street lamp, from the first card to the last', () => {
  let g = found('lamp'); expect(stepOf(g).id).toBe('night');
  g = press(g, 0); expect(stepOf(g).id).toBe('look'); expect(outputOf(g)).toBe('0');
  g = look(g, [6, 2]); expect(g.say).toBe('Yellow strip: 1.'); expect(stepOf(g).id).toBe('look');
  g = look(g, [7, 4]); expect(g.say).toBe('Blue wire: 0.'); expect(stepOf(g).id).toBe('blame');
  g = pick(g, 'The wire is broken'); expect(stepOf(g).id).toBe('blame'); expect(g.say).toContain('whole');
  g = pick(g, 'A joint between the two'); expect(stepOf(g).id).toBe('mend');
  g = strokes(g, ['joint', [7, 3]]); expect(g).toMatchObject({ word: 'works', event: 'lit' }); expect(outputOf(g)).toBe('1');
  g = pick(g, 'What if I take the red away?'); g = pick(g, 'It stays on, day and night');
  g = strokes(g, ['rub', [5, 2], [5, 3]]); expect(g.word).toBe('always on'); expect(stepOf(g).id).toBe('try');
  g = press(g, 0); expect(stepOf(g).id).toBe('answer'); expect(say(stepOf(g).title, g)).toContain('You called it');
  g = pick(g, 'Finish'); expect(stepOf(g).id).toBe('end');
});
test('one look at the missing joint shows both layers at once', () => {
  const g = look(press(found('lamp'), 0), [7, 3]);
  expect(g.say).toBe('Blue wire: 0. Under it, yellow strip: 1.'); expect(stepOf(g).id).toBe('blame');
});
test('mending the lamp early counts, but asks how they knew', () => {
  let g = strokes(found('lamp'), ['blue', [7, 2]], ['joint', [7, 2]]); // not the square that the hint names
  expect(g.word).toBe('works'); expect(stepOf(g).id).toBe('early');
  g = pick(g, 'Carry on'); expect(stepOf(g).id).toBe('works');
});

test('the shop sign, from the first card to the last', () => {
  let g = found('sign'); expect(g.now.hot).toBe(false);
  g = press(g, 0); expect(g.now.hot).toBe(true); expect(outputOf(g)).toBe('0'); expect(stepOf(g).id).toBe('look');
  g = look(g, [4, 8]); expect(stepOf(g).id).toBe('blame');
  g = pick(g, "Red doesn't go all the way across");
  g = strokes(g, ['red', [5, 8], [5, 9]]); expect(g.word).toBe('works'); expect(g.now.hot).toBe(false);
  g = pick(pick(g, 'What if I cut it off from ground?'), 'It goes dark');
  g = strokes(g, ['rub', [3, 8]]); expect(g.word).toBe('adrift'); expect(outputOf(g)).toBe('1');
  g = press(g, 0); expect(outputOf(g)).toBe('kept 1'); expect(stepOf(g).id).toBe('answer'); expect(say(stepOf(g).title, g)).toBe('It stays lit');
});
test('a repair nobody planned: closing the way round by rubbing out the green there', () => {
  expect(strokes(found('sign'), ['rub', [5, 8]]).word).toBe('works');
});
test('near misses on the sign each get their own word', () => {
  expect(strokes(found('sign'), ['rub', [3, 8]]).word).toBe('adrift');
  expect(strokes(found('sign'), ['rub', [5, 2], [5, 3]]).word).toBe('short'); // both strips are whole now;
});

test('the bakery window, from the first card to the last', () => {
  let g = found('bakery'); expect(outputOf(g)).toBe('weak 1');
  g = press(g, 0); expect(outputOf(g)).toBe('weak 0'); expect(stepOf(g).id).toBe('look');
  g = look(g, [14, 2]); expect(stepOf(g).id).toBe('look'); // that's the spare pair
  g = look(g, [4, 2]); expect(stepOf(g).id).toBe('blame');
  g = pick(g, "Green can't pass a full 1");
  g = strokes(g, ...SWAP); expect(g.word).toBe('backwards'); expect(say(stepOf(g).title, g)).toBe('Bright, but backwards');
  g = strokes(g, ...USE_SPARE); expect(g.word).toBe('works');
  g = pick(pick(g, 'Can a good gate mend a weak level?'), 'Fully lit, at the wrong times');
  g = pick(g, 'Draw it for me'); expect(g.word).toBe('weak inside'); expect(stepOf(g).id).toBe('try'); expect(outputOf(g)).toMatch(/^[01]$/);
  g = press(g, 0); expect(stepOf(g).id).toBe('answer');
});
test("the bakery's experiment gives strong levels, the wrong way round", () => {
  expect(tryAll(weakThenGood(), ([open]) => open!)).toMatchObject({ word: 'backwards', rows: [{ level: '1' }, { level: '0' }] });
});

test('the night alarm, from the first card to the last', () => {
  let g = found('alarm'); expect(outputOf(g)).toBe('1');
  g = press(g, 0); expect(outputOf(g)).toBe('kept 1'); expect(stepOf(g).id).toBe('again');
  g = press(g, 1); expect(outputOf(g)).toBe('0'); expect(stepOf(g).id).toBe('again');
  g = press(g, 1); expect(outputOf(g)).toBe('kept 0'); expect(stepOf(g).id).toBe('blame');
  g = pick(g, 'Only when both doors are open');
  g = strokes(g, ...SIDE_BY_SIDE); expect(g.word).toBe('works');
  g = pick(pick(g, 'What if I turn it upside down?'), 'When either door is open');
  g = pick(g, 'Draw it for me'); expect(g.word).toBe('nor'); g = press(g, 0, 1); expect(stepOf(g).id).toBe('answer');
});
test('the alarm can be caught out from the other door too', () => {
  expect(stepOf(press(found('alarm'), 1, 0, 0)).id).toBe('blame');
});
test('a repair nobody planned: the alarm with a strip for each yellow switch', () => {
  const g = strokes(found('alarm'), ['rub', [10, 3]], ['rub', [10, 3]], ['rub', [6, 2], [6, 3]], ['blue', [10, 1], [10, 2]], ['joint', [10, 2]], ['joint', [5, 3]], ['joint', [7, 3]], ['blue', [5, 3], [7, 3]], ['blue', [7, 4], [10, 4]]);
  expect(g.word).toBe('works');
});

test('the tram stop lamp, from a blank tile', () => {
  let g = found('tram'); const ticks = () => g.chip.brief!.checks(g).map(c => +c.done).join('');
  expect(stepOf(g).id).toBe('blank'); expect(ticks()).toBe('0000');
  g = pick(g, 'Start me off'); expect(stepOf(g).id).toBe('build'); expect(ticks()).toBe('0010');
  g = strokes(g, ...INVERTER); expect(g.word).toBe('works'); expect(ticks()).toBe('1111'); expect(say(stepOf(g).body, g)).toContain('It has 6 switches');
});
test('a NOR joined straight to the lamp is exactly backwards', () => {
  const g = strokes(pick(found('tram'), 'Start me off'), ['blue', [12, 5], [20, 5]]);
  expect(g.word).toBe('backwards'); expect(say(stepOf(g).title, g)).toBe('Exactly backwards');
});

const ticks = (g: Game) => ruleChecks(g).map(c => +c.done).join('');
const BOARD: Stroke[] = [['red', [4, 9]], ['rub', [7, 7]], ['rub', [7, 7], [9, 7]], ['blue', [7, 8], [10, 8]], ['joint', [7, 8]]];
const TAP: Stroke[] = [['green', [9, 1]], ['joint', [9, 1]]];
const SWAP_BACK: Stroke[] = [['rub', [13, 8]], ['joint', [9, 8]], ['rub', [9, 10]], ['blue', [9, 10], [13, 10]], ['joint', [13, 10]]];
const THIRD: Stroke[] = [['yellow', [8, 2], [9, 2]], ['green', [8, 12], [9, 12]], ['red', [8, 1], [8, 13]], ['joint', [9, 2]], ['blue', [9, 1]], ['joint', [8, 8]], ['joint', [9, 12]], ['blue', [9, 12], [12, 12]]];

test('the notice board, from the first card to the last', () => {
  let g = found('board'); expect(g.trial.rows.every(r => !r.ok || r.want === false)).toBe(true);
  g = press(g, 0); expect(outputOf(g)).toBe('0'); expect(stepOf(g).id).toBe('check');
  g = pick(g, 'Check the rules'); expect(ticks(g)).toBe('00');
  g = look(g, [6, 6]); expect(g.say).toContain('ran together'); expect(stepOf(g).id).toBe('look');
  g = look(g, [4, 8]); expect(g.say).toContain('gets round its end'); expect(stepOf(g).id).toBe('mend');
  g = strokes(g, BOARD[0]!); expect(g.word).toBe('fights'); expect(say(stepOf(g).body, g)).toContain('frames show');
  g = strokes(g, ...BOARD.slice(1)); expect(g.word).toBe('works'); expect(ticks(g)).toBe('11'); expect(stepOf(g).id).toBe('works');
  g = pick(pick(g, 'What if I leave even more room?'), 'Yes, it will be stronger'); expect(stepOf(g).id).toBe('try');
  g = pick(g, 'Draw it for me'); expect(g.word).toBe('works'); expect(g.factory!.wide).toBe(13); expect(stepOf(g).id).toBe('answer');
});

test('the ticket machine, from the first card to the last', () => {
  let g = found('tickets'); expect(g.jammed).toBe(false);
  g = press(g, 0); expect(g).toMatchObject({ jammed: true, now: { hot: true } }); expect(outputOf(g)).toBe('1'); expect(stepOf(g).id).toBe('coin');
  g = press(g, 0); expect(outputOf(g)).toBe('1'); expect(g.say).toContain('takes no notice'); expect(stepOf(g).id).toBe('cut');
  g = play(g, { type: 'cut' }); expect(g).toMatchObject({ jammed: false, now: { hot: false } }); expect(outputOf(g)).toBe('0'); expect(stepOf(g).id).toBe('look');
  g = look(g, [16, 1]); expect(g.say).toBe('Bare silicon in the well. Nothing ties it down.'); expect(stepOf(g).id).toBe('look');
  g = look(g, [16, 6]); expect(g.say).toContain('ties it to ground'); expect(stepOf(g).id).toBe('blame');
  g = pick(g, 'Ground, like the rest'); g = pick(g, 'Power');
  g = strokes(g, TAP[0]!); expect(g.word).toBe('jams'); expect(say(stepOf(g).title, g)).toBe('Still loose');
  g = strokes(g, TAP[1]!); expect(g.word).toBe('works'); g = press(g, 0, 0, 0); expect(g.jammed).toBe(false);
  g = pick(pick(g, 'What if the tap is far away?'), 'It can still jam'); g = pick(g, 'Draw it for me'); expect(stepOf(g).id).toBe('try');
  g = press(g, 0); if (!g.jammed) g = press(g, 0); expect(g.jammed).toBe(true); expect(stepOf(g).id).toBe('answer');
});
test('a jam goes when the chip is drawn on, since what is made next is a new chip', () => {
  const g = press(found('tickets'), 0); expect(strokes(g, ['blue', [1, 1]]).jammed).toBe(false); expect(play(g, { type: 'again' }).jammed).toBe(false);
});

test('the fare gate, from the first card to the last', () => {
  let g = found('fare'); expect(stepOf(g).id).toBe('free');
  g = press(g, 0); expect(stepOf(g).id).toBe('free'); g = press(g, 0, 1); expect(outputOf(g)).toBe('0'); expect(stepOf(g).id).toBe('plan');
  g = pick(g, 'Compare it with the plan'); expect(ruleChecks(g).slice(-2)).toEqual([{ says: 'Green to ground: Coin 1 + Staff, or Coin 2', done: false }, { says: 'Yellow to power: Coin 1 + Coin 2, or Coin 2 + Staff', done: false }]);
  g = pick(pick(g, "There's a switch missing"), 'Two inputs have changed places');
  g = strokes(g, ...SWAP_BACK); expect(g.word).toBe('works'); expect(ticks(g)).toBe('111111');
  g = pick(pick(g, 'What if I only change the green side?'), 'Both sides pull, and it gets hot');
  g = strokes(g, ['joint', [7, 12]], ['blue', [7, 13]]); expect(g.word).toBe('fights'); if (!g.now.hot) g = press(g, 1); expect(g.now.hot).toBe(true); expect(stepOf(g).id).toBe('answer');
});

test('the news-stand, from the first card to the last', () => {
  let g = found('news'); expect(ticks(g)).toBe('11110'); expect(g.trial.word).toBe('works');
  g = look(g, [7, 2]); expect(stepOf(g).id).toBe('blame'); g = pick(g, 'Nothing. They could be one square'); expect(stepOf(g).id).toBe('mend');
  g = pick(g, 'Clear the third switch'); expect(say(stepOf(g).title, g)).toBe('Room for one more');
  g = strokes(g, ...THIRD); expect(g.word).toBe('works'); expect(ticks(g)).toBe('11111');
  g = pick(pick(g, 'What if the keeper goes in the middle?'), 'Just the same gate'); g = pick(g, 'Draw it for me'); expect(g.word).toBe('keeper-middle'); expect(stepOf(g).id).toBe('answer');
});

/** The rest of a library cell, once Start me off has been pressed. */
const NAND: Stroke[] = [['joint', [3, 2]], ['blue', [3, 1]], ['joint', [7, 2]], ['blue', [7, 1]], ['joint', [5, 2]], ['blue', [5, 3], [5, 4]], ['joint', [9, 2]], ['blue', [9, 3]], ['blue', [5, 4], [10, 4]], ['blue', [10, 4], [10, 14]], ['joint', [9, 14]], ['blue', [10, 8], [16, 8]], ['joint', [3, 14]], ['blue', [3, 15]]];
test('a library cell is whatever its maker says, as long as it is clean', () => {
  let g = found('library'); expect(stepOf(g).id).toBe('blank'); const list = () => g.chip.brief!.checks(g).map(c => +c.done).join(''); expect(list()).toMatch(/^0+$/);
  g = pick(g, 'Start me off'); expect(stepOf(g).id).toBe('build'); expect(g.word).toBe('adrift');
  g = strokes(g, ...NAND); expect(g.word).toBe('works'); expect(list()).toMatch(/^1+$/); expect(say(stepOf(g).title, g)).toBe("You've made a NAND3"); expect(say(stepOf(g).body, g)).toContain('6 switches');
  g = strokes(g, ['rub', [1, 1], [1, 1]]); g = strokes(g, ['rub', [15, 1]]); expect(g.word).toBe('jams');
});
test('gates are known by name whichever way round their inputs are', () => {
  const rows = (rule: (v: boolean[]) => boolean) => ({ rows: Array.from({ length: 8 }, (_, n) => { const inputs = [4, 2, 1].map(bit => !!(n & bit)); return { inputs, want: true, level: rule(inputs) ? '1' as const : '0' as const, ok: true }; }) });
  expect(nameOf(rows(([a, b, c]) => !((c && a) || b)))?.name).toBe('AOI21'); expect(nameOf(rows(([a, b, c]) => !((c || b) && a)))?.name).toBe('OAI21');
  expect(nameOf(rows(([, b, c]) => !(b && c)))?.name).toBe('NAND2'); expect(nameOf(rows(v => !v.some(Boolean)))?.name).toBe('NOR3'); expect(nameOf(rows(([a, , c]) => a !== c))?.name).toBe('XOR2');
  expect(nameOf(rows(v => v.filter(Boolean).length < 2))).toBeNull();
});

test('the city goes from one district to the next, and locks neither', () => {
  const mended = (ids: ChipId[]): Save => ({ ...emptySave, chips: Object.fromEntries([...ids, ...RETURNS.map(r => r.id)].map((id, i) => [i < ids.length ? id : `${id} again`, { changed: 1, mended: chip(id).drawing, drawing: chip(id).drawing, did: [], step: 'works' }])) });
  const street: ChipId[] = ['lamp', 'sign', 'bakery', 'alarm', 'tram'], office: ChipId[] = ['board', 'tickets', 'fare', 'news', 'library'];
  expect([startsIn(emptySave), startsIn(mended(street)), startsIn(mended(['fare']))]).toEqual([1, 2, 2]); // the last has been working at the office, with the street still to do
  expect(startsIn(mended(office))).toBe(1);
  expect(cityCard(mended(street), 1, null, new Set()).buttons).toEqual([{ label: 'Go to the Drawing Office', does: 'go', to: 2 }]);
  expect(cityCard(mended(office), 2, null, new Set()).buttons).toEqual([{ label: 'Go to Lantern Street', does: 'go', to: 1 }]);
  const foundry: ChipId[] = ['first', 'watch', 'roof', 'bargain', 'inverter']; expect(startsIn(mended([...street, ...office]))).toBe(3);
  expect(cityCard(mended([...street, ...office]), 2, null, new Set()).buttons).toEqual([{ label: 'Go to the Foundry', does: 'go', to: 3 }]);
  const house: ChipId[] = ['bell', 'crier', 'line', 'market', 'phone', 'signal']; expect(cityCard(mended([...street, ...office, ...foundry]), 3, null, new Set()).buttons).toEqual([{ label: 'Go to the Power House', does: 'go', to: 4 }]);
  const tower: ChipId[] = ['coats', 'turnstile', 'tower', 'station', 'adder']; expect(cityCard(mended([...street, ...office, ...foundry, ...house]), 4, null, new Set()).buttons).toEqual([{ label: 'Go to the Clock Tower', does: 'go', to: 5 }]);
  const hall: ChipId[] = ['ballots', 'lift', 'crossroads', 'post', 'gum', 'door'], all = [...street, ...office, ...foundry, ...house, ...tower]; expect(cityCard(mended(all), 5, null, new Set()).buttons).toEqual([{ label: 'Go to the Town Hall', does: 'go', to: 6 }]); const harbour: ChipId[] = ['warehouse', 'quay', 'shipbell', 'customs', 'ship']; expect(cityCard(mended([...all, ...hall]), 6, null, new Set()).buttons).toEqual([{ label: 'Go to the Harbour', does: 'go', to: 7 }]); expect(cityCard(mended([...all, ...hall, ...harbour]), 7, null, new Set()).body).toContain('whole city is awake'); expect(cityCard(mended(tower.slice(0, 4)), 5, null, new Set()).body).toContain('missing: an adding machine');
  expect(cityCard(mended(['bell']), 4, null, new Set()).title).toBe('One thing is on time'); expect(cityCard(mended(['bell', 'crier']), 4, null, new Set()).title).toBe('Two things are on time');
  expect(cityCard(mended(foundry), 3, 'watch', new Set())).toMatchObject({ body: "It's made by your recipe.", buttons: [{ label: 'Open it again' }] });
  expect(suggested(emptySave, 2)).toBe('board'); expect(cityCard(emptySave, 2, 'fare', new Set()).buttons[0]!.label).toBe('Open it');
});

test('undo goes back a stroke at a time', () => {
  let g = go(found('sign'), { type: 'tool', tool: 'blue' }, { type: 'draw', spots: [[1, 1]], start: true }, { type: 'draw', spots: [[1, 2]], start: false }, { type: 'draw', spots: [[1, 3]], start: false });
  expect(g.drawing).not.toBe(g.chip.drawing); g = play(g, { type: 'undo' }); expect(g.drawing).toBe(g.chip.drawing);
  expect(play(g, { type: 'undo' }).say).toContain('nothing to undo');
});
test('a stroke that begins where nothing can be drawn is still one step back', () => {
  let g = strokes(found('sign'), ['blue', [1, 1]]); const before = g.drawing;
  g = go(g, { type: 'draw', spots: [[1, 0]], start: true }, { type: 'draw', spots: [[8, 1]], start: false }, { type: 'draw', spots: [[8, 2]], start: false });
  expect(play(g, { type: 'undo' }).drawing).toBe(before);
});
test('rubbing out that begins on bare silicon takes the first layer it meets', () => {
  const g = go(found('sign'), { type: 'tool', tool: 'rub' }, { type: 'draw', spots: [[4, 4]], start: true }, { type: 'draw', spots: [[5, 4]], start: false }, { type: 'draw', spots: [[5, 3]], start: false });
  expect(g.drawing.split('\n').map(r => r[5]).join('')).toBe('brzy.rrxg.b');
});
test('rubbing out keeps to the layer it began with, and the rails stay', () => {
  let g = strokes(found('sign'), ['rub', [5, 1], [5, 6]]); // red, from above the yellow strip to below it
  expect(g.drawing.split('\n').map(r => r[5]).join('')).toBe('b.yy...xg.b');
  g = strokes(found('sign'), ['rub', [2, 0], [6, 0]]); expect(g.drawing).toBe(g.chip.drawing); expect(g.say).toContain('stay where they are');
});
test('a chip is picked up where it was left, unless what was kept makes no sense', () => {
  const g = press(look(press(found('lamp'), 0), [7, 3]), 0), saved = { drawing: g.drawing, did: [...g.did], step: g.stepId };
  expect(stepOf(resume(g.chip, saved)).id).toBe('blame');
  expect(resume(g.chip, { ...saved, step: 'gone' }).stepId).toBe('night'); expect(resume(g.chip, { ...saved, drawing: 'gg\ngg' }).stepId).toBe('night');
});
test('the upside-down alarm keeps the rails and pads of the real one', () => { expect(fits(alarm, nor)).toBe(true); });

test('nothing that can be drawn at random breaks it', () => {
  let seed = 7; const random = (n: number) => { seed = (seed * 16807) % 2147483647; return seed % n; };
  const tools: Tool[] = ['green', 'yellow', 'red', 'blue', 'joint', 'rub', 'look'];
  for (const c of CHIPS) {
    let g = start(c); const rows = c.drawing.split('\n');
    for (let i = 0; i < 250; i++) {
      const from: Spot = [random(rows[0]!.length), random(rows.length)], to: Spot = random(2) ? [random(rows[0]!.length), from[1]] : [from[0], random(rows.length)];
      g = press(strokes(g, [tools[random(7)]!, from, to]), random(c.inputs.length));
      expect(fits(c, g.drawing)).toBe(true); expect(say(stepOf(g).body, g)).not.toBe('');
      expect(g.now.levels).toHaveLength(g.circuit.nets.length);
    }
  }
});
