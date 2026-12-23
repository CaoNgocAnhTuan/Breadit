# Review of the whole report, B: numbers, claims and sources

Texts in `.docs/Thesis-Report-new/chapters/` as they are on 2026-12-24. `D:` = `discussion.tex`, `E:` = `experiments-and-results.tex`, `L:` = `literature-review.tex`, `M:` = `methodology.tex`. CSV paths start at `.docs/results/`, `txt/` is `refs-manual/txt/`, `ext/` is `.docs/works/2026-10-23-p1-literature/extracts/`. 15 findings: 0 BLOCKER, 6 MAJOR, 9 MINOR.

**What was checked.** (1) All 248 macros against `macros.csv` and the source cell, by script: no difference. All 157 uses of a macro were read in their sentence (11 in the abstract, 12 in Ch.1, 96 in Ch.6, 22 in Ch.7, 15 in Ch.9, 1 in Ch.5): dataset, group, K, metric, method and sign are right. (2) The claims in words about results against `p7-main`, `p7-e4-*`, `p7-e5-*`, `p7-e6-ties`, `p7-e7`, `p7-e8-pool`, `p7-h0`, `p7-tune-main` and `p9-orient-groups`: findings B1, B2, B3, B7, B8. (3) Typed numbers against the code, the configs and the data. Counted again: 72 routes, 13 controllers, 18 modules, 25 tables, 19 migrations, 13 run files, 7 services with the block filter, the versions, the Digg and W2M sizes, the follow lists, 11,244 of 20,644 Digg users in group 0-4 with no followee, 9 of 541 W2M users with 1 to 9 followees, the demo users, 42 and 95 of 95 checks, 30 security issues. No error. (4) The claims about the code in Ch.1, 4, 5 and 8 on the feeds, the ranking, the cache, the guards, the sockets, publishing, blocking, the database, the parity test, the rebuild command and E7, against the code: no error. The small rows of Table 4.1 were only sampled. (5) The 28 references: complete, the same as super-plan §10, in the order of first appearance. Every citing sentence was compared with `txt/` (14 papers) or with our notes for the others. (6) Closeness: by eye, and by a script that compares each sentence with the 14 texts, the extracts and the pre-thesis: B4, B5, B6, B9 to B13. Nothing follows the pre-thesis. (7) Appendix A: 7, 22, 15, 1, 44 and 1 files, 1,074 tests, equal to `facts/test-counts.md` and to the number of test files. Appendix B: every sentence and caption against all rows of `compare.csv` and the recall table: right.

**Not checked.** The PDF pages as images, the git tag `v1-prethesis`, the papers with no text in `refs-manual/txt/` (only our notes), and no test or build was run.

**Words.** All changes below were tried together on a copy with `texcount`: Ch.2 2,398, Ch.3 2,499, Ch.6 2,596, Ch.7 2,500. Ch.7 fits only if B8 is applied with B2 and B3, because its second part is the cut (-4). No new sentence shares 6 words in a row with a source.

## Findings

**Applied on 2026-12-24, all of them.** B6 and B12 with a slightly different wording, B15 with the careful option (Sandve et al. counts as read in part).

### MAJOR

- [x] B1 · MAJOR · E:352 (§6.9) and E:405 (§6.10), used at D:23 and D:75 · "For $m = 0$ and $m = 2$ the interval of group 0--4 lies above 0" and "in W2M with shuffled times, the interval of this group is above 0" · Three results about the group of H1 appear for the first time in the Discussion. Chapter 6 gives only the values over all users, and the caption of Table E4 says that the intervals are not in the table, so a reader cannot check them. Chapter 6 must report every result. · `p7-e4-m0/compare.csv:28` 0.0047 to 0.0267; `p7-e4-m2/compare.csv:28` 0.0036 to 0.0621; `p7-e5-shuffle/compare.csv:10` 0.0095 to 0.0639.
  - Old (E:352): `but the four intervals overlap. We kept $m = 5$, because it was fixed before the test. On Digg, the gain prints as zero for every variant.`
  - New: `but the four intervals overlap. In group 0--4, the interval is above 0 at $m = 0$ and $m = 2$, with no $p$-value. We kept $m = 5$, because it was fixed before the test.` (+4; the cut sentence on Digg is already in the caption of the table)
  - Old (E:405): `without the shuffle. The test items differ, so this is not a paired comparison.`
  - New: `without the shuffle. In group 0--4, the interval is above 0 too. The test items differ, so this is not a paired comparison.` (+10)

- [x] B2 · MAJOR · D:71 (§7.4) · "Over all users, a gain does not need influence. In W1, a world without influence, the gain is 0.029, with an interval above 0." · Half of the evidence is missing. There are two worlds without influence, and in the other one, W0, the interval contains 0. Chapter 6 says so, the chapter that draws the conclusion does not. · `p7-e5-worlds/compare.csv:13` W0 0.012 (-0.000146 to 0.024458), `:31` W1 0.029 (0.017 to 0.041).
  - Old: `with an interval above 0. On W2M, which has influence, the gain is still \eFiveWTwoMShuffledNdcgTenAllGain{} after the users of each post have exchanged their times at random. This check follows the shuffle test of Anagnostopoulos et al.~\refcite{anagnostopoulos2008}: without influence, it should not matter who acted first.`
  - New: `with an interval above 0; in W0, the other one, the interval just contains 0. On W2M, which has influence, the gain is still \eFiveWTwoMShuffledNdcgTenAllGain{} after the users of each post have exchanged their times at random, a check that follows the shuffle test of Anagnostopoulos et al.~\refcite{anagnostopoulos2008}.` (+2; the cut clause also stood close to `txt/anagnostopoulos2008:122-124`)

- [x] B3 · MAJOR · D:73 (§7.4) · "This check only says that the gain depends little on who acted first" · The check is weaker than the text says. Times are exchanged only inside a post, and a post in W2M has about one action (D:85 says this itself). An action that is alone on its post cannot move. · `eval/data/syn-W2M-M`: 22,258 actions on 20,000 posts; 5,306 actions (24%) are alone on their post; `eval/src/harness/shuffle.ts:4-8`.
  - Old: `This check only says that the gain depends little on who acted first, which fits a term that counts the user's own earlier choices. It does not show that the result is free of what we built in.`
  - New: `The check is weak here: a post in W2M collects about one action, so many actions keep their time. It says only that who acted first matters little, not that the result is free of what we built in.` (+1)

B4 to B6 are cited and one clause long, but they replace the words of the source one by one in the same order, which `.claude/rules/thesis-report.md` calls copying. I rate them MAJOR and not BLOCKER for that reason.

- [x] B4 · MAJOR · L:69 (§2.2.2) · "gives each one-way link between two users a weight, which estimates how likely the first user is to interact with the second one later" · Follows the abstract: "each directed edge also has a weight that is the probability of any interaction going from the edge source to the edge destination in the future". · `txt/kamath2014:14-17, 83-86`.
  - Old: `The RealGraph of Twitter gives each one-way link between two users a weight, which estimates how likely the first user is to interact with the second one later.`
  - New: `RealGraph is how Twitter predicts who will interact with whom. Each linked pair of users gets a weight, and the two directions of a pair can differ.` (-1)

- [x] B5 · MAJOR · L:104 (§2.3.2) · "6 of these 7 did not always beat simple methods that had been tuned with care" · Follows: "(6 out of 7) the proposed deep learning techniques did not consistently outperform the simple, but fine-tuned, baseline methods". · `txt/ferraridacrema2019:153-156`; the new text also fits `:29-30`.
  - Old: `could reproduce only 7 of 18 recent neural recommenders, and 6 of these 7 did not always beat simple methods that had been tuned with care~\refcite{ferraridacrema2019}.`
  - New: `could reproduce only 7 of 18 recent neural recommenders. Against 6 of these 7, some well-tuned simple method won at least part of the tests~\refcite{ferraridacrema2019}.` (-1)

- [x] B6 · MAJOR · L:78 (§2.2.3) · "Chen et al. recommend new communities to a user from the ones already joined" · Follows: "we can recommend communities to a user based on his joined communities". · `ext/10.md:12`.
  - Old: `On Orkut, Chen et al. recommend new communities to a user from the ones already joined. Membership is the only input: the study uses no friends and no posts~\refcite{chen2009}.`
  - New: `Chen et al. test this on Orkut: existing memberships decide which other communities their method suggests. Nothing else goes in, neither friends nor posts~\refcite{chen2009}.` (-5)

### MINOR

- [x] B7 · MINOR · D:57 (§7.3) · "So we found no number of followees at which the follow terms of this score help there." · Too strong next to E:332: for 1 to 4 followees the interval on Digg is just above 0. The gain is tiny, not absent. · `p7-main/density.csv`, `digg2009,1-4`: 0.000143 (0.000012 to 0.000275).
  - Old: `So we found no number of followees at which the follow terms of this score help there.`
  - New: `So at no number of followees do the follow terms of this score help much there.` (-1)

- [x] B8 · MINOR · D:93 (§7.6) · "It carries most of the synthetic gain" · No scope. This holds over all users only (D:65). · `p7-e4-terms/compare.csv`, W2M: H-comm `all` 0.043 of 0.045; `0-4` 0.012 of 0.023.
  - Old: `It carries most of the synthetic gain, and Digg has no communities.` New: `It carries most of the gain over all synthetic users, and Digg has no communities.` (+3)
  - Old: `On a real platform a community can mix topics, so the term could be weaker there.` New: `Real communities can mix topics, so the term could be weaker there.` (-4)

- [x] B9 · MINOR · D:107 (§7.6) · "a test on such logs favours methods close to the one that chose what users saw" · Close to: "results are biased toward recommendation systems similar to the confounding algorithm". · `txt/chaney2018:75-76, 534-535`.
  - Old: `Chaney et al.\ warn that a test on such logs favours methods close to the one that chose what users saw~\refcite{chaney2018}.`
  - New: `Chaney et al.\ warn about such logs: a method that resembles the site's own can look better than it is~\refcite{chaney2018}.` (-1)

- [x] B10 · MINOR · L:113 (§2.3.3) · "Its users become more alike, with no gain for them" · Close to: "homogenizes user behavior without increasing utility". · `txt/chaney2018:24-25`.
  - Old: `Its users become more alike, with no gain for them~\refcite{chaney2018}.`
  - New: `Its users drift towards the same items and are no better off~\refcite{chaney2018}.` (+2)

- [x] B11 · MINOR · L:115 (§2.3.3) · "influence is not a likely cause" · Close to: "influence is not a likely source of correlation". · `txt/anagnostopoulos2008:122-126`.
  - Old: `they mix the times of the users' actions, and if connected users still act about as much alike, influence is not a likely cause~\refcite{anagnostopoulos2008}.`
  - New: `they mix the times of the users' actions and measure again how alike connected users act. If this hardly changes, influence is probably not the reason~\refcite{anagnostopoulos2008}.` (+2)

- [x] B12 · MINOR · L:57 (§2.2.1) · "Shirriff followed the 60 top stories for several days and found this published formula mostly right" · Close to: "analyzing the top 60 HN stories for several days [...] The published formula is mostly accurate". · `txt/shirriff2013:10-11`.
  - Old: `For Hacker News, Shirriff followed the 60 top stories for several days and found this published formula mostly right~\refcite{shirriff2013}:`
  - New: `For Hacker News, Shirriff compared several days of real rankings with the published code, and this formula fitted most of them~\refcite{shirriff2013}:` (+2)

- [x] B13 · MINOR · L:102 (§2.3.2) · "adapt six measures so that they give the average over all orders of the tied results" · Close to: "adapt six popular measures" and to our own note in the extract. · `ext/18.md:12, 21, 23`.
  - Old: `McSherry and Najork adapt six measures so that they give the average over all orders of the tied results~\refcite{mcsherry2008}.`
  - New: `McSherry and Najork remove this effect: for six measures, they compute the mean over every possible order of the ties~\refcite{mcsherry2008}.` (+1)

- [x] B14 · MINOR · M:165 (§3.4) · "The dataset holds the votes on front-page stories from 31 May to 5 July 2009 [...]~[28][16]" · Hogg and Lerman was read only as a record, and L:10 says that such a source is cited only for its topic. Here it supports the content and the dates of the data, which come from the page and the files. · super-plan §10 [50] ("no full text; [...] do not cite a finding from it"); `.docs/datasets.md:144`.
  - Old: `Digg was a news site where users voted for stories. The dataset holds the votes on front-page stories from 31 May to 5 July 2009, and the dated follow links of the voters~\refcite{lerman-digg-archive}\refcite{hogg2012}.`
  - New: `Digg was a news site where users voted for stories~\refcite{hogg2012}. The dataset holds the votes on front-page stories from 31 May to 5 July 2009, and the dated follow links of the voters~\refcite{lerman-digg-archive}.` (0)

- [x] B15 · MINOR · L:10 (chapter intro) · "Of two papers [...] we read only the parts used here." · This implies that every other source was read in full. Our notes say of Sandve et al.: "Only the record was read", and the fact table names only Rules 1 and 6. · `.docs/literature.md:445-446`; `facts/ch2.md:70`; `txt/sandve2013`.
  - Best: the author reads the paper (it is short, and the text is in `txt/sandve2013.txt`), and the sentence stays. If not: `Of two papers~\refcite{sharma2024}\refcite{anagnostopoulos2008}` becomes `Of three papers~\refcite{sharma2024}\refcite{anagnostopoulos2008}\refcite{sandve2013}`, and the item `sandve2013` moves behind `hogg2012` in `references.tex`, which changes the numbers after it.

## For the author only

1. **Why the follow terms add little on W2M.** My count, not in the report or in the repository: a followee had posted or acted on the test post for only 40 of the 541 ranked W2M users (18 of the 174 in group 0-4), and for 963 of all 22,258 actions (4%). So the follow signal is rarely present even in the world with influence. The committee may ask. It is a new count made after the test, so only the author can decide to use it (the same question is open for Digg in `decisions.md`).
2. **Before the freeze:** one more full run of `npm run thesis:repro` (R16 of `ch1-ch9.md`), the 12 abstracts (`decisions.md`), Sandve et al. (B15).
3. **Acknowledgements:** five red placeholders are still open, and the sentence that friends tried the app and gave feedback has no source in the repository. The signature page still says "Committee name here".
