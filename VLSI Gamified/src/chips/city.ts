// The city: which chips are in it, which to do next, and what the card says there.
import { fits, isDesign, type Chip, type ChipId, type District } from '../game/game';
import type { Save } from '../save/record';
import { fitsTurn, type ClockJob } from '../clock/turn';
import { fitsPage, type CodeJob } from '../code/page';
import { fitsTrial, type TrialJob } from '../code/trial';
import { fitsDock, type DockJob } from '../dock/dock';
import { fitsPlan, type PowerJob } from '../power/plan';
import { fitsJob, type Job } from '../wafer/job';
import { adder } from './adder';
import { keptAs, RETURNS } from './again';
import { alarm } from './alarm';
import { bakery } from './bakery';
import { bargain } from './bargain';
import { bell } from './bell';
import { board } from './board';
import { coats } from './coats';
import { crier } from './crier';
import { fare } from './fare';
import { first } from './first';
import { gum } from './gum';
import { customs, quay, ship, shipbell, warehouse } from './harbour';
import { inverter } from './inverter';
import { lamp } from './lamp';
import { library } from './library';
import { line } from './line';
import { market } from './market';
import { news } from './news';
import { phone } from './phone';
import { roof } from './roof';
import { sign } from './sign';
import { signal } from './signal';
import { station } from './station';
import { tickets } from './tickets';
import { tower } from './tower';
import { ballots, crossroads, door, lift, post } from './town';
import { tram } from './tram';
import { turnstile } from './turnstile';
import { watch } from './watch';

/** A chip is mended on one of seven benches: some have a drawing, some a recipe, some a line of gates, some a clock, some are written in code, some are tests for other people's, and some are whole chips on their way out. */
export type AnyChip = Chip | Job | PowerJob | ClockJob | CodeJob | TrialJob | DockJob;
export const isJob = (c: AnyChip): c is Job => 'bench' in c && c.bench === 'wafer';
export const isPower = (c: AnyChip): c is PowerJob => 'bench' in c && c.bench === 'power';
export const isClock = (c: AnyChip): c is ClockJob => 'bench' in c && c.bench === 'clock';
export const isCode = (c: AnyChip): c is CodeJob => 'bench' in c && c.bench === 'code';
export const isDock = (c: AnyChip): c is DockJob => 'bench' in c && c.bench === 'dock';
export const isTrial = (c: AnyChip): c is TrialJob => 'bench' in c && c.bench === 'trial';
export const CHIPS: AnyChip[] = [lamp, sign, bakery, alarm, tram, board, tickets, fare, news, library, first, watch, roof, bargain, inverter, bell, crier, line, market, phone, signal, coats, turnstile, tower, station, adder, ballots, lift, crossroads, post, gum, door, warehouse, quay, shipbell, customs, ship];
/** Whether stored text could be this chip's drawing, or whatever it has instead. */
export const fitsChip = (c: AnyChip, text: string) => (isJob(c) ? fitsJob(c, text) : isPower(c) ? fitsPlan(c, text) : isClock(c) ? fitsTurn(c, text) : isCode(c) ? fitsPage(c, text) : isDock(c) ? fitsDock(c, text) : isTrial(c) ? fitsTrial(c, text) : fits(c, text));
export const chipsIn = (district: District) => CHIPS.filter(c => c.district === district);
export const chip = (id: ChipId): AnyChip => CHIPS.find(c => c.id === id)!;

export const isAwake = (save: Save, id: ChipId) => save.chips[id]?.mended !== undefined;
/** The one that the apprentice has been at, if there is one. It stays the one until it's been mended or put back, whatever else is mended meanwhile. */
export function waiting(save: Save): ChipId | null {
  const due = RETURNS.filter(r => isAwake(save, r.id) && isAwake(save, r.after) && save.chips[keptAs(r.id)]?.mended === undefined);
  return (due.find(r => save.chips[keptAs(r.id)]) ?? due[0])?.id ?? null;
}
/** The first thing in this district that still needs doing. */
export const suggested = (save: Save, district: District): ChipId | null => chipsIn(district).find(c => !isAwake(save, c.id))?.id ?? null;

export const DISTRICTS: { id: District; name: string; silent: [title: string, body: string]; count: [one: string, more: string]; awake: string }[] = [
  {
    id: 1, name: 'Lantern Street',
    silent: ['The city is silent', 'Everything here is worked by a small chip, and a chip is only a drawing: strips of different colours, laid across each other. These ones were drawn wrong. Open one up, find out why, and that part of the city wakes.'],
    count: ['One light is on', '# chips are mended'],
    awake: 'Every light on it is worked by a chip that you drew.',
  },
  {
    id: 2, name: 'The Drawing Office',
    silent: ['The Drawing Office is shut', "This is where the city's chips are drawn before they go off to be made. A drawing can be right and still be impossible to make, or right and not what anybody asked for. That's what went wrong here."],
    count: ['One chip is mended', '# chips are mended'],
    awake: 'Every chip on this square could go to a factory tomorrow.',
  },
  {
    id: 3, name: 'The Foundry',
    silent: ['The Foundry is cold', "This is where drawings become things. A chip is printed on a slice of silicon with light, one layer on top of another, from a recipe. Every recipe here has something wrong with it."],
    count: ['One recipe is right', '# recipes are right'],
    awake: 'The furnaces are lit, and what comes out of them works.',
  },
  {
    id: 4, name: 'The Power House',
    silent: ['The Power House is worn out', "Nothing here gives a wrong answer. It gives the right one too late, or it takes everything there is to give it. From here on, a wire takes **time** to fill, and every change has to be paid for."],
    count: ['One thing is on time', '# things are on time'],
    awake: 'Everything on this side of town is on time, and the batteries last all night.',
  },
  {
    id: 5, name: 'The Clock Tower',
    silent: ['The Clock Tower has stopped', "So far a chip has only answered what it was asked, there and then. Here it has to **remember**, and do things in turn. That takes a loop that holds on, and a beat for everything to keep to. Nothing here has kept to it for years."],
    count: ['One thing keeps time', '# things keep time'],
    awake: 'It remembers what it should, and everything moves on the same beat.',
  },
  {
    id: 6, name: 'The Town Hall',
    silent: ['The Town Hall is at a loss for words', "Nobody could draw a billion switches. Designers **write down** what a chip should do, and a program works out the gates. Everything in here was written down, and not one of them says quite what it meant."],
    count: ['One thing is put in words', '# things are put in words'],
    awake: 'Everything here does what it says, and says what it does.',
  },
  {
    id: 7, name: 'The Harbour',
    silent: ['The Harbour is shut', "This is where a finished design goes aboard. It can't be called back, so everything is checked here one last time: where it all goes, its power, its timing in any weather, and how the finished chips will be tested."],
    count: ['One check is passed', '# checks are passed'],
    awake: 'Your chip is on its way.',
  },
];
const districtOf = (id: District) => DISTRICTS.find(d => d.id === id)!;
/** Where somebody should find themselves when they come back: where they last drew something, unless there's nothing left to do there. */
export function startsIn(save: Save): District {
  const [last] = CHIPS.filter(c => save.chips[c.id]).sort((a, b) => save.chips[b.id]!.changed - save.chips[a.id]!.changed);
  return last && suggested(save, last.district) ? last.district : DISTRICTS.find(d => suggested(save, d.id))?.id ?? last?.district ?? 1;
}

export interface CityCard { title: string; body: string; note?: string; buttons: { label: string; does: 'open' | 'visit' | 'go' | 'see' | 'open again' | 'put back'; to: ChipId | District }[] }
const COUNTED = ['', '', 'Two', 'Three', 'Four', 'Five'];

export function cityCard(save: Save, district: District, picked: ChipId | null, visiting: ReadonlySet<ChipId>): CityCard {
  const next = suggested(save, district), awake = chipsIn(district).filter(c => isAwake(save, c.id)).length, here = districtOf(district);
  const again = waiting(save), visit = again ? ` The new apprentice has been round, too, and the ${chip(again).name} has gone wrong again.` : '', see: CityCard['buttons'] = again ? [{ label: `See the ${chip(again).name}`, does: 'see', to: again }] : [];
  if (!picked) {
    if (!next) {
      const on = DISTRICTS.find(d => suggested(save, d.id));
      return { title: `${here.name} is awake`, body: `${here.awake} ${on ? '' : "That was the last dark window. The whole city is awake, and every chip in it is yours."}`.trim() + visit, buttons: [...(on ? [{ label: `Go to ${on.name.replace('The', 'the')}`, does: 'go' as const, to: on.id }] : []), ...see] };
    }
    const { name } = chip(next), design = isDesign(chip(next)), buttons: CityCard['buttons'] = [{ label: `${design ? 'Design' : 'Open'} the ${name}`, does: 'open', to: next }, ...see];
    if (!awake) return { title: here.silent[0], body: here.silent[1] + visit, buttons };
    return { title: here.count[+(awake > 1)]!.replace('#', COUNTED[awake]!), body: design ? `One thing is still missing: ${/^[aeiou]/.test(name) ? 'an' : 'a'} ${name}. This one is yours to design.${visit}` : `Next, the ${name}.${visit}`, buttons };
  }
  const it = chip(picked), { id, name, note } = it, design = isDesign(it);
  if (id === again) return { title: `The ${name} has gone wrong again`, note: RETURNS.find(r => r.id === id)!.note, body: "What worked yesterday doesn't break by itself. Something has been changed.", buttons: [{ label: 'Open it', does: 'open again', to: id }, { label: 'Put mine back', does: 'put back', to: id }] };
  if (isAwake(save, id)) {
    const settled: CityCard['buttons'] = save.chips[keptAs(id)] ? [{ label: "Open the apprentice's version", does: 'open again', to: id }] : [];
    return {
      title: `The ${name} works`, body: isJob(it) ? "It's made by your recipe." : isPower(it) || isClock(it) ? "It's running just as you set it up." : isTrial(it) ? 'Your test found the ones that were broken.' : isCode(it) ? "It's running your code." : "It's running your drawing.",
      buttons: 'bench' in it ? [{ label: 'Open it again', does: 'open', to: id }, ...settled] : [{ label: visiting.has(id) ? it.visit.undoes : it.visit.does, does: 'visit', to: id }, { label: 'Open it again', does: 'open', to: id }, ...settled],
    };
  }
  const first = next && CHIPS.indexOf(chip(next)) < CHIPS.indexOf(chip(id)) ? chip(next) : null;
  return { title: `The ${name}`, body: first ? `This one's easier ${design ? 'once everything else works' : `after the ${first.name}`}.` : '', note, buttons: [{ label: design ? 'Design it' : 'Open it', does: 'open', to: id }] };
}
