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

