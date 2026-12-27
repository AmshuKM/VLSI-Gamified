# The silent city

A model city worked by chips that were drawn wrong. You learn how computer chips are designed (VLSI) by drawing on them, seeing what your drawing really does, and waking the city up.

**Play it:** https://amshukm.github.io/VLSI-Gamified/

The course has seven districts, from a single switch to sending a finished chip off to be made. The [lesson plan](docs/lesson-plan.md) says what each one teaches.

- **Lantern Street:** a street lamp, a shop sign, a bakery window and a night alarm, each with its own fault, then a tram stop lamp that's yours to design. You draw strips of green, yellow, red and blue, and a real circuit is worked out from the drawing.
- **The Drawing Office:** a notice board, a ticket machine, a fare gate and a news-stand, then a library cell that can be any gate you like. Here a chip is worked out as a factory would make it, so breaking a rule does real harm.
- **The Foundry:** a first wafer, a watchmaker's switch, a rooftop wire and a bargain bin, then a whole inverter to make from bare silicon. You change a recipe of steps, and see what each one does to a slice through the wafer.
- **The Power House:** a tram bell, a town crier, a cross-town line, a night market and a telephone, then a tram signal of your own. From here on a wire takes time to fill, and every change costs energy. You size the gates, and watch a change go along the line. For the telephone, you choose which wires lie side by side.
- **The Clock Tower:** a cloakroom, a turnstile, a tower clock and a station clock, then an adding machine to speed up. Here a chip remembers, and everything has to keep to a beat. A chart shows what happens when.
- **The Town Hall:** a ballot counter, a lift, a crossroads, a post office and a gum machine, then a door to write from scratch. These chips are written in Verilog. You change the code, and every test runs again as you type. For the gum machine it's the other way round: you write the test, and it has to catch five broken machines.
- **The Harbour:** a warehouse, a quay light, a ship's bell and a customs shed, then the ship itself. Here it's a whole chip, checked one last time: where its blocks go, its power, its timing hot and cold, and the tests that catch the broken ones.

Buttons at the top go from one district to another, and nothing is locked.

Ten of the chips come back later with a new fault, one at a time, just before a job that needs the same idea. One press puts your own work back.

## Run it

It shares one install with the living house, so run these in the folder above this one. You need Node.js 22 or newer.

```
npm install
npm run city     # play it at http://localhost:5175
npm test         # check all three games
npm run build    # make the finished files in VLSI Gamified/dist/
```

A push to `main` in the VLSI-Gamified repo tests the game and puts it on its website, if everything passes. `.github/workflows/city.yml` does that.

## Find your way around

- `src/chip` knows nothing about cities or lessons. `drawing.ts` is a chip's drawing, kept as text with one letter for each square. `circuit.ts` reads a circuit out of a drawing, works out what every wire carries, and tries every case. `factory.ts` checks a drawing against the factory's rules, and says what would come out.
- `src/wafer` is the Foundry's. `wafer.ts` runs a recipe on a slice of a wafer and finds the switches and wires in what comes out, `pack.ts` scatters dust on a whole one, and `job.ts` is to a recipe what `src/game` is to a drawing.
- `src/power` is the Power House's. `line.ts` works out how long a change takes along a line of gates and what it costs, `market.ts` adds up a night at the market, and `plan.ts` holds a job that's being worked on.
- `src/clock` is the Clock Tower's. `sims.ts` holds four small simulators: a bit that fades, a row of doors, a line of work between flip-flops, and a signal from another clock. `turn.ts` holds a job that's being worked on.
- `src/code` is the Town Hall's. `verilog.ts` reads and runs a small part of Verilog, and `page.ts` holds a job that's being worked on. `trial.ts` is for the job where the learner writes the test.
- `src/dock` is the Harbour's, and the telephone's at the Power House. `sims.ts` holds five small simulators, one for each check, and `dock.ts` holds a job that's being worked on.
- `src/chips` describes each chip as data: its drawing, its pads, what it ought to do, and its story. `city.ts` lists them, and says what the card in the city shows. `again.ts` has the ones that come back.
- `src/game` holds a chip that's being drawn on. `story.ts` in it moves every story on, whichever bench it's at. `src/save` keeps progress in the browser.
- `src/scene` draws the city and the mat in 3D. `src/ui` is the card, the tools, the recipe, the labels and drawing by keyboard.
- The stage, paint, card styling, storage and sound come from the living house, in `../src`.

## Add a chip

Write one file like `src/chips/lamp.ts`, add it to `CHIPS` in `src/chips/city.ts`, and give it a place in `src/scene/cityView.ts` and a model in `src/scene/models.ts`. Any drawing that does what its `want` says counts as mended, so there's no list of right answers to keep.

`src/chips/tram.ts` shows the other kind: a design brief, where nothing is broken. `src/chips/library.ts` is a brief where the learner's own drawing decides what's right.

A chip with a `factory` gets made as well as drawn: its rules are checked, `well` says how many rows deep the well is, and `slot` how wide its strips may be. Add a `plan`, and the roads in the drawing are set beside the ones that were asked for.

A job at the Foundry has a recipe where a chip has a drawing, such as `glass resist light develop etch strip`. `src/chips/first.ts` is a good one to copy. Its `judge` looks at the finished wafer, so any recipe that gets there counts.

A job at the Power House has a line, such as `g1 g4 w w g8 v3`: a gate of size 1, one of size 4, two streets of wire, one of size 8, and three quarters of the voltage. `src/chips/bell.ts` is the simplest.

A job at the Clock Tower has pieces and a beat, such as `f g2 g4 f g4 g2 f p8`: flip-flops, pieces of work with the ticks they take, and 8 ticks from one beat to the next. `src/chips/tower.ts` shows how.

A job at the Town Hall has some Verilog and a list of tests. They're all in `src/chips/town.ts`. A test says what goes in, and checks what comes out, so any code that passes counts. `src/chips/gum.ts` is the one where the learner writes the test, for one good machine and five broken ones.

A job at the Harbour has one or more checks, such as `o042351` for the order of the blocks, `s1010010000` for the straps, `t13,1` for the beat and the delay, and `p10000001` for the tests. `src/chips/harbour.ts` has them all, and the ship is the four together. The telephone in `src/chips/phone.ts` has a check of its own, such as `w20431567` for the order of its wires.

In a drawing, `g`, `y`, `r` and `b` are the four colours. A capital has blue on top, `x` and `z` are red crossing green and yellow, and `1`, `2` and `3` are joints from blue down to green, yellow and red.

## Read more

- [Lesson plan](docs/lesson-plan.md)
- [Lantern Street design](docs/superpowers/specs/2026-12-27-lantern-street-design.md)
- [Drawing Office design](docs/superpowers/specs/2026-12-27-drawing-office-design.md)
- [Foundry design](docs/superpowers/specs/2026-12-27-foundry-design.md)
- [Power House design](docs/superpowers/specs/2026-12-27-power-house-design.md)
- [Clock Tower design](docs/superpowers/specs/2026-12-27-clock-tower-design.md)
- [Town Hall design](docs/superpowers/specs/2026-12-27-town-hall-design.md)
- [Harbour design](docs/superpowers/specs/2026-12-27-harbour-design.md)
- [Neighbours design](docs/superpowers/specs/2026-12-27-neighbours-design.md)
- [Writing a test design](docs/superpowers/specs/2026-12-27-writing-a-test-design.md)
- [Returning faults design](docs/superpowers/specs/2026-12-27-returning-faults-design.md)
- [Lantern Street build plan](docs/superpowers/plans/2026-12-27-lantern-street.md)
