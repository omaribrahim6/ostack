Auto-resume sends one ordinary chat message, "Continue where you left off.", once the reset time passes. While that resume is armed, storage cleanup won't remove the worktree. I read the code but didn't run the tests. Paths are under `apps/server/src/`, and `UsageLimitRecoveryWorker.ts`, `Orchestrator.ts`, `ProjectionStore.ts` and `ThreadSettlementService.ts` are in `orchestration-v2/`.

## What gets sent
1. **Arm:** the worker stores `limitRecovery` (`runId`, `resetAt`, `autoResume`) on the thread (`UsageLimitRecoveryWorker.ts:46-56`).
2. **Resume:** after the reset, it dispatches `message.dispatch` with that text, no attachments and `start_immediately`. The message is marked `createdBy: "agent"`, `creationSource: "server"`, and linked to the failed run (`UsageLimitRecoveryWorker.ts:65-79`).

The scheduler ticks every 5 seconds (`scheduling/Scheduler.ts:58`). Turning the global setting off later doesn't cancel an armed thread, because the setting is only checked when arming (`UsageLimitRecoveryWorker.ts:43-63`).

## When it won't resume on its own

**Never armed**
- The failure isn't classed as `usage_limit`, or has no valid reset time (`UsageLimitRecoveryWorker.ts:25-40`). For example, Codex sharing caps have no reset time (`Adapters/CodexAdapterV2.ts:1464-1465`).
- A different, newer provider session error hides the limit failure (`packages/shared/src/orchestrationV2ThreadError.ts:46-57`, `ProjectionStore.ts:5415-5419`).
- The reset was already past when the run ended (`UsageLimitRecoveryWorker.ts:35-40`).
- The reset was over 24 hours ago and the thread was never armed (`:44`).
- It is a subagent whose parent is settled, archived or deleted (`ProjectionStore.ts:5392-5402`).

**Cancelled or superseded**
- You cancelled auto-resume for that run. The worker doesn't re-arm a run that already has a recovery record (`UsageLimitRecoveryWorker.ts:43`, `:59`).
- You pressed Stop, even before arming (`Orchestrator.ts:14432-14441`, `:18555-18563`).
- The thread was settled. This turns auto-resume off, and un-settling doesn't turn it back on (`Orchestrator.ts:5360-5363`, `:5377-5390`).
- **Auto-settle does the same:**
  - It triggers after 7 idle days by default, unless the thread is snoozed (`packages/contracts/src/settings.ts:108`, `ThreadSettlementService.ts:269-285`).
  - It also triggers when the thread's PR closes or merges after your last message. Settling on merge is on by default (`ThreadSettlementService.ts:161-182`, `settings.ts:1576`).
- The thread was deleted, a newer run has executed, or the failure was replaced (`Orchestrator.ts:7768-7778`).
- The thread is on a different provider instance when the resume fires. That uses up the command, so switching back later doesn't retry it (`Orchestrator.ts:7780-7803`, `:17531-17533`).
- The thread is moving or has moved to another machine (`Orchestrator.ts:7650`, `:17158`).

**Only delayed**
- An approval or question is pending (`ProjectionStore.ts:5405-5408`).
- The thread is snoozed past the reset (`UsageLimitRecoveryWorker.ts:61`).
- The thread is archived; it can resume once unarchived (`ProjectionStore.ts:5366`).
- The provider is disabled. This check runs before the command is recorded, so it retries (`ThreadManagementService.ts:841-845`).

A resume can also be sent and then fail to start, for example if a missing worktree can't be recreated (`ProviderTurnStartService.ts:973-990`).

## Can storage cleanup remove the worktree?
**Not while the resume is armed.** `heldForLimitRecovery` marks the thread as not idle until the continuation replaces the failed run, even after the reset passes (`storageCleanup.ts:195-214`). It also covers the gap before arming (`:215-224`). Cleanup keeps any worktree with a non-idle thread (`:1532-1533`) and rechecks just before removal (`:1642`, `:1986`).

The hold ends if the thread is settled or archived, auto-resume is cancelled (unless it's snoozed until the reset), or no reset time is known (`:202-214`). Deleting the thread also removes its protection. Even then:
- A cleanup rule must apply, and all of them are off by default (`settings.ts:1402-1408`).
- By default, uncommitted changes still block removal (`settings.ts:1399-1401`, `storageCleanup.ts:1973-1974`).

**Likeliest way to lose it:** the PR merges while the thread waits. Auto-settle then cancels the resume and ends the hold, so an enabled merge or settled rule can remove the worktree.

The hold only covers storage cleanup. The manual "remove worktree" request doesn't check it (`ws.ts:3568-3584`).
