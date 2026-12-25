**Each marker file is kept for 24 hours, and cleanup runs when the server starts and then about hourly. Markers are needed for at most about 10 minutes, so they stay roughly 23 hours 50 minutes longer than necessary.** I read the code but didn't run it.

**How long they're kept**
- The maximum age is one day (`apps/server/src/auth/replayMarkers.ts:22`), measured from the file's modified time. Only files strictly older than that are deleted (`replayMarkers.ts:29`, `:38-39`).
- Because cleanup is hourly, a file can last up to about 25 hours. It lasts longer if the server is off or a deletion fails.

**How often cleanup runs**
- It runs once when the server's background work starts, then again one hour after each pass finishes (`replayMarkers.ts:58-66`, started from `apps/server/src/server.ts:794`).
- If a pass fails, it logs a warning and the hourly schedule continues (`replayMarkers.ts:50-54`, `:61-63`).

**How much longer than needed**

A marker only matters while its proof would still pass the time check. After that, the time check rejects a reused proof by itself (`replayMarkers.ts:17-21`).

| Proof type | Longest a marker is needed | Extra time kept |
|---|---|---|
| Login proofs (DPoP) | 10 min: the proof's timestamp may be 5 min either side of the server's clock (`packages/shared/src/dpop.ts:19`, `:188-189`) | about 23 h 50 min (144× the need) |
| Cloud health and mint proofs | 7 min: 5 min maximum age, plus 60 s clock tolerance at each end (`packages/shared/src/relayJwt.ts:116-117`, `apps/server/src/cloud/linkChecks.ts:8-9`, `:85-88`) | about 23 h 53 min (about 206× the need) |

These are worst cases. A login proof from a device whose clock matches the server's only needs its marker for about 5 minutes. The hourly schedule can add up to another hour to the extra time.

**What cleanup leaves alone**

It only considers files that end in `.bin` and start with one of these prefixes (`replayMarkers.ts:15`, `:30-33`):
- `dpop-proof-` (`apps/server/src/auth/dpop.ts:22`)
- `cloud-mint-nonce-`, `cloud-mint-jti-`, `cloud-health-nonce-` and `cloud-health-jti-` (`apps/server/src/cloud/CloudLink.ts:119-128`)

Everything else stays, whatever its age:
- **Real secrets, which are also `.bin` files:** examples are `server-signing-key`, `cloud-mint-ed25519-public-key`, `cloud-relay-environment-credential`, and the `provider-env-…` and `provider-auth-…` files. The test ages 18 such names to 30 days and expects them all to survive (`apps/server/src/auth/replayMarkers.test.ts:16-35`, `:64`, `:73-80`).
- **Temporary files:** `<name>.bin.<uuid>.tmp` files are skipped even if they start with a marker prefix (`apps/server/src/auth/ServerSecretStore.ts:269`, `replayMarkers.test.ts:65-67`). They're normally removed right after the write (`ServerSecretStore.ts:281`), but this cleanup won't remove one left behind by a crash.
- **Markers that are 24 hours old or newer:** one exactly 24 hours old is kept (`replayMarkers.test.ts:63`, `:77`).
