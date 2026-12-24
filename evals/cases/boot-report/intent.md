Startup error report. `buildErrorReport(error, environment)` returns plain text that is shown on screen and
copied to the clipboard for a bug report. It lists the error and its causes, strips hosts and query strings,
caps very long details at about 6,000 characters with a `[truncated]` marker, then lists the environment.
The copied text must be valid text that pastes cleanly anywhere.
