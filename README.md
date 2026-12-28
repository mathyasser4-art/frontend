# Abacus Heroes – website

The website of [abacusheroes.com](https://abacusheroes.com): abacus worksheets, homework, an
adventure map, games, live classes and live competitions, in English and Arabic.

React 18 (Create React App) and React Router. The API is in its own repository,
[`backend`](https://github.com/mathyasser4-art/backend).

## Run it on your computer

You need Node.js 20 or newer.

```bash
npm install
cp .env.example .env.local    # uses the backend on this computer
npm start                     # opens http://localhost:3000
```

Start the backend first; its readme explains how, and how to fill it with demo accounts. Without
`.env.local` the website uses the real backend with real accounts.

| Command          | What it does                              |
| ---------------- | ----------------------------------------- |
| `npm start`      | Website with automatic reload             |
| `npm test`       | Tests                                     |
| `npm run lint`   | Checks the code with ESLint and Prettier  |
| `npm run format` | Formats the code                          |
| `npm run build`  | Builds the website into `build/`          |

## Where to find what

```
public/                     pictures, sounds, icons, page frame
src/App.js                  every address of the website and who may open it
src/pages/<name>/           one folder for each page
src/pages/competition/      live competitions, see below
src/pages/games/            games
src/components/             parts that several pages use
src/realtime/               live connection to the backend
src/api/                    calls to the backend
src/locales/                all texts, English and Arabic
src/styles/, src/utils/     styles and helpers that several pages use
src/config/                 address of the backend and switches
android/                    the Android app around the website (Capacitor)
```

Pages are loaded when they are opened. So every page imports the styles it uses itself; a style
that comes only with another page is missing after a refresh.

## Live competitions

| Folder in `src/pages/competition` | Content                                                          |
| --------------------------------- | ---------------------------------------------------------------- |
| `create/`                         | The steps to create a competition                                |
| `host/`                           | Teacher: lobby, live table, results, reports, list of all battles |
| `student/`                        | Student: waiting, playing, results, review, history              |
| `events/`                         | Announcements of a school with their lists of students           |
| `shared/`                         | Countdown, podium, questions, certificates, common looks         |

- News arrive over one live connection (`src/realtime/liveClient.js`). When a network blocks it, the
  pages ask the backend every few seconds instead.
- Answers are kept in the browser until the backend has them (`student/answerSheet.js`), so a lost
  connection or a refresh loses nothing.
- Countdowns follow the clock of the server (`src/utils/serverClock.js`), not that of the device.

## Texts

Every text is in `src/locales/en/translation.json` and `src/locales/ar/translation.json`. The layout
stays left to right in Arabic too; names and titles that people typed get `dir="auto"`.

## Android app

```bash
npm run build
npx cap sync android          # copies the website into the app
npx cap open android          # opens Android Studio
```

## Going live

Vercel builds the branch `master`. Release the backend first when a change needs both. GitHub runs
lint, tests and build on every push.
