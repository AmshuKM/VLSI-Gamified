// Labels that sit on the mat and in the city, and the tile as something the keyboard can draw on.
import { button } from '../../../src/ui/panel';
import { isWeak, valueOf } from '../chip/circuit';
import type { Spot } from '../chip/drawing';
import { CHIPS, isAwake, waiting } from '../chips/city';
import { isDesign, outputOf, sizeFor, type ChipId, type District, type Game } from '../game/game';
import type { Save } from '../save/record';
import type { CityStage } from './app';

const setPlace = (el: HTMLElement, at: { x: number; y: number } | null) => { if (at) el.style.transform = `translate(${at.x}px, ${at.y}px) translate(-50%, -50%)`; };
const put = (el: HTMLElement, text: string) => { if (el.textContent !== text) el.textContent = text; };

/** What the thing that the chip works is doing, in words. */
export function saysOf(g: Game): string {
  const level = outputOf(g), value = valueOf(level), { name, says } = g.chip.output;
  return `${name}: ${value === null ? 'unknown' : says[value]}${isWeak(level) ? ', weakly' : ''}`;
}

export interface Pen {
  /** Uses the tool on some squares. A new stroke begins if start is true. */
  draw(spots: Spot[], start: boolean): void;
  /** Moves the cursor, and says what's there. */
  at(spot: Spot | null): void;
}
const WAYS: Record<string, Spot> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

export function createTags(stage: CityStage, press: (input: number) => void, pen: Pen) {
  const layer = document.getElementById('tags')!, tile = document.getElementById('tile')!;
  const inputs = [0, 1, 2].map(i => button('', 'pill press', () => press(i))), output = document.createElement('span'), rails = (['power', 'ground'] as const).map(is => { const el = document.createElement('span'); el.className = 'pill small rail'; el.textContent = is === 'power' ? 'power: 1' : 'ground: 0'; return { is, el }; });
  output.className = 'pill';
  layer.prepend(...inputs, output, ...rails.map(r => r.el));

  let game: Game | null = null, spot: Spot = [0, 0], drawing = false; // drawing: whether Shift is being held while moving
  tile.addEventListener('focus', () => pen.at(spot));
  tile.addEventListener('blur', () => { drawing = false; pen.at(null); });
  tile.addEventListener('keyup', e => { if (e.key === 'Shift') drawing = false; });
  tile.addEventListener('keydown', e => {
    if (!game || e.ctrlKey || e.metaKey || e.altKey) return;
    const way = WAYS[e.key], { wide, tall } = sizeFor(game.chip);
    if (e.key === ' ' || e.key === 'Enter') { if (!e.repeat) { pen.draw([spot], true); pen.at(spot); } } // and says what's there now
    else if (way) {
      const from = spot;
      spot = [Math.min(wide - 1, Math.max(0, from[0] + way[0])), Math.min(tall - 1, Math.max(0, from[1] + way[1]))];
      if (e.shiftKey) { pen.draw(drawing ? [spot] : [from, spot], !drawing); drawing = true; } else drawing = false;
      pen.at(spot);
    } else return;
    e.preventDefault();
  });

  stage.onFrame(() => {
    if (layer.hidden || !game) return;
    let edge = 0; // each keeps clear of the one before it, and of the edge of the window
    for (const [el, what] of [[inputs[0]!, 0], [inputs[1]!, 1], [inputs[2]!, 2], [output, 'output']] as const) {
      const at = el.hidden ? null : stage.mat.where(what), half = el.offsetWidth / 2;
      if (!at) continue;
      const x = Math.max(at.x, edge + half + 4);
      setPlace(el, { x, y: at.y });
      edge = x + half;
    }
    for (const { is, el } of rails) if (!el.hidden) setPlace(el, stage.mat.where(is));
    const { x, y, width, height } = stage.mat.frame();
    tile.style.cssText = `left:${x}px;top:${y}px;width:${width}px;height:${height}px`;
  });
  return {
    show(g: Game) {
      if (g.chip.id !== game?.chip.id) {
        const { wide, tall } = sizeFor(g.chip);
        spot = [Math.floor(wide / 2), Math.floor(tall / 2)];
        tile.setAttribute('aria-label', `The chip, ${wide} squares across and ${tall} down. Arrow keys move, Space uses the tool, and Shift with an arrow draws.`);
        for (const { is, el } of rails) el.hidden = !g.chip.pads.some(p => p.is === is);
      }
      game = g;
      inputs.forEach((el, i) => {
        const input = g.chip.inputs[i];
        el.hidden = !input;
        if (!input) return;
        put(el, `${input.name}: ${+g.inputs[i]!}`);
        el.setAttribute('aria-label', `${input.name}: ${+g.inputs[i]!}, ${input.says[+g.inputs[i]!]}`);
        el.classList.toggle('on', g.inputs[i]!);
      });
      put(output, saysOf(g));
      output.classList.toggle('on', valueOf(outputOf(g)) === 1);
    },
  };
}

/** Labels on the things in the city. */
export function createThings(stage: CityStage, pick: (id: ChipId) => void) {
  const layer = document.getElementById('things')!;
  const tags = CHIPS.map(c => ({ id: c.id, district: c.district, main: button(c.name[0]!.toUpperCase() + c.name.slice(1), 'pill', () => pick(c.id)), design: isDesign(c) }));
  layer.append(...tags.map(t => t.main));
  stage.onFrame(() => { if (!layer.hidden) for (const { id, main } of tags) if (!main.hidden) setPlace(main, stage.room.where(id)); });
  return {
    show(save: Save, here: District, next: ChipId | null, picked: ChipId | null) {
      const again = waiting(save);
      for (const { id, district, main, design } of tags) {
        main.hidden = district !== here;
        main.setAttribute('aria-label', `${main.textContent}, ${id === again ? 'mended, but it has gone wrong again' : isAwake(save, id) ? 'working' : design ? 'not made yet' : 'broken'}${id === next ? ', best to do next' : ''}`);
        main.setAttribute('aria-pressed', String(id === picked));
        main.classList.toggle('next', id === next);
        main.classList.toggle('again', id === again);
      }
    },
  };
}
