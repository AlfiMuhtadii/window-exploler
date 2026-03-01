import { Elysia } from "elysia";
import { FoldersController } from "@/interface/http/controllers/FoldersController";

export function createSearchRoutes(controller: FoldersController) {
  return new Elysia().get("/search", controller.searchFolders);
}

