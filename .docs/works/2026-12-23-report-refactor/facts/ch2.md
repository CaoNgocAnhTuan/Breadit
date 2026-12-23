# Facts of Chapter 2 (Literature Review)

Text: `.docs/Thesis-Report-new/chapters/literature-review.tex`. Not part of the report. `[n]` is the number in super-plan §10. `lit` = `.docs/literature.md`, `ext/NN` = `.docs/works/2026-10-23-p1-literature/extracts/NN.md`, `txt/<key>` = `refs-manual/txt/<key>.txt` (`:n` = line). Every source was opened again on 2026-12-23. The chapter has no result of the thesis, so it has no macro.

## 1. Cited claims

| What the text says | Section | Source |
|---|---|---|
| Five sources read only as an abstract: tang2013, ma2008, sedhain2014, zhou2024, jaspal2025 | intro | lit:9, 10, 17, 33, 35 |
| Two read only as a record: smucker2007, holm1979 | intro | lit:49, 50 |
| Only the used parts were read of sharma2024, anagnostopoulos2008, twitter-code2023 and xai-x-algorithm | intro | lit:321, 328, 667; super-plan §10 [23] (§1, §3.2 and §5.3 read; lit:27 still says index record) |
| Two reasons why links are useful: homophily and influence | lit-models | [4] txt/sharma2024:64-70 |
| Early systems: matrix factorization; later: neural networks and graph neural networks | lit-models | [4] txt/sharma2024:80-95 |
| SoRec builds a factor model from ratings and the social network | lit-models | [2] ext/02 (abstract) |
| Tang review: covers the field up to 2013 (its year) | lit-models | [1] ext/01 (abstract, year) |
| 84 papers on social recommenders with graph neural networks, search of October 2022 | lit-models | [4] txt/sharma2024:23, 398, 435 |
| Breadit has no data to train a model on; no learned baseline | lit-models | lit:248 (D5) |
| Only the two weights are tuned (m is fixed at 5) | lit-models | super-plan §5 (Tuning), §7 |
| DiffNet: gain over BPR (ratings only) largest under 16 ratings, shrinks with more ratings | lit-coldstart | [3] txt/wu2019:797-817 (§4.3) |
| DiffNet uses links and features together; no separate number for the links in this group | lit-coldstart | [3] txt/wu2019:797-817 (the text gives FM, SVD++, ContextMF and DiffNet; Figure 2 has bars for the others, with no numbers) |
| Our group: 0 to 4 earlier interactions | lit-coldstart | super-plan §1, §5 |
| DiffNet removed users with fewer than 2 ratings and 2 social links | lit-coldstart | [3] txt/wu2019:660-662 (§4.1) |
| Sedhain: users who have bought nothing yet; Facebook friends and page likes | lit-coldstart | [9] ext/09 (abstract) |
| m-estimate: (count + m · prior) / (total + m), studied in a naive Bayes classifier | lit-coldstart | [29] lit:679-684 (§2.4, eq. 19). "Weighs as much as m extra events" is algebra on eq. 19 |
| Trust and affinity have this form; with no history the prior is an even split over followees and communities | lit-coldstart | super-plan §6 (formulas, "At N_u = 0") |
| The use for a feed, the value of m, the community term and the as-of rule for features are our own | lit-gap | lit:61 (claim 4), lit:213 (D3), lit:280, 380 |
| DiffNet: average over the trusted users per layer; layers compared with steps (k-hop) | lit-hops | [3] txt/wu2019:418-430, 885-889 |
| Two layers best; one layer 2.50% (Yelp) and 2.96% (Flickr) lower in HR@10 (liked items in the top 10); three layers lower again | lit-hops | [3] txt/wu2019:855-862 (Table 4), 550, 884-885; HR: §4.1; ext/03 Q2 |
| DiffNet over PinSage (best model without links): about 13% on Yelp, nearly 30% on Flickr; the authors guess a stronger influence on Flickr | lit-hops | [3] txt/wu2019:766-774 (§4.2) |
| The network of Yelp is less dense | lit-hops | [3] txt/wu2019:619-624 (Table 1: 0.048% against 0.268%; recomputed from links and users) |
| RQ2 is tested on groups by number of followees (E3) | lit-hops | `sec:results-e3`, super-plan §4 (P7) |
| One step is our choice, partly of scope; no source gives a rule for the trust of a contact of a contact | lit-hops | lit:219-234 (D4) |
| Reddit hot formula, constants 1134028003 and 45000 (`eq:lit-hot`) | lit-formulas | [11] ext/11 Q1, Q2 (`_sorts.pyx` lines 50-59). The code also rounds to 7 decimals (left out) |
| Ten times more votes = 45,000 s = 12.5 hours | lit-formulas | Our algebra on `eq:lit-hot`: log10(10s) = log10(s) + 1; 45,000 / 3,600 = 12.5 |
| Hacker News formula, 0.8, +2, 1.8, penalties (`eq:lit-hn`) | lit-formulas | [12] ext/12 Q1, Q2; txt/shirriff2013, the Arc code (`expt base .8`, `gravity* 1.8`, `timebase* 120`) |
| 60 top stories, several days, formula mostly right | lit-formulas | [12] txt/shirriff2013:10-11 |
| The penalties on the site differ from the published code | lit-formulas | [12] txt/shirriff2013:41 |
| A story with no new votes loses score with every hour | lit-formulas | Our algebra on `eq:lit-hn` (votes above 1): the numerator is constant, the denominator grows |
| Explore score: engagement minus a fixed amount per hour | lit-formulas | super-plan §6 |
| Both formulas are baselines, with changes | lit-formulas | super-plan §5; the changes are in `sec:method-baselines` |
| RealGraph: weight = chance of a later interaction; logistic regression; old interactions decay | lit-ties | [5] txt/kamath2014:16-20, 80-92, 162-166, 255-280 |
| Half of the feed from followed accounts on average; Real Graph the most important part there | lit-ties | [7] txt/twitter2023:31, 34 |
| One out-of-network source: tweets that followed accounts recently engaged with | lit-ties | [7] txt/twitter2023:37-45 |
| Final neural network, ten labels = chance of an engagement | lit-ties | [7] txt/twitter2023:53 |
| 2023 code: RealGraph scores are inputs, the weights are not shown in the files read | lit-ties | [6] lit:60 (claim 3), lit:327-333, ext/06 |
| 2026 code: no RealGraph file, one transformer for both kinds of posts | lit-ties | [30] lit:666-671 |
| Follow trust: no training, no fade; a fade was not tested | lit-ties | super-plan §6; lit:163, 170 (D1) |
| Orkut: recommends communities from joined ones; membership only, no friends, no posts | lit-communities | [10] ext/10 Q1, Q2, Q5 |
| SimClusters: groups around influential accounts; users and tweets described by them; an out-of-network source | lit-communities | [7] txt/twitter2023:44-49 |
| Neither source orders posts by joined communities | lit-communities | [10] ext/10 Q1; [7] txt/twitter2023:44-49; lit:209-211 (D3) |
| Meng: seven recommenders, two grocery datasets, order changes with the split, mostly at the top; one global cut advised | lit-leakage | [13] txt/meng2020:248-254, 292-293 |
| Holding out the last item can leak later events | lit-leakage | [13] txt/meng2020:119; [14] ext/14 Q1 |
| Ji: up to +89.5% and down to -38.1%, relative to no later events; order of the models changes | lit-leakage | [14] txt/ji2023:890-902 (Table 5: NeuMF on Amazon-music, NeuMF on Amazon-electronic), 914-918, Finding 4. Preprint (accepted version) read, not the journal copy |
| The as-of rule for features is our own | lit-leakage | lit:280, 380 |
| Sampled metrics can reverse the order, even on average; advice against sampling | lit-metrics | [15] txt/krichene2020:66-72, 1145 |
| Orkut and DiffNet rank among 1000 random items | lit-metrics | [10] ext/10 Q3; [3] txt/wu2019:688-693 |
| DiffNet holds out a random 10% of the data | lit-metrics | [3] txt/wu2019:663 |
| The Explore score (BL2) is not tuned; a tuned copy (BL2t) is tested; the Reddit and Hacker News formulas are tuned | lit-metrics | super-plan §5 (Tuned baselines) |
| Ties: the order can change a measure; six measures averaged over all orders | lit-metrics | [18] ext/18 Q1, Q2 |
| Further measures next to accuracy; share of the catalogue ever shown | lit-metrics | [17] txt/ge2010:121, abstract |
| 18 methods, 7 reproduced, 6 of 7 not always better than tuned simple methods | lit-metrics | [25] txt/ferraridacrema2019:140-156 |
| Smucker: a comparison of significance tests in information retrieval | lit-stats | [21] lit:412-414 (record: title only) |
| Holm procedure for many comparisons | lit-stats | [22] lit:416-418 (record: title only) |
| Chaney: repeated training on data the recommender shaped; users more alike, no gain | lit-stats | [24] txt/chaney2018:20-25, 444, 489 |
| Our generator has no recommender in the loop | lit-stats | lit:303 (D7) |
| Social recommenders criticised for not separating influence and homophily | lit-stats | [4] txt/sharma2024:1414-1416 (the point of Li et al., reported by the survey) |
| Shuffle test: permute the times of the actions; if the social correlation stays close, no sign of influence | lit-stats | [23] txt/anagnostopoulos2008:119-126 (§1), 315-339 (§3.2) |
| E5 follows it, with the shuffle inside each post, and measures the gain of H over BL2 (the paper measures a correlation coefficient) | lit-stats | super-plan §4 (E5), `eval/src/harness/shuffle.ts`, `eval/config/runs/p7-e5-shuffle.json` |
| Two synthetic worlds with no influence (W0, W1) | lit-stats | `docs/Guidance-Manual/en/04-data.md`:67-68 |
| Sandve: ten rules; how each result was made; random seeds | lit-stats | [27] txt/sandve2013:153, 315-317 (Rules 1 and 6) |
| One command rebuilds the offline ranking results and compares | lit-stats | `CLAUDE.md`, `thesis:repro` (Class D; the cost test E7 is not part) |

## 2. The search and the gap

| What the text says | Source |
|---|---|
| Date 24 October 2026; six fixed queries on the web and OpenAlex | lit:454-465 (search log) |
| Four topics: social recommendation, social cold start, follow-graph feeds, audits of feeds | lit:471-514, 533 |
| Papers that cite [2], [5] and [9] | lit:467-470 |
| Rules: 2022 or later, one of four topics, DOI or arXiv record; stop at 12 | lit:533-535 |
| Three of the 12 are on follow-graph feeds | lit:561, 615, 623 ([32], [39], [40]) |
| What the other ten study | lit:557-639: trust and social relations [35], [37], [38]; communities [34]; design of feeds [32], [39], [40]; effects [36], [41], [42] |
| No abstract of the 12 adds both signals to engagement | lit:67 (claim 10) |
| Graph neural network papers mostly left out; a few candidates not opened | lit:534, 544-545 |
| Zhou: in Chinese; interaction strength, group participation, matrix factorization, rating prediction | lit:565-571 (abstract) |
| Jaspal: preprint; new items; connections of the creator, then early engagement and learned user vectors; no community signal | lit:549-555 (abstract) |
| The Twitter post reports no test of the ranking | txt/twitter2023, read in full |
| Digg has no communities | thesis-plan.md, Limits |
| Live feed and test use one ranking package | `CLAUDE.md`, "Feeds and ranking" |

## 3. Differences between the old text and the sources

- Old: the search found and the chapter discusses all 12 papers. Source (lit:535): the search **stopped** at 12, because of its own rule. The new text says so.
- Old: "four papers were dropped because no abstract or page could be opened". Source (lit:545) lists five, one of them "not opened". The new text says "a few candidates".
- Table 2.1: the column "Engagement" says what the score or model uses, from the same sources as the text; "not named" means that the abstract does not say it.
- Old: DiffNet was used without its limits. Source: random 10% test split and 1000 sampled items per user (txt/wu2019:660-693). The new text names both.
- Old: it missed that one Twitter source uses the engagements of followed accounts (txt/twitter2023:37-45), which is the closest parallel of the engager term.
