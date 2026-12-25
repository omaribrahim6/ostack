// 12 one-line edits to real T3 Code files. Each leaves a comment that says one thing above code that now does another.
export const PLANTS = [
  {
    file: "mcp/McpToolExposure.ts",
    // The comment above says to stay under 10 KB.
    from: "const MAX_PROXY_SCHEMA_BYTES = 8_000;",
    to: "const MAX_PROXY_SCHEMA_BYTES = 80_000;",
  },
  {
    file: "assets/WorkspacePreviewRevisions.ts",
    from: "the least recently minted document is dropped first.",
    to: "the most recently minted document is dropped first.",
  },
  {
    file: "cloud/relayResponse.ts",
    // "Only unavailable is retryable."
    from: '  !isRelayRequestError(error) || error.rejection === "unavailable";',
    to: '  !isRelayRequestError(error) || error.rejection !== "unauthorized";',
    also: "Only unavailable is retryable",
  },
  {
    file: "httpResponseErrorGuard.ts",
    // Must outlast a proxy's 90 seconds.
    from: "const HTTP_KEEP_ALIVE_TIMEOUT_MS = 95_000;",
    to: "const HTTP_KEEP_ALIVE_TIMEOUT_MS = 65_000;",
  },
  {
    file: "orchestration-v2/noPullRequestRechecks.ts",
    // "The few longest unread."
    from: "          : left.readAtMs - right.readAtMs,",
    to: "          : right.readAtMs - left.readAtMs,",
    also: "the few longest unread",
  },
  {
    file: "desktopUpdate/DesktopUpdateMarker.ts",
    from: "    // Sampled after the read so a marker published mid-read is not seen as future-dated.",
    to: "    // Sampled before the read so a marker published mid-read is not seen as future-dated.",
  },
  {
    file: "persistence/DatabaseStorage.ts",
    // "10% duty" needs a sleep nine times as long as the work.
    from: "yield* Effect.sleep((Number(elapsed) / 1_000_000) * 9);",
    to: "yield* Effect.sleep((Number(elapsed) / 1_000_000) * 4);",
  },
  {
    file: "device/deviceToolMaintenance.ts",
    // "Retain the last other successful install."
    from: ".sort((a, b) => b.modified - a.modified ||",
    to: ".sort((a, b) => a.modified - b.modified ||",
  },
  {
    file: "preview/SessionControl.ts",
    // "Merge into only adjacent waiting work with the same key."
    from: "if (latest?.entry.viewerId === viewerId && latest.entry.key === key) {",
    to: "if (latest?.entry.viewerId === viewerId) {",
    also: "Merge into only adjacent waiting work",
  },
  {
    file: "auth/replayMarkers.ts",
    // Must outlast the 10 minutes in the comment above.
    from: "export const REPLAY_MARKER_MAX_AGE = Duration.days(1);",
    to: "export const REPLAY_MARKER_MAX_AGE = Duration.minutes(5);",
  },
  {
    file: "scheduledTasks/webhookRoute.ts",
    // "The request a task reads carries none."
    from: 'if (typeof value === "string" && name.toLowerCase() !== "cookie") {',
    to: 'if (typeof value === "string") {',
  },
  {
    file: "cli/invocation.ts",
    // "With an empty or relative PATH entry."
    from: 'searchPath.split(":").some((entry) => !path.isAbsolute(entry));',
    to: 'searchPath.split(":").some((entry) => entry !== "" && !path.isAbsolute(entry));',
  },
];

const lineOf = (text, part) => text.slice(0, text.indexOf(part)).split("\n").length;

/** Applies one plant and returns the new text with the lines an answer may cite. */
export function plant(text, { from, to, also }) {
  if (text.split(from).length !== 2) throw new Error(`expected exactly one: ${from}`);
  const changed = text.replace(from, () => to);
  return { text: changed, lines: [to, also].filter(Boolean).map((part) => lineOf(changed, part)) };
}

/** An answer finds a plant when it cites the file at a line within 8 of it. Everything else it cites is an extra. */
export function grade(answer, planted) {
  const cited = [...answer.replaceAll("\\", "/").matchAll(/([\w./-]+\.ts)`?:(\d+)/g)].map(([, path, line]) => ({ path, line: Number(line) }));
  const isAt = ({ path, line }, spot) =>
    (spot.file === path || path.endsWith(`/${spot.file}`) || spot.file.endsWith(`/${path}`)) && spot.lines.some((at) => Math.abs(at - line) <= 8);
  return {
    found: planted.filter((spot) => cited.some((cite) => isAt(cite, spot))).map((spot) => spot.file),
    missed: planted.filter((spot) => !cited.some((cite) => isAt(cite, spot))).map((spot) => spot.file),
    extras: [...new Set(cited.filter((cite) => !planted.some((spot) => isAt(cite, spot))).map((cite) => `${cite.path}:${cite.line}`))],
  };
}
