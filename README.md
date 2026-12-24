# Figure Eight

You skate on a frozen pond, always moving, and only steer. Crossing your own line scores and opens a hole. Falling in is not the end: you skate on upside down under the ice, where your lines from above glow and are worth three times as much.

**Play:** https://johannesrabauer.github.io/figure-eight/

## How to play

- **Above** you breathe, but the ice wears thin. **Below** the ice heals, but your air runs out. The gauge is an eight: one loop drains while the other fills.
- Every crossing opens a door. Its ring shows how long it stays open. Below, a golden thread leads to the nearest one you can still reach.
- **Figure eight:** close a loop, curve back the other way and dive through the hole you just made. It pays well and fills your lungs.
- Loops reach through the ice: they pick flowers above and net the pike and the golden carp below.
- Coming up through a *different* door pays, and pays more the less air you have left. The same spot twice pays little.
- New things arrive about every 25 seconds, always announced: curling stones, a pike, a carp, currents, cold snaps, northern lights. After four minutes your plate is finished, and the run goes on.
- 17 goals unlock four other pairs of blades that change how you skate. The daily pond is the same for everyone.

**Two players:** last one skating wins the round, first to three wins the match. Crossing the rival's line opens a trap in front of them. If they are below, it freezes their nearest door instead. Circle a hole from above to freeze it shut.

## Controls

| | One player | Two players |
|---|---|---|
| Mouse | skate towards the pointer | – |
| Touch | skate towards the finger, or drag anywhere (menu) | each drags in their own half |
| Keyboard | ← → or A D | A D and ← → |

Esc or P pauses, R restarts, M mutes.

## Run and test

No build step, no dependencies. Needs Node 22 or newer for the tests and the local server.

```
npm start        # http://localhost:4177/figure-eight/
npm test         # rules, balance bots, translations
npm run bots     # table of how bots of different skill do
node tools/duel.mjs   # two-player balance
```

`public/` is the whole game. `js/rules.js` holds the rules without any DOM access, with a seeded generator and a fixed 60 Hz step. A push to `main` runs the tests and publishes `public/`.

## Deutsch

Du läufst auf einem zugefrorenen Teich Schlittschuh, hältst nie an und lenkst nur. Kreuzt du deine eigene Linie, gibt es Punkte, und ein Loch geht auf. Hineinfallen ist nicht das Ende: Unter dem Eis läufst du kopfüber weiter. Dort leuchten deine Linien und zählen dreifach.

- **Oben** atmest du, aber das Eis wird dünn. **Unten** heilt das Eis, aber die Luft geht aus.
- Der Ring um ein Loch zeigt, wie lange es offen bleibt. Unten führt dich der goldene Faden zum nächsten Ausgang.
- **Eine Acht:** Schleife schließen, andersherum zurück und durch das eigene Loch abtauchen. Das bringt viele Punkte und füllt die Lunge.
- Schleifen wirken durch das Eis: Sie pflücken Blumen und fangen Hecht und Goldkarpfen.
- **Zu zweit:** Kreuze die Linie des Gegners, dann geht vor ihm eine Falle auf. Wer zuerst drei Runden holt, gewinnt.

Steuerung: Maus oder Finger (du läufst dorthin) oder ← →. Zu zweit A/D und ← →, auf dem Handy zieht jeder in seiner Hälfte. Lokal starten mit `npm start`, testen mit `npm test`.
