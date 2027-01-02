Every exported function and const in `src/` now has a JSDoc comment directly above it. I added 50 across 13 files, and `gitPatchPath.ts` and `markdownFrontmatter.ts` already had theirs. The diff only adds comment lines: no code changed and no existing comment was touched. I worked out the bad-input and empty-input behaviour by reading the code, not by running it. Nothing is committed.

- **Exports with a `//` note:** `PATH_QUERY_PREFIX_PATTERN` and `countProjectMonogramGraphemes` already had a `//` note above them. I kept each note and put the JSDoc between it and the export.
- **Existing comments that don't meet your rule:** a few explain why something exists or how to use it, but not what it does or returns. Examples are `satisfiesSemverRange`, `scoreQueryMatch` and `IMAGE_DIMENSIONS_HEADER_BYTES`. I left them alone because you asked to keep existing comments, but I can extend them if you want.
- **Behaviour worth knowing:** some functions do things a caller might not expect, so the comments say so:
  - `isPrivateNetworkHost("")` returns `true`.
  - `resolveWorkspaceFilePath` keeps `..` segments, so its result can point outside the workspace root.
  - The `...` that `truncate` adds is not counted in `maxLength`.
