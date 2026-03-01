import type { ExplorerListItem, FileItem, Folder, PageRequest } from "@/domain/entities";

export type PagedResult<T> = {
  items: T[];
  total: number;
};

export type GetChildrenOptions = PageRequest & {
  includeFiles: boolean;
};

export type FolderSearchScope = "global" | "subtree";

export type SearchFoldersOptions = PageRequest & {
  query: string;
  scope: FolderSearchScope;
  folderId?: number;
};

export type FolderDirectCounts = {
  directFolderCount: number;
  directFileCount: number;
};

export interface FolderRepository {
  findRootFolders(page: PageRequest): Promise<PagedResult<Folder>>;
  findFolderById(id: number): Promise<Folder | null>;
  getFolderDirectCounts(folderId: number): Promise<FolderDirectCounts>;
  findChildFolders(folderId: number, page: PageRequest): Promise<PagedResult<Folder>>;
  findFilesInFolder(folderId: number, page: PageRequest): Promise<PagedResult<FileItem>>;
  findChildren(folderId: number, options: GetChildrenOptions): Promise<{
    folder: Folder | null;
    folders: PagedResult<Folder>;
    files?: PagedResult<FileItem>;
  }>;
  findMergedChildren(
    folderId: number,
    options: GetChildrenOptions
  ): Promise<{
    folder: Folder | null;
    items: PagedResult<ExplorerListItem>;
  }>;
  searchFolders(options: SearchFoldersOptions): Promise<PagedResult<Folder>>;
}
