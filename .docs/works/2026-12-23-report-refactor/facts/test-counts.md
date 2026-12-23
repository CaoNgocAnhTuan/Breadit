# Test counts, measured on 2026-12-23 (all suites run on the code of commit 78707f8)

| Suite | Command | Tests | Result |
|---|---|---|---|
| Ranking package | `npm run test -w @breadit/ranking` | 85 in 7 suites | 85 pass |
| Backend, unit | `npm run test -w @breadit/backend` | 239 in 22 suites | 239 pass |
| Backend, integration | `npm run test:it -w @breadit/backend` | 182 in 15 files | 182 pass |
| Parity | `npm run test:parity -w @breadit/backend` | 102 | 102 pass |
| Evaluation code | `npm run verify -w @breadit/eval` | 444 in 44 files | 444 pass, type check clean |
| Demo helpers | `node --test 'scripts/demo/*.test.mjs'` | 22 | 22 pass |

Not run again on this date: the curl and Socket.IO replay (95 checks, last run 2026-11-20), the manual UI sweep (2026-11-20), the demo rehearsal (2026-11-22).
