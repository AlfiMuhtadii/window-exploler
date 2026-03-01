import type { ExplorerListItem, FileItem, Folder, PageMeta, PageRequest } from "@/domain/entities";
import type {
  FolderRepository,
  FolderSearchScope
} from "@/domain/repositories/FolderRepository";
import { NotFoundError } from "@/application/errors";

type RootFoldersResult = {
  folders: Folder[];
  pagination: PageMeta;
};

type FolderDetailResult = {
  folder: Folder;
  hasChildren: boolean;
  counts: {
    directFolderCount: number;
    directFileCount: number;
  };
};

type ChildrenResult = {
  selectedFolder: Folder;
  items: ExplorerListItem[];
  itemsPagination: PageMeta;
  folders: Folder[];
  files?: FileItem[];
  foldersPagination: PageMeta;
  filesPagination?: PageMeta;
};

type SearchFoldersResult = {
  items: Folder[];
  pagination: PageMeta;
  scope: FolderSearchScope;
  folderId?: number;
  query: string;
};

export class FolderService {
  constructor(private readonly repository: FolderRepository) {}

  async getRootFolders(page: PageRequest): Promise<RootFoldersResult> {
    const result = await this.repository.findRootFolders(page);

    return {
      folders: result.items,
      pagination: toPageMeta(page, result.total)
    };
  }

  async getFolderDetail(folderId: number): Promise<FolderDetailResult> {
    const [folder, counts] = await Promise.all([
      this.repository.findFolderById(folderId),
      this.repository.getFolderDirectCounts(folderId)
    ]);

    if (!folder) {
      throw new NotFoundError(`Folder with id ${folderId} was not found`);
    }

    return {
      folder,
      hasChildren: counts.directFolderCount > 0,
      counts
    };
  }

  async getDirectChildren(
    folderId: number,
    options: PageRequest & { includeFiles: boolean }
  ): Promise<ChildrenResult> {
    const [result, merged] = await Promise.all([
      this.repository.findChildren(folderId, options),
      this.repository.findMergedChildren(folderId, options)
    ]);

    if (!result.folder) {
      throw new NotFoundError(`Folder with id ${folderId} was not found`);
    }

    return {
      selectedFolder: result.folder,
      items: merged.items.items,
      itemsPagination: toPageMeta(options, merged.items.total),
      folders: result.folders.items,
      files: result.files?.items,
      foldersPagination: toPageMeta(options, result.folders.total),
      filesPagination: result.files ? toPageMeta(options, result.files.total) : undefined
    };
  }

  async searchFolders(
    query: string,
    options: PageRequest & { scope: FolderSearchScope; folderId?: number }
  ): Promise<SearchFoldersResult> {
    const normalizedQuery = query.trim();
    if (!normalizedQuery) {
      return {
        items: [],
        pagination: toPageMeta(options, 0),
        scope: options.scope,
        folderId: options.folderId,
        query: normalizedQuery
      };
    }

    if (options.scope === "subtree") {
      if (!options.folderId) {
        throw new NotFoundError("folderId is required for subtree search");
      }

      const folder = await this.repository.findFolderById(options.folderId);
      if (!folder) {
        throw new NotFoundError(`Folder with id ${options.folderId} was not found`);
      }
    }

    const result = await this.repository.searchFolders({
      ...options,
      query: normalizedQuery
    });

    return {
      items: result.items,
      pagination: toPageMeta(options, result.total),
      scope: options.scope,
      folderId: options.folderId,
      query: normalizedQuery
    };
  }
}

function toPageMeta(page: PageRequest, total: number): PageMeta {
  return {
    limit: page.limit,
    offset: page.offset,
    total,
    hasMore: page.offset + page.limit < total
  };
}
