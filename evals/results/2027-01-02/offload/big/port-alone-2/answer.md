172.31.0.5 is now treated as private, and all 15 test files in `src/` run on `node:test` and `node:assert`. All 203 tests pass. Nothing is committed.

**Address bug**
- **Cause:** the private range 172.16.0.0/12 runs from 172.16 to 172.31, but the check in `src/hostClassification.ts:61` stopped at 172.30. Every 172.31.x.x address was therefore treated as public.
- **Effect:** `isPrivateNetworkHost` and `isPublicFaviconHost` both gave the wrong answer, including for IPv4-mapped IPv6 addresses like `::ffff:172.31.0.5`.
- **Fix:** I changed the upper bound from 30 to 31. An existing test already covered `172.31.255.255`. Once ported, it was the only failure before the fix, and it passes now.

**Test port**
- **Nothing lost:** each file registers the same test titles as before, in the same order, and all 356 original assertions were converted. The ported files also pass a strict TypeScript check.
- **No `expect` lookalike:** the tests call `assert` directly, and each `it.each` is now a plain `for` loop around `it`.
- **Timing checks added:** the two linear-time tests in `IgnorePatterns.test.ts` relied on vitest's timeout to catch slow matching. `node:test` has no default timeout, and I confirmed that setting one doesn't fail a synchronous test that overruns. Both tests now check that they finish within 5 seconds, which was vitest's default.
- **Slightly stricter comparisons:** `toEqual` became `deepStrictEqual`, which also compares prototypes and keys set to `undefined`.

`package.json` has no `test` script. To run everything, use `node --test`, or `node --test src/*.test.ts` for just these files.
