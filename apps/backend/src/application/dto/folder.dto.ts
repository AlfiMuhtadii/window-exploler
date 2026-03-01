import type { ExplorerListItem, FileItem, Folder, PageMeta } from "@/domain/entities";

export type FolderListDto = {
  items: Folder[];
  pagination: PageMeta;
};

export type FolderDetailDto = {
  id: number;
  name: string;
  parentId: number | null;
  hasChildren: boolean;
  counts: {
    directFolderCount: number;
    directFileCount: number;
  };
  createdAt: string;
  updatedAt: string;
};

export type FolderChildrenDto = {
  selectedFolder: Folder;
  items: {
    entries: ExplorerListItem[];
    pagination: PageMeta;
  };
  folders: {
    items: Folder[];
    pagination: PageMeta;
  };
  files?: {
    items: FileItem[];
    pagination?: PageMeta;
  };
};

export type FolderSearchDto = {
  query: string;
  scope: "global" | "subtree";
  folderId: number | null;
  items: Folder[];
  pagination: PageMeta;
};
