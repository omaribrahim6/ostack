Covered all four modules with new test files:

- `src/semver.test.ts`
- `src/hostClassification.test.ts`
- `src/IgnorePatterns.test.ts`
- `src/wslPaths.test.ts`

All 84 tests pass with `node --test` on the four files. The modules were restored unchanged; only the four test files were added.

## Gaps left

No gap reason failed review. The remaining unnoticed breaks are equivalent, unreachable, or type-only.

- `semver.ts`: 17 of 273 breaks. Line 11 (`split` limit), unreachable checks at 39-41, 66-68, 175-177, 179-181, 224-225, redundant trimming/filtering at 162/165, equivalent comparison forms at 86, 94, 170, 189, 193, 197, 190, 194, 198.
- `hostClassification.ts`: 60 of 459 breaks. Mostly unused trailing zeros in IPv6 prefix arrays and redundant range checks (lines 30, 51, 111, 112, 115, 123, 126, 127, 144, 157, and the prefix arrays at 87, 156, 162, 167-170, 173-174).
- `IgnorePatterns.ts`: 14 of 210 breaks. Unclosed-class boundary variants (35, 39, 40, 43, 50), redundant star/any handling (90, 91, 116, 149, 153), redundant range/empty checks (138, 156, 177).
- `wslPaths.ts`: 7 of 103 breaks. Line 70 empty-distro equivalent, unreachable null-configuration guards at 86-88 and 134-136, and type-only fields at 107-110.

## Bugs found

Verified by running the inputs directly. Tests leave these cases out rather than locking them in.

### `src/semver.ts`

- Malformed versions are accepted or rewritten:
  - `parseSemver("1.2.3-")` returns `{ major: 1, minor: 2, patch: 3, prerelease: [] }`; should return `null`. `normalizeSemverVersion("1.2.3-")` returns `"1.2.3"`.
  - `parseSemver("1.2.3-alpha..1")` returns prerelease `["alpha", "1"]`; should return `null`.
  - `parseSemver("1.2.3-.alpha")` returns prerelease `["alpha"]`; should return `null`.
  - `parseSemver("1.2.3-alpha_1")`, `parseSemver("1.2.3-01")`, and `parseSemver("01.2.3")` return parsed versions; per SemVer they should return `null`.
  - `parseSemver("1..2.3")`, `parseSemver("1.2.3.")`, and `parseSemver(".1.2.3")` return `1.2.3`; should return `null`.
  - `parseSemver("1.2.-3")` returns `1.2.0-3`; `parseSemver("1.+2.3")` returns `1.0.0`; `parseSemver("1.2.+3")` returns `1.2.0`; all should return `null`.
- Range checks ignore prerelease versions:
  - `satisfiesSemverRange("1.2.3-alpha", ">=1.2.3")` returns `true`; should be `false`.
  - `satisfiesSemverRange("1.2.3-alpha", "=1.2.3")` returns `true`; should be `false`.
  - `satisfiesSemverRange("1.2.3-alpha", "<1.2.3")` returns `false`; should be `true`.
  - `satisfiesSemverRange("1.2.3-alpha", ">=1.2.3-alpha")` returns `false`; should be `true` because prerelease targets are not accepted.
  - `satisfiesSemverRange("1.2.3-alpha..1", "=1.2.3")` returns `true`; should be `false`.

### `src/hostClassification.ts`

- `parseIpv4Address` coerces invalid parts with `Number`: `isLocalLoopbackHost("127..0.1")` and `isLocalLoopbackHost("127.0.0. 1")` return `true`; should return `false`.
- `isPrivateNetworkHost` validates only the first IPv6 hextet: `isPrivateNetworkHost("fc00:zzzz")` returns `true`; should return `false`.
- `normalizeHostname("[::1].")` returns `"::1]"`; should return `"::1"`.
- Expanded IPv6 forms are missed:
  - `isLocalLoopbackHost("0:0:0:0:0:0:0:1")` and `isPrivateNetworkHost("0:0:0:0:0:0:0:1")` return `false`; should return `true`.
  - `isPrivateNetworkHost("0:0:0:0:0:0:0:0")` and `isWildcardHost("0:0:0:0:0:0:0:0")` return `false`; should return `true`.
  - `isLocalLoopbackHost("::ffff:127.0.0.1")` and `listensOnLoopback("::ffff:127.0.0.1")` return `false`; should return `true`.
- `isPublicFaviconHost` misclassifies shorthand IPv4 and invalid hosts:
  - `"127.1"` returns `true`; should be `false` (`isLocalLoopbackHost` and `isPrivateNetworkHost` also return `false`, should be `true`).
  - `"192.168.1"` returns `true`; should be `false` (`isPrivateNetworkHost` returns `false`, should be `true`).
  - `"a..b"` and `"1.2.3.4.5"` return `true`; should be `false`.
  - `"64:ff9b::8.8.8.8"` returns `false`; should be `true` for public dotted NAT64. The hex form `"64:ff9b::808:808"` already returns `true`.
- `isSharedAddressSpaceHost("::ffff:100.64.0.1")` returns `false`; should be `true` for the IPv4-mapped form.

### `src/IgnorePatterns.ts`

Verified against `git check-ignore` (git 2.51.0):

- Double-star placement differs from gitignore:
  - Pattern `a**/b` with path `ab` returns `undefined`; git ignores it, expected `"ignored"`.
  - Pattern `a**/b` with path `a/x/b` returns `undefined`; git ignores it, expected `"ignored"`.
  - Pattern `/a**/*` with path `a` returns `undefined`; git ignores it, expected `"ignored"`.
- Reversed character-class ranges match nothing instead of git's behavior:
  - Pattern `[c-a]` with path `c` returns `undefined`; git ignores it, expected `"ignored"`.
  - Pattern `[a--]` with path `a` returns `undefined`; git ignores it, expected `"ignored"`.

### `src/wslPaths.ts`

No behavior bugs reported by the reviewer.
