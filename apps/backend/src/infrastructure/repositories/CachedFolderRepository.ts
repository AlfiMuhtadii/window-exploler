import type { FolderRepository, GetChildrenOptions, PagedResult, SearchFoldersOptions } from "@/domain/repositories/FolderRepository";
import type { FileItem, Folder, PageRequest } from "@/domain/entities";

type CacheEntry<T> = {
  value: T;
  expiresAt: number;
};

export class CachedFolderRepository implements FolderRepository {
  private readonly cache = new Map<string, CacheEntry<unknown>>();

  constructor(
    private readonly inner: FolderRepository,
    private readonly ttlMs: number = 5_000
  ) {}

  findRootFolders(page: PageRequest): Promise<PagedResult<Folder>> {
    return this.getOrSet(`roots:${page.limit}:${page.offset}`, () => this.inner.findRootFolders(page));
  }

  findFolderById(id: number): Promise<Folder | null> {
    return this.getOrSet(`folder:${id}`, () => this.inner.findFolderById(id));
  }

  getFolderDirectCounts(folderId: number) {
    return this.getOrSet(`folder-counts:${folderId}`, () => this.inner.getFolderDirectCounts(folderId));
  }

  findChildFolders(folderId: number, page: PageRequest): Promise<PagedResult<Folder>> {
    return this.getOrSet(`child-folders:${folderId}:${page.limit}:${page.offset}`, () =>
      this.inner.findChildFolders(folderId, page)
    );
  }

  findFilesInFolder(folderId: number, page: PageRequest): Promise<PagedResult<FileItem>> {
    return this.getOrSet(`files:${folderId}:${page.limit}:${page.offset}`, () =>
      this.inner.findFilesInFolder(folderId, page)
    );
  }

  findChildren(folderId: number, options: GetChildrenOptions) {
    return this.getOrSet(
      `children:${folderId}:${options.limit}:${options.offset}:${options.includeFiles ? 1 : 0}`,
      () => this.inner.findChildren(folderId, options)
    );
  }

  findMergedChildren(folderId: number, options: GetChildrenOptions) {
    return this.getOrSet(
      `children-merged:${folderId}:${options.limit}:${options.offset}:${options.includeFiles ? 1 : 0}`,
      () => this.inner.findMergedChildren(folderId, options)
    );
  }

  searchFolders(options: SearchFoldersOptions): Promise<PagedResult<Folder>> {
    return this.getOrSet(
      `search:${options.scope}:${options.folderId ?? "x"}:${options.query.toLowerCase()}:${options.limit}:${options.offset}`,
      () => this.inner.searchFolders(options)
    );
  }

  private async getOrSet<T>(key: string, producer: () => Promise<T>): Promise<T> {
    const now = Date.now();
    const hit = this.cache.get(key);
    if (hit && hit.expiresAt > now) {
      return hit.value as T;
    }

    const value = await producer();
    this.cache.set(key, { value, expiresAt: now + this.ttlMs });
    return value;
  }
}
