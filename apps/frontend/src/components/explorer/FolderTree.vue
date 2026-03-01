<script setup lang="ts">
import FolderNode from "@/components/explorer/FolderNode.vue";
import UiPanel from "@/components/ui/UiPanel.vue";
import type { FolderItem } from "@/types/api";

defineProps<{
  rootFolders: FolderItem[];
  selectedFolderId: number | null;
  expanded: Set<number>;
  childrenMap: Map<number, FolderItem[]>;
  loadingMap: Map<number, boolean>;
  errorMap: Map<number, string | null>;
  loading: boolean;
  error: string | null;
}>();

const emit = defineEmits<{
  select: [folder: FolderItem];
  toggleExpand: [folder: FolderItem];
}>();
</script>

<template>
  <UiPanel class="tree-panel">
    <header class="panel-header">
      <h2>Folders</h2>
    </header>

    <div class="panel-body">
      <p v-if="loading" class="panel-note">Loading root folders...</p>
      <p v-else-if="error" class="panel-error">{{ error }}</p>
      <p v-else-if="rootFolders.length === 0" class="panel-note">No folders found.</p>

      <ul v-else class="tree-root" role="tree" aria-label="Folder structure">
        <FolderNode
          v-for="node in rootFolders"
          :key="node.id"
          :node="node"
          :depth="0"
          :selected-folder-id="selectedFolderId"
          :expanded="expanded"
          :children-map="childrenMap"
          :loading-map="loadingMap"
          :error-map="errorMap"
          @select="emit('select', $event)"
          @toggle-expand="emit('toggleExpand', $event)"
        />
      </ul>
    </div>
  </UiPanel>
</template>

<style scoped>
.tree-panel {
  display: flex;
  flex-direction: column;
  min-height: 0;
  background: var(--panel-bg);
  backdrop-filter: blur(8px);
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

.panel-body {
  min-height: 0;
  overflow: auto;
  padding: 10px;
}

.tree-root {
  margin: 0;
  padding: 0;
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
</style>
