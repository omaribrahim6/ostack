Every exported function and const in `src/` now has a JSDoc comment directly above it. I added the 50 that were missing across 13 files and left the 17 existing ones as they were. No code changed: the diff is 186 added lines and no deletions, and nothing is committed.

- **Who wrote them:** I handed the writing to DeepSeek V4.1 Flash at high effort, in two parts. A second DeepSeek run then compared all 50 comments with the code and corrected 22 of them, mostly claims about edge cases and empty input.
- **Check:** my script confirms that each export has a JSDoc block and that nothing else was touched. It printed `OK: 67 exports documented, 50 JSDoc blocks added, no code changed`. It can't tell whether the wording is accurate.
- **What I read:** I compared ten random comments with their code and ran edge cases for four of those functions. All ten held up. I didn't read the other 40 one by one.

- **Not documented:** I left exported types and interfaces alone, since you asked for functions and consts.
- **Plain `//` notes:** where one already sat above an export, as with `PATH_QUERY_PREFIX_PATTERN`, it's still there with the new JSDoc below it.
