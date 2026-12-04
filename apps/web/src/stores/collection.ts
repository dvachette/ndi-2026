import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'

const STORAGE_KEY = 'ndi-2026:collection'

function load(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : []
  } catch {
    return []
  }
}

// The museum: invention cards found across every game, kept in localStorage
export const useCollectionStore = defineStore('collection', () => {
  const owned = ref<string[]>(load())
  const ownedSet = computed(() => new Set(owned.value))

  function add(id: string): void {
    if (!ownedSet.value.has(id)) owned.value.push(id)
  }

  function reset(): void {
    owned.value = []
  }

  watch(owned, (ids) => localStorage.setItem(STORAGE_KEY, JSON.stringify(ids)), { deep: true })

  return { owned, ownedSet, add, reset }
})
