// Joins the city, the game and what's on screen. Every tap, stroke and key comes through here.
import type { Rect } from '../../../src/scene/camera';
import type { Stage } from '../../../src/scene/stage';
import { pinched, WHOLE } from '../../../src/scene/zoom';
import type { Store } from '../../../src/save/store';
import { circuitOf, settle, valueOf } from '../chip/circuit';
import type { Spot } from '../chip/drawing';
import { chip, chipsIn, cityCard, isAwake, isClock, isCode, isDock, isTrial, isJob, isPower, startsIn, suggested, waiting, type AnyChip, type CityCard } from '../chips/city';
import { describe, isMended, outputOf, play, resume, start, sizeFor, type Action, type ChipId, type District, type Game, type GameEvent } from '../game/game';
import { emptySave, merge, pack, type Save } from '../save/record';
import type { CityView } from '../scene/cityView';
import { brightness } from '../scene/models';
import type { BenchView } from '../scene/bench';
import { playRun, resumeRun, startRun, type Run, type RunAction } from '../wafer/job';
import { playPlan, resumePlan, startPlan, type Plan, type PlanAction } from '../power/plan';
import { playTurn, resumeTurn, startTurn, type Turn, type TurnAction } from '../clock/turn';
import { keptAs, RETURNS, returned, untouched } from '../chips/again';
import { playPage, resumePage, startPage, type Page, type PageAction } from '../code/page';
import { playDock, resumeDock, startDock, type Dock, type DockAction } from '../dock/dock';
import { createPage } from './page';
import { playTrial, resumeTrial, startTrial, type Trial, type TrialAction } from '../code/trial';
import { createPier } from './pier';
import { createTrial } from './trial';
import { createPanel } from './panel';
import { createPlan } from './plan';
import { createRecipe } from './recipe';
import { createTags, createThings } from './tags';
import { createTray } from './tray';
import { createTurn } from './turn';

export type CityStage = Stage<BenchView, CityView, ChipId>;
export type SoundName = GameEvent | 'bell';
interface Point { x: number; y: number }
export interface App {
  down(x: number, y: number): void;
  /** The pointer has moved. A mouse shows which square it's over, even when it isn't drawing. */
  move(x: number, y: number, isMouse: boolean): void;
  up(): void;
  /** A second finger has landed, so the first one wasn't drawing after all. */
  cancel(): void;
  /** Two fingers, or the wheel: what was at one place in the window goes to another, this many times bigger. */
  pinch(at: Point, to: Point, times: number): void;
  click(x: number, y: number): void;
  /** Whether there's something to tap here. */
  over(x: number, y: number): boolean;
  free(): Rect;
}

const WONT_SAVE = "This browser won't save your progress, so it will be gone when you close the page.";
const STARTED_OVER = 'The city was started over in another tab, so this is back to how you first found it.';
const DAWN = [0, 0.08, 0.16, 0.24, 0.32, 0.38]; // how light it is, for each chip that's awake until they all are: halfway there is a muddy colour

type Open = Game | Run | Plan | Turn | Page | Dock | Trial;
const isRun = (g: Open): g is Run => 'cards' in g, isPlan = (g: Open): g is Plan => 'places' in g, isTurn = (g: Open): g is Turn => 'pieces' in g, isTest = (g: Open): g is Trial => 'catches' in g, isPage = (g: Open): g is Page => 'faults' in g, isShore = (g: Open): g is Dock => 'fails' in g;
/** Whether it's a chip on a tile, which can be drawn on. */
const isGame = (g: Open): g is Game => !isRun(g) && !isPlan(g) && !isTurn(g) && !isPage(g) && !isShore(g) && !isTest(g);
function begin(c: AnyChip, was?: { drawing: string; did: string[]; step: string }): Open {
  if (isTrial(c)) return was ? resumeTrial(c, was) : startTrial(c);
  if (isDock(c)) return was ? resumeDock(c, was) : startDock(c);
  if (isCode(c)) return was ? resumePage(c, was) : startPage(c);
  if (isClock(c)) return was ? resumeTurn(c, was) : startTurn(c);
  if (isPower(c)) return was ? resumePlan(c, was) : startPlan(c);
  if (isJob(c)) return was ? resumeRun(c, was) : startRun(c);
  return was ? resume(c, was) : start(c);
}

/** The squares between two, one step at a time and never cornerwise, so that a quick stroke leaves no gaps. */
export function between([ax, ay]: Spot, [bx, by]: Spot): Spot[] {
  const spots: Spot[] = [], wide = Math.abs(bx - ax), tall = Math.abs(by - ay), sx = Math.sign(bx - ax), sy = Math.sign(by - ay);
  for (let x = 0, y = 0; x < wide || y < tall;) {
    if ((x + 0.5) * tall < (y + 0.5) * wide) x++; else y++;
    spots.push([ax + x * sx, ay + y * sy]);
  }
  return spots;
}

export function createApp(stage: CityStage, sound: { on: boolean; play(e: SoundName): void }, store: Store<Save>, now: () => number = Date.now): App {
  const stored = store.load();
  let save: Save = stored === 'newer' ? emptySave : stored;
  let open: Open | null = null; // what's on the mat, or null in the city
  let openAs = ''; // what that's saved as, which isn't its own name if the apprentice has been at it
  let district = startsIn(save), zoom = WHOLE; // which part of the city is showing, and how close the mat is
  let picked: ChipId | null = null, said: string | null = null, warning = '', warned = false;
  let finger: Point | null = null; // where the pointer was a moment ago, while it's down
  let last: Spot | null = null, cursor: Spot | null = null; // where the pointer's stroke has got to, and the square that's marked
  const visiting = new Set<ChipId>(); // the ones whose inputs have been changed for a while, in the city
  sound.on = save.sound;

  /** Stores the record, picking up anything another tab has done meanwhile. */
  function keep(next: Save) {
    const again = waiting(next);
    if (again && !next.chips[keptAs(again)]) next = { ...next, chips: { ...next.chips, [keptAs(again)]: untouched(RETURNS.find(r => r.id === again)!, now()) } }; // so that no other can take its turn
    const result = store.write(next);
    save = result === 'failed' ? next : result;
    if (open && save.run !== next.run) { // what's on this mat belongs to a city that has been cleared
      openAs = open.chip.id;
      open = begin(chip(open.chip.id));
      said = STARTED_OVER;
    }
    if (result === 'failed' && !warned) { warned = true; warning = WONT_SAVE; }
  }
  /** Another tab may have moved things on since this one last looked. */
  function refresh() {
    const latest = store.load();
    if (latest !== 'newer') save = merge(latest, save);
  }

  function send(action: Action | RunAction | PlanAction | TurnAction | PageAction | DockAction | TrialAction) {
    if (!open) return;
    const was = open, game = open = isRun(open) ? playRun(open, action as RunAction) : isPlan(open) ? playPlan(open, action as PlanAction) : isTurn(open) ? playTurn(open, action as TurnAction) : isPage(open) ? playPage(open, action as PageAction) : isShore(open) ? playDock(open, action as DockAction) : isTest(open) ? playTrial(open, action as TrialAction) : play(open, action as Action), { id } = game.chip;
    said = null;
    if (game.drawing !== was.drawing || game.stepId !== was.stepId || game.did.size !== was.did.size) {
      warning = '';
      const chips = { ...save.chips, [openAs]: pack(game, now(), save.chips[openAs]) }, own = save.chips[id];
      if (openAs !== id && own && isMended(game)) chips[id] = { ...own, mended: game.drawing, changed: Math.max(now(), own.changed + 1) }; // the city runs whatever worked last
      keep({ ...save, chips });
    }
    if (game.event) sound.play(game.event);
    if (id === 'alarm' && game !== was && isGame(game) && isGame(was) && valueOf(outputOf(game)) === 1 && valueOf(outputOf(was)) !== 1) sound.play('bell');
    show();
  }
  function mark(spot: Spot | null) {
    if (cursor?.[0] === spot?.[0] && cursor?.[1] === spot?.[1]) return;
    cursor = spot;
    if (open && isGame(open)) stage.mat.show(open, cursor);
  }
  const middle = ({ x, y, width, height }: Rect): Point => ({ x: x + width / 2, y: y + height / 2 });
  function setZoom(to: typeof WHOLE) {
    zoom = to;
    stage.mat.zoom(zoom);
    panel.showZoom(zoom);
  }
  /** Brings a square into view, for somebody drawing by keyboard on a mat that's zoomed in. */
  function reveal([x, y]: Spot) {
    if (!open || !isGame(open) || zoom.by === 1) return;
    const { wide, tall } = sizeFor(open.chip), tile = stage.mat.frame(), seen = panel.free(), at = { x: tile.x + ((x + 0.5) / wide) * tile.width, y: tile.y + ((y + 0.5) / tall) * tile.height };
    if (at.x < seen.x || at.x > seen.x + seen.width || at.y < seen.y || at.y > seen.y + seen.height) setZoom(pinched(zoom, seen, at, middle(seen), 1));
  }

  /** Puts a chip on the mat: the learner's own, or as the apprentice left it. */
  function enter(id: ChipId, as: string = id) {
    refresh();
    openAs = as;
    open = begin(as === id ? chip(id) : returned(chip(id)), save.chips[as]);
    move('mat', id);
  }
  function leave() {
    const id = open?.chip.id;
    open = null;
    picked = null;
    move('room', id);
  }
  function move(to: 'room' | 'mat', by?: ChipId) {
    said = null;
    warning = '';
    last = cursor = null;
    setZoom(WHOLE);
    stage.go(to, by);
    document.body.classList.toggle('moving', stage.moving); // labels wait until they have something to sit on
    sound.play('place');
    show();
    panel.focus();
  }

  function pick(id: ChipId) {
    picked = id;
    warning = '';
    show();
  }
  function does({ does: what, to }: CityCard['buttons'][number]) {
    if (what === 'go') {
      district = to as District;
      picked = null;
      sound.play('press');
      return show();
    }
    const id = to as ChipId;
    if (what === 'open') return enter(id);
    if (what === 'open again') return enter(id, keptAs(id));
    if (what === 'see') {
      district = chip(id).district;
      sound.play('press');
      pick(id);
      return panel.focus();
    }
    if (what === 'put back') {
      refresh();
      const mended = save.chips[id]?.mended, theirs = save.chips[keptAs(id)] ?? untouched(RETURNS.find(r => r.id === id)!, now());
      if (mended !== undefined) keep({ ...save, chips: { ...save.chips, [keptAs(id)]: { ...theirs, mended, changed: Math.max(now(), theirs.changed + 1) } } });
      sound.play('lit');
      show();
      return panel.focus();
    }
    if (!visiting.delete(id)) visiting.add(id);
    sound.play('press');
    if (id === 'alarm' && worked(id)! > 0) sound.play('bell');
    show();
  }
  function startOver() {
    warning = '';
    keep({ ...emptySave, sound: save.sound, run: Math.max(now(), save.run + 1) });
    picked = null;
    district = 1;
    visiting.clear();
    show();
    panel.focus();
  }
  function setSound(on: boolean) {
    sound.on = on;
    keep({ ...save, sound: on });
    show();
  }

  /** How brightly the learner's own drawing works its thing in the city, or undefined if it's still broken. */
  function worked(id: ChipId): number | undefined {
    const mended = save.chips[id]?.mended, it = chip(id), again = waiting(save) === id;
    if (mended === undefined) return undefined;
    if (isJob(it) || isPower(it) || isClock(it) || isCode(it) || isDock(it) || isTrial(it)) return again ? 0 : 1;
    const { pads, usually, visit } = it;
    const circuit = circuitOf(again ? RETURNS.find(r => r.id === id)!.drawing : mended, pads), before = settle(circuit, usually);
    return brightness(outputOf({ circuit, now: visiting.has(id) ? settle(circuit, visit.inputs, before) : before })); // a wire that nothing pulls keeps what it had
  }

  const panel = createPanel({ send, leave, does, startOver, setSound, zoom(times) { const free = panel.free(); setZoom(times ? pinched(zoom, free, middle(free), middle(free), times) : WHOLE); } }), tray = createTray(send), recipe = createRecipe(send), plan = createPlan(send), turn = createTurn(send), page = createPage(send), pier = createPier(send), trial = createTrial(send), told = document.getElementById('told')!;
  const tags = createTags(stage, index => send({ type: 'input', index }), {
    draw: (spots, begins) => send({ type: 'draw', spots, start: begins }),
    at(spot) {
      mark(spot);
      if (spot) reveal(spot);
      if (spot && open && isGame(open)) told.textContent = `Row ${spot[1] + 1}, square ${spot[0] + 1}. ${describe(open, spot)}`;
    },
  });
  const things = createThings(stage, pick);
  function show() {
    const awake = chipsIn(district).map(c => c.id).filter(id => isAwake(save, id)), next = suggested(save, district);
    const says = open ? [said ?? open.say, warning].filter(Boolean).join(' ') : warning;
    if (open && isRun(open)) {
      stage.mat.showRun(open);
      panel.showRun(open, says);
      recipe.show(open); // once it's on show, or it couldn't bring the picked card into view
    } else if (open && isPlan(open)) {
      stage.mat.showPlan(open);
      panel.showPlan(open, says);
      plan.show(open);
    } else if (open && isTurn(open)) {
      stage.mat.showTurn(open);
      panel.showTurn(open, says);
      turn.show(open);
    } else if (open && isPage(open)) {
      stage.mat.showPage(open);
      panel.showPage(open, says);
      page.show(open);
    } else if (open && isShore(open)) {
      stage.mat.showDock(open);
      panel.showDock(open, says);
      pier.show(open);
    } else if (open && isTest(open)) {
      stage.mat.showPage(open);
      panel.showTrial(open, says);
      trial.show(open);
    } else if (open) {
      stage.mat.show(open, cursor);
      tray.show(open);
      tags.show(open);
      panel.showMat(open, says);
    } else panel.showRoom(cityCard(save, district, picked, visiting), district, says);
    stage.room.show({ district, next, awake, power: Object.fromEntries(awake.map(id => [id, worked(id)!])) });
    things.show(save, district, next, picked);
    panel.showSound(sound.on);
    document.documentElement.style.setProperty('--warmth', String(open ? +isMended(open) : next ? DAWN[awake.length] : 1));
  }
  show();

  return {
    down(x, y) {
      if (stage.moving || !open) return;
      finger = { x, y };
      if (isRun(open)) {
        const column = stage.mat.columnAt(x, y);
        if (column !== null) send({ type: 'tap', x: column });
        return;
      }
      if (!isGame(open)) {
        const at = stage.mat.placeAt(x, y);
        if (at !== null) send({ type: 'pick', at });
        return;
      }
      const spot = stage.mat.spotAt(x, y);
      if (spot) {
        last = spot;
        mark(spot);
        return send({ type: 'draw', spots: [spot], start: true });
      }
      const index = stage.mat.leverAt(x, y);
      if (index !== null) send({ type: 'input', index });
    },
    move(x, y, isMouse) {
      if (stage.moving || !open) return;
      if (finger && zoom.by > 1 && (!isGame(open) || open.tool === 'look')) { // looking only takes a tap, so a drag moves the mat, for anybody who can't use two fingers
        setZoom(pinched(zoom, panel.free(), finger, { x, y }, 1));
        finger = { x, y };
        return;
      }
      if (!isGame(open) || (!last && !isMouse)) return;
      const spot = stage.mat.spotAt(x, y);
      if (last && spot && (spot[0] !== last[0] || spot[1] !== last[1])) {
        const spots = between(last, spot);
        last = spot;
        send({ type: 'draw', spots, start: false });
      }
      mark(spot);
    },
    up() { last = finger = null; },
    cancel() {
      if (last && open && isGame(open) && open.marked) send({ type: 'undo' });
      last = finger = null;
      mark(null);
    },
    pinch(at, to, times) { if (open && !stage.moving) setZoom(pinched(zoom, panel.free(), at, to, times)); },
    click(x, y) {
      if (stage.moving || open) return;
      const id = stage.room.pick(x, y);
      if (id) pick(id);
    },
    over: (x, y) => !stage.moving && (open ? (isRun(open) ? stage.mat.columnAt(x, y) !== null : !isGame(open) ? stage.mat.placeAt(x, y) !== null : stage.mat.spotAt(x, y) !== null || stage.mat.leverAt(x, y) !== null) : stage.room.pick(x, y) !== null),
    free: panel.free,
  };
}
