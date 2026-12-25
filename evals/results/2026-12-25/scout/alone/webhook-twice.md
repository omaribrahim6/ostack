**A repeat is a duplicate if it produces the same "replay key" as an earlier event for that task, and keys are remembered for 7 days. Merged events run once after a default 120-second window, using the latest event's request. Dedupe silently does nothing when a key template can't be fully filled in from the request.**

Paths are under `apps/server/src/scheduledTasks/` unless noted.

## Detecting duplicates
- The server fills in the task's `replayKey` template (e.g. `{{headers.delivery-id}}`) from the request and takes a SHA-256 of the result (`webhookDedupe.ts:9-15`). It compares only that key, not the whole event.
- It then looks for an unexpired row with the same task and key (`webhookDedupe.ts:24-31`). Keys are per task, so the same event can still trigger another task.
- The key is stored in the database for 7 days from the first accepted event (`webhookDedupe.ts:41-42`), so it survives restarts. A duplicate returns before that write, so it doesn't extend the 7 days (`webhookDedupe.ts:59`).
- The sender still gets a 202 for a duplicate, with `x-t3-hook-outcome: duplicate` (`webhookRoute.ts:24`, `webhookRoute.ts:170-171`).

## Merging events
- **Trigger:** merging uses a separate `coalesceKey`. Events with the same key join the open window (`webhookDedupe.ts:60-65`).
- **Window:** the default is 120 seconds (`webhookDedupe.ts:90`), configurable from 10 to 3600 (`packages/contracts/src/scheduledTask.ts:125-127`). It starts at the first event, and later events don't extend it, because the update leaves `due_at` alone (`webhookDedupe.ts:81-82`).
- **Request used:** each new event overwrites the stored request, so the run sees only the last one's body, headers and query (`webhookDedupe.ts:81`; test at `ScheduledTaskService.webhook.test.ts:1010-1086`).
- **Prompt used:** the prompt template is the one saved when the run is dispatched, not when the window opened (`ScheduledTaskService.ts:2729-2733`).

## When dedupe silently doesn't apply
- **A placeholder is missing, null or empty.** Even one bad placeholder in a multi-part template blanks the whole key (`webhookDedupe.ts:12-13`, `webhookTemplate.ts:171-174`). This includes `{{body.x}}` when the body is neither parseable JSON nor form data (`webhookTemplate.ts:57-68`).
    - A blank replay key is neither checked nor stored (`webhookDedupe.ts:27`, `webhookDedupe.ts:38`).
    - A blank coalesce key means the event runs immediately (`webhookDedupe.ts:61`).
    - Nothing warns you: the delivery log's missing fields cover the prompt, not the dedupe keys (`ScheduledTaskService.ts:2629-2633`).
- **Only one key is set.** With just `coalesceKey`, a repeat arriving after the window closes runs again. With just `replayKey`, nothing is merged. A window length with no keys does nothing, though the schema allows it (`scheduledTask.ts:122-128`).
- **The key differs on each send**, for example if the sender generates a new ID per retry.
- **The first attempt never started a run.** If the run failed to start, was skipped or had too long a prompt, its key is released so a retry can run (`ScheduledTaskService.ts:2202-2214`, `ScheduledTaskService.ts:2584`). For a merged run, this releases the replay keys of all its events, because they are stored under the first event's delivery ID (`webhookDedupe.ts:72`).

Separately, deliveries through the T3 relay are always checked by relay delivery ID, even with no dedupe configured. Those IDs are kept for about 48 hours (`ScheduledTaskService.ts:2365-2385`). This catches the relay redelivering the same item, but direct requests don't get it.

I read the code and tests but didn't run them.
