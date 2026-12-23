# Report map

What each chapter and section says, so that the chapters fit together. Every agent reads this file, `.docs/Thesis-Report/thesis-plan.md` (claim, questions, key messages, limits) and `.claude/rules/thesis-report.md` (style, numbers, sources). The new text is in `.docs/Thesis-Report-new/chapters/` (called `NEW/` here). The old text in `.docs/Thesis-Report/chapters/` is read only.

## 1. Rules for a writer

1. **Write new sentences from the sources.** The old chapter only shows which topics exist. Do not edit old sentences, and do not copy them. When the old text and a source differ, the source wins: note it in your facts file.
2. **Short, exact, easy.** The reader is a thesis committee in computer science and an author who reads English as a second language. Simple words, one idea per paragraph, the point in the first sentence. No filler ("It is worth noting", "plays a crucial role"), no praise words, no lists of three for the rhythm, no em dash.
3. **Numbers.** A result is a macro of `.docs/results/p7-report/results-macros.tex`; a macro before a space needs `{}`. Never type a result. A setting (m = 5, 7 days, the grid) or a number of a cited paper may be typed, and must be in your facts file. If a typed decimal or percentage is new, list it in your report (file, number, a few words next to it, reason), because `thesis:check` needs an allow line.
4. **No claim larger than its evidence.** H1 failed on both tests: say it next to the main result. "We could not show" is right; "does not help" is too strong for the synthetic data. Exploratory numbers are called exploratory.
5. **The research, not its history.** No task names, no dates of work, no `.docs/` paths, no plan versions, no finding IDs (T6, S1) except in Chapter 8. Exception, always kept: what was decided or added after a result was seen.
6. **Say a thing once.** Section 3 says who owns what. Elsewhere point to it with `\ref`.
7. **Forms.** Branches: `algorithm` + `algpseudocode` (both loaded in main.tex). Call order: sequence diagram. A figure or table is named in the text before it appears, and its caption states its message.
8. **Citations.** `\refcite{key}`, only the 28 keys of section 5. Another author's words need quotation marks and a citation. Never closer than the idea.
9. **Labels.** Keep the labels of section 4 exactly. New labels: prefix of your chapter.
10. **LaTeX.** The file starts with a comment block (chapter, "numbers are macros only") and has no `\chapter` (it is in main.tex). Do not load packages. Keep the pgfplots and table code that works.
11. **Do not build in the thesis folder, do not use git, do not edit any file but your chapter and your facts file.** Count words with `texcount -1 -sum=1,0,0,0,0,0,0 -q <file>`. Your word limit is a maximum.
12. **Facts file** `.docs/works/2026-12-23-report-refactor/facts/<chapter>.md`: one table row for each number, name, route, setting or cited claim: what, where in the chapter, source (`file:line`, CSV row, macro name, or `[n]` of super-plan §10 with the extract). Open the source for every row. A fact with no source does not go in the text.

## 2. Names

Use one name for each thing. The glossary is `docs/Guidance-Manual/en/09-glossary.md`.

| Say | For | Not |
|---|---|---|
| the hybrid score, the hybrid, $H$ | engagement + α·social + β·community | our model, the algorithm |
| BL2, the Explore score | the score of today's Explore feed | the production score, the heuristic (except in the exact words of RQ1) |
| BL0, the baseline that stands for today's For You feed | posts of followees first, then the rest of the pool, each newest first. **It is not the same feed:** the live For You shows only posts of the user and the followees, and no community post (`posts.service.ts`, the last branches of `findAll`). BL0 adds the rest of the pool so that it ranks the same posts as every other method | "BL0 is today's For You", the current feed |
| follow trust, community affinity; the follow terms (author term, engager term), the community term | the parts of $H$ | social signal for both at once: say "the two social signals" |
| positive | a like, comment or repost | interaction event |
| earlier interactions, history | the number of positives before the test time | past activity |
| users with little history | 0 to 4 earlier interactions | cold users, new users (a new user has 0) |
| followee | an account that the user follows | friend |
| the pool, the test item, the test time $t_u$, the as-of rule | Chapter 3 | candidate set, target |
| gain | mean over users of the paired difference in NDCG@10, against BL2 unless another method is named | improvement, lift |
| the synthetic data, world W2M (`syn-W2M-M`); Digg 2009 (`digg2009`) | the two main datasets | |
| the ranking package (`@breadit/ranking`); the evaluation code (`eval/`); the parity test | | harness, engine |
| the `social` feed | For You with `algo=social` | the new feed |

RQ1, RQ2, H0, H1 and H2 are quoted word for word from super-plan §1 in Chapters 1 and 3 only.

## 3. The chapters

Limits: words / pages. "Owns" is what only this chapter explains.

### Chapter 1. Introduction (1,900 / 5) · `introduction.tex`

Message: For You ignores what the platform already knows about a new user; we ask if using it helps. Owns: motivation, scope, contributions.

| Section, label | Message | Words |
|---|---|---|
| Background, `sec:intro-background` | Breadit joins follows and communities, and its feeds do not use them to order posts | 350 |
| Problem statement, `sec:intro-problem` | A user with little history gets an order that is not personal, and there was no measure of feed quality | 350 |
| What the title means, `sec:intro-title` | Real-time = push over a WebSocket. Hybrid platform = follows and communities. Hybrid score = engagement and social signals. The feed is ranked on request | 200 |
| Research questions and hypotheses, `sec:intro-rq` | RQ1, RQ2, H0, H1, H2 (exact words), then the answer in four sentences: H0 passes, H1 fails on both, H2 not supported, the comparison with today's For You depends on the data | 500 |
| Contributions, `sec:intro-contrib` | C1 platform and C3 real-time layer (kept from the pre-thesis), C2 ranking and evaluation (new) | 300 |
| Scope and outline, `sec:intro-scope`, `sec:intro-outline` | What is not done; one line per chapter | 200 |

### Chapter 2. Literature Review (2,400 / 7) · `literature-review.tex`

Message: social signals and offline tests are well studied; our search found no recent paper whose abstract adds both signals to an engagement score. Owns: what others did.

| Section, label | Message | Words |
|---|---|---|
| Social recommendation, `sec:lit-social` | From matrix factorization to graph networks: they learn, we count. Cold start: social data helps when history is missing. One hop | 750 |
| Feed ranking in practice, `sec:lit-feed` | Reddit and Hacker News formulas (`eq:lit-hot`, `eq:lit-hn`), Twitter and RealGraph, communities as a signal (Orkut) | 750 |
| Offline evaluation, `sec:lit-eval` | Splits, leakage, sampled metrics, ties, weak baselines, statistics, simulation: each trap and our answer | 550 |
| The gap, `sec:lit-gap` | How we searched, what we found (12 papers from 2022 or later, the two closest are cited), what the thesis adds; one table (`tab:lit-gap`) that compares the closest work | 350 |

Cut: the list of recent papers with one sentence each, the architecture section (WebSocket choice goes to Chapter 4 in one sentence), the table from literature to design (each row becomes one clause where the topic is). State which sources were read only as an abstract. The gap sentence says "in the papers our search found".

### Chapter 3. Methodology (2,500 / 8) · `methodology.tex`

Message: a simple score, and a test that was fixed before the results. Owns: every definition (score, methods, data, pool, metrics, groups, statistics, decision rules, Class D and Class R).

| Section, label | Message | Words |
|---|---|---|
| Research design, `sec:method-design` | RQ and hypotheses (exact words), offline, three rules (tune on validation, as-of, one ranking code) | 350 |
| The hybrid score, `sec:method-hybrid` | Equations `eq:method-hybrid`, `-engagement`, `-social`, `-trust`, `-community`; the prior m; integer scores; Algorithm `alg:method-rank` (rank the pool of user u at time t) | 550 |
| Methods compared, `sec:method-baselines` | Table `tab:method-methods` (BL0 to BL6, BL2t, H) and the ablations | 300 |
| Data, `sec:method-data` | Two sources, each tests what the other cannot; table `tab:method-worlds` | 450 |
| Evaluation protocol, `sec:method-protocol` | Split, test item, as-of rule, pool, metrics, groups, ties; Figure `fig:method-protocol` | 450 |
| Tuning and freezing, `sec:method-tuning` | Validation only, then freeze, then one test run; the two changes made after validation results | 150 |
| Statistics and decision rules, `sec:method-stats` | Bootstrap, randomization, Holm, F1 (confirmatory) and F2 (H against every other baseline, BL0 included), the rule for H1, the default feed rule | 250 |
| Reproducibility, `sec:method-repro`, and cost, `sec:method-cost` | Class D and Class R; how E7 is measured | 150 |

### Chapter 4. System Analysis and Design (3,100 / 13) · `system-analysis-and-design.tex`

Message: what the platform must do, and how its parts fit together. Owns: requirements, flows, architecture, database. It does not describe code (Chapter 5) and does not define the score (Chapter 3).

| Section, label | Message | Words |
|---|---|---|
| Requirements, `sec:design-requirements` | Compact tables `tab:design-fr` (keep the IDs FR1 to FR23, merge the text to one short line each or group them by module) and `tab:design-nfr` (NFR1 to NFR7) | 900 |
| Use cases, `sec:design-usecases` | Figure `fig:design-usecase`; one use case in detail (`tab:design-uc-feed`, read For You with `algo`) | 450 |
| Main flows, `sec:design-activity` | Figure `fig:design-signup`; Algorithm `alg:design-publish`; Algorithm `alg:design-feedpage`. The text gives the reasons, not the steps again | 450 |
| Interactions between components, `sec:design-sequence` | Figures `fig:design-session`, `fig:design-like`, `fig:design-dm`, `fig:design-social` | 450 |
| Architecture, `sec:design-architecture` | Figure `fig:design-components`; the ranking boundary, Figure `fig:design-boundary`; table `tab:design-events`; cache by version; listing rules | 550 |
| Database, `sec:design-database` | Figures `fig:design-erd` and `fig:design-erd-community`; the rules that the feed depends on. No table of entities | 300 |

### Chapter 5. Implementation (3,300 / 9) · `implementation.tex`

Message: how it is built, and why the evaluated feed is the live feed. Owns: technology, code structure, the ranking package, the evaluation code, the repro command. At most 3 tables and 2 listings.

| Section, label | Message | Words |
|---|---|---|
| Technology and repository, `sec:impl-stack`, `sec:impl-monorepo` | One TypeScript monorepo of five packages; table `tab:impl-stack` (short), table `tab:impl-workspaces` | 550 |
| The backend, `sec:impl-backend` | Structure, authentication, cache, rules for every listing | 600 |
| The real-time layer, `sec:impl-realtime` | Who a socket is, rooms, save first and push second, the Redis adapter. The event table is in Chapter 4 | 400 |
| The feed in the app, `sec:impl-feed` | The request path, `algo`, the feed service, paging at one time t; Listing `lst:impl-rank-call` | 600 |
| The ranking package, `sec:impl-ranking` | Pure code, the contract, integer scores, errors instead of defaults | 400 |
| The evaluation code, `sec:impl-eval` | Datasets, seeded streams, harness, checks | 400 |
| Reproducibility, `sec:impl-repro`, and tests, `sec:impl-tests` | One command rebuilds and compares; the parity test ties the two sides | 350 |

### Chapter 6. Experiments and Results (2,600 / 12) · `experiments-and-results.tex`

Message: what was measured, also against today's For You, with no explanation. Owns: every result. All tables are `\input`, the three charts keep their pgfplots code.

| Section, label | Message | Words |
|---|---|---|
| How the experiments were run, `sec:results-setup` | Datasets, order of work, the two changes made after validation results and the analysis added after the test run | 300 |
| Tuning, `sec:results-tuning`; test users, `sec:results-leftout`; H0 gate, `sec:results-h0` | Chosen values at the edge of the grid; who is tested; the gate passes | 350 |
| E1, all methods, `sec:results-e1` | H against BL2 over all users; on Digg equal, and BL4 and BL5 far above | 200 |
| E2, users with little history (H1), `sec:results-e2`, `sec:results-orient` | H1 fails on both tests; then the exploratory groups of the Orientation | 550 |
| The hybrid against today's For You, `sec:results-foryou` | Table `tab:results-foryou` (`for-you.tex`, family F2). Say in one sentence what BL0 adds to the live feed (section 2). Synthetic: better over all users, group 0-4 not significant after Holm. Digg: better for 0-4, worse for 20 or more and over all users. Not part of H1 | 250 |
| E3, social density (H2), `sec:results-e3` | The gain does not rise with followees; the bin 1-4 is too small to read | 250 |
| E4, terms, `sec:results-e4`; E5, worlds, `sec:results-e5` | Almost all of the gain is the community term; the gain exists with no influence and after the shuffle | 400 |
| E6 ties, `sec:results-e6`; E8 pool, `sec:results-e8`; E7 cost, `sec:results-e7`; summary, `sec:results-summary` | Short: nothing changes the answer; same cost; summary table `tab:results-summary` | 300 |

### Chapter 7. Discussion (2,500 / 6) · `discussion.tex`

Message: why the follow signal added little, and what this does not prove. Owns: explanations, limits, what it means for Breadit. Explanations that were not tested are called readings.

| Section, label | Message | Words |
|---|---|---|
| RQ1, `sec:disc-rq1` | We could not show it: few users, a score that says little about a new user; on Digg the social terms change almost nothing | 550 |
| Against today's For You, `sec:disc-foryou` | On Digg H and BL2 score the same, so the difference with BL0 is engagement order against time order, not the social signals; active users do better with newest first, also without follows (BL1) | 300 |
| RQ2, `sec:disc-rq2` | No level found in the range the data can test | 300 |
| What the hybrid uses, `sec:disc-hybrid` | The community term works as a topic signal, because in the generator a community is a topic | 350 |
| What this means for Breadit, `sec:disc-breadit` | The default stays; cost is not the reason; time decay is the next thing to test for Explore | 250 |
| Limits of the study, `sec:disc-limits` | All limits of thesis-plan.md, each in two or three sentences | 750 |

No summary section. BL1 on Digg, group 20+: `.docs/results/p7-main/summary.csv`; there is no macro, so say it in words ("newest first without follows already does better than the hybrid there") and give the row in the facts file.

### Chapter 8. Test Cases and Demonstration (1,600 / 7) · `test-cases-and-demonstration.tex`

Message: the system does what Chapters 4 and 5 say. Owns: test levels, selected cases, open defects, the demo.

| Section, label | Message | Words |
|---|---|---|
| Test strategy, `sec:test-strategy` | Table `tab:test-levels`; what is not tested | 450 |
| Selected test cases, `sec:test-cases` | Table `tab:test-cases`: the 8 cases that guard a claim of the thesis | 550 |
| Defects found and still open, `sec:test-bugs` | How many, and the open ones that matter | 200 |
| Demonstration, `sec:test-demo` | Eight screenshots, two on a row where they stay readable; each caption says what it proves | 400 |

### Chapter 9. Conclusion and Future Works (1,100 / 3) · `conclusion.tex`

Message: the two answers, and the next test worth doing. Sections: Answers (`sec:concl-answers`, 350), Contributions as delivered (`sec:concl-contrib`, 250), Limits in short (`sec:concl-limits`, 120), Future work (`sec:concl-future`, 330: at most five items, the most useful first), closing sentence. The correction about LightFM stays, in one sentence.

### Abstract (250 / 1) · `abstract.tex`

Problem, method, the H1 result with both numbers, today's For You, what the gain is, the platform. Every macro is also in Chapter 6. The keywords stay.

### Appendix (2,600 / 8) · `appendix.tex`

A: the full test list, one row per file, shorter. B: families F1 and F2 at every K, and Recall@K and Coverage@K. Keep the table-reading code of Appendix B. Chapter 6 shows twelve of the thirteen tables, B.3 has the thirteenth.

## 4. Labels that other chapters use

`ch:results`, `ch:discussion`, `eq:lit-hn`, `eq:lit-hot`, `sec:disc-limits`, `sec:disc-foryou`, `sec:impl-realtime`, `sec:impl-tests`, `sec:impl-repro`, `sec:method-baselines`, `sec:method-cost`, `sec:method-data`, `sec:method-hybrid`, `sec:method-protocol`, `sec:method-repro`, `sec:method-stats`, `sec:method-tuning`, `sec:results-e1` to `sec:results-e8`, `sec:results-foryou`, `sec:results-orient`, `sec:results-setup`, `sec:results-tuning`, `sec:test-bugs`, `tab:app-f1-digg`, `tab:app-recall-coverage`, `tab:design-fr`, `tab:design-nfr`, `tab:method-methods`, `tab:results-e1`, `tab:results-e2`, `tab:results-e3`, `tab:results-foryou`, `tab:test-levels`, `alg:method-rank`, `alg:design-feedpage`, `fig:design-components`, `fig:design-boundary`, `fig:design-social`. Every label named in section 3 exists too. A chapter is named "Chapter 3" in plain text.

## 5. References: 28 keys

`castellano2020` `meng2020` `ji2023` `krichene2020` `ferraridacrema2019` `ge2010` `mcsherry2008` `smucker2007` `holm1979` `sandve2013` `chaney2018` `anagnostopoulos2008` `lerman-digg-archive` `hogg2012` `kamath2014` `twitter2023` `twitter-code2023` `xai-x-algorithm` `reddit-hot` `shirriff2013` `tang2013` `ma2008` `wu2019` `sharma2024` `sedhain2014` `chen2009` `zhou2024` `jaspal2025`

- Abstract only, no finding: `tang2013`, `ma2008`, `sedhain2014`, `zhou2024`, `jaspal2025`. Record only, only the topic: `anagnostopoulos2008`, `hogg2012`. Check `smucker2007`, `holm1979`, `castellano2020` and `sandve2013` in super-plan §10 and `.docs/literature.md` before you write what they say. Preprints are named as preprints.
- Each key must be cited at least once. Chapter 2 cites all but `lerman-digg-archive`, `hogg2012` (Chapter 3).
- Sources: `.docs/literature.md`, `.docs/related-work.md`, `.docs/works/2026-10-23-p1-literature/extracts/NN.md` (NN = the §10 number), and the full text of the open papers in `refs-manual/txt/<key>.txt`.

## 6. Figures

All are `images/<name>.drawio`, built to PDF. `\thesisdiagram{<name>}{<width>}`. Captions may be made better, the message stays.

| Name, label | Message (caption) | Agent |
|---|---|---|
| `fig3-1-protocol`, `fig:method-protocol` | One user in the test: only events before the test time $t_u$ count, and the pool holds the posts of the last 7 days | B |
| `fig4-1-usecase`, `fig:design-usecase` | What each actor can do in Breadit | A |
| `fig4-2-signup`, `fig:design-signup` | Sign-up: an account can write only after the emailed code is confirmed | A |
| `fig4-5-auth-session`, `fig:design-session` | The session: a signed cookie that the server can end before it expires | A |
| `fig4-6-like-notification`, `fig:design-like` | A like: the notification is saved first and pushed second | A |
| `fig4-7-direct-message`, `fig:design-dm` | A direct message reaches the other member with no page reload | A |
| `fig4-8-foryou-social`, `fig:design-social` | A For You page with `algo=social`: the backend loads the data, the ranking package orders it | A |
| `fig4-9-components`, `fig:design-components` | The parts of the platform; orange marks what the thesis adds. Done | |
| `fig4-10-ranking-boundary`, `fig:design-boundary` | One ranking package serves the live feed and the evaluation | B |
| `fig4-11-erd`, `fig:design-erd` | Users, the follow graph, posts and comments | B |
| `fig4-12-erd-community`, `fig:design-erd-community` | Communities, messages and notifications | B |
| `fig8-1` to `fig8-8` | the screenshots of the demo, unchanged | |

## 7. Facts found while writing (all chapters)

- BL6 and H-follow use different values of α on W2M (16 and 1,024), so their difference does not show what the trust weights add. No chapter makes that claim.
- H against BL2 over all users is not in family F1: it has an interval and no p-value.
- The ablations of E4 keep the α and β of H; they are not tuned again.
- H2 names two measures of density. Only the number of followees was measured.
- "A synthetic user follows nobody or at least ten accounts" holds in all five M worlds. On Digg, 75.6% of the follow lists have fewer than ten accounts (facts/ch3.md).
- The timestamp shuffle of E5 follows the **shuffle test of Anagnostopoulos, Kumar and Mahdian (2008)**; only doing it inside each post is ours. Every chapter that explains it cites `anagnostopoulos2008`. The source is now open in `refs-manual/txt/anagnostopoulos2008.txt` (§1, §3.2, §5.3).
- E7 was run twice: first with placeholder weights (α = β = 1), then once with the tuned weights. The second run is reported.
- Several chosen values are at an edge of the widened grids, also for baselines: α and β of H on W2M, α of H and BL6 on Digg (1,024), BL2t on Digg (4), BL4 (720,000) and BL5 (0.6) on W2M.
- The generator favours the hybrid by design in two ways: its influence factor counts the followees who acted (the count that BL6 uses), and a community is a topic.
- On Digg, a user who follows nobody gets the same order from H and BL2, because the community term is always 0 there.
- The evaluation counts the engagement of a post with a faster index (`fastPostFeatures`), not with `postFeaturesAsOf`; a test checks that the scores are the same. The other package functions are the same code in both.
- "Almost all of the gain comes from the community term" holds over all users of W2M only. In group 0-4 neither term alone reaches H, and all three intervals contain 0. Do not use the claim for users with little history.
- On Digg over all users, BL0, BL1, BL2t and BL6 are also above H (BL1 not significantly), not only BL4 and BL5.
- E3: the bin 5-19 has the largest gain in all three W2 worlds, so the gain "does not rise steadily with the number of followees".
- E8: the larger pool brings back the left-out users, so its averages cover other users than E1. Do not explain the drop of H with "more posts compete".

