<p align="center">
  <img src="icons/icon-192.png" width="88" height="88" alt="Scorekeeper icon">
</p>

<h1 align="center">Scorekeeper</h1>

<p align="center">
  A score tracker for card-game nights with friends.<br>
  Add rounds, crown the winner, and keep the bragging rights forever.
</p>

<p align="center">
  <a href="https://asad-scorekeeper.vercel.app"><strong>Open the app →</strong></a>
</p>

<p align="center">
  <img src="docs/banner.png" alt="Scorekeeper screens: new game setup, the scoreboard, the winner screen and stats" width="100%">
</p>

## Why

Keeping score in a spreadsheet works until someone fat-fingers a cell, the totals go out of sync, and nobody remembers who won last week. Scorekeeper is a small web app built for exactly one job: tallying rounds at the table, then remembering every game you've played.

It lives on your iPhone Home Screen, works with no signal, and needs no account.

## Features

**Set up a game in seconds**
- Pick the game from your own list of pills (Cabo, Phase 10, Rummy, and anything new you type). Each game remembers how it's scored.
- The date, time and location fill themselves in. Add notes for house rules or the bet.
- Last game's players are already there. Each player gets a poker-chip color.

**Keep score without the maths**
- A built-in number pad with **+** and **−**, so you can type `5 + 10 − 3` and it saves 12.
- Set a target (first to 100) or play open-ended, with the highest or the lowest score winning.
- A live leaderboard; the leader's total gets circled in red. Tap any round to fix it.

**Crown the winner**
- Confetti, "deal with it" sunglasses, a random title and a celebratory GIF.
- Awards like Hot hand, Comeback kid, Ice cold and the Wooden spoon.
- A score race chart showing how the lead changed round by round.
- **Share the win**: one tap turns the result into a picture for the group chat.

**Remember everything**
- Every finished game, with where and when it happened.
- Stats for all games or one game type: leaderboard, win rate, average place, records, and a profile for each player with recent form, streaks and head-to-head results.
- Rename, merge or remove game names when typos creep in. Past games and stats follow along.

<table>
  <tr>
    <td align="center"><img src="docs/pad.png" width="240" alt="Number pad with plus and minus"><br><sub>Number pad with + and −</sub></td>
    <td align="center"><img src="docs/race.png" width="240" alt="Score race chart"><br><sub>Score race</sub></td>
    <td align="center"><img src="docs/player.png" width="240" alt="Player profile"><br><sub>Player profile</sub></td>
  </tr>
</table>

## Put it on your iPhone

1. Open **[asad-scorekeeper.vercel.app](https://asad-scorekeeper.vercel.app)** in **Safari**.
2. Tap **Share**, then **Add to Home Screen**.
3. Open it once from the new icon while you're online. After that it works offline too.

## Your data

Everything is stored on your phone, in the browser's local storage. There's no server, no account and no tracking.

That also means deleting the Home Screen icon deletes the games. Use **Past games → ⋯ → Back up games** now and then to save a file you can restore on a new phone.

Two optional online lookups:
- **Location names** come from [BigDataCloud](https://www.bigdatacloud.com/free-api/free-reverse-geocode-to-city-api)'s free reverse geocoding. It's only used when you allow location, and you can always type the place yourself.
- **Winner GIFs** are loaded from [GIPHY](https://giphy.com). Offline, a dancing trophy steps in.

## Run it locally

There's no build step. Serve the folder with any static server:

```bash
git clone https://github.com/asadhusain97/ScoreKeeper.git
cd ScoreKeeper
python3 -m http.server 8000
```

Then open <http://localhost:8000>. The offline cache (service worker) also runs on localhost.

## How it's built

Plain HTML, CSS and JavaScript, so it stays fast and easy to change.

```
index.html            App shell
styles.css            The card-table look: felt, playing cards, poker chips, score pad
app.js                Everything else: screens, scoring, stats, charts, share cards
sw.js                 Offline support (network first, cache fallback)
manifest.webmanifest  Home Screen app settings
fonts/                Self-hosted Bricolage Grotesque and Kalam
icons/                App icons
docs/                 README screenshots
```

Data is saved under the `scorekeeper.v2` key in local storage. Games from the first version of the app are moved over automatically.

## Deploying

The repo is connected to [Vercel](https://vercel.com). Every push to `main` goes live at [asad-scorekeeper.vercel.app](https://asad-scorekeeper.vercel.app) within a few seconds. When you change cached files, bump `CACHE` in `sw.js` so phones pick up the new version cleanly.

## Credits

- Fonts: [Bricolage Grotesque](https://github.com/ateliertriay/bricolage) and [Kalam](https://github.com/itfoundry/kalam), both under the SIL Open Font License 1.1.
- GIFs: [GIPHY](https://giphy.com).
- Reverse geocoding: [BigDataCloud](https://www.bigdatacloud.com).
- The screenshots use made-up players.

## License

[MIT](LICENSE). The bundled fonts keep their own license (SIL Open Font License 1.1).
