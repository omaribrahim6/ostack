**A pairing code lasts 5 minutes by default and works once.** The default is set at `apps/server/src/auth/PairingGrantStore.ts:326`, and an explicit TTL overrides it (`:473-475`). I read the code but didn't run the tests.

Paths below are relative to `apps/server/src/` unless they start with `packages/` or `apps/`.

| Case | Lifetime | Source |
|---|---|---|
| **Settings → Create link** (including in the desktop app) | 5 min; the request sends no TTL | `apps/web/src/components/settings/AuthorizedClientsSettings.tsx:640-643`, `auth/EnvironmentAuth.ts:1429-1440` |
| **`t3 pair`, `t3 auth pairing create`** | 5 min, or whatever `--ttl` says; I found no upper limit | `cli/pair.ts:493,505-511`, `cli/auth.ts:63-67,120`, `cli/config.ts:595-634` |
| **Desktop SSH pairing** | 5 min; runs `auth pairing create` without `--ttl` | `packages/ssh/src/tunnel.ts:1094` |
| **MCP app approval codes and environment link codes** | 5 min; no TTL is passed | `auth/EnvironmentAuth.ts:1429-1440`, `peer/PeerClientPairing.ts:126-131` |
| **Connecting a client through a linked environment** | 3 min | `peer/PeerClientPairing.ts:29,147` |
| **T3 Connect**, approval off or device already trusted | 2 min | `auth/EnvironmentAuth.ts:1323` |
| **T3 Connect**, untrusted device with approval required | 10 min | `auth/EnvironmentAuth.ts:1306-1323` |
| **Startup code, normal server** (`t3`, `t3 serve`) | 5 min | `auth/EnvironmentAuth.ts:1452-1456` |
| **Startup code, dev server** (dev URL set) | 24 h | `auth/PairingGrantStore.ts:345,472-475` |

**T3 Connect**
- Approval is off by default (`packages/contracts/src/settings.ts:1467-1469`). It is forced on if the settings file can't be read (`serverSettings.ts:601-609`).
- Retrying returns the same pending code, so the 10 minutes don't restart (`auth/EnvironmentAuth.ts:1311-1316`).
- Approving a device doesn't extend its code (`auth/PairingGrantStore.ts:784-793`).
- A denied device gets its dead code back until the original expiry (`persistence/AuthPairingLinks.ts:414-420`).

**Dev servers**
- The 24 hours apply only to the startup code. Codes from Settings or `t3 pair` still last 5 minutes.
- If `T3CODE_DEV_AUTH_TOKEN` is set, the startup URL carries that reusable token instead (`auth/EnvironmentAuth.ts:1460-1468`). Its expiry is the year 9999 (`auth/ReusableDevAuth.ts:12`), but it can be revoked (`auth/SessionStore.ts:840`). This applies only in web mode with a dev URL (`auth/ReusableDevAuth.ts:17`).

**Desktop app**

The app signs in to its own server with a reusable bootstrap token, not a pairing code, and prints no startup pairing URL (`serverRuntimeStartup.ts:340-342,636`).
- **Current scheme (rotating secret):** tokens change every 12 hours, and the previous, current and next windows are accepted (`packages/shared/src/desktopBootstrapToken.ts:6,32`). A current token therefore works for another 12 to 24 hours, depending on when in the window it was made.
- **Older desktop versions (token only):** 24 hours from server start, with unlimited uses (`auth/PairingGrantStore.ts:344,414-425`).

The desktop app's own source isn't in this checkout, so I couldn't check how often it fetches a new token.

**Ending early:** a code also stops working once it is used or revoked (`persistence/AuthPairingLinks.ts:243-245`). "Revoke others" cancels unused codes too, except those bound to your own device key (`auth/PairingGrantStore.ts:843-850`).

These lifetimes cover only the time to redeem a code. The session you get afterwards has its own expiry.
