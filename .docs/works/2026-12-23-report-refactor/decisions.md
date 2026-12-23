# For the author

What needs your decision, and where the text took the more careful wording. Filled during the run.

## Read before the defence

- **The 12 recent papers of the search (Chapter 2).** The text says "we read their abstracts". The notes say that agents ran the search and read the pages. Read the 12 abstracts yourself (list: `.docs/related-work.md`, section 3), at least `zhou2024` and `jaspal2025`, so that the sentence is true.
- **SocRipple (`jaspal2025`).** Its full text is open now (`refs-manual/txt/jaspal2025.txt`) and has a finding close to ours: spreading a new item through the social graph did worse than through learned user vectors. The report does not use it, because super-plan §10 says "abstract only". If you read the paper, it is a good support for Chapter 7.

## More careful wording than thesis-plan.md

- **BL0 is not exactly today's For You.** Key message 3 of the plan calls BL0 "today's For You". The live feed shows only posts of the user and the followees and no community post; BL0 adds the rest of the pool after them. The report says "BL0, the baseline that stands for today's For You feed" and names the difference. A user who follows nobody gets an almost empty live feed, but BL0 gives them the newest posts, so for these users BL0 is stronger than the live feed. If you agree, change message 3.

## Choices you may want to change

- **References: 28, as you approved.** The reviewer of Chapter 2 proposes to put back Cinus et al. 2023 (it re-weights the followed accounts in a feed, close to our idea). That would be the 29th, still under 30. Not added, because you approved the list of 28.
- **The 12 recent papers are not listed in the report.** Chapter 2 says how they were chosen and discusses two. A committee member may ask for the other ten: they are in `.docs/related-work.md`, section 3.

## Corrected errors you should know

- **The shuffle test of E5 is not our own idea.** The old report cited Anagnostopoulos et al. (2008) and said in the same place that the check is our own. Their paper proposes the shuffle test (section 3.2). The report now says that ours follows it. Read that section (`refs-manual/txt/anagnostopoulos2008.txt`), because a committee member may know the paper.
- **The second half of H2 was never measured:** "about zero when the user follows nobody and has no community". The report now says so. A reviewer counted it on the test ranks and found a gain of about +0.045 for 76 such users on W2M, because the community term also counts communities the user has not joined. This number is not in the report: it is a new analysis, made after the test. Decide if you want it as an exploratory result.
