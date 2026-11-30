# Study notes

Questions and doubts while studying the thesis (Guidance Manual, "Study and verification path"). One entry per question: the stage, the question, then the answer. A real error found here becomes a bug in `.docs/Bugs Report.md` or a doc fix.

| # | Stage | Question or doubt | Answer | Outcome |
|---|---|---|---|---|
| 1 | 3 (data, protocol) | What is the test item? The protocol says "the last positive after T on a post the user had not touched before", but `testItems` does not filter by post. | The results follow the rule. The canonical data has one positive per user and post: the generator skips posts already acted on, and the Digg adapter keeps the earliest vote. Counted on 2026-11-30: 0 repeated (user, post) pairs in all 9 datasets in `eval/data/`. `prepareItem` stops with an error if an item is on a touched post. The format check has no rule for this property. | Doc fix: Guidance Manual 05 (en, vi), section 4 and "Check yourself" question 1, which asked about a case the datasets cannot contain. No result changes. No bug filed. Possible later: a format-check rule for one positive per user and post (code, so `/bugfix` or `/task`). |
