const PROGRAM_WRAPPERS: Record<string, ReadonlySet<string>> = {
  env: new Set(["-a", "--argv0", "-u", "--unset", "-C", "--chdir"]),
  sudo: new Set([
    "-u",
    "--user",
    "-g",
    "--group",
    "-C",
    "--close-from",
    "-D",
    "--chdir",
    "-p",
    "--prompt",
    "-h",
    "--host",
    "-r",
    "--role",
    "-t",
    "--type",
    "-T",
    "--command-timeout",
    "-R",
    "--chroot",
  ]),
  nice: new Set(["-n", "--adjustment"]),
  nohup: new Set(),
  exec: new Set(["-a"]),
  command: new Set(),
  builtin: new Set(),
  timeout: new Set(["-k", "--kill-after", "-s", "--signal"]),
};
PROGRAM_WRAPPERS.gtimeout = PROGRAM_WRAPPERS.timeout!;

/** Index in `words` of the program a command really runs, past wrappers, their options and assignments. */
function programName(word: string): string {
  return (word.split(/[\\/]/u).at(-1) ?? "").toLowerCase().replace(/\.exe$/u, "");
}

export function programIndex(words: ReadonlyArray<string>): number {
  let index = 0;
  while (index < words.length) {
    const name = programName(words[index]!);
    if (!Object.hasOwn(PROGRAM_WRAPPERS, name)) return index;
    const valueOptions = PROGRAM_WRAPPERS[name]!;
    const isTimeout = name === "timeout" || name === "gtimeout";
    index += 1;
    let optionsEnded = false;
    while (index < words.length) {
      const value = words[index]!;
      const isOption = !optionsEnded && value.startsWith("-");
      if (isOption && value === "--") optionsEnded = true;
      // `env -- FOO=1 cmd` still takes assignments after the options end.
      if (isOption || /^[A-Za-z_]\w*=/u.test(value)) {
        const takesValue =
          isOption &&
          (valueOptions.has(value) ||
            (isTimeout && /^-[fpv]*[ks]$/u.test(value)) ||
            (name === "env" && /^-[i0v]+[auC]$/u.test(value)) ||
            (name === "sudo" && /^-[ABEHKNPSVbiklnsv]+[ugCDprtTR]$/u.test(value)));
        index += takesValue ? 2 : 1;
      } else {
        break;
      }
    }
    if (isTimeout) index += 1;
  }
  return index;
}

