<script setup lang="ts">
// Placeholder – sẽ hoàn thiện ở Giai đoạn 2
defineProps<{ id: string }>()
</script>

<template>
  <section class="placeholder">
    <h1>Trình chỉnh sửa</h1>
    <p>Đang xây dựng (Giai đoạn 2).</p>
  </section>
</template>

<style scoped>
.placeholder {
  max-width: 720px;
  margin: var(--space-8) auto;
  padding: 0 var(--space-5);
  color: var(--text-muted);
}
.placeholder h1 {
  color: var(--text);
  margin-bottom: var(--space-2);
}
</style>
