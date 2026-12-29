# Chrome checks

Scripts that check the frontend in real Chrome, on the running demo (`npm run demo:start`). They are records of this task, not a test suite.

- They need `playwright-core`, which is not in the repo. Copy this folder outside the repo, run `npm i playwright-core` there, and set `DIR` in `lib.mjs` to that folder.
- Run `seed.mjs` first. It signs in, and writes `cookies.json` and `seed.json`.
- Run at most two scripts at once, and never two that use the same user for live messages: a popup in one marks the messages of the other as read.
- `a-send.mjs` uses up the sign-in limit (10 in a minute), so run it last.
- Round 1: `shell`, `admin`, `messages`, `extra`, `account`, `react`, `speed`. Part A: `a-live` (A1–A4), `a-lists` (A5, A6, A12), `a-state` (A7, A8, A11), `a-drop` (A8, A24), `a-send` (A9, A10). `where.mjs` finds the element behind the React error of FE-F15.
