process.env.TZ = "America/New_York";

import assert from "node:assert/strict";
import { resolveCustomSnooze } from "./module.ts";

// 2026-11-01 01:45 EDT in New York. Local 01:30 occurs again at 01:30 EST, 45 minutes later.
const now = new Date("2026-11-01T05:45:00.000Z");

assert.equal(
  resolveCustomSnooze({ mode: "date", date: "2026-11-01", time: "01:30" }, now),
  "2026-11-01T06:30:00.000Z",
);
