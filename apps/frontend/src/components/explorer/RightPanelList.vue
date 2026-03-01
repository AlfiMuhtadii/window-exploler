<script setup lang="ts">
import { computed, ref } from "vue";
import UiButton from "@/components/ui/UiButton.vue";
import UiPanel from "@/components/ui/UiPanel.vue";
import type { ExplorerListItem, FileItem, FolderItem, FolderSearchResponse, Pagination } from "@/types/api";

const props = defineProps<{
  selectedFolder: FolderItem | null;
  breadcrumb: FolderItem[];
  entries: ExplorerListItem[];
  pagination: Pagination | null;
  loading: boolean;
  error: string | null;
  searchActive: boolean;
  searchLoading: boolean;
  searchError: string | null;
  searchResult: FolderSearchResponse | null;
}>();

const emit = defineEmits<{
  changeFoldersPage: [nextOffset: number];
  changeSearchPage: [nextOffset: number];
  selectFromSearch: [folder: FolderItem];
}>();

type SortKey = "name" | "type" | "size";
type SortDir = "asc" | "desc";

const sortKey = ref<SortKey>("name");
const sortDir = ref<SortDir>("asc");

function formatFileType(file: FileItem) {
  if (file.mimeType?.trim()) return file.mimeType;
  if (file.extension?.trim()) return `${file.extension.toUpperCase()} File`;
  return "File";
}

function formatFileSize(file: FileItem) {
  const bytes = file.sizeBytes;
  if (bytes >= 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

function typeValue(entry: ExplorerListItem) {
  return entry.kind === "folder" ? "File folder" : formatFileType(entry.file);
}

function sizeValue(entry: ExplorerListItem) {
  return entry.kind === "file" ? entry.file.sizeBytes : -1;
}

function sortBy(column: SortKey) {
  if (sortKey.value === column) {
    sortDir.value = sortDir.value === "asc" ? "desc" : "asc";
    return;
  }
  sortKey.value = column;
  sortDir.value = "asc";
}

function sortArrow(column: SortKey) {
  if (sortKey.value !== column) return "";
  return sortDir.value === "asc" ? " ^" : " v";
}

const sortedEntries = computed(() => {
  const factor = sortDir.value === "asc" ? 1 : -1;
  return [...props.entries].sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === "folder" ? -1 : 1;

    let compare = 0;
    if (sortKey.value === "name") {
      compare = a.name.localeCompare(b.name);
    } else if (sortKey.value === "type") {
      compare = typeValue(a).localeCompare(typeValue(b));
      if (compare === 0) compare = a.name.localeCompare(b.name);
    } else {
      compare = sizeValue(a) - sizeValue(b);
      if (compare === 0) compare = a.name.localeCompare(b.name);
    }

    if (compare === 0) {
      if (a.kind === "folder" && b.kind === "folder") return (a.folder.id - b.folder.id) * factor;
      if (a.kind === "file" && b.kind === "file") return (a.file.id - b.file.id) * factor;
      return 0;
    }

    return compare * factor;
  });
});

function canPrev(pagination: Pagination | null) {
  return Boolean(pagination && pagination.offset > 0);
}

function canNext(pagination: Pagination | null) {
  return Boolean(pagination?.hasMore);
}

function prevOffset(pagination: Pagination | null) {
  if (!pagination) return 0;
  return Math.max(0, pagination.offset - pagination.limit);
}

function nextOffset(pagination: Pagination | null) {
  if (!pagination) return 0;
  return pagination.offset + pagination.limit;
}
</script>

<template>
  <UiPanel class="list-panel">
    <header class="panel-header">
      <div>
        <h2>Contents</h2>
        <p class="subtitle" v-if="selectedFolder">/{{ selectedFolder.name }}</p>
        <p class="subtitle" v-else>Select a folder from the tree</p>
        <p v-if="breadcrumb.length > 0" class="breadcrumb" :title="breadcrumb.map((x) => x.name).join(' / ')">
          {{ breadcrumb.map((x) => x.name).join(" / ") }}
        </p>
      </div>
    </header>

    <div class="panel-body">
      <div class="section search-box-result" v-if="searchActive">
        <div class="section-header">
          <h3>Search Results</h3>
          <span v-if="searchResult" class="counter">{{ searchResult.pagination.total }}</span>
        </div>
        <p v-if="searchLoading" class="panel-note">Searching folders...</p>
        <p v-else-if="searchError" class="panel-error">{{ searchError }}</p>
        <ul v-else-if="searchResult && searchResult.items.length > 0" class="item-list">
          <li
            v-for="folder in searchResult.items"
            :key="`search-${folder.id}`"
            class="item-row clickable"
            @click="emit('selectFromSearch', folder)"
          >
            <span class="icon icon-folder" aria-hidden="true"></span>
            <span class="name">{{ folder.name }}</span>
            <span class="meta">#{{ folder.id }}</span>
          </li>
        </ul>
        <p v-else class="empty-note">No folder matched the search query.</p>

        <div class="pager" v-if="searchResult">
          <UiButton
            size="sm"
            :disabled="!canPrev(searchResult.pagination)"
            @click="emit('changeSearchPage', prevOffset(searchResult.pagination))"
          >
            Prev
          </UiButton>
          <span class="pager-text">
            {{ searchResult.pagination.total === 0 ? 0 : searchResult.pagination.offset + 1 }}-
            {{ Math.min(searchResult.pagination.offset + searchResult.pagination.limit, searchResult.pagination.total) }}
            / {{ searchResult.pagination.total }}
          </span>
          <UiButton
            size="sm"
            :disabled="!canNext(searchResult.pagination)"
            @click="emit('changeSearchPage', nextOffset(searchResult.pagination))"
          >
            Next
          </UiButton>
        </div>
      </div>

      <p v-if="!selectedFolder" class="panel-note">Right panel shows direct children of the selected folder.</p>
      <div v-else-if="loading" class="content-skeleton">
        <div class="content-skeleton-row" v-for="i in 4" :key="i"></div>
      </div>
      <p v-else-if="error" class="panel-error">{{ error }}</p>
      <template v-else>
        <div class="section">
          <div class="section-header">
            <h3>Items</h3>
            <span class="counter">{{ pagination?.total ?? entries.length }}</span>
          </div>

          <div class="list-view">
            <div class="list-head">
              <button type="button" class="sort-head" @click="sortBy('name')">Name{{ sortArrow("name") }}</button>
              <button type="button" class="sort-head" @click="sortBy('type')">Type{{ sortArrow("type") }}</button>
              <button type="button" class="sort-head sort-head-size" @click="sortBy('size')">
                Size{{ sortArrow("size") }}
              </button>
            </div>

            <div v-if="sortedEntries.length === 0" class="list-empty">Folder is empty.</div>

            <div
              v-for="entry in sortedEntries"
              :key="`${entry.kind}-${entry.kind === 'folder' ? entry.folder.id : entry.file.id}`"
              class="list-row"
            >
              <span class="list-name">
                <span class="icon" :class="entry.kind === 'folder' ? 'icon-folder' : 'icon-file'" aria-hidden="true"></span>
                {{ entry.name }}
              </span>
              <span class="list-type">
                {{ entry.kind === "folder" ? "File folder" : formatFileType(entry.file) }}
              </span>
              <span class="list-size">
                {{ entry.kind === "folder" ? "-" : formatFileSize(entry.file) }}
              </span>
            </div>
          </div>

          <div class="pager" v-if="pagination">
            <UiButton
              size="sm"
              :disabled="!canPrev(pagination)"
              @click="emit('changeFoldersPage', prevOffset(pagination))"
            >
              Prev
            </UiButton>
            <span class="pager-text">
              {{ pagination.total === 0 ? 0 : pagination.offset + 1 }}-
              {{ Math.min(pagination.offset + pagination.limit, pagination.total) }}
              / {{ pagination.total }}
            </span>
            <UiButton
              size="sm"
              :disabled="!canNext(pagination)"
              @click="emit('changeFoldersPage', nextOffset(pagination))"
            >
              Next
            </UiButton>
          </div>
        </div>
      </template>
    </div>
  </UiPanel>
</template>

<style scoped>
.list-panel {
  display: flex;
  flex-direction: column;
  min-height: 0;
  background: var(--panel-bg);
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid var(--border-color);
  padding: 10px 14px;
  background: #f8fafd;
}

.panel-header h2 {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  color: var(--text-strong);
}

.subtitle {
  margin: 4px 0 0;
  font-size: 12px;
  color: var(--text-muted);
  font-weight: 600;
}

.breadcrumb {
  margin: 6px 0 0;
  font-size: 11px;
  color: #64748b;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 620px;
}

.panel-body {
  min-height: 0;
  overflow: auto;
  padding: 10px 12px 14px;
}

.panel-note,
.panel-error {
  margin: 0;
  font-size: 13px;
  color: var(--text-muted);
}

.panel-error {
  color: #b91c1c;
}

.content-skeleton {
  display: grid;
  gap: 8px;
}

.content-skeleton-row {
  height: 34px;
  border-radius: 8px;
  background: linear-gradient(90deg, #e2e8f0 0%, #f8fafc 45%, #e2e8f0 100%);
  background-size: 200% 100%;
  animation: shimmer 1.1s linear infinite;
}

.section + .section {
  margin-top: 14px;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.section-header h3 {
  margin: 0;
  font-size: 13px;
  color: var(--text-strong);
  font-weight: 700;
}

.counter {
  font-size: 12px;
  color: var(--text-muted);
}

.item-list {
  list-style: none;
  margin: 0;
  padding: 0;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  overflow: hidden;
  background: #fff;
}

.list-view {
  border: 1px solid var(--border-color);
  border-radius: 8px;
  overflow: hidden;
  background: #fff;
}

.list-head,
.list-row {
  display: grid;
  grid-template-columns: minmax(180px, 1fr) minmax(120px, 220px) 110px;
  gap: 10px;
  align-items: center;
  padding: 0 12px;
}

.list-head {
  min-height: 34px;
  border-bottom: 1px solid var(--border-color);
  background: #f1f5fb;
  position: sticky;
  top: 0;
  z-index: 2;
}

.sort-head {
  border: 0;
  background: transparent;
  color: #475569;
  font-size: 12px;
  font-weight: 700;
  text-align: left;
  cursor: pointer;
  padding: 0;
}

.sort-head:hover {
  color: #1e40af;
}

.sort-head-size {
  text-align: right;
}

.list-row {
  min-height: 36px;
}

.list-row + .list-row {
  border-top: 1px solid var(--border-color);
}

.list-row:hover {
  background: #f7fbff;
}

.list-name {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.list-type,
.list-size {
  color: var(--text-muted);
  font-size: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.list-size {
  text-align: right;
}

.list-empty {
  min-height: 42px;
  display: grid;
  align-items: center;
  padding: 0 12px;
  color: var(--text-muted);
  font-size: 12px;
}

.item-row {
  display: grid;
  grid-template-columns: 24px 1fr auto;
  gap: 10px;
  align-items: center;
  min-height: 36px;
  padding: 0 12px;
}

.item-row + .item-row {
  border-top: 1px solid var(--border-color);
}

.item-row.clickable {
  cursor: pointer;
}

.item-row.clickable:hover {
  background: #f3f8ff;
}

.name {
  color: var(--text-strong);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.meta {
  color: var(--text-muted);
  font-size: 12px;
}

.icon {
  width: 14px;
  height: 10px;
  display: inline-block;
  position: relative;
  flex: 0 0 auto;
}

.icon-folder {
  background: linear-gradient(180deg, #f8d371 0%, #ecb846 100%);
  border: 1px solid #daa236;
  border-radius: 2px;
}

.icon-folder::before {
  content: "";
  position: absolute;
  left: 1px;
  top: -4px;
  width: 7px;
  height: 4px;
  border: 1px solid #daa236;
  border-bottom: 0;
  border-radius: 2px 2px 0 0;
  background: #f2c558;
}

.icon-file {
  background: #e6ecf5;
  border: 1px solid #b8c5d7;
  border-radius: 2px;
}

.icon-file::after {
  content: "";
  position: absolute;
  right: -1px;
  top: -1px;
  width: 5px;
  height: 5px;
  background: #f8fbff;
  border-left: 1px solid #b8c5d7;
  border-bottom: 1px solid #b8c5d7;
}

.empty-note {
  margin: 0;
  color: var(--text-muted);
  font-size: 12px;
}

.pager {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 8px;
}

.pager-text {
  font-size: 12px;
  color: var(--text-muted);
}

.search-box-result {
  border: 1px solid var(--border-color);
  border-radius: 8px;
  padding: 8px;
  background: #fafcff;
}

@keyframes shimmer {
  from {
    background-position: 200% 0;
  }
  to {
    background-position: -200% 0;
  }
}
</style>
