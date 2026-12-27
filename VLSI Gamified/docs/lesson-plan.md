# The silent city: lesson plan

Status: written 27 December 2026. The owner asked for the plan first and the building straight after, so the theme, the lessons and their order are the builder's proposal. What has been built is at the end.

**Who it's for.** A curious adult who has never seen the inside of a chip. The [living house](../../docs/course-map.md) and the [sleeping lighthouse](../../embedded%20systems/docs/course-map.md) help, but neither is needed.

**Where they end up.** They can say how a chip works from a single switch to a finished design, find out why one is misbehaving, and take a small design of their own through every check to something that could really be made.

**Shape.** 7 districts, 29 broken chips, one broken test, and 7 commissions. A commission is a design brief with no single right answer.

**The place.** A model city where everything has gone quiet. Seen from above, a chip looks like a city: strips for streets, blocks for buildings, power stations at the edge. So each lesson is about a building whose chip was drawn wrong. Mend it, and that part of the city lights up.

## How a chip works, as a lesson

1. **Complaint.** Somebody in the city says what's wrong, in plain words.
2. **Open it.** The chip sits on the mat, big enough to draw on.
3. **Look.** The learner tries its inputs and follows the 1s and 0s through it.
4. **Mend it.** They change the drawing, the recipe, the line or the code. Any change that makes it work counts.
5. **What if?** They predict what a change will do, then try it.

Every reading comes from a simulator, never from a script. Nothing is locked, "Stuck?" never counts, and there are no streaks.

## The seven benches

A chip is made of different things at different heights, so the learner's tools change as they climb.

| Bench | What's on the mat | What the learner changes | Used in |
|---|---|---|---|
| **Drawing** | Strips of green, yellow, red and blue on a tile of silicon | The strips themselves, square by square | Districts 1 and 2 |
| **Recipe** | A slice through a wafer, layer by layer | The list of steps that makes it | District 3 |
| **Line** | Gates in a row, joined by wires with a length | How big they are, how many, and the voltage | District 4 |
| **Clock** | Pieces in a row, keeping to a beat, with a chart of what happens when | The pieces, where the flip-flops go, and the beat | District 5 |
| **Verilog** | A block with inputs, outputs and a clock | The code | District 6 |
| **Test** | Six machines, five of them broken | What goes in on each beat, and what should come out | 6.5 |
| **Whole chip** | Blocks, power, timing or tests, one at a time | Where the blocks go, wide straps, the beat and the delay, and which tests to run | District 7, and the order of wires in 4.5 |

The four colours aren't decoration. They're the usual ones in textbook drawings of chips, so what's learned here can be read elsewhere.

---

## District 1. Lantern Street: switches

*What a chip is made of, and how switches become decisions.* Bench: drawing.

| | Chip | What's wrong | New ideas | Builds on |
|---|---|---|---|---|
| 1.1 | Street lamp | Never comes on | Layers, joints, a strip that's a switch, 1 and 0 | |
| 1.2 | Shop sign | Never comes on, and its chip gets hot at night | The other kind of switch, the inverter, two switches fighting | 1.1 |
| 1.3 | Bakery window | Dim when open, never quite dark when shut | Weak and strong levels, which switch goes where, gates that restore | 1.2 |
| 1.4 | Night alarm | Sometimes rings, sometimes doesn't, for the same doors | NAND, in a row or side by side, wires left adrift | 1.2, 1.3 |

**Commission:** a lamp for the tram stop that lights when either of two buttons is pressed. A blank tile, and every rule so far.

**1.1 Street lamp**
- *Afterwards they can* read a chip drawing: blue is wire, yellow and red make a switch, and layers pass over each other unless there's a joint.
- *The fault:* the blue wire lies on top of the yellow strip with no joint between them.
- *Finding it:* set daylight to 0, then look at each square from the power rail on. The strip carries a 1, and the wire on top of it carries nothing.
- *What if* the red strip is rubbed out where it crosses the yellow? The lamp stays on all day: with nothing to stop it, a strip is only a road.
- *Wrong idea it heads off:* "things that cross are joined."
- *Its real names:* metal 1, polysilicon, p-diffusion, contact, pMOS transistor.

**1.2 Shop sign**
- *Afterwards they can* explain an inverter, and why it uses almost no current when it isn't changing.
- *The fault:* the red strip stops one square short, so the green strip is a road to ground that never shuts.
- *Finding it:* by day all is well. At night the yellow switch pulls the output up while the green road drags it down, and the current pours straight through.
- *What if* the green strip is cut off from ground? At dawn the sign stays lit: nothing pulls its wire down, so it keeps what it had.
- *Wrong idea it heads off:* "off is the same as 0."
- *Its real names:* n-diffusion, nMOS transistor, CMOS inverter, contention.

**1.3 Bakery window**
- *Afterwards they can* say why yellow goes on top and green at the bottom, and why simple gates always say the opposite.
- *The fault:* the first pair of switches has its colours the wrong way round. Green passes a poor 1, and yellow a poor 0.
- *Mending it:* swap the colours, which makes it strong but backwards, then pass it through a spare inverter that's already on the tile.
- *What if* a weak level goes into a good inverter? A strong one comes out. This is why millions of gates can follow each other.
- *Wrong idea it heads off:* "a switch passes whatever you give it."
- *Its real names:* threshold voltage, degraded levels, restoring logic, buffer.

**1.4 Night alarm**
- *Afterwards they can* build a two-input gate from its rule, and check that some path always pulls.
- *The fault:* its two yellow switches are in a row, so when one door is open and one is shut, nothing pulls at all.
- *Finding it:* the same doors give different answers, depending on what came before.
- *What if* the whole gate is turned upside down? It rings only when both doors are open: a NOR.
- *Wrong idea it heads off:* "if it gave the right answer once, it's right."
- *Its real names:* NAND, NOR, series and parallel networks, duality, floating node, dynamic charge.

---

## District 2. The Drawing Office: a drawing that can be made

*A drawing that works on paper can still be impossible to make.* Bench: drawing, with a rule checker and the plan it should match.

| | Chip | What's wrong | New ideas | Builds on |
|---|---|---|---|---|
| 2.1 | Notice board | Right on paper, dead when it's made | Design rules: width, spacing, overlap | 1.4 |
| 2.2 | Ticket machine | Jams, gets hot, and only a power cut frees it | Wells, taps, latch-up | 1.2, 2.1 |
| 2.3 | Fare gate | Lets some people through free | Gates with several inputs in one, checking a drawing against its plan | 1.4 |
| 2.4 | News-stand | Right, but too wide for its slot | Sharing strips, a path through every switch, cells of one height | 2.1, 2.3 |

**Commission:** a cell for the city's library: a rule of the learner's own, at the standard height, with every check clean.

**2.1 Notice board.** *Afterwards they can* read a design rule and say what goes wrong in the factory without it. *Fault:* two blue wires that meet at a corner, and a red strip that ends flush with the edge of the green. *What if* it's all drawn with wider gaps? It works just the same, and only costs more silicon. *Real names:* DRC, minimum width and spacing, gate extension, contact enclosure.

**2.2 Ticket machine.** *Afterwards they can* say what the silicon under the strips is doing, and why it has to be tied down. *Fault:* the well under the yellow strips isn't joined to power. *What if* one tap is put far away? It can still jam, because distance is resistance. *Real names:* n-well, body, well and substrate taps, latch-up, guard ring.

**2.3 Fare gate.** *Afterwards they can* turn a rule such as "not (A and B, or C)" into one gate. *Fault:* two red strips have been swapped, so the drawing makes a different gate from the plan. *What if* only the green side is changed? Both sides pull at once, because they're one rule written twice. *Real names:* AOI gate, pull-up and pull-down networks, De Morgan, LVS.

**2.4 News-stand.** *Afterwards they can* fit a gate into less space by letting neighbours share a strip. *Fault:* the third switch has strips of its own, so it's two squares too wide. *What if* the same unbroken strip has its inputs in another order? It makes another gate, because the right one can't be drawn in that order without a break. *Real names:* standard cell, cell height, pitch, Euler path, diffusion sharing.

---

## District 3. The Foundry: how it's made

*A chip is printed, layer by layer, with light.* Bench: recipe.

| | Chip | What's wrong | New ideas | Builds on |
|---|---|---|---|---|
| 3.1 | First wafer | Comes out blank | Light, resist, developing, etching | 2.1 |
| 3.2 | Watchmaker's switch | Fails whenever a mask slips | Growing oxide, doping, a gate that lines itself up | 3.1 |
| 3.3 | Rooftop wires | Break wherever they climb a step | Insulating, polishing flat, joints between floors of wire | 3.1, 3.2 |
| 3.4 | Bargain bin | Nine in ten are thrown away | Defects, yield, chip size | 3.3 |

**Commission:** an inverter from a bare wafer, in as few masks as the learner can manage.

**3.1 First wafer.** *Afterwards they can* order the steps that copy a pattern onto silicon. *Fault:* the etch comes before the resist is developed. *What if* the light is left on for too long? The lines come out the wrong width. *Real names:* photolithography, photoresist, mask, develop, etch.

**3.2 Watchmaker's switch.** *Afterwards they can* say why the red strip goes down before the doping. *Fault:* the ends are doped first, so the gate has to land exactly between them. *What if* the thin glass is left out? The red touches the silicon, and there's no switch at all. *Real names:* gate oxide, ion implantation, self-aligned gate, annealing.

**3.3 Rooftop wires.** *Afterwards they can* explain why wafers are polished between layers. *Fault:* metal laid over bumps, with no polishing. *What if* it's polished for too long? It grinds through to the red strips, and the wire touches them. *Real names:* interlayer dielectric, CMP, contact, via, step coverage.

**3.4 Bargain bin.** *Afterwards they can* work out roughly how many good chips a wafer gives, and what makes it better. *Fault:* one enormous chip, so almost every speck of dust hits one. *Mending it:* cut it into four, and far more of the wafer survives. *What if* it's cut into 64? Hardly any are spoilt, but the saw takes most of the wafer, and it makes fewer calculators. *Real names:* defect density, yield, die, chiplets.

---

## District 4. The Power House: fast and cool

*Right isn't enough. It has to be right in time, and not melt.* Bench: line.

| | Chip | What's wrong | New ideas | Builds on |
|---|---|---|---|---|
| 4.1 | Tram bell | Rings after the tram has gone | Wires that fill and empty, resistance, size | 1.2 |
| 4.2 | Town crier | One small gate shouting to hundreds of listeners | Load, growing step by step, the effort of a path | 4.1 |
| 4.3 | Cross-town line | Twice as long takes four times the time | Wire delay, repeaters | 4.1, 4.2 |
| 4.4 | Night market | Flattens its battery by midnight | Energy per change, voltage, leakage, switching things off | 3.4, 4.1 |
| 4.5 | Telephone | It clicks when nobody's calling | Wires that disturb each other | 4.3 |

**Commission:** a tram signal that meets a time limit on an energy allowance.

**4.1 Tram bell.** *Afterwards they can* estimate a gate's delay from what it drives. *Fault:* the smallest gate drives a very large one. *What if* the gate is made as big as it goes? As late as ever, because now it's too much for the one before to fill. *Real names:* RC delay, drive strength, W/L, parasitic capacitance, fan-out.

**4.2 Town crier.** *Afterwards they can* choose how many stages to use and how much each should grow. *Fault:* one leap from size 1 to size 256. *What if* there are eight stages? Slower than four: each stage costs something. *Real names:* logical effort, electrical effort, stage effort of about 4, buffer chain, FO4.

**4.3 Cross-town line.** *Afterwards they can* say when a wire, not a gate, sets the speed. *Fault:* one long unbroken wire. *What if* there's a repeater on every corner? As slow as with none. *Real names:* Elmore delay, sheet resistance, repeater.

**4.4 Night market.** *Afterwards they can* say where a chip's power goes and pick what to cut. *Fault:* stalls that are shut still have their clocks running. *What if* the voltage is halved? A quarter of the energy for each change, and much slower. *Real names:* dynamic power, activity factor, clock gating, leakage, power gating, voltage scaling.

**4.5 Telephone.** *Afterwards they can* say why a wire that isn't joined to anything can still hear its neighbour, and what to put between them. *Fault:* a quiet wire lies between two that change. *What if* the empty track and the one to ground change places? Distance makes it weaker, and ground stops it. *Real names:* crosstalk, aggressor and victim, shielding, spacing.

---

## District 5. The Clock Tower: remembering, and keeping time

*A loop that remembers, and a beat that keeps millions of gates in step.* Bench: clock.

| | Chip | What's wrong | New ideas | Builds on |
|---|---|---|---|---|
| 5.1 | Cloakroom | Forgets which coat is whose | Loops that hold, latches, memory cells | 1.4, 4.1 |
| 5.2 | Turnstile | One push lets three people through | See-through latches, edges, flip-flops | 5.1 |
| 5.3 | Tower clock | Wrong at noon, but only when it's hurried | The slowest path, setup, splitting work into stages | 4.2, 5.2 |
| 5.4 | Station clock | Disagrees with the tower now and then, for no reason anybody can find | Crossing between clocks, metastability | 5.2, 5.3 |

**Commission:** an adding machine that keeps up with the clock.

**5.1 Cloakroom.** *Afterwards they can* say what one bit of memory is made of. *Fault:* the loop is open, so the bit lives on a wire and leaks away. *What if* the loop is stronger than whatever writes to it? Then nothing new can ever be written. *Real names:* bistable loop, latch, SRAM cell, DRAM cell and refresh, sense amplifier.

**5.2 Turnstile.** *Afterwards they can* tell a latch from a flip-flop by watching it. *Fault:* latches in a row, all open together, so one value runs through all of them. *Mending it:* make two of them take turns, and that is a flip-flop. *What if* the clock is slowed instead? Even more get through. *Real names:* transparency, master and slave, edge-triggered, race-through.

**5.3 Tower clock.** *Afterwards they can* find the critical path and work out the highest clock speed. *Fault:* too much logic between two flip-flops. *Mending it:* put a flip-flop halfway. That's nearly twice the speed, and the answer comes one beat later. *What if* it's cut between every piece? It can't go twice as fast again, because the slowest piece and the flip-flops themselves set the pace. *Real names:* setup time, critical path, slack, static timing analysis, pipelining, latency.

**5.4 Station clock.** *Afterwards they can* say why slowing the clock mends one kind of fault and not another. *Fault:* a signal crosses from one clock to another through a single flip-flop. *Mending it:* add a second one, and failures become very rare. *What if* there's a third? Rarer still, but never impossible. *Real names:* metastability, synchroniser, MTBF, clock domain crossing.

---

## District 6. The Town Hall: describing it in words

*Nobody draws a billion switches. They write down what should happen.* Bench: Verilog.

| | Chip | What's wrong | New ideas | Builds on |
|---|---|---|---|---|
| 6.1 | Ballot counter | Swapping two totals gives two the same | Hardware happens all at once, clocked assignments | 5.2 |
| 6.2 | Lift | Remembers a floor it should have forgotten | Logic without memory, latches made by accident | 5.1, 6.1 |
| 6.3 | Crossroads | Both ways go green after a power cut | State machines, reset, states that shouldn't happen | 6.1, 6.2 |
| 6.4 | Post office | Loses a parcel on busy days | Queues, ready and valid, tests that check themselves | 6.3 |
| 6.5 | Gum machine | Broken ones pass the inspection | Writing a test, corner cases | 6.4 |

**Commission:** a door controller written from an empty page, to pass five tests.

**6.1 Ballot counter.** *Afterwards they can* read clocked Verilog as flip-flops, not as steps. *Fault:* `=` where `<=` is needed. *What if* the two lines change places? With `<=`, nothing. *Real names:* RTL, `always @(posedge clk)`, blocking and non-blocking assignment, synthesis.

**6.2 Lift.** *Afterwards they can* spot code that will grow a latch. *Fault:* an `if` with no `else`. *Mending it:* a last `else`, or a default that comes first. *What if* the default comes last? It wins over everything before it. *Real names:* combinational logic, inferred latch, `case` and `default`, priority logic.

**6.3 Crossroads.** *Afterwards they can* draw a state machine and write it. *Fault:* no reset, and nothing for the states that aren't used. *What if* there's a reset but no default? A power cut does no harm, and a knock in the middle of the day does. *Real names:* FSM, Moore and Mealy, reset, one-hot, illegal state recovery.

**6.4 Post office.** *Afterwards they can* say which day a design has never been tried on. *Fault:* the queue says it's full one parcel too late. *What if* it says so one parcel too early? Nothing is lost, and a shelf is wasted. *Real names:* FIFO, handshake, back-pressure, testbench, assertion, coverage, formal checking.

**6.5 Gum machine.** *Afterwards they can* write a test that fails when the design is wrong. *Fault:* it's the test, which only ever tries one patient customer. *What if* the right answers are copied from a machine? Then its faults are the right answers, and the good machine fails. *Real names:* stimulus, expected result, corner case, mutation testing.

---

## District 7. The Harbour: sending it off

*From a finished design to a ship that can't be called back.* Bench: whole chip.

| | Chip | What's wrong | New ideas | Builds on |
|---|---|---|---|---|
| 7.1 | Warehouses | The streets between them are jammed | Floorplans, placing, routing, congestion | 2.4, 4.3 |
| 7.2 | Quay lights | Dim at the far end | Power grids, voltage drop, wires that wear out | 4.4, 7.1 |
| 7.3 | Ships' bells | Right in the workshop, wrong out at sea | Clock trees, hot, cold, fast and slow, signing off | 5.4, 7.1 |
| 7.4 | Customs shed | Broken chips get waved through | Stuck wires, test patterns, scan chains | 1.4, 5.2 |

**Final commission:** ship it. One chip through all four checks at once, and a word about having one really made.

**7.1 Warehouses.** *Afterwards they can* place blocks so their wires are short and there's room for them. *Fault:* the busiest pair of blocks is at opposite ends. *What if* only the length matters? The wires are short, and one street is jammed. *Real names:* floorplan, macro, placement, wirelength, global and detailed routing, congestion, utilisation.

**7.2 Quay lights.** *Afterwards they can* plan power early, and say why. *Fault:* power comes in at one corner through one thin rail. *What if* the straps go where it's dark? They hardly help, because the squeeze is by the gate. *Real names:* power grid, IR drop, decoupling, electromigration, power ring and straps.

**7.3 Ships' bells.** *Afterwards they can* say what has to be true before a design may leave. *Fault:* it was only checked at one temperature and one voltage. *What if* it's only slowed down? The long path is cured, and the short one is still too early. *Real names:* hold time, clock skew, clock tree, PVT corners, sign-off.

**7.4 Customs shed.** *Afterwards they can* choose a few patterns that catch most faults. *Fault:* the test never shows up one of the wires, so nobody notices it's stuck. *What if* one test is left out to save money? One kind of broken chip gets through. *Real names:* stuck-at fault, controllability and observability, ATPG, scan chain, BIST, fault coverage, tape-out.

---

## What changes as they progress

| Districts | Help given | Tools gained |
|---|---|---|
| 1 | Step by step, with a reason for every wrong guess | Drawing, looking, the table of every case |
| 2 and 3 | A complaint, plus hints when asked | The rule checker, the plan, the slice through the wafer |
| 4 and 5 | Just the complaint and the bench, with hints still there | Delays, energy, the timing report |
| 6 | Just the complaint and the bench | Code, waveforms, tests |
| 7 | Just the brief | The whole chip, every corner, the sign-off list |

**Fixed things break again.** Later on, an earlier chip returns with a different fault, as in the lighthouse. That's how learners revise. Ten of them do.

**Maths stays light.** Counting and comparing are enough for districts 1 to 3. From district 4 there's multiplying, and anything that curves is shown as a graph.

**Every idea is met before it's named.** The card says "strip" and "joint" first. The real name comes once the thing has been seen to work, because the learner will need it anywhere else they read about chips.

## Making one for real

The last commission can become a real chip. Tiny Tapeout puts many people's small designs on one shared chip, and [its site](https://tinytapeout.com) says what's open and what it costs. That changes from run to run, so the game names it and doesn't quote a price. It's always optional.

## Left out on purpose

- Analogue design, radio, and memory design beyond one cell
- The physics inside a switch, beyond what explains a weak level and a leak
- Circuit simulators such as SPICE, and any paid design tool
- SystemVerilog's larger testing libraries, and high-level synthesis
- Packages and stacked chips

## How this was checked

The order was compared with the [chapter list](https://pages.hmc.edu/harris/cmosvlsi/4e/lookinside.html) of *CMOS VLSI Design* by Weste and Harris, fourth edition, on 27 December 2026. Only the chapter names were compared, not what's in them.

| Their chapter | Here |
|---|---|
| 1 Introduction, 2 MOS Transistor Theory | District 1. The theory is met as weak levels, not as equations |
| 3 CMOS Processing Technology | Districts 2 and 3 |
| 4 Delay, 5 Power, 6 Interconnect | District 4 |
| 7 Robustness | 3.4, 7.2 and 7.3 |
| 8 Circuit Simulation | Left out |
| 9 Combinational Circuit Design | Districts 1 and 2 |
| 10 Sequential Circuit Design | District 5 |
| 11 Datapath Subsystems, 12 Array Subsystems | District 5's commission, and 5.1. Much lighter than theirs |
| 13 Special-Purpose Subsystems | 7.2 and 7.3 |
| 14 Design Methodology and Tools | District 7 |
| 15 Testing, Debugging, and Verification | 6.4 and 7.4 |
| Hardware Description Languages | District 6 |

Two deliberate differences:

- **Layout comes in the first minute**, not after the theory. A strip crossing a strip is something you can see and change, and it is the switch.
- **Making a chip comes after drawing one**, so the rules have already got in the way before the reasons for them arrive.

No teacher or working chip designer has reviewed this plan yet, and no beginner has tried it.

## Where the building has got to

**Lantern Street is built**, with its four chips and its commission ([design](superpowers/specs/2026-12-27-lantern-street-design.md), [build plan](superpowers/plans/2026-12-27-lantern-street.md)). Chips can be drawn on, a circuit is read out of the drawing, and the city runs the drawings that work.

**The Drawing Office is built** too, with its four chips and its commission ([design](superpowers/specs/2026-12-27-drawing-office-design.md)). It adds a factory that does real harm to a drawing that breaks its rules, a well that has to be tied down, a plan to compare with, and a slot to fit. Three of its experiments changed in the building, so that each could be tried on the tile and not just told. The lessons above say what was built.

**The Foundry is built** as well, with its four jobs and its commission ([design](superpowers/specs/2026-12-27-foundry-design.md)). Its bench is a recipe of steps, run on a slice through a wafer. Two things moved from this plan: the mask that slips is now what's wrong with the watchmaker's switch from the start, and no longer a "what if?", and chips that differ from one another are left for district 7, which tries a design hot and cold.

**The Power House is built** too, with its four jobs and its commission ([design](superpowers/specs/2026-12-27-power-house-design.md)). Its bench is a line of gates with sizes and lengths, and it shows how long a change takes to get along it. Crosstalk and shielding were left out at first, and added later as a fifth job ([design](superpowers/specs/2026-12-27-neighbours-design.md)).

**The Clock Tower is built** as well, with its four jobs and its commission ([design](superpowers/specs/2026-12-27-clock-tower-design.md)). Its bench has a chart of what happens when, as engineers use. Skew and hold time are named there, but mending them waits for district 7's clock trees.

**The Town Hall is built** too, with its four jobs and its commission ([design](superpowers/specs/2026-12-27-town-hall-design.md)). It has an editor, and a small Verilog written for this game. A fifth job was added later, where learners write a test of their own ([design](superpowers/specs/2026-12-27-writing-a-test-design.md)).

**The Harbour is built** too, with its four jobs and the last commission ([design](superpowers/specs/2026-12-27-harbour-design.md)). It has a bench of its own, and not the drawing bench or the netlist that this plan first had in mind. Clock trees to build and scan chains to load are only named, and useful skew is left out.

**Fixed things break again** too ([design](superpowers/specs/2026-12-27-returning-faults-design.md)). Ten chips come back with a different fault, one at a time, each just before something that needs the same idea.

**So all seven districts are built.** Nobody new to chips has played it through yet, and nobody who teaches or designs them has checked it. That's what it needs next.

The owner has begun to play. No beginner has tried any of it, and no chip designer has checked it. The builder tried it by mouse, by keyboard, and at phone size, but not on a real phone or with a screen reader.
