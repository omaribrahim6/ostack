#!/usr/bin/env node
// Scripts can see that a comment or a translation exists, not that it is right. Opus compares the work of every run, without knowing whose it is.
//   node evals/offload/judge.mjs <out-dir>
// Reads the docs-* and translate-* folders that run.mjs wrote, and writes judged.json next to them.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { runAgent, t3code, tempDir } from "../agents.mjs";

process.env.T3CODE ??= t3code();
const { TASKS } = await import("./tasks.mjs");
const out = resolve(process.argv[2] ?? ".");
const read = (path) => readFileSync(path, "utf8").replaceAll("\r\n", "\n");

/** The project as one run left it. */
function result(task, run) {
  const dir = TASKS[task].setup();
  execFileSync("git", ["apply", "--whitespace=nowarn", join(out, run, "change.patch")], { cwd: dir });
  return dir;
}

function comments(dir) {
  return readdirSync(join(dir, "src")).flatMap((file) => {
    const lines = read(join(dir, "src", file)).split("\n");
    return lines.flatMap((line, index) => {
      if (!/^export (async )?(function|const) /.test(line) || !/\*\/\s*$/.test(lines[index - 1] ?? "")) return [];
      const start = lines.findLastIndex((text, at) => at < index && text.trimStart().startsWith("/**"));
      return [`## src/${file}: ${line.replace(/^export (async )?(function|const) /, "").split(/[(:\s=<]/)[0]}\n${lines.slice(start, index).join("\n")}\n`];
    });
  });
}

const KINDS = {
  docs: {
    write(dir, runs) {
      const before = new Set(comments(TASKS.docs.setup()));
      const clean = TASKS.docs.setup();
      mkdirSync(join(dir, "src"));
      for (const file of readdirSync(join(clean, "src"))) writeFileSync(join(dir, "src", file), read(join(clean, "src", file)));
      for (const [letter, run] of runs) writeFileSync(join(dir, `${letter}.md`), comments(result("docs", run)).filter((one) => !before.has(one)).join("\n"));
    },
    ask: "Each of these files has one person's comments for the exported functions and consts in src/. Check every comment in every file against the code. A comment is wrong if it says something false about what the code does, or would mislead a caller who trusted it. Leaving out a detail, or being dull, is not wrong. Run the code when you are not sure. Name each item as file: export.",
  },
  translate: {
    write(dir, runs) {
      for (const [letter, run] of runs) {
        const made = result("translate", run);
        writeFileSync(join(dir, "en.json"), read(join(made, "locales/en.json")));
        writeFileSync(join(dir, `${letter}.json`), read(join(made, "locales/es.json")));
      }
    },
    ask: 'Each of these files is one person\'s Spanish translation of en.json, the interface text of a coding tool that runs AI agents. Check every message in every file. A translation is wrong if it changes the meaning, is ungrammatical, uses "usted" instead of "tú", or is something a Spanish speaker could not understand in the app. Another good word choice, or a style you would not pick, is not wrong. Name each item by its key.',
  },
};

async function judge(kind) {
  // Ordered by a hash, so the letters say nothing about the arms and a rerun gives the same ones.
  const order = (run) => createHash("sha256").update(run).digest("hex");
  const runs = readdirSync(out).filter((name) => name.startsWith(`${kind}-`)).sort((a, b) => (order(a) < order(b) ? -1 : 1)).map((run, index) => [String.fromCharCode(65 + index), run]);
  const dir = tempDir("judge");
  KINDS[kind].write(dir, runs);
  const answer = await runAgent("opus", dir, `In this folder: ${runs.map(([letter]) => letter).join(", ")}. ${KINDS[kind].ask}\n\nHold every file to the same bar: if two files say the same wrong thing, list it for both. Write verdict.json as {"A": [{"item": "...", "why": "one short sentence"}], ...} with every letter in it and an empty list for a file with nothing wrong.`);
  const verdict = JSON.parse(read(join(dir, "verdict.json")));
  return runs.map(([letter, run]) => {
    const wrong = verdict[letter];
    if (!Array.isArray(wrong)) throw new Error(`no verdict for ${letter}: ${answer.text}`);
    console.log(`${run.padEnd(22)} ${wrong.length} wrong`);
    return { run, wrong };
  });
}

const rows = (await Promise.all(Object.keys(KINDS).map(judge))).flat();
writeFileSync(join(out, "judged.json"), JSON.stringify(rows, null, 2) + "\n");
