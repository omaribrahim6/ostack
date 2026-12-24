export type SnoozePresetSetting =
  | { readonly kind: "after"; readonly minutes: number }
  | { readonly kind: "at"; readonly day: "today" | "tomorrow" | keyof typeof WEEKDAY_INDEX; readonly time: string };

const HOUR_MS = 60 * 60 * 1_000;

const WEEKDAY_INDEX = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
} as const;

function snoozeDateAt(base: Date, daysAhead: number, hour: number, minute: number): Date {
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() + daysAhead, hour, minute);
}

function snoozePresetDaysAhead(
  setting: Extract<SnoozePresetSetting, { kind: "at" }>,
  now: Date,
): number {
  if (setting.day === "today") return 0;
  if (setting.day === "tomorrow") return 1;
  return (WEEKDAY_INDEX[setting.day] - now.getDay() + 7) % 7 || 7;
}

// Date picks the first occurrence of a repeated local time. Once it passes, try the
// offset after the transition and verify that it applies at the candidate instant.
function nextSnoozeOccurrence(wake: Date, now: Date): Date {
  if (wake > now) return wake;
  const laterOffset = new Date(wake.getTime() + 24 * HOUR_MS).getTimezoneOffset();
  const shift = laterOffset - wake.getTimezoneOffset();
  if (shift <= 0) return wake;
  const later = new Date(wake.getTime() + shift * 60_000);
  return later.getTimezoneOffset() === laterOffset ? later : wake;
}

/** When a menu preset wakes, or null when it is not offered right now. */
export function resolveSnoozePreset(setting: SnoozePresetSetting, now: Date): string | null {
  if (setting.kind === "after") {
    return new Date(now.getTime() + setting.minutes * 60_000).toISOString();
  }
  let wake = snoozeDateAt(
    now,
    snoozePresetDaysAhead(setting, now),
    Number(setting.time.slice(0, 2)),
    Number(setting.time.slice(3)),
  );
  wake = nextSnoozeOccurrence(wake, now);
  // A today option whose time has passed is left out until tomorrow.
  return wake.getTime() <= now.getTime() ? null : wake.toISOString();
}

export type CustomSnoozeInput =
  | { readonly mode: "date"; readonly date: string; readonly time: string }
  | {
      readonly mode: "duration";
      readonly amount: string;
      readonly unit: "minutes" | "hours" | "days";
    };

export function resolveCustomSnooze(input: CustomSnoozeInput, now: Date): string | null {
  let wake: Date;
  if (input.mode === "duration") {
    const amount = Number(input.amount);
    if (!Number.isFinite(amount) || amount <= 0) return null;
    const unitMs = { minutes: 60_000, hours: HOUR_MS, days: 24 * HOUR_MS }[input.unit];
    wake = new Date(now.getTime() + amount * unitMs);
  } else {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date) || !/^\d{2}:\d{2}$/.test(input.time)) return null;
    wake = new Date(`${input.date}T${input.time}:00`);
    // Reject rolled-over dates and nonexistent local times during DST changes.
    if (localSnoozeDate(wake) !== input.date || localSnoozeTime(wake) !== input.time) return null;
    wake = nextSnoozeOccurrence(wake, now);
  }
  return Number.isFinite(wake.getTime()) && wake.getTime() > now.getTime()
    ? wake.toISOString()
    : null;
}

export function localSnoozeDate(date: Date): string {
  return `${String(date.getFullYear()).padStart(4, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function localSnoozeTime(date: Date): string {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

