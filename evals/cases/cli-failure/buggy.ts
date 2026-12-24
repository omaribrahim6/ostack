export type ExitFailureKind = "authentication" | "not-found";

// glab prints a missing project or merge request as a bare 404, and an expired
// OAuth login as an `invalid_grant` refresh failure without suggesting `glab auth login`.
export const classifyGlabFailure = (stderr: string): ExitFailureKind | null => {
  const normalized = stderr.toLowerCase();
  if (normalized.includes("glab auth login") || normalized.includes("invalid_grant")) {
    return "authentication";
  }

  if (normalized.includes("not found") || normalized.includes("404")) {
    return "not-found";
  }

  return null;
};

