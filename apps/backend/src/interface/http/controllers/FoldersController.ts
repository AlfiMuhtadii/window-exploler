import type { Context } from "elysia";
import { FolderService } from "@/application/services/FolderService";
import { NotFoundError } from "@/application/errors";
import {
  toFolderChildrenDto,
  toFolderDetailDto,
  toFolderListDto,
  toFolderSearchDto
} from "@/application/mappers/folder.mapper";
import { fail, ok } from "@/interface/http/middlewares/api-response";
import { withEtag } from "@/interface/http/middlewares/http-cache";
import {
  parseFolderId,
  parseIncludeFiles,
  parsePagination,
  parseSearchQuery
} from "@/interface/http/schemas/folders.query";

export class FoldersController {
  constructor(private readonly folderService: FolderService) {}

  getRootFolders = async (ctx: Context) => {
    const page = parsePagination(ctx.query as Record<string, unknown>);
    const result = await this.folderService.getRootFolders(page);
    const data = toFolderListDto(result);
    const etag = withEtag(ctx, data);
    if (etag.notModified) return notModifiedResponse(ctx);
    return ok(data);
  };

  getFolderDetail = async (ctx: Context) => {
    const folderId = parseFolderId(String((ctx.params as { id?: string }).id ?? ""));
    if (!folderId) {
      ctx.set.status = 400;
      return fail("VALIDATION_ERROR", "Invalid folder id");
    }

    try {
      const result = await this.folderService.getFolderDetail(folderId);
      const data = toFolderDetailDto(result);
      const etag = withEtag(ctx, data);
      if (etag.notModified) return notModifiedResponse(ctx);
      return ok(data);
    } catch (error) {
      if (error instanceof NotFoundError) {
        ctx.set.status = 404;
        return fail("FOLDER_NOT_FOUND", error.message);
      }
      throw error;
    }
  };

  getFolderChildren = async (ctx: Context) => {
    const folderId = parseFolderId(String((ctx.params as { id?: string }).id ?? ""));
    if (!folderId) {
      ctx.set.status = 400;
      return fail("VALIDATION_ERROR", "Invalid folder id");
    }

    const page = parsePagination(ctx.query as Record<string, unknown>);
    const includeFiles = parseIncludeFiles(ctx.query as Record<string, unknown>);

    try {
      const result = await this.folderService.getDirectChildren(folderId, {
        ...page,
        includeFiles
      });
      const data = toFolderChildrenDto(result, includeFiles);
      const etag = withEtag(ctx, data);
      if (etag.notModified) return notModifiedResponse(ctx);
      return ok(data);
    } catch (error) {
      if (error instanceof NotFoundError) {
        ctx.set.status = 404;
        return fail("FOLDER_NOT_FOUND", error.message);
      }

      throw error;
    }
  };

  searchFolders = async (ctx: Context) => {
    const page = parsePagination(ctx.query as Record<string, unknown>);
    const { q, scope, folderId } = parseSearchQuery(ctx.query as Record<string, unknown>);

    if (!q) {
      ctx.set.status = 400;
      return fail("VALIDATION_ERROR", "Query parameter `q` is required");
    }

    if (scope === "subtree" && !folderId) {
      ctx.set.status = 400;
      return fail("VALIDATION_ERROR", "`folderId` is required when scope=subtree");
    }

    try {
      const result = await this.folderService.searchFolders(q, {
        ...page,
        scope,
        folderId: folderId ?? undefined
      });
      const data = toFolderSearchDto(result);

      const etag = withEtag(ctx, data);
      if (etag.notModified) return notModifiedResponse(ctx);
      return ok(data);
    } catch (error) {
      if (error instanceof NotFoundError) {
        ctx.set.status = 404;
        return fail("FOLDER_NOT_FOUND", error.message);
      }

      throw error;
    }
  };
}

function notModifiedResponse(ctx: Context) {
  const headers = new Headers();
  const etag = ctx.set.headers["etag"];
  if (typeof etag === "string") {
    headers.set("etag", etag);
  }
  return new Response(null, { status: 304, headers });
}
