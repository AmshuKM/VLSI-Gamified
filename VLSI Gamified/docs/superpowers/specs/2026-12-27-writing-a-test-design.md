# Writing a test: design

Status: written and built on 27 December 2026. The [lesson plan](../../lesson-plan.md) said that learners leave the Town Hall able to write a test that fails when a design is wrong, and all they did there was read tests. This is the missing half.

## What the learner meets

A gum machine gives one gum for three coins. Six of them passed their inspection, and five are broken. Nothing is mended here: the grid on the mat is **the test**, with twelve beats of what goes in, and whether gum should come out. The good machine has to pass it, and all five broken ones have to fail.

**It has failed when** the learner clicks at random until the crosses turn into ticks, or thinks that a test that passes proves that a chip works.

## The five broken machines

Each is real Verilog, run by the same simulator as the rest of the Town Hall. Each needs something of its own to give it away.

| | What's wrong | What catches it |
|---|---|---|
| 1 | Gum for two coins | Almost anything, so the first test already does |
| 2 | Never starts counting again | A second customer |
| 3 | Doesn't clear its count on a reset | A reset with a coin already in |
| 4 | Misses a coin that comes straight after another | A customer in a hurry |
| 5 | Doesn't stop giving gum | A look at what happens afterwards |

A machine says what's wrong with it only once it's caught. Any test that does the job counts. Twelve beats is as long as the first test, so a better one isn't a longer one.

**The surprise:** copy the right answers from machine 2, and machine 2 passes while the good one fails. What's right has to come from what was asked for.

## How it's built

- `src/code/trial.ts` is the bench, `src/chips/gum.ts` the job, and `src/ui/trial.ts` the grid. The mat is the Town Hall's own.
- One square of the grid takes Tab, and the arrow keys go from there, so nobody has to press Tab 36 times.

## Left out

Writing the test as code, tests made at random, and a count of how much of the design a test has stirred up.
