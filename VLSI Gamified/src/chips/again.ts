// The new apprentice means well, and likes to improve things. Now and then a chip that was mended comes back with one of their improvements in it.
import type { Chip, ChipId } from '../game/game';
import type { Step, Told } from '../game/story';
import type { SavedChip } from '../save/record';
import type { AnyChip } from './city';
import { railed } from './shared';

export interface Return {
  id: ChipId; after: ChipId; // it comes back once both of these are mended
  note: string; drawing: string; starts?: boolean[];
  hints: [nudge: string, exact: string];
  was: string; // what it was, and where the idea is needed next
}
/** In the order that they come back. Each is just before something that needs the same idea. */
export const RETURNS: Return[] = [
  {
    id: 'lamp', after: 'alarm', note: "The apprentice ran out of yellow, so they used the green. It's dark all night again, and there's a feeble sort of glow at noon.",
    drawing: `
bbbbbbbbbbb
...b.r.....
...1gxgg...
...ggxg1...
.....r.b...
bb3rrr.bbbb
...........`.trim(),
    hints: ['Everything is joined up. So when does this switch open, and when should it?', 'Pick Yellow strip, and drag over all ten squares of the green one, a row at a time.'],
    was: "Nothing was missing this time. **Green** opens for a 1 and yellow for a 0, so the lamp came on by day. And even then it was feeble, because green only passes a weak 1. The tram stop lamp needs both colours, each in its own place.",
  },
  {
    id: 'alarm', after: 'tickets', note: "They gave it a second joint to ground, to be on the safe side. Now if I leave the front door open, it hardly makes a sound, and you could warm your hands on it.",
    drawing: `
bbbbbbbbbbbbbbb
..b.r...r.b....
..2yzyyyzy2....
..yyzy2yzyy....
bb3rr.bbRbb....
....r...r.bbbbb
bbbbRbb3r.b....
..ggxgggxg1....
..1gxg1gxgg....
..b.r.b.r......
bbbbbbbbbbbbbbb`.trim(),
    hints: ['The green switches are in a row, so that both have to be open. Is there a way to ground that only goes through one?', 'Pick Rub out, and tap the seventh square of the ninth row once, to take off the joint in the middle of the green strip.'],
    was: "The extra joint was a **short cut to ground**, past one of the two switches. With the front door open, yellow pulled one way and green the other. Every road has to be the one that was meant. The fare gate has three inputs, and more roads to check.",
  },
  {
    id: 'tickets', after: 'first', note: "Somebody's been tidying. There was an odd bit of yellow at the bottom that didn't do anything, so they rubbed it out. And it's jammed on the first coin.",
    drawing: railed(17, `
...b.r...1.......
...2yzyy.........
...yyzy2.........
.....r.b.........
bb3rrr.bbbbbbbbbb
.....r.b.........
...ggxg1.........
...1gxgg.........
...b.r...........`),
    hints: ['The well is tied down. What about the silicon outside it?', 'Pick Yellow strip, and tap the tenth square of the tenth row. Then pick Joint, and tap the same square.'],
    was: "It looked as if it did nothing, and it was holding the rest of the tile still. Both sides need a **tap**: green in the well, joined to power, and yellow outside it, joined to ground. In the Foundry you'll meet wells again, and see what they're made of.",
  },
  {
    id: 'first', after: 'bargain', note: "They washed the resist off early, because it's sticky and it gets everywhere. The wafer's lovely and clean now. There's nothing on it at all!",
    drawing: 'glass resist light develop strip etch',
    hints: ['What was the resist there for, when the acid came?', 'Press Wash off, then press Later.'],
    was: "The resist has one job: to stand between the glass and the **acid**. Take it away first, and the acid eats everything. It comes off when it has done its work, and not before. The whole inverter needs that three or four times over.",
  },
  {
    id: 'sign', after: 'crier', note: "They said it had one joint too many. It comes on at dusk, just as it should. But then it stays on, all the next day.", starts: [false],
    drawing: `
bbbbbbbbbbb
...b.r.....
...2yzyy...
...yyzy2...
.....r.b...
bb3rrr.bbbb
.....r.b...
...ggxg1...
...Ggxgg...
...b.r.....
bbbbbbbbbbb`.trim(),
    hints: ['By day, what should pull the wire down to 0? Follow it to the rail.', 'Pick Joint, and tap the fourth square of the ninth row, where the blue wire comes up from the ground rail.'],
    was: "By day the green switch opened, but the strip wasn't joined to ground, so **nothing pulled**. The wire kept the charge it had. That was a nuisance here. In the Clock Tower it's how a chip remembers, until the charge leaks away.",
  },
  {
    id: 'bell', after: 'market', note: "Many hands make light work, they said, and put in four more. It's late again! They're all as small as the first one.",
    drawing: 'g1 g1 g1 g1 g1 g8',
    hints: ['What does each of the new gates make easier for the next one?', 'Press Gate 2, then press Take out. One less is just enough, and the other three can go as well.'],
    was: "A gate takes time of its own, so it has to earn its place. One that's **no bigger** than the last just hands the change on, and nothing gets easier. Your tram signal has a limit on energy too, and every extra gate spends some.",
  },
  {
    id: 'crier', after: 'station', note: "They had one little gate left over, and didn't like to waste it. So it's on the end now. And I'm back to old news.",
    drawing: 'g1 g4 g16 g64 g4',
    hints: ['Who has the whole crowd to fill now?', 'Press Gate 5, then press Take out.'],
    was: "Four gates did everything right, and the last one kept everybody waiting. A line is only as quick as its **slowest part**, and making the others better doesn't help. The adding machine has one slow part, too.",
  },
  {
    id: 'ballots', after: 'post', note: "They were worried about losing a number, so they've put in a spare to look after it. Very careful. And the 5 has gone missing again.",
    drawing: `module ballots(
  input clk, input load, input swap,
  input [3:0] a, input [3:0] b,
  output reg [3:0] left,
  output reg [3:0] right
);
  reg [3:0] spare;

  always @(posedge clk)
    if (load) begin
      left <= a;
      right <= b;
    end else if (swap) begin
      spare <= left;
      left <= right;
      right <= spare;
    end
endmodule`,
    hints: ['When does spare get its new value? And which value does right see?', 'Change the last of the three lines to right <= left;'],
    was: "With <=, nothing changes until the **end of the beat**. So right was given what spare held before, which wasn't a vote at all. In most languages you need a spare to swap two things. Here you don't, because both sides are read first. The door you write next counts in the same way.",
  },
  {
    id: 'line', after: 'door', note: "Three gates, just like yours. But they've put them all at this end, to save the walk. It gets as far as the third one in no time.",
    drawing: `g4 w g4 w g4 w g4${' w'.repeat(13)}`,
    hints: ['How long is the longest wire with nothing on the way?', 'Take out gates 2, 3 and 4. Then press Corner 4, press Add a gate, and do the same at corner 8 and at corner 12.'],
    was: "There were enough gates, and thirteen streets of wire in **one piece** after the last of them. Twice the wire is nearly four times the wait, so it's the longest stretch that counts. At the Harbour you'll be the one who says how far apart things are.",
  },
  {
    id: 'tower', after: 'quay', note: "They moved the middle one along a bit, so that it lines up with the window. It looks very smart. And at noon it struck something like nineteen.",
    drawing: 'f g2 f g4 g4 g2 f p8',
    hints: ['How much work is there on each side of the middle flip-flop?', 'Press the third card, which is the flip-flop, and press Take out. Then press the third card again, and press Add a flip-flop.'],
    was: "Two ticks of work on one side, and ten on the other. The beat has to wait for the **longest stretch**, so a flip-flop only helps if it shares the work out. The ship's bell has a long path as well, and then something worse.",
  },
];

/** What a chip that has come back is saved as, beside the first one. */
export const keptAs = (id: ChipId) => `${id} again`;
/** How it's saved when it has only just gone wrong, and nobody has looked at it yet. */
export const untouched = ({ drawing }: Return, now: number): SavedChip => ({ changed: now, drawing, did: [], step: 'mend' });

/** The same chip as the apprentice left it, with a story of two cards. */
export function returned(c: AnyChip): AnyChip {
  const { note, drawing, starts, hints: [nudge, exact], was } = RETURNS.find(r => r.id === c.id)!, asLeft = (g: Told) => g.drawing === drawing;
  const steps: Step<Told>[] = [
    {
      id: 'mend',
      title: g => (asLeft(g) ? 'What have they changed?' : 'Not quite'),
      body: g => (asLeft(g) ? `"${note}" Something here was meant to help. Anything that works will do.` : c.instead(g.word)),
      hints: [g => (asLeft(g) ? nudge : 'The table says what is still wrong.'), g => (asLeft(g) ? exact : `Press Reset to put it back as the apprentice left it. ${exact}`)],
      done: g => g.word === 'works',
    },
    {
      id: 'works', title: `The ${c.name} works again`, body: was, hints: ['Is there another way to mend it? Try one, and see.', 'Change anything you like. Reset puts it back as the apprentice left it.'],
      choices: [{ label: 'Back to the city', leave: true }, { label: 'Break it again', again: true }], done: () => false,
    },
  ];
  return { ...c, drawing, ...(starts && { starts }), steps, early: undefined, whatIf: [], notice: () => [] } as unknown as Chip; // any kind of chip, but what's been changed is the same for all of them
}
