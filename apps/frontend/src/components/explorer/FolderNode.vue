<script setup lang="ts">
import { computed } from "vue";
import type { FolderItem } from "@/types/api";

const props = defineProps<{
  node: FolderItem;
  depth: number;
  selectedFolderId: number | null;
  expanded: Set<number>;
  childrenMap: Map<number, FolderItem[]>;
  loadingMap: Map<number, boolean>;
  errorMap: Map<number, string | null>;
}>();

const emit = defineEmits<{
  select: [folder: FolderItem];
  toggleExpand: [folder: FolderItem];
}>();

const indentPx = computed(() => props.depth * 14);
const isSelected = computed(() => props.selectedFolderId === props.node.id);
const isExpanded = computed(() => props.expanded.has(props.node.id));
const childFolders = computed(() => props.childrenMap.get(props.node.id) ?? []);
const isLoadingChildren = computed(() => props.loadingMap.get(props.node.id) === true);
const childError = computed(() => props.errorMap.get(props.node.id) ?? null);
const childrenLoaded = computed(() => props.childrenMap.has(props.node.id));

function onToggleExpand() {
  emit("toggleExpand", props.node);
}

function onSelect() {
  emit("select", props.node);
}
</script>

<template>
  <li class="tree-node">
    <div class="tree-row" :class="{ 'is-selected': isSelected }" :style="{ paddingLeft: `${indentPx}px` }">
      <button
        type="button"
        class="tree-toggle"
        :class="{ 'is-expanded': isExpanded }"
        :aria-label="isExpanded ? `Collapse ${node.name}` : `Expand ${node.name}`"
        @click.stop="onToggleExpand"
      >
        <span class="caret">></span>
      </button>

      <button type="button" class="tree-label" :class="{ 'is-selected': isSelected }" @click="onSelect">
        <span class="folder-icon" aria-hidden="true"></span>
        <span class="folder-name">{{ node.name }}</span>
      </button>
    </div>

    <div v-if="isExpanded" class="tree-subsection">
      <p v-if="childError" class="tree-error" :style="{ marginLeft: `${indentPx + 28}px` }">
        {{ childError }}
      </p>

      <div
        v-else-if="isLoadingChildren && childFolders.length === 0"
        class="tree-skeleton-wrap"
        :style="{ marginLeft: `${indentPx + 28}px` }"
      >
        <div v-for="i in 3" :key="i" class="tree-skeleton-row"></div>
      </div>

      <ul v-else-if="childFolders.length > 0" class="tree-children" role="group">
        <FolderNode
          v-for="child in childFolders"
          :key="child.id"
          :node="child"
          :depth="depth + 1"
          :selected-folder-id="selectedFolderId"
          :expanded="expanded"
          :children-map="childrenMap"
          :loading-map="loadingMap"
          :error-map="errorMap"
          @select="emit('select', $event)"
          @toggle-expand="emit('toggleExpand', $event)"
        />
      </ul>

      <p
        v-else-if="childrenLoaded && !isLoadingChildren"
        class="tree-empty"
        :style="{ marginLeft: `${indentPx + 28}px` }"
      >
        No subfolders
      </p>
    </div>
  </li>
</template>

<style scoped>
.tree-node {
  list-style: none;
}

.tree-row {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 30px;
  border-radius: 6px;
  transition: background 120ms ease;
}

.tree-row.is-selected {
  background: rgba(37, 99, 235, 0.14);
}

.tree-toggle {
  width: 20px;
  height: 20px;
  border: 0;
  background: transparent;
  color: #64748b;
  cursor: pointer;
  border-radius: 4px;
  display: grid;
  place-items: center;
}

.tree-toggle:hover {
  background: #e9eff9;
}

.caret {
  display: inline-block;
  transition: transform 120ms ease;
  font-size: 12px;
}

.tree-toggle.is-expanded .caret {
  transform: rotate(90deg);
}

.tree-label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  width: calc(100% - 26px);
  border: 0;
  background: transparent;
  text-align: left;
  border-radius: 8px;
  padding: 6px 10px 6px 6px;
  cursor: pointer;
  color: var(--text-strong);
}

.tree-label:hover {
  background: #f3f6fd;
}

.tree-label.is-selected {
  color: #1d4ed8;
  font-weight: 600;
}

.folder-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.folder-icon {
  width: 14px;
  height: 10px;
  background: linear-gradient(180deg, #f8d371 0%, #ecb846 100%);
  border: 1px solid #daa236;
  border-radius: 2px;
  position: relative;
  display: inline-block;
  flex: 0 0 auto;
}

.folder-icon::before {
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

.tree-subsection {
  margin-top: 2px;
}

.tree-children {
  margin: 0;
  padding: 0;
}

.tree-empty,
.tree-error {
  margin-top: 4px;
  margin-bottom: 6px;
  font-size: 12px;
  color: #64748b;
}

.tree-error {
  color: #b91c1c;
}

.tree-skeleton-wrap {
  display: grid;
  gap: 6px;
  margin-top: 4px;
  margin-bottom: 6px;
}

.tree-skeleton-row {
  height: 12px;
  border-radius: 999px;
  background: linear-gradient(90deg, #d9e7ec 0%, #f7fbfd 45%, #d9e7ec 100%);
  background-size: 200% 100%;
  animation: shimmer 1.1s linear infinite;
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
