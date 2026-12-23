# Whole report, review A: story and consistency

Read from the first page to the last: the PDF of 24 December (87 pages, every page seen as an image) and all sources in `.docs/Thesis-Report-new/chapters/`. Files below are in that folder unless a path is given.

**The story holds.** The negative result of H1 is said in the same way in the abstract, Chapters 1, 6, 7 and 9, and each time next to the main numbers. The findings below are about names, two results in the wrong chapter, repeats and layout.

**The text edits were tried together on a copy.** Each old text exists exactly once (all boxes but A18, A19 and A21, which change no words). With all of them, the words are: abstract 249, Ch.1 1,897, Ch.2 2,396, Ch.3 2,498, Ch.4 3,098, Ch.5 3,179, Ch.6 2,571, Ch.7 2,495, Ch.8 1,553, Ch.9 1,095, appendix 1,820. All are inside the limits. Some additions need the cut of another box in the same chapter: Ch.3 needs the cut in A1, Ch.6 the cut in A8. Nothing was built, so look at the pages again after the layout fixes (A6, A17, A18, A19).

## Findings

**Applied on 2026-12-24, all but A21 (for the author).** A3 with the wording of B1.

- [x] **A1 · BLOCKER** · abstract.tex:13, introduction.tex:79 (§1.4), literature-review.tex:154 (§2.4), methodology.tex:29, 125, 133 (§3.1, 3.3, 3.4), discussion.tex:41 (§7.2), conclusion.tex:36 (§9.2) · "The default feed stays unchanged. The live feed and the evaluation share one ranking package" · "Live feed" names two different feeds. In §1.4, 3.3, 6.7 and 7.2 it is today's For You, which shows only posts of the user and the followees. In the abstract, §2.4, 3.1, 9.2 and Chapters 4 and 5 it is the feed that uses the ranking package. Read together, the text says that the feed users get today is ranked by the evaluated code. That is false: with no `algo`, For You "keeps the query it had before this work" (implementation.tex:118). Also, §2.4 and 3.1 say that shared code gives the same order, but §5.9 says that both sides can pass their own tests "and still order a feed differently". · Rule for the fix: "live feed" is only the feed with `algo`; the default is "today's For You". Chapters 4 and 5 can stay. The places in §6.7 are in A8.

  abstract.tex:13
  ```
  OLD: The live feed and the evaluation share one ranking package,
  NEW: The app and the evaluation share one ranking package,
  ```
  introduction.tex:79
  ```
  OLD: which the live feed leaves out
  NEW: which today's feed leaves out
  ```
  literature-review.tex:154
  ```
  OLD: The live feed and the test use the same ranking package, so the same data give the same order in both.
  NEW: The app and the test use the same ranking package, and a parity test compares their orders (Section~\ref{sec:impl-ranking}).
  ```
  methodology.tex:29
  ```
  OLD: The live feed and the evaluation build the pool, score it and sort it with the same code (Chapter 5), so on the same data both give the same order.
  NEW: The three orders that a user can choose in For You, below called the \textbf{live feed}, and the evaluation use the same code to build, score and sort the pool. A parity test compares the two (Section~\ref{sec:impl-ranking}).
  ```
  methodology.tex:125
  ```
  OLD: The live For You feed shows only posts
  NEW: Today's For You feed shows only posts
  ```
  methodology.tex:133 (the cut that pays for the line above)
  ```
  OLD: Each of the two sources can test what the other cannot. In the synthetic data
  NEW: In the synthetic data
  ```
  discussion.tex:41 ("stronger" was never measured: §9.1 says that today's feed "was not compared directly")
  ```
  OLD: For users who follow nobody, BL0 is stronger than the live feed, and harder to beat (Section~\ref{sec:results-foryou}).
  NEW: For users who follow nobody, BL0 shows posts that today's feed leaves out, so it is harder to beat (Section~\ref{sec:results-foryou}).
  ```
  conclusion.tex:36
  ```
  OLD: one ranking package for the live feed and the evaluation, and
  NEW: one ranking package for the app and the evaluation, and
  ```

- [x] **A2 · MAJOR** · system-analysis-and-design.tex:178 (§4.3, Algorithm 3, line 4) · "key ← (u, mode, cursor, cache version of u, asOf)" · As printed, the cache key does not hold `algo`, which the algorithm lists as a separate input. Then `chrono` and `social` would share one cached page for 10 seconds, a real bug. The code is right. · `apps/backend/src/posts/posts.service.ts:206-216`: `modeKey` is `algo-${algo}`.
  ```
  OLD: ($u$, mode, cursor, cache version of $u$, \texttt{asOf})
  NEW: ($u$, mode, \texttt{algo}, cursor, cache version of $u$, \texttt{asOf})
  ```

- [x] **A3 · MAJOR** · discussion.tex:23 (§7.1) and discussion.tex:75 (§7.4) · "For m = 0 and m = 2 the interval of group 0-4 lies above 0" and "in W2M with shuffled times, the interval of this group is above 0" · Two results about the group of H1 appear for the first time in the Discussion, although Chapter 6 owns every result. Both are in favour of the hybrid, so a reader may ask why Chapter 6 does not show them. · `p7-e4-m0/compare.csv` (0.0047 to 0.0267), `p7-e4-m2/compare.csv` (0.0036 to 0.0621), `p7-e5-shuffle/compare.csv` (0.0095 to 0.0639), all K = 10, group 0-4, no p-value.

  experiments-and-results.tex:352 (§6.9)
  ```
  OLD: The gain is highest at $m = 2$, but the four intervals overlap.
  NEW: The gain is highest at $m = 2$, but the four intervals overlap. In group 0--4, the interval lies above 0 at $m = 0$ and $m = 2$, with no $p$-value.
  ```
  experiments-and-results.tex:405 (§6.10)
  ```
  OLD: against \eFiveWTwoMNdcgTenAllGain{} without the shuffle.
  NEW: against \eFiveWTwoMNdcgTenAllGain{} without the shuffle. In group 0--4, its interval is above 0 too.
  ```

- [x] **A4 · MAJOR** · experiments-and-results.tex:478 (§6.14, Table 23) · "Summary of the results" · The summary has no row for E4. The largest gain of the thesis (0.045 over all users of W2M) and its source (0.043 from the community term alone) are in the abstract, §1.4, 7.4 and 9.1, but not in the table that sums up the results. · Table 18; key message 4 of `thesis-plan.md`. · Add one row before the row of BL0:
  ```
  OLD:     BL0 (stands for today's For You) & 
  NEW:     Source of the gain (E4) & Over all users of W2M, the hybrid gains \eFourWTwoMNdcgHTenAllGain{} over BL2, and the community term alone \eFourWTwoMNdcgHCommTenAllGain{}. In group 0--4, it is not clear which term matters. \\
      BL0 (stands for today's For You) & 
  ```

- [x] **A5 · MAJOR** · implementation.tex:235 (§5.8); the same claim is in abstract.tex:13, introduction.tex:97, literature-review.tex:117, methodology.tex:229 and conclusion.tex:37, 74 · "A full run takes about three hours." · Six places say that one command rebuilds every result. Only a list item about TC4 in §8.2 says that the command, as it is now, has never run from start to end: the last full run was before the group comparison was added. The section that owns the command must say it. (This is the open box R16 of `ch1-ch9.md`.) · test-cases-and-demonstration.tex:106.
  ```
  OLD: A full run takes about three hours.
  NEW: A full run takes about three hours. It ended with equal hashes three times, but before the group comparison of step 5 was added. Since then, only that step was run again (Section~\ref{sec:test-cases}).
  ```
  If the author makes one more full run before the freeze, write that instead, and change §8.2 too.

- [x] **A6 · MAJOR** · appendix.tex:176 (Appendix B), pages 73 and 74 · Table 27 · Page 74 starts with the header of Table 27 and two rules, with no row between them. It looks like a table that lost its data. The 15 rows fill page 73, and only the closing line goes to the next page. · PDF page 84. · Cut one sentence above the table (§B.1 already points to Section 6.6):
  ```
  OLD:  In Chapter 6, Table~\ref{tab:results-e2} shows F1 at $K = 10$, and Table~\ref{tab:results-foryou} shows the part of F2 against BL0 at $K = 10$.
  NEW: (nothing)
  ```
  If the empty header is still there after the build, add `\enlargethispage{2\baselineskip}` on the line before `{\scriptsize\singlespacing` of Table 27 (line 193).

- [x] **A7 · MAJOR** · introduction.tex:79 (§1.4) · "Against today's For You, the answer depends on the data." · The bold line says that the hybrid was compared with today's For You. §9.1 says that this feed "was not compared directly", and §1.5 says that the default feed "was not evaluated". The titles of §6.7 and 7.2 were already changed to BL0; this line was not. The last sentence of the item also has to be read twice.
  ```
  OLD: \textbf{Against today's For You, the answer depends on the data.} The baseline BL0 only stands for this feed: it puts
  NEW: \textbf{Against BL0, the answer depends on the data.} This baseline only stands for today's For You: it puts
  ```
  ```
  OLD: For users with little history, it significantly beats BL0 only on Digg, and no baseline on W2M.
  NEW: For users with little history, it significantly beats BL0 on Digg, but no baseline on W2M.
  ```

- [x] **A8 · MINOR** · experiments-and-results.tex:250 (§6.7) · "BL0 is not the same feed. The live feed shows only posts of the user and of followees, ..." · Repeat. §3.3 (Table 2 and the text under it) explains the difference in full, and §1.4, 4.2 and 5.5 name it too. Cut it here: §3.3 owns it. This also pays for A3 and A4.
  ```
  OLD: BL0 is not the same feed. The live feed shows only posts of the user and of followees, and no community posts. BL0 puts the posts of followees first and then adds the rest of the pool, each part newest first, so that it ranks the same posts as every other method. For a user who follows nobody, the live feed shows only the user's own posts,
  NEW: BL0 is not the same feed: it also ranks the rest of the pool, which today's feed leaves out (Section~\ref{sec:method-baselines}). For a user who follows nobody, today's feed shows only the user's own posts,
  ```

- [x] **A9 · MINOR** · introduction.tex:36, 64, 67 (§1.2, 1.4) · "amount of friend engagement in the pool" · H2 uses "friend" and "pool", and Chapter 1 explains neither. No sentence says that a "friend" here is a followee, the word used everywhere else. The words of H2 are fixed, so explain them before it. The cut is the question that closes §1.2: RQ1 asks the same one page later.
  ```
  OLD: Can follows and communities give For You a better order, and can a repeatable test show it?
  NEW: (nothing; remove the empty paragraph too)
  ```
  ```
  OLD: called cells: low, middle and high.
  NEW: called cells: low, middle and high. In H2, a friend is a followee, and the pool is the set of recent posts that every method ranks.
  ```

- [x] **A10 · MINOR** · methodology.tex:48 (§3.2) · "Both signals are built from the positives of a user: likes, comments and reposts." · Chapter 1 and H1 say "interactions", Chapter 3 defines "positives", and then the text uses both ("earlier interactions", "earlier positives"). No sentence says that they are the same. The cut in A1 (methodology.tex:133) pays for it.
  ```
  OLD: Both signals are built from the \textbf{positives} of a user: likes, comments and reposts.
  NEW: Both signals are built from the \textbf{positives} of a user: the likes, comments and reposts that H1 calls interactions.
  ```

- [x] **A11 · MINOR** · methodology.tex:25 (§3.1); experiments-and-results.tex:163, 167, 221 (§6.6) · "co-primary tests", "below the Holm level (0.05)" · (a) Chapter 6 uses "co-primary" three times, and Chapter 3, which owns the definitions, never does. (b) "Holm level" is wrong as a term. In Holm's method the level changes from one comparison to the next. An adjusted p is compared with 0.05, as §3.7 says.
  ```
  OLD: H1 has two tests, one on synthetic and one on real data, and each is judged alone.
  NEW: H1 has two \textbf{co-primary} tests, one on synthetic and one on real data, each judged alone.
  ```
  ```
  OLD: below the Holm level (0.05) and
  NEW: below 0.05 and
  ```
  ```
  OLD: the Holm-adjusted $p$ is not below the Holm level on either dataset
  NEW: the Holm-adjusted $p$ is not below 0.05 on either dataset
  ```
  ```
  OLD: which is not below the Holm level.
  NEW: which is not below 0.05.
  ```
  `thesis:check` allows 0.05 in this file only next to "Holm level" (`scripts/thesis-check/allow-numbers.tsv`, line 90): change those words to "Holm" there.

- [x] **A12 · MINOR** · experiments-and-results.tex:287 and 272 (§6.8) · Figure 13, title "W2 cells (synthetic)"; "The bin 1--4" · The caption of the same figure and all of Chapters 6 and 7 say "W2 worlds". "Bin" is used seven times in §6.8 and is never introduced.
  ```
  OLD: title={W2 cells (synthetic)}
  NEW: title={W2 worlds (synthetic)}
  ```
  ```
  OLD: We read it from the gains by the number of followees that a user has at the test time
  NEW: We read it from the gains in four bins, by the number of followees that a user has at the test time
  ```

- [x] **A13 · MINOR** · implementation.tex:154 (§5.5) · "Paging at one time." · Repeat of §4.3 (the cursor holds t, the pool is ranked again, new likes and posts do not move a post). Only the last sentence is new, and it limits what §4.3 promises. Keep that and cut the rest.
  ```
  OLD: The cursor holds the time $t$ of the ranking, and the score and the id of the last post shown (Section~\ref{sec:design-activity}). The backend ranks the pool again at $t$ and continues after that post. New likes and new posts cannot move a post between two pages. Taking something back can (a like, a follow, a membership), and so can a block, a deletion or an approval, because these are read as they are now.
  NEW: Section~\ref{sec:design-activity} explains the cursor. It holds the time $t$, and the score and the id of the last post shown. A post can still move between two pages when something is taken back (a like, a follow, a membership), or after a block, a deletion or an approval, because these are read as they are now.
  ```

- [x] **A14 · MINOR** · test-cases-and-demonstration.tex:123 (§8.3) · "A repost still shows an original that is deleted ... A like or a comment from a blocked user is accepted." · The four gaps are listed in full in §4.5 and again here, almost in the same words. §9.4 points to §4.5, so keep the list there and cut this one.
  ```
  OLD: Four are the gaps of Section~\ref{sec:design-architecture}, which we found by reading the code and did not run. A repost still shows an original that is deleted or whose author is blocked. The saved list keeps deleted posts. The hashtag page and the saved list do not filter blocked users. A like or a comment from a blocked user is accepted. Because of the first gap, FR23 does not yet hold for reposts.
  NEW: Four are the gaps listed in Section~\ref{sec:design-architecture}, which we found by reading the code and did not run. Because of the first one, a repost of a deleted post or of a blocked author, FR23 does not yet hold for reposts.
  ```

- [x] **A15 · MINOR** · discussion.tex:17 (§7.1) · "Over all Digg users, it is significantly worse than five of the seven (BL0, BL2t, BL4, BL5 and BL6)." · The full list of names is already in §6.5, Table 13, Table 23 and §9.1. Keep the result and cut the names. Use the space for a loose end: §2.3.2 and 6.5 report coverage, the hybrid is lower than BL2 on W2M (0.210 against 0.250), and no later chapter mentions it.
  ```
  OLD: Over all Digg users, it is significantly worse than five of the seven (BL0, BL2t, BL4, BL5 and BL6). For users with little history, it is significantly worse than four of these (all but BL0). On W2M, it beats all seven over all users, but none of them significantly for users with little history (Section~\ref{sec:results-e1}).
  NEW: It is significantly worse than five of the seven over all users, and than four for users with little history. On W2M, it beats all seven over all users, but none significantly for users with little history. There it also shows fewer different posts than BL2 (Section~\ref{sec:results-e1}).
  ```

- [x] **A16 · MINOR** · implementation.tex:110 (§5.4) · "The thesis checks that events arrive (Chapter 8) and does not measure how fast." · Not true for one of the events of Table 7. §1.5 and 8.1 say that no test covers the read marks.
  ```
  OLD: The thesis checks that events arrive (Chapter 8) and does not measure how fast.
  NEW: The tests check that every event except the read mark arrives (Chapter 8). We did not measure how fast.
  ```

- [x] **A17 · MINOR** · literature-review.tex:131 (§2.4), pages 10 to 12 · Table 1 · The table stands alone in the middle of page 11, with white space above and below. The last paragraph of the chapter is cut in two: one line on page 10 and four lines alone on page 12. The option `p` allows this. At the top of page 11, the table leaves room for the paragraph, and page 12 goes away. The short caption also helps A19.
  ```
  OLD: \begin{table}[htbp]
    \centering
    \caption{The closest work.
  NEW: \begin{table}[!t]
    \centering
    \caption[The closest work, compared with this thesis]{The closest work.
  ```

- [x] **A18 · MINOR** · system-analysis-and-design.tex:103 to 121 (§4.2), pages 23 and 24 · Table 6 · The table is cut before its last row. Flow d is alone at the top of page 24, with no header, and it is the row that the next sentence talks about. The table is short enough for one page, so it does not need `longtable`.
  ```
  OLD: {\small\singlespacing\setlength{\LTcapwidth}{\textwidth}
       \begin{longtable}{<columns>}
         \caption{...} \label{tab:design-uc-feed}\\
         ...
       \end{longtable}}
  NEW: \begin{table}[!t]
       \small\singlespacing
         \caption{...} \label{tab:design-uc-feed}
       \begin{tabular}{<the same columns>}
         ...
       \end{tabular}
       \end{table}
  ```
  Keep the rows and the caption as they are; only the `\\` after the label goes away.

- [x] **A19 · MINOR** · `.docs/Thesis-Report-new/main.tex`:287-291; references.tex:6 · Table of Contents, "List of Tables viii" · The list starts on page vii. The entry is written after the list, and the list runs over two pages, with three lines alone on page viii. Write the entry first, and give Tables 2, 3 and 24 a short caption for the list (Table 1 has one in A17). The list then fits on one page.
  ```
  OLD: \listoftables
       \addcontentsline{toc}{chapter}{List of Tables}
  NEW: \addcontentsline{toc}{chapter}{List of Tables}
       \listoftables
  ```
  The same order for `\listoffigures` (its page is right now, but only because the list is short). The References also end with five lines alone on page 70: try `itemsep=0.5em` in references.tex:6.

- [x] **A20 · MINOR** · five sentences that I read twice

  conclusion.tex:16 (§9.1)
  ```
  OLD: For users with little history, the hybrid is significantly better than none of the seven, and which term matters is not shown.
  NEW: For users with little history, no lead over these seven is significant, and we cannot say which term matters.
  ```
  experiments-and-results.tex:479 (Table 23)
  ```
  OLD: On W2M, it is significantly better than all of F2 over all users, and than none of them in group 0--4.
  NEW: On W2M, its lead over all seven is significant over all users, and over none of them in group 0--4.
  ```
  system-analysis-and-design.tex:201 (§4.4; "gain" is a defined term)
  ```
  OLD: The gain that is left is small: Redis keeps
  NEW: The advantage is small: Redis keeps
  ```
  system-analysis-and-design.tex:280 (§4.5; "reactions" are the positives of Chapter 3)
  ```
  OLD: how the reactions to a post are counted
  NEW: how the positives of a post are counted
  ```
  literature-review.tex:41 (§2.1.3)
  ```
  OLD: and these sources give no rule for how much a score that counts should trust a contact of a contact.
  NEW: and these sources do not say how much weight a score like ours should give to a contact of a contact.
  ```

- [ ] **A21 · MINOR, for the author** · acknowledgement.tex:6, 8, 12 · "I thank [names of friends or classmates] for trying the app and for their honest feedback" · Five red placeholders are printed on page iii. This sentence also says that friends tried the app and gave feedback, while §1.2 says that Breadit "has no real users". A committee member can ask where that feedback is. Keep the sentence only if it is true, and be ready to say that it was informal and was not used in the evaluation. The signature page still has "Committee name here" four times.

## Checked, nothing to change

- **References in the text.** Every section, table, figure and algorithm number points to the right place, also "lines 3 to 5 of Algorithm 1" and "Line 9" of Algorithm 2. Each figure, table, listing and algorithm is named in the text.
- **Counts that stand in more than one place.** 1,074 tests in 90 files (I added up Table 26), 48 problems with 40 fixed and 8 open, 13 methods, 13 runs (3 + 10), 15 and 84 comparisons, 23 of 25 tables, three new requirements, five other known problems.
- **Significance claims.** "Five of the seven", "four of them", "none on W2M" and "every history group" for BL6 agree with Tables 29 and 30.
- **Figures.** All 22 can be read at A4 size. The smallest text is in Figures 1 and 9.

## Ten questions for the defence, hardest first

1. **On your only real data, the formulas of Reddit and Hacker News score about eight times higher than your hybrid (0.197 and 0.199 against 0.024). Why did you build on the Explore score at all?** §1.4 and Table 2 say why BL2 is the reference (H is BL2 plus the two signals). §7.1 explains why BL2 is weak on Digg, and §9.4 item 3 proposes the other base. Why this base was not changed after validation, where BL4 and BL5 were already far ahead (Table 11: 0.244 and 0.249 against 0.093): **no answer in the text.**
2. **You wrote the generator. It uses the count that your follow terms weigh, and a community is a topic. Is the gain of 0.045 more than your own assumption coming back?** §3.4, 6.10, 7.4 and 7.6. The honest answer is there: it shows what the score can use if such signals exist, not that real users behave this way.
3. **With 174 users, how large must a gain be before your test can find it?** §3.7 and 7.6 say that no power analysis was made. The size itself: **no answer in the text.**
4. **Why did follow trust do almost nothing on Digg? How often was a followee behind the test story?** §7.1 gives three readings (scale, content, reach) and says that the thesis does not report how often. The number: **no answer in the text** (see `decisions.md`, "Reach on Digg").
5. **On Digg, BL6, a plain count of followees, beats your hybrid. What does the trust formula add?** §7.1 says that the trust weights cost something there. A case where trust is better than the count, with the same α: **no answer in the text.**
6. **With m = 2, or with the group "5 or fewer", the interval is above 0. The Orientation asked for that group at the start. Are you one choice away from a pass, and why was it computed only after the test?** §3.7 (the rule has two conditions), §6.6.1 and 7.1 (no p-value, fixed before the test). Why the group was not in the protocol: **no answer in the text.**
7. **You changed the H0 gate after you saw validation results. Would the first version have passed the test?** §3.6 gives the reason, §6.4 the answer: its interval also contains 0, but only just. §7.6 adds that the gate is weak.
8. **BL0 is not today's For You. What can you say about the feed that your users really get?** §3.3, 6.7 and 9.1: nothing directly; it was not evaluated.
9. **α and β are at the edge of a grid that you had already widened. How do you know that the tuning is finished?** §6.2 (the last step brought 0.0003 on W2M) and §7.6 (better values may lie outside). For α on Digg, the size of the last step: **no answer in the text.**
10. **How do you know that the app shows the order that you evaluated, also for Digg?** §5.6 and 8.2: the parity test on 100 synthetic pairs. For Digg only the shared package and the tests of the index, and §5.6 says so.
