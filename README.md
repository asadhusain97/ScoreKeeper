# Scorekeeper

A score tracker for card games and game nights, built for the iPhone Home Screen.

**Live:** https://asad-scorekeeper.vercel.app

## How it works

1. **New game, step 1:** game name, date and time, location (auto-filled from your phone's location), and notes.
2. **New game, step 2:** players (poker-chip avatars, recent players one tap away) and scoring: a target score and whether the most or fewest points wins.
3. **Score pad:** add a round after each hand, tap any round to fix it. The leader's total gets circled.
4. **End game:** confetti, a winner title, a celebratory GIF, final standings and awards (Hot hand, Comeback kid, Ice cold, Wooden spoon).
5. **Score race:** a chart of everyone's running total, round by round. Touch it to read the scores at any point.
6. **Share the win:** turns the result into a picture (winner, standings, score race) to send to the group chat.
7. **Past games and stats:** every finished game, plus a stats tab with a leaderboard, records and a profile for each player (form, streaks, head to head), for all games or one game type. Back up or restore from the ⋯ menu.

## Tech

- Plain HTML, CSS and JavaScript. No build step: `index.html`, `styles.css`, `app.js`.
- Data is stored in `localStorage` on each device (key `scorekeeper.v2`; games from the first version are migrated automatically).
- `sw.js` caches the app so it works offline once added to the Home Screen.
- Location names come from BigDataCloud's free client-side reverse geocoding; GIFs are hotlinked from GIPHY. Both are optional and the app falls back gracefully offline.
- Deployed on Vercel; every push to `main` goes live.

## Fonts

- [Bricolage Grotesque](https://github.com/ateliertriay/bricolage) and [Kalam](https://github.com/itfoundry/kalam), both under the SIL Open Font License 1.1, self-hosted in `/fonts` so they work offline.
