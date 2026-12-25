# Figure Eight

You skate on a frozen pond, always moving, and only steer. Crossing your own line scores and opens a hole. Falling in is not the end: you skate on upside down under the ice, where your lines from above glow and are worth three times as much.

**Play:** https://johannesrabauer.github.io/figure-eight/

![Figure Eight: skating upside down under the ice between glowing lines and holes](docs/screenshots/play.webp)

<p align="center">
  <img src="docs/screenshots/menu.webp" height="200" alt="Start screen">
  <img src="docs/screenshots/two-players.webp" height="200" alt="Two players on one device">
  <img src="docs/screenshots/phone.webp" height="200" alt="On a phone, in German">
</p>

## How to play

- **Above** you breathe, but the ice wears thin. **Below** the ice heals, but your air runs out. The gauge is an eight: one loop drains while the other fills.
- Every crossing opens a hole. Its ring shows how long it stays open. Below, a golden thread leads to the nearest one you can still reach.
- **Figure eight:** close a loop, curve back the other way and dive through the hole you just made. It pays well and fills your lungs.
- Loops reach through the ice: they pick flowers above and net the pike and the golden carp below.
- Coming up through a *different* hole pays, and pays more the less air you have left. The same spot twice pays little.
- Something new arrives about every 20 seconds, always announced: curling stones, a pike, a carp, lost ducklings, currents, cold snaps, an old catfish that blocks holes, northern lights.
- Three times in four minutes two wreathed holes open. Each holds a charm that changes the rules for the rest of the run, and you can only take one.
- After four minutes your plate is finished and a new one in another colour begins.
- 21 goals, four other pairs of blades that change how you skate. The daily run is the same for everyone and starts with the charm of the day.

**Two players:** last one skating wins the round, first to three wins the match. Crossing the rival's line opens a trap in front of them. If they are below, it freezes their nearest hole instead. Circle a hole from above to freeze it shut.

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

`public/` is the whole game. `series.css` and `js/series.js` are shared by all ten games and never edited here; see `STYLE.md`. `js/rules.js` holds the rules without any DOM access, with a seeded generator and a fixed 60 Hz step. A push to `main` runs the tests and publishes `public/`.

## Deutsch

Du läufst auf einem zugefrorenen Teich Schlittschuh, hältst nie an und lenkst nur. Kreuzt du deine eigene Linie, gibt es Punkte, und ein Loch geht auf. Hineinfallen ist nicht das Ende: Unter dem Eis läufst du kopfüber weiter. Dort leuchten deine Linien und zählen dreifach.

- **Oben** atmest du, aber das Eis wird dünn. **Unten** heilt das Eis, aber die Luft geht aus.
- Der Ring um ein Loch zeigt, wie lange es offen bleibt. Unten führt dich der goldene Faden zum nächsten Ausgang.
- **Eine Acht:** Schleife schließen, andersherum zurück und durch das eigene Loch abtauchen. Das bringt viele Punkte und füllt die Lunge.
- Schleifen wirken durch das Eis: Sie pflücken Blumen und fangen Hecht und Goldkarpfen.
- Dreimal in vier Minuten öffnen sich zwei Löcher mit Kranz. In jedem steckt ein Glücksbringer, der die Regeln für diese Runde ändert. Du bekommst nur einen.
- **Zu zweit:** Kreuze die Linie des Gegners, dann geht vor ihm eine Falle auf. Wer zuerst drei Runden holt, gewinnt.

Steuerung: Maus oder Finger (du läufst dorthin) oder ← →. Zu zweit A/D und ← →, auf dem Handy zieht jeder in seiner Hälfte. Lokal starten mit `npm start`, testen mit `npm test`.

## Licence / Lizenz

[MIT](LICENSE) © 2026 Johannes Rabauer
