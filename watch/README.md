# Watch it play itself

`index.html?watch=1` plays Soosh by itself, with no clicks: `&style=<id>` picks a style (a random one otherwise), `&chapter=<n>` plays one chapter of it (from 0), and `&tv=1` is for showing it inside another page (silent, and keys and taps do nothing). Without `tv=1`, any key, tap or stick goes back to the title screen. `../watch.json` lists the styles and their lengths.

The boards are real games under the game's own rules. Only the deal is fixed, so each one shown turned out well; the player (`player.js`) chooses every swap while you watch and doesn't know who will drop in next.

| File | What it does |
|---|---|
| `watch-kit.js` | the address, fades and messages to a page showing it (shared with other games) |
| `boot.js` | runs before the game: a pretend save in memory, so the player's own is never read or written, pause, and hiding buttons |
| `player.js` | chooses the swaps: looks two moves ahead and likes specials that meet |
| `shots.js` | cameras: the kitchen behind the board, glides down to a board, walks through the garden |
| `watch.js` | the styles and the director. `WatchStage` in the console tries out one part |
| `scout.mjs` | finds lively deals: `node watch/scout.mjs <level index> <showy, lively or careful> <how many>` |

After changing `src/logic.js`, `src/levels.js` or `player.js`, find new seeds with `scout.mjs`: the old ones will play differently. The game's own files only have the lines marked `TV`, `film`, `tour`, `add` and `end`.
