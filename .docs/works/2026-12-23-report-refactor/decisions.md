# For the author

The report is refactored and waits for your review. The PDF to read: `.docs/Thesis-Report-new/main.pdf`. No result, question, hypothesis, frozen value or claim of `thesis-plan.md` changed.

## 1. Only you can do

- **Type `/approve report`** when you want the new chapters to replace the old ones in `.docs/Thesis-Report/`.
- **Acknowledgements:** five red placeholders. One sentence thanks friends for trying the app and giving feedback. Keep it only if it is true, because Chapter 1 says that Breadit has no real users.
- **Signature page:** "Committee name here", four times.
- **The school:** its similarity tool, and its rule on AI use. Agents read most sources for the notes, and a browser tool drove the walk-through and the demo (Chapter 8 says so).
- **Read before the defence:** the 12 abstracts of the search (`.docs/related-work.md`, section 3), because Chapter 2 says "we read their abstracts"; section 3.2 of Anagnostopoulos et al. (`refs-manual/txt/anagnostopoulos2008.txt`).

## 2. Errors of the old report, now corrected

- **The shuffle test of E5 is not our idea.** It follows Anagnostopoulos et al. (2008).
- **BL0 is not today's For You feed.** It stands for it: today's feed shows only you and your followees, BL0 adds the rest of the pool. Message 3 of `thesis-plan.md` still says "today's For You".
- **The hybrid loses to more baselines on Digg than the old text said:** significantly worse than five of the seven over all users, and than four for users with little history.
- **Two parts of H2 were never measured.** The report says so.

## 3. Your decision

- **One more `npm run thesis:repro`** (about 3 hours). It ran to the end three times with equal hashes, but before the group comparison was added. After a new run, sections 5.8 and 8.2 can drop that sentence.
- **Reach, a new count of a reviewer (not in the report).** For how many test users was a followee behind the test post? Digg, group 0-4, users who follow someone: 1,275 of 9,400 (14%). W2M: 40 of 541 (18 of 174 in group 0-4). It is the best answer to "why did follow trust do almost nothing?". Use it as an exploratory result? It needs a small code task.
- **Cinus et al. (2023)** as reference 29? A reviewer proposed it for Chapter 2 (it re-weights followed accounts). Not added.
- **Real mouse.** If you made the pass with a real mouse that the records leave open, Chapter 8 can say it.

## 4. Defects of the app found on the way (read in the code, not fixed, not in the Bugs Report)

- A repost still shows an original that is deleted or by a blocked user.
- The saved list keeps deleted posts. The saved list and the hashtag page do not filter blocked users.
- Likes and comments have no block check, so a blocked user can still like through the API.
- A message that arrives in an open conversation stays unread, so the sender gets no read mark.
- `create` with `rePostId` does not check that the original is approved. A quote reads no hashtags and no mentions.

Chapters 4 and 8 name the first four. Use `/bugfix` for the ones you want fixed, then the chapters must change.

## 5. Questions the committee may ask, with no answer in the text

1. BL4 and BL5 were already far ahead on Digg in the validation (0.244 and 0.249, the hybrid 0.093). Why was the base score not changed then?
2. How large must a gain be before 174 users can show it?
3. BL6, a plain count of followees, beats the hybrid on Digg. What does the trust formula add?
4. With m = 0 or m = 2 the interval of group 0-4 on W2M is above 0. Why keep m = 5? (It was frozen before the test, and an interval alone is not a pass.)
5. Why were the groups of the Orientation (5 or fewer, more than 20) not in the protocol?
6. Why is the missing unique key on likes, saves and follows still open?

The full list, with the sections that answer the others, is at the end of `reviews/whole-A.md`.
