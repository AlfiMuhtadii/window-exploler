import { describe, expect, it } from "bun:test";
import { createApp } from "@/interface/http/app";
import { InMemoryFolderRepository } from "../fixtures/InMemoryFolderRepository";
import type { FileItem, Folder } from "@/domain/entities";

const now = "2026-02-26T00:00:00.000Z";

const folders: Folder[] = [
  { id: 1, parentId: null, name: "Engineering", createdAt: now, updatedAt: now },
  { id: 2, parentId: 1, name: "Backend", createdAt: now, updatedAt: now },
  { id: 3, parentId: 1, name: "Frontend", createdAt: now, updatedAt: now }
];

const files: FileItem[] = [
  {
    id: 11,
    folderId: 2,
    name: "folder.service.ts",
    extension: "ts",
    mimeType: "text/typescript",
    sizeBytes: 1024,
    createdAt: now,
    updatedAt: now
  }
];

describe("Folder API integration", () => {
  it("returns root folders", async () => {
    const app = createApp({ folderRepository: new InMemoryFolderRepository(folders, files) });
    const response = await app.handle(new Request("http://localhost/api/v1/folders/root?limit=10&offset=0"));

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.success).toBe(true);
    expect(body.data.items.length).toBe(1);
    expect(body.data.items[0].name).toBe("Engineering");
    expect(response.headers.get("etag")).toBeTruthy();
  });

  it("returns children and respects If-None-Match", async () => {
    const app = createApp({ folderRepository: new InMemoryFolderRepository(folders, files) });
    const first = await app.handle(
      new Request("http://localhost/api/v1/folders/2/children?includeFiles=true&limit=10&offset=0")
    );
    expect(first.status).toBe(200);
    const etag = first.headers.get("etag");
    expect(etag).toBeTruthy();

    const second = await app.handle(
      new Request("http://localhost/api/v1/folders/2/children?includeFiles=true&limit=10&offset=0", {
        headers: { "If-None-Match": etag ?? "" }
      })
    );

    expect(second.status).toBe(304);
  });

  it("supports include=files alias on children endpoint", async () => {
    const app = createApp({ folderRepository: new InMemoryFolderRepository(folders, files) });
    const response = await app.handle(
      new Request("http://localhost/api/v1/folders/2/children?include=folders,files&limit=10&offset=0")
    );

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.data.files.items.length).toBe(1);
  });

  it("returns folder detail with counts", async () => {
    const app = createApp({ folderRepository: new InMemoryFolderRepository(folders, files) });
    const response = await app.handle(new Request("http://localhost/api/v1/folders/2"));

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.data.id).toBe(2);
    expect(body.data.hasChildren).toBe(false);
    expect(body.data.counts.directFolderCount).toBe(0);
    expect(body.data.counts.directFileCount).toBe(1);
  });

  it("supports search endpoint", async () => {
    const app = createApp({ folderRepository: new InMemoryFolderRepository(folders, files) });
    const response = await app.handle(
      new Request("http://localhost/api/v1/folders/search?q=end&scope=subtree&folderId=1&limit=10&offset=0")
    );
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.data.items.map((f: Folder) => f.name)).toEqual(["Backend", "Frontend"]);
  });

  it("returns 400 for invalid folder id and 404 for missing folder", async () => {
    const app = createApp({ folderRepository: new InMemoryFolderRepository(folders, files) });

    const invalid = await app.handle(new Request("http://localhost/api/v1/folders/abc/children"));
    expect(invalid.status).toBe(400);

    const missing = await app.handle(new Request("http://localhost/api/v1/folders/999"));
    expect(missing.status).toBe(404);
  });
});
