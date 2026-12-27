// The Harbour's bench under the mat: one check at a time, with switches for whatever that check depends on.
import { button } from '../../../src/ui/panel';
import type { Track } from '../clock/sims';
import { patternsOf, partsIn, type Check, type Dock, type DockAction } from '../dock/dock';
import { beside, BLOCKS, clockIt, light, missed, NEEDS, place, ROOM, SIDE, WIRES_BY } from '../dock/sims';
import { drawChart } from './turn';

const $ = (id: string) => document.getElementById(id)!;
const put = (el: HTMLElement, text: string) => { if (el.textContent !== text) el.textContent = text; };
const NAMES: Record<Check, string> = { order: 'Where it goes', straps: 'Power', time: 'Timing', tests: 'Tests', tracks: 'Neighbours' }, AT = ['top left', 'top middle', 'top right', 'bottom left', 'bottom middle', 'bottom right'], short = (n: number) => String(+n.toFixed(1)), LONGEST = 22;
const bits = (at: number) => at.toString(2).padStart(3, '0');

const WAYS = ['▼ down', 'still', '▲ up'], doing = (w: number) => (w === 7 ? 'no wire' : w === 6 ? 'to ground' : WAYS[WIRES_BY[w]!.way + 1]!);

/** What the check that's on show comes to, in a sentence or two. */
function saysOf(g: Dock): string {
  if (g.show === 'order') { const { wire, streets, jams } = place(g.order!); return `${wire} lengths of wire. The fullest street has ${Math.max(...streets.values())}, and ${ROOM} fit.${jams ? ` Jammed: ${jams}.` : ''}`; }
  if (g.show === 'straps') return `The dimmest corner gets ${Math.floor(Math.min(...light(g.straps!)) * 100)}% of its power, with ${g.straps!.filter(Boolean).length} wide straps.`;
  if (g.show === 'time') return `A beat is ${g.beat} ticks, so the long path has until then. The short path has ${g.pads} of extra delay, and mustn't arrive before ${NEEDS}.`;
  if (g.show === 'tracks') return `${beside(g.tracks!).flatMap(({ hears, ticks }, i) => { const { name } = WIRES_BY[g.tracks![i]!]!; return hears ? [`The ${name.toLowerCase()} hears ${Math.round(hears * 100)}% of a click`] : ticks > 10 ? [`The wire to the ${name.toLowerCase()} takes ${ticks} ticks`] : []; }).join('. ') || 'Nobody disturbs anybody'}.`;
  const left = missed(patternsOf(g.tests!)); return left.length ? `Gets through: ${left.map(f => f.says).join(', ')}.` : 'Every kind of broken chip is caught.';
}
const tracksOf = (g: Dock): Track[] => clockIt(g.beat!, g.pads!).flatMap((t, i): Track[] => {
  const kind = ['Hot', 'Planned', 'Cold'][i]!;
  return [
    { name: `${kind}, long`, spans: [{ from: 0, to: t.long, look: t.inTime ? 'value' : 'muddle', says: `${short(t.long)}${t.inTime ? '' : ', too late'}` }] },
    { name: `${kind}, short`, spans: [{ from: 0, to: t.short, look: t.holds ? 'value' : 'muddle', says: short(t.short) }, { from: t.short, to: LONGEST, look: 'low', says: t.holds ? '' : 'too early' }] },
  ];
});

export function createPier(send: (a: DockAction) => void) {
  const berths = $('berths'), plans = $('plans'), sums = $('sums'), verdict = $('found'), hoists = $('hoists');
  const knob = (name: string, act: DockAction) => { const b = button(name, 'choice tool', () => { if (b.getAttribute('aria-disabled') !== 'true') send(act); }); return b; };
  const go = knob('Check it', { type: 'send' }), slower = knob('Slower beat', { type: 'beat', by: 1 }), quicker = knob('Quicker beat', { type: 'beat', by: -1 }), more = knob('More delay', { type: 'pads', by: 1 }), less = knob('Less delay', { type: 'pads', by: -1 }), undo = knob('Undo', { type: 'undo' });
  go.classList.add('go');
  hoists.append(go, slower, quicker, more, less, undo);
  let built = '', charted = '';
  /** The switches are made once for each check, and only ever change what they say, so nobody loses their place. */
  function build(g: Dock) {
    const parts = partsIn(g);
    berths.hidden = parts.length < 2;
    berths.replaceChildren(...parts.map(check => { const b = button(NAMES[check], 'choice tool', () => send({ type: 'show', check })); b.dataset.check = check; return b; }));
    const acts: DockAction[] = g.show === 'order' || g.show === 'tracks' ? g[g.show]!.map((_, at) => ({ type: 'pick', at })) : g.show === 'straps' ? g.straps!.map((_, at) => ({ type: 'strap', at })) : g.show === 'tests' ? g.tests!.map((_, at) => ({ type: 'test', at })) : [];
    plans.className = g.show;
    plans.replaceChildren(...acts.map((act, i) => button(g.show === 'straps' ? `${i < SIDE ? 'Row' : 'Column'} ${(i % SIDE) + 1}` : g.show === 'tests' ? `Test ${bits(i)}` : '', 'tile card berth', () => send(act))));
  }
  return {
    show(g: Dock) {
      const key = `${g.chip.id} ${g.show}`;
      if (key !== built) { const had = berths.contains(document.activeElement); build(g); built = key; charted = ''; if (had) berths.querySelector<HTMLElement>(`[data-check=${g.show}]`)?.focus(); }
      for (const b of berths.children as HTMLCollectionOf<HTMLElement>) { const check = b.dataset.check as Check, ok = !g.fails.includes(check); b.classList.toggle('pass', ok); b.setAttribute('aria-pressed', String(check === g.show)); b.setAttribute('aria-label', `${NAMES[check]}: ${ok ? 'passes' : 'fails'}`); }
      [...plans.children].forEach((el, i) => {
        const b = el as HTMLElement;
        if (g.show === 'order') { const name = BLOCKS[g.order![i]!]!; put(b, name); b.setAttribute('aria-label', `${name}, ${AT[i]}`); b.setAttribute('aria-pressed', String(g.at === i)); } else if (g.show === 'tracks') { const w = g.tracks![i]!, { name } = WIRES_BY[w]!; if (b.dataset.wire !== name) { b.dataset.wire = name; b.replaceChildren(name, Object.assign(document.createElement('small'), { textContent: doing(w) })); } b.setAttribute('aria-label', `Track ${i + 1}: ${name}, ${doing(w).replace(/^. /, 'goes ')}`); b.setAttribute('aria-pressed', String(g.at === i)); } else b.setAttribute('aria-pressed', String((g.show === 'straps' ? g.straps! : g.tests!)[i]));
      });
      const timing = g.show === 'time', able = (b: HTMLElement, is: boolean) => b.setAttribute('aria-disabled', String(!is));
      slower.hidden = quicker.hidden = more.hidden = less.hidden = sums.hidden = !timing;
      able(undo, g.past.length > 0);
      // each line also gets a mark: when the long path has to be there by, or when the short one mustn't be there before
      if (timing) { const tracks = tracksOf(g), now = JSON.stringify(tracks) + g.beat; if (now !== charted) { charted = now; drawChart(sums, tracks, LONGEST); sums.querySelectorAll('.track').forEach((line, i) => { const due = Object.assign(document.createElement('i'), { className: 'due' }); due.style.left = `${((i % 2 ? NEEDS : g.beat!) / LONGEST) * 100}%`; line.append(due); }); } }
      const says = saysOf(g);
      put(verdict, says);
      verdict.classList.toggle('bad', g.fails.includes(g.show));
      // the other benches write here too, so these are written every time
      put($('caption'), NAMES[g.show]);
      put($('slice-says'), timing ? clockIt(g.beat!, g.pads!).map((t, i) => `${['Hot and slow', 'As planned', 'Cold and fast'][i]}: the long path arrives at ${short(t.long)}, the short one at ${short(t.short)}`).join('. ') : g.show === 'order' ? g.order!.map((b, i) => `${BLOCKS[b]}, ${AT[i]}`).join('. ') : g.show === 'tracks' ? `From the left: ${g.tracks!.map(w => WIRES_BY[w]!.name).join(', ')}. ${says}` : says);
      put($('told'), g.show === 'order' && g.at >= 0 ? `${BLOCKS[g.order![g.at]!]} is in hand. Press another block, and they change places.` : g.show === 'tracks' && g.at >= 0 ? `${WIRES_BY[g.tracks![g.at]!]!.name} is in hand. Press another track, and they change places.` : '');
      const legend = $('key');
      if (legend.dataset.of !== 'dock') { legend.dataset.of = 'dock'; legend.replaceChildren(); }
    },
  };
}
