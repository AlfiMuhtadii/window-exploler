import type { ChildrenResponse, FolderSearchResponse, RootFoldersResponse } from "@/types/api";
import { apiGet } from "@/api/client";

export async function fetchRootFolders(params?: { limit?: number; offset?: number }) {
  const query = new URLSearchParams();
  if (params?.limit) query.set("limit", String(params.limit));
  if (typeof params?.offset === "number") query.set("offset", String(params.offset));

  return apiGet<RootFoldersResponse>("/folders/root", query);
}

export async function fetchFolderChildren(
  folderId: number,
  params?: { limit?: number; offset?: number; includeFiles?: boolean }
) {
  const query = new URLSearchParams();
  if (params?.limit) query.set("limit", String(params.limit));
  if (typeof params?.offset === "number") query.set("offset", String(params.offset));
  if (typeof params?.includeFiles === "boolean") {
    query.set("includeFiles", String(params.includeFiles));
  }

  return apiGet<ChildrenResponse>(`/folders/${folderId}/children`, query);
}

export async function searchFolders(params: {
  q: string;
  scope?: "global" | "subtree";
  folderId?: number;
  limit?: number;
  offset?: number;
}) {
  const query = new URLSearchParams();
  query.set("q", params.q);
  if (params.scope) query.set("scope", params.scope);
  if (typeof params.folderId === "number") query.set("folderId", String(params.folderId));
  if (params.limit) query.set("limit", String(params.limit));
  if (typeof params.offset === "number") query.set("offset", String(params.offset));

  return apiGet<FolderSearchResponse>("/folders/search", query);
}
