import type { FolderDetailDto, FolderChildrenDto, FolderListDto, FolderSearchDto } from "@/application/dto/folder.dto";
import type { FolderService } from "@/application/services/FolderService";

type RootResult = Awaited<ReturnType<FolderService["getRootFolders"]>>;
type DetailResult = Awaited<ReturnType<FolderService["getFolderDetail"]>>;
type ChildrenResult = Awaited<ReturnType<FolderService["getDirectChildren"]>>;
type SearchResult = Awaited<ReturnType<FolderService["searchFolders"]>>;

export function toFolderListDto(result: RootResult): FolderListDto {
  return {
    items: result.folders,
    pagination: result.pagination
  };
}

export function toFolderDetailDto(result: DetailResult): FolderDetailDto {
  return {
    id: result.folder.id,
    name: result.folder.name,
    parentId: result.folder.parentId,
    hasChildren: result.hasChildren,
    counts: result.counts,
    createdAt: result.folder.createdAt,
    updatedAt: result.folder.updatedAt
  };
}

export function toFolderChildrenDto(result: ChildrenResult, includeFiles: boolean): FolderChildrenDto {
  return {
    selectedFolder: result.selectedFolder,
    items: {
      entries: result.items,
      pagination: result.itemsPagination
    },
    folders: {
      items: result.folders,
      pagination: result.foldersPagination
    },
    files: includeFiles
      ? {
          items: result.files ?? [],
          pagination: result.filesPagination
        }
      : undefined
  };
}

export function toFolderSearchDto(result: SearchResult): FolderSearchDto {
  return {
    query: result.query,
    scope: result.scope,
    folderId: result.folderId ?? null,
    items: result.items,
    pagination: result.pagination
  };
}
