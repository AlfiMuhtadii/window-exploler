import { Elysia } from "elysia";
import { FolderService } from "@/application/services/FolderService";
import { fail } from "@/interface/http/middlewares/api-response";
import { FoldersController } from "@/interface/http/controllers/FoldersController";
import { createFolderRoutes } from "@/interface/http/routes/folders.routes";
import { createSearchRoutes } from "@/interface/http/routes/search.routes";
import type { FolderRepository } from "@/domain/repositories/FolderRepository";

type CreateAppOptions = {
  folderRepository?: FolderRepository;
  folderService?: FolderService;
  folderController?: FoldersController;
};

export function createApp(options: CreateAppOptions = {}) {
  const corsOrigin = process.env.CORS_ORIGIN ?? "http://localhost:5173";

  const service =
    options.folderService ??
    (options.folderRepository ? new FolderService(options.folderRepository) : undefined);

  const controller = options.folderController ?? (service ? new FoldersController(service) : undefined);

  if (!controller) {
    throw new Error("createApp requires folderController, folderService, or folderRepository");
  }

  return new Elysia({ prefix: "/api/v1" })
    .onRequest(({ set, request }) => {
      set.headers["access-control-allow-origin"] = corsOrigin;
      set.headers["access-control-allow-methods"] = "GET,POST,PUT,PATCH,DELETE,OPTIONS";
      set.headers["access-control-allow-headers"] =
        request.headers.get("access-control-request-headers") ?? "content-type, authorization";
      set.headers["access-control-expose-headers"] = "etag";
      set.headers["vary"] = "origin";
    })
    .options("/*", ({ set }) => {
      set.status = 204;
      return "";
    })
    .onError(({ code, error, set }) => {
      if (code === "NOT_FOUND") {
        set.status = 404;
        return fail("ROUTE_NOT_FOUND", "Route not found");
      }

      set.status = 500;
      return fail("INTERNAL_SERVER_ERROR", "Unexpected server error", {
        message: error instanceof Error ? error.message : String(error)
      });
    })
    .get("/health", () => ({ status: "ok" }))
    .use(createFolderRoutes(controller))
    .use(createSearchRoutes(controller));
}
