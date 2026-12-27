// One game state and one function that changes it. No drawing on the screen, and nothing about any particular chip.
import { circuitOf, settle, tryAll, valueOf, type Circuit, type Level, type Pad, type Settled, type Trial } from '../chip/circuit';
import { inspect, type Factory, type Inspection, type Rule } from '../chip/factory';
import { at, BLUE, draw, GREEN, JOINT, LAYER, read as squaresOf, RED, rub, topOf, YELLOW, type Spot, type Tool } from '../chip/drawing';
import { follow, isMended, say, stepIn, type Check, type Choice, type Step as Card, type Story, type Text as Of } from './story';

export type ChipId = 'lamp' | 'sign' | 'bakery' | 'alarm' | 'tram' | 'board' | 'tickets' | 'fare' | 'news' | 'library' | 'first' | 'watch' | 'roof' | 'bargain' | 'inverter' | 'bell' | 'crier' | 'line' | 'market' | 'phone' | 'signal' | 'coats' | 'turnstile' | 'tower' | 'station' | 'adder' | 'ballots' | 'lift' | 'crossroads' | 'post' | 'gum' | 'door' | 'warehouse' | 'quay' | 'shipbell' | 'customs' | 'ship';
export type District = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type Action =
  | { type: 'draw'; spots: readonly Spot[]; start: boolean } | { type: 'tool'; tool: Tool } | { type: 'input'; index: number }
  | { type: 'cut' } | { type: 'undo' } | { type: 'choose'; index: number } | { type: 'stuck' } | { type: 'again' };
export type GameEvent = 'press' | 'place' | 'lift' | 'probe' | 'lit' | 'wrong';

export type Text = Of<Game>;
export type Step = Card<Game>;
export { isMended, say };
export type { Check, Choice };

/** A chip is a description: its drawing, its pads, what it ought to do, and its story. */
export interface Chip extends Story<Game> {
  id: ChipId;
  district: District;
  name: string; // as in "the street lamp"
  note: string; // from whoever lives here
  pads: Pad[]; // the inputs come in the order that they're named below
  inputs: { name: string; says: [low: string, high: string] }[];
  starts: boolean[]; // how the inputs are when it's opened
  output: { name: string; says: [low: string, high: string] };
  want(inputs: boolean[]): boolean;
  /** If it gets made: what the factory should know about it. Without this, a chip does just what its drawing says. */
  factory?: Factory;
  onPaper?: true; // its table also says what the drawing would do if it could be made perfectly
  plan?: { green: string[]; yellow: string[] }; // the roads that should lead to ground, and to power
  /** A finer word than the trial's own, where the story needs one. */
  word?(trial: Trial, circuit: Circuit): string | undefined;
  /** What to say about each of those words. */
  instead(word: string): string;
  whatIf: string[]; // the words that the prediction at the end leads to, so they aren't given away
  brief?: { own?: true; step(g: Game): string; checks(g: Game): Check[] }; // own: whatever it does is what it should
  /** Things worth remembering about what the learner has just seen. "found" means they've seen the fault happen. */
  notice(g: Game): string[];
  /** In the city: how its inputs usually are, how they can be changed for a while, and what doing that is called. */
  usually: boolean[];
  visit: { inputs: boolean[]; does: string; undoes: string };
}

interface Drawn {
  drawing: string; circuit: Circuit; trial: Trial; word: string; now: Settled;
  factory: Pick<Inspection, 'broken' | 'wide' | 'tied'> | null; // what the rule checker found
  jammed: boolean; // it takes no notice of its inputs until the power has been cut
  tried: ReadonlyMap<string, ReadonlySet<0 | 1 | null>>;
}
export interface Game extends Drawn { // tried is what the output has been in each case, since the drawing last changed
  chip: Chip;
  inputs: boolean[];
  tool: Tool;
  rubbing: number; // the layer that this stroke takes off, once it has found one
  marked: boolean; // whether this stroke has changed anything yet
  looked: { spot: Spot; net: number } | null;
  past: string[]; // earlier drawings, for Undo
  did: ReadonlySet<string>;
  stepId: string;
  say: string;
  hint: 0 | 1 | 2;
  event: GameEvent | null;
}

const LONGEST_PAST = 60;
export const outputOf = (g: Pick<Game, 'circuit' | 'now'>): Level => g.now.levels[g.circuit.pads.find(p => p.pad.is === 'output')!.net] ?? 'adrift';
export const caseOf = (inputs: boolean[]) => inputs.map(Number).join('');
export const isDesign = (c: { brief?: unknown }) => !!c.brief;
export const stepOf = (g: Game): Step => stepIn(g.chip, g);

const sizeOf = (text: string) => { const rows = text.split('\n'); return { wide: rows[0]!.length, tall: rows.length }; };
export const sizeFor = (c: Chip) => sizeOf(c.drawing);
/** The rails and the pads, which nobody can change. */
export function fixedIn(c: Chip): (spot: Spot) => boolean {
  const { tall } = sizeFor(c), has = (is: Pad['is']) => c.pads.some(p => p.is === is);
  return ([x, y]) => (y === 0 && has('power')) || (y === tall - 1 && has('ground')) || c.pads.some(p => p.at[0] === x && p.at[1] === y);
}
/** Whether a stored drawing could be this chip's: the right size, with its rails and pads in place. */
export function fits(c: Chip, text: string): boolean {
  const squares = squaresOf(text), fresh = squaresOf(c.drawing)!, fixed = fixedIn(c);
  return !!squares && squares.length === fresh.length && squares[0]!.length === fresh[0]!.length
    && fresh.every((row, y) => row.every((s, x) => !fixed([x, y]) || squares[y]![x] === s));
}

function put(chip: Chip, drawing: string, inputs: boolean[]): Drawn {
  const factory = chip.factory ? inspect(drawing, chip.pads, chip.factory) : null, circuit = factory?.made ?? circuitOf(drawing, chip.pads);
  const trial = tryAll(circuit, chip.brief?.own ? undefined : chip.want), now = settle(circuit, inputs), flaw = trial.word === 'works' && factory ? flawIn(factory, chip.factory!) : undefined;
  return { drawing, circuit, trial, word: chip.word?.(trial, circuit) ?? flaw ?? trial.word, now, factory, jammed: false, tried: note(new Map(), inputs, { circuit, now }) };
}
/** What's still the matter with a chip that gives all the right answers. */
const flawIn = ({ broken, wide }: Inspection, { slot }: Factory) => (broken.has('far') ? 'jams' : broken.size ? 'rules' : slot !== undefined && wide > slot ? 'wide' : undefined);
/** How the drawing would do if it could be made perfectly. */
export const onPaper = ({ drawing, chip }: Game): Trial => tryAll(circuitOf(drawing, chip.pads), chip.want);
function note(tried: Drawn['tried'], inputs: boolean[], g: Pick<Game, 'circuit' | 'now'>): Drawn['tried'] {
  const key = caseOf(inputs);
  return new Map(tried).set(key, new Set(tried.get(key)).add(valueOf(outputOf(g))));
}

export function start(chip: Chip): Game {
  return {
    chip, ...put(chip, chip.drawing, chip.starts), inputs: chip.starts, tool: 'look', rubbing: 0, marked: false, looked: null, past: [],
    did: new Set(), stepId: chip.steps[0]!.id, say: '', hint: 0, event: null,
  };
}
/** Picks up a saved chip where it was left. A story that has changed since then starts from the beginning. */
export function resume(chip: Chip, saved: { drawing: string; did: string[]; step: string }): Game {
  const fresh = start(chip);
  if (!fits(chip, saved.drawing) || ![...chip.steps, chip.early].some(s => s?.id === saved.step)) return fresh;
  return { ...fresh, ...put(chip, saved.drawing, chip.starts), did: new Set(saved.did), stepId: saved.step };
}

export function play(game: Game, action: Action): Game {
  const choice = action.type === 'choose' ? stepOf(game).choices?.[action.index] : undefined;
  if (action.type === 'again' || choice?.again) return { ...start(game.chip), tool: game.tool };
  if (choice?.leave) return game;

  const g: Game = { ...game, say: '', event: null };
  switch (action.type) {
    case 'tool': return { ...g, say: game.say, tool: action.tool, event: 'press' };
    case 'input': {
      if (action.index >= g.inputs.length) return game;
      const inputs = g.inputs.map((is, i) => (i === action.index ? !is : is));
      if (g.jammed) return finish({ ...g, inputs, say: "It's jammed, so it takes no notice.", event: 'wrong' });
      const now = settle(g.circuit, inputs, g.now), was = valueOf(outputOf(g)), is = valueOf(outputOf({ circuit: g.circuit, now })), next = { ...g, inputs, now, tried: note(g.tried, inputs, { ...g, now }) };
      // shortcut: any change of the output is jolt enough. Give jolts a size if a lesson ever needs one that's too small
      if (is !== null && was !== null && is !== was && g.factory?.broken.has('far')) return finish({ ...next, now: { ...now, hot: true }, jammed: true, say: 'It gives a jolt as it changes, and the chip jams. It runs hot, and nothing gets through to it.', event: 'wrong' });
      return finish({ ...next, event: 'press' });
    }
    case 'cut': return finish({ ...g, ...(g.jammed && { now: settle(g.circuit, g.inputs), jammed: false, say: 'The power goes off, and on again. The chip has let go.' }), event: 'press' });
    case 'draw': return stroke(g, action.spots, action.start);
    case 'undo': {
      const last = g.past.at(-1);
      return last === undefined ? { ...g, say: "There's nothing to undo." } : redraw({ ...g, past: g.past.slice(0, -1) }, last, 'lift');
    }
    case 'choose':
      if (!choice) return game;
      if (choice.draws) return redraw({ ...g, past: remember(g) }, choice.draws, 'place');
      return finish(choice.did ? { ...g, did: new Set(g.did).add(choice.did) } : { ...g, say: choice.reply ?? '', event: 'wrong' });
    case 'stuck': {
      const hint = g.hint === 0 ? 1 : 2;
      return { ...g, hint, say: say(stepOf(g).hints[hint - 1]!, g) };
    }
  }
}

const remember = (g: Game) => [...g.past, g.drawing].slice(-LONGEST_PAST);

/** Uses the tool on some squares. Everything until the finger lifts is one stroke, and one step back. */
function stroke(g: Game, spots: readonly Spot[], begins: boolean): Game {
  const squares = squaresOf(g.drawing)!, first = spots.find(([x, y]) => squares[y]?.[x] !== undefined), fixed = fixedIn(g.chip);
  if (!first) return g;
  if (g.tool === 'look') return look(g, spots.at(-1)!);
  let next = g.drawing, refused = '';
  const found = spots.find(s => !fixed(s) && at(squares, s)), rubbing = (begins ? 0 : g.rubbing) || (found ? topOf(at(squares, found)) : 0), marked = !begins && g.marked;
  if (g.tool === 'rub') next = rub(g.drawing, rubbing, spots, fixed);
  else ({ text: next, refused } = draw(g.drawing, LAYER[g.tool]!, spots, fixed));
  if (!refused && begins && next === g.drawing && fixed(first)) refused = 'The rails and the pads stay where they are.';
  if (next === g.drawing) return { ...g, rubbing, marked, say: refused, event: refused ? 'wrong' : null };
  const drawn = redraw({ ...g, rubbing, marked: true, past: marked ? g.past : remember(g) }, next, g.tool === 'rub' ? 'lift' : 'place');
  return refused ? { ...drawn, say: refused } : drawn;
}

/** Puts another drawing on the tile, and says so if that has broken something the story is done with. */
function redraw(g: Game, drawing: string, event: GameEvent): Game {
  const next = finish({ ...g, ...put(g.chip, drawing, g.inputs), looked: null, event }), { steps, brief, whatIf } = g.chip;
  const isPast = steps.findIndex(s => s.id === next.stepId) >= steps.findIndex(s => s.id === 'works');
  if (isMended(next) && !isMended(g)) next.event = 'lit';
  return { ...next, say: isPast && !brief && !isMended(next) && !whatIf.includes(next.word) ? g.chip.instead(next.word) : '' };
}

const WORDS: Record<Level, string> = {
  1: '1', 0: '0', 'weak 1': 'a weak 1', 'weak 0': 'a weak 0', fight: 'pulled up and down at once',
  'kept 1': '1, left over. Nothing is pulling it', 'kept 0': '0, left over. Nothing is pulling it', adrift: "nothing pulls it, so nobody knows",
};
export const inWords = (level: Level) => WORDS[level];
const NAMES = new Map([[GREEN, 'green strip'], [YELLOW, 'yellow strip'], [RED, 'red strip'], [BLUE, 'blue wire']]);
const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1);

/** What's on a square, from the top down, and what each layer carries. */
export function describe(g: Game, spot: Spot): string {
  const s = at(squaresOf(g.drawing)!, spot), { wide, tall } = sizeFor(g.chip), [x, y] = spot, pad = g.chip.pads.find(p => p.at[0] === x && p.at[1] === y);
  const has = (is: Pad['is']) => g.chip.pads.some(p => p.is === is), rail = y === 0 && has('power') ? 'The power rail: 1.' : y === tall - 1 && has('ground') ? 'The ground rail: 0.' : '';
  if (rail && x < wide) return rail;
  const well = g.chip.factory?.well, inWell = well !== undefined && y < well, remarks = g.factory ? remarksOn(g.factory, spot) : [];
  if (!s) return well === undefined ? 'Bare silicon.' : inWell ? `Bare silicon in the well. ${g.factory!.tied.well ? 'A tap ties it to power.' : 'Nothing ties it down.'}` : `Bare silicon outside the well. ${g.factory!.tied.tile ? 'A tap ties it to ground.' : 'Nothing ties it down.'}`;
  const carries = (layer: number) => { const net = g.circuit.net(spot, layer); return net < 0 ? '' : inWords(g.now.levels[net]!); };
  const strip = s & (GREEN | YELLOW), says: string[] = [], wire = pad ? `The pad for ${pad.is === 'output' ? 'the ' : ''}${pad.name.toLowerCase()}` : 'Blue wire';
  if (s & JOINT) return [`${wire}, joined to the ${NAMES.get(s & RED ? RED : strip)}: ${carries(BLUE)}.`, ...(well !== undefined && strip === (inWell ? GREEN : YELLOW) ? [`This is a tap, which ties down the silicon ${inWell ? 'of the well' : 'outside the well'}.`] : []), ...remarks].join(' ');
  if (s & BLUE) says.push(`${wire}: ${carries(BLUE)}.`);
  if (strip && s & RED) {
    const level = g.now.levels[g.circuit.net(spot, RED)]!, value = valueOf(level), open = value === (strip === GREEN ? 1 : 0);
    says.push(`A switch, red over ${strip === GREEN ? 'green' : 'yellow'}. Its red is ${inWords(level)}${value === null ? '' : `, so it's ${open ? 'letting current through' : 'shut'}`}.`);
  } else for (const layer of [RED, strip]) if (layer && s & layer) says.push(`${capital(NAMES.get(layer)!)}: ${carries(layer)}.`);
  return [...says.map((words, i) => (i ? `Under it, ${words[0]!.toLowerCase()}${words.slice(1)}` : words)), ...remarks].join(' ');
}
const REMARKS: Record<Rule, string> = {
  close: "It's too close to its neighbour, and when it was made the two ran together.",
  flush: 'The red stops level with the edge of the strip. It was made a little short, so current gets round its end.',
  edge: "It's too close to the edge of the well.",
  side: "It can't be a switch on this side of the well's edge.",
  far: 'No tap is near enough to hold the silicon still under it.',
};
const remarksOn = ({ broken }: Pick<Inspection, 'broken'>, [x, y]: Spot) => [...broken].filter(([, spots]) => spots.some(s => s[0] === x && s[1] === y)).map(([rule]) => REMARKS[rule]);

function look(g: Game, spot: Spot): Game {
  const s = at(squaresOf(g.drawing)!, spot), top = topOf(s);
  return finish({ ...g, looked: { spot, net: top ? g.circuit.net(spot, top === JOINT ? BLUE : top) : -1 }, say: describe(g, spot), event: 'probe' });
}

/** Moves the story on. */
function finish(g: Game): Game {
  const did = new Set(g.did);
  for (const fact of g.chip.notice(g)) did.add(fact);
  const next = { ...g, did: did.size === g.did.size ? g.did : did }, stepId = follow(g.chip, next);
  return stepId === g.stepId ? next : { ...next, stepId, hint: 0 };
}
