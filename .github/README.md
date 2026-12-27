# The silent city

A game that teaches how computer chips are designed (VLSI), from a single switch to a finished chip sent off to be made.

**Play it:** https://amshukm.github.io/VLSI-Gamified/

A model city is worked by chips that were drawn wrong. You open one, find out why it misbehaves, mend it, and that part of the city wakes up. Everything is worked out by a simulator, so any answer that really works counts. You don't need to know anything about electronics to start.

| District | What you work on | What you learn |
|---|---|---|
| Lantern Street | Coloured strips on a tile | Transistors and gates |
| Drawing Office | The same, made by a factory | Design rules, wells, layout |
| Foundry | A recipe of steps | How a chip is made |
| Power House | A line of gates | Delay and energy |
| Clock Tower | Pieces that keep to a beat | Memory, flip-flops, timing |
| Town Hall | Code, with tests | Verilog |
| Harbour | A whole chip | Floorplan, power, sign-off, testing |

Each district has at least four things to put right, and one of your own to design.

## Run it yourself

You need [Node.js](https://nodejs.org) 22 or newer.

```
git clone https://github.com/AmshuKM/VLSI-Gamified.git
cd VLSI-Gamified
npm install
npm run city
```

Then open http://localhost:5175. Your progress is kept in your browser. Nothing is locked, so you can start in any district.

## Read more

- [How the city is built, and how to add a chip](../VLSI%20Gamified/README.md)
- [The lesson plan](../VLSI%20Gamified/docs/lesson-plan.md)

## The other two games here

The city borrows some code from the game that came first, so all three live together:

- [The living house](https://github.com/AmshuKM/Electronics-game), about electronics. The copy here is an older one, so get it from its own repo.
- [The sleeping lighthouse](../embedded%20systems/README.md), about embedded systems. Play it with `npm run lighthouse`.
