// A job where the learner writes the test: what goes in on each beat, and what should come out. It has to pass a chip that's right, and catch the ones that aren't.
import type { ChipId, GameEvent } from '../game/game';
import { changed, finish, stepIn, tell, type Outcome, type Playing, type Step, type Tale, type TellAction } from '../game/story';
import { compile, isTrouble, type Beat, type Module } from './verilog';

export const BEATS = 12;
export type TrialAction = { type: 'flip'; row: number; at: number } | { type: 'pick'; at: number } | { type: 'send' } | TellAction;
export interface TrialJob extends Tale<Trial> {
  bench: 'trial'; id: ChipId; district: 6;
  shows: string[]; // what goes in, and then the one thing that comes out
  machines: { code: string; says: string }[]; // the first is right. The others each say what's wrong with them, once they're caught
}
/** catches: the beat on which each machine and the test disagree, or -1 if it passes. */
export interface Trial extends Playing<Trial> { chip: TrialJob; test: boolean[][]; runs: Beat[][]; catches: number[]; at: number; sent: number }

export const trialStep = (g: Trial): Step<Trial> => stepIn(g.chip, g);
const read = (text: string) => text.split(' ').map(row => [...row].map(c => c === '1')), write = (test: boolean[][]) => test.map(row => row.map(Number).join('')).join(' ');
export const fitsTrial = ({ shows }: TrialJob, text: string) => new RegExp(`^[01]{${BEATS}}( [01]{${BEATS}}){${shows.length - 1}}$`).test(text);
const built = new Map<string, Module>();
function build(code: string): Module {
  const made = built.get(code) ?? compile(code);
  if (isTrouble(made)) throw new Error(`line ${made.line}: ${made.says}`); // ours, so a test sees to it that this never happens
  built.set(code, made);
  return made;
}
function put(g: Omit<Trial, 'rows' | 'word' | 'test' | 'runs' | 'catches'>, drawing: string, event: GameEvent | null): Trial {
  const { shows, machines } = g.chip, test = read(drawing), out = shows.length - 1, steps = Array.from({ length: BEATS }, (_, t) => ({ in: Object.fromEntries(shows.slice(0, out).map((name, i) => [name, +test[i]![t]!])) }));
  const runs = machines.map(m => build(m.code).run(steps)), catches = runs.map(r => r.findIndex((beat, t) => beat[shows[out]!] !== +test[out]![t]!));
  const rows = catches.map((beat, i): Outcome => ({ name: i ? `Machine ${i}` : 'The good one', want: i ? 'fail' : 'pass', is: beat < 0 ? 'passes' : `fails, beat ${beat + 1}`, right: i ? beat >= 0 : beat < 0 }));
  return { ...g, drawing, test, runs, catches, rows, word: catches[0]! >= 0 ? 'unfair' : rows.every(r => r.right) ? 'works' : 'easy', event };
}
export const startTrial = (chip: TrialJob): Trial => put({ chip, drawing: chip.drawing, at: 0, sent: 0, past: [], did: new Set(), stepId: chip.steps[0]!.id, say: '', hint: 0, event: null }, chip.drawing, null);
export function resumeTrial(chip: TrialJob, saved: { drawing: string; did: string[]; step: string }): Trial {
  const fresh = startTrial(chip);
  if (!fitsTrial(chip, saved.drawing) || ![...chip.steps, chip.early].some(s => s?.id === saved.step)) return fresh;
  return { ...put(fresh, saved.drawing, null), did: new Set(saved.did), stepId: saved.step };
}
export function playTrial(was: Trial, action: TrialAction): Trial {
  const g: Trial = { ...was, say: '', event: null };
  switch (action.type) {
    case 'flip': return g.test[action.row]?.[action.at] === undefined ? was : changed(g, { ...put(g, write(g.test.map((row, r) => row.map((on, t) => (r === action.row && t === action.at ? !on : on)))), 'press'), sent: g.sent + 1 });
    case 'pick': return finish({ ...g, at: Math.max(0, Math.min(g.runs.length - 1, action.at)), sent: g.sent + 1, event: 'press' });
    case 'send': return finish({ ...g, sent: g.sent + 1, event: 'press' });
    default: return tell(was, g, action, () => startTrial(g.chip), (g, drawing, event) => ({ ...put(g, drawing, event), sent: g.sent + 1 }));
  }
}
