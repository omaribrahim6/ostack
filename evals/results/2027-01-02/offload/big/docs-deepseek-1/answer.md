All 67 exported functions and consts in `src/` now have a JSDoc comment. I added the 50 that were missing, across 13 files, and left the 17 existing ones as they were. No code changed, and nothing is committed.

- **Handed off:** DeepSeek V4.1 Flash wrote the comments in two parts. A second DeepSeek pass compared all 50 with the code and corrected 22 of them.
- **Check:** my script prints `PASS: 67 exports documented, code untouched`. It fails if an export has no JSDoc directly above it, if any existing line was removed or changed, or if an added line isn't a comment. It doesn't judge whether a comment is accurate.
- **My own reading:** I compared ten random comments with their code. Nine were right and one was wrong. The `parseSemver` comment implied that `1.2` returns null, when it actually parses as 1.2.0. I fixed it and confirmed the behaviour by running the function.

**What to look for in review:**
- I didn't check most of the other 40 against the code myself, so another small inaccuracy is possible.
- Some comments are long for two sentences because they spell out the edge cases. The densest are in `src/wslPaths.ts` and `src/path.ts`, so trim those first if you prefer a lighter style.
