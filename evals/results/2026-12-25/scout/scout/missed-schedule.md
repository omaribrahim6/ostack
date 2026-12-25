**Short answer**
- **Back at 9:08:** the daily task runs, late.
- **Back at 9:30:** the run is skipped, shown as failed, and rescheduled for tomorrow at 9:00.
- **Interval task:** it runs once however late it is, then counts the next interval from that run.
- **Server went down mid-run:** the task isn't started again for that slot. By default, T3 Code tries to resume the agent's turn instead.

I read this from the code and didn't run it. Unless noted, line numbers are in `apps/server/src/scheduledTasks/ScheduledTaskService.ts`.

## Daily 9:00 task
Overdue tasks are checked as soon as startup recovery finishes, then every 5 seconds (`scheduling/Scheduler.ts:52-58`).

The grace period is a fixed 10 minutes, and a run is missed only when it is *more* than 10 minutes late (`Schedule.ts:78`, `:86`). What counts is the time of the check, not of the boot, so a slow startup near 9:10 can miss it. I found no setting for this.

- **9:08:** the task runs normally (`:1410-1420`). The next run is tomorrow at 9:00 (`:1249`, `Schedule.ts:44`).
- **9:30:** nothing is sent. The task shows as failed with "Missed a scheduled run because the server was not running at that time." (`:1413-1419`, `:1355-1360`). The next run is worked out from now, so tomorrow at 9:00 (`:1340`).

## Interval task
- **No lateness limit:** the missed-run check only applies to fixed-time tasks (`Schedule.ts:85`).
- **One run, not a backlog:** each task stores a single next run time, so several missed intervals still produce one run (`:468-469`, `:1420`).
- **The schedule shifts:** the next run is one interval after the late run was sent, not after the old due time (`:373`, `Schedule.ts:31`). An hourly task due at 9:00 that runs at 9:30 is next due around 10:30.

If the task reuses a thread and its previous prompt is still queued there, the new run is skipped (`:1094-1110`). This also applies to daily tasks.

## Server went down during a run
A task is marked "succeeded" once its prompt is handed to a thread, not when the agent finishes (`:1231-1234`). So there are two cases.

**1. Before the handoff finished (a short window)**
- The task is still marked "running". Startup changes that to failed: "Run was interrupted by a server restart." (`:1454-1465`).
- A daily task moves to its next slot, and an interval task to now plus one interval (`:1453`).
- The exception is a fixed-time slot that came due *after* the interrupted run started and is still within the 10 minutes. That slot does run (`:1447-1452`).

**2. While the agent was working (the usual case)**
- **Schedule:** the next run time was already saved, so today's daily run isn't repeated. If an interval task came due while the server was off, it runs once at startup.
- **Agent's turn:** the cut-off turn is marked cancelled (`orchestration-v2/ProviderRuntimeRecoveryService.ts:702`). A new turn then tells the agent to continue where it left off (`RestartContinuation.ts:39`, `:337-361`).
- **When it resumes:** this depends on `continueThreadsAfterServerUpdate`, which is on by default (`packages/contracts/src/settings.ts:1461-1462`). It won't resume if, for example, the thread is archived or waiting for your approval, or after repeated crashes (`RestartContinuation.ts:55-80`, `:305-315`).
- **Prompt never started:** with the same setting on, a prompt the agent hadn't begun is sent again (`ProviderRuntimeRecoveryService.ts:447-502`).
- **Task status:** it follows the resumed turn (`:1495-1518`, `ThreadManagementService.ts:1136-1156`). If nothing resumes, the task becomes failed, normally with "The run was cancelled." (`:338`, `:1013-1018`).

A clean shutdown cancels turns and saves the resume request before exiting (`serverRuntimeStartup.ts:473-476`). After a crash, the next startup does both.

## Not proved
I didn't confirm what error a *clean* shutdown leaves in case 1. The interrupted handoff may record its own error before exit (`:1304-1306`), in which case you wouldn't see the "server restart" message.

The scouts' quotes all matched the code, but one claimed the resume setting is off by default. That is only the fallback for an unreadable settings file, so I corrected it here.
