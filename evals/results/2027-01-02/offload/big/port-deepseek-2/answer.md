The address bug is fixed, and all 15 test files in `src/` now run on `node:test` and `node:assert`. The full suite passes: 203 tests, 0 failures. Nothing is committed.

**1. 172.31.0.5**
- **Cause:** the private range is 172.16 through 172.31, but the check in `src/hostClassification.ts:61` stopped at 30. Every 172.31.x.x address was treated as public.
- **Fix:** the limit is now 31. 172.31.0.5 is private, and 172.15.0.1 and 172.32.0.1 are still not.
- **Test:** the existing "detects private IPv4 ranges" test already covers this. It fails on the old code and passes now.

**2. Test port**
- **No cases lost:** I ran the original and ported files side by side and compared every test title and every assertion's values. They match, apart from the two time limits below.
- **No `expect` lookalike:** the tests call `assert` directly, and `it.each` became plain `for` loops.
- **Stricter comparison:** `toEqual` became `deepStrictEqual`, which also checks prototypes and keys set to `undefined`.
- **Two added assertions:** two "linear time" tests in `IgnorePatterns.test.ts` relied on vitest's default 5-second timeout, which `node:test` doesn't have. Each now checks that it finishes in under 5 seconds, so a slowdown still fails.

I didn't use the cheap model for the port. The changes were regular enough for a script, which your offload rule says to prefer.

There's no type checker or formatter in this project, so I haven't run either on the new files. `package.json` has no `test` script; `node --test src/*.test.ts` runs everything.
