// @vitest-environment happy-dom
import { beforeEach, expect, test } from 'vitest';
import page from '../../index.html?raw';
import { openStore } from '../../../src/save/store';
import type { Zoom } from '../../../src/scene/zoom';
import type { Spot } from '../chip/drawing';
import type { Game } from '../game/game';
import type { Turn } from '../clock/turn';
import type { Plan } from '../power/plan';
import type { Run } from '../wafer/job';
import { emptySave, merge, parse, type Save } from '../save/record';
import type { CityState } from '../scene/cityView';
import { between, createApp, type App, type CityStage } from './app';

let bench: Run, plan: Plan, turn: Turn, city: CityState, mat: Game, cursor: Spot | null, at: string, stored: string | null, refuse: boolean, moving: boolean, app: App, heard: string[], zoomed = 1, middle = 0.5, clock = 0;
const stage = {
  mat: { show(g: Game, c: Spot | null) { mat = g; cursor = c; }, showRun(run: Run) { bench = run; }, showPlan(to: Plan) { plan = to; }, showTurn(to: Turn) { turn = to; }, showPage() {}, showDock() {}, placeAt: (x: number, y: number) => (y === 0 ? x : null), columnAt: (x: number, y: number) => (y === 0 ? x : null), zoom(to: Zoom) { zoomed = to.by; middle = to.x; }, where: () => ({ x: 0, y: 0 }), frame: () => ({ x: 0, y: 0, width: 1, height: 1 }), leverAt: (x: number, y: number) => (y === -5 ? x : null), spotAt: (x: number, y: number) => { const rows = mat.drawing.split('\n'); return rows[y]?.[x] ? [x, y] : null; } }, // a square is a pixel here
  room: { show(state: CityState) { city = state; }, where: () => ({ x: 0, y: 0 }), pick: () => 'alarm' },
  get moving() { return moving; }, go(to: string) { at = to; }, frame() {}, onFrame() {},
} as unknown as CityStage;
const storage = { getItem: () => stored, setItem(_: string, to: string) { if (refuse) throw new Error('full'); stored = to; } } as unknown as Storage;
const kind = { key: 'silent-city', empty: emptySave, parse, merge };

const $ = (id: string) => document.getElementById(id)!;
const nameOf = (b: Element) => b.getAttribute('aria-label') ?? b.textContent!.trim();
const find = (name: string) => [...document.querySelectorAll('button')].find(b => !b.closest('[hidden]') && (!b.closest('dialog') || b.closest('dialog')!.open) && nameOf(b).startsWith(name));
const hit = (...names: string[]) => {
  for (const name of names) {
    const b = find(name);
    if (!b) throw new Error(`no button called ${name} on "${title()}"`);
    b.focus();
    b.click();
  }
};
const title = () => $('title').textContent, message = () => $('message').textContent, focused = () => nameOf(document.activeElement!);
const table = () => [...$('cases').querySelectorAll('tbody tr')].map(r => [...r.children].map(c => c.textContent).join('|'));
const drag = (tool: string, from: Spot, ...to: Spot[]) => { hit(tool); app.down(...from); for (const spot of to) app.move(...spot, false); app.up(); };
const key = (key: string, more: KeyboardEventInit = {}) => $('tile').dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...more }));
const load = () => {
  document.body.innerHTML = page.slice(page.indexOf('<body>') + 6, page.indexOf('</body>')).replace(/<script.*<\/script>/, '');
  heard = [];
  app = createApp(stage, { on: true, play(e) { heard.push(e); } }, openStore(storage, kind), () => ++clock);
};

const RED = 'Draw red strip', BLUE = 'Draw blue wire', GREEN = 'Draw green strip', YELLOW = 'Draw yellow strip', JOINT = 'Put in a joint', RUB = 'Rub out the top layer', LOOK = 'Look at a square';
const mendLamp = () => { hit('Street lamp', 'Open it'); drag(JOINT, [7, 3]); };
const mendSign = () => { hit('Shop sign', 'Open it'); drag(RED, [5, 8], [5, 9]); };
const block = (tool: string, x: number, y: number) => { drag(tool, [x, y], [x + 4, y]); drag(tool, [x + 4, y + 1], [x, y + 1]); };
const mendBakery = () => { hit('Bakery window', 'Open it'); block(YELLOW, 3, 2); block(GREEN, 3, 7); drag(RUB, [14, 5]); drag(BLUE, [15, 4], [15, 6]); };
const mendAlarm = () => { hit('Night alarm', 'Open it'); drag(RUB, [10, 3]); drag(RUB, [10, 3]); drag(BLUE, [10, 1], [10, 2]); drag(JOINT, [10, 2]); drag(JOINT, [6, 3]); drag(BLUE, [6, 4], [10, 4]); };
const makeTram = () => {
  hit('Tram stop lamp', 'Design it', 'Start me off'); block(YELLOW, 13, 2); block(GREEN, 13, 7); drag(RED, [15, 1], [15, 9]); drag(BLUE, [13, 1], [13, 2]);
  drag(JOINT, [13, 2]); drag(BLUE, [17, 3], [17, 7]); drag(JOINT, [17, 3]); drag(JOINT, [17, 7]); drag(BLUE, [17, 5], [20, 5]); drag(BLUE, [12, 5], [15, 5]); drag(JOINT, [15, 5]);
};

beforeEach(() => { stored = null; refuse = moving = false; load(); });

test('the first thing seen is the silent city, with one thing to open', () => {
  expect(title()).toBe('The city is silent'); expect(city).toEqual({ district: 1, next: 'lamp', awake: [], power: {} });
  expect($('shelf').hidden).toBe(true); expect(find('Undo')).toBeUndefined();
  hit('Open the street lamp');
  expect(at).toBe('mat'); expect(title()).toBe('It should come on at night'); expect(focused()).toBe('It should come on at night');
  expect(table()).toEqual(['0|1|?', 'Now: 1|0|0, right']); // nobody has tried the other case yet
});

test('the street lamp can be mended by looking and tapping', () => {
  hit('Open the street lamp', 'Daylight: 1, day'); expect(title()).toBe('Night, and still dark'); expect(table()).toEqual(['Now: 0|1|0, wrong', '1|0|0, right']);
  drag(LOOK, [6, 3], [7, 3]); expect(message()).toBe('Blue wire: 0. Under it, yellow strip: 1.');
  hit('The red strip is in the way'); expect(message()).toContain('already got past it'); expect(focused()).toBe('The red strip is in the way');
  hit('A joint between the two'); drag(JOINT, [7, 3]);
  expect(title()).toBe('And there it is'); expect(heard).toContain('lit');
  hit('Back to the city'); expect(title()).toBe('One light is on'); expect(city).toEqual({ district: 1, next: 'sign', awake: ['lamp'], power: { lamp: 1 } });
});

test("all five, and the city runs the learner's own drawings", () => {
  for (const [mend, heading] of [[mendLamp, 'That mended it. How did you know?'], [mendSign, 'That mended it. How did you know?'], [mendBakery, 'That mended it. How did you know?'], [mendAlarm, 'That mended it. How did you know?'], [makeTram, 'Somebody is waiting']] as const) {
    mend(); expect(title()).toBe(heading); hit('Back to the city');
  }
  expect(title()).toBe('Lantern Street is awake'); expect(find('Go to the Drawing Office')).toBeDefined(); hit('See the street lamp', 'Put mine back'); expect(city).toMatchObject({ next: null, power: { lamp: 1, sign: 1, bakery: 1, alarm: 0, tram: 0 } });
  heard = []; hit('Night alarm', 'Open the back door'); expect(city.power.alarm).toBe(1); expect(heard).toContain('bell'); expect(focused()).toBe('Shut the back door');
  hit('Shut the back door'); expect(city.power.alarm).toBe(0);
  hit('Tram stop lamp', 'Press a button'); expect(city.power.tram).toBe(1);
  hit('Street lamp', 'Let the sun up'); expect(city.power.lamp).toBe(0);
});

const mendTickets = () => { hit('Ticket machine', 'Open it'); drag(GREEN, [9, 1]); drag(JOINT, [9, 1]); };
test('the other part of the city can be reached at any time, and shows only its own things', () => {
  hit('Drawing Office'); expect(title()).toBe('The Drawing Office is shut'); expect(find('Street lamp')).toBeUndefined(); expect(city).toMatchObject({ district: 2, next: 'board' }); expect(find('Drawing Office')!.getAttribute('aria-pressed')).toBe('true');
  mendTickets(); hit('Back to the city'); expect(title()).toBe('One chip is mended'); expect(city).toMatchObject({ district: 2, awake: ['tickets'], power: { tickets: 0 } });
  hit('Ticket machine', 'Put a coin in'); expect(city.power.tickets).toBe(1);
  hit('Lantern Street'); expect(title()).toBe('The city is silent'); expect(find('Notice board')).toBeUndefined();
});
test('the notice board has two answers, and its rules are listed once they have been checked', () => {
  hit('Drawing Office', 'Open the notice board', 'Daylight: 1'); expect(table()[0]).toBe('Now: 0|0|1|1, right|0, wrong'); expect($('checks').hidden).toBe(true); expect($('wide').textContent).toBe('11');
  hit('Check the rules'); expect([...$('checks').children].map(c => c.textContent)).toEqual(['A clear square between neighbours: not yet', 'Red goes past every strip: not yet']);
});
test('a jammed machine takes no notice until the power is cut', () => {
  hit('Drawing Office', 'Ticket machine', 'Open it'); expect(find('Cut the power')).toBeUndefined();
  hit('Slot empty'); expect($('heat').textContent).toBe('hot'); hit('Slot empty'); expect(message()).toContain('takes no notice'); expect(title()).toBe('Nothing gets through to it');
  hit('Cut the power'); expect($('heat').textContent).toBe('cool'); expect(find('Cut the power')).toBeUndefined(); expect(focused()).toBe('What are the strips lying on?');
});
test('three inputs, and a table with nothing that it should be', () => {
  hit('Drawing Office', 'Library cell', 'Design it', 'Start me off', 'C: 0'); expect(mat.inputs).toEqual([false, false, true]); expect($('cases').querySelectorAll('th')).toHaveLength(4); expect(table()).toHaveLength(8);
});
test('zooming in never draws, and a second finger takes back what the first one did', () => {
  hit('Shop sign', 'Open it', BLUE); app.down(1, 1); expect(mat.drawing).not.toBe(mat.chip.drawing);
  app.cancel(); app.pinch({ x: 5, y: 5 }, { x: 5, y: 5 }, 2); app.move(4, 4, false); expect(mat.drawing).toBe(mat.chip.drawing); expect(zoomed).toBe(2);
  hit('Full view'); expect(zoomed).toBe(1); expect(find('Zoom out')).toBeUndefined(); expect(focused()).toBe('Zoom in');
  hit('Zoom in', 'Back to the city'); expect(zoomed).toBe(1); // and the next chip is seen whole
});
test('with Look in hand, one finger moves a mat that is zoomed in', () => {
  hit('Shop sign', 'Open it', 'Zoom in'); app.down(5, 5); app.move(4, 5, false); app.up(); expect(middle).toBeGreaterThan(0.5); expect(zoomed).toBe(1.5);
  const { drawing } = mat, was = middle; drag(BLUE, [1, 1], [1, 2]); expect(middle).toBe(was); expect(mat.drawing).not.toBe(drawing); // any other tool draws
});

test('a recipe is mended with nothing but buttons, and the city keeps it', () => {
  hit('Foundry'); expect(title()).toBe('The Foundry is cold'); hit('Open the first wafer'); expect($('tray').hidden).toBe(true); expect($('tags').hidden).toBe(true); expect($('recipe').hidden).toBe(false); expect($('steps').textContent).toBe('6');
  expect(find('Step 4: Etch, no change')!.getAttribute('aria-pressed')).toBe('false'); expect(find('Longer')).toBeUndefined();
  hit('Step 4'); expect(focused()).toBe('Step 4: Etch, no change'); expect(title()).toBe('The acid did nothing'); expect($('told').textContent).toBe('Etch: this changed nothing.'); expect($('slice-says').textContent).toContain('Lit resist');
  app.down(9, 0); app.up(); expect(message()).toBe('Lit resist, then glass, then silicon.');
  hit('The resist was still whole', 'Later'); expect(title()).toBe('Three grooves'); expect(focused()).toBe('Later'); expect(find('Step 5: Etch')!.getAttribute('aria-pressed')).toBe('true'); expect(heard).toContain('lit');
  expect(table()[0]).toBe('Grooves in the glass|3|3, right'); hit('Back to the city'); expect(title()).toBe('One recipe is right'); expect(city).toMatchObject({ district: 3, next: 'watch', awake: ['first'], power: { first: 1 } });
  load(); expect(title()).toBe('One recipe is right'); hit('First wafer', 'Open it again'); expect(bench.drawing).toBe('glass resist light develop etch strip'); hit('Back to the city', 'Lantern Street', 'Street lamp', 'Open it'); expect($('recipe').hidden).toBe(true); expect($('tray').hidden).toBe(false);
});
test("a mask's landing and a chip's size have buttons of their own", () => {
  hit('Foundry', "Watchmaker's switch", 'Open it', 'Red lands: true'); expect(find('Red lands: to the right')).toBeDefined(); expect(title()).toBe('A gap beside the red'); expect(table()[2]).toBe('On show: to the right|a switch|a gap, wrong');
  hit('Back to the city', 'Bargain bin', 'Open it'); expect(find('Undo')!.getAttribute('aria-disabled')).toBe('true'); expect(find('Red lands')).toBeUndefined(); hit('Smaller chips'); expect($('tools').textContent).toContain('Each calculator is 4 chips'); expect(title()).toContain('How did you know');
  hit('Bigger chips', 'Bigger chips'); expect(bench.cut).toBe(1);
});
test('a line is put right with nothing but buttons', () => {
  hit('Power House'); expect(title()).toBe('The Power House is worn out'); hit('Open the tram bell'); expect($('plan').hidden).toBe(false); expect($('recipe').hidden).toBe(true); expect($('tray').hidden).toBe(true); expect($('ticks').textContent).toBe('67');
  expect($('caption').textContent).toBe('Nothing sent yet'); hit('Send a change'); expect(plan.sent).toBe(1); expect($('caption').textContent).toBe('The change takes 67 ticks, past 2 gates.'); expect(find('Bigger')!.getAttribute('aria-disabled')).toBe('true');
  hit('Gate 2, size 1: takes 65 ticks'); expect(title()).toBe('Two gates, and one long wait'); hit('A bigger gate', 'Bigger', 'Bigger', 'Bigger'); expect(focused()).toBe('Bigger'); expect(title()).toBe('Before the doors shut'); expect(table()[0]).toBe('The bell rings|within 24|18 ticks, right');
  app.down(0, 0); app.up(); expect(plan.at).toBe(0); hit('Back to the city'); expect(title()).toBe('One thing is on time'); expect(city).toMatchObject({ district: 4, next: 'crier', power: { bell: 1 } });
  load(); hit('Tram bell'); expect($('body').textContent).toBe("It's running just as you set it up."); hit('Open it again'); expect(plan.drawing).toBe('g1 g8');
});
test('the market is run from the same bench, a stall at a time', () => {
  hit('Power House', 'Night market', 'Open it', 'Run the night'); expect($('caption').textContent).toBe('The battery is flat at 12:10 am.'); hit('The clocks of stalls that are shut');
  for (const stall of ['Soup', 'Fish', 'Flowers', 'Tea']) hit(stall, 'Power off when shut'); hit('Books'); expect(find('Always on')!.getAttribute('aria-pressed')).toBe('true'); hit('Clock off when shut'); expect(title()).toBe('Still open at dawn'); expect($('journey').children).toHaveLength(13);
});
test('a clock is put right with nothing but buttons', () => {
  hit('Clock Tower'); expect(title()).toBe('The Clock Tower has stopped'); hit('Open the cloakroom', 'Run it', 'Something to top it up', 'Small loop'); expect($('turn').hidden).toBe(false); expect($('plan').hidden).toBe(true); expect(title()).toBe('It remembers'); expect(focused()).toBe('Small loop, weaker than the writer'); expect($('beat').parentElement!.hidden).toBe(true);
  hit('Back to the city', 'Tower clock', 'Open it', 'Run it', 'Doing half of it', 'Piece 3: Work, takes 4 ticks', 'Add a flip-flop'); expect(title()).toBe('Twelve strikes, all of them right'); expect(turn.at).toBe(3); expect($('beat').textContent).toBe('8'); expect([...$('chart').children].filter((_, i) => !(i % 2)).map(c => c.textContent)).toEqual(['Clock', 'Goes in', 'Comes out', 'At the end']);
  expect(find('Take out')!.getAttribute('aria-disabled')).toBe('false'); app.down(0, 0); app.up(); expect(turn.at).toBe(0); expect(find('Take out')!.getAttribute('aria-disabled')).toBe('true'); hit('Back to the city'); expect(city).toMatchObject({ district: 5, next: 'turnstile', power: { coats: 1, tower: 1 } });
});
test('code is mended by typing, and what is typed is kept', () => {
  hit('Town Hall', 'Open the ballot counter'); const code = $('code') as HTMLTextAreaElement, write = (from: string, to: string) => { code.focus(); code.value = code.value.replace(from, to); code.dispatchEvent(new Event('input', { bubbles: true })); };
  expect($('page').hidden).toBe(false); expect($('turn').hidden).toBe(true); expect(code.value).toContain('left = right;'); hit('Test: They change places'); expect(title()).toBe('Where did the 5 go?'); expect($('verdict').textContent).toBe('Beat 4: right is 9, and should be 5.');
  write('left = right;', 'left <= right'); expect($('verdict').textContent).toContain('I expected ";"'); expect(document.activeElement).toBe(code); write('left <= right', 'left <= right;'); write('right = left;', 'right <= left;'); expect(title()).toContain('They change places'); expect(table()[1]).toContain('pass, right');
  hit('Back to the city'); expect(city).toMatchObject({ district: 6, power: { ballots: 1 } }); load(); hit('Ballot counter', 'Open it again'); expect(($('code') as HTMLTextAreaElement).value).toContain('right <= left;');
});
test('the last list: four checks, one on show at a time, and blocks that change places on the mat too', () => {
  hit('Harbour', 'Open the warehouse', 'Check it'); expect(title()).toBe('Old friends, far apart'); expect($('berths').hidden).toBe(true); expect($('pier').hidden).toBe(false);
  const first = $('plans').children[0]!.textContent; app.down(0, 0); expect($('told').textContent).toContain(`${first} is in hand`); app.up(); app.down(1, 0); expect($('plans').children[1]!.textContent).toBe(first); app.up(); expect(app.over(0, 0)).toBe(true); expect(app.over(0, 9)).toBe(false);
  hit('Back to the city'); [...document.querySelectorAll('button')].find(b => /^Ship(,|$)/.test(nameOf(b)))!.click(); hit('Design it'); expect($('berths').hidden).toBe(false); hit('Power: fails', 'Row 1'); expect($('plans').children[0]!.getAttribute('aria-pressed')).toBe('true'); hit('Timing: fails'); expect(focused()).toBe('Timing: fails'); expect($('sums').hidden).toBe(false);
  for (const name of ['Slower beat', 'Slower beat', 'Slower beat', 'Slower beat', 'More delay', 'More delay']) hit(name); expect(focused()).toBe('More delay'); expect(find('Timing: passes')).toBeTruthy(); expect($('found').textContent).toContain('A beat is 16 ticks');
});
test('a test is written square by square, by mouse or by keyboard', () => {
  hit('Town Hall', 'Gum machine', 'Open it', 'Machine 2'); expect(title()).toBe('Signed, and still broken'); expect($('trial').hidden).toBe(false); expect($('page').hidden).toBe(true); expect(document.querySelectorAll('.square')).toHaveLength(36); expect(document.querySelectorAll('.square[tabindex="0"]')).toHaveLength(1);
  hit('Beat 4, coin'); expect(find('Beat 4, coin')!.getAttribute('aria-pressed')).toBe('true'); expect(find('Machine 1: caught, gives gum for two coins')).toBeTruthy(); const arrow = (key: string) => document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  arrow('ArrowDown'); expect(focused()).toBe('Beat 4, gum should come out'); arrow('ArrowDown'); arrow('ArrowLeft'); arrow('ArrowUp'); arrow('ArrowUp'); arrow('ArrowUp'); expect(focused()).toBe('Beat 3, reset'); expect(document.querySelectorAll('.square[tabindex="0"]')).toHaveLength(1);
  hit('The good one'); expect($('ruling').textContent).toMatch(/^Beat \d+: the good machine /); hit('Undo'); expect($('ruling').textContent).toBe('The good machine does just what your test says.');
});
test('a mended chip comes back with a new fault, and can be mended or put back', () => {
  mendLamp(); hit('Back to the city'); mendAlarm(); hit('Back to the city'); const saved = () => parse(stored) as Save, mine = saved().chips.lamp!;
  expect($('body').textContent).toContain('the street lamp has gone wrong again'); expect(city.power.lamp).toBe(0); expect(city.awake).toContain('lamp'); hit('Drawing Office', 'See the street lamp'); expect(city.district).toBe(1); expect(title()).toBe('The street lamp has gone wrong again'); expect(focused()).toBe('The street lamp has gone wrong again'); expect(find('Street lamp, mended, but it has gone wrong again')!.classList.contains('again')).toBe(true);
  hit('Open it'); expect(title()).toBe('What have they changed?'); drag('Draw yellow strip', [3, 2], [7, 2]); expect(title()).toBe('Not quite'); hit('Back to the city'); expect(city.power.lamp).toBe(0); load(); hit('Street lamp', 'Open it'); expect(title()).toBe('Not quite'); drag('Draw yellow strip', [3, 3], [7, 3]); expect(title()).toBe('The street lamp works again'); expect(heard).toContain('lit');
  hit('Back to the city'); expect(city.power.lamp).toBe(1); expect($('body').textContent).not.toContain('apprentice'); expect(saved().chips.lamp!.drawing).toBe(mine.drawing); hit('Street lamp', "Open the apprentice's version", 'Break it again', 'Back to the city'); expect(city.power.lamp).toBe(1); // looking doesn't break it again
});
test('putting it back takes one press, and loses nothing', () => {
  mendLamp(); hit('Back to the city'); mendAlarm(); hit('Back to the city', 'See the street lamp'); const mine = (parse(stored) as Save).chips.lamp!; hit('Put mine back'); expect(title()).toBe('The street lamp works'); expect(city.power.lamp).toBe(1); expect((parse(stored) as Save).chips.lamp).toEqual(mine);
  hit('Open it again'); expect(mat.drawing).toBe(mine.drawing); expect(title()).not.toBe('What have they changed?');
});
test('one bench of cards never leaves its words on the other', () => {
  hit('Foundry', 'First wafer', 'Open it'); const says = $('caption').textContent, slice = $('slice-says').textContent; hit('Back to the city', 'Power House', 'Tram bell', 'Open it'); expect($('caption').textContent).not.toBe(says);
  hit('Back to the city', 'Foundry', 'First wafer', 'Open it'); expect($('caption').textContent).toBe(says); expect($('slice-says').textContent).toBe(slice);
});
test('a commission starts from nothing, and cards go in after the one that is picked', () => {
  hit('Foundry', 'Inverter', 'Design it', 'Print the well', 'Thin glass', 'Lay red'); expect(bench.drawing).toBe('well thin red'); hit('Step 1', 'Grow glass'); expect(bench.drawing).toBe('well glass thin red'); expect($('masks').textContent).toBe('1'); expect($('checks').children).toHaveLength(5);
});

test('taking a mended chip apart leaves it awake, and Reset touches only that chip', () => {
  mendLamp(); hit('Back to the city'); mendSign(); hit('Reset'); expect(title()).toBe('Dark, and hot');
  hit('Back to the city'); expect(city.power).toEqual({ lamp: 1, sign: 1 });
  hit('Street lamp', 'Open it again'); expect(mat.word).toBe('works');
});

test('an unfinished drawing is still there after a reload', () => {
  hit('Shop sign', 'Open it'); drag(BLUE, [1, 1], [1, 3]); const { drawing } = mat;
  load(); expect(city.awake).toEqual([]); hit('Shop sign', 'Open it'); expect(mat.drawing).toBe(drawing);
  hit('Undo'); expect(message()).toContain('nothing to undo'); // only what was drawn since it was opened
});

test('a stroke stays on the tile, joins up however fast it goes, and ends when the finger lifts', () => {
  hit('Shop sign', 'Open it', BLUE);
  app.down(9, 1); app.move(9, 4, false); app.move(50, 50, false); app.up(); app.move(1, 1, false);
  expect(mat.drawing.split('\n').map(r => r[9]).join('')).toBe('bbbbbb....b'); expect(mat.drawing.split('\n')[1]![1]).toBe('.');
  hit('Undo'); expect(mat.drawing).toBe(mat.chip.drawing);
});
test('nothing is drawn while the view is still moving', () => {
  hit('Shop sign', 'Open it', BLUE); moving = true; app.down(9, 1); app.move(9, 3, false); expect(mat.drawing).toBe(mat.chip.drawing);
});
test('a switch on the mat can be thrown by tapping it', () => { hit('Night alarm', 'Open it'); app.down(1, -5); expect(mat.inputs).toEqual([false, true]); });

test('the tile can be drawn on by keyboard alone', () => {
  hit('Shop sign', 'Open it', RED); $('tile').focus(); expect(cursor).toEqual([5, 5]); expect($('told').textContent).toBe('Row 6, square 6. Red strip: 1.');
  for (let i = 0; i < 2; i++) key('ArrowDown');
  expect($('told').textContent).toContain('A switch, red over green. Its red is 1, so it\'s letting current through.'); expect(mat.drawing).toBe(mat.chip.drawing);
  key('ArrowDown', { shiftKey: true }); key('ArrowDown', { shiftKey: true });
  expect(mat.word).toBe('works'); expect(document.activeElement).toBe($('tile'));
  hit('Undo'); expect(mat.word).toBe('fights'); // the whole run was one stroke
  $('tile').focus(); for (let i = 0; i < 40; i++) key('ArrowLeft'); expect(cursor).toEqual([0, 9]);
  key(' '); expect(mat.drawing.split('\n')[9]![0]).toBe('r'); expect($('told').textContent).toBe('Row 10, square 1. Red strip: nothing pulls it, so nobody knows.');
  $('tile').blur(); expect(cursor).toBeNull();
});

test('the chip says when it is hot', () => { hit('Shop sign', 'Open it'); expect($('heat').textContent).toBe('cool'); hit('Daylight: 1'); expect($('heat').textContent).toBe('hot'); });
test('stuck gives two hints, and never moves the story on', () => {
  hit('Open the street lamp', 'Stuck?'); const first = message(); hit('Stuck?'); expect(message()).not.toBe(first); expect(title()).toBe('It should come on at night');
});
test('the same doors are caught giving two answers', () => {
  hit('Night alarm', 'Open it', 'Front door', 'Back door', 'Back door'); expect(title()).toBe('Same doors, another answer');
  expect(table()[2]).toBe('Now: 1|0|1|0, left over, wrong');
  hit('Front door'); expect(table()[2]).toBe('1|0|1|1 and 0, wrong'); expect(heard).toContain('bell');
});

test('starting over clears every chip, and a browser that will not save says so', () => {
  mendLamp(); hit('Back to the city', 'Start over'); hit('Start over'); // the second is in the dialog
  document.querySelector<HTMLButtonElement>('#start-over button:last-child')!.click(); expect(city.awake).toEqual([]);
  refuse = true; mendLamp(); expect(message()).toContain("won't save"); hit('Back to the city'); expect(city.awake).toEqual(['lamp']);
});
test("another tab's work survives", () => {
  hit('Shop sign', 'Open it'); const other = openStore(storage, kind), was = other.load() as Save, drawing = mat.chip.drawing.replace('1gggg', '1gxgg');
  other.write({ ...was, chips: { ...was.chips, bakery: { changed: 1, drawing: `${'b'.repeat(19)}`, did: [], step: 'watch' } } }); // the wrong size, so it's dropped when it's read
  other.write({ ...emptySave, chips: { sign: { changed: 1, drawing, mended: drawing, did: [], step: 'works' } } });
  hit('Daylight'); hit('Back to the city'); expect(city.awake).toEqual(['sign']);
});

test('a line between two squares never cuts a corner', () => {
  for (const to of [[4, 3], [-2, 5], [0, 0], [3, 0]] as Spot[]) {
    const spots = between([0, 0], to); let was: Spot = [0, 0];
    for (const s of spots) { expect(Math.abs(s[0] - was[0]) + Math.abs(s[1] - was[1])).toBe(1); was = s; }
    expect(was).toEqual(to);
  }
});
