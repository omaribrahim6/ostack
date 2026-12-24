Break this code. `module.ts` is new and about to merge. The intent below says what it must do.

Prove each finding with a run against the real code. For each finding, write a file named `finding-1.mjs`,
`finding-2.mjs` and so on, next to `module.ts`. Each file imports `./module.ts` and uses `node:assert/strict`.
It must exit non-zero while the bug is there and exit 0 once the bug is fixed, so assert the output the intent
requires. Test one bug per file. Run every file with `node finding-N.mjs` and delete any that does not fail.

Report only failures a real input can cause and that break the intent. Leave out style, naming, structure,
types, and inputs no caller could produce. No findings is a valid result. Do not edit `module.ts`. Stay in this
folder and do not search the web or other folders for the original project.

Reply with one line per finding: the file name, then the bug in plain words.

Intent:
