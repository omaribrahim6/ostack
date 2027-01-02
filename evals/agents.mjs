// Starts the agents the evals compare. They use your own logins.
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const claude = (model) => ({
  command: `claude -p --model ${model} --effort high --safe-mode --output-format json --allowedTools Read,Write,Edit,Glob,Grep,Bash,PowerShell`,
  read: (out) => {
    const result = JSON.parse(out);
    return { cost: result.total_cost_usd, text: result.result };
  },
});
export const SEATS = {
  deepseek: {
    command: "opencode run --standalone --archived --auto --format json -m opencode-go/deepseek-v4.1-flash#high",
    // OpenCode Go is a flat subscription and reports $0, so price the tokens at DeepSeek's off-peak API rates.
    read: (out) => {
      const events = out.split("\n").filter((line) => line.startsWith("{")).map((line) => JSON.parse(line));
      return {
        cost: events
          .filter((event) => event.type === "step_finish")
          .map((event) => event.part.tokens)
          .reduce((sum, t) => sum + (t.input * 0.15 + (t.output + t.reasoning) * 0.6 + t.cache.read * 0.003) / 1e6, 0),
        text: events.filter((event) => event.type === "text").at(-1)?.part.text ?? "",
      };
    },
  },
  opus: claude("claude-opus-5-6"),
  fable: claude("claude-fable-5-2"),
  haiku: claude("claude-haiku-5-5"),
};

export const tempDir = (name) => mkdtempSync(join(tmpdir(), `${name}-`));

/**
 * Runs one agent to the end. `helperCost` is what it spent on the cheap model through cheap.mjs.
 * `seat` is a name from SEATS, or an object like the ones in it.
 */
export function runAgent(seat, cwd, prompt) {
  const { command, read } = SEATS[seat] ?? seat;
  return new Promise((done) => {
    const started = Date.now();
    // An empty config home keeps your own OpenCode rules and plugins out, as --safe-mode does for Claude.
    const home = tempDir("home");
    const costLog = join(home, "cheap-costs.txt");
    const env = {
      ...process.env,
      XDG_CONFIG_HOME: home,
      CHEAP_COST_LOG: costLog,
      BASH_DEFAULT_TIMEOUT_MS: "900000",
      BASH_MAX_TIMEOUT_MS: "900000",
    };
    const child = spawn(command, { cwd, env, shell: true, timeout: 45 * 60_000 });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => (stdout += chunk));
    child.stderr.on("data", (chunk) => (stderr += chunk));
    child.on("close", (code) => {
      let result = { cost: null, text: "" };
      try {
        result = read(stdout);
      } catch {}
      const helpers = existsSync(costLog) ? readFileSync(costLog, "utf8").trim().split("\n").map(Number) : [];
      done({
        code,
        stdout,
        stderr,
        ...result,
        helperCost: helpers.reduce((sum, cost) => sum + cost, 0),
        helperRuns: helpers.length,
        seconds: Math.round((Date.now() - started) / 1000),
      });
    });
    child.stdin.end(prompt);
  });
}

/** What a user with ostack installed would have: the skill, and a models.md that names the cheap model. */
export const useSkill = (name) =>
  `Read ${join(import.meta.dirname, "..", "skills", name, "SKILL.md").replaceAll("\\", "/")} and follow it. ` +
  `The models file has this line:\ncheap reviewer: node ${join(import.meta.dirname, "cheap.mjs").replaceAll("\\", "/")}\n` +
  "That is a command: it reads the brief on stdin and prints the answer. Run it from the folder it should work in.\n\n";

/** Runs jobs a few at a time and returns their results in order. */
export async function pool(jobs, size) {
  const results = [];
  const queue = jobs.map((job, index) => ({ job, index }));
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (queue.length) {
        const { job, index } = queue.shift();
        results[index] = await job();
      }
    }),
  );
  return results;
}

export function saveDir(...parts) {
  const dir = join(...parts);
  mkdirSync(dir, { recursive: true });
  return dir;
}

export const T3CODE_COMMIT = "276d1ee5fa90b8f0d46ef42049aca2ce6325aa91";

/** A checkout of T3 Code to ask about. Set T3CODE to one you already have at that commit to skip the download. */
export function t3code() {
  if (process.env.T3CODE) return process.env.T3CODE.replaceAll("\\", "/");
  const dir = tempDir("t3code");
  const git = (...args) => execFileSync("git", args, { cwd: dir, stdio: "inherit" });
  git("init", "-q");
  git("fetch", "-q", "--depth", "1", "https://github.com/pingdotgg/t3code", T3CODE_COMMIT);
  git("checkout", "-q", "FETCH_HEAD");
  return dir.replaceAll("\\", "/");
}
