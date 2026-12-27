// The gum machine: nothing's wrong with the drawing on the mat, because it's a test. It's so easy that machines that don't work pass it.
import type { Trial, TrialJob } from '../code/trial';
import { early, ending, whatIf } from './shared';

const machine = (reset: string, body: string, more = '') => `module gum(input clk, input reset, input coin, output reg gum);
  reg [1:0] count;${more}
  always @(posedge clk)
    if (reset) begin ${reset} end
    else begin ${body} end
endmodule`;
const CLEAR = 'count <= 0; gum <= 0;', GOOD = 'if (coin && count == 2) begin count <= 0; gum <= 1; end else begin count <= count + coin; gum <= 0; end';
/** Its row of what should come out has been copied from machine 2, and not worked out. */
const COPIED = '100000100000 011101011000 000010100000', FREE = 'Change anything you like. Undo takes it back, and Reset brings back the first test.', same = (g: Trial) => g.drawing === g.chip.drawing;
const NEXT = ['', 'Machine 1 gives gum too soon. Any test with three coins and one gum should catch it.', 'Something goes wrong after the first gum. What does the next customer do?', 'What if somebody presses reset with a coin already in?', 'Your customers are all very patient. What would one in a hurry do?', 'Look at the machine again just after the gum has come out.'];
const MEND = 'Set reset on beats 1 and 7. Set coin on beats 2, 3, 4, 6, 8 and 9. Set gum on beat 5, and nowhere else.';
export const gum: TrialJob = {
  bench: 'trial', id: 'gum', district: 6, name: 'gum machine',
  note: "All passed! I put three coins in, out came the gum, and I signed the form. Now there's a queue of people who want a word with me.",
  drawing: '100000000000 001000100010 000000000001', shows: ['reset', 'coin', 'gum'], heads: ['The machines', 'Should', 'Do they?'],
  machines: [
    { code: machine(CLEAR, GOOD), says: 'does what it should' },
    { code: machine(CLEAR, GOOD.replace('== 2', '== 1')), says: 'gives gum for two coins' },
    { code: machine(CLEAR, GOOD.replace('count <= 0; gum <= 1;', 'gum <= 1;')), says: 'never starts counting again' },
    { code: machine('gum <= 0;', GOOD), says: "doesn't clear its count on a reset" },
    { code: machine(CLEAR + ' last <= 0;', `last <= coin; ${GOOD.replaceAll('coin', '(coin && !last)').replace('last <= (coin && !last);', 'last <= coin;')}`, '\n  reg last;'), says: 'misses a coin that comes straight after another' },
    { code: machine(CLEAR, 'if (coin && count == 2) begin count <= 0; gum <= 1; end else if (coin) begin count <= count + 1; gum <= 0; end'), says: "doesn't stop giving gum" },
  ],
  instead: word => (word === 'unfair' ? "The good machine fails your test now, so it's the test that's wrong. Gum comes on the beat after the third coin." : 'Some of the broken machines still get through.'),
  whatIf: ['unfair'], notice: g => (same(g) && g.sent > 0 ? ['found'] : []),
  steps: [
    { id: 'watch', title: 'All passed', body: "Three coins should give one gum, on the beat after the third. Here are six machines: a good one, and **five that are broken**. This time you don't mend them. The grid is the **test** that they had to pass: what goes in on each beat, and whether gum should come out. Press Machine 2.", hints: ["The table says which machines pass.", 'Press Machine 2, and look at what it does.'], done: g => g.did.has('found') },
    {
      id: 'blame', title: 'Signed, and still broken', body: 'The test puts three coins in, with a rest after each. Out comes the gum, and there the test ends. Machine 1 is caught, and the other four pass. Why?', hints: ['Is anything that the test says untrue?', 'What has it never tried?'],
      choices: [{ label: 'They work, then', reply: "Ask the queue. They work for the one customer that the test tried." }, { label: 'It never tried what breaks them', did: 'blamed' }, { label: 'The test is wrong', reply: "The good machine passes it, so everything that it says is true. It just doesn't say much." }], done: g => g.did.has('blamed'),
    },
    {
      id: 'mend', title: g => (same(g) ? 'Be a difficult customer' : g.word === 'unfair' ? "That's not fair" : 'Not caught yet'),
      body: g => (same(g) ? "Write a test that the good machine passes, and all five broken ones **fail**. Press a square to change it. Be in a hurry. Come back for more. Change your mind halfway. And always say what **should** come out." : g.word === 'unfair' ? g.chip.instead(g.word) : `${g.rows.filter((r, i) => i && r.right).length} of the five are caught. A machine that's caught says what's wrong with it.`),
      hints: [g => { const free = g.catches.findIndex((beat, i) => i && beat < 0); return g.word === 'unfair' ? `Look at beat ${g.catches[0]! + 1}. Count the coins since the last gum or the last reset.` : NEXT[free] ?? ''; }, g => (same(g) ? MEND : `Press Reset to begin again. ${MEND}`)], done: g => g.word === 'works',
    },
    { id: 'works', title: 'Nobody gets past you', body: "Twelve beats, and all five are caught. The first test was just as long. The difference is that yours went looking for **trouble**: no rest between coins, a second customer, a reset at a bad moment, and a look at what happens afterwards.", hints: ['Press each machine, and see where it gives itself away.', FREE], choices: [{ label: 'What if I copy the answers?', did: 'carry-on' }], done: g => g.did.has('carry-on') },
    ...whatIf<Trial>({
      body: "Working out what should come out is a nuisance. Say you put the coins in machine 2, and **copy down** whatever it does as the right answer. What does your test say then?", hint: 'Whose idea of right is in the test now?', right: 'Machine 2 is fine, the good one fails', wrong: ['Just the same as before', 'All of them fail'],
      how: 'Copy it yourself, or let the button do it.', howHints: ['Pick machine 2, and copy the row that says what it did.', 'Press Draw it for me.'], draws: COPIED, seen: g => g.catches[2] === -1 && g.catches[0]! >= 0,
      because: "A test that copies the chip can only say that the chip does what it does. What's right has to come from **what was asked for**. The test you wrote is a **testbench**: what goes in is the **stimulus**, and what should come out is the **expected result**. Awkward moments are **corner cases**. Breaking a design on purpose, to find out if the tests notice, is **mutation testing**. On a real chip, all this checking can easily take longer than the design.",
    }),
    ending('The machines are honest', 'You asked what the test had never tried.', 'press the machines that pass, and ask what the test has never tried', 'test'),
  ],
  early: early('All five are caught', 'put the first test back, and press each machine'),
};
