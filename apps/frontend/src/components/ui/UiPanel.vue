<template>
  <section class="ui-panel">
    <slot />
  </section>
</template>

<style scoped>
.ui-panel {
  display: flex;
  flex-direction: column;
  min-height: 0;
  background: var(--panel-bg);
}
</style>

