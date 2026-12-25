Added tests for all four modules, without changing the modules:

- `src/semver.test.ts`: normalization, parsing, comparison, prerelease ordering, caret/range matching, and invalid inputs.
- `src/hostClassification.test.ts`: hostname normalization, loopback, tailnet, shared address space, private network, public favicon filtering, wildcard, bind detection, and URL formatting.
- `src/IgnorePatterns.test.ts`: comments, escaping, whitespace handling, negation precedence, anchoring, folder-only rules, wildcards, globstars, character classes, UTF-8, and pathological pattern performance.
- `src/wslPaths.test.ts`: UNC path parsing, project selection matching, project picker target resolution, and environment configuration application.

All 60 tests pass under `node --test`.
