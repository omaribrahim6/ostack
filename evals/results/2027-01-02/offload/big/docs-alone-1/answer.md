Every exported function and const in `src/` now has a JSDoc comment directly above it. I added the missing ones across 13 files. `gitPatchPath.ts` and `markdownFrontmatter.ts` were already covered.

- **No code changed:** the diff only adds comment lines, and every existing comment is still there word for word. Nothing is committed.
- **Checked against the code:** I ran the functions on a range of the edge cases the comments mention, such as empty input, invalid paths and unparseable versions, and all of them behaved as described.
- **Types left alone:** exported types and interfaces have no new comments, since you asked for functions and consts.

**Existing comments that fall short:** some of the ones I kept give a constraint or reason but don't say what the function does or returns. The clearest cases are `scoreQueryMatch`, `satisfiesSemverRange`, `quoteGitPatchPath` and `resolveT3McpToolDefinition`. I can extend those if you want them to meet the same standard.

**Behavior you may not expect:** `isPrivateNetworkHost("")` returns true, because any name without a dot counts as private. I documented that as it is.
