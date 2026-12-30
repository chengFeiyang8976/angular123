<script setup lang="ts">
defineProps<{
  eyebrow?: string
  title: string
  subtitle?: string
}>()
</script>

<template>
  <section class="data-page">
    <header class="data-page__header">
      <div>
        <p v-if="eyebrow" class="eyebrow">{{ eyebrow }}</p>
        <h1 class="data-page__title">{{ title }}</h1>
        <p v-if="subtitle" class="data-page__subtitle">{{ subtitle }}</p>
      </div>
      <div v-if="$slots.actions" class="data-page__actions">
        <slot name="actions" />
      </div>
    </header>

    <div class="data-panel">
      <div v-if="$slots.toolbar" class="data-toolbar">
        <slot name="toolbar" />
      </div>
      <slot />
    </div>
  </section>
</template>
