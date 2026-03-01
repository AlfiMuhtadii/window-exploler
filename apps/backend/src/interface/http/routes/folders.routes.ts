import { Elysia } from "elysia";
import { FoldersController } from "@/interface/http/controllers/FoldersController";

export function createFolderRoutes(controller: FoldersController) {
  return new Elysia({ prefix: "/folders" })
    .get("/root", controller.getRootFolders)
    .get("/search", controller.searchFolders)
    .get("/:id", controller.getFolderDetail)
    .get("/:id/children", controller.getFolderChildren);
}
