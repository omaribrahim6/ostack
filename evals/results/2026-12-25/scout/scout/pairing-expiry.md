**A pairing code lasts 5 minutes by default and works once.** T3 Connect codes last 2 or 10 minutes, a dev server's startup link lasts 24 hours, and the desktop app uses a reusable 12–24 hour token instead of a normal code.

| Case | Lifetime | Source |
|---|---|---|
| Default | 5 min | `apps/server/src/auth/PairingGrantStore.ts:326`, `:473-475` |
| Web UI or HTTP API, including MCP approval codes and environment-link codes | 5 min; the request has no lifetime field | `packages/contracts/src/auth.ts:514-530`, `apps/server/src/auth/EnvironmentAuth.ts:1429-1439` |
| `t3 pair` and `t3 auth pairing create` | 5 min, or whatever `--ttl` says; the scout found no minimum or maximum | `apps/server/src/cli/pair.ts:493`, `:505-509`, `apps/server/src/cli/auth.ts:120` |
| Startup link, normal server or `t3 serve` | 5 min | `EnvironmentAuth.ts:1452-1456`, `apps/server/src/startupAccess.ts:285` |
| Startup link, dev server | 24 h | `PairingGrantStore.ts:345`, `:472` |
| Dev server with `T3CODE_DEV_AUTH_TOKEN` | Reusable, expires in year 9999 | `apps/server/src/auth/ReusableDevAuth.ts:12`, `EnvironmentAuth.ts:1460-1468` |
| T3 Connect, no approval needed | 2 min | `EnvironmentAuth.ts:1323` |
| T3 Connect, device waiting for approval | 10 min | `EnvironmentAuth.ts:1323` |
| Client paired through a linked environment | 3 min | `apps/server/src/peer/PeerClientPairing.ts:29`, `:147` |
| Desktop app, rotating token | 12–24 h, reusable | `packages/shared/src/desktopBootstrapToken.ts:6`, `:32` |
| Desktop app, older versions with a fixed token | 24 h from server start, reusable | `PairingGrantStore.ts:414-425` |

**T3 Connect**
- The 10-minute case needs `requireConnectDeviceApproval` on, which is off by default (`packages/contracts/src/settings.ts:1467`), and a device that isn't trusted yet (`EnvironmentAuth.ts:1306-1310`).
- Retrying while waiting returns the same code with the same expiry (`EnvironmentAuth.ts:1311-1317`). Approving doesn't extend it either (`PairingGrantStore.ts:784-793`).
- After a denial, retries get the dead code back until the original 10 minutes run out (`apps/server/src/persistence/AuthPairingLinks.ts:416-420`).
- The relay's signed request to create a code has its own 5-minute maximum (`apps/server/src/cloud/linkChecks.ts:8`). That limits the request, not the code.

**Dev servers**
- A dev server is one with `--dev-url` or `VITE_DEV_SERVER_URL` set (`apps/server/src/cli/config.ts:143`, `:327`).
- Only its startup link gets 24 hours. Other codes from that server keep their usual lifetimes (`PairingGrantStore.ts:472`).
- The reusable dev token only applies in web mode (`ReusableDevAuth.ts:17`). It stops working if its session is revoked (`apps/server/src/auth/SessionStore.ts:840`).

**Desktop app**
- The rotating token changes every 12 hours, and the previous window's token is still accepted. How long one lasts depends on when in the window it was issued.
- In desktop mode, the normal startup doesn't create a pairing link (`apps/server/src/serverRuntimeStartup.ts:340-342`).

**What ends a code early**
- **Use:** normal codes stop working once redeemed (`AuthPairingLinks.ts:241-245`).
- **Revoking:** you can revoke one code (`AuthPairingLinks.ts:329-335`). "Revoke all others" also kills unused codes, except T3 Connect codes for the device you're on (`PairingGrantStore.ts:845-850`).
- **Restart:** this doesn't end normal codes, because they are stored in the database with a fixed expiry (`AuthPairingLinks.ts:196`). The older fixed desktop token is held in memory and gets a new 24 hours if the server restarts with the same token (`PairingGrantStore.ts:359`, `:414-425`).

**Not proven:** this checkout has no desktop app or relay source. I couldn't confirm which desktop versions send which token, or whether the relay adds its own limits.

All 56 of the scouts' quotes matched the code. This is from reading the code only; I didn't run the app.
