// Questions about T3 Code at T3CODE_COMMIT. Each fact was read in the source by hand, and `where` is the file that proves it.
export const QUESTIONS = {
  "limit-resume": {
    ask: "A thread failed because the provider's usage limit was hit, and auto-resume is on. What does the server send to resume it, and what are all the cases where it will not resume on its own? Also, can storage cleanup remove that thread's worktree while it waits?",
    facts: {
      "sends 'Continue where you left off.'": [/continue where you left off/i],
      "not if archived": [/archiv/i],
      "not if settled": [/settled/i],
      "not if a request is waiting on the user": [/pending\s?(runtime)?\s?(request|approval|question)|(request|approval|question)s? (is|are) pending|pendingRuntimeRequest/i],
      "not while snoozed": [/snooz/i],
      "not if the reset passed over 24 hours ago": [/24[\s-]*(h|hours?)\b|one day|a day/i],
      "not if the reset had already passed when the run ended": [/(already|before|earlier|prior|at or before|<=)[^.\n]{0,120}(complet|ended|finish|failed|failure)/i, /not after the run (ended|failed|finished)/i, /latestRunCompletedAt/],
      "cleanup holds the worktree": [/heldForLimitRecovery|(held|hold|protect|kept|keeps|not remove|won.t remove|cannot remove|can.t remove|skips?)[^.\n]{0,160}/i],
    },
    where: ["UsageLimitRecoveryWorker.ts", "storageCleanup.ts"],
  },
  "webhook-twice": {
    ask: "A scheduled task is triggered by a webhook and has dedupe set up. If the sender delivers the same event twice, how does the server decide it is a duplicate and how long does it remember? If several events are merged into one run, how long is the default window and which event's request does the run see? When does dedupe silently not apply?",
    facts: {
      "remembers for 7 days": [/7[\s-]*days?|seven days|604[,_]?800/i],
      "key is a hash of the rendered template": [/sha-?256|hash/i],
      "the default window is 120 seconds": [/120[\s-]*(s|sec|seconds)?\b|two minutes|2[\s-]*min/i],
      "the run sees the last request": [/(latest|last|newest|most recent)[^.\n]{0,80}/i],
      "no dedupe when a template field is missing": [/missing|empty|blank/i],
    },
    where: ["webhookDedupe.ts"],
  },
  "part-file": {
    ask: "A user attaches a file called notes.part in the chat box, it uploads, and they never send the message. What extension is it stored with and why, when is it deleted, and what triggers the deletion? How is that different for an upload that was cut off halfway?",
    facts: {
      "stored as .bin": [/\.bin/],
      "because .part is reserved for unfinished uploads": [/reserved|stale|sweep/i],
      "deleted after 24 hours": [/24[\s-]*(h|hours?)\b|one day/i],
      "a cut off upload goes after 1 hour": [/\b(1|one|an)[\s-]*(h|hour)\b|60[\s-]*min/i],
      "swept at most every 15 minutes, on upload": [/15[\s-]*(m|min|minutes)\b/i],
      "also swept when the server starts": [/start(s|up|ing)?\b|boot|launch|config/i],
    },
    where: ["attachmentStore.ts", "AttachmentUpload.ts"],
  },
  "pairing-expiry": {
    ask: "How long does a pairing code stay valid? Cover every case where the lifetime differs, including the T3 Connect flow, dev servers and the desktop app.",
    facts: {
      "5 minutes by default": [/\b(5|five)[\s-]*(m|min|minutes?)\b/i],
      "24 hours for a dev server's startup code": [/24[\s-]*(h|hours?)\b/i],
      "10 minutes when a connect request needs approval": [/\b(10|ten)[\s-]*(m|min|minutes?)\b/i],
      "2 minutes for an already trusted connect device": [/\b(2|two)[\s-]*(m|min|minutes?)\b/i],
      "the desktop token can be used again": [/unbounded|unlimited|reus|re-exchang|more than once|multiple times|any number/i],
    },
    where: ["PairingGrantStore.ts", "EnvironmentAuth.ts"],
  },
  "replay-files": {
    ask: "The secrets folder fills up with small .bin files that stop signed login proofs being used twice. How long are they kept, how often are they cleaned up, how much longer is that than they are needed, and which files in that folder does the cleanup leave alone?",
    facts: {
      "kept for 1 day": [/\b(1|one|a)[\s-]*day\b|24[\s-]*h/i],
      "cleaned every hour": [/hourly|every hour|1[\s-]*hour|once an hour|one hour/i],
      "needed for about 10 minutes for DPoP": [/\b(10|ten)[\s-]*(m|min|minutes?)\b/i],
      "needed for about 7 minutes for cloud proofs": [/\b(7|seven)[\s-]*(m|min|minutes?)\b/i],
      "only touches .bin files with a marker prefix": [/prefix/i],
    },
    where: ["replayMarkers.ts"],
  },
  "missed-schedule": {
    ask: "The server was off at 9:00 when a daily 9:00 scheduled task was due. What happens when it comes back at 9:08, and at 9:30? Does an interval task behave the same way? What if the server went down while a run was in progress?",
    facts: {
      "10 minute grace": [/\b(10|ten)[\s-]*(m|min|minutes?)\b/i],
      "9:08 still runs": [/9:08[^\n]{0,200}(run|dispatch|fire|start)/i],
      "9:30 is recorded as missed and rescheduled": [/missed/i],
      "interval tasks have no grace limit": [/interval[^\n]{0,250}(no|never|not|always|regardless|only|run|late|immediately)/i],
      "an interrupted run is marked failed": [/interrupted by a server restart|(marked?|status|recorded?)[^.\n]{0,60}fail/i],
    },
    where: ["Schedule.ts", "ScheduledTaskService.ts"],
  },
};

/** A fact counts when any of its patterns is in the answer. */
export function grade(name, answer) {
  const { facts, where } = QUESTIONS[name];
  const missing = Object.entries(facts)
    .filter(([, patterns]) => !patterns.some((pattern) => pattern.test(answer)))
    .map(([fact]) => fact);
  const total = Object.keys(facts).length;
  return { found: total - missing.length, total, missing, cited: where.some((file) => answer.includes(file)) };
}
