import { expect, test } from 'vitest';
import { playTurn, resumeTurn, startTurn } from '../clock/turn';
import { playPage, startPage } from '../code/page';
import { play, start, type Chip, type ChipId, type Game } from '../game/game';
import { say, stepIn } from '../game/story';
import type { Spot, Tool } from '../chip/drawing';
import { playPlan, startPlan } from '../power/plan';
import { emptySave, parse, type Save } from '../save/record';
import { playRun, startRun } from '../wafer/job';
import { keptAs, RETURNS, returned, untouched } from './again';
import { CHIPS, chip, cityCard, fitsChip, isClock, isCode, isJob, isPower, waiting } from './city';

const as = <T>(id: ChipId, is: (c: ReturnType<typeof chip>) => boolean) => { const c = returned(chip(id)); if (!is(c)) throw new Error(id); return c as T; };
const strokes = (g: Game, ...all: [Tool, ...Spot[]][]) => all.reduce((g, [tool, ...spots]) => play(play(g, { type: 'tool', tool }), { type: 'draw', spots, start: true }), g);
const row = (y: number, from: number, to: number): Spot[] => Array.from({ length: to - from + 1 }, (_, i) => [from + i, y]);
const mended = (...ids: string[]): Save => ({ ...emptySave, chips: Object.fromEntries(ids.map((id, i) => [id, { changed: i + 1, mended: chip(id.replace(' again', '') as ChipId).drawing, drawing: chip(id.replace(' again', '') as ChipId).drawing, did: [], step: 'works' }])) });

test('each comes back later than it was met, just once, and could be saved', () => {
  const at = (id: ChipId) => CHIPS.findIndex(c => c.id === id);
  expect(new Set(RETURNS.map(r => r.id)).size).toBe(10); expect(RETURNS.map(r => at(r.after))).toEqual(RETURNS.map(r => at(r.after)).sort((a, b) => a - b));
  for (const r of RETURNS) { expect(at(r.after)).toBeGreaterThanOrEqual(at(r.id) + 3); expect(fitsChip(chip(r.id), r.drawing)).toBe(true); expect(r.drawing).not.toBe(chip(r.id).drawing); }
});
test('the ones that are drawn go wrong in a new way, and their last hint mends them', () => {
  const tile = (id: ChipId) => start(as<Chip>(id, c => !('bench' in c)));
  let g = tile('lamp'); expect(g.word).toBe('weak'); expect(strokes(g, ['yellow', ...row(2, 3, 7)], ['yellow', ...row(3, 3, 7)]).word).toBe('works');
  g = tile('alarm'); expect(g.trial.rows.filter(r => r.level === 'fight').map(r => r.inputs)).toEqual([[false, true]]); expect(strokes(g, ['rub', [6, 8]]).word).toBe('works');
  g = tile('tickets'); expect(g.word).toBe('jams'); expect(play(play(g, { type: 'input', index: 0 }), { type: 'input', index: 0 }).jammed).toBe(true); expect(strokes(g, ['yellow', [9, 9]], ['joint', [9, 9]]).word).toBe('works');
  g = tile('sign'); expect(g.now.levels[g.circuit.pads[2]!.net]).toBe('1'); expect(play(g, { type: 'input', index: 0 }).now.levels[g.circuit.pads[2]!.net]).toBe('kept 1'); expect(strokes(g, ['joint', [3, 8]]).word).toBe('works');
});
test('and so do the rest', () => {
  let run = startRun(as('first', isJob)); expect(run.word).toBe('bare'); run = playRun(playRun(run, { type: 'show', at: 5 }), { type: 'shift', by: 1 }); expect(run.word).toBe('works');
  let bell = startPlan(as('bell', isPower)); expect(bell.word).toBe('late'); bell = playPlan(bell, { type: 'pick', at: 1 }); for (let i = 0; i < 4; i++) { bell = playPlan(bell, { type: 'remove' }); expect(bell.word).toBe('works'); }
  let crier = startPlan(as('crier', isPower)); expect(crier.word).toBe('late'); crier = playPlan(playPlan(crier, { type: 'pick', at: 4 }), { type: 'remove' }); expect(crier.word).toBe('works');
  let line = startPlan(as('line', isPower)); expect(line.word).toBe('late'); const gate = (n: number) => line.places.findIndex(p => p.kind === 'gate' && p.stage === n), corner = (n: number) => line.places.findIndex(p => p.kind === 'corner' && p.number === n);
  for (let i = 0; i < 3; i++) line = playPlan(playPlan(line, { type: 'pick', at: gate(1) }), { type: 'remove' }); for (const n of [4, 8, 12]) line = playPlan(playPlan(line, { type: 'pick', at: corner(n) }), { type: 'add' }); expect(line.word).toBe('works');
  let tower = startTurn(as('tower', isClock)); expect(tower.word).toBe('wrong'); for (const type of ['remove', 'add'] as const) tower = playTurn(playTurn(tower, { type: 'pick', at: 2 }), { type }); expect(tower.word).toBe('works'); expect(resumeTurn(tower.chip, { drawing: tower.drawing, did: [], step: 'works' }).word).toBe('works');
  const votes = startPage(as('ballots', isCode)); expect(votes.trouble).toBeNull(); expect(votes.word).not.toBe('works'); const right = playPage(votes, { type: 'code', text: votes.drawing.replace('right <= spare;', 'right <= left;') }); expect(right.word).toBe('works'); expect(say(stepIn(right.chip, right).title, right)).toBe('The ballot counter works again');
});
test('one at a time, once both are mended, and it keeps its turn', () => {
  expect(waiting(mended('lamp', 'sign', 'bakery'))).toBeNull(); expect(waiting(mended('alarm'))).toBeNull(); expect(waiting(mended('lamp', 'alarm', 'first', 'tickets'))).toBe('lamp');
  const save = mended('lamp', 'alarm', 'tickets', 'first'), kept: Save = { ...save, chips: { ...save.chips, [keptAs('tickets')]: untouched(RETURNS[2]!, 9) } }; expect(waiting(kept)).toBe('tickets'); expect(parse(JSON.stringify(kept))).toEqual(kept);
  expect(waiting(mended('lamp', 'alarm', 'tickets', 'lamp again'))).toBe('alarm'); expect(waiting(mended(...CHIPS.map(c => c.id), ...RETURNS.map(r => keptAs(r.id))))).toBeNull();
});
test('the card says so once and quietly, and the next new chip is still the main thing to do', () => {
  const save = mended('lamp', 'sign', 'bakery', 'alarm'), none = new Set<ChipId>(), card = cityCard(save, 1, null, none); expect(card.body).toBe('One thing is still missing: a tram stop lamp. This one is yours to design. The new apprentice has been round, too, and the street lamp has gone wrong again.'); expect(card.buttons.map(b => b.label)).toEqual(['Design the tram stop lamp', 'See the street lamp']);
  expect(cityCard(save, 1, 'lamp', none)).toMatchObject({ title: 'The street lamp has gone wrong again', buttons: [{ label: 'Open it', does: 'open again' }, { label: 'Put mine back', does: 'put back' }] }); expect(cityCard(mended('lamp', 'alarm', 'lamp again'), 1, 'lamp', none).buttons.at(-1)!.label).toBe("Open the apprentice's version");
});
