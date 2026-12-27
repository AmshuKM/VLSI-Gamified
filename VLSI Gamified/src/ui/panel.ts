// The card that tells the story, with the table of every case, and everything along the top.
import type { Rect } from '../../../src/scene/camera';
import { MOST, type Zoom } from '../../../src/scene/zoom';
import { button } from '../../../src/ui/panel';
import { isLoose, isWeak, valueOf, type Level, type Row } from '../chip/circuit';
import { DISTRICTS, type CityCard } from '../chips/city';
import { shortChecks, switchesIn } from '../chips/shared';
import { masksIn } from '../chips/inverter';
import { stepIn, type Playing } from '../game/story';
import type { Turn } from '../clock/turn';
import type { Page } from '../code/page';
import type { Trial } from '../code/trial';
import type { Dock } from '../dock/dock';
import type { Plan } from '../power/plan';
import { isWhole, type Run } from '../wafer/job';
import { caseOf, onPaper, outputOf, say, stepOf, type Action, type District, type Game, type Check } from '../game/game';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

/** What the card can ask for, whichever bench it's about. */
type Shared = Extract<Action, { type: 'undo' | 'cut' | 'choose' | 'stuck' | 'again' }>;

/** Turns "a **bold** word" into <b>, never into raw HTML. */
export function rich(text: string): Node[] {
  return text.split(/(\*\*.+?\*\*)/).filter(Boolean).map(piece => {
    if (!piece.startsWith('**')) return document.createTextNode(piece);
    const el = document.createElement('b');
    el.textContent = piece.replaceAll('**', '');
    return el;
  });
}

const SHORT: Record<Level, string> = { 1: '1', 0: '0', 'weak 1': 'weak 1', 'weak 0': 'weak 0', fight: 'both at once', 'kept 1': '1, left over', 'kept 0': '0, left over', adrift: 'unknown' };
/** What the table says about a case: what the output is, and whether that's right. On a chip as it was found, only what's been tried is known. */
export function reading(g: Game, row: Row): { is: string; right: boolean | null } {
  const key = caseOf(row.inputs), values = g.tried.get(key);
  if (key === caseOf(g.inputs)) { const level = outputOf(g); return { is: SHORT[level], right: valueOf(level) === +row.want && !isWeak(level) }; }
  if (g.drawing === g.chip.drawing) {
    if (!values) return { is: '?', right: null };
    if (values.size > 1) return { is: '1 and 0', right: false };
    if (isLoose(row.level)) { const [value] = values; return { is: value === null ? SHORT.adrift : `${value}, left over`, right: value === +row.want }; }
  }
  return { is: SHORT[row.level], right: row.ok };
}

interface Can { send(a: Shared): void; leave(): void; does(button: CityCard['buttons'][number]): void; startOver(): void; setSound(on: boolean): void; zoom(times: number): void }

export function createPanel({ send, leave, does, startOver, setSound, zoom }: Can) {
  const card = $('card'), title = $('title'), body = $('body'), message = $('message'), choices = $('choices'), checks = $('checks'), cases = $('cases');
  $('stuck').addEventListener('click', () => send({ type: 'stuck' }));
  $('again').addEventListener('click', () => send({ type: 'again' }));
  $('back').addEventListener('click', leave);
  $('sound').addEventListener('click', () => setSound($('sound').classList.contains('off')));
  $('zoom-in').addEventListener('click', () => zoom(1.5));
  $('zoom-out').addEventListener('click', () => zoom(1 / 1.5));
  $('full').addEventListener('click', () => zoom(0));
  const districts = DISTRICTS.map(({ id, name }) => ({ id, b: button(name.replace('The ', ''), 'chip', () => does({ label: name, does: 'go', to: id })) }));
  $('districts').append(...districts.map(d => d.b));
  for (const id of ['start-over', 'about']) {
    const dialog = $<HTMLDialogElement>(id), [close, agree] = dialog.querySelectorAll('button');
    $(`ask-${id}`).addEventListener('click', () => dialog.showModal());
    close!.addEventListener('click', () => dialog.close());
    agree?.addEventListener('click', () => { dialog.close(); startOver(); });
  }

  let shown = '';
  /** Fills in the card, and announces it if it's new. */
  function showCard(id: string, heading: string, words: string, note: string, buttons: [label: string, act: () => void, main?: boolean][]) {
    const key = [id, heading, words, ...buttons.map(b => b[0])].join('|');
    if (key === shown) return;
    const focused = document.activeElement, was = [...choices.children].indexOf(focused!), isFirst = shown === '', hadFocus = card.contains(focused), same = title.textContent === heading;
    shown = key;
    title.textContent = heading;
    body.replaceChildren(...rich(words));
    $('note').textContent = note;
    if (!isFirst) $('announce').textContent = [heading.replace(/[^.?!]$/, '$&.'), note, body.textContent].filter(Boolean).join(' ');
    choices.replaceChildren(...buttons.map(([label, act, main]) => button(label, main ? 'choice main' : 'choice', act)));
    if (!same) card.scrollTop = 0;
    // the button they pressed has gone, so don't drop them at the top of the page
    if (hadFocus) ((same && (choices.children[was] as HTMLElement | undefined)) || title).focus({ preventScroll: true });
  }
  /** Shows what belongs in the city or on the mat, and hides the rest, from the keyboard too. */
  function showPlace(where: 'room' | 'mat' | 'wafer' | 'power' | 'clock' | 'code' | 'dock' | 'trial') {
    document.body.classList.toggle('at-mat', where !== 'room');
    for (const el of document.querySelectorAll<HTMLElement>('[data-in]')) el.hidden = !el.dataset.in!.split(' ').includes(where);
  }
  const put = (el: HTMLElement, text: string) => { if (el.textContent !== text) el.textContent = text; };
  const cell = (tag: 'td' | 'th', text: string, className = '') => { const el = document.createElement(tag); el.textContent = text; if (className) el.className = className; return el; };
  const unseen = (text: string) => { const el = document.createElement('span'); el.className = 'unseen'; el.textContent = text; return el; };

  /** Every case that the inputs can be in, what should come out, and what does. */
  function showCases(g: Game) {
    const now = caseOf(g.inputs), head = document.createElement('tr');
    const own = !!g.chip.brief?.own, paper = g.chip.onPaper ? onPaper(g).rows : null;
    head.append(...g.chip.inputs.map(i => cell('th', i.name)), ...(own ? [] : [cell('th', 'Should be')]), ...(paper ? [cell('th', 'On paper')] : []), cell('th', paper ? 'Made' : `${g.chip.output.name} is`));
    for (const th of head.children) (th as HTMLTableCellElement).scope = 'col';
    const rows = g.trial.rows.map((row, i) => {
      const tr = document.createElement('tr'), { is, right } = reading(g, row), marked = (text: string, right: boolean | null) => {
        const last = cell('td', text, right === null ? '' : right ? 'right' : 'wrong');
        if (right !== null) last.append(unseen(right ? ', right' : ', wrong'));
        return last;
      };
      // with nothing that it should be, all that can be wrong is a level that isn't a proper 1 or 0
      tr.append(...row.inputs.map(i => cell('td', String(+i))), ...(own ? [] : [cell('td', String(+row.want))]), ...(paper ? [marked(SHORT[paper[i]!.level], paper[i]!.ok)] : []), marked(is, own && right && row.ok ? null : right));
      if (caseOf(row.inputs) === now) { tr.className = 'now'; tr.cells[0]!.prepend(unseen('Now: ')); }
      return tr;
    });
    cases.classList.toggle('many', rows.length > 4);
    cases.querySelector('thead')!.replaceChildren(head);
    cases.querySelector('tbody')!.replaceChildren(...rows);
  }

  const buttonsOf = (choices: readonly { label: string; leave?: true }[] = []) => choices.map((c, index): [string, () => void] => [c.label, () => (c.leave ? leave() : send({ type: 'choose', index }))]);
  /** A list of what's right so far, which stays away if there's nothing in it. */
  function showChecks(list: Check[]) {
    const done = list.map(c => `${+c.done}${c.says}`).join();
    checks.hidden = !list.length;
    if (checks.dataset.done === done) return;
    checks.dataset.done = done;
    checks.replaceChildren(...list.map(c => {
      const item = document.createElement('li');
      item.className = c.done ? 'done' : '';
      item.append(c.says, unseen(c.done ? ': yes' : ': not yet'));
      return item;
    }));
  }

  /** The card for a job on a bench of cards. "shows" is the row of the table that's on the mat just now, if any one is. */
  function showJob<G extends Playing<G>>(g: G, id: string, says: string, shows: number) {
    const step = stepIn(g.chip, g), head = document.createElement('tr');
    showCard(`${id} ${step.id}`, say(step.title, g), say(step.body, g), '', buttonsOf(step.choices));
    showChecks(g.chip.brief?.checks(g) ?? []);
    head.append(...g.chip.heads.map(h => { const th = cell('th', h) as HTMLTableCellElement; th.scope = 'col'; return th; }));
    cases.classList.remove('many');
    cases.querySelector('thead')!.replaceChildren(head);
    cases.querySelector('tbody')!.replaceChildren(...g.rows.map((row, i) => {
      const tr = document.createElement('tr'), is = cell('td', row.is, row.right === null ? '' : row.right ? 'right' : 'wrong');
      if (row.right !== null) is.append(unseen(row.right ? ', right' : ', wrong'));
      tr.append(cell('td', row.name, 'name'), cell('td', row.want), is);
      if (row.is.length > 16) tr.className = 'long';
      if (i === shows) { tr.className = 'now'; tr.cells[0]!.prepend(unseen('On show: ')); }
      return tr;
    }));
    put(message, says);
  }

  return {
    showRun(g: Run, says: string) {
      const whole = isWhole(g);
      showPlace('wafer');
      showJob(g, g.chip.id, says, g.chip.wafer !== 'whole' && g.chip.wafer.slips ? g.landed : -1);
      for (const id of ['steps', 'masks']) $(id).parentElement!.hidden = whole;
      const masks = masksIn(g);
      put($('steps'), String(g.cards.length));
      put($('steps').previousElementSibling as HTMLElement, g.cards.length === 1 ? 'step' : 'steps');
      put($('masks'), String(masks));
      put($('masks').previousElementSibling as HTMLElement, masks === 1 ? 'mask' : 'masks');
    },
    showTrial(g: Trial, says: string) { showPlace('trial'); showJob(g, g.chip.id, says, g.at); },
    showDock(g: Dock, says: string) { showPlace('dock'); showJob(g, g.chip.id, says, -1); },
    showPage(g: Page, says: string) { showPlace('code'); showJob(g, g.chip.id, says, g.at); },
    showTurn(g: Turn, says: string) {
      showPlace('clock');
      showJob(g, g.chip.id, says, -1);
      $('beat').parentElement!.hidden = !g.beat;
      put($('beat'), String(g.beat));
    },
    showPlan(g: Plan, says: string) {
      showPlace('power');
      showJob(g, g.chip.id, says, -1);
      $('ticks').parentElement!.hidden = !g.timing;
      put($('ticks'), String(Math.round(g.timing?.ticks ?? 0)));
      put($('energy'), String(Math.round(g.timing?.energy ?? g.bill!.work + g.bill!.clocks + g.bill!.leaks)));
    },
    showRoom({ title: heading, body: words, note = '', buttons }: CityCard, district: District, says: string) {
      showPlace('room');
      showCard('room', heading, words, note, buttons.map((b, i) => [b.label, () => does(b), !i]));
      put(message, says);
      for (const { id, b } of districts) b.setAttribute('aria-pressed', String(id === district));
    },
    showMat(g: Game, says: string) {
      showPlace('mat');
      const step = stepOf(g);
      showCard(`${g.chip.id} ${step.id}`, say(step.title, g), say(step.body, g), '', [...(g.jammed ? [['Cut the power', () => send({ type: 'cut' })] as [string, () => void]] : []), ...buttonsOf(step.choices)]);
      showChecks(g.chip.brief?.checks(g) ?? (g.did.has('checked') ? shortChecks(g) : []));
      showCases(g);
      put($('heat'), g.now.hot ? 'hot' : 'cool');
      $('heat').parentElement!.classList.toggle('hot', g.now.hot);
      const many = switchesIn(g), wide = g.factory?.wide;
      $('wide').parentElement!.hidden = wide === undefined;
      put($('wide'), String(wide ?? ''));
      put($('switches'), String(many));
      put($('switches').previousElementSibling as HTMLElement, many === 1 ? 'switch' : 'switches');
      put(message, says);
    },
    showSound(on: boolean) {
      put($('sound').querySelector('span')!, on ? 'Sound on' : 'Sound off');
      $('sound').classList.toggle('off', !on);
    },
    showZoom({ by }: Zoom) {
      const zoomed = by > 1, buttons = [$('full'), $('zoom-out')], left = !zoomed && buttons.includes(document.activeElement as HTMLElement);
      document.body.classList.toggle('zoomed', zoomed);
      for (const b of buttons) b.hidden = !zoomed;
      if (left) $('zoom-in').focus(); // the button they pressed has gone
      $('zoom-in').setAttribute('aria-disabled', String(by === MOST));
    },
    focus: () => title.focus({ preventScroll: true }),

    /** The part of the window that's left for the city or the mat. */
    free(): Rect {
      const top = $('top').getBoundingClientRect().bottom, dock = $('dock').getBoundingClientRect(), shelf = $('shelf');
      const beside = dock.left > innerWidth * 0.3;
      const bottom = !shelf.hidden ? shelf.getBoundingClientRect().top : beside ? innerHeight : dock.top;
      return { x: 0, y: top, width: beside ? dock.left : innerWidth, height: Math.max(120, bottom - top) };
    },
  };
}
