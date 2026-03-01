import { describe, expect, it } from "bun:test";
import { FolderService } from "@/application/services/FolderService";
import { InMemoryFolderRepository } from "../fixtures/InMemoryFolderRepository";
import type { FileItem, Folder } from "@/domain/entities";

const now = "2026-02-26T00:00:00.000Z";

const folders: Folder[] = [
  { id: 1, parentId: null, name: "Root", createdAt: now, updatedAt: now },
  { id: 2, parentId: 1, name: "Backend", createdAt: now, updatedAt: now },
  { id: 3, parentId: 1, name: "Frontend", createdAt: now, updatedAt: now },
  { id: 4, parentId: 2, name: "Services", createdAt: now, updatedAt: now }
];

const files: FileItem[] = [
  {
    id: 10,
    folderId: 2,
    name: "README.md",
    extension: "md",
    mimeType: "text/markdown",
    sizeBytes: 100,
    createdAt: now,
    updatedAt: now
  }
];

describe("FolderService", () => {
  it("returns direct children and files with pagination meta", async () => {
    const service = new FolderService(new InMemoryFolderRepository(folders, files));
    const result = await service.getDirectChildren(2, { limit: 10, offset: 0, includeFiles: true });

    expect(result.selectedFolder.id).toBe(2);
    expect(result.folders.map((f) => f.name)).toEqual(["Services"]);
    expect(result.files?.map((f) => f.name)).toEqual(["README.md"]);
    expect(result.foldersPagination.total).toBe(1);
    expect(result.filesPagination?.total).toBe(1);
  });

  it("supports subtree search", async () => {
    const service = new FolderService(new InMemoryFolderRepository(folders, files));
    const result = await service.searchFolders("ser", {
      limit: 10,
      offset: 0,
      scope: "subtree",
      folderId: 2
    });

    expect(result.items.map((f) => f.name)).toEqual(["Services"]);
    expect(result.scope).toBe("subtree");
    expect(result.folderId).toBe(2);
  });

  it("returns folder detail with hasChildren and direct counts", async () => {
    const service = new FolderService(new InMemoryFolderRepository(folders, files));
    const result = await service.getFolderDetail(2);

    expect(result.folder.id).toBe(2);
    expect(result.hasChildren).toBe(true);
    expect(result.counts.directFolderCount).toBe(1);
    expect(result.counts.directFileCount).toBe(1);
  });
});
