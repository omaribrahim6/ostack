import assert from "node:assert/strict";
import { test } from "node:test";
import {
  applyWslEnvironmentConfiguration,
  parseWslUncPath,
  resolveProjectPickerTarget,
  resolveWslProjectSelection,
} from "./wslPaths.ts";

function configuration(overrides = {}) {
  return {
    enabled: true,
    wslOnly: true,
    distro: "Ubuntu",
    distros: [{ name: "Ubuntu", isDefault: true }],
    ...overrides,
  };
}

test("parseWslUncPath parses both WSL UNC prefixes into distro and Linux path", () => {
  assert.deepEqual(parseWslUncPath(String.raw`\\wsl.localhost\Ubuntu\home\user`), {
    distro: "Ubuntu",
    linuxPath: "/home/user",
  });
  assert.deepEqual(parseWslUncPath(String.raw`\\wsl$\Ubuntu\home\user`), {
    distro: "Ubuntu",
    linuxPath: "/home/user",
  });
});

test("parseWslUncPath maps a distro root without path segments to slash", () => {
  assert.deepEqual(parseWslUncPath(String.raw`\\wsl.localhost\Ubuntu`), {
    distro: "Ubuntu",
    linuxPath: "/",
  });
  assert.deepEqual(parseWslUncPath(String.raw`\\wsl$\Ubuntu` + "\\"), {
    distro: "Ubuntu",
    linuxPath: "/",
  });
});

test("parseWslUncPath trims input, accepts forward slashes, and preserves case", () => {
  assert.deepEqual(parseWslUncPath("  //wsl.localhost/Ubuntu/home/user  "), {
    distro: "Ubuntu",
    linuxPath: "/home/user",
  });
  assert.deepEqual(parseWslUncPath(String.raw`\\WSL.LOCALHOST\Ubuntu\Home`), {
    distro: "Ubuntu",
    linuxPath: "/Home",
  });
  assert.deepEqual(parseWslUncPath(String.raw`\\WSL$\ubuntu\home`), {
    distro: "ubuntu",
    linuxPath: "/home",
  });
});

test("parseWslUncPath accepts valid distro names with spaces and punctuation", () => {
  assert.deepEqual(parseWslUncPath(String.raw`\\wsl.localhost\Ubuntu 22.04-LTS_x\home\me`), {
    distro: "Ubuntu 22.04-LTS_x",
    linuxPath: "/home/me",
  });
  assert.deepEqual(parseWslUncPath(String.raw`\\wsl$\a\work`), {
    distro: "a",
    linuxPath: "/work",
  });
  assert.deepEqual(parseWslUncPath(String.raw`\\wsl$\...\home`), {
    distro: "...",
    linuxPath: "/home",
  });
});

test("parseWslUncPath collapses repeated separators and keeps single-character segments", () => {
  assert.deepEqual(parseWslUncPath(String.raw`\\wsl.localhost\Ubuntu\\home\\\user`), {
    distro: "Ubuntu",
    linuxPath: "/home/user",
  });
  assert.deepEqual(parseWslUncPath(String.raw`\\wsl$\Ubuntu\a`), {
    distro: "Ubuntu",
    linuxPath: "/a",
  });
});

test("parseWslUncPath returns null for empty, non-UNC, and missing-distro inputs", () => {
  for (const input of [
    "",
    "   ",
    String.raw`C:\Users\me`,
    "/home/user",
    String.raw`\\server\share\Ubuntu`,
    String.raw`\\wsl.localhost`,
    String.raw`\\wsl.localhost` + "\\",
    String.raw`\\wsl$` + "\\",
  ]) {
    assert.equal(parseWslUncPath(input), null, JSON.stringify(input));
  }
});

test("parseWslUncPath rejects invalid distro names", () => {
  for (const input of [
    String.raw`\\wsl.localhost\.\home`,
    String.raw`\\wsl.localhost\..\home`,
    String.raw`\\wsl.localhost\ Ubuntu\home`,
    String.raw`\\wsl.localhost\Ubuntu \home`,
    String.raw`\\wsl.localhost\ \home`,
    String.raw`\\wsl$\Ubuntu:22\home`,
    String.raw`\\wsl$\Ubuntu@home\home`,
  ]) {
    assert.equal(parseWslUncPath(input), null, JSON.stringify(input));
  }
});

test("resolveWslProjectSelection returns the matched candidate with the parsed path", () => {
  const candidates = [
    { environmentId: "env-ubuntu", backendId: "wsl:Ubuntu", runningDistro: "Ubuntu" },
    { environmentId: "env-debian", backendId: "wsl:Debian", runningDistro: "Debian" },
  ];
  assert.deepEqual(resolveWslProjectSelection(String.raw`\\wsl.localhost\Ubuntu\home\me`, candidates), {
    distro: "Ubuntu",
    linuxPath: "/home/me",
    environmentId: "env-ubuntu",
  });
  assert.deepEqual(resolveWslProjectSelection(String.raw`\\wsl$\debian\srv`, candidates), {
    distro: "debian",
    linuxPath: "/srv",
    environmentId: "env-debian",
  });
});

test("resolveWslProjectSelection matches distro names case-insensitively", () => {
  assert.deepEqual(
    resolveWslProjectSelection(String.raw`\\wsl$\UBUNTU\work`, [
      { environmentId: "workspace", backendId: "wsl:Ubuntu", runningDistro: "uBuNtU" },
    ]),
    {
      distro: "UBUNTU",
      linuxPath: "/work",
      environmentId: "workspace",
    },
  );
  assert.deepEqual(
    resolveWslProjectSelection(String.raw`\\wsl$\Ubuntu\work`, [
      { environmentId: "workspace", backendId: "wsl:ubuntu", runningDistro: null },
    ]),
    {
      distro: "Ubuntu",
      linuxPath: "/work",
      environmentId: "workspace",
    },
  );
});

test("resolveWslProjectSelection uses the explicit running distro and falls back to the backend id", () => {
  assert.deepEqual(
    resolveWslProjectSelection(String.raw`\\wsl$\Ubuntu\work`, [
      { environmentId: "inferred", backendId: "wsl:Ubuntu", runningDistro: null },
    ]),
    {
      distro: "Ubuntu",
      linuxPath: "/work",
      environmentId: "inferred",
    },
  );
  assert.deepEqual(
    resolveWslProjectSelection(String.raw`\\wsl$\Ubuntu\work`, [
      { environmentId: "default-running", backendId: "wsl:default", runningDistro: "Ubuntu" },
    ]),
    {
      distro: "Ubuntu",
      linuxPath: "/work",
      environmentId: "default-running",
    },
  );
  assert.equal(
    resolveWslProjectSelection(String.raw`\\wsl$\Ubuntu\work`, [
      { environmentId: "reassigned", backendId: "wsl:Ubuntu", runningDistro: "Debian" },
    ]),
    null,
  );
  assert.deepEqual(
    resolveWslProjectSelection(String.raw`\\wsl$\a\work`, [
      { environmentId: "short", backendId: "wsl:a", runningDistro: null },
    ]),
    {
      distro: "a",
      linuxPath: "/work",
      environmentId: "short",
    },
  );
});

test("resolveWslProjectSelection does not match an unknown default or empty distro", () => {
  assert.equal(
    resolveWslProjectSelection(String.raw`\\wsl$\Ubuntu\work`, [
      { environmentId: "default", backendId: "wsl:default", runningDistro: null },
    ]),
    null,
  );
  assert.equal(
    resolveWslProjectSelection(String.raw`\\wsl$\default\work`, [
      { environmentId: "default", backendId: "wsl:default", runningDistro: null },
    ]),
    null,
  );
  assert.equal(
    resolveWslProjectSelection(String.raw`\\wsl$\DEFAULT\work`, [
      { environmentId: "default", backendId: "wsl:DEFAULT", runningDistro: null },
    ]),
    null,
  );
  assert.equal(
    resolveWslProjectSelection(String.raw`\\wsl$\Ubuntu\work`, [
      { environmentId: "empty", backendId: "wsl:", runningDistro: null },
    ]),
    null,
  );
});

test("resolveWslProjectSelection ignores non-WSL backends and returns null without a match", () => {
  assert.equal(
    resolveWslProjectSelection(String.raw`\\wsl$\Ubuntu\work`, [
      { environmentId: "ssh", backendId: "ssh:Ubuntu", runningDistro: "Ubuntu" },
    ]),
    null,
  );
  assert.deepEqual(
    resolveWslProjectSelection(String.raw`\\wsl$\Ubuntu\work`, [
      { environmentId: "local", backendId: "local", runningDistro: "Ubuntu" },
      { environmentId: "wsl", backendId: "wsl:Ubuntu", runningDistro: null },
    ]),
    {
      distro: "Ubuntu",
      linuxPath: "/work",
      environmentId: "wsl",
    },
  );
  assert.equal(resolveWslProjectSelection(String.raw`\\wsl$\Ubuntu\work`, []), null);
  assert.equal(resolveWslProjectSelection("C:\\work\\file", [
    { environmentId: "wsl", backendId: "wsl:Ubuntu", runningDistro: "Ubuntu" },
  ]), null);
});

test("resolveProjectPickerTarget prefers a desktop instance id", () => {
  assert.equal(
    resolveProjectPickerTarget({
      browseEnvironmentId: null,
      primaryEnvironmentId: null,
      desktopInstanceId: "desktop-1",
      wslConfiguration: null,
    }),
    "desktop-1",
  );
  assert.equal(
    resolveProjectPickerTarget({
      browseEnvironmentId: "env-1",
      primaryEnvironmentId: "env-1",
      desktopInstanceId: "desktop-1",
      wslConfiguration: configuration(),
    }),
    "desktop-1",
  );
});

test("resolveProjectPickerTarget resolves the configured WSL backend for the primary environment", () => {
  const base = {
    browseEnvironmentId: "env-1",
    primaryEnvironmentId: "env-1",
    desktopInstanceId: null,
    wslConfiguration: configuration(),
  };
  assert.equal(
    resolveProjectPickerTarget({
      ...base,
      wslConfiguration: configuration({ distro: "  ubuntu  ", distros: [{ name: "Ubuntu", isDefault: true }] }),
    }),
    "wsl:Ubuntu",
  );
  assert.equal(
    resolveProjectPickerTarget({
      ...base,
      wslConfiguration: configuration({
        distro: "uBuNtU",
        distros: [
          { name: "Debian", isDefault: true },
          { name: "Ubuntu", isDefault: false },
        ],
      }),
    }),
    "wsl:Ubuntu",
  );
  assert.equal(
    resolveProjectPickerTarget({
      ...base,
      wslConfiguration: configuration({ distro: "  Custom Distro  ", distros: [] }),
    }),
    "wsl:Custom Distro",
  );
  assert.equal(
    resolveProjectPickerTarget({
      ...base,
      wslConfiguration: configuration({ distro: "a", distros: [] }),
    }),
    "wsl:a",
  );
  assert.equal(
    resolveProjectPickerTarget({
      ...base,
      wslConfiguration: configuration({ distro: null, distros: [] }),
    }),
    "wsl:default",
  );
});

test("resolveProjectPickerTarget rejects an empty configured distro", () => {
  const base = {
    browseEnvironmentId: "env-1",
    primaryEnvironmentId: "env-1",
    desktopInstanceId: null,
  };
  assert.equal(
    resolveProjectPickerTarget({ ...base, wslConfiguration: configuration({ distro: "" }) }),
    null,
  );
  assert.equal(
    resolveProjectPickerTarget({ ...base, wslConfiguration: configuration({ distro: "   " }) }),
    null,
  );
});

test("resolveProjectPickerTarget returns null unless browsing primary under enabled wsl-only configuration", () => {
  const base = {
    browseEnvironmentId: "env-1",
    primaryEnvironmentId: "env-1",
    desktopInstanceId: null,
    wslConfiguration: configuration(),
  };
  assert.equal(resolveProjectPickerTarget({ ...base, browseEnvironmentId: null }), null);
  assert.equal(
    resolveProjectPickerTarget({ ...base, browseEnvironmentId: null, primaryEnvironmentId: null }),
    null,
  );
  assert.equal(resolveProjectPickerTarget({ ...base, browseEnvironmentId: "env-2" }), null);
  assert.equal(
    resolveProjectPickerTarget({ ...base, wslConfiguration: configuration({ enabled: false }) }),
    null,
  );
  assert.equal(
    resolveProjectPickerTarget({ ...base, wslConfiguration: configuration({ wslOnly: false }) }),
    null,
  );
  assert.equal(resolveProjectPickerTarget({ ...base, wslConfiguration: null }), null);
});

test("applyWslEnvironmentConfiguration returns candidates unchanged without configuration or configured distro", () => {
  const candidates = [{ environmentId: "local", backendId: "local", runningDistro: null }];
  assert.deepEqual(applyWslEnvironmentConfiguration(candidates, "primary-1", null), candidates);
  assert.deepEqual(
    applyWslEnvironmentConfiguration(candidates, "primary-1", configuration({ distro: "" })),
    candidates,
  );
  assert.deepEqual(
    applyWslEnvironmentConfiguration(candidates, "primary-1", configuration({ distro: "   " })),
    candidates,
  );
});

test("applyWslEnvironmentConfiguration adds the primary environment with the configured backend", () => {
  const candidates = [{ environmentId: "local", backendId: "local", runningDistro: null }];
  const result = applyWslEnvironmentConfiguration(
    candidates,
    "primary-1",
    configuration({ distro: "  ubuntu  ", distros: [{ name: "Ubuntu", isDefault: true }] }),
  );
  assert.deepEqual(result, [
    { environmentId: "local", backendId: "local", runningDistro: null },
    { environmentId: "primary-1", backendId: "wsl:Ubuntu", runningDistro: "Ubuntu" },
  ]);
  assert.equal(candidates.length, 1);
});

test("applyWslEnvironmentConfiguration uses the primary running distro when provided", () => {
  const candidates = [{ environmentId: "local", backendId: "local", runningDistro: null }];
  assert.deepEqual(
    applyWslEnvironmentConfiguration(
      candidates,
      "primary-1",
      configuration({ distro: "Ubuntu", distros: [] }),
      "Debian",
    ),
    [
      { environmentId: "local", backendId: "local", runningDistro: null },
      { environmentId: "primary-1", backendId: "wsl:Ubuntu", runningDistro: "Debian" },
    ],
  );
});

test("applyWslEnvironmentConfiguration supports the default backend and custom distro names", () => {
  const candidates = [{ environmentId: "local", backendId: "local", runningDistro: null }];
  assert.deepEqual(
    applyWslEnvironmentConfiguration(
      candidates,
      "primary-1",
      configuration({ distro: null, distros: [] }),
    ),
    [
      { environmentId: "local", backendId: "local", runningDistro: null },
      { environmentId: "primary-1", backendId: "wsl:default", runningDistro: null },
    ],
  );
  assert.deepEqual(
    applyWslEnvironmentConfiguration(
      candidates,
      "primary-1",
      configuration({ distro: null, distros: [] }),
      "Ubuntu",
    ),
    [
      { environmentId: "local", backendId: "local", runningDistro: null },
      { environmentId: "primary-1", backendId: "wsl:default", runningDistro: "Ubuntu" },
    ],
  );
  assert.deepEqual(
    applyWslEnvironmentConfiguration(
      candidates,
      "primary-1",
      configuration({ distro: "  Custom Distro  ", distros: [] }),
    ),
    [
      { environmentId: "local", backendId: "local", runningDistro: null },
      { environmentId: "primary-1", backendId: "wsl:Custom Distro", runningDistro: "Custom Distro" },
    ],
  );
});

test("applyWslEnvironmentConfiguration leaves candidates unchanged when the primary already exists", () => {
  const candidates = [
    { environmentId: "primary-1", backendId: "wsl:Debian", runningDistro: "Debian" },
  ];
  assert.deepEqual(
    applyWslEnvironmentConfiguration(
      candidates,
      "primary-1",
      configuration({ distro: "Ubuntu", distros: [] }),
      "Fedora",
    ),
    candidates,
  );
});

test("applyWslEnvironmentConfiguration only adds when enabled, wsl-only, and primary is present", () => {
  const candidates = [{ environmentId: "local", backendId: "local", runningDistro: null }];
  assert.deepEqual(
    applyWslEnvironmentConfiguration(
      candidates,
      "primary-1",
      configuration({ enabled: false }),
    ),
    candidates,
  );
  assert.deepEqual(
    applyWslEnvironmentConfiguration(
      candidates,
      "primary-1",
      configuration({ wslOnly: false }),
    ),
    candidates,
  );
  assert.deepEqual(
    applyWslEnvironmentConfiguration(candidates, null, configuration()),
    candidates,
  );
});
