# Report refactor: progress

Plan (approved by the author on 2026-12-23): limits, 28 references, phases 0 to 3. The approved text is copied in `run-plan.md`.

- [x] Phase 0: `/approve report`, thesis:check (limits, papers), scripts/diagrams/build.py, sample figure 4.9
- [x] The author saw the sample figure (colours and left-to-right style changed at the author's request) and typed `/approve report` at 19:27. The hook did not see it (VS Code puts the open file before the command), so no report run is open. The hook is fixed (78707f8). Claude does not open the run itself.
- [x] Until the author types it again, the new text is written in `.docs/Thesis-Report-new/` (a copy of the thesis folder, `images` is a link). The old chapters are not touched. Build and check it with `npm run thesis:check -- --thesis=.docs/Thesis-Report-new`.
- [x] Phase 1: report-map.md
- [x] Phase 2, wave 1: Ch.2, 3, 4, 5, 6 written, reviewed and fixed. Ch.4: box R20 of its review stays open for the author; the five fact rows were checked and hold the exceptions.
- [x] Figures: all drawn. Figure 4.1 (use cases) was drawn again on 2026-12-23 in the format that the author sent: a system box with a title bar, actors outside, green ovals, include and extend arrows. Each relation was checked in the code.
- [x] Phase 2, wave 2: Ch.7, Ch.8 and the appendix written, reviewed and fixed
- [x] Phase 2, wave 3: Ch.1, Ch.9 and the abstract written, reviewed and fixed (one open box: R16, a full rebuild before the freeze, for the author)
- [x] References in the order of first appearance (28), Guidance Manual 14 with the new numbers (both languages)
- [x] Phase 3: two reviews of the whole report (`reviews/whole-A.md`, 21 findings; `reviews/whole-B.md`, 15 findings, no wrong number), all applied but A21 (acknowledgements, for the author). Every page was looked at as an image. Final build: 84 pages, 28 references, `thesis:check` 6 PASS, results manifest equal.
- [ ] The author reads `.docs/Thesis-Report-new/main.pdf` and `decisions.md`.
- [ ] The author types `/approve report`: then copy the chapters and `main.tex` over `.docs/Thesis-Report/`, build there, delete the PNG and `.mmd` files of the replaced figures, run `node .claude/hooks/task.cjs report-done`, remove the working copy.

State: refactored, waits for the author's review.
