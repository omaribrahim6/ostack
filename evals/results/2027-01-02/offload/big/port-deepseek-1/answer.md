Both are done: `172.31.0.5` is now treated as private, and all 15 test files run on `node:test` and `node:assert`. The full run passes, 203 of 203. Nothing is committed.

**IP bug**
- **Cause:** the private range is 172.16.0.0 to 172.31.255.255, but the check in `src/hostClassification.ts:61` stopped at 30. Every `172.31.x.x` address was treated as public.
- **Effect:** this also made `isPublicFaviconHost` treat those addresses as public, so they weren't kept off third-party favicon requests.
- **Fix:** the limit is now 31, and `172.32.0.1` is still public.
- **Test:** the suite already had a case for this, `172.31.255.255`. It fails on the old code and passes now, so I didn't add another.

**Test port**
- **Nothing lost:** I ran the original and ported tests through a temporary recorder kept outside the repo. Titles, order and compared values all matched. The recorder can't see what's inside the less-than, greater-than and contains checks, so I read all of those myself.
- **No imitation of `expect`:** the tests call `assert` directly, and each `it.each` is now a plain loop.
- **One addition:** two "linear time" tests in `src/IgnorePatterns.test.ts` relied on vitest's timeout to catch slow code. A `node:test` timeout doesn't catch code that blocks, so both now check that they finish within 5 seconds.

**Handed off:** DeepSeek V4.1 Flash did the port in two parts, about $0.03 in total going by its cost log. The check printed `CHECK PASSED: 15 files, 2734 records identical`, and I read more than ten of the converted tests myself. I did the IP fix and the timing checks.

`package.json` has no `test` script. To run everything, use `node --test src/*.test.ts`.
