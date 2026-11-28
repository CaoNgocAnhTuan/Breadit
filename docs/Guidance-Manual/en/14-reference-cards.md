# 14 · Reference cards

[Guidance Manual](../Guidance-Manual.md) · English · [Tiếng Việt](../vi/14-reference-cards.md)

**After reading this you can:** say for each important source what it says, why the thesis cites it and what you must **not** claim from it; and find any of the 44 references by its number in the thesis.

Sources: `.docs/literature.md` (notes and decisions D1 to D7), `.docs/super-plan.md` §10, `chapters/references.tex` and `chapters/literature-review.tex`. Nothing here adds a fact that those files do not hold.

---

## 1. Read this first

**Two numbering systems.** `T[n]` is the number **in the thesis**: the committee sees it. `S[n]` is the number in super-plan §10: `.docs/literature.md` and documents 01 and 10 use it. For example, "references [5], [7]" in documents 01 and 10 are `T[3]` and `T[4]`. Thesis numbers were read from the build of 2026-11-28 and change if the list changes.

**The depth column** says how far a source was read **when the notes were made**:

| Depth | Meaning | What you may claim |
|---|---|---|
| **full** | the text, code or page was opened and the parts that matter were read | what it says, in the place read |
| **abstract** | only the abstract | only "by its abstract, …" |
| **record** | only a catalogue record (title, authors, venue) | the name and the topic, **no result** |

**It does not say what you have read yourself.** `.docs/literature.md` §3 says that AI agents read most sources and ran the searches, and that Claude checked every quote. Before the defense, read yourself at least the parts named in the cards of §2. If you did not read something, say so.

**Count over the 44:** 18 full, 18 abstract, 8 record. So **26 of the 44** are abstract or record only.

## 2. The core cards

### The trust term

**RealGraph** · Kamath et al. 2014 · `T[3]` `S[5]` · full (§1, §2, §3)
- **Says:** each one-way tie between two users gets a weight: the probability of an interaction from the first to the second **in the future**. It is learned with a logistic regression, and old interactions are decayed.
- **We use it:** our trust also weights a followed account by the user's own behavior; the author term follows the same idea.
- **Do not say:** "our trust is RealGraph". Say "**in the spirit of** RealGraph": ours is a smoothed count, with no learning and no decay.

**Twitter blog 2023** `T[4]` `S[7]` · **Twitter code 2023** `T[26]` `S[6]` · **X code 2026** `T[30]` `S[30]` · full (the named parts)
- **Say:** the blog states that Real Graph is the most important component in ranking the posts of followed accounts, with no formula. The 2023 code shows RealGraph scores as **inputs**, not how they are weighted. The 2026 README says one transformer ranks all posts, and its tree has no RealGraph file.
- **We use it:** to show that a user-to-user engagement weight matters in a production feed of that time.
- **Do not say:** "X uses RealGraph today".

**m-estimate** · Castellano et al. 2020 `T[2]` `S[29]` full · Cestnik 1990 `T[1]` `S[28]` record
- **Says (Castellano, eq. 19):** `(count + m × prior) / (total + m)`, for classification. A noisier problem needs a larger m. They report that Cestnik gave no recommended value of m.
- **We use it:** the **form** of trust and community. Using it there, and `m = 5`, are **our own design**.
- **Do not say:** that you read Cestnik 1990, or that a paper recommends `m = 5`. Our prior is also an even split, not an estimated one.

**SoRec** · Ma et al. 2008 `T[23]` `S[2]` · abstract
- **By its abstract:** matrix factorization that uses the social network and the rating records; it helps most with few ratings.
- **We use it:** background only.
- **Do not say:** that H is "SoRec-style". The Orientation used that name for Option A, but SoRec is a learned rating model and H is a fixed formula.

### The community term and the graph

**Orkut communities** · Chen et al. 2009 `T[29]` `S[10]` · full
- **Says:** recommends **communities** to a user from the communities they joined (1 or 0); 492,104 users, 118,002 communities. Its test ranks one withheld community among 1,000 sampled ones.
- **We use it:** weak support that membership is a useful signal.
- **Do not say:** that it ranks posts. The support for our community term is weak, and Chapter 2 says so.

**DiffNet** · Wu et al. 2019 `T[24]` `S[3]` · full
- **Says:** a learned embedding model that spreads influence over K layers. K = 2 is best; on HR@10, K = 1 is 2.50% (Yelp) and 2.96% (Flickr) below K = 2.
- **We use it:** an honest argument **against** our 1 hop. We keep 1 hop for scope.
- **Do not say:** that 2 hops would give our count the same gain.

### The baselines

**Reddit "hot"** `T[5]` `S[11]` · full (the source file)
- **Says:** `sign(s) · log10(max(|s|, 1)) + (post time − 1134028003) / 45000`, with s = up votes − down votes. Chapter 2 prints it as an equation.
- **Our BL4:** likes as up votes, no down votes, the divisor tuned. Time is counted from the ranking time, which adds the same constant to every post of one pool.

**Hacker News ranking** · Shirriff 2013 `T[6]` `S[12]` · full (a blog post)
- **Says:** `(votes − 1)^0.8 / (age in hours + 2)^1.8 × penalties`; the real penalties are more complex than the published code.
- **Our BL5:** no penalties, the gravity tuned, written with logarithms with `votes − 1 = likes`.

**Ferrari Dacrema et al. 2019** `T[7]` `S[25]` · full
- **Says:** 18 neural methods, 7 could be reproduced; in 6 of the 7 they did not consistently beat simple, well-tuned baselines.
- **We use it:** the reason to tune BL2t, BL4, BL5 and BL6 like H.
- **Do not say:** that it shows anything about feed formulas. It studies top-n recommenders.

### The protocol

**Meng et al. 2020** `T[11]` `S[13]` · full
- **Says:** the ranking of the models changes with the split. A **global** temporal split should be the default. Leaving out each user's last item can leak the future.
- **We use it:** one global cut time T separates tuning from testing. Each user's test time is their own, and every feature is as of that time.

**Ji et al. 2023** `T[12]` `S[14]` · full (the preprint)
- **Says:** training on future data changed accuracy by as much as 89.5%, with no pattern, and changed the order of the models.
- **We use it:** the reason for the leakage rules.
- **Do not say:** that Ji proposes our **as-of rule** for features. That rule is our own design.

**Krichene and Rendle 2020** `T[13]` `S[15]` · full
- **Says:** metrics on a small random sample of items can disagree with the exact ones; only AUC stays consistent. Avoid sampling.
- **We use it:** we rank the whole pool.

**McSherry and Najork 2008** `T[16]` `S[18]` · full
- **Says:** with tied scores, the order of ties changes a measure. They give tie-aware versions of six measures.
- **We use it:** the risk behind our fixed tie rule and E6.
- **Do not say:** that we use their tie-aware measures. We do not.

### Statistics, causes and limits

**Holm 1979** `T[18]` `S[22]` record · **Smucker et al. 2007** `T[17]` `S[21]` record
- **We use them:** cited **by name**. You can explain the Holm steps from [06 §6](06-statistics.md), because you apply them.
- **Do not say:** what Smucker et al. found. Only the record was seen.

**Anagnostopoulos et al. 2008** `T[20]` `S[23]` · record
- **We use it:** only to name the question "influence or correlation".
- **Do not say:** how their test works or what they found. Since 2026-11-28, Chapter 7 cites it only for the question (an older build called it "a known hard problem", which was more than a title supports).

**Chaney et al. 2018** `T[21]` `S[24]` · full
- **Says:** in a simulation (100 users, 1,000 time steps, six methods), training again and again on data that the recommender helped create makes users more alike, with no gain in utility.
- **We use it:** a limit: our worlds model no feedback loop.

### The closest recent work

**Zhou et al. 2024** `T[33]` `S[33]` · abstract
- **By its abstract:** a matrix factorization model for **rating prediction**, with an interaction strength between users and group participation.
- **The difference:** theirs is learned and predicts ratings; ours is a fixed formula that ranks posts.
- **Do not say:** anything beyond the abstract. It is a journal article in Chinese.

### The data

**Digg 2009** · Lerman `T[8]` `S[20]` · archive page `T[9]` `S[49]` · Hogg and Lerman 2012 `T[10]` `S[50]` record
- The two zips were opened and read in full from Internet Archive copies (`.docs/datasets.md`). The data page says "research purposes only" and asks to cite Hogg and Lerman (2012), so we cite it as the source. **No finding** is taken from that article.

## 3. All 44 references

| T | S | Source | Depth | What the thesis uses it for |
|---:|---:|---|---|---|
| 1 | 28 | Cestnik 1990 | record | name of the m-estimate |
| 2 | 29 | Castellano et al. 2020 | full | form of the smoothing |
| 3 | 5 | Kamath et al. 2014 (RealGraph) | full | trust, in its spirit |
| 4 | 7 | Twitter blog 2023 | full | Real Graph in production |
| 5 | 11 | Reddit hot sort | full | BL4 |
| 6 | 12 | Shirriff 2013 (Hacker News) | full | BL5 |
| 7 | 25 | Ferrari Dacrema et al. 2019 | full | tune the baselines |
| 8 | 20 | Lerman, Digg 2009 data | record | the real data |
| 9 | 49 | Digg data page (archive copy) | full | terms and files |
| 10 | 50 | Hogg and Lerman 2012 | record | citation that the data page asks for |
| 11 | 13 | Meng et al. 2020 | full | data splits |
| 12 | 14 | Ji et al. 2023 | full | data leakage |
| 13 | 15 | Krichene and Rendle 2020 | full | no sampled metrics |
| 14 | 16 | Cañamares and Castells 2020 | abstract | reduced target sets |
| 15 | 17 | Ge et al. 2010 | full | definition of coverage |
| 16 | 18 | McSherry and Najork 2008 | full | tied scores |
| 17 | 21 | Smucker et al. 2007 | record | topic: significance tests |
| 18 | 22 | Holm 1979 | record | the correction, by name |
| 19 | 27 | Sandve et al. 2013 | record | reproducible research |
| 20 | 23 | Anagnostopoulos et al. 2008 | record | topic: influence and correlation |
| 21 | 24 | Chaney et al. 2018 | full | limits of simulation and logs |
| 22 | 1 | Tang et al. 2013 | abstract | map of social recommendation |
| 23 | 2 | Ma et al. 2008 (SoRec) | abstract | learned social recommender |
| 24 | 3 | Wu et al. 2019 (DiffNet) | full | hops |
| 25 | 4 | Sharma et al. 2024 | full (named sections) | survey of graph models |
| 26 | 6 | Twitter code 2023 | full (named files) | RealGraph scores as inputs |
| 27 | 8 | Jamali and Ester 2010 (SocialMF) | record | title: trust propagation |
| 28 | 9 | Sedhain et al. 2014 | abstract | cold start with social data |
| 29 | 10 | Chen et al. 2009 (Orkut) | full | community membership |
| 30 | 30 | xai-org 2026 | full (named sections) | newer X ranking |
| 31 | 31 | Jaspal et al. 2025 (SocRipple) | abstract | social cold start |
| 32 | 32 | Weyl et al. 2025 | abstract | community by design |
| 33 | 33 | Zhou et al. 2024 | abstract | closest idea |
| 34 | 34 | Jiang et al. 2025 | abstract | community recommendation |
| 35 | 35 | Dadgar and Hamzeh 2022 | abstract | social trust measure |
| 36 | 36 | Akpinar and Fazelpour 2025 | abstract | feed simulation |
| 37 | 37 | Stefanopoulos et al. 2025 | abstract | ratings and trust graph |
| 38 | 38 | Lee et al. 2022 | abstract | cold start reported apart |
| 39 | 39 | Cinus et al. 2023 | abstract | re-weighting followed accounts |
| 40 | 40 | Chen et al. 2026 | abstract | Instagram value model |
| 41 | 41 | Milli et al. 2025 | abstract | audit of engagement ranking |
| 42 | 42 | Gauthier et al. 2026 | abstract | field experiment on X |
| 43 | 43 | Satuluri et al. 2020 (SimClusters) | abstract | communities at Twitter |
| 44 | 44 | El-Kishky et al. 2022 (TwHIN) | abstract | embeddings at Twitter |

## 4. Questions on related work

**What is the closest work to yours?**
Zhou et al. 2024 (`T[33]`), as far as our search found. By its abstract, it predicts ratings with a learned model that uses an interaction strength and group participation. We rank posts with a fixed score. We read only the abstract.

**Has nobody done this before?**
Say exactly this: "In our search of 2026-10-24, the abstracts of the papers we found do not say that any paper from 2022 or later adds follow trust and community affinity to engagement in one feed ranking. The search can miss papers." Do **not** say "nobody has done it".

**Is your trust the same as RealGraph?**
No. In the spirit of it. RealGraph is learned, predicts a future interaction and decays old ones. Ours is a smoothed count with no decay.

**What is new, then?**
The combination in one explicit score, the use of the m-estimate for trust and community (our own design), and the test: one ranking code for the app and the evaluation, with a null world and a real dataset. The result of the test is negative.

**Why no learned baseline (SoRec, DiffNet)?**
The live app has no training data, and there was little time. It is a limit, and Chapter 7 names it.

**Why only 1 hop, when DiffNet shows 2 is better?**
DiffNet learns embeddings; our trust is a count, so the comparison is only by analogy. A 2-hop count needs a rule for the trust of a friend of a friend, and no source we found gives one. It is a limit.

**Did you read all these papers?**
Answer with the truth about your own reading. Chapter 2 says that for more than half of the sources only the abstract or a catalogue record was seen (by the notes, 26 of 44). Its rule: where such a source is used, the text says what the work is about or what its abstract says, and takes no result from a catalogue record. Not every sentence with such a source was checked against its notes when this file was written.

## 5. Check yourself

1. The committee points at reference [3] in the thesis. Which source is it, and what is its S number?
2. Which formula comes from Castellano et al., and which parts of our smoothing are our own?
3. Why must you not describe the method of Anagnostopoulos et al.?
4. What does the thesis take from Chen et al. 2009, and why is that support weak?

**Answers.** 1: RealGraph (Kamath et al. 2014), S[5]. 2: the form `(count + m × prior) / (total + m)`; using it for trust and community, the even-split prior and m = 5 are ours. 3: only its record was seen. 4: membership as a signal; it recommends communities, not posts, and its test uses sampled items.
