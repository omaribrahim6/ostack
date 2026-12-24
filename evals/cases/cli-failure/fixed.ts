export type ExitFailureKind = "authentication" | "not-found";

// glab prints a missing project or merge request as `404 ... Not Found (HTTP 404)`, and an expired
// OAuth login as an `invalid_grant` refresh failure without suggesting `glab auth login`.
// A bare "404" is not enough: connection errors echo the request URL, which can contain those digits.
export const classifyGlabFailure = (stderr: string): ExitFailureKind | null => {
  const normalized = stderr.toLowerCase();
  if (normalized.includes("glab auth login") || normalized.includes("invalid_grant")) {
    return "authentication";
  }

  if (normalized.includes("not found") || normalized.includes("(http 404)")) {
    return "not-found";
  }

  return null;
};

