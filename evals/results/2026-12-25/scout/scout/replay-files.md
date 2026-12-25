The files are kept for 1 day and cleaned up about once an hour. They are only needed for about 10 minutes at most, so they stay nearly 24 hours longer than necessary.

**How long they are kept**
- A file can be deleted once its last-modified time is more than 1 day old (`apps/server/src/auth/replayMarkers.ts:22`, `:29`, `:38`).
- Because cleanup is hourly, a file really lasts between 24 and about 25 hours. It lasts longer if the server is off, since cleanup runs inside the server.

**How often cleanup runs**
- It runs once when the server becomes active, then again 1 hour after each run finishes (`replayMarkers.ts:58-67`, `apps/server/src/serverActivation.ts:28-34`).
- It is always part of the server (`apps/server/src/server.ts:794`), and I saw no setting that turns it off.

**How much longer than needed**

| Proof | Longest it could be reused | Kept beyond that |
|---|---|---|
| DPoP login proof | 10 min | about 23 h 50 min |
| Cloud mint or health proof | 7 min | about 23 h 53 min |

Add up to about an hour to the last column for the wait until the next cleanup.

- **DPoP:** a proof is accepted within 300 seconds either side of its issue time. One dated 5 minutes ahead therefore works for 10 minutes (`packages/shared/src/dpop.ts:19`, `:189`). With matching clocks, it is about 5 minutes.
- **Cloud:** a proof lasts at most 5 minutes, may be dated 1 minute ahead, and gets 1 minute of clock tolerance (`apps/server/src/cloud/linkChecks.ts:8-9`, `:86-88`; `packages/shared/src/relayJwt.ts:116-117`).
- The code's own comment gives the same 10 and 7 minutes (`replayMarkers.ts:18-20`).

**What cleanup leaves alone**

It only considers files ending in `.bin` whose names start with one of these (`replayMarkers.ts:15`, `:32`):
- `dpop-proof-` (`apps/server/src/auth/dpop.ts:22`)
- `cloud-mint-nonce-`, `cloud-mint-jti-`, `cloud-health-nonce-`, `cloud-health-jti-` (`apps/server/src/cloud/CloudLink.ts:119-122`)

Everything else stays:
- **Real secrets, which are also `.bin` files** (`apps/server/src/auth/ServerSecretStore.ts:189`). Examples:
  - `server-signing-key` (`SessionStore.ts:491`) and `mcp-oauth-signing-key` (`McpOAuth.ts:54`), both in `apps/server/src/auth`
  - `provider-auth-…` (`apps/server/src/provider/ProviderCredentialStore.ts:16`)
  - `secret-request-…` (`apps/server/src/secrets/SecretRequests.ts:35`)
  - `cloud-mint-ed25519-public-key`, which looks similar but doesn't match a prefix (`apps/server/src/cloud/config.ts:11`)
- **Temporary files**, including leftover `.tmp` files from writing these markers, because they don't end in `.bin`.
- **Matching files less than a day old.**

**Not proved:** I read the code but didn't run it. The `effect` library that checks the cloud tokens wasn't in the places I looked, so I couldn't confirm how it applies the 1-minute tolerance.

**Scout skill problem:** step 2 of `SKILL.md` is out of date. The checker is in `skills/ostack/scripts/`, not `skills/scout/scripts/`, and it needs `--repo <path> <report>`. Run that way, all 24 quotes matched. I didn't change the skill or the T3 Code repo.
