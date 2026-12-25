The daily task runs late at 9:08 but is skipped at 9:30. An interval task always runs once on return, however late. A run cut off by the shutdown is either marked failed or resumed, depending on how far it got. This comes from reading the code; I didn't run anything.

Paths are relative to `apps/server/src/`. `STS` is `scheduledTasks/ScheduledTaskService.ts`, and `Recovery` is `orchestration-v2/ProviderRuntimeRecoveryService.ts`.

## Daily 9:00 task
The grace period is 10 minutes, and a run counts as missed only when it is more than that late (`scheduledTasks/Schedule.ts:78-87`). The scheduler checks as soon as startup finishes, then every 5 seconds (`scheduling/Scheduler.ts:52-58`).

- **Back at 9:08:** it runs right away (`STS:1410-1420`), and the next run is tomorrow at 9:00.
- **Back at 9:30:** it doesn't run.
    - The next run moves to tomorrow at 9:00 (`STS:1340-1351`).
    - The task shows as failed: "Missed a scheduled run because the server was not running at that time." (`STS:1413-1419`).
    - An existing test covers this case (`scheduledTasks/ScheduledTaskService.schedule.test.ts:454-525`).

## Interval task
The missed-run check applies only to fixed-time tasks (`Schedule.ts:85`), so an overdue interval task runs at both 9:08 and 9:30. It runs once, not once per missed interval. The next run is one full interval after that send completes, so the original timing shifts (`Schedule.ts:29-32`, `STS:1249`).

## Server went down during a run
A task is `running` only while its prompt is being handed to a thread. Once that succeeds it is marked `succeeded`, even though the agent is still working (`STS:1231-1266`).

**During the handoff (crash):**
- On restart, the task is marked failed: "Run was interrupted by a server restart." (`STS:1431-1466`).
- The scheduler doesn't retry it. A daily task that started at 9:00 waits until tomorrow, even if the server is back at 9:08. An interval task waits one full interval from the restart.
- The exception is a daily slot that came due after the interrupted run started and is still within 10 minutes. That slot does run (`STS:1444-1453`).

**After the handoff, while the agent is working:**
- The old turn is cancelled (`Recovery:694-703`).
- By default, T3 Code then sends the same thread a "Continue where you left off" message (`orchestration-v2/RestartContinuation.ts:39-40`, `337-361`). The setting is `continueThreadsAfterServerUpdate`, on by default (`packages/contracts/src/settings.ts:1461-1463`, from the repo root).
- If the provider had not yet accepted the prompt, the original prompt is resent instead (`Recovery:447-502`).
- It won't continue in some cases, such as an archived thread, a pending approval or too many restarts in a row (`RestartContinuation.ts:54-90`, `305-314`).
- The task follows the resumed turn and records its result (`STS:1495-1517`, `orchestration-v2/ThreadManagementService.ts:1136-1156`). If nothing resumes, it changes to failed, normally with "The run was cancelled."

**Queued behind other work in a busy thread:** the prompt is put on hold at restart (`Recovery:583-606`). Later runs of that recurring task are skipped and marked failed until you resume or remove the held prompt (`STS:1094-1111`, `333-334`).
