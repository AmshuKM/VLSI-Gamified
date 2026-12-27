// The test-writer's bench under the mat: a grid of what goes in and what should come out, beat by beat, and the machines that have to face it.
import { button } from '../../../src/ui/panel';
import { BEATS, type Trial, type TrialAction } from '../code/trial';

const $ = (id: string) => document.getElementById(id)!;
const put = (el: HTMLElement, text: string) => { if (el.textContent !== text) el.textContent = text; };
const make = (tag: string, className: string, text = '') => Object.assign(document.createElement(tag), { className, textContent: text });

export function createTrial(send: (a: TrialAction) => void) {
  const grid = $('grid'), list = $('machines'), verdict = $('ruling'), knobs = $('trial-knobs');
  const go = button('Run it', 'choice tool go', () => send({ type: 'send' })), undo = button('Undo', 'choice tool', () => { if (undo.getAttribute('aria-disabled') !== 'true') send({ type: 'undo' }); });
  knobs.append(go, undo);
  let job = '', cells: HTMLButtonElement[][] = [], did: HTMLElement[] = [], here: [row: number, at: number] = [0, 0];
  /** One square of the grid takes Tab, and the arrow keys go from there. */
  function stand(row: number, at: number, focus = true) {
    cells[here[0]]![here[1]]!.tabIndex = -1;
    here = [row, at];
    const b = cells[row]![at]!;
    b.tabIndex = 0;
    if (focus) b.focus();
  }
  grid.addEventListener('keydown', e => {
    const by = ({ ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] } as Record<string, [number, number]>)[e.key];
    if (!by) return;
    e.preventDefault();
    stand(Math.max(0, Math.min(cells.length - 1, here[0] + by[0])), Math.max(0, Math.min(BEATS - 1, here[1] + by[1])));
  });
  function build({ chip: { shows, machines } }: Trial) {
    const beats = Array.from({ length: BEATS }, (_, t) => t), row = (name: string, squares: HTMLElement[]) => { const line = make('div', 'line'); line.append(make('span', 'named', name), ...squares); return line; };
    cells = shows.map((_, r) => beats.map(at => { const b = button('', 'square', () => { stand(r, at, false); send({ type: 'flip', row: r, at }); }) as HTMLButtonElement; b.tabIndex = -1; return b; }));
    did = beats.map(() => make('i', 'did'));
    const nths = row('beat', beats.map(t => make('i', 'nth', String(t + 1)))), last = row('it did', did);
    for (const line of [nths, last]) line.setAttribute('aria-hidden', 'true');
    grid.replaceChildren(nths, ...cells.map((squares, r) => row(r === shows.length - 1 ? `${shows[r]}?` : shows[r]!, squares)), last);
    here = [0, 0];
    cells[0]![0]!.tabIndex = 0;
    list.replaceChildren(...machines.map((_, at) => { const item = document.createElement('li'); item.append(button('', 'tile card exam', () => send({ type: 'pick', at }))); return item; }));
  }
  return {
    show(g: Trial) {
      const { shows, machines } = g.chip, out = shows.length - 1, bad = g.catches[g.at]!;
      if (job !== g.chip.id) { build(g); job = g.chip.id; }
      cells.forEach((squares, r) => squares.forEach((b, t) => {
        const on = g.test[r]![t]!;
        put(b, on ? '1' : '0');
        b.setAttribute('aria-pressed', String(on));
        b.setAttribute('aria-label', `Beat ${t + 1}, ${r === out ? `${shows[r]} should come out` : shows[r]}`);
      }));
      did.forEach((el, t) => { const v = g.runs[g.at]![t]![shows[out]!]; put(el, String(v)); el.classList.toggle('on', v === 1); el.classList.toggle('bad', v !== +g.test[out]![t]!); });
      machines.forEach((m, i) => {
        const b = list.children[i]!.firstElementChild!, passes = g.catches[i]! < 0, right = i ? !passes : passes, name = i ? `Machine ${i}` : 'The good one', says = i ? (passes ? 'gets through' : m.says) : passes ? 'passes' : 'fails!', text = `${name}|${says}`;
        if (b.getAttribute('data-text') !== text) { b.setAttribute('data-text', text); b.replaceChildren(name, make('small', '', says)); }
        b.classList.toggle('pass', right);
        b.setAttribute('aria-label', `${name}: ${i && !passes ? `caught, ${says}` : says}`);
        b.setAttribute('aria-pressed', String(i === g.at));
      });
      const name = g.at ? `Machine ${g.at}` : 'The good machine', does = bad >= 0 && g.runs[g.at]![bad]![shows[out]!] ? 'gives' : "doesn't give";
      put(verdict, bad < 0 ? `${name} does just what your test says.` : `Beat ${bad + 1}: ${name.replace('The', 'the')} ${does} ${shows[out]}, and the test says it should${does === 'gives' ? "n't" : ''}.`);
      verdict.classList.toggle('bad', g.at ? bad < 0 : bad >= 0);
      undo.setAttribute('aria-disabled', String(!g.past.length)); // never really disabled, which would lose somebody's place
      // the other benches write here too, so these are written every time
      put($('caption'), name);
      put($('slice-says'), g.test.map((row, r) => `${r === out ? `${shows[r]} should come out` : shows[r]} on ${row.some(Boolean) ? `beats ${row.flatMap((on, t) => (on ? [t + 1] : [])).join(', ')}` : 'no beat'}`).join('. ') + `. ${name} gives ${shows[out]} on ${g.runs[g.at]!.some(b => b[shows[out]!] === 1) ? `beats ${g.runs[g.at]!.flatMap((b, t) => (b[shows[out]!] === 1 ? [t + 1] : [])).join(', ')}` : 'no beat'}.`);
      const legend = $('key');
      if (legend.dataset.of !== 'trial') { legend.dataset.of = 'trial'; legend.replaceChildren(); }
    },
  };
}
