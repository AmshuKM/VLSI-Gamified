// The telephone: it isn't joined to anything that clicks. It lies between two wires that change, and they drag at it.
import type { Dock, DockJob } from '../dock/dock';
import { early, ending, whatIf } from './shared';

const same = (g: Dock) => g.drawing === g.chip.drawing;
export const phone: DockJob = {
  bench: 'dock', id: 'phone', district: 4, name: 'telephone',
  note: "It clicks. There's nobody there! I've answered it forty times today, and it's always just as the clock ticks next door.",
  drawing: 'w20431567', heads: ['Side by side', 'Should be', 'Is'], whatIf: ['tracks'], notice: g => (same(g) && g.sent > 0 ? ['found'] : []),
  instead: () => 'There is still a wire that suffers from its neighbours.',
  steps: [
    { id: 'watch', title: 'Nobody there', body: "Eight tracks run side by side across town. The **Phone** and the **Bank** should hold still until somebody calls. The other four change on every beat: the Clock and the Trams go **up**, while the Doors and the Lamps go **down**. Press Check it.", hints: ['The table says what the phone hears.', 'Press Check it.'], done: g => g.did.has('found') },
    {
      id: 'blame', title: 'It was never joined', body: "Look for a joint between the phone and the clock. There isn't one. But two wires side by side are like two plates with a thin gap between them: when one jumps, it **drags** at the other. The phone has a wire that jumps on both sides. What would help?", hints: ['What if the neighbour were further away?', 'What if the neighbour never moved?'],
      choices: [{ label: 'A louder phone', reply: 'Then the clicks are louder, too.' }, { label: 'A different neighbour', did: 'blamed' }, { label: 'A slower clock', reply: 'It would click less often, and just as loudly.' }], done: g => g.did.has('blamed'),
    },
    {
      id: 'mend', title: g => (same(g) ? 'Choose your neighbours' : 'Not quite'),
      body: g => (same(g) ? "Press one track, then another, and they change places. There's one **empty** track, and one wire that's joined to **ground** and never moves. And look at the busy wires: one that goes up beside one that goes down has to pull **against** it, and takes longer." : `${['None of the three lines is', 'One of the three lines is', 'Two of the three lines are'][g.rows.filter(r => r.right).length]} right. ${g.rows.find(r => !r.right)?.name.startsWith('The slowest') ? 'Somewhere, a wire going up is beside one going down.' : 'A wire that should be still has a neighbour that moves.'}`),
      hints: [g => (g.rows.find(r => !r.right)?.name.startsWith('The slowest') ? 'Put the two that go up side by side, and the two that go down. Then keep the pairs apart.' : 'The phone and the bank never disturb each other. What could stand between them and the rest?'), 'From the left: Phone, Bank, Ground, Clock, Trams, Empty, Doors, Lamps.'],
      done: g => g.word === 'works',
    },
    { id: 'works', title: 'Quiet on the line', body: "Nothing was added, and no wire got any better. You only chose who lies beside whom. The quiet ones keep each other company, ground stands guard, and wires that change the **same way** even help each other along.", hints: ['Look at how long each busy wire takes. Alone, it would be 10.', 'Try anything you like. Undo takes it back.'], choices: [{ label: 'What if ground and empty change places?', did: 'carry-on' }], done: g => g.did.has('carry-on') },
    ...whatIf<Dock>({
      body: "An empty track keeps wires apart, and so does the one that's joined to ground. Say those two change places. Is it as good?", hint: 'Distance makes the drag weaker. Does it stop it?', right: 'No, the bank hears a click again', wrong: ["Yes, it's just the same", 'No, the busy wires get slower'],
      how: 'Change them over, or let the button do it.', howHints: ['Press the track with ground, then the empty one.', 'Press Draw it for me.'], draws: 'w01723645', seen: g => g.fails.length > 0 && g.rows[2]!.right === true,
      because: "Distance only makes it weaker. A wire that's held still **stops** it, because the drag ends there. That's called **shielding**. The trouble itself is **crosstalk**: the wire that jumps is the **aggressor**, and the one that suffers is the **victim**. On a modern chip, wires are taller than they're wide, so a wire has more to do with its neighbours than with everything else put together.",
    }),
    ending('The line is quiet', 'You looked at the neighbours, and not only at the wire.', 'read the table, and look at what lies on each side of the wire that suffers', 'order of wires'),
  ],
  early: early('Nobody disturbs anybody', 'put it back as it was, and press Check it'),
};
