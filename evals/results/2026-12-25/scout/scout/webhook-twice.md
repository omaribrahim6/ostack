A duplicate is decided by a hash of the task's replay key and remembered for 7 days. Merged events wait 120 seconds by default, and the run sees the latest event's request. Dedupe silently does nothing when the key template can't be fully filled in from the request.

Paths are under `apps/server/src/scheduledTasks/` unless noted.

## How a duplicate is decided
- **Key:** the server fills in the `replayKey` template (such as `{{body.id}}`) from the request and hashes the result with SHA-256 (`webhookDedupe.ts:9-14`).
- **Match:** it is a duplicate if that task already has an unexpired row with the same key (`webhookDedupe.ts:24-30`). Event bodies aren't compared unless your template includes them.
- **Memory:** 7 days from when the event was accepted; duplicates don't extend it (`webhookDedupe.ts:41-42`, `:59`). Keys are stored in the database and survive a restart (`ScheduledTaskService.webhook.test.ts:990`).
- **Relay deliveries:** these also have a separate check on the relay's own delivery ID. Those IDs are cleaned up after 48 hours (`ScheduledTaskService.ts:2365-2385`).

## Merging events into one run
- **What merges:** events with the same `coalesceKey` (`webhookDedupe.ts:60-65`).
- **Window:** 120 seconds by default (`webhookDedupe.ts:90`), configurable from 10 to 3600 (`packages/contracts/src/scheduledTask.ts:126`). It starts at the first event, and later events don't extend it (`webhookDedupe.ts:81-82`).
- **Request used:** each merged event overwrites the stored request (`webhookDedupe.ts:81`), and the run's prompt is built from that (`ScheduledTaskService.ts:2734-2739`).
- **Exact repeats:** the replay check comes first, so a repeat is dropped and doesn't replace the stored request (`webhookDedupe.ts:59`).

## When dedupe silently does not apply
- **A placeholder is missing, null or empty.** One bad placeholder empties the whole key, even if the others resolve (`webhookTemplate.ts:171-174`, `webhookDedupe.ts:12-13`). An empty key is never matched or saved (`webhookDedupe.ts:27`, `:38`).
    - Examples are a typo in the path, an absent header, or a `body.x` path when the body isn't JSON or form data (`webhookTemplate.ts:57-68`).
    - Saving only checks that the template contains a valid type of placeholder (`packages/contracts/src/scheduledTask.ts:114-118`).
    - The event is logged as a normal `accepted` delivery. Its `missing` list covers the task prompt, not the dedupe keys (`ScheduledTaskService.ts:2574`, `:2629-2633`).
- **Only `coalesceKey` is set.** Repeats merge within the window, but one arriving later starts another run. An empty `coalesceKey` means the event runs immediately (`webhookDedupe.ts:61`).
- **Both key fields are blank in the settings form.** It saves `dedupe: {}`, which has no keys (`apps/web/src/components/settings/scheduledTasksSettings.logic.ts:300`).

A repeat can also run again by design:
- **After 7 days**, because the key has expired.
- **After a run that never started**, such as a failed dispatch or a prompt that is too long. The key is released so a retry works (`ScheduledTaskService.ts:2205`, `:2584`). For a merged run, this releases the keys of every event in it (`webhookDedupe.ts:72`, `:20`).

If the run did start, the key is kept even if recording its completion fails (`ScheduledTaskService.ts:2217-2242`).

I read the code but didn't run it. All 69 of the cheap model's quotes matched the source. It found no warning anywhere for a skipped key, but that rests on its search, not a proof.
