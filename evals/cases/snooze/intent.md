Snoozing a thread. `resolveCustomSnooze(input, now)` turns a typed local date and time, or a duration, into
the UTC wake time, or null when the input is invalid or not in the future. `resolveSnoozePreset(setting, now)`
does the same for menu presets such as "today 17:00". Times are in the user's local timezone. Any local time
that is still ahead of `now` can be chosen, and local times that do not exist are rejected.
