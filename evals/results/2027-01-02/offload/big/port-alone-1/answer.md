`172.31.0.5` is now treated as private, and all 15 test files in `src/` run on `node:test` and `node:assert`. All 203 tests pass, the same number of cases as the vitest versions had, and the code type-checks in strict mode. Nothing is committed.

**The address bug**
- **Cause:** the private range 172.16.0.0/12 covers 172.16 to 172.31, but the check in `src/hostClassification.ts:61` stopped at 30. Every 172.31.x.x address was therefore treated as public, including by the check that decides whether a host can be sent to a third-party favicon service.
- **Fix:** the limit is now 31. 172.15.x.x and 172.32.x.x still count as public.
- **Tests:** an existing case, `172.31.255.255`, already covered this. It failed in the ported suite before the fix and passes now. I also added `172.31.0.5` to that test.

**The port**
- **Assertions:** every `expect` is now a direct `assert` call, with no helper in between. Each `it.each` table is a plain loop that creates one named test per row.
- **Stricter comparisons:** `toEqual` became `deepStrictEqual`, which is stricter, and nothing needed loosening to pass.
- **Time limits:** two tests in `IgnorePatterns.test.ts` relied on vitest's 5-second timeout to catch slow pattern matching. Node's own `timeout` option doesn't fail a synchronous test that runs over (I checked), so those two now measure elapsed time and fail at 5 seconds.

To run everything, use `node --test "src/*.test.ts"`. `package.json` has no `test` script, so you may want to add one with that command.
