import type { ExplorerListItem, FileItem, Folder, PageRequest } from "@/domain/entities";
import type {
  FolderRepository,
  GetChildrenOptions,
  PagedResult,
  SearchFoldersOptions
} from "@/domain/repositories/FolderRepository";

export class InMemoryFolderRepository implements FolderRepository {
  constructor(
    private readonly folders: Folder[],
    private readonly files: FileItem[] = []
  ) {}

  async findRootFolders(page: PageRequest): Promise<PagedResult<Folder>> {
    const items = this.folders.filter((f) => f.parentId === null);
    return paginate(sortFolders(items), page);
  }

  async findFolderById(id: number): Promise<Folder | null> {
    return this.folders.find((f) => f.id === id) ?? null;
  }

  async getFolderDirectCounts(folderId: number) {
    return {
      directFolderCount: this.folders.filter((f) => f.parentId === folderId).length,
      directFileCount: this.files.filter((f) => f.folderId === folderId).length
    };
  }

  async findChildFolders(folderId: number, page: PageRequest): Promise<PagedResult<Folder>> {
    const items = this.folders.filter((f) => f.parentId === folderId);
    return paginate(sortFolders(items), page);
  }

  async findFilesInFolder(folderId: number, page: PageRequest): Promise<PagedResult<FileItem>> {
    const items = this.files
      .filter((f) => f.folderId === folderId)
      .sort((a, b) => a.name.localeCompare(b.name) || a.id - b.id);
    return paginate(items, page);
  }

  async findChildren(folderId: number, options: GetChildrenOptions) {
    const folder = await this.findFolderById(folderId);
    if (!folder) {
      return {
        folder: null,
        folders: { items: [], total: 0 },
        files: options.includeFiles ? { items: [], total: 0 } : undefined
      };
    }

    const folders = await this.findChildFolders(folderId, options);
    const files = options.includeFiles ? await this.findFilesInFolder(folderId, options) : undefined;

    return { folder, folders, files };
  }

  async findMergedChildren(folderId: number, options: GetChildrenOptions) {
    const folder = await this.findFolderById(folderId);
    if (!folder) {
      return {
        folder: null,
        items: { items: [], total: 0 }
      };
    }

    const folders = this.folders
      .filter((f) => f.parentId === folderId)
      .map<ExplorerListItem>((item) => ({ kind: "folder", folder: item, name: item.name }));
    const files = options.includeFiles
      ? this.files
          .filter((f) => f.folderId === folderId)
          .map<ExplorerListItem>((item) => ({ kind: "file", file: item, name: item.name }))
      : [];

    const merged = [...folders, ...files].sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === "folder" ? -1 : 1;
      const byName = a.name.localeCompare(b.name);
      if (byName !== 0) return byName;
      if (a.kind === "folder" && b.kind === "folder") {
        return a.folder.id - b.folder.id;
      }
      if (a.kind === "file" && b.kind === "file") {
        return a.file.id - b.file.id;
      }
      return 0;
    });

    return {
      folder,
      items: paginate(merged, options)
    };
  }

  async searchFolders(options: SearchFoldersOptions): Promise<PagedResult<Folder>> {
    const q = options.query.toLowerCase();
    let pool = this.folders;

    if (options.scope === "subtree" && options.folderId) {
      const ids = collectSubtreeIds(this.folders, options.folderId);
      pool = this.folders.filter((f) => ids.has(f.id));
    }

    const filtered = pool.filter((f) => f.name.toLowerCase().includes(q));
    return paginate(sortFolders(filtered), options);
  }
}

function paginate<T>(items: T[], page: PageRequest): PagedResult<T> {
  return {
    total: items.length,
    items: items.slice(page.offset, page.offset + page.limit)
  };
}

function sortFolders(items: Folder[]) {
  return [...items].sort((a, b) => a.name.localeCompare(b.name) || a.id - b.id);
}

function collectSubtreeIds(folders: Folder[], rootId: number) {
  const childrenByParent = new Map<number | null, Folder[]>();
  for (const folder of folders) {
    const list = childrenByParent.get(folder.parentId) ?? [];
    list.push(folder);
    childrenByParent.set(folder.parentId, list);
  }

  const ids = new Set<number>();
  const stack = [rootId];
  while (stack.length > 0) {
    const current = stack.pop()!;
    if (ids.has(current)) continue;
    ids.add(current);
    for (const child of childrenByParent.get(current) ?? []) {
      stack.push(child.id);
    }
  }
  return ids;
}
