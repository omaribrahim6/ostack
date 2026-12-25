The server sends the thread a normal message, "Continue where you left off.", within about 5 seconds of the limit resetting. **Storage cleanup won't remove the worktree while the thread is waiting, unless the thread gets settled or archived.** I read the code but didn't run any tests.

Paths are under `apps/server/src/orchestration-v2/` unless they start with `apps/` or `packages/`.

## What it sends
1. **Arming:** the server first saves the failed run, its reset time and `autoResume` on the thread (`UsageLimitRecoveryWorker.ts:46-56`).
2. **Resuming:** once the reset time passes, it sends a `message.dispatch` (`UsageLimitRecoveryWorker.ts:65-79`):
   - **Text and mode:** `Continue where you left off.`, with no attachments, as `start_immediately`.
   - **Sender:** `createdBy: "agent"`, `creationSource: "server"`.
   - **Link to the failed run:** `usageLimitContinuationOfRunId`, plus `usageLimitRecoveryRequestId` if there is one.
   - **IDs:** the command and message IDs are both `limit-resume:<thread>:<run>:<resetMs>:<requestId or "legacy">`.

The check runs every 5 seconds (`apps/server/src/scheduling/Scheduler.ts:58`).

## When it won't resume on its own

**Never armed**
- The setting is off, which is the default (`packages/contracts/src/settings.ts:1542`). Turning it off later doesn't stop a thread that's already armed (`ProjectionStore.ts:5373-5382`).
- The failure isn't classed as `usage_limit`, or a different, newer session error hides it (`UsageLimitRecoveryWorker.ts:26`, `packages/shared/src/orchestrationV2ThreadError.ts:51-57`).
- The reset time is missing, invalid, or not after the run ended (`UsageLimitRecoveryWorker.ts:28,36-40`). Codex sharing caps never have one (`Adapters/CodexAdapterV2.ts:1465`).
- The reset passed more than 24 hours before the server could arm it (`UsageLimitRecoveryWorker.ts:44`).
- It's a subagent whose parent is settled, archived or deleted (`ProjectionStore.ts:5393-5402`).

**Cancelled or replaced**
- You stopped the run or thread, even if the stop came before the limit error (`Orchestrator.ts:14432-14439`, `18555-18562`).
- Auto-resume was turned off for that thread (`UsageLimitRecoveryWorker.ts:59`).
- A newer run has executed. Queued runs don't count (`ProjectionStore.ts:5333-5345`).
- The thread was settled. This turns auto-resume off, and un-settling doesn't turn it back on (`Orchestrator.ts:5358-5363`).
- **It was settled automatically.** By default this happens after 7 inactive days or when its PR merges (`packages/contracts/src/settings.ts:108,1576`). Those rules don't check for a pending resume (`ThreadSettlementService.ts:184-199,266-285`).
- The thread was deleted (`ProjectionStore.ts:5354`).

**Blocked for now**
- It's archived, snoozed, or has a pending approval or question (`ProjectionStore.ts:5366,5378-5381,5405-5408`).

**Refused when sending**
- The thread now uses a different provider instance (`Orchestrator.ts:7780`).
- It's a provider-native subagent, or the thread moved elsewhere (`Orchestrator.ts:7637,7650`).
- Most send errors are recorded as rejected. Retries reuse the same ID, so they fail again (`Orchestrator.ts:17460-17466,17613-17623`). Permission-mode refusals aren't recorded, so those can still succeed later (`17594-17611`).
- A provider refusal is also recorded, so switching back probably won't trigger the resume. That's my inference from `Orchestrator.ts:7785-7803` and `17531-17533`.

A restart before the resume starts doesn't lose it, because it gets a new ID and is sent again (`ProviderRuntimeRecoveryService.ts:608-624`). I found no limit on the number of attempts.

## Can cleanup remove the worktree?
**Not while it's waiting.** An armed thread counts as busy, even after the reset, until the new run replaces the failed one (`apps/server/src/storageCleanup.ts:191,212-214`). Threads about to be armed are covered too (`:215-224`), and cleanup checks again just before removal (`:1642`).

**It loses that protection if:**
- it's settled, including automatically, or archived (`storageCleanup.ts:206-207`)
- auto-resume is cancelled, unless it's still snoozed until the reset (`:214`)
- it was never armed and is over 24 hours past the reset (`:221`)

Even then, a cleanup rule has to apply, and they're all off by default (`packages/contracts/src/settings.ts:1402-1406`). Uncommitted changes also block removal by default (`:1400`).

Only storage cleanup has this protection. Removing a worktree by hand goes through a separate path without it (`apps/server/src/ws.ts:3583`). If the worktree is gone when a turn starts, the server tries to recreate it, and the turn fails if it can't (`ProviderTurnStartService.ts:973-988`).

## Not proved
- I didn't trace how every provider works out its reset time. The scout found no `usage_limit` handling for Kiro, Pi or Fx.
- I didn't trace whether a waiting subagent can be settled automatically before it resumes.

All 70 scout quotes matched the code. I dropped one scout claim, that failed sends simply retry, because the rejection code contradicts it.
