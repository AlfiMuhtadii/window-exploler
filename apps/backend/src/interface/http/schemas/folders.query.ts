const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 200;
export type SearchScope = "global" | "subtree";

export function parsePagination(input: Record<string, unknown>) {
  const limit = clampPositiveInt(input.limit, DEFAULT_LIMIT, MAX_LIMIT);
  const offset = clampNonNegativeInt(input.offset, 0);
  return { limit, offset };
}

export function parseIncludeFiles(input: Record<string, unknown>) {
  const legacy = input.includeFiles;
  if (typeof legacy === "string" && ["1", "true", "yes"].includes(legacy.toLowerCase())) {
    return true;
  }

  const include = input.include;
  if (typeof include !== "string") return false;

  const tokens = include
    .split(",")
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean);

  return tokens.includes("files") || tokens.includes("all");
}

export function parseFolderId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const value = Number(raw);
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

export function parseSearchQuery(input: Record<string, unknown>) {
  const q = typeof input.q === "string" ? input.q.trim() : "";
  const scope = parseSearchScope(input.scope);
  const folderIdRaw = typeof input.folderId === "string" ? input.folderId : undefined;
  const folderId = folderIdRaw ? parseFolderId(folderIdRaw) : null;

  return {
    q,
    scope,
    folderId
  };
}

function parseSearchScope(value: unknown): SearchScope {
  if (typeof value !== "string") return "global";
  return value.toLowerCase() === "subtree" ? "subtree" : "global";
}

function clampPositiveInt(value: unknown, fallback: number, max: number): number {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) return fallback;
  return Math.min(n, max);
}

function clampNonNegativeInt(value: unknown, fallback: number): number {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0) return fallback;
  return n;
}
