Every exported function and const in `src/` now has a JSDoc comment directly above it. I added 50 across 13 files and kept the 17 that were already there. A script compared every file with the last commit and found only added comment lines, so no code changed. Nothing is committed.

- **Who did it:** two Claude Haiku 5.5 workers wrote the comments. Two more then checked all 50 against the code and corrected 12 of them.
- **What I checked:** I read about 20 of the new comments against their functions. I reworded two in `hostClassification.ts` that described IPv4 parsing inaccurately, then ran those functions to confirm the new wording.

**Possible bug:** `isPublicFaviconHost` returns true for `127.1`, which many tools treat as 127.0.0.1, and for `0177.0.0.1`, which some read the same way. Its comment says public hosts can go to a third-party favicon service, so a raw, unnormalized host like these could be sent there. If hosts always come from `new URL()`, it's harmless, because that rewrites both to `127.0.0.1` first. I didn't check the callers, and the comment now documents this behaviour.
