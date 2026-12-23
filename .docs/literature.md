# Literature notes (P1) · updated 2026-10-24 · task 2026-10-23-p1-literature

Working notes for P1. Not thesis text.

## 1. Status table

| Ref | Short name | Type | Verified | Read | Opened | Cited in |
|---|---|---|---|---|---|---|
| [1] | Social recommendation review (Tang 2013) | survey | verified | abstract only | 2026-10-24 | not cited |
| [2] | SoRec (Ma 2008) | paper | verified | abstract only | 2026-10-24 | not cited |
| [3] | DiffNet (Wu 2019) | paper | verified | full text | 2026-10-24 | Ch2 |
| [4] | GNN social recommender survey (Sharma 2024) | survey | verified | full text | 2026-10-24 | Ch2 |
| [5] | RealGraph (Kamath 2014) | paper | verified | full text | 2026-10-24 | Ch2, Ch3 |
| [6] | Twitter code (Twitter 2023) | code | verified | full text | 2026-10-24 | Ch2 |
| [7] | Twitter blog (2023) | blog | verified | full text | 2026-10-24 | Ch2 |
| [8] | SocialMF (Jamali 2010) | paper | verified | index record | 2026-10-24 | not cited |
| [9] | Social CF for cold start (Sedhain 2014) | paper | verified | abstract only | 2026-10-24 | not cited |
| [10] | Orkut communities (Chen 2009) | paper | verified | full text | 2026-10-24 | Ch2 |
| [11] | Reddit hot sort (Reddit 2015) | code | verified | full text | 2026-10-24 | Ch3 |
| [12] | Hacker News ranking (Shirriff 2013) | blog | verified | full text | 2026-10-24 | Ch3 |
| [13] | Splitting strategies (Meng 2020) | paper | verified | full text | 2026-10-24 | Ch2, Ch3 |
| [14] | Data leakage (Ji 2023) | paper | verified | full text | 2026-10-24 | Ch2, Ch3 |
| [15] | Sampled metrics (Krichene 2020) | paper | verified | full text | 2026-10-24 | Ch2, Ch3 |
| [16] | Target item sampling (Cañamares 2020) | paper | verified | abstract only | 2026-10-24 | not cited |
| [17] | Coverage and serendipity (Ge 2010) | paper | verified | full text | 2026-10-24 | Ch3 |
| [18] | Tied scores (McSherry 2008) | paper | verified | full text | 2026-10-24 | Ch3 |
| [23] | Influence and correlation (Anagnostopoulos 2008) | paper | verified | index record | 2026-10-24 | not cited |
| [24] | Algorithmic confounding (Chaney 2018) | paper | verified | full text | 2026-10-24 | Ch2 |
| [25] | Are we making progress (Ferrari Dacrema 2019) | paper | verified | full text | 2026-10-24 | Ch2, Ch3 |
| [28] | m-estimate (Cestnik 1990) | paper | verified | index record | 2026-10-24 | Ch3 (name only) |
| [29] | m-estimate in naive Bayes (Castellano 2020) | paper | verified | full text | 2026-10-24 | Ch3 |
| [30] | X For You algorithm (xai-org 2026) | code | verified | full text | 2026-10-24 | not cited |
| [31] | SocRipple (Jaspal 2025) | paper | verified | abstract only | 2026-10-24 | not cited |
| [32] | Community by Design (Weyl 2025) | paper | verified | abstract only | 2026-10-24 | not cited |
| [33] | Interaction strength (Zhou 2024) | paper | verified | abstract only | 2026-10-24 | not cited |
| [34] | Community-aware community recommendation (Jiang 2025) | paper | verified | abstract only | 2026-10-24 | not cited |
| [35] | Social trust and recommender performance (Dadgar 2022) | paper | verified | abstract only | 2026-10-24 | not cited |
| [36] | Social media visibility simulation (Akpinar 2025) | paper | verified | abstract only | 2026-10-24 | not cited |
| [37] | Trust-based recommendation first principles (Stefanopoulos 2025) | paper | verified | abstract only | 2026-10-24 | not cited |
| [38] | Social relationships and historical behaviors (Lee 2022) | paper | verified | abstract only | 2026-10-24 | not cited |
| [39] | Rebalancing social feed (Cinus 2023) | paper | verified | abstract only | 2026-10-24 | not cited |
| [40] | Instagram feed debiasing (Chen 2026) | paper | verified | abstract only | 2026-10-24 | not cited |
| [41] | Engagement and divisive content (Milli 2025) | paper | verified | abstract only | 2026-10-24 | not cited |
| [42] | X feed algorithm field experiment (Gauthier 2026) | paper | verified | abstract only | 2026-10-24 | not cited |
| [43] | SimClusters (Satuluri 2020) | paper | verified | abstract only | 2026-10-24 | not cited |
| [44] | TwHIN (El-Kishky 2022) | paper | verified | abstract only | 2026-10-24 | not cited |
| [19] | Epinions and Ciao (Tang 2011) | data | verified | index record | 2026-10-24 | not cited |
| [20] | Digg data (Lerman 2009) | data | verified | index record | 2026-10-24 | not cited |
| [21] | Significance tests (Smucker 2007) | paper | verified | index record | 2026-10-24 | not cited |
| [22] | Holm correction (Holm 1979) | paper | verified | index record | 2026-10-24 | Ch3 (name only) |
| [26] | PRNGs (bryc 2026) | code | verified | index record | 2026-10-24 | not cited |
| [27] | Reproducible research (Sandve 2013) | paper | verified | index record | 2026-10-24 | not cited |

## 2. Claims

| # | Claim | Status | Evidence |
|---|---|---|---|
| 1 | Each of the 44 references says what its entry says, and each entry records how it was read (full text, abstract only or index record) and when. | supported | the status table (§1) has one row per reference with the depth and the date. The quotes of the Haiku extracts were checked against the extracted text with `checkquotes.py`. The spot checks of Step 25 are in §3: the writer's check of three entries and the author's check of five, which the author handed to Claude, so it is not independent |
| 2 | RealGraph gives directed edge weights between users, learned from past interaction data. The weight is the predicted probability of a future interaction, not a count of past interactions. Super-plan §6 line 294 says "past interaction", which is looser. | supported | [5]: §1 defines the weight as the probability of an interaction from the source to the destination user in the future; §2.2 trains a logistic regression with a binary label on edge and user features; §3.1 gives the AUC per feature group. D1 uses this; Step 24 changes the wording of super-plan §6 line 294 |
| 3 | In the 2023 release at commit `ef4c5eb65e6e04fac4f0e1fa8bbeff56b75c1f98`, home-mixer reads each viewer's RealGraph scores for followed users (top 1000 by score) and attaches the RealGraph edge features of the pair (viewer, author) to each tweet candidate. The files show these as inputs (features); they do not show how a ranker weights them. The Twitter blog [7] (an Internet Archive copy) says that Real Graph is the most important component in ranking In-Network Tweets. The newer release [30] has no RealGraph file and ranks with a transformer. | supported | [6]: `home-mixer/server/src/main/scala/com/twitter/home_mixer/functional_component/feature_hydrator/RealGraphInNetworkScoresQueryFeatureHydrator.scala`, lines 26-40; `home-mixer/server/src/main/scala/com/twitter/home_mixer/store/RealGraphInNetworkScoresStore.scala`, line 18; `home-mixer/server/src/main/scala/com/twitter/home_mixer/functional_component/feature_hydrator/RealGraphViewerAuthorFeatureHydrator.scala`, lines 27-31 and 63-93; [7]: the paragraph on the In-Network source; [30]: README, Overview |
| 4 | The form of the smoothing, (count + m × prior) / (total + m), is the m-estimate of Cestnik (1990), a known technique from classification. Using it for trust and community, and the value of `m`, are our own design. Super-plan §6 line 293 says "not a cited method". | supported | [29]: §2.4, eq. 19, p.6 (a secondary source for [28]); [28]: index record only, the paper was not read |
| 5 | The notes decide each of the three §6 choices with evidence. Smoothing with `m` and one curve instead of three phases are decided in D2. The author term is decided in D1. | supported | D2: the form follows [29] eq. 19; the weight of the prior is `m / (N_u + m)` (algebra on eq. 19); replacing the three phases is our own design. D1: the author term is kept, by analogy with [6] lines 63-93 and [5] §1 |
| 6 | 1 hop is our choice. A hop is one edge of the follow graph. 1 hop is partly a scope choice, because graph neural networks are out of scope (super-plan §9). [3] and [4] speak of layers, not hops. | own design | D4: [3] §3.1, §3.3.1 and Table 4 (§4.4); [4] §5.1 and Table 5; [8] is an index record and is not used |
| 7 | BL0 to BL5 are cheap, well-known baselines, but they are not personalised (BL0 only puts followees first) and are not tuned, so [25] cuts against calling them strong. A small validation grid (PC4) and a count baseline BL6 (PC3) would make the test fairer. There is no learned baseline: the live app has no training data and there is little time, which is a limitation. | supported | [25]: §1 and §2.2; [11]: `r2/r2/lib/db/_sorts.pyx` line 59; [12]: the paragraph on the Arc code; [30]: `README.md`, Overview |
| 8 | The protocol (leave-last-out, full ranking, as-of features, ties) was checked against [13] to [18], item by item against the leakage cases of [14]: the table has 7 rows: 4 are cases of [14] (3 covered by the plan, 1 not applicable) and 3 are our own additions (1 covered, 1 not applicable, 1 gap: tuning on validation items). Full ranking agrees with [15]. The tie rule is fixed and will be tested in E6 ([18]). | supported | D6 and its leakage table; [13] §5; [14] §2.2, §3.2, §4.1 and §5; [15] §4.2 and §8; [17] §2; [18] §1 and §2; [16] is abstract only |
| 9 | W0 is a sanity check: if the hybrid beats BL2 there, there is a bug or a leak (H0). A W1 win shows prediction, not influence, because W1 has no influence by construction. The timestamp shuffle checks the test, not the generator. A simulation shows what can happen under its assumptions, and our worlds model no feedback loop between a recommender and its data. The idea of the shuffle is from [23] (§3.2, read on 2026-12-23): with no influence, the timing of actions should not matter. | own design | D7; [24] §1, §5.1, §5.2 and §5.3; [23] is an index record and is not used |
| 10 | In the search of 2026-10-24 (the six fixed queries on WebSearch and OpenAlex, the cited-by lists of [2], [5] and [9], and four group searches; all runs are in the search log of §7) the abstracts of the papers found do not say that any paper from 2022 or later adds follow trust and community affinity to engagement in one feed ranking. This says something about this search only, not that nobody has done it. The closest paper found is [33] (interaction strength plus group participation; by its abstract a rating-prediction model). The search can miss papers: all 12 recent entries and their "How C2 differs" lines rest on abstracts, [33] is in no index that Crossref or OpenAlex covers, four papers were dropped because no abstract or page opened (TrustGo and three others, listed under "Seen and not added" in §7), and WebSearch returned mostly vendor pages. | supported | the search log and "Seen and not added" (§7); [31] to [42]; the leads in §8 ([43], [44] and EdgeRank) |

## 3. How this file was made

- PDF tool: PDFKit through the compiled `pdftxt` (Swift 5.9.2, source `.docs/works/2026-10-23-p1-literature/pdftxt.swift`, built with `swiftc -framework PDFKit`), tested on [5] (title, authors and the first sentence of the abstract read well) and on [25] (authors and abstract read well, a table and the text of page 3 come out in the right order; the title lost its spaces and PDFKit printed one "CoreGraphics PDF has logged an error" line), 2026-10-24, pass.
- Tools that failed:
  - `swift pdftxt.swift` (interpreted): fails with "Symbols not found: PDFDocument", so the tool is compiled.
- Index sources used to verify: Crossref (`api.crossref.org`), OpenAlex (`api.openalex.org`), the arXiv abstract pages, Semantic Scholar, the journal page of [33], GitHub (commits and raw files), and the Internet Archive (for [19]). DBLP and the ACM Digital Library answered with a bot check or 403, so they were not used. No unofficial copy was used.
- Rules (design §1.3): a reference is `verified` only after its record or page was opened and the details match. A cited row must be `verified` and not `abstract only`. An `index record` supports a name-only citation, never a finding. Read is one of `full text`, `abstract only` and `index record`, and it agrees with the Opened line. A decision that rests on an abstract-only source says so in its Label.
- Haiku extracts: Haiku agents read most sources and ran the searches; Claude checked every quote with `checkquotes.py` against the extracted text, every PDF with `file` and `shasum`, and every pick of §7 against Crossref, arXiv or the journal page. The extracts are in `.docs/works/2026-10-23-p1-literature/extracts/`.
- Spot check 2026-10-24, writer: [34], [3], [8]. The entries were compared with their sources again. [3] matches: Table 4 prints K = 1 as 2.50% (Yelp) and 2.96% (Flickr) below K = 2 on HR@10, and the sentence "DiffNet reaches the best performance when K= 2" is in §3.3.1. [8] matches its Crossref record (authors, title, RecSys 2010, pp. 135-142). [34] had a gap: the Says line left out the model CASO that the arXiv abstract names. It was fixed, and the entry was compared again.
- Spot check 2026-10-24, author: [30], [14], [37], [27], [31]. The author handed this check to Claude, who wrote the entries, so it is not an independent check. Claude compared the Says and Anchor lines with the sources again. [30]: the README sentence "Both are ranked together by the same model." is there, and the commit is still the HEAD. [14]: the sentence with 89.5% is on page 17, in §4 (§4.2), the timeline scheme is §5, and the four models and four data sets are as written. [37]: title, authors, year, journal and the abstract match the Says line. [27]: authors, title, journal, volume and issue match Crossref. [31]: title, authors, year and the abstract (including the 36% gain) match the arXiv page. No mismatch was found.
- Needs full text (for the author): [1] Tang 2013 (Springer sells the PDF), [8] Jamali 2010 (no legal copy found), [2] Ma 2008 (ACM 403, repository needs a login), [9] Sedhain 2014 (repository copy embargoed), [16] Cañamares 2020 (closed access), [28] Cestnik 1990 (closed access), [21] Smucker 2007 (super-plan §5 states a finding of it), [23] Anagnostopoulos 2008 (no open copy found). The recent work [31] to [44] is abstract only: read the ones that Chapter 2 will cite for a finding, the closest work first ([31], [32], [33], [39], [40]).

## 4. Core papers

### [1] Social recommendation review (Tang 2013)
#### Reading guide
Could not be opened on 2026-10-24. This guide is from the abstract only.
1. How does the review define social recommendation, and which kinds of social information does it name (trust, friends, follows)?
2. How does it split memory-based and model-based social recommenders, and where does it put trust and its propagation?
3. Which positive and negative experiences does it report for social recommendation, and does it cover users with no history?

- Opened: 2026-10-24, abstract only [Springer landing page of DOI 10.1007/s13278-013-0141-9; the PDF is sold ("Buy article PDF"), so no full text was read]
- Says: a review of social recommender systems by Jiliang Tang, Xia Hu and Huan Liu (Social Network Analysis and Mining 3(4), pp. 1113-1133). The abstract says it gives formal definitions, sorts systems into memory-based and model-based ones, and reports findings from positive and negative experiences and research directions.
- For us: Chapter 2 background on social recommendation and D2 (users with no history). The abstract names no trust formula, hop count or cold-start result, so it supports no decision.
- Cited in: not cited

### [2] SoRec (Ma 2008)
#### Reading guide
Could not be opened on 2026-10-24. This guide is from the abstract only.
1. How does SoRec use the social network together with the rating records, and which factors do the two sources share?
2. How is the strength of a social link between two users defined or normalised?
3. How well does it do for users with few or no ratings, compared with the methods it is tested against?

- Opened: 2026-10-24, abstract only [Semantic Scholar record of DOI 10.1145/1458082.1458205; the ACM page answered 403 and the University of Galway repository copy needs a login, so no full text was read]
- Says: SoRec is a rating-prediction method by Hao Ma, Haixuan Yang, Michael R. Lyu and Irwin King (CIKM 2008). The abstract says it is a factor analysis approach based on probabilistic matrix factorization that uses both the users' social network and their rating records, that it scales linearly with the number of observations, and that it helps most when users have made few or no ratings.
- For us: D1 (trust) and D2 (users with no history). The abstract gives no link formula, no data set and no numbers, so it supports no decision.
- Cited in: not cited

### [5] RealGraph (Kamath 2014)
#### Reading guide
- Read: the abstract, §1, §2.1 to §2.3, §3.1 and §3.2. Skip: §4 (related work).
1. How does the paper define the weight of an edge between two users: a count of past interactions, or something else? (answer in §1)
2. What data and what model produce the weight, and what is the training label? (answer in §2.2)
3. How do the authors check that the weights are good, and how strong is that check? (answer in §3)

- Opened: 2026-10-24, full text [ueo-workshop.com PDF, UEO '14 workshop paper with no version number, sha256 1ecfd151c66e]
- Says: a framework at Twitter that gives each one-way tie between two users a weight. The weight is defined as the probability of an interaction from the source user to the destination user in the future (§1). It is learned with a logistic regression on edge features and on the features of both users, from past interaction data, with a binary label (§2.2). The weights are checked with AUC per feature group (Table 1, §3.1) and with a small survey of top-20 followings, which the authors call a preliminary result (§3.2). Twitter uses them for user recommendation and a "Circle of Trust" (§2.3).
- For us: D1 (trust) and the author term, and claim 2. Our trust is a plain smoothed frequency of past positives (super-plan §6), a simpler idea in the same spirit: RealGraph predicts a future interaction with a learned model. The paper has no smoothing or prior for users with few interactions (the only regularisation is the global L2 term of the model, §3.1). The paper does not say "at KDD"; it names "UEO '14 New York" on page 1.
- Cited in: Ch2, Ch3 (trust term)
- Anchor: §1, the weight is "defined as the probability of any inter- action going from the edge source to the edge destination in the future" (line break of the PDF kept in the quote).
- Against us: the weight is learned from many features and trained to predict a future interaction. We must say "in the spirit of RealGraph", not "the same as RealGraph".

### [9] Social CF for cold start (Sedhain 2014)
#### Reading guide
Could not be opened on 2026-10-24. This guide is from the abstract only.
1. How do the neighbourhood-based methods use side information (demographics, Facebook friends, page likes) for a user with no purchases?
2. How are friends weighted or combined, and is there any smoothing for users with few friends?
3. By how much does the best method beat the most-popular, demographic and friends baselines, and on which metrics?

- Opened: 2026-10-24, abstract only [ANU research portal record of DOI 10.1145/2645710.2645772; the repository PDF is embargoed until 2037-12-31 and the ACM page answered 403, so no full text was read]
- Says: Suvash Sedhain, Scott Sanner, Darius Braziunas, Lexing Xie and Jordan Christensen (RecSys 2014) study recommendation for users who have bought nothing yet but share side information such as demographics or social network data (Facebook friends, page likes). They write neighbourhood-based methods in a matrix algebra framework that needs no purchase data for the target user. On 30,000 users and 80,000+ books, the abstract reports that Facebook page likes give up to a 3-fold gain in mean average precision and up to 6-fold gains in Precision@k and Recall@k over the most-popular-item, demographic and Facebook-friend recommenders.
- For us: D2 (users with no history), the closest cold-start paper. The abstract gives no weighting formula and no smoothing, and the abstract gives no number for each baseline (up to a 3-fold gain in mean average precision over the most-popular-item, demographic and Facebook-friend recommenders), so it supports no decision.
- Cited in: not cited

### [15] Sampled metrics (Krichene 2020)
#### Reading guide
- Read: §1, §3, §4.1, §4.2, §6.2, §7 and §8. Skip: §5 (the correction formulas) and §9.
1. What does it mean that a sampled metric is inconsistent with the exact metric? (answer in §4.1)
2. Which metric stays consistent under sampling, and what happens to the others? (answer in §4.2)
3. Does the paper advise to avoid sampling or to correct it, and what does the correction cost? (answer in §7)

- Opened: 2026-10-24, full text [ACM open-access PDF saved by the author, KDD '20 version, sha256 5212f092b6ae]
- Says: metrics computed on a small random sample of items can disagree with the exact metrics, even on average (§1, §4.1). Only AUC stays consistent; for the other metrics a sampled score can rank two models in the opposite order (§4.2). In a MovieLens 1M experiment with 100 sampled items, the sampled metrics rank the models differently from the exact metrics (Table 3, §6.2). Corrected estimators lower the bias but add variance (§5.3). Advice: avoid sampling as much as possible (§8); if it is needed, use a correction and several seeds (§7).
- For us: D6, the protocol. It supports ranking the full pool for each user and reporting no sampled metrics. The paper gives no cost numbers for full ranking on a large catalogue (§4), so the cost for our pool is our own check.
- Cited in: Ch2, Ch3 (full ranking)
- Anchor: §8, "sampling should be avoided as much as possible during evaluation."

## 5. Design decisions

### D1. Trust
- Question: How much should a follow count (trust), and should it fade over time?
- Decides: The trust formula (§6)
- Options: (a) trust is the share of u's earlier positives that went to f's posts, smoothed with `m` (super-plan §6, D2); (b) a learned weight, as RealGraph does: a logistic regression on many edge and user features ([5] §2.2); (c) a plain follow: every followee counts the same.
- Evidence:
  - [5] §1: the weight of a directed pair is "defined as the probability of any inter- action going from the edge source to the edge destination in the future". §2.2: it is learned with a logistic regression and a binary label. §2.1: "we decay historical interaction values" and an edge is removed when its latest interaction is too old. §2.1.1: one feature is a daily exponentially decayed count.
  - [6] `home-mixer/server/src/main/scala/com/twitter/home_mixer/functional_component/feature_hydrator/RealGraphViewerAuthorFeatureHydrator.scala`, lines 27-31 and 63-93 at commit `ef4c5eb65e6e04fac4f0e1fa8bbeff56b75c1f98`: the RealGraph features of the pair (viewer, author) are attached to each tweet candidate. They are inputs; the code does not show their weights.
  - [7] the paragraph on the In-Network source: the most important component in ranking In-Network Tweets is Real Graph, a model that predicts the likelihood of engagement between two users, and the In-Network source ranks followed users' tweets with a logistic regression model. This is a statement by Twitter, with no formula.
  - [2] abstract only: uses the social network and the ratings together in a matrix factorization; the abstract has no link formula.
  - [8] index record: only the title was seen, which names trust propagation in a matrix factorization.
- Domain gap:
  - [5] task: ranking users to follow and similar uses (§2.3). Data: Twitter interaction logs. Graph: directed and weighted. Learned (§2.2). Ours is a heuristic count for ranking posts.
  - [6] task: ranking tweets for a timeline. Data: Twitter production data. Graph: the pair (viewer, author) as a per-candidate input. The ranker that uses it is not in the files, so learned or heuristic is unknown.
  - [2] task: predicting ratings. Data: ratings with a social network (abstract only). Graph: not stated. Learned (a probabilistic matrix factorization).
  - [8] from the title only: a matrix factorization with trust propagation, so learned. Task, data and graph were not read.
- Fade over time: options are none, a half-life or a window. The §6 formula has none. [5] decays old interactions (§2.1) and drops old edges, so [5] cuts against "none". The core formula keeps no fade, to avoid a new parameter that super-plan §7 does not hold. PC2 asked the author, who chose none on 2026-10-24.
- Author term (DW5): a post by a followee that nobody has engaged with yet gets no score from the friends' sum, so the term `[u follows author(p)] · trust(u, author(p), t)` is kept. [6] also attaches the viewer-author pair as features to every candidate (lines 63-93), and [7] says that Real Graph is the most important component in ranking In-Network Tweets. E4 shows what the term adds.
- Claims 2 and 3: [5] says "probability of a future interaction", not "past interaction", so the super-plan wording is looser (claim 2; Step 24 changes line 294). The code of [6] shows features, not weights, and [7] says that Real Graph is the most important component in ranking In-Network Tweets (claim 3, §2).
- Against: [5] decays old interactions and learns its weight; ours does not decay and is a plain smoothed count, so we may say "in the spirit of RealGraph", not "like RealGraph". [30] ranks with a transformer and has no RealGraph file, so production may have moved to a learned model. The search of §7 found recent work on weights between users: [33] defines an interaction strength between users, and [35] proposes a similarity measure and a simple link-prediction method for social trust. Both are abstract only, and the abstracts do not say whether the weights are learned, so [35] may be closer to our trust than a learned weight. [39] re-weights the followed accounts for another goal (abstract only). The abstracts name no smoothed count of past engagement.
- Label: by analogy (abstract only)
- Choice: option (a), with the author term. By analogy with [5] for weighting a directed user pair by past interaction, and with [6] for using the (viewer, author) pair as an input for every candidate. No fade in the core formula.
- Status: decided
- Result: `trust(u, f, t)` and the author term as in super-plan §6, with every event strictly before t. No fade: the author decided this on 2026-10-24 (PC2). Chapter 3 names the missing fade as a limitation.
- Feeds: super-plan §6 (`trust` and the author term)
- Author's note:

### D2. No history
- Question: How do we help users with no history yet?
- Decides: The prior `m` and its form (§6)
- Options: (a) smoothing with `m`, one smooth curve: trust = (n_uf + m / |F_u|) / (N_u + m), as in super-plan §6; (b) no smoothing: trust = n_uf / N_u, which is 0/0 when N_u = 0, so users with no history need a separate rule; (c) the three cold-start phases of the Orientation, with a fixed rule per phase.
- Evidence:
  - [29] §2.4, eq. 19, p.6: the m-estimate of a probability is (count + m × prior) / (total + m). The prior is the class prior, estimated with Laplace's law of succession (p.7). The weight of the prior is m / (total + m), which is algebra on eq. 19. [29] p.7: a higher level of noise needs a higher m.
  - [28] index record: [29] says that Cestnik 1990 introduced this estimate. The paper itself was not read. The name "m-estimate" came later, from Cestnik and Bratko 1991 ([29], footnote on p.2).
  - [9] abstract only: cold-start users who share side information; Facebook page likes gave up to a 3-fold gain in mean average precision over the most-popular-item, demographic and Facebook-friend recommenders; the abstract gives no number for each baseline and no weighting or smoothing formula.
  - [1] abstract only: nothing on users with no history.
- Mapping: our trust has the same shape as, but differs in some parts from, the m-estimate of [29] eq. 19:

| Part | m-estimate | Our trust (super-plan §6) |
|---|---|---|
| count | n_c: events with outcome c | n_uf: u's earlier positives on f's posts |
| total | n: all events | N_u: all of u's earlier positives |
| prior | p: the prior probability of c ([29] estimates it with Laplace's law) | one over the number of followees: an even split, not estimated |
| support | the outcomes cover all n events, so the estimates sum to 1 | the prior covers followees only, but N_u also counts positives on other posts, so trust summed over followees is at most 1 |

  The same holds for `community`, whose prior covers only u's communities. [29] is a classification paper, so the comparison is by analogy.
- Against: [29] p.9: Cestnik gave no recommended value of m, so `m` has no value from theory and must be swept (E4). [29] p.2: the original experiments were very small (four data sets, no added noise). [29] is about class probabilities in a classifier, not about ranking posts. [9] (abstract only): page likes gave up to a 3-fold gain over three baselines, one of them based on Facebook friends. The abstract gives no number for that baseline alone, so it is only a hint that friend-based trust may help less than hoped. [37] (abstract only) says item ratings are more influential than trust in collaborative filtering, so trust-based smoothing may help less than hoped. [31] and [38] (abstract only) are recent cold-start work that uses social signals; both are learned models.
- Label: by analogy (abstract only)
- Choice: option (a), one curve and no phases. By analogy with [29] for the form. The value of `m` is not cited, and replacing the three phases by one curve is our own design.
- Status: decided
- Result: `trust(u, f, t) = (n_uf + m / |F_u|) / (N_u + m)` and the same form for `community`, as in super-plan §6. The weight of the prior is `m / (N_u + m)`. P5 implements these, and E4 sweeps `m` (super-plan §7). The wording fix PC1 was applied in super-plan 0.6.
- Feeds: super-plan §6 (smoothing), super-plan §7 (`m`)
- Author's note: Zhai and Lafferty 2001 (a lead from memory) was checked as a record only (SIGIR 2001, DOI 10.1145/383952.384019). No legal full text was found, so it is not used.

### D3. Community
- Question: Is community membership a useful signal, and in what form?
- Decides: The community term (§6)
- Options: (a) membership as a signal for posts, with the form of super-plan §6: u's earlier positives in the post's community, plus a membership prior; (b) membership only, as a 1 or 0, as [10] uses it; (c) no community term.
- Evidence:
  - [10] §3.1: communities are recommended "based on his joined communities", so membership is the only input. §3.2: it enters as 1 (join) or 0 (not join). §6: counts of other activity are left as future work.
  - [10] §5.1.1: the data has 492,104 users and 118,002 communities. The abstract: LDA is better for lists of 4 or more communities, and ARM is a bit better for up to 3.
  - [10] has no friend data and no posts.
- Against: [10] recommends communities, not posts, so it says nothing about a post ranking. Its evaluation ranks the withheld community among 1000 sampled ones (§5.1.2); [15] §4.2 says that sampled metrics can be inconsistent with the exact ones. [10] is Orkut data of one period and one language (§5.1.1). [34] (abstract only) recommends communities, not posts, and says social recommendation models made for regular items fail for communities. [32] (abstract only) is a design proposal with no test.
- Pool effect: today community posts are excluded from home and Explore (super-plan §3). The shared pool lets approved community posts in (super-plan §5), so two effects mix: the pool itself changes, and the community term acts on it. This affects every comparison of numbers across pool definitions, for example production BL2 against the BL2 of the evaluation. It does not affect comparisons inside one pool (H against BL2, H against H-follow), which all rank the same pool.
- Strength: weak
- Label: by analogy (abstract only)
- Choice: keep the `community` term of super-plan §6. By analogy with [10], which shows that membership helps to recommend communities. The form with u's earlier positives in the community, and its use for posts, are our own design.
- Status: decided
- Result: `community(p, u, t)` as in super-plan §6, with every event strictly before t. E4 and the H-follow and H-comm ablations show what it adds. The support is weak: [10] is about communities and not posts, and the evidence here is synthetic.
- Feeds: super-plan §6 (`community`) and §5 (the pool)
- Author's note:

### D4. Hops
- Question: Should influence reach friends of friends (2 hops)?
- Decides: 1 hop or 2, and the Chapter 2 argument for the choice
- Options: (a) 1 hop: only the accounts u follows count (super-plan §6); (b) 2 hops: also the accounts that those accounts follow, with trust multiplied along the path; (c) a learned diffusion over K layers, as in [3] (out of scope, super-plan §9).
- Definition: a hop is one edge of the follow graph. 1 hop reaches the accounts u follows. 2 hops also reach the accounts that those accounts follow. The sum over followees who engaged and the author term of super-plan §6 use 1 hop. [3] and [4] speak of layers, not hops: [4] never uses the word, and [3] only hypothesises a link to k-hop neighbours (§4.4). A layer is therefore not the same as a hop here.
- Evidence:
  - [3] §3.1: each user embedding is mixed with the embeddings of the users it trusts, for K steps (layers). §3.3.1 and Table 4 (§4.4): K = 2 is best on Yelp and Flickr. On HR@10, K = 1 is 2.50% (Yelp) and 2.96% (Flickr) below K = 2, and K = 3 drops again. The paper sets K = 2 (§4.1). The NDCG value printed for Yelp with K = 1 looks like a typo, so only HR@10 is used.
  - [4] §5.1 and Table 5: oversmoothing is listed as a known issue of GCN and graph attention encoders. §5.4 only defines K as the number of layers. The survey gives no best number of layers.
  - [8] index record: only the title was seen (trust propagation), so it is not used.
- Against: in [3] §4.4, 2 layers beat 1 by 2.50% (Yelp) and 2.96% (Flickr) on HR@10, so 1 hop leaves a gain unused in that setting. The comparison is by analogy, because [3] learns embeddings and our trust is a heuristic count. The search of §7 was not aimed at hops: it found no recent paper that compares 1 and 2 hops for a heuristic score.
- Scope: 1 hop is partly a scope choice. Graph neural networks such as [3] are out of scope (super-plan §9). A 2-hop heuristic needs a rule for the trust of a friend of a friend, and no source in this file gives one.
- Chapter 2 argument: we use 1 hop. In [3] §4.4, 2 diffusion layers beat 1 by 2.50% and 2.96% on HR@10, but that model learns embeddings, and [4] §5.1 lists oversmoothing as a known issue of the GCN and graph attention encoders. Our trust is a heuristic count. A learned diffusion is out of scope, so 2 hops are named as a limitation and as future work.
- Label: against (abstract only)
- Choice: option (a), 1 hop. Own design. [3] cuts against it for a learned model; the choice rests on scope (super-plan §9) and on the heuristic form of our trust.
- Status: decided
- Result: 1 hop in the `social` term and in the author term (super-plan §6). 2 hops is a limitation named in Chapter 2.
- Feeds: super-plan §6 (`social`); the Chapter 2 argument (super-plan §9)
- Author's note:

### D5. Baselines
- Question: Are the baselines strong enough?
- Decides: BL4, BL5 and BL6 (§5)
- Options: (a) BL0 to BL5 as in super-plan §5, run as they are; (b) the same baselines, with BL2, BL4 and BL5 tuned on the validation split with a small grid, plus a plain count baseline BL6; (c) add a learned baseline.
- Evidence:
  - [25] §1: of 18 neural methods it could reproduce 7, and in 6 of the 7 the neural method did not consistently beat simple, well-tuned baselines; in one case a most-popular recommender was best on some accuracy measures. §2.2: the baselines were tuned with a Bayesian search of 35 cases each.
  - [11] `r2/r2/lib/db/_sorts.pyx` line 59 at commit `753b17407e9a9dca09558526805922de24133d53`: the hot score is the sign of the net votes times log10 of the larger of |net votes| and 1, plus the post time minus 1134028003 seconds, divided by 45000. This is the form of BL4.
  - [12] the paragraph that starts "In case you don't read Arc code": the score is (votes - 1)^0.8 / (age in hours + 2)^1.8 times penalty factors, with gravity 1.8. This is the form of BL5. The penalties are ignored there (super-plan §5).
  - [30] `README.md`, Overview: the newer release ranks all posts with a transformer.
- Against: [25] cuts against the plan. It shows that well-tuned, simple, personalised baselines often beat new methods. BL0 to BL5 are not personalised (BL0 only puts followees first) and are not tuned, so they may be weak. [30] says the newer production ranking is a learned model, so beating hand-made scores like [11] and [12] does not show a gain over production. [40] (abstract only) describes a production feed ranker as a weighted sum of engagement predictions from a value model. Its abstract says nothing about hand-made formulas like BL4 and BL5, so whether they are weaker than production is our inference.
- Why no learned baseline: the live app has no training data, and there is little time. A learned social baseline (SoRec, SocialMF) is out of scope (super-plan §9). This is a limitation. "Interpretability" is a design preference, not a tested claim.
- Tuned and not tuned: the hybrid H is tuned on the validation split (`m`, α and β in E4). BL0, BL1 and BL3 have nothing to tune. BL2, BL4 and BL5 are fixed formulas today. PC4 adds a small validation grid for their time or age parameters, so that H is not the only tuned method. The grid sizes are frozen values (super-plan §7), set in P5. BL2 also stays as the production score, in its own row.
- BL6: H-follow with every trust weight set to 1 (engagement plus α times the follow of the author plus the number of followees who engaged), to show what the trust weights add over a plain count (PC3). A count alone would be mostly ties and would lose easily, so the engagement term stays.
- Label: consistent only (abstract only)
- Choice: keep BL0 to BL5, and add the grid (PC4) and BL6 (PC3). Consistent with [25]: tuned and simple baselines are the fair test. [25] backs the principle of fair tuning. It studies neural top-n recommenders, not feed formulas, so it does not show that BL4 and BL5 are weak.
- Status: decided
- Result: BL0 to BL5 as in super-plan §5 on the same pool, plus BL6 and a small validation grid for BL2, BL4 and BL5. The author decided PC3 and PC4 on 2026-10-24. No learned baseline; the limitation is named in Chapter 3.
- Feeds: super-plan §5 (methods), super-plan §7 (grid sizes)
- Author's note:

### D6. Protocol
- Question: How do we split and measure without bias?
- Decides: The protocol (§5)
- Options: (a) the protocol of super-plan §5: as-of temporal leave-last-out per user, full ranking, no sampled negatives; (b) a global temporal split, with one time point for all users ([13] §5, [14] §5); (c) a random split.
- Evidence:
  - [13] §2: leaving out each user's last item can leak future evidence into training. §4: the ranking of the models changes with the split. §5: the global temporal split should be the default.
  - [14] §1 and §2.2: training interactions that happen after the test instances are a source of leakage, for leave-last-out and for random splits. §4.1: models then recommend items that did not exist yet. §4.2: the change in accuracy is as large as 89.5%, with no particular pattern, and the order of the models changes between data sets (Table 6). §5: a timeline scheme is proposed. The preprint says this; the journal copy was not read.
  - [15] §1 and §4.2: sampled metrics can be inconsistent with the exact ones, even on average; only AUC is consistent. §8: sampling should be avoided as much as possible.
  - [16] abstract only: results with reduced target sets often contradict the results with large ones, and minimum sets distort pairwise comparisons.
  - [17] §2: catalogue coverage is the share of available items that the system ever recommends, measured over recommendation sessions. The paper has no experiments.
  - [18] §1 and §2: with tied scores, the order of the tied results can change a ranking measure. The authors give tie-aware versions of six measures that average over all tie orders, in closed form and deterministically (§2), at about the cost of the usual measures (§4).
- Against: [13] §5 recommends the global temporal split as the default, and [14] §5 prefers its timeline scheme to leave-last-out alone. Our test time `t_u` differs per user. The as-of features of super-plan §5 apply the same principle (nothing after `t_u` is used for u), but the tuning of `m`, α and β is a gap (see the table). The search of §7 was not aimed at offline protocols and found no recent paper on them. [38] (abstract only) reports cold-start users as a separate group, like our history buckets.
- Leakage table: each case of [14] against the protocol of super-plan §5.

| Leakage case ([14] section) | Our protocol (super-plan §5) | Status |
|---|---|---|
| Training interactions that happen after the test instances (§1) | every feature for u uses only events strictly before `t_u`, and nothing is trained on later events | covered by the plan, to be tested by the P5 leakage test |
| Leave-last-out with a collaborative model: similar users' later items are future for u's test point (§2.2) | as-of features use other users' events only before `t_u`, and the scores are heuristics with no collaborative model | covered by the plan, to be tested by the P5 leakage test |
| Random split by ratio or by user (§2.2) | not used: the split is a per-user temporal leave-last-out | not applicable |
| Recommending items that do not exist yet at the test time (§4.1) | the pool holds posts created before `t_u` | covered by the plan, to be tested by the P5 leakage test |
| Duplicated interactions (§3.1; [14] removes them in preprocessing and does not call them leakage) | the test item is a post the user had not touched before, and the pool drops the user's earlier positives | not applicable |
| Tuning on the validation items of the test users (§3.2; [14] does not call it leakage) | the validation item is the one before the test item of each user, so tuned values (`m`, α, β) can use events later than another user's test time | gap |
| Features built from future data (not a case in [14]; the whole text was searched) | as-of features are our own rule (super-plan §5) | covered by the plan, to be tested by the P5 leakage test |

- Pool and sampling: the pool is a rule-based filter, not a random sample: posts that are not deleted, are approved, were created before `t_u`, are inside the window W, are not blocked, newest N_max first (super-plan §5). So the inconsistency of [15] for random negatives does not apply directly. But the pool is a reduced candidate set, and [16] (abstract only) says that reduced target sets can contradict the result with large ones, so W and N_max may matter. PC6 adds a second run with a larger pool (E8).
- Left-out users: super-plan §5 reports the number of users whose test post is not in the pool, in total. H1 is about users with 0 to 4 earlier interactions (super-plan §1), so a total hides a bias in that bucket. PC7 adds the number per history bucket.
- Ties: [18] shows that tied scores make a metric depend on an arbitrary order. The fixed rule `(scoreFixed desc, postId desc)` is deterministic, and E6 repeats the run with the reversed rule (super-plan §5). If E6 changes the ranking of the methods, the results are reported with the tie-aware measures of [18].
- Coverage: Coverage@K of super-plan §5 follows the idea of catalogue coverage in [17] §2. [17] gives only the definition, no experiment.
- Label: consistent only (abstract only)
- Choice: option (a), the protocol of super-plan §5, and PC5 to close the tuning gap. Consistent with [14] and [13] on the principle that nothing after the test time is used for a user, with [15] on full ranking with no sampled negatives, and with [18] on a fixed tie rule that is tested (E6).
- Status: decided
- Result: the protocol of super-plan §5 with the changes below. The table above has 7 rows: 4 are cases of [14] (3 covered by the plan, 1 not applicable) and 3 are our own additions (1 covered, 1 not applicable, 1 gap). The table shows the protocol as it was before the changes. The author decided on 2026-10-24: PC5 closes the gap (one global cut time T), PC6 adds the pool run (E8), PC7 adds the left-out users per history bucket, and PC8 fixes the wording on as-of features.
- Feeds: super-plan §5 (split, pool, ties, metrics)
- Author's note:

### D7. Built into the data
- Question: How do we show the result is not built into the data?
- Decides: Worlds W0 and W1, the shuffle test (P3, E5)
- Options: (a) the null world W0, the latent-homophily world W1 and the timestamp shuffle in E5, as in super-plan §7; (b) W0 only; (c) public data only (P4).
- Evidence:
  - [24] §5.1: a simulation of 100 users over 1,000 time intervals with six methods (popularity, content filtering, matrix factorization, social filtering, random and ideal). §5.2: repeated training on data that the recommender helped create makes users more alike, without a gain in utility. §1, Figure 1 caption: "Confounding occurs when a platform attempts to model user behavior without accounting for recommendations." §5.3: it assumes a fixed utility for each user and item. All data are simulated.
  - [23] §1, §3.2, §5.3 (open copy, read on 2026-12-23): proposes the shuffle test. If influence is not a source of correlation, the timing of actions should not matter, so shuffled time stamps should give about the same correlation. On Flickr tags the two were almost equal.
- What a W1 win means: in W1, follows and interactions both come from shared interests, and there is no influence (super-plan §7). If the hybrid beats BL2 in W1, the social term predicts better. That is prediction, not influence. Whether follows influence what users do cannot be read from W1.
- The shuffle test checks the test, not the generator: a pass or a fail of the timestamp shuffle (E5) says whether the evaluation reacts to time order. It does not say whether the generator built the social signal into the data. This is our reading.
- RQ2 thresholds: they are "in generator units" until they are calibrated to real data (task `p1-dataset-selection`, `.docs/datasets.md`: the generator targets are in its section 6, mean followees 12.89 and mean favorites per user 13.51 from Flickr WWW 2009; the thresholds stay "not calibrated" until P3 and the author decide).
- Against: [24] says what can happen under stated assumptions, and it models a feedback loop between a recommender and its logged data. Our worlds make interactions from interests, follows and memberships, not from a ranking algorithm, so a feedback loop is not modelled. Real data may differ. [42] (abstract only) is a field experiment on X; it shows effects on behaviour that an offline test on synthetic data cannot show.
- Label: by analogy (abstract only)
- Choice: option (a), with W0, W1 and the shuffle in E5. By analogy with [24]: a simulation shows what can happen under its assumptions, not what happens in a real system.
- Status: decided
- Result: W0 must not favour the hybrid (H0). A W1 win is reported as prediction, not influence. The shuffle is reported as a check of the test. RQ2 thresholds are written "in generator units" until calibrated.
- Feeds: P3 worlds and E5 (super-plan §7)
- Author's note:

## 6. Other references

### [3] DiffNet (Wu 2019)
- Opened: 2026-10-24, full text [arXiv 1904.10322v1, sha256 8ff64645267c]
- Says: Le Wu, Peijie Sun, Yanjie Fu, Richang Hong, Xiting Wang and Meng Wang, "A Neural Influence Diffusion Model for Social Recommendation" (SIGIR 2019; the model is called DiffNet). Each user embedding is mixed with the average embedding of the users it trusts, repeated for K steps (§3.1). K = 2 is best (§3.3.1). On Yelp and Flickr, K = 1 is 2.50% and 2.96% below K = 2 on HR@10, and K = 3 drops again (Table 4, §4.4). The paper has no formal definition of a hop; §4.4 only hypothesises a link to k-hop neighbours.
- For us: D4. It is a neural embedding model, not a count, so its depth result is by analogy only.
- Cited in: Ch2
- Anchor: §4.4, Table 4: HR@10 for K = 0 to 3, with K = 2 best on both data sets.

### [4] GNN social recommender survey (Sharma 2024)
- Opened: 2026-10-24, full text (§1, §4.1.2–4.1.3, §5.1–5.1.3, §5.4, §6.3, §7, §8) [arXiv 2212.04481v3, the preprint (volume and issue are not shown, so it may differ from the ACM copy), sha256 ed3630bc5228]
- Says: Kartik Sharma and six co-authors review GNN-based social recommender systems. They annotate 2,151 papers with the PRISMA framework and identify 84 on GNN-based social recommenders (abstract). Table 5 (§5.1) compares encoders: GCN and graph attention encoders list oversmoothing as a known issue. The word "hop" never appears in the text, and no best number of layers is given.
- For us: D4. Only the parts named in Opened were read, so it can support a statement only about those sections.
- Cited in: Ch2
- Anchor: §5.1, Table 5: the Known Issues column lists oversmoothing for the GCN and GANN rows.

### [6] Twitter code (Twitter 2023)
- Opened: 2026-10-24, full text [github.com/twitter/the-algorithm, commit ef4c5eb65e6e04fac4f0e1fa8bbeff56b75c1f98 (2023-03-31, "Twitter Recommendation Algorithm"); the three files named below were read in full]
- Says: in `home-mixer`, `RealGraphInNetworkScoresQueryFeatureHydrator` reads the viewer's RealGraph scores for followed users from the dataset `real_graph_scores_in` (`RealGraphInNetworkScoresStore`), keeps the top 1000 by score and stores them as the query feature `RealGraphInNetworkScoresFeature`. `RealGraphViewerAuthorFeatureHydrator` attaches the RealGraph edge features of the pair (viewer, author) to each tweet candidate as a `DataRecord` feature. The files show these scores as inputs. They do not show how a ranker weights them.
- For us: D1 (trust and the author term) and claim 3. Super-plan §6 says the open-source ranking "uses it for in-network tweets"; the code shows only that the scores are features. The same three files differ at the later HEAD `c54bec0d4e029fe34926ef3258a86ccacc0d0182` (2025-09-03; 52, 14 and 2 changed lines), so claims name the 2023 commit. A Haiku agent read the HEAD versions of these and three more files (`extracts/06.md`).
- Cited in: Ch2
- Anchor: `home-mixer/server/src/main/scala/com/twitter/home_mixer/functional_component/feature_hydrator/RealGraphViewerAuthorFeatureHydrator.scala`, lines 27-31 and 63-93 at the commit above.
- Against us: the newer release [30] ranks posts with a transformer and has no RealGraph file in its tree, so production may have moved to a learned model.

### [7] Twitter recommendation blog (Twitter Engineering 2023)
- Opened: 2026-10-24, full text [Internet Archive copy of the post, snapshot 20240508043115 of blog.twitter.com/engineering/en_us/topics/open-source/2023/twitter-recommendation-algorithm; the post is dated 31 March 2023 and was read in full, sha256 75bdb889ca56]
- Says: the post introduces the For You timeline. Candidates come from people the user follows (In-Network) and from others (Out-of-Network), about half and half on average. The In-Network source ranks the tweets of followed users with a logistic regression model, and the post says that the most important component in that ranking is Real Graph, a model that predicts the likelihood of engagement between two users. The Out-of-Network sources include SimClusters, which discovers communities, and the final ranking uses a neural network of about 48M parameters that predicts the probability of ten engagement labels.
- For us: D1 and claim 3. It is a primary statement from Twitter that a user-to-user engagement score is the main part of the in-network ranking. It does not give a formula. The first attempts on 2026-10-24 returned HTTP 429 and `blog.x.com` returned 403; the Internet Archive copy opened later the same day.
- Cited in: Ch2
- Anchor: the paragraph that starts "The most important component in ranking In-Network Tweets is Real Graph".

### [8] SocialMF (Jamali 2010)
- Opened: 2026-10-24, index record [Crossref record of DOI 10.1145/1864708.1864736; the ACM page is paywalled and no legal full text was found]
- Says: Mohsen Jamali and Martin Ester, "A matrix factorization technique with trust propagation for recommendation in social networks", RecSys 2010, pp. 135-142 (Crossref). No abstract or text was read, so nothing is claimed about the method.
- For us: D1 and D4 (trust and hops). The title names trust propagation, but a title supports no decision.
- Cited in: not cited

### [10] Orkut communities (Chen 2009)
- Opened: 2026-10-24, full text [web-archive.southampton.ac.uk/www2009.eprints.org, the WWW 2009 conference archive PDF (proceedings version; its copyright line allows classroom and personal use), sha256 988e0831f21d]
- Says: Wen-Yen Chen, Jon-Chyuan Chu, Junyi Luan, Hongjie Bai, Yi Wang and Edward Y. Chang (WWW 2009, pp. 681-690) compare association rule mining (ARM) and latent Dirichlet allocation (LDA) for recommending Orkut communities to a user from the communities the user has joined (§3.1, §3.2). The data has 492,104 users and 118,002 communities (§5.1.1). Each user's evaluation set is one withheld community plus 1000 random communities the user has not joined (§5.1.2). The abstract says LDA is better for lists of 4 or more communities and ARM is a bit better for lists of up to 3.
- For us: D3 (community). The method uses membership only, as 1 or 0 (§3.2, §6). It uses no friend data and no posts.
- Cited in: Ch2
- Anchor: §3.1: "we can recommend communities to a user based on his joined communities".
- Against us: it recommends communities, not posts. Its evaluation ranks the withheld community among 1000 sampled ones (§5.1.2), and [15] says sampled metrics can be inconsistent with the exact ones.

### [11] Reddit hot sort (Reddit 2015)
- Opened: 2026-10-24, full text [github.com/reddit-archive/reddit, file `r2/r2/lib/db/_sorts.pyx` read in full, commit 753b17407e9a9dca09558526805922de24133d53 (2017-10-14, "Update README for archival"); the file was last changed on 2015-08-17 (commit d990533d0b57); sha256 of the file text a2447de79fd7]
- Says: the function `hot` (it calls `_hot`) scores a post from its net votes s = ups - downs. The vote part is the sign of s times log10 of the larger of |s| and 1. A time term is added: the post time in seconds minus 1134028003, divided by 45000. The return line is `round(sign * order + seconds / 45000, 7)` (line 59).
- For us: D5, the formula of BL4 (likes as upvotes, no downvotes, super-plan §5). The file does not explain the offset 1134028003.
- Cited in: Ch3
- Anchor: `r2/r2/lib/db/_sorts.pyx`, line 59: `return round(sign * order + seconds / 45000, 7)`.

### [12] Hacker News ranking (Shirriff 2013)
- Opened: 2026-10-24, full text [righto.com page (Ken Shirriff's blog), read in full, no dated byline: the URL and the comments show November 2013, sha256 of the page 3a7ce7dac0c1]
- Says: Hacker News scores a story as (votes - 1)^0.8 / (age in hours + 2)^1.8, times penalty factors. The formula is an image; its text is in the alt attribute of the page. The post shows Arc code with the constants gravity 1.8 and timebase 120 minutes. It describes penalties for some titles and domains, for controversy (more comments than upvotes and at least 40 comments) and for flags. The author says the real penalty system is more complex than the published code.
- For us: D5, the formula of BL5, with penalties ignored (super-plan §5).
- Cited in: Ch3
- Anchor: the paragraph that starts "In case you don't read Arc code": gravity 1.8 and timebase 120.

### [13] Splitting strategies (Meng 2020)
- Opened: 2026-10-24, full text [arXiv 2007.13237v1, sha256 f07580de388a]
- Says: Zaiqiao Meng, Richard McCreadie, Craig Macdonald and Iadh Ounis (RecSys 2020) compare split strategies on two grocery data sets (Tafeng and Dunnhumby) with seven recommenders (§3). The ranking of the models changes with the split, and Kendall's tau between pairs of strategies is only moderate, 0.5284 to 0.7630 (§4). Leaving out each user's last item can leak future evidence into training (§2). The paper recommends the global temporal split as the default (§5).
- For us: D6. It cuts against a per-user leave-last-out for trained models. The paper says nothing about sampled versus full ranking, and nothing about ties.
- Cited in: Ch2, Ch3
- Anchor: §5, best practice 2: "This is generally seen as the most realistic setting, and so should be the default splitting strategy used."

### [14] Data leakage (Ji 2023)
- Opened: 2026-10-24, full text [arXiv 2010.11060v4, 30 Oct 2022, marked "Accepted by TOIS"; this is the preprint, not the typeset journal copy, sha256 e10a1ebfbccc]
- Says: Yitong Ji, Aixin Sun, Jie Zhang and Chenliang Li (ACM TOIS 41(3), 2023). The preprint says that, with four models (BPR, NeuMF, SASRec, LightGCN) on four data sets (MovieLens-25M, Yelp, Amazon-music, Amazon-electronic), training on data from the future changes the reported accuracy by as much as 89.5%, with no particular pattern, and changes the order of the models (§4.2). The cause is a split that does not follow the global timeline (§2.2). The authors propose a timeline scheme (§5).
- For us: D6 and the leakage table. The paper has no case about features built from future data, so the as-of rule of super-plan §5 is our own design.
- Cited in: Ch2, Ch3
- Anchor: §4.2: "the magnitudes in Table 5 can be as high as 89.5%, and there is no particular pattern."

### [16] Target item sampling (Cañamares 2020)
- Opened: 2026-10-24, abstract only [Semantic Scholar record of DOI 10.1145/3383313.3412259; Crossref gives the same title, authors, year and pages 259-268]
- Says: the paper studies how the choice of target set in offline evaluation changes the result of comparing recommenders. The abstract says that reduced target sets often contradict the result with large targets, and that minimum sets distort pairwise comparisons while maximum sets may not be ideal either. Super-plan §10 gives the code repository as the link. The paper itself is DOI 10.1145/3383313.3412259 (RecSys 2020).
- For us: D6, sampled versus full ranking. Only the abstract was read, so it supports no decision. The ACM page and the UAM repository gave no full text (the repository answered 403).
- Cited in: not cited

### [17] Coverage and serendipity (Ge 2010)
- Opened: 2026-10-24, full text [Dietmar Jannach's university page (web-ainf.aau.at), the RecSys 2010 paper as printed (4 pages), sha256 92cfd8b1f440]
- Says: Mouzhi Ge, Carla Delgado-Battenfeld and Dietmar Jannach (RecSys 2010) argue that recommender systems should not be judged on accuracy alone. They define catalogue coverage as the share of available items that the system ever recommends, measured over recommendation sessions (§2), and propose a measure of serendipity (§3). The paper has no data set, no algorithm and no results; it describes a planned user study.
- For us: D6, the Coverage@K metric of super-plan §5. It supports the definition only. The formulas are garbled in the text, so this entry rests on the words around them.
- Cited in: Ch3
- Anchor: §2, the paragraph on catalogue coverage: the share of available items that the system ever recommends.

### [18] Tied scores (McSherry 2008)
- Opened: 2026-10-24, full text [Microsoft Research PDF (microsoft.com/en-us/research), ECIR 2008, LNCS 4956, pp. 414-421, sha256 1c72e054f2c3]
- Says: Frank McSherry and Marc Najork (ECIR 2008) show that when scores are tied, different orders of the tied results can give appreciably different values of a ranking measure (§1). They adapt six measures (precision, recall, F1, average precision, reciprocal rank and NDCG) so that they give the average over all tie orders, in closed form and deterministically (§2). The cost is about that of the usual measures (§4).
- For us: D6, ties. The fixed tie rule and the reversed run of E6 (super-plan §5) test the same risk. The paper gives no numeric example and does not discuss breaking ties by item id.
- Cited in: Ch3
- Anchor: §2: "rather than explicitly producing these orderings we analytically derive their average".

### [19] Epinions and Ciao (Tang 2011)
- Opened: 2026-10-24, index record [Internet Archive copy of the page, snapshot 20240824170049; the live page at cse.msu.edu did not answer on 2026-10-24] · Cited in: not cited
- Says: trust data sets crawled from the review sites Epinions and Ciao in May 2011. The Epinions data has user profiles, ratings with their time points and trust relations; only parts are released. For us: a candidate for P4; the details are in `.docs/datasets.md` (checked 2026-10-26: the live host refused the connection; an Internet Archive copy of the page was read; trust links are directed with 11 time values, products have no user author).

### [20] Digg data (Lerman 2009)
- Opened: 2026-10-24, index record [the downloads page of Kristina Lerman at isi.edu] · Cited in: not cited
- Says: the voting records of 3553 stories promoted to the front page of Digg over one month in 2009, each with the voter id and the vote time, plus friendship links of the voters. For us: the first candidate for P4 (super-plan, change log 0.3); the details are in `.docs/datasets.md` (checked 2026-10-26: its live download links are dead; the Internet Archive copy of the page shows directed friend links with a Unix date on the same clock as the votes; the two zip files were not opened).

### [21] Significance tests (Smucker 2007)
- Opened: 2026-10-24, index record [Crossref record of DOI 10.1145/1321440.1321528: Mark D. Smucker, James Allan and Ben Carterette, CIKM 2007, pp. 623-632] · Cited in: not cited
- Says: "A comparison of statistical significance tests for information retrieval evaluation". Only the record was read. Super-plan §5 states a finding of this paper (little practical difference between the randomization, bootstrap and t-tests), so the full text is needed before the thesis cites it (PC9). For us: the statistics of Chapter 3.

### [22] Holm correction (Holm 1979)
- Opened: 2026-10-24, index record [OpenAlex record of DOI 10.2307/4615733: Sture Holm, Scandinavian Journal of Statistics 6, pp. 65-70; the record shows no issue number, and super-plan §10 says 6(2)] · Cited in: Ch3 (name only)
- Says: "A simple sequentially rejective multiple test procedure", the Holm correction. Only the record was read. For us: the correction over the family method × K × bucket (super-plan §5). It is cited by name only.

### [23] Influence and correlation (Anagnostopoulos 2008)
- Opened: 2026-10-24, index record [Crossref and OpenAlex records of DOI 10.1145/1401890.1401897]
- Says: the records confirm the title, the three authors (Aris Anagnostopoulos, Ravi Kumar, Mohammad Mahdian), KDD 2008, pages 7-15. No full text or abstract was read, and no legal open copy was found (the Sapienza repository answered 403).
- For us: D7 and claim 9, what W0, W1 and the timestamp shuffle can and cannot show. Without the text it supports no decision.
- Cited in: not cited

### [24] Algorithmic confounding (Chaney 2018)
- Opened: 2026-10-24, full text [arXiv 1710.11214v2, 27 Nov 2018, sha256 3965bdb1e39d]
- Says: Allison J. B. Chaney, Brandon M. Stewart and Barbara E. Engelhardt (RecSys 2018) simulate 100 users over 1,000 time intervals with six recommendation methods: popularity, content filtering, matrix factorization, social filtering, random and ideal (§5.1). Repeated training on data that the recommender helped create makes users more alike without a gain in utility (§5.2). The paper has no standalone definition of "algorithmic confounding", only the caption of Figure 1, and no statement of the limits of simulation. All data are simulated.
- For us: D7 and claim 9. It supports the point that a simulation shows what can happen under stated assumptions, and that logged data made by a recommender carry a feedback loop that our worlds do not model.
- Cited in: Ch2
- Anchor: §1, the caption of Figure 1: "Confounding occurs when a platform attempts to model user behavior without accounting for recommendations."

### [25] Are we making progress (Ferrari Dacrema 2019)
- Opened: 2026-10-24, full text [arXiv 1907.06902v3, 16 Aug 2019, sha256 772fd88ba7ae]
- Says: Maurizio Ferrari Dacrema, Paolo Cremonesi and Dietmar Jannach (RecSys 2019) tried to reproduce 18 recent neural methods for top-n recommendation and could do so for 7 (§1). In 6 of the 7 the neural method did not consistently beat simple, well-tuned baselines, and in one case even a most-popular recommender was best on some accuracy measures (§1). The baselines were TopPopular, UserKNN, ItemKNN, ItemKNN-CBF, ItemKNN-CFCBF, P3alpha and RP3beta. Each was tuned with a Bayesian search of 35 cases (§2.2).
- For us: D5. It cuts against the plan: BL0 to BL5 are not personalised (BL0 only puts followees first) and are not tuned, so they may be weak baselines.
- Cited in: Ch2, Ch3
- Anchor: §1, "in the large majority of the investigated cases (6 out of 7)"; §2.2, 35 cases per algorithm.

### [26] PRNGs (bryc 2026)
- Opened: 2026-10-24, index record [github.com/bryc/code, file `jshash/PRNGs.md`, commit 88c1317ea6f9b25c153afa9c369c365fed11b482 (2026-01-31); the summary line and the speed table were read] · Cited in: not cited
- Says: notes on JavaScript pseudorandom number generators. The page says that the best JS generators seem to be `sfc32` and `mulberry32`, with a speed table. For us: P3 and the determinism contract (seeded streams, super-plan §2).

### [27] Reproducible research (Sandve 2013)
- Opened: 2026-10-24, index record [Crossref record of DOI 10.1371/journal.pcbi.1003285: Geir Kjetil Sandve, Anton Nekrutenko, James Taylor and Eivind Hovig, PLoS Computational Biology 9(10), e1003285] · Cited in: not cited
- Says: "Ten simple rules for reproducible computational research". Only the record was read. For us: the repro command and the reproducibility rules of Chapter 3.

## 7. Recent work (2022 or later)

### Search log

| Date | Source | Query | Looked at | Picked |
|---|---|---|---|---|
| 2026-10-24 | WebSearch | Q1: follow trust community affinity engagement feed ranking | 9 | none |
| 2026-10-24 | OpenAlex | Q1: follow trust community affinity engagement feed ranking | 25 | none |
| 2026-10-24 | WebSearch | Q2: social trust and community membership in news feed ranking | 9 | [32] |
| 2026-10-24 | OpenAlex | Q2: social trust and community membership in news feed ranking | 25 | none |
| 2026-10-24 | WebSearch | Q3: hybrid feed ranking engagement score follow graph community signal | 9 | none |
| 2026-10-24 | OpenAlex | Q3: hybrid feed ranking engagement score follow graph community signal | 25 | none |
| 2026-10-24 | WebSearch | Q4: interaction strength between users and group membership for post recommendation | 9 | none |
| 2026-10-24 | OpenAlex | Q4: interaction strength between users and group membership for post recommendation | 25 | none |
| 2026-10-24 | WebSearch | Q5: tie strength and community affinity in personalized social feed | 9 | none |
| 2026-10-24 | OpenAlex | Q5: tie strength and community affinity in personalized social feed | 25 | none |
| 2026-10-24 | WebSearch | Q6: cold-start social recommendation followee engagement community heuristic | 9 | [31] |
| 2026-10-24 | OpenAlex | Q6: cold-start social recommendation followee engagement community heuristic | 6 | none |
| 2026-10-24 | journal page | follow-up check of a lead from the Q4 and Q5 runs (Zhou et al. 2024, interaction strength and group participation) | 1 | [33] |
| 2026-10-24 | OpenAlex | cited-by [2] | 315 | [34], [35] |
| 2026-10-24 | OpenAlex | cited-by [5] | 0 | none |
| 2026-10-24 | OpenAlex | cited-by [9] | 32 | none |
| 2026-10-24 | Semantic Scholar | cited-by [5] | 6 | [36] |
| 2026-10-24 | WebSearch | group social recommendation: social recommendation trust network 2024 paper | 9 | [37] |
| 2026-10-24 | OpenAlex | group social recommendation: social recommendation trust network | 25 | [37] |
| 2026-10-24 | Crossref | group social recommendation: social recommendation trust network | 25 | none |
| 2026-10-24 | arXiv | group social recommendation: social recommendation trust network | 25 | [37] |
| 2026-10-24 | OpenAlex | group social recommendation: social recommendation graph neural network trust | 25 | none |
| 2026-10-24 | Crossref | group social recommendation: social recommendation graph neural network trust | 25 | none |
| 2026-10-24 | arXiv | group social recommendation: social recommendation graph neural network trust | 21 | none |
| 2026-10-24 | OpenAlex | group social recommendation: social recommendation trust community affinity | 25 | none |
| 2026-10-24 | Crossref | group social recommendation: social recommendation trust community | 25 | none |
| 2026-10-24 | arXiv | group social recommendation: social recommendation community | 25 | [34] |
| 2026-10-24 | OpenAlex | group social recommendation: trust-aware social recommendation sparse users | 25 | none |
| 2026-10-24 | Crossref | group social recommendation: trust-aware social recommendation sparse users | 0 | none |
| 2026-10-24 | arXiv | group social recommendation: trust social recommendation | 25 | none |
| 2026-10-24 | OpenAlex | group social cold start: social cold start recommendation new users social links | 25 | none |
| 2026-10-24 | Crossref | group social cold start: social cold start new users social links recommendation | 25 | none |
| 2026-10-24 | arXiv | group social cold start: cold-start social recommendation | 25 | none |
| 2026-10-24 | OpenAlex | group social cold start: cold-start users social relations friends recommendation | 25 | none |
| 2026-10-24 | Crossref | group social cold start: cold-start users social relations friends recommendation | 25 | none |
| 2026-10-24 | arXiv | group social cold start: cold start social relations | 25 | [38] |
| 2026-10-24 | OpenAlex | group social cold start: social-aware cold-start recommendation | 25 | none |
| 2026-10-24 | Crossref | group social cold start: social-aware cold-start recommendation | 25 | none |
| 2026-10-24 | arXiv | group social cold start: social cold-start recommendation | 25 | none |
| 2026-10-24 | WebSearch | group social cold start: social network cold-start new users friends recommendation 2023 2025 | 9 | none |
| 2026-10-24 | OpenAlex | group follow-graph feed ranking: social media feed ranking follow graph | 25 | [39] |
| 2026-10-24 | arXiv | group follow-graph feed ranking: all:"feed ranking" AND all:follow | 0 | none |
| 2026-10-24 | Crossref | group follow-graph feed ranking: social media feed ranking follow graph | 25 | none |
| 2026-10-24 | WebSearch | group follow-graph feed ranking: follow graph home timeline ranking in-network posts recommendation 2024 | 10 | none |
| 2026-10-24 | OpenAlex | group follow-graph feed ranking: home timeline ranking followed accounts | 25 | none |
| 2026-10-24 | arXiv | group follow-graph feed ranking: all:"home timeline" AND all:ranking | 3 | none |
| 2026-10-24 | Crossref | group follow-graph feed ranking: home timeline ranking followed accounts | 25 | none |
| 2026-10-24 | OpenAlex | group follow-graph feed ranking: in-network ranking followed accounts feed | 25 | [40] |
| 2026-10-24 | arXiv | group follow-graph feed ranking: in-network ranking followed accounts feed | 0 | none |
| 2026-10-24 | Crossref | group follow-graph feed ranking: in-network ranking followed accounts feed | 25 | none |
| 2026-10-24 | arXiv | group follow-graph feed ranking: all:feed AND all:ranking AND all:social AND all:network | 25 | none |
| 2026-10-24 | OpenAlex | group feed audits: Twitter algorithmic amplification audit | 25 | [41] |
| 2026-10-24 | arXiv | group feed audits: all:Twitter AND all:amplification | 25 | none |
| 2026-10-24 | Crossref | group feed audits: Twitter algorithmic amplification audit | 25 | none |
| 2026-10-24 | OpenAlex | group feed audits: engagement-based ranking audit social media feed | 25 | [41] |
| 2026-10-24 | arXiv | group feed audits: all:audit AND all:engagement AND all:feed | 4 | none |
| 2026-10-24 | Crossref | group feed audits: engagement-based ranking audit social media feed | 25 | none |
| 2026-10-24 | OpenAlex | group feed audits: X For You feed audit | 25 | none |
| 2026-10-24 | arXiv | group feed audits: all:"For You" AND all:audit | 0 | none |
| 2026-10-24 | Crossref | group feed audits: X For You feed audit | 25 | none |
| 2026-10-24 | WebSearch | group feed audits: audit of X For You feed engagement ranking amplification study 2025 | 10 | none |
| 2026-10-24 | OpenAlex | group follow-graph feed ranking: lead TwHIN | 5 | none |
| 2026-10-24 | Crossref | group follow-graph feed ranking: lead TwHIN | 4 | none |
| 2026-10-24 | arXiv | group follow-graph feed ranking: lead TwHIN | 2 | none |
| 2026-10-24 | OpenAlex | group feed audits: lead Huszar (Algorithmic amplification of politics on Twitter) | 5 | none |
| 2026-10-24 | Crossref | group feed audits: lead Huszar (Algorithmic amplification of politics on Twitter) | 4 | none |
| 2026-10-24 | arXiv | group feed audits: lead Huszar (ti:amplification AND ti:politics AND ti:Twitter) | 3 | none |
| 2026-10-24 | OpenAlex | group feed audits: lead Milli (Engagement, user satisfaction, and the amplification of divisive content on social media) | 5 | [41] |
| 2026-10-24 | Crossref | group feed audits: lead Milli (Engagement, user satisfaction, and the amplification of divisive content on social media) | 4 | [41] |
| 2026-10-24 | arXiv | group feed audits: lead Milli (ti:engagement AND ti:divisive) | 3 | [41] |
| 2026-10-24 | OpenAlex | group follow-graph feed ranking: lead SimClusters | 5 | none |
| 2026-10-24 | Crossref | group follow-graph feed ranking: lead SimClusters | 4 | none |
| 2026-10-24 | arXiv | group follow-graph feed ranking: lead SimClusters (ti:SimClusters) | 2 | none |
| 2026-10-24 | Crossref, OpenAlex, arXiv | follow-up check of the leads SimClusters and TwHIN (records opened) | 2 | [43], [44] |
| 2026-10-24 | WebSearch | EdgeRank (lead from memory): a primary source of the Facebook News Feed formula; not added: no verifiable source | 10 | none |
| 2026-10-24 | Crossref | EdgeRank (lead from memory): not added: no verifiable source | 4 | none |

### Inclusion and stop rules

- Inclusion: published in 2022 or later; peer-reviewed, or an arXiv preprint (marked "preprint" in its entry); it fits one of four groups (1 social recommendation, 2 social cold start, 3 follow-graph feed ranking, 4 audits of feed algorithms) and the entry can say what it means for us; it has a DOI or an arXiv link, and its record or page was opened and the title, authors, year and venue match.
- Not included: papers about LLM user profiles, graph neural network papers beyond what D4 needs, and anything seen only in a search snippet. No reference is written from memory.
- Stop: a group stops after two queries in a row add nothing new, or when it has 3 picks. The whole search stops at 12 picks, and at least half must be from 2024 or later. If the total is below 8, the other groups go on and the cap of 3 per group no longer applies.
- How the search ran: Haiku agents ran the queries and opened the records, and Claude checked every pick against Crossref, arXiv or the journal page. WebSearch results were mostly vendor pages, blogs and older material; the picks come from OpenAlex, Semantic Scholar, Crossref and arXiv records. OpenAlex has no record of [5].

- Reading depth: all recent entries and their "How C2 differs" lines rest on abstracts (on the journal page for [33]). "The abstract names no ..." says only that the abstract does not mention it.

### Seen and not added

The DOIs below come from the search notes. Those of the papers that were not added were not checked again.

- Dropped as graph neural network papers (inclusion rule): Socially-aware Dual Contrastive Learning for Cold-Start Recommendation (SIGIR 2022, doi 10.1145/3477495.3531780); A Social-aware Gaussian Pre-trained model for effective cold-start recommendation (arXiv 2311.15790, 2023); Friend Story Ranking with Edge-Contextual Local Graph Convolutions (WSDM 2022, doi 10.1145/3488560.3498398); Reinforcement Learning-based Graph (De)Sampling for Social Recommendation (SSRN 2026, doi 10.2139/ssrn.6873282); Community-Aware Two-Stage Diversification for Social Media User Recommendation with GNNs (doi 10.3390/info17010029, not opened).
- Dropped because no abstract or page opened: TrustGo (doi 10.1145/3652583.3658021, the ACM page answered 403); Learning Social Graph for Inactive User Recommendation (2024, doi 10.1007/978-981-97-5572-1_10, no abstract, the Springer page led to a login); A social importance and category enhanced cold-start user recommendation system (2025, Expert Systems with Applications, doi 10.1016/j.eswa.2025.127130, no abstract); A dual trust fusion recommendation framework for social commerce with PageRank and Markov steady state (2026, Alexandria Engineering Journal, doi 10.1016/j.aej.2026.04.031, no abstract); Web3Recommend (arXiv 2307.01411, not opened).
- Opened and not picked (the list was full, or the paper is out of scope): A Comparative Survey of Algorithmic Feed Recommendation System Designs (ACM Transactions on Recommender Systems 2025, doi 10.1145/3757327); The Ranking Effect: How Algorithmic Rank Influences Attention on Social Media (arXiv 2509.18440, 2025); Reranking Social Media Feeds: A Practical Guide for Field Experiments (ACM Transactions on Social Computing 2026, doi 10.1145/3800557); Auditing Political Exposure Bias: Algorithmic Amplification on Twitter/X During the 2024 U.S. Presidential Election (FAccT 2025, doi 10.1145/3715275.3732159); Social Recommendation for Social Networks Using Deep Learning Approach: A Systematic Review (IEEE Access 2023, doi 10.1109/access.2023.3276988); Trust-Aware Hybrid Collaborative Recommendation with Locality-Sensitive Hashing (Tsinghua Science and Technology 2025, doi 10.26599/tst.2023.9010096); Social Network Recommendation Systems: A Review on Cold-Start Problems (ICSADL 2025, doi 10.1109/icsadl65848.2025.10933143); Mitigation of the cold start problem in movie recommender systems using fuzzification of users' social network information (QICAR 2024, doi 10.1109/qicar61538.2024.10496631); Cross-Site Prediction on Social Influence for Cold-Start Users in Online Social Networks (WWW 2022 companion, doi 10.1145/3487553.3524187); Tied In on TikTok (arXiv 2603.22504, not a ranking paper); Middleware for Feed Recommendation in Practice (arXiv 2609.12958, an interview study).
- Leads that did not pass: Huszár et al., "Algorithmic amplification of politics on Twitter" (PNAS, doi 10.1073/pnas.2025334119; the record is dated 2021, so it fails the 2022 rule). Patents (LinkedIn and Meta) matched the topic but are not papers.

### [31] SocRipple (Jaspal 2025)
- Link: https://arxiv.org/abs/2508.07241
- Opened: 2026-10-24, abstract only [arXiv abstract page 2508.07241; this is a preprint]
- Says: Amit Jaspal, Kapil Dalwani and Ajantha Ramineni (arXiv preprint, 2025) propose a two-stage retrieval framework for cold-start items on platforms with a social graph. Stage 1 shows a new item to the creator's social connections. Stage 2 uses early engagement and learned user embeddings to spread the item with nearest-neighbour search. On a large video platform it raised cold-start item distribution by 36% while keeping the engagement rate on those items (abstract).
- For us: Group 2 (social cold start). It uses a signal from the social graph and early engagement, in two retrieval stages. The abstract names no community signal and no single combined score.
- How C2 differs: C2 puts a signal from the follow graph and a community signal into one score. SocRipple uses the creator's connections in a first retrieval stage and early engagement in a second stage, for new items.
- Cited in: not cited

### [32] Community by Design (Weyl 2025)
- Link: https://arxiv.org/abs/2502.10834
- Opened: 2026-10-24, abstract only [arXiv abstract page 2502.10834; this is a preprint]
- Says: E. Glen Weyl and five co-authors (arXiv preprint, 2025) argue that platforms use the social fabric as an input and may erode it by maximizing engagement. They propose a platform model in which the social fabric, with communities defined by affiliation or by shared attitudes, is also an explicit output, to support social cohesion (abstract).
- For us: Group 3 (follow-graph feed ranking). A design proposal with a community signal. The abstract names no follow-based trust and no engagement score in one ranking.
- How C2 differs: C2 is a concrete scoring rule, with follow trust and community affinity next to engagement, and it is tested offline. [32] is, by its abstract, a design proposal for a platform model; the abstract names no ranking rule and no test.
- Cited in: not cited

### [33] Interaction strength (Zhou 2024)
- Link: https://doi.org/10.19734/j.issn.1001-3695.2023.05.0280
- Opened: 2026-10-24, abstract only [the journal page of Application Research of Computers, in Chinese; the DOI is not in Crossref and resolves through chndoi.org; no full text was read]
- Says: Luxin Zhou, Man Li, Mingyang Jiang and Lei Zhang (Chongqing Jiaotong University), Application Research of Computers 41(1), pp. 65-71, 2024. The page gives the English title "Improving social recommendation algorithm via incorporating interaction strength". The Chinese abstract describes a matrix factorization model for rating prediction. It enriches the social matrix with two similarities, defines an interaction strength between users, and links it to the social relations and to the users' group-participation features. On three real data sets it improves the accuracy of rating prediction (abstract).
- For us: Group 1 (social recommendation). It is the closest idea to C2 that the search found (interaction strength plus group participation). The abstract describes a learned rating-prediction model. It names no post ranking and no engagement score.
- How C2 differs: [33] learns latent features by matrix factorization to predict ratings, and uses an interaction strength between users and a group-participation matrix. C2 ranks posts with a fixed hybrid score that adds follow trust and community affinity to engagement, and is tested with a ranking protocol.
- Cited in: not cited


### [34] Community-aware community recommendation (Jiang 2025)
- Link: https://doi.org/10.1145/3746252.3761373
- Preprint: https://arxiv.org/abs/2508.05107
- Opened: 2026-10-24, abstract only [Crossref record of the CIKM 2025 paper (title, authors, year, venue); the abstract text is from OpenAlex and from the arXiv version 2508.05107, which has the same title and authors]
- Says: Runhao Jiang, Renchi Yang and Wenqing Lin (CIKM 2025). The abstract says that social recommendation models are made for regular items and largely fail for community recommendation, because they overlook that communities are made of dynamic individuals with rich structure in the social network. The paper presents CASO, a model for social community recommendation with three encoders, and reports that it beats nine baselines on six real-world social networks (abstract of the arXiv version 2508.05107).
- For us: Group 1. The abstract is about recommending communities, not posts, and names no engagement score. It reaches [2] through the citation list.
- Cited in: not cited

### [35] Social trust and recommender performance (Dadgar 2022)
- Link: https://doi.org/10.1109/access.2022.3147955
- Opened: 2026-10-24, abstract only [Crossref record of the IEEE Access paper (title, authors, year, venue); Crossref has no abstract, so the abstract text is from OpenAlex]
- Says: Masoud Dadgar and Ali Hamzeh (IEEE Access, 2022) propose a similarity measure and a simple link-prediction method for social trust, used in trust-aware matrix factorization against the cold-start and sparsity problems. The similarity measure is asymmetric, to follow the nature of social relationships (abstract).
- For us: Group 1. An asymmetric, so directed, trust measure like our follow trust, used in a trust-aware matrix factorization. The abstract names no engagement score and no community signal.
- Cited in: not cited

### [36] Social media visibility simulation (Akpinar 2025)
- Link: https://doi.org/10.1007/s11229-025-05293-z
- Opened: 2026-10-24, abstract only [Crossref record of the Synthese paper (title, authors, year, venue); the abstract text is the same in the arXiv preprint 2407.08552, which has another title]
- Says: Nil-Jana Akpinar and Sina Fazelpour (Synthese, 2025) use agent-based simulations to study how components of a widely used recommendation algorithm shape the professional visibility of researchers from minority groups. They find that these algorithms disproportionately harm the visibility of such researchers (abstract). It reaches [5] through the citation list.
- For us: Group 4 and D7. A simulation study of a feed algorithm, close to our use of synthetic worlds. It is about visibility and exclusion, not about ranking quality.
- Cited in: not cited

### [37] Trust-based recommendation first principles (Stefanopoulos 2025)
- Link: https://doi.org/10.1016/j.osnem.2025.100315
- Preprint: https://arxiv.org/abs/2407.00062
- Opened: 2026-10-24, abstract only [Crossref record of the journal paper in Online Social Networks and Media (title, authors, year, venue); the abstract text is from the arXiv preprint 2407.00062, first posted in 2024, which may differ from the journal text]
- Says: Paras Stefanopoulos, Sourin Chatterjee and Ahad N. Zehmakan (Online Social Networks and Media, 2025). The abstract says the paper studies recommenders that use item ratings, item similarity and a trust graph. Item-rating information is more influential than the other types in collaborative filtering. Approaches based on the trust graph are more robust to network attacks. The paper also introduces a Weighted Average framework for any user-to-user similarity.
- For us: Group 1. It is a hint that ratings (our engagement) may matter more than trust. The abstract is about rating prediction and names no community signal.
- Cited in: not cited

### [38] Social relationships and historical behaviors (Lee 2022)
- Link: https://arxiv.org/abs/2206.13072
- Opened: 2026-10-24, abstract only [arXiv abstract page 2206.13072; this is a preprint]
- Says: Yan-Li Lee, Tao Zhou, Kexin Yang, Yajun Du and Liming Pan (arXiv preprint, 2022) assume that social relationships and historical behaviours of users relate to the same factors. They propose an algorithm that uses both with mutual constraints, and test it on all users, active users, inactive users and cold-start users (abstract).
- For us: Group 2. It combines social relations with history and reports cold-start users separately, like our history buckets. The abstract names no community signal and no engagement score.
- Cited in: not cited

### [39] Rebalancing social feed (Cinus 2023)
- Link: https://doi.org/10.1145/3583780.3615025
- Opened: 2026-10-24, abstract only [Crossref record of the CIKM 2023 paper (title, authors, year, venue); Crossref has no abstract, so the abstract text is from OpenAlex]
- Says: Federico Cinus, Aristides Gionis and Francesco Bonchi (CIKM 2023) propose to nudge users' social feeds to balance relevance and diversity and so reduce polarization. The approach re-weights the relative importance of the accounts that a user follows, to calibrate how often the content of each account is shown (abstract).
- For us: Group 3. It weights the followed accounts, as our follow trust does. The goal is to reduce polarization, and the abstract does not say that the weights come from past engagement.
- How C2 differs: C2 weights the followed accounts by the past engagement of the user, to rank more relevant posts. [39] re-weights the followed accounts to reduce polarization, and does not use past engagement.
- Cited in: not cited

### [40] Instagram feed debiasing (Chen 2026)
- Link: https://arxiv.org/abs/2610.27423
- Opened: 2026-10-24, abstract only [arXiv abstract page 2610.27423; this is a preprint]
- Says: Hsin-Chiang Chen and co-authors (arXiv preprint, 2026) describe a feed ranker that scores candidates with a value model, a weighted sum of engagement predictions. They argue that a multi-signal value model should keep the raw prediction and add the incremental part, the amount above what the viewer, item or request would produce anyway, as a separately weighted term. They test this in a controlled four-arm ablation on Instagram Feed (abstract).
- For us: Group 3. It has the same shape as C2: an engagement-based weighted sum with extra terms added. The abstract names debiasing terms, not follow trust or community affinity.
- How C2 differs: C2 adds terms about who the author is to the viewer (follow trust) and in which community the post is. [40] adds debiasing terms for viewer habit, item popularity and request context to a learned value model.
- Cited in: not cited

### [41] Engagement and divisive content (Milli 2025)
- Link: https://doi.org/10.1093/pnasnexus/pgaf062
- Opened: 2026-10-24, abstract only [Crossref record of the PNAS Nexus paper (title, authors, year, venue); the abstract text is from OpenAlex]
- Says: Smitha Milli, Micah Carroll, Yike Wang, Sashrika Pandey, Sebastian Zhao and Anca D. Dragan (PNAS Nexus, 2025) report a preregistered audit. Relative to a reverse-chronological baseline, Twitter's engagement-based ranking algorithm amplifies emotionally charged, out-group hostile content, and users do not prefer the political tweets that it selects (abstract).
- For us: Group 4. It audits an engagement-only ranking and finds costs. This supports adding other signals to engagement, but C2 is not tested for this effect.
- Cited in: not cited

### [42] X feed algorithm field experiment (Gauthier 2026)
- Link: https://doi.org/10.1038/s41586-026-10098-2
- Opened: 2026-10-24, abstract only [Crossref record of the Nature paper (title, authors, year, venue); Crossref has no abstract, so the abstract text is from OpenAlex]
- Says: Germain Gauthier, Roland Hodler, Philine Widmer and Ekaterina Zhuravskaya (Nature, 2026) report a 2023 field experiment on X. Active US users were randomly given an algorithmic or a chronological feed for 7 weeks. Switching from chronological to algorithmic increased engagement and shifted political opinion towards more conservative positions (abstract).
- For us: Group 4. A field experiment on the feed of the platform we imitate. Our evaluation is offline with synthetic data, so it cannot show effects like these.
- Cited in: not cited

## 8. Older neighbours and other added references

### Older neighbours

- [5] RealGraph (Kamath 2014), full text. How C2 differs: RealGraph learns a directed weight for each pair of users, the probability of a future interaction, with a logistic regression on many features. C2 uses a simple smoothed count of past engagement with each followee (trust), adds a community term and engagement, and has no learned model.
- [6] Twitter code (2023 release, commit `ef4c5eb65e6e04fac4f0e1fa8bbeff56b75c1f98`), full text. How C2 differs: the code attaches RealGraph scores of the pair (viewer, author) to each tweet candidate as features of a ranker that is not in the files. C2 is an explicit hybrid score with a community term, and it is tested offline.
- [43] SimClusters (Satuluri 2020), abstract only. How C2 differs: SimClusters builds sparse vectors for users and content from overlapping communities that a sampling algorithm discovers, for many recommendation tasks. C2 uses the communities that users have joined, as one term of a ranking score next to follow trust and engagement, and it discovers no communities.
- [44] TwHIN (El-Kishky 2022), abstract only. How C2 differs: TwHIN learns knowledge-graph embeddings of the Twitter network of users, content and their interactions, and uses them in downstream models such as ads ranking, follow recommendation and search ranking. C2 has no embeddings; its terms are counts. TwHIN is from 2022, but it is listed here because the recent list is full (12).
- EdgeRank (lead from memory): not added: no verifiable source. One WebSearch (10 results) and a Crossref search found only articles and blogs about it, and no paper, patent or official page, so it stays out.

### [43] SimClusters (Satuluri 2020)
- Link: https://doi.org/10.1145/3394486.3403370
- Opened: 2026-10-24, abstract only [Crossref record: title "SimClusters", subtitle "Community-Based Representations for Heterogeneous Recommendations at Twitter", Venu Satuluri and eight co-authors, KDD 2020, pp. 3183-3193; the abstract text comes from the OpenAlex record]
- Says: SimClusters is a general-purpose representation layer based on overlapping communities. Users and content become sparse, interpretable vectors that support many recommendation tasks at Twitter. The authors propose a community discovery algorithm based on Metropolis-Hastings sampling, which they say is more accurate and faster than off-the-shelf alternatives, and they say it scales to billions of users (abstract).
- For us: an older neighbour (2020), about communities as a signal for recommendation at Twitter, to compare with the community term of C2. Only the abstract was read.
- Cited in: not cited

### [44] TwHIN (El-Kishky 2022)
- Link: https://doi.org/10.1145/3534678.3539080
- Preprint: https://arxiv.org/abs/2202.05387
- Opened: 2026-10-24, abstract only [Crossref record of the KDD 2022 paper, pp. 2842-2850; the abstract text comes from the arXiv abstract page 2202.05387]
- Says: Ahmed El-Kishky and ten co-authors (KDD 2022) treat Twitter as a heterogeneous information network, with nodes for users and content and edges for interactions such as re-sharing and following. They learn knowledge-graph embeddings for its entities and report offline and online gains for personalized ads ranking, account follow-recommendation, offensive content detection and search ranking (abstract).
- For us: an older neighbour, about Twitter models that use the follow graph and engagement together as embeddings. Only the abstract was read.
- Cited in: not cited

### [30] X For You algorithm (xai-org 2026)
- Opened: 2026-10-24, full text (§Overview, §Scoring and Ranking) [github.com/xai-org/x-algorithm, commit 6258a1549ef808be88fba83d3b2d58364b587ee0 (HEAD); the repository was created on 2026-01-19; the README sections named were read; the tree of 2886 paths has no path with real_graph or interaction_graph]
- Says: the README says that the For You feed joins in-network posts (from followed accounts) with out-of-network posts (retrieval models and a popular-posts list), and that both are ranked together by the same transformer model (Phoenix). Phoenix reads the viewer's recent engagement history and predicts the chance of each action on each post. The predictions are combined into one score with weights held in the code.
- For us: claim 3 and D5 (Against): the open-source ranking of 2023 [6] may no longer be the production ranking. This is code with no DOI, so it is not a recent reference of §7.
- Cited in: not cited
- Anchor: `README.md`, Overview, the paragraph after the two lists: "Both are ranked together by the same model."

### [28] m-estimate (Cestnik 1990)
- Opened: 2026-10-24, index record [OpenAlex record W203696055; closed access, no full text found]
- Says: Bojan Cestnik, "Estimating probabilities: a crucial task in machine learning", ECAI 1990, pp. 147-149 (the record matches the lead from the super-plan work). The paper was not read. [29] says it introduced the estimate (count + m × prior) / (total + m) for a conditional probability (§2.4), and that the name "m-estimate" came later, from Cestnik and Bratko (1991, LNCS 482, pp. 138-150).
- For us: D2, the source of the form of the smoothing, through [29] only. The paper supports the name only, no detail.
- Cited in: Ch3 (name only)

### [29] m-estimate in naive Bayes (Castellano 2020)
- Opened: 2026-10-24, full text [digibug.ugr.es PDF, University of Granada repository, open copy of DOI 10.1142/S0218488520500282 (manuscript or published version not stated), sha256 f9af44ebb514]
- Says: Javier G. Castellano, Serafín Moral-García, Carlos J. Mantas and Joaquín Abellán (International Journal of Uncertainty, Fuzziness and Knowledge-Based Systems 28(4), pp. 661-682, 2020; Crossref matches) study the m-estimate and imprecise probabilities in the naive Bayes classifier. §2.4 gives the m-estimate of a conditional probability as the count of the class value with the attribute value plus m times the class prior, over the count of the attribute value plus m (eq. 19). The prior is estimated with Laplace's law of succession (p.7), and a higher level of noise needs a higher m (p.7). The authors say the original experiments were very small (p.2) and that Cestnik gave no recommended value of m (p.9).
- For us: D2 and claim 4, the source for the form of our smoothing, and a secondary source for [28]. It is about classification, not about ranking posts.
- Cited in: Ch3
- Anchor: §2.4, eq. 19 (p.6): (N_ti,cj + m · P(C = cj)) / (N_ti + m).

## 9. Proposed changes

| ID | Change | Where | Evidence | Goes to |
|---|---|---|---|---|
| PC1 | Say that the form of the smoothing is the m-estimate, not "my own suggestion, not a cited method". Using it for trust, and the value of `m`, stay our own. | super-plan §6 line 293, §10 | D2; [29] §2.4 eq. 19 | the author (super-plan edit) |
| PC2 | Decide whether trust fades with time: none, a half-life or a window. [5] decays old interactions and drops old edges; the §6 formula has none. A fade adds a parameter to super-plan §7 and a cell to E4. | super-plan §6, §7 | D1; [5] §2.1 and §2.1.1 | the author (decides; /freeze for a new value) |
| PC3 | Add a baseline BL6: the number of followees who engaged, with no trust weights. It shows what the trust weights add over a plain count, and [25] argues for strong simple baselines. | super-plan §5 (methods) | D5; [25] §1 and §2.2 | the author (P5 task) |
| PC4 | Give BL2, BL4 and BL5 a small validation grid for their time or age parameters, as H is tuned in E4. The grid sizes would be frozen values. | super-plan §5, §7 | D5; [25] §2.2 | the author (/freeze for new values) |
| PC5 | Close the tuning gap of the leakage table: tune `m`, α and β only on validation items that are all earlier than the test items of the users in the test split (one global cut time), as in the global temporal split of [13] and the timeline scheme of [14]. | super-plan §5 (split) | D6; [13] §5; [14] §3.2 and §5 | the author (the protocol is frozen; /freeze) |
| PC6 | Run the main comparison also with a larger pool (a second window W or N_max), to show that the pool does not act like a small sample. | super-plan §5 (pool), §7 | D6; [16] abstract only; [15] §4.2 | the author (P5 task; /freeze for new values) |
| PC7 | Report the number of left-out users per history bucket, not only in total. | super-plan §5 (pool) | D6; super-plan §1 (H1 is about users with 0 to 4 earlier interactions) | the author (P5 task) |
| PC8 | Say that [14] shows the harm of training on future interactions, and that the as-of rule for features is our own design. Super-plan §5 now cites [14] for the as-of features. | super-plan §5 (as-of features) | D6; [14], the whole text has no feature case | the author |
| PC9 | Read [21] in full, or word the sentence of super-plan §5 about its finding (little practical difference between the randomization, bootstrap and t-tests) as a name only. Only the Crossref record of [21] was read. | super-plan §5 (statistics) | [21] index record | the author |
| PC10 | Update super-plan line 110 ("the list in §10 has nothing newer than the 2024 survey": §10 now has [40] and [42] from 2026). Say in lines 130, 207 and 324 that the timestamp shuffle of [23] is not described until [23] is read: [23] is an index record. | super-plan §4 (line 110), §4 and §7 (lines 130, 207) and §8 (line 324) | [23] index record; §7 | the author |

**Decisions (the author, 2026-10-24, in chat).** They are applied in super-plan 0.7.
- PC1: applied in 0.6.
- PC2: no fade.
- PC3: yes, as option (b). BL6 is H-follow with every trust weight set to 1, and α is tuned on the same grid.
- PC4: yes. A grid for BL2, BL4 and BL5, one parameter each. BL2 also stays as the production score, in its own row.
- PC5: yes. One global cut time T: validation items before T, test items after T. The rule that sets T is open (P2).
- PC6: yes, as option (a). A small rerun of the main comparison with a larger pool (world M, K = 10), called E8.
- PC7: yes.
- PC8: yes.
- PC9: yes, as option (a). [21] is cited by name only.
- PC10: yes, as option (a). The timestamp shuffle is our own test, and [23] is cited by name only.
