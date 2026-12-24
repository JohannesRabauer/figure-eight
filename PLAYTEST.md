# Playtest notes

How it was played: real-time runs in Chrome at about 70 frames per second with real key, mouse and touch events, driven by the test bots, plus looking at screenshots of every screen. Bots of different skill played several hundred more runs without a screen. **No human feedback has been recorded yet**, so how the skating feels in the hand is a judgement from numbers and pictures, not from experience.

| Found | Changed |
|---|---|
| A clean full circle met its own line at such a flat angle that it did not count. The game's namesake move, the eight, almost never worked. | Brushing your line after a full turn closes the loop. An eight now also fills your lungs and adds three to the combo. |
| Standing still with the mouse, steady circles and hopping between two doors scored as well as real skating. | Ice you have just crossed is "worn": few points, no combo. The door you came in by halves the combo. Recovery starts slowly after changing sides. |
| The combo sat at its maximum from second 20. | The multiplier grows every second step, and the window is shorter. |
| Slipping back into a hole right after surfacing with no air was an unfair death. | A deep gulp when you come up through a distant door. |
| The hint for the first dive was hidden by a less important one and turned up at 46 seconds. | Hints have weights and only appear at their moment. |
| Four goals were reached within 15 seconds. | Higher thresholds, three harder goals, blades unlock later. |
| So many doors were open that planning a way out did not matter. | Doors close sooner. |
| Duel rounds between equal players took nearly two minutes, and the better player hardly won more often. | Recovery fades during a round, traps cost air. Half of the bot rounds end within about 75 seconds. (Earlier notes said the stronger bot wins two in three. That came from only 40 rounds; see below.) |
| In a duel, hints covered the pond and points meant nothing. | Hints sit in a small plate at the rim, points are not shown. |

## Second round

| Found | Changed |
|---|---|
| Without any input you were under the ice after two seconds and nobody told you why. | A paper tag marks the first hole, the first seconds and the first dive run slower, and the hint says what happened. Only in the first three runs. |
| The skater was tiny and had no face; both sides were blue and white. | A paper figure with a face that smiles, holds its breath, panics and gets dizzy. Below, it hangs upside down. Warm table above, night and water plants below. |
| After four minutes the same events repeated. | Three choices per run between two charms that change the rules, ducklings to bring home, a catfish that blocks holes, and a new glaze for every finished plate. Every event comes once before any comes again. |
| The daily run was a normal run with a fixed seed. | It starts with the charm of the day. |
| Announcements were lost when a goal message was waiting. | Waiting messages passed on a wrong importance. Fixed. |
| "1 points", and hole and door for the same thing. | Singular and plural, one word per thing, checked by tests. |

Bots (21 runs each, median): beginner 81 s, before 72 s; practised 169 s; strong 177 s. Duel, larger samples: practised against new wins 173 of 240 (72 %), strong against weak 189 of 320 (59 %), whichever side they start on.

Still nobody but bots and screenshots.

## Different from the brief

- Your ice wears thin with time as well as with every crossing. Otherwise circling above without crossing would be safe forever.
- When the ice gives way you get a few seconds and three fresh holes to escape into, instead of ending at once.
- Two players keep one shared pond. Whoever is below appears in a round window through the ice, so both can see both sides.
