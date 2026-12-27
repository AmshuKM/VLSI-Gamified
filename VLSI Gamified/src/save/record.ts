// The saved record: what it holds, how stored text is checked, and how two copies are combined. Nothing here touches the browser.
import { read } from '../chip/drawing';
import { CHIPS, fitsChip } from '../chips/city';
import { isMended, type Told } from '../game/story';

export interface SavedChip {
  changed: number; // when it last changed, so the newer of two copies wins
  mended?: string; // the latest drawing that worked, which the city runs. Nothing takes it away
  drawing: string; did: string[]; step: string; // the drawing is a recipe, for a chip that has one
}
export interface Save { version: 1; run: number; sound: boolean; chips: Record<string, SavedChip> } // run: when "Start over" was last pressed. A chip that has come back is kept beside the first, as "lamp again"

export const emptySave: Save = { version: 1, run: 0, sound: true, chips: {} };
const LONGEST = 5000; // characters in a drawing

/** Reads stored text, which could hold anything. Never throws: a chip with anything wrong is left out, and the rest are kept. */
export function parse(text: string | null): Save | 'newer' {
  let raw: unknown;
  try { raw = JSON.parse(text ?? ''); } catch { return emptySave; }
  if (!isRecord(raw)) return emptySave;
  if (typeof raw.version === 'number' && raw.version > 1) return 'newer';
  if (raw.version !== 1) return emptySave;
  const chips = Object.entries(isRecord(raw.chips) ? raw.chips : {}).flatMap(([id, c]) => { const got = readChip(id, c); return got ? [[id, got] as const] : []; });
  return { version: 1, run: isTime(raw.run) ? raw.run : 0, sound: raw.sound !== false, chips: Object.fromEntries(chips) };
}

/** Starting over beats anything from before it. Otherwise mended anywhere is mended, and each drawing comes from whichever changed last. */
export function merge(a: Save, b: Save): Save {
  if (a.run !== b.run) return a.run > b.run ? a : b;
  const chips = { ...a.chips };
  for (const [id, theirs] of Object.entries(b.chips)) {
    const ours = chips[id];
    if (!ours) { chips[id] = theirs; continue; }
    const [older, newer] = ours.changed > theirs.changed ? [theirs, ours] : [ours, theirs], mended = newer.mended ?? older.mended;
    chips[id] = { ...newer, ...(mended !== undefined && { mended }) };
  }
  return { ...b, chips };
}

/** What to keep of a game. Its chip wakes in the city the first time its drawing works. */
export function pack(g: Told, now: number, was?: SavedChip): SavedChip {
  const mended = isMended(g) ? g.drawing : was?.mended;
  return { changed: Math.max(now, (was?.changed ?? 0) + 1), drawing: g.drawing, did: [...g.did], step: g.stepId, ...(mended !== undefined && { mended }) }; // a clock can go back
}

const isRecord = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isTime = (x: unknown): x is number => Number.isSafeInteger(x) && (x as number) >= 0 && (x as number) <= 8.64e15; // the last date there is
const isWord = (x: unknown): x is string => typeof x === 'string' && x.length > 0 && x.length <= 60;

function readChip(id: string, raw: unknown): SavedChip | null {
  if (!isRecord(raw)) return null;
  const { changed, mended, drawing, did, step } = raw, chip = CHIPS.find(c => c.id === id.replace(/ again$/, ''));
  // one that this version doesn't know may be from a newer one, so it's kept as long as it makes sense
  const isDrawing = (x: unknown): x is string => typeof x === 'string' && x.length <= LONGEST && (chip ? fitsChip(chip, x) : read(x) !== null);
  if (!isTime(changed) || !isDrawing(drawing) || !isWord(step) || !Array.isArray(did) || !did.every(isWord)) return null;
  if (mended !== undefined && !isDrawing(mended)) return null;
  return { changed, drawing, did, step, ...(mended !== undefined && { mended }) };
}
