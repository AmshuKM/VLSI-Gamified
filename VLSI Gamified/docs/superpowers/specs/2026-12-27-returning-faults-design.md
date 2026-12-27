# Returning faults: design

Status: written and built on 27 December 2026. It's the last promise in the [lesson plan](../../lesson-plan.md) that hadn't been kept: "Later on, an earlier chip returns with a different fault. That's how learners revise." The rules are the [lighthouse's](../../../../embedded%20systems/docs/superpowers/specs/2026-12-26-returning-faults-design.md), which has the reasons for them.

## What the learner meets

After four chips are mended, the city's card says one thing more: "The new apprentice has been round, too, and the street lamp has gone wrong again." The lamp really is dark, and its label has a mark. They can open it, or press **Put mine back**.

On the mat there's the complaint, the chip and two hints. There's no walkthrough and no prediction. When it works, one card says what it was, and where the idea is needed next.

**The new apprentice** means well. Every fault is a sensible-looking improvement that went wrong.

## The rules

1. Nothing is taken away. The learner's own chip is kept, and one press puts it back.
2. Nothing waits for it. The next new chip is still the main button.
3. One at a time, and it keeps its turn.
4. It goes by what has been mended, never by the date.
5. It's said once, quietly, with no counts and no sounds.

## The ten

| | Chip | What the apprentice did | Comes after | In time for |
|---|---|---|---|---|
| 1 | Street lamp | Used green where yellow belongs | Night alarm | Tram stop lamp |
| 2 | Night alarm | A second joint to ground, in the middle of two switches in a row | Ticket machine | Fare gate |
| 3 | Ticket machine | Tidied away the tap outside the well | First wafer | The Foundry |
| 4 | First wafer | Washed off the resist before the acid | Bargain bin | Inverter |
| 5 | Shop sign | Took out a joint to ground, so by day nothing pulls | Town crier | Cloakroom |
| 6 | Tram bell | Added four gates that are no bigger than the first | Night market | Tram signal |
| 7 | Town crier | Put a small gate on the end | Station clock | Adding machine |
| 8 | Ballot counter | Added a spare, and filled it with `<=` | Post office | Town hall door |
| 9 | Cross-town line | Put all three gates at one end | Town hall door | Warehouse |
| 10 | Tower clock | Moved the middle flip-flop, so the work isn't shared out | Quay light | Ship's bell |

None of them can be mended by repeating the first fix. Two others were dropped: the turnstile, because any doors that take turns work, and the cloakroom, because its only other fault is already in its "what if?".

## How it's built

- `src/chips/again.ts` holds the ten, and makes a playable chip out of one: the same chip with another drawing and two cards.
- `waiting` in `city.ts` works out from the saved record which one, if any, has gone wrong.
- It's saved beside the first, as `lamp again`. A repair becomes what the city runs.
- The tests do just what each last hint says, and check that it works.

## Left out

Faults that come back a second time, and any at the Harbour, which has nothing after it to get ready for.
