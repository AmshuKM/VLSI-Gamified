import { expect, test } from 'vitest';
import { BEATS, fitsTrial, playTrial, resumeTrial, startTrial, trialStep, type Trial, type TrialAction } from '../code/trial';
import { gum } from './gum';

const go = (g: Trial, ...a: TrialAction[]) => a.reduce(playTrial, g), id = (g: Trial) => trialStep(g).id, choose = (g: Trial, label: string) => { const index = trialStep(g).choices?.findIndex(c => c.label === label) ?? -1; if (index < 0) throw new Error(`no "${label}" on ${id(g)}`); return playTrial(g, { type: 'choose', index }); };
/** Sets each row to just these beats, counted from 1. */
const set = (g: Trial, ...rows: number[][]) => rows.reduce((g, beats, row) => Array.from({ length: BEATS }, (_, at) => at).reduce((g, at) => (g.test[row]![at] === beats.includes(at + 1) ? g : go(g, { type: 'flip', row, at })), g), g);
const caught = (g: Trial) => g.catches.map(b => (b < 0 ? '.' : 'x')).join('');

test('the first test is true, and nearly everything passes it', () => expect(caught(startTrial(gum))).toBe('.x....'));
test('from the first card to the last, just as the hints say', () => {
  let g = go(startTrial(gum), { type: 'pick', at: 2 }); expect(id(g)).toBe('blame'); g = choose(choose(g, 'They work, then'), 'It never tried what breaks them'); expect(id(g)).toBe('mend');
  g = set(g, [1, 7], [2, 3, 4, 6, 8, 9], [5]); expect(caught(g)).toBe('.xxxxx'); expect(g.event).not.toBe('wrong'); expect(id(g)).toBe('works');
  g = choose(choose(g, 'What if I copy the answers?'), 'All of them fail'); g = choose(g, 'Draw it for me'); expect(caught(g)[0]).toBe('x'); expect(caught(g)[2]).toBe('.'); expect(id(g)).toBe('answer'); expect(id(choose(g, 'Finish'))).toBe('end');
});
test('each broken machine needs something of its own to give it away', () => {
  const alone = (...rows: number[][]) => caught(set(startTrial(gum), ...rows)); // each of these leaves out one awkward thing
  expect(alone([1], [2, 3, 4, 6], [5])).toBe('.xx.xx'); expect(alone([1, 7], [2, 3, 4, 8, 9], [5])[2]).toBe('.'); expect(alone([1, 9], [2, 4, 6, 8, 10, 12], [7])[4]).toBe('.'); expect(alone([1], [2, 3, 4], [])[0]).toBe('x');
});
test('another test will do as well, and one that is kept comes back', () => {
  const g = set(startTrial(gum), [4], [2, 3, 5, 6, 7, 10], [8]); expect(g.word).toBe('works'); expect(resumeTrial(gum, { drawing: g.drawing, did: [], step: 'works' }).word).toBe('works'); expect(go(g, { type: 'undo' }).word).not.toBe('works');
  for (const bad of ['', '1 1 1', '100000000000 001000100010', '100000000000 001000100010 00000000000x']) expect(fitsTrial(gum, bad)).toBe(false); expect(go(g, { type: 'flip', row: 9, at: 0 })).toBe(g);
});
