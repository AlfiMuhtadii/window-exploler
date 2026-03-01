export type Pagination = {
  limit: number;
  offset: number;
  total: number;
  hasMore: boolean;
};

export type FolderItem = {
  id: number;
  parentId: number | null;
  name: string;
  createdAt: string;
  updatedAt: string;
};

export type FileItem = {
  id: number;
  folderId: number;
  name: string;
  extension: string | null;
  mimeType: string | null;
  sizeBytes: number;
  createdAt: string;
  updatedAt: string;
};

export type ExplorerListItem =
  | {
      kind: "folder";
      name: string;
      folder: FolderItem;
    }
  | {
      kind: "file";
      name: string;
      file: FileItem;
    };

export type ApiSuccess<T> = {
  success: true;
  meta: {
    requestId: string;
    timestamp: string;
  };
  data: T;
};

export type ApiError = {
  success: false;
  meta: {
    requestId: string;
    timestamp: string;
  };
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
};

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

export type RootFoldersResponse = {
  items: FolderItem[];
  pagination: Pagination;
};

export type ChildrenResponse = {
  selectedFolder: FolderItem;
  items: {
    entries: ExplorerListItem[];
    pagination: Pagination;
  };
  folders: {
    items: FolderItem[];
    pagination: Pagination;
  };
  files?: {
    items: FileItem[];
    pagination?: Pagination;
  };
};

export type FolderSearchScope = "global" | "subtree";

export type FolderSearchResponse = {
  query: string;
  scope: FolderSearchScope;
  folderId: number | null;
  items: FolderItem[];
  pagination: Pagination;
};

export type TreeNodeModel = FolderItem & {
  children: TreeNodeModel[];
  childrenLoaded: boolean;
  childrenLoading: boolean;
  childrenError: string | null;
};
