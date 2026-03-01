import type { FileItem, Folder, PageRequest } from "@/domain/entities";
import type {
  FolderRepository,
  GetChildrenOptions,
  PagedResult,
  SearchFoldersOptions
} from "@/domain/repositories/FolderRepository";
import { asc, count, eq, ilike, isNull, sql as dsql } from "drizzle-orm";
import { db, sql } from "@/infrastructure/db/connection";
import { filesTable, foldersTable } from "@/infrastructure/db/schema";

type CountRow = { count: number | string | bigint };
type MergedRow =
  | {
      kind: "folder";
      id: number;
      parentId: number | null;
      name: string;
      createdAt: string;
      updatedAt: string;
      folderId: null;
      extension: null;
      mimeType: null;
      sizeBytes: null;
    }
  | {
      kind: "file";
      id: number;
      parentId: null;
      name: string;
      createdAt: string;
      updatedAt: string;
      folderId: number;
      extension: string | null;
      mimeType: string | null;
      sizeBytes: number;
    };

export class PostgresFolderRepository implements FolderRepository {
  async findRootFolders(page: PageRequest): Promise<PagedResult<Folder>> {
    const [items, total] = await Promise.all([
      db
        .select({
          id: foldersTable.id,
          parentId: foldersTable.parentId,
          name: foldersTable.name,
          createdAt: foldersTable.createdAt,
          updatedAt: foldersTable.updatedAt
        })
        .from(foldersTable)
        .where(isNull(foldersTable.parentId))
        .orderBy(dsql`lower(${foldersTable.name})`, asc(foldersTable.id))
        .limit(page.limit)
        .offset(page.offset),
      db.select({ count: count() }).from(foldersTable).where(isNull(foldersTable.parentId))
    ]);

    return {
      items: items.map(mapFolder),
      total: Number(total[0]?.count ?? 0)
    };
  }

  async findFolderById(id: number): Promise<Folder | null> {
    const rows = await db
      .select({
        id: foldersTable.id,
        parentId: foldersTable.parentId,
        name: foldersTable.name,
        createdAt: foldersTable.createdAt,
        updatedAt: foldersTable.updatedAt
      })
      .from(foldersTable)
      .where(eq(foldersTable.id, id))
      .limit(1);

    return rows[0] ? mapFolder(rows[0]) : null;
  }

  async getFolderDirectCounts(folderId: number) {
    const folderCountRows = await db
      .select({ count: count() })
      .from(foldersTable)
      .where(eq(foldersTable.parentId, folderId));

    const fileCountRows = await safeCountFilesByFolder(folderId);

    return {
      directFolderCount: Number(folderCountRows[0]?.count ?? 0),
      directFileCount: Number(fileCountRows[0]?.count ?? 0)
    };
  }

  async findChildFolders(folderId: number, page: PageRequest): Promise<PagedResult<Folder>> {
    const [items, total] = await Promise.all([
      db
        .select({
          id: foldersTable.id,
          parentId: foldersTable.parentId,
          name: foldersTable.name,
          createdAt: foldersTable.createdAt,
          updatedAt: foldersTable.updatedAt
        })
        .from(foldersTable)
        .where(eq(foldersTable.parentId, folderId))
        .orderBy(dsql`lower(${foldersTable.name})`, asc(foldersTable.id))
        .limit(page.limit)
        .offset(page.offset),
      db.select({ count: count() }).from(foldersTable).where(eq(foldersTable.parentId, folderId))
    ]);

    return {
      items: items.map(mapFolder),
      total: Number(total[0]?.count ?? 0)
    };
  }

  async findFilesInFolder(folderId: number, page: PageRequest): Promise<PagedResult<FileItem>> {
    const [items, total] = await Promise.all([
      safeSelectFilesByFolder(folderId, page),
      safeCountFilesByFolder(folderId)
    ]);

    return {
      items: items.map(mapFile),
      total: Number(total[0]?.count ?? 0)
    };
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

    const [folders, files] = await Promise.all([
      this.findChildFolders(folderId, options),
      options.includeFiles ? this.findFilesInFolder(folderId, options) : Promise.resolve(undefined)
    ]);

    return {
      folder,
      folders,
      files
    };
  }

  async findMergedChildren(folderId: number, options: GetChildrenOptions) {
    const folder = await this.findFolderById(folderId);
    if (!folder) {
      return {
        folder: null,
        items: { items: [], total: 0 }
      };
    }

    if (!options.includeFiles) {
      const onlyFolders = await this.findChildFolders(folderId, options);
      return {
        folder,
        items: {
          total: onlyFolders.total,
          items: onlyFolders.items.map((item) => ({
            kind: "folder" as const,
            folder: item,
            name: item.name
          }))
        }
      };
    }

    const [rows, totalRows] = await Promise.all([
      safeSelectMergedChildren(folderId, options),
      safeCountMergedChildren(folderId)
    ]);

    return {
      folder,
      items: {
        items: rows.map(mapMergedRow),
        total: Number(totalRows[0]?.count ?? 0)
      }
    };
  }

  async searchFolders(options: SearchFoldersOptions): Promise<PagedResult<Folder>> {
    const q = `%${options.query.toLowerCase()}%`;

    if (options.scope === "subtree" && options.folderId) {
      const [items, total] = await Promise.all([
        sql<Folder[]>`
          WITH RECURSIVE subtree AS (
            SELECT id
            FROM folders
            WHERE id = ${options.folderId}
            UNION ALL
            SELECT f.id
            FROM folders f
            INNER JOIN subtree s ON f.parent_id = s.id
          )
          SELECT f.id, f.parent_id AS "parentId", f.name, f.created_at AS "createdAt", f.updated_at AS "updatedAt"
          FROM folders f
          INNER JOIN subtree s ON f.id = s.id
          WHERE LOWER(f.name) LIKE ${q}
          ORDER BY LOWER(f.name), f.id
          LIMIT ${options.limit} OFFSET ${options.offset}
        `,
        sql<CountRow[]>`
          WITH RECURSIVE subtree AS (
            SELECT id
            FROM folders
            WHERE id = ${options.folderId}
            UNION ALL
            SELECT f.id
            FROM folders f
            INNER JOIN subtree s ON f.parent_id = s.id
          )
          SELECT COUNT(*)::bigint AS count
          FROM folders f
          INNER JOIN subtree s ON f.id = s.id
            WHERE LOWER(f.name) LIKE ${q}
          `
      ]);

      return {
        items,
        total: Number(total[0]?.count ?? 0)
      };
    }

    const [items, total] = await Promise.all([
      db
        .select({
          id: foldersTable.id,
          parentId: foldersTable.parentId,
          name: foldersTable.name,
          createdAt: foldersTable.createdAt,
          updatedAt: foldersTable.updatedAt
        })
        .from(foldersTable)
        .where(ilike(foldersTable.name, q))
        .orderBy(dsql`lower(${foldersTable.name})`, asc(foldersTable.id))
        .limit(options.limit)
        .offset(options.offset),
      db.select({ count: count() }).from(foldersTable).where(ilike(foldersTable.name, q))
    ]);

    return {
      items: items.map(mapFolder),
      total: Number(total[0]?.count ?? 0)
    };
  }
}

function mapFolder(row: {
  id: number;
  parentId: number | null;
  name: string;
  createdAt: string;
  updatedAt: string;
}): Folder {
  return {
    id: Number(row.id),
    parentId: row.parentId === null ? null : Number(row.parentId),
    name: row.name,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt
  };
}

function mapFile(row: {
  id: number;
  folderId: number;
  name: string;
  extension: string | null;
  mimeType: string | null;
  sizeBytes: number;
  createdAt: string;
  updatedAt: string;
}): FileItem {
  return {
    id: Number(row.id),
    folderId: Number(row.folderId),
    name: row.name,
    extension: row.extension,
    mimeType: row.mimeType,
    sizeBytes: Number(row.sizeBytes),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt
  };
}

function mapMergedRow(row: MergedRow) {
  if (row.kind === "folder") {
    return {
      kind: "folder" as const,
      folder: {
        id: Number(row.id),
        parentId: row.parentId === null ? null : Number(row.parentId),
        name: row.name,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt
      },
      name: row.name
    };
  }

  return {
    kind: "file" as const,
    file: {
      id: Number(row.id),
      folderId: Number(row.folderId),
      name: row.name,
      extension: row.extension,
      mimeType: row.mimeType,
      sizeBytes: Number(row.sizeBytes),
      createdAt: row.createdAt,
      updatedAt: row.updatedAt
    },
    name: row.name
  };
}

async function safeSelectFilesByFolder(
  folderId: number,
  page: PageRequest
): Promise<
  Array<{
    id: number;
    folderId: number;
    name: string;
    extension: string | null;
    mimeType: string | null;
    sizeBytes: number;
    createdAt: string;
    updatedAt: string;
  }>
> {
  try {
    return await db
      .select({
        id: filesTable.id,
        folderId: filesTable.folderId,
        name: filesTable.name,
        extension: filesTable.extension,
        mimeType: filesTable.mimeType,
        sizeBytes: filesTable.sizeBytes,
        createdAt: filesTable.createdAt,
        updatedAt: filesTable.updatedAt
      })
      .from(filesTable)
      .where(eq(filesTable.folderId, folderId))
      .orderBy(dsql`lower(${filesTable.name})`, asc(filesTable.id))
      .limit(page.limit)
      .offset(page.offset);
  } catch (error) {
    if (isMissingFilesTableError(error)) return [];
    throw error;
  }
}

async function safeCountFilesByFolder(folderId: number): Promise<CountRow[]> {
  try {
    return await db.select({ count: count() }).from(filesTable).where(eq(filesTable.folderId, folderId));
  } catch (error) {
    if (isMissingFilesTableError(error)) return [{ count: 0 }];
    throw error;
  }
}

function isMissingFilesTableError(error: unknown) {
  const code = (error as { code?: string })?.code;
  // PostgreSQL undefined_table
  return code === "42P01";
}

async function safeSelectMergedChildren(folderId: number, page: PageRequest): Promise<MergedRow[]> {
  try {
    return await sql<MergedRow[]>`
      SELECT *
      FROM (
        SELECT
          'folder'::text AS kind,
          f.id::bigint AS id,
          f.parent_id::bigint AS "parentId",
          f.name::text AS name,
          f.created_at::timestamptz::text AS "createdAt",
          f.updated_at::timestamptz::text AS "updatedAt",
          NULL::bigint AS "folderId",
          NULL::text AS extension,
          NULL::text AS "mimeType",
          NULL::bigint AS "sizeBytes"
        FROM folders f
        WHERE f.parent_id = ${folderId}

        UNION ALL

        SELECT
          'file'::text AS kind,
          fi.id::bigint AS id,
          NULL::bigint AS "parentId",
          fi.name::text AS name,
          fi.created_at::timestamptz::text AS "createdAt",
          fi.updated_at::timestamptz::text AS "updatedAt",
          fi.folder_id::bigint AS "folderId",
          fi.extension::text AS extension,
          fi.mime_type::text AS "mimeType",
          fi.size_bytes::bigint AS "sizeBytes"
        FROM files fi
        WHERE fi.folder_id = ${folderId}
      ) merged
      ORDER BY
        CASE WHEN kind = 'folder' THEN 0 ELSE 1 END,
        LOWER(name),
        id
      LIMIT ${page.limit} OFFSET ${page.offset}
    `;
  } catch (error) {
    if (isMissingFilesTableError(error)) {
      const folderRows = await sql<MergedRow[]>`
        SELECT
          'folder'::text AS kind,
          f.id::bigint AS id,
          f.parent_id::bigint AS "parentId",
          f.name::text AS name,
          f.created_at::timestamptz::text AS "createdAt",
          f.updated_at::timestamptz::text AS "updatedAt",
          NULL::bigint AS "folderId",
          NULL::text AS extension,
          NULL::text AS "mimeType",
          NULL::bigint AS "sizeBytes"
        FROM folders f
        WHERE f.parent_id = ${folderId}
        ORDER BY LOWER(f.name), f.id
        LIMIT ${page.limit} OFFSET ${page.offset}
      `;
      return folderRows;
    }
    throw error;
  }
}

async function safeCountMergedChildren(folderId: number): Promise<CountRow[]> {
  try {
    return await sql<CountRow[]>`
      SELECT (
        (SELECT COUNT(*)::bigint FROM folders WHERE parent_id = ${folderId}) +
        (SELECT COUNT(*)::bigint FROM files WHERE folder_id = ${folderId})
      )::bigint AS count
    `;
  } catch (error) {
    if (isMissingFilesTableError(error)) {
      return await sql<CountRow[]>`
        SELECT COUNT(*)::bigint AS count
        FROM folders
        WHERE parent_id = ${folderId}
      `;
    }
    throw error;
  }
}
