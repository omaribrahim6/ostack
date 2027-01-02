172.31.0.5 is now treated as a private address, and all 15 test files in `src/` run on `node:test` and `node:assert`. All 203 tests pass with `node --test src/*.test.ts`. Nothing is committed.

## The address bug
The private range 172.16.0.0/12 covers 172.16 to 172.31, but the check in `src/hostClassification.ts:61` stopped at 30. That left out every 172.31.x.x address. I changed the limit to 31; 172.15 and 172.32 are still treated as public.

An existing test already covered this range with `172.31.255.255`. With the old code put back in a separate copy, the ported version of that test fails, so it does catch this bug.

## The test port
- **Nothing lost:** I ran the old and new versions of each file side by side. The test names and the number of assertions run in each test matched in every file.
- **No `expect` stand-in:** every check is a direct `assert` call, and each `it.each` is now a plain `for` loop around `it`.
- **Stricter comparison:** `toEqual` became `deepStrictEqual`, which also checks for undefined properties and object types.
- **Time limits:** two tests in `src/IgnorePatterns.test.ts` relied on vitest's default 5-second timeout to catch slow pattern matching. `node:test` has no default timeout, and its `timeout` option didn't fail a test that blocks. Those two tests now measure their own time and fail at 5 seconds.
- **Node version:** one test uses `assert.partialDeepStrictEqual`, which older Node versions lack. It works on the v24.19.0 installed here.

I didn't hand any of this to the cheap model. The `expect` calls were regular enough for a script to convert, which the offload skill says to prefer.

`package.json` has no test script or vitest entry, so I left it alone.
