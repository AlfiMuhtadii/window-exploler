<script setup lang="ts">
defineProps<{
  leftMin?: string;
  leftWidth?: string;
}>();
</script>

<template>
  <section
    class="split-pane"
    :style="{
      '--left-min': leftMin ?? '280px',
      '--left-width': leftWidth ?? '36%'
    }"
  >
    <div class="split-left">
      <slot name="left" />
    </div>
    <div class="split-right">
      <slot name="right" />
    </div>
  </section>
</template>

<style scoped>
.split-pane {
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(var(--left-min), var(--left-width)) 1fr;
  gap: 10px;
}

.split-left,
.split-right {
  min-height: 0;
}

@media (max-width: 900px) {
  .split-pane {
    grid-template-columns: 1fr;
    grid-template-rows: minmax(260px, 40vh) minmax(260px, 1fr);
  }
}
</style>
