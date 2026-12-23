# Report refactor: progress

Plan (approved by the author on 2026-12-23): limits, 28 references, phases 0 to 3. The approved text is copied in `run-plan.md`.

- [x] Phase 0: `/approve report`, thesis:check (limits, papers), scripts/diagrams/build.py, sample figure 4.9
- [x] The author saw the sample figure (colours and left-to-right style changed at the author's request) and typed `/approve report` at 19:27. The hook did not see it (VS Code puts the open file before the command), so no report run is open. The hook is fixed (78707f8). Claude does not open the run itself.
- [x] Until the author types it again, the new text is written in `.docs/Thesis-Report-new/` (a copy of the thesis folder, `images` is a link). The old chapters are not touched. Build and check it with `npm run thesis:check -- --thesis=.docs/Thesis-Report-new`.
- [x] Phase 1: report-map.md
- [ ] Phase 2, wave 1: Ch.2, 3, 4, 5, 6 and the figures (write, review, fix, commit)
  - Ch.2: written, reviewed (25 findings), fixed; a last small fix on the shuffle test is running
  - Ch.3: written, reviewed (24 findings), the fix is running
  - Ch.4, Ch.5, Ch.6 and both figure agents: writing (the usage limit stopped the run from 19:48 to 19:53)
- [ ] Phase 2, wave 2: Ch.7, 8
- [ ] Phase 2, wave 3: Ch.1, 9 and abstract, appendix
- [ ] Phase 3: whole-report review, references in order, docs, final checks, report-done
