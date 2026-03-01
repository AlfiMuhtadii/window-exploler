<script setup lang="ts">
defineProps<{
  variant?: "default" | "ghost";
  size?: "sm" | "md";
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
}>();
</script>

<template>
  <button
    :type="type ?? 'button'"
    class="ui-button"
    :class="[`variant-${variant ?? 'default'}`, `size-${size ?? 'md'}`]"
    :disabled="disabled"
  >
    <slot />
  </button>
</template>

<style scoped>
.ui-button {
  border: 1px solid var(--border-color);
  border-radius: 7px;
  background: #f7faff;
  color: #1e3a8a;
  cursor: pointer;
  font-weight: 600;
  transition: background 120ms ease, border-color 120ms ease;
}

.ui-button.size-sm {
  padding: 5px 10px;
  font-size: 12px;
}

.ui-button.size-md {
  padding: 7px 10px;
  font-size: 13px;
}

.ui-button.variant-ghost {
  background: #ffffff;
  color: var(--text-strong);
}

.ui-button:hover:not(:disabled) {
  background: #ecf3ff;
  border-color: #c9d8ee;
}

.ui-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.ui-button:focus {
  outline: none;
  box-shadow: var(--shadow-focus);
}
</style>
