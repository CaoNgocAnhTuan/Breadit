# Diagrams of the thesis

This file lists every diagram of the thesis: where it is used, what it shows, its size and the code it was checked against. There are 11: one in Chapter 3 and ten in Chapter 4. The number in a file name (`fig4-1`) is a working name. In the PDF, figure numbers run through the whole thesis and follow by themselves. The charts of Chapter 6 are not here: pgfplots draws them from the CSV files of `.docs/results/p7-report/`.

## How to make a diagram

1. **Edit the `.drawio` file** in `images/` (it opens in draw.io or <https://app.diagrams.net>). It is the only source of the figure.
2. **Build it:** `DYLD_FALLBACK_LIBRARY_PATH=/opt/homebrew/lib scripts/diagrams/.venv/bin/python scripts/diagrams/build.py <name>`. It writes `images/<name>.svg` and `images/<name>.pdf` (vector), and prints what is wrong: text that does not fit, text under 7 pt in print, a line through a box, lines that cross. The first lines of the script say how to make the Python environment.
3. **Build the PDF of the thesis:** `latexmk -pdf main.tex`. `\thesisdiagram{<name>}{<width>}` shows `images/<name>.pdf`, else `images/<name>.png`. After a new file, run `latexmk -g -pdf main.tex` once.

An edge goes straight from box to box, or through the points written in the file. draw.io bends some lines by itself, and the script does not, so give an edge its points.

## One style for all figures

- 586 px wide is the text width (15.5 cm), so a figure is drawn at its real size. Arial: 11 px for names (8.25 pt in print), never under 10 px.
- An architecture figure goes from left to right: the user, the frontend, the backend, the data (the author's choice, 2026-12-23).
- A group has a light fill, a title and the logo of its product: blue for the frontend, green for the backend, violet for the data stores, grey for what is outside. The boxes inside are white, with a bold name and one short line.
- **Orange box and orange line: a new part of the thesis.** Orange is used for nothing else.
- Lines are thin, dark and straight or with right angles. A label stands next to its line, in the free space.
- Icons only in the architecture figures, in the colour of the product. They are inside the `.drawio` file: Lucide (ISC licence) and Simple Icons (CC0). A logo names the product it stands for.
- **Use case figure** (the author's format, 2026-12-23): one system box with a light blue title bar, light green ovals inside, the actors outside as stick figures (blue head for people, yellow head for an outside system), straight lines from an actor to its use cases, and dashed arrows with «include» and «extend».
- Activity, sequence and ERD figures follow UML or crow's foot notation and have no icons.
- A flow whose message is its yes/no branches is an algorithm block in LaTeX, not a figure.

## The figures

All are used at the full text width, with `\thesisdiagram{<name>}{\textwidth}`. All were checked against the code on 2026-12-23. Paths: `B/` = `apps/backend/src/`, `F/` = `apps/frontend/src/`.

| File | Label | What it shows | Height | Checked against |
|---|---|---|---|---|
| `fig3-1-protocol` | `fig:method-protocol` | one user in the test: only events before the test time count | 7.7 cm | `eval/src/harness/`, `packages/ranking/src/pool.ts` |
| `fig4-1-usecase` | `fig:design-usecase` | the main use cases, the four kinds of people and the email service | 16.1 cm | the controllers and their guards, `B/auth/auth.service.ts`, `B/posts/posts.service.ts`, `B/admin/admin.service.ts`, `B/interactions/interactions.service.ts` |
| `fig4-2-signup` | `fig:design-signup` | sign-up: the account first, then the emailed code | 7.5 cm | `B/auth/auth.service.ts` |
| `fig4-5-auth-session` | `fig:design-session` | sign in, a signed-in request, sign out, an old cookie | 11.5 cm | `B/auth/session.ts`, the two guards |
| `fig4-6-like-notification` | `fig:design-like` | a like: save the notification, then push it | 9.1 cm | `B/interactions/`, `B/notifications/` |
| `fig4-7-direct-message` | `fig:design-dm` | a direct message that arrives with no reload | 9.7 cm | `B/messages/`, `B/notifications/notifications.gateway.ts` |
| `fig4-8-foryou-social` | `fig:design-social` | one For You page with `algo=social` | 11.4 cm | `B/feed/feed.service.ts`, `B/posts/posts.service.ts` |
| `fig4-9-components` | `fig:design-components` | the parts of the platform, left to right | 9.8 cm | `docker-compose.yml`, `B/app.module.ts`, `F/lib/` |
| `fig4-10-ranking-boundary` | `fig:design-boundary` | one ranking package for the live feed and the evaluation | 8.2 cm | `packages/ranking/src/`, `eval/src/`, the parity test |
| `fig4-11-erd` | `fig:design-erd` | users, the follow graph, posts and comments | 10.9 cm | `apps/backend/prisma/schema.prisma` |
| `fig4-12-erd-community` | `fig:design-erd-community` | communities, messages and notifications | 8.1 cm | `apps/backend/prisma/schema.prisma` |

**The arrows of the use case figure**, each read in the code: Sign up and Reset the password include the email (`register`, `forgotPassword`). Verify the email extends Sign up, because the account works for reading without it. Publish, Like and Send a message include the check of the ban and of the email (`BannedUserGuard`, `EmailVerifiedGuard`). Notify extends Like and Follow, because an own item gives no notification. Approve extends Post in a community, because the post of an owner or a moderator needs no approval. Signing the user out extends Ban or unban, because only a ban does it.

**No figure any more.** Publishing a post (old 4.3) and getting one page of a feed (old 4.4) are Algorithms in Chapter 4, and the hybrid ranking is an Algorithm in Chapter 3. The old Mermaid scripts are in git history.
