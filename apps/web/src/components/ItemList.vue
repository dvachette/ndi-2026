<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useItemsStore } from '@/stores/items'

const store = useItemsStore()
const { items, loading, error } = storeToRefs(store)
const title = ref('')

async function submit(): Promise<void> {
  if (await store.add(title.value)) title.value = ''
}

onMounted(store.load)
</script>

<template>
  <section class="items">
    <form @submit.prevent="submit">
      <input v-model="title" placeholder="New item" aria-label="New item" maxlength="200" />
      <button type="submit">Add</button>
    </form>
    <p v-if="error" role="alert" class="error">{{ error }}</p>
    <p v-if="loading">Loading…</p>
    <ul v-else>
      <li v-for="item in items" :key="item.id">{{ item.title }}</li>
    </ul>
  </section>
</template>

<style scoped>
.items {
  max-width: 32rem;
}
form {
  display: flex;
  gap: 0.5rem;
}
input {
  flex: 1;
}
.error {
  color: #b00020;
}
</style>
