import assert from "node:assert/strict";
import { test } from "node:test";
import {
  applyWslEnvironmentConfiguration,
  parseWslUncPath,
  resolveProjectPickerTarget,
  resolveWslProjectSelection,
  type WslEnvironmentCandidate,
  type WslEnvironmentConfiguration,
} from "./wslPaths.ts";

test("parseWslUncPath parses wsl.localhost and wsl$ UNC paths", () => {
  assert.deepEqual(parseWslUncPath("\\\\wsl.localhost\\Ubuntu\\home\\user\\project"), {
    distro: "Ubuntu",
    linuxPath: "/home/user/project",
  });
  assert.deepEqual(parseWslUncPath("\\\\wsl$\\Ubuntu\\home\\user"), {
    distro: "Ubuntu",
    linuxPath: "/home/user",
  });
  assert.deepEqual(parseWslUncPath("\\\\wsl.localhost\\Ubuntu"), {
    distro: "Ubuntu",
    linuxPath: "/",
  });
  assert.deepEqual(parseWslUncPath("\\\\wsl.localhost\\Ubuntu\\"), {
    distro: "Ubuntu",
    linuxPath: "/",
  });
});

test("parseWslUncPath is case-insensitive for prefixes and accepts forward slashes and whitespace", () => {
  assert.deepEqual(parseWslUncPath("  //WSL.LOCALHOST/Ubuntu/home/me  "), {
    distro: "Ubuntu",
    linuxPath: "/home/me",
  });
  assert.deepEqual(parseWslUncPath("\\\\WSL$\\Debian\\etc\\hosts"), {
    distro: "Debian",
    linuxPath: "/etc/hosts",
  });
  assert.deepEqual(parseWslUncPath("\\\\wsl.localhost\\My Distro\\home"), {
    distro: "My Distro",
    linuxPath: "/home",
  });
  assert.deepEqual(parseWslUncPath("\\\\wsl.localhost\\Ubuntu\\\\home\\\\user"), {
    distro: "Ubuntu",
    linuxPath: "/home/user",
  });
  assert.deepEqual(parseWslUncPath("\\\\wsl.localhost\\Ubuntu\\home\\"), {
    distro: "Ubuntu",
    linuxPath: "/home",
  });
});

test("parseWslUncPath rejects non-WSL paths and invalid distro names", () => {
  assert.equal(parseWslUncPath(""), null);
  assert.equal(parseWslUncPath("\\\\server\\share\\path"), null);
  assert.equal(parseWslUncPath("C:\\Users\\me"), null);
  assert.equal(parseWslUncPath("/home/user"), null);
  assert.equal(parseWslUncPath("\\\\wsl.localhost\\"), null);
  assert.deepEqual(parseWslUncPath("\\\\wsl.localhost\\\\\\home"), {
    distro: "home",
    linuxPath: "/",
  });
  assert.equal(parseWslUncPath("\\\\wsl.localhost\\.\\home"), null);
  assert.equal(parseWslUncPath("\\\\wsl.localhost\\..\\home"), null);
  assert.deepEqual(parseWslUncPath("\\\\wsl.localhost\\.hidden"), {
    distro: ".hidden",
    linuxPath: "/",
  });
  assert.equal(parseWslUncPath("\\\\wsl.localhost\\bad:name\\home"), null);
  assert.equal(parseWslUncPath("\\\\wsl.localhost\\bad?name\\home"), null);
  assert.equal(parseWslUncPath("\\\\wsl.localhostX\\Ubuntu\\home"), null);
});

test("parseWslUncPath preserves distro case and allows dots, dashes, and underscores", () => {
  assert.deepEqual(parseWslUncPath("\\\\wsl.localhost\\Ubuntu-22.04_LTS\\home"), {
    distro: "Ubuntu-22.04_LTS",
    linuxPath: "/home",
  });
  assert.deepEqual(parseWslUncPath("\\\\wsl.localhost\\My.Distro\\"), {
    distro: "My.Distro",
    linuxPath: "/",
  });
});

test("resolveWslProjectSelection matches candidates by runningDistro or backendId distro", () => {
  const candidates: ReadonlyArray<WslEnvironmentCandidate<"env-a" | "env-b" | "env-c">> = [
    { environmentId: "env-a", backendId: "local", runningDistro: "Ubuntu" },
    { environmentId: "env-b", backendId: "wsl:default", runningDistro: "Debian" },
    { environmentId: "env-c", backendId: "wsl:Ubuntu-22.04", runningDistro: null },
  ];

  assert.deepEqual(resolveWslProjectSelection("\\\\wsl.localhost\\Debian\\home\\me", candidates), {
    distro: "Debian",
    linuxPath: "/home/me",
    environmentId: "env-b",
  });
  assert.deepEqual(
    resolveWslProjectSelection("\\\\wsl$\\ubuntu-22.04\\srv", candidates),
    {
      distro: "ubuntu-22.04",
      linuxPath: "/srv",
      environmentId: "env-c",
    },
  );
  assert.equal(resolveWslProjectSelection("\\\\wsl.localhost\\Ubuntu\\home", candidates), null);
  assert.equal(resolveWslProjectSelection("\\\\wsl.localhost\\Arch\\home", candidates), null);
});

test("resolveWslProjectSelection prefers runningDistro and does not treat wsl:default as a distro name", () => {
  const candidates: ReadonlyArray<WslEnvironmentCandidate<string>> = [
    { environmentId: "default-env", backendId: "wsl:default", runningDistro: null },
    { environmentId: "running-env", backendId: "wsl:Ubuntu", runningDistro: "Debian" },
  ];

  assert.equal(resolveWslProjectSelection("\\\\wsl.localhost\\default\\home", candidates), null);
  assert.deepEqual(resolveWslProjectSelection("\\\\wsl.localhost\\Debian\\home", candidates), {
    distro: "Debian",
    linuxPath: "/home",
    environmentId: "running-env",
  });
  assert.equal(resolveWslProjectSelection("\\\\wsl.localhost\\Ubuntu\\home", candidates), null);
});

test("resolveWslProjectSelection returns null for invalid paths and ignores non-wsl backends", () => {
  const candidates: ReadonlyArray<WslEnvironmentCandidate<string>> = [
    { environmentId: "local", backendId: "ssh:Ubuntu", runningDistro: "Ubuntu" },
    { environmentId: "empty", backendId: "wsl:", runningDistro: null },
  ];
  assert.equal(resolveWslProjectSelection("C:\\Users\\me", candidates), null);
  assert.equal(resolveWslProjectSelection("\\\\wsl.localhost\\Ubuntu", candidates), null);
  assert.equal(resolveWslProjectSelection("\\\\wsl.localhost\\", candidates), null);
});

const baseConfiguration: WslEnvironmentConfiguration = {
  enabled: true,
  wslOnly: true,
  distro: null,
  distros: [],
};

test("resolveProjectPickerTarget prefers desktopInstanceId", () => {
  assert.equal(
    resolveProjectPickerTarget({
      browseEnvironmentId: "env-1",
      primaryEnvironmentId: "env-1",
      desktopInstanceId: "desktop-1",
      wslConfiguration: baseConfiguration,
    }),
    "desktop-1",
  );
  assert.equal(
    resolveProjectPickerTarget({
      browseEnvironmentId: null,
      primaryEnvironmentId: null,
      desktopInstanceId: "desktop-1",
      wslConfiguration: null,
    }),
    "desktop-1",
  );
});

test("resolveProjectPickerTarget requires matching browse/primary and enabled wslOnly config", () => {
  assert.equal(
    resolveProjectPickerTarget({
      browseEnvironmentId: null,
      primaryEnvironmentId: "env-1",
      desktopInstanceId: null,
      wslConfiguration: baseConfiguration,
    }),
    null,
  );
  assert.equal(
    resolveProjectPickerTarget({
      browseEnvironmentId: "env-1",
      primaryEnvironmentId: "env-2",
      desktopInstanceId: null,
      wslConfiguration: baseConfiguration,
    }),
    null,
  );
  assert.equal(
    resolveProjectPickerTarget({
      browseEnvironmentId: "env-1",
      primaryEnvironmentId: "env-1",
      desktopInstanceId: null,
      wslConfiguration: null,
    }),
    null,
  );
  assert.equal(
    resolveProjectPickerTarget({
      browseEnvironmentId: "env-1",
      primaryEnvironmentId: "env-1",
      desktopInstanceId: null,
      wslConfiguration: { ...baseConfiguration, enabled: false },
    }),
    null,
  );
  assert.equal(
    resolveProjectPickerTarget({
      browseEnvironmentId: "env-1",
      primaryEnvironmentId: "env-1",
      desktopInstanceId: null,
      wslConfiguration: { ...baseConfiguration, wslOnly: false },
    }),
    null,
  );
});

test("resolveProjectPickerTarget resolves configured distro or default backend", () => {
  assert.equal(
    resolveProjectPickerTarget({
      browseEnvironmentId: "env-1",
      primaryEnvironmentId: "env-1",
      desktopInstanceId: null,
      wslConfiguration: baseConfiguration,
    }),
    "wsl:default",
  );
  assert.equal(
    resolveProjectPickerTarget({
      browseEnvironmentId: "env-1",
      primaryEnvironmentId: "env-1",
      desktopInstanceId: null,
      wslConfiguration: { ...baseConfiguration, distro: "   " },
    }),
    null,
  );
  assert.equal(
    resolveProjectPickerTarget({
      browseEnvironmentId: "env-1",
      primaryEnvironmentId: "env-1",
      desktopInstanceId: null,
      wslConfiguration: {
        ...baseConfiguration,
        distro: " ubuntu ",
        distros: [
          { name: "Debian", isDefault: true },
          { name: "Ubuntu", isDefault: false },
        ],
      },
    }),
    "wsl:Ubuntu",
  );
  assert.equal(
    resolveProjectPickerTarget({
      browseEnvironmentId: "env-1",
      primaryEnvironmentId: "env-1",
      desktopInstanceId: null,
      wslConfiguration: {
        ...baseConfiguration,
        distro: "Arch",
        distros: [{ name: "Ubuntu", isDefault: true }],
      },
    }),
    "wsl:Arch",
  );
});

test("applyWslEnvironmentConfiguration returns candidates unchanged when config is absent or unusable", () => {
  const candidates: ReadonlyArray<WslEnvironmentCandidate<string>> = [
    { environmentId: "env-1", backendId: "local", runningDistro: null },
  ];

  assert.equal(applyWslEnvironmentConfiguration(candidates, "env-2", null), candidates);
  assert.equal(
    applyWslEnvironmentConfiguration(candidates, "env-2", { ...baseConfiguration, distro: "" }),
    candidates,
  );
  assert.equal(
    applyWslEnvironmentConfiguration(candidates, "env-2", {
      ...baseConfiguration,
      enabled: false,
    }),
    candidates,
  );
  assert.equal(
    applyWslEnvironmentConfiguration(candidates, "env-2", {
      ...baseConfiguration,
      wslOnly: false,
    }),
    candidates,
  );
  assert.equal(applyWslEnvironmentConfiguration(candidates, null, baseConfiguration), candidates);
  assert.equal(applyWslEnvironmentConfiguration(candidates, "env-1", baseConfiguration), candidates);
});

test("applyWslEnvironmentConfiguration appends the primary WSL environment when missing", () => {
  const candidates: ReadonlyArray<WslEnvironmentCandidate<string>> = [
    { environmentId: "env-1", backendId: "local", runningDistro: null },
  ];

  const withDefault = applyWslEnvironmentConfiguration(
    candidates,
    "env-wsl",
    baseConfiguration,
    "Ubuntu",
  );
  assert.deepEqual(withDefault, [
    { environmentId: "env-1", backendId: "local", runningDistro: null },
    {
      environmentId: "env-wsl",
      backendId: "wsl:default",
      runningDistro: "Ubuntu",
    },
  ]);
  assert.equal(candidates.length, 1);

  const withoutRunning = applyWslEnvironmentConfiguration(
    candidates,
    "env-wsl",
    baseConfiguration,
  );
  assert.deepEqual(withoutRunning[1], {
    environmentId: "env-wsl",
    backendId: "wsl:default",
    runningDistro: null,
  });

  const configured = applyWslEnvironmentConfiguration(
    candidates,
    "env-wsl",
    {
      ...baseConfiguration,
      distro: "ubuntu",
      distros: [{ name: "Ubuntu", isDefault: true }],
    },
    null,
  );
  assert.deepEqual(configured[1], {
    environmentId: "env-wsl",
    backendId: "wsl:Ubuntu",
    runningDistro: "Ubuntu",
  });

  const overridden = applyWslEnvironmentConfiguration(
    candidates,
    "env-wsl",
    {
      ...baseConfiguration,
      distro: "ubuntu",
      distros: [{ name: "Ubuntu", isDefault: true }],
    },
    "ActualRunningDistro",
  );
  assert.deepEqual(overridden[1], {
    environmentId: "env-wsl",
    backendId: "wsl:Ubuntu",
    runningDistro: "ActualRunningDistro",
  });

  const configuredUninstalled = applyWslEnvironmentConfiguration(
    candidates,
    "env-wsl",
    { ...baseConfiguration, distro: "Arch", distros: [] },
    null,
  );
  assert.deepEqual(configuredUninstalled[1], {
    environmentId: "env-wsl",
    backendId: "wsl:Arch",
    runningDistro: "Arch",
  });
});
