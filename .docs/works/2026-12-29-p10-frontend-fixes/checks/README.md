# Chrome checks

Scripts that check the frontend in real Chrome, on the running demo (`npm run demo:start`). They are records of this task, not a test suite.

- They need `playwright-core`, which is not in the repo. Copy this folder outside the repo, run `npm i playwright-core` there, and set `DIR` in `lib.mjs` to that folder. `b-seed` and `b-media` also need `REPO`, the path of this repo, as an env variable.
- Run `seed.mjs` first. It signs in, and writes `cookies.json` and `seed.json`.
- Run at most two scripts at once, and never two that use the same user for live messages: a popup in one marks the messages of the other as read.
- `a-send.mjs` uses up the sign-in limit (10 in a minute), so run it last.
- Round 1: `shell`, `admin`, `messages`, `extra`, `account`, `react`, `speed`.
- Part A: `a-live` (A1–A4), `a-lists` (A5, A6, A12), `a-state` (A7, A8, A11), `a11` (A11, every menu link), `a-drop` (A8, A24), `a-send` (A9, A10).
- Part B: run `b-seed.mjs` after `seed.mjs`. Then `b-win` (A15, A26), `b-layout` (A14, A16–A18, A20, A27), `b-media` (A19, A21, A22), `b-state` (A23, A25, and A28 with the demo started under `TZ=UTC`), `b-window` (A31, a real window that changes size).
- `WINDOWS=1 node account.mjs` and `WINDOWS=1 node b-window.mjs` show real Chrome windows.
- FE-F15: `rate` (many tabs), `pair` (two new browsers at once), `fresh` (one new browser), and `where`, which finds the element behind the error.
