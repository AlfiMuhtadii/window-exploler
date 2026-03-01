import { createHash } from "node:crypto";
import type { Context } from "elysia";

export function withEtag<T>(ctx: Context, data: T) {
  const etag = buildWeakEtag(data);
  const ifNoneMatch = ctx.request.headers.get("if-none-match");

  if (ifNoneMatch && normalizeEtag(ifNoneMatch) === normalizeEtag(etag)) {
    ctx.set.status = 304;
    ctx.set.headers["etag"] = etag;
    return { notModified: true as const };
  }

  ctx.set.headers["etag"] = etag;
  return { notModified: false as const, etag };
}

function buildWeakEtag(data: unknown) {
  const hash = createHash("sha1").update(JSON.stringify(data)).digest("hex");
  return `W/"${hash}"`;
}

function normalizeEtag(value: string) {
  return value.trim();
}

