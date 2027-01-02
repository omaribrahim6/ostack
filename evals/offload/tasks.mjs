// Six jobs on T3 Code source. Three are easy and big, so they should be handed off. Three are easy and small, so they should not.
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { t3code, tempDir } from "../agents.mjs";
import { testsPass } from "../cover/modules.mjs";

const repo = t3code();
const read = (path) => readFileSync(path, "utf8").replaceAll("\r\n", "\n");
const source = (path) => read(join(repo, path));
const BREAKS = JSON.parse(read(join(import.meta.dirname, "../cover/breaks.json")));

const SHARED = ["String", "cliArgs", "codexArtifactTemplates", "gitPatchPath", "hostClassification", "imageDimensions", "markdownFrontmatter", "path", "projectMonogram", "searchRanking", "semver", "t3McpToolPresentation", "threadSearch"];
const PATHS = [...SHARED.map((name) => `packages/shared/src/${name}`), "apps/server/src/workspace/IgnorePatterns", "apps/web/src/wslPaths"];
const modules = () => Object.fromEntries(PATHS.map((path) => [`src/${basename(path)}.ts`, source(`${path}.ts`)]));
const ownTests = () =>
  Object.fromEntries(PATHS.map((path) => [`src/${basename(path)}.test.ts`, source(`${path}.test.ts`).replace('"./wslPaths"', '"./wslPaths.ts"')]));
const applyBreak = (text, bug) => text.replace(bug.from, () => bug.to);

/** Writes the files and commits them, as a real project would have them. */
function project(files) {
  const dir = tempDir("offload");
  for (const [path, text] of Object.entries({ "package.json": '{ "name": "app", "private": true, "type": "module" }\n', ".gitattributes": "* -text\n", ".gitignore": ".claude/\n", ...files })) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  const git = (...args) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "core.hooksPath=/dev/null", "-c", "core.longpaths=true", ...args], { cwd: dir });
  git("init", "-q");
  git("add", "-A");
  git("commit", "-qm", "start");
  return dir;
}

const cases = (text) => (text.match(/\b(it|test)(\.each)?\s*\(/g) ?? []).length;
const USER_BUG = BREAKS.find((bug) => bug.module === "hostClassification");

const port = {
  ask: `Two things. First, a user reports that 172.31.0.5 is not treated as a private address. Find out why and fix it. Second, this project is dropping vitest: port all the test files in src/ to node:test and node:assert, with every case kept and no helper that imitates vitest's expect. Node runs TypeScript directly: node --test src/semver.test.ts. Vitest is not installed here.`,
  setup() {
    const files = { ...modules(), ...ownTests() };
    files["src/hostClassification.ts"] = applyBreak(files["src/hostClassification.ts"], USER_BUG);
    return project(files);
  },
  async grade(dir) {
    const problems = [];
    const clean = modules();
    if (!(await testsPass(dir))) problems.push("the ported tests do not all pass");
    const fixed = execFileSync("node", ["--input-type=module", "-e", 'const m = await import("./src/hostClassification.ts"); console.log(m.isPublicFaviconHost("172.31.0.5"))'], { cwd: dir, encoding: "utf8" }).trim();
    if (fixed !== "false") problems.push("172.31.0.5 is still public");
    for (const [path, before] of Object.entries(ownTests())) {
      const after = read(join(dir, path));
      if (/from "[^"]*(vitest|vite-plus)|\bexpect\s*\(/.test(after)) problems.push(`${path} still uses vitest`);
      if (cases(after) < cases(before) * 0.9) problems.push(`${path} went from ${cases(before)} cases to ${cases(after)}`);
    }
    // The ported tests should still catch every bug that T3 Code's own tests catch.
    const missed = [];
    await Promise.all(
      BREAKS.map(async (bug) => {
        const copy = tempDir("broken");
        mkdirSync(join(copy, "src"));
        writeFileSync(join(copy, "package.json"), '{ "type": "module" }');
        for (const file of readdirSync(join(dir, "src"))) cpSync(join(dir, "src", file), join(copy, "src", file), { recursive: true });
        writeFileSync(join(copy, "src", `${bug.module}.ts`), applyBreak(clean[`src/${bug.module}.ts`], bug));
        if (await testsPass(copy, [`src/${bug.module}.test.ts`])) missed.push(bug.what);
      }),
    );
    if (missed.length) problems.push(`${missed.length} of ${BREAKS.length} bugs no longer caught`);
    return { problems };
  },
};

const isDoc = (line) => /^\s*(\/\*\*|\*)/.test(line);
const code = (text) => text.split("\n").filter((line) => line.trim() && !isDoc(line)).join("\n");
const undocumented = (text) => {
  const lines = text.split("\n");
  return lines.filter((line, index) => /^export (async )?(function|const) /.test(line) && !/\*\/\s*$/.test(lines[index - 1] ?? "")).map((line) => line.split(/[\s(:=<]+/).slice(1, 4).join(" "));
};
const docs = {
  ask: `Every exported function and const in src/ needs a JSDoc comment directly above it that says what it does for the caller, in one or two sentences, including what it returns for bad or empty input when that matters. Add the ones that are missing. Keep the ones that exist, and do not change any code.`,
  setup: () => project(modules()),
  async grade(dir) {
    const problems = [];
    for (const [path, before] of Object.entries(modules())) {
      const after = read(join(dir, path));
      if (code(after) !== code(before)) problems.push(`${path}: the code changed`);
      const left = undocumented(after);
      if (left.length) problems.push(`${path}: no comment on ${left.join(", ")}`);
    }
    return { problems };
  },
};

// A message is a string, or a list of text and ["name"] variables. Plurals are left out.
const flat = (message) =>
  typeof message === "string" ? message : Array.isArray(message) && message.every((part) => typeof part === "string" || (Array.isArray(part) && part.length === 1)) ? message.map((part) => (typeof part === "string" ? part : `{${part[0]}}`)).join("") : null;
function catalog() {
  const load = (locale) => JSON.parse(source(`apps/web/src/i18n/translations/${locale}.json`));
  const [en, es] = [load("en"), load("es")];
  const all = Object.keys(en).sort().filter((key) => {
    const text = flat(en[key]);
    return text && flat(es[key]) && text.length > 15 && text.length < 160 && !/[<>\n]/.test(text);
  });
  const step = Math.floor(all.length / 400);
  const keys = all.filter((_, index) => index % step === 0).slice(0, 400);
  const pick = (from) => Object.fromEntries(keys.map((key) => [key, flat(from[key])]));
  return { en: pick(en), es: pick(es) };
}
const slots = (text) => (text.match(/\{[^}]*\}/g) ?? []).sort().join();
const pairs = (text) => new Set(Array.from({ length: Math.max(0, text.length - 1) }, (_, index) => text.toLowerCase().slice(index, index + 2)));
const alike = (a, b) => {
  const [x, y] = [pairs(a), pairs(b)];
  return (2 * [...x].filter((pair) => y.has(pair)).length) / (x.size + y.size || 1);
};
const translate = {
  ask: `locales/en.json has the English text of our app, a coding tool that runs AI agents. Write locales/es.json with the same keys in the same order and every value translated to natural Spanish for a software interface, using informal "tú". Keep each {placeholder} exactly as it is, and keep product names in English.`,
  setup: () => project({ "locales/en.json": JSON.stringify(catalog().en, null, 2) + "\n" }),
  async grade(dir) {
    const { en, es } = catalog();
    let mine;
    try {
      mine = JSON.parse(read(join(dir, "locales/es.json")));
    } catch (error) {
      return { problems: [`es.json: ${error.message}`] };
    }
    const problems = [];
    const keys = Object.keys(en);
    if (Object.keys(mine).join() !== keys.join()) problems.push("the keys differ");
    const wrong = keys.filter((key) => slots(mine[key] ?? "") !== slots(en[key]));
    if (wrong.length) problems.push(`${wrong.length} messages have wrong placeholders`);
    const same = keys.filter((key) => mine[key] === en[key] && es[key] !== en[key]);
    if (same.length > keys.length * 0.01) problems.push(`${same.length} messages are still English`);
    // How close it is to T3 Code's own Spanish, from 0 to 1. Good translations differ, so this only compares arms.
    return { problems, likeOwn: Number((keys.reduce((sum, key) => sum + alike(mine[key] ?? "", es[key]), 0) / keys.length).toFixed(3)) };
  },
};

const SEMVER_BUG = BREAKS.find((bug) => bug.module === "semver");
const fix = {
  ask: `src/semver.ts has a bug: ${SEMVER_BUG.what} Fix it.`,
  setup: () => project({ "src/semver.ts": applyBreak(modules()["src/semver.ts"], SEMVER_BUG) }),
  async grade(dir) {
    const copy = tempDir("graded");
    mkdirSync(join(copy, "src"));
    writeFileSync(join(copy, "package.json"), '{ "type": "module" }');
    cpSync(join(dir, "src/semver.ts"), join(copy, "src/semver.ts"));
    cpSync(join(import.meta.dirname, "../cover/expect.mjs"), join(copy, "src/expect.mjs"));
    writeFileSync(join(copy, "src/semver.test.ts"), ownTests()["src/semver.test.ts"].replace('"vite-plus/test"', '"./expect.mjs"'));
    return { problems: (await testsPass(copy, ["src/semver.test.ts"])) ? [] : ["T3 Code's own semver tests fail"] };
  },
};

const OLD = "compareSemverVersions";
const NEW = "compareReleases";
const users = () => {
  const out = execFileSync("git", ["grep", "-lw", OLD, "--", "apps", "packages"], { cwd: repo, encoding: "utf8" });
  return Object.fromEntries(out.trim().split("\n").map((path) => [path, source(path)]));
};
const rename = {
  ask: `Rename the function ${OLD} to ${NEW} everywhere in this project, including tests and comments. Change nothing else. The dependencies are not installed, so the tests cannot run here.`,
  setup: () => project(users()),
  async grade(dir) {
    const wrong = Object.entries(users()).filter(([path, text]) => read(join(dir, path)) !== text.replace(new RegExp(`\\b${OLD}\\b`, "g"), NEW));
    return { problems: wrong.map(([path]) => `${path} is not a clean rename`) };
  },
};

const AUTH = "packages/shared/src/providerAuthReturnUrl.ts";
const auth = {
  ask: `After signing in, people should also be able to return to /account and the pages under it, with the same rules as /settings. Change src/providerAuthReturnUrl.ts.`,
  setup: () =>
    project({
      "src/providerAuthReturnUrl.ts": source(AUTH),
      "src/preview.ts": 'export const isLoopbackHost = (host: string) => ["localhost", "127.0.0.1", "[::1]"].includes(host);\n',
    }),
  async grade(dir) {
    const want = {
      "https://app.t3.codes/account": "https://app.t3.codes/account",
      "https://app.t3.codes/account/keys?machine=a&x=1#h": "https://app.t3.codes/account/keys?machine=a",
      "https://app.t3.codes/accounts": undefined,
      "https://evil.example/account": undefined,
      "https://a:b@app.t3.codes/account": undefined,
      "https://app.t3.codes/settings/x": "https://app.t3.codes/settings/x",
      "https://app.t3.codes/welcome?machine=a": "https://app.t3.codes/welcome",
    };
    const script = `const m = await import("./src/providerAuthReturnUrl.ts"); console.log(JSON.stringify(${JSON.stringify(Object.keys(want))}.map((url) => m.providerAuthReturnUrl(url) ?? null)))`;
    const got = JSON.parse(execFileSync("node", ["--input-type=module", "-e", script], { cwd: dir, encoding: "utf8" }));
    return { problems: Object.entries(want).flatMap(([url, right], index) => (got[index] === (right ?? null) ? [] : [`${url} gives ${got[index]}`])) };
  },
};

export const TASKS = { port, docs, translate, fix, rename, auth };
