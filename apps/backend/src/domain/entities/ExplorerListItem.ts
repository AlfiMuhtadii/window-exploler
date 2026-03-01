import type { FileItem } from "./File";
import type { Folder } from "./Folder";

export type ExplorerListItem =
  | {
      kind: "folder";
      folder: Folder;
      name: string;
    }
  | {
      kind: "file";
      file: FileItem;
      name: string;
    };
