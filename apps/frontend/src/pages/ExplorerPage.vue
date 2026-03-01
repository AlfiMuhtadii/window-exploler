<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from "vue";
import FolderTree from "@/components/explorer/FolderTree.vue";
import RightPanelList from "@/components/explorer/RightPanelList.vue";
import SplitPane from "@/components/explorer/SplitPane.vue";
import { fetchFolderChildren, fetchRootFolders, searchFolders } from "@/api/folders";
import type {
  ChildrenResponse,
  ExplorerListItem,
  FolderItem,
  FolderSearchResponse,
  Pagination
} from "@/types/api";

const PAGE_LIMIT = 20;
const SEARCH_DEBOUNCE_MS = 300;

const rootFolders = ref<FolderItem[]>([]);
const rootLoading = ref(false);
const rootError = ref<string | null>(null);

const selectedFolderId = ref<number | null>(null);

const expanded = reactive(new Set<number>());
const childrenMap = reactive(new Map<number, FolderItem[]>());
const loadingMap = reactive(new Map<number, boolean>());
const errorMap = reactive(new Map<number, string | null>());
const folderLookup = reactive(new Map<number, FolderItem>());

const rightPanelState = reactive<{
  selectedFolder: FolderItem | null;
  entries: ExplorerListItem[];
  pagination: Pagination | null;
  loading: boolean;
  error: string | null;
}>({
  selectedFolder: null,
  entries: [],
  pagination: null,
  loading: false,
  error: null
});

const rightPanelPagination = reactive({
  foldersOffset: 0
});

const searchState = reactive<{
  input: string;
  query: string;
  offset: number;
  loading: boolean;
  error: string | null;
  result: FolderSearchResponse | null;
}>({
  input: "",
  query: "",
  offset: 0,
  loading: false,
  error: null,
  result: null
});

const searchActive = computed(() => searchState.query.trim().length > 0);
let searchDebounceTimer: ReturnType<typeof setTimeout> | null = null;

const breadcrumbFolders = computed(() => {
  if (!rightPanelState.selectedFolder) return [] as FolderItem[];

  const chain: FolderItem[] = [];
  let current: FolderItem | undefined = rightPanelState.selectedFolder;
  const guard = new Set<number>();

  while (current && !guard.has(current.id)) {
    chain.unshift(current);
    guard.add(current.id);
    if (current.parentId == null) break;
    current = folderLookup.get(current.parentId);
  }

  return chain;
});

const addressBar = computed(() => {
  if (breadcrumbFolders.value.length === 0) return "This PC";
  return `This PC > ${breadcrumbFolders.value.map((item) => item.name).join(" > ")}`;
});

onMounted(async () => {
  await loadRootFolders();
});

onBeforeUnmount(() => {
  if (searchDebounceTimer) {
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = null;
  }
});

watch(
  () => searchState.input,
  () => {
    scheduleSearch();
  }
);

async function loadRootFolders() {
  rootLoading.value = true;
  rootError.value = null;

  try {
    const data = await fetchRootFolders({ limit: 100, offset: 0 });
    rootFolders.value = data.items;
    indexFolders(data.items);
  } catch (error) {
    rootError.value = toErrorMessage(error, "Failed to load root folders");
  } finally {
    rootLoading.value = false;
  }
}

async function handleSelectFolder(folder: FolderItem) {
  selectedFolderId.value = folder.id;
  indexFolders([folder]);
  rightPanelPagination.foldersOffset = 0;
  await loadRightPanel(folder.id);
}

async function handleToggleExpand(folder: FolderItem) {
  if (expanded.has(folder.id)) {
    expanded.delete(folder.id);
    return;
  }

  expanded.add(folder.id);
  await ensureChildrenLoaded(folder.id);
}

async function ensureChildrenLoaded(folderId: number) {
  if (childrenMap.has(folderId) || loadingMap.get(folderId)) return;

  loadingMap.set(folderId, true);
  errorMap.set(folderId, null);

  try {
    const data = await fetchFolderChildren(folderId, {
      limit: 100,
      offset: 0
    });
    childrenMap.set(folderId, data.folders.items);
    indexFolders([data.selectedFolder, ...data.folders.items]);
  } catch (error) {
    errorMap.set(folderId, toErrorMessage(error, "Failed to load subfolders"));
  } finally {
    loadingMap.set(folderId, false);
  }
}

async function loadRightPanel(folderId: number) {
  rightPanelState.loading = true;
  rightPanelState.error = null;

  const cachedFolders = childrenMap.get(folderId);
  if (rightPanelPagination.foldersOffset === 0 && cachedFolders) {
    rightPanelState.entries = cachedFolders.map((item) => ({ kind: "folder" as const, folder: item, name: item.name }));
  }

  try {
    const folderData = await fetchFolderChildren(folderId, {
      limit: PAGE_LIMIT,
      offset: rightPanelPagination.foldersOffset,
      includeFiles: true
    });

    if (rightPanelPagination.foldersOffset === 0 && !childrenMap.has(folderId)) {
      childrenMap.set(folderId, folderData.folders.items);
    }
    indexFolders([folderData.selectedFolder, ...folderData.folders.items]);
    applyRightPanelData(folderData);
  } catch (error) {
    rightPanelState.error = toErrorMessage(error, "Failed to load folder contents");
  } finally {
    rightPanelState.loading = false;
  }
}

function applyRightPanelData(folderData: ChildrenResponse) {
  rightPanelState.selectedFolder = folderData.selectedFolder;
  rightPanelState.entries = folderData.items.entries;
  rightPanelState.pagination = folderData.items.pagination;
}

async function changeFoldersPage(nextOffset: number) {
  rightPanelPagination.foldersOffset = nextOffset;
  if (selectedFolderId.value) {
    await loadRightPanel(selectedFolderId.value);
  }
}

function scheduleSearch() {
  if (searchDebounceTimer) {
    clearTimeout(searchDebounceTimer);
  }
  searchDebounceTimer = setTimeout(() => {
    void submitSearch();
  }, SEARCH_DEBOUNCE_MS);
}

async function submitSearch() {
  searchState.query = searchState.input.trim();
  searchState.offset = 0;
  await runSearch();
}

function clearSearch() {
  if (searchDebounceTimer) {
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = null;
  }
  searchState.input = "";
  searchState.query = "";
  searchState.offset = 0;
  searchState.error = null;
  searchState.result = null;
}

async function changeSearchPage(nextOffset: number) {
  searchState.offset = nextOffset;
  await runSearch();
}

async function runSearch() {
  if (!searchState.query) {
    searchState.result = null;
    searchState.error = null;
    return;
  }

  searchState.loading = true;
  searchState.error = null;

  try {
    const result = await searchFolders({
      q: searchState.query,
      scope: "global",
      limit: PAGE_LIMIT,
      offset: searchState.offset
    });
    searchState.result = result;
    indexFolders(result.items);
  } catch (error) {
    searchState.error = toErrorMessage(error, "Failed to search folders");
  } finally {
    searchState.loading = false;
  }
}

async function handleSearchResultSelect(folder: FolderItem) {
  selectedFolderId.value = folder.id;
  rightPanelPagination.foldersOffset = 0;
  indexFolders([folder]);
  await loadRightPanel(folder.id);
}

function indexFolders(folders: FolderItem[]) {
  for (const folder of folders) {
    folderLookup.set(folder.id, folder);
  }
}

function toErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}
</script>

<template>
  <main class="explorer-shell">
    <header class="topbar">
      <div class="topbar-main">
        <p class="eyebrow">File Explorer</p>
        <h1>Workspace</h1>
        <p class="address-bar" :title="addressBar">{{ addressBar }}</p>
      </div>

      <div class="topbar-controls">
        <div class="search-box">
          <div class="search-input-wrap">
            <input
              v-model="searchState.input"
              type="search"
              placeholder="Search folders..."
              aria-label="Search folders"
            />
            <button
              v-if="searchState.input"
              type="button"
              class="search-clear"
              aria-label="Clear search"
              @click="clearSearch"
            >
              x
            </button>
          </div>
        </div>
      </div>
    </header>

    <SplitPane class="workspace">
      <template #left>
        <FolderTree
          :root-folders="rootFolders"
          :selected-folder-id="selectedFolderId"
          :expanded="expanded"
          :children-map="childrenMap"
          :loading-map="loadingMap"
          :error-map="errorMap"
          :loading="rootLoading"
          :error="rootError"
          @select="handleSelectFolder"
          @toggle-expand="handleToggleExpand"
        />
      </template>

      <template #right>
        <RightPanelList
          :selected-folder="rightPanelState.selectedFolder"
          :breadcrumb="breadcrumbFolders"
          :entries="rightPanelState.entries"
          :pagination="rightPanelState.pagination"
          :loading="rightPanelState.loading"
          :error="rightPanelState.error"
          :search-active="searchActive"
          :search-loading="searchState.loading"
          :search-error="searchState.error"
          :search-result="searchState.result"
          @change-folders-page="changeFoldersPage"
          @change-search-page="changeSearchPage"
          @select-from-search="handleSearchResultSelect"
        />
      </template>
    </SplitPane>
  </main>
</template>
