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

## New counts made by a reviewer (not in the report, not in the repository)

- **Reach on Digg.** The follow terms can lift a story only if a followee posted it or voted for it. The reviewer of Chapter 7 counted this on the test ranks: of the 9,400 Digg users in group 0-4 who follow someone, a followee was behind the test story of only 1,275 (14%). Where this was so, BL6 (full weight) had an NDCG@10 of 0.074 against 0.059 for BL2. The report gives this reading in words, with no number. It is the best answer to the question "why did follow trust do nothing on Digg?", so decide if you want it as an exploratory result (it needs a small code task).
- **BL6 beats the hybrid on Digg, with the same weight.** So the trust formula, our own addition, cost something there. The report says this now. Prepare an answer to "what does trust add over a plain count of followees?".

## Possible defects in the app (found by reading the code, not run, not fixed)

- The saved list shows posts that were deleted: `getSavedPosts` in `users.service.ts` has no `deletedAt` filter.
- A repost still shows its original after the original is deleted, or when its author is blocked: `rePost` is loaded with no filter in `posts.service.ts`. The `algo` feeds leave repost rows out, so the results of the thesis are not affected.
- `PostsService.create` with `rePostId` checks that the original is not deleted, but not that it is approved.

- Likes and comments have no block check: when Bob has blocked Alice, she can still like his post through the API, and Bob gets the notification (`interactions.service.ts`, `comments.service.ts`, `notifications.service.ts`).
- A quote reads no hashtags and no mentions from its text, and a repost or an edit does not raise the feed cache version, so the author's own feed can be up to 10 seconds old.
- The hashtag page and the saved list do not filter blocked users.

These are not in the Bugs Report. Use `/bugfix` if you want them fixed; the report does not hide them (Chapter 4 says what the filters test).

- A message that arrives in an open conversation stays unread until the reader opens the conversation again, so the sender gets no read mark (`ConversationList.tsx:71`, `MessageThread.tsx:97-108`). Chapter 8 names it.

## Questions of the reviewer of Chapter 8

- **Real mouse.** The walk-through and the demo were driven by a browser tool, in part with JavaScript clicks. The records leave a pass with a real mouse to you. Chapter 8 now says how it was done. If you made that pass, tell me the result and the text can say so. The school's rule on AI use decides if the tool must be named.
- **Paging.** No test adds a like between two pages. It is a small code task, if you want it.
- **Full rebuild.** `thesis:repro` ran to the end three times with equal hashes, but before the group comparison and the last report files were added. One more run (about 3 hours) before the freeze would close this.
- **The missing unique key.** The committee will ask why it is still open. The records only say that the migration was cut from the plan.
- **Screenshot 8.6** does not show the count in the menu, the part that really changes in real time. The text is right now; a new picture would be better.

## Sentences to confirm

- Chapter 6 says that the table against BL0 was made after the results were known, although the comparison itself was planned (family F2). This is true and careful. Keep it?
- Chapters 3 and 6 say that E7 was run twice (placeholder weights first, then the tuned ones). Keep it?
- Table E4 shows m = 2 as better than the frozen m = 5. A committee member may ask: with m = 2 or 0 the interval of group 0-4 on W2M is above 0 (no p-value). m was frozen before the test, so the report keeps m = 5.

