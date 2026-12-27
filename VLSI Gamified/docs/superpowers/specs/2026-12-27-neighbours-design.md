# Neighbours: design

Status: written and built on 27 December 2026. The Power House left crosstalk and shielding for later, because nothing there ran side by side. This is the later.

## What the learner meets

A telephone clicks when nobody's calling, just as the clock next door ticks. Its wire isn't joined to the clock's. It only lies beside it.

There are eight tracks. Two wires should hold still, two go up on every beat, and two go down. One is joined to ground, and one track is empty. Nothing can be added: the learner presses two tracks, and they change places.

**It has failed when** the learner looks for a joint that isn't there, or shuffles the tracks without asking why one neighbour is better than another.

## What's worked out

- **A still wire** hears 30% of a change right beside it, 10% across one empty track, and 5% across two. A wire to ground, or one that's still, stops it. It may hear up to 8%.
- **A changing wire** takes 10 ticks alone. A neighbour going the other way costs 5 more, or 2 across a gap. One going the same way saves 3, or 1 across a gap. None may take longer than it would alone.

The numbers are made up, and the About page says so. What makes it better or worse is real.

## Why the limits are what they are

At first a busy wire could take 12 ticks, and then the empty track wasn't needed. At 10, only one kind of order works, and each part of it has a reason: the quiet wires together at the edge, ground beside them, the two that go up side by side, the two that go down side by side, and the gap between the pairs. That's 32 of the 40,320 orders. A test counts the kinds.

**The surprise:** swap ground and the empty track, and one of the quiet wires clicks again. Distance only makes the drag weaker.

## How it's built

It's a fifth check on the Harbour's bench, so there's no new bench: `beside` in `src/dock/sims.ts`, and the job in `src/chips/phone.ts`.

## Left out

Wires that only run together for part of the way, and wires that don't all change at the same moment.
