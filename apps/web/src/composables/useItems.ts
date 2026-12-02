import { ref } from 'vue'
import { itemInputSchema, type Item } from '@ndi-2026/shared'
import { createItem, fetchItems } from '@/api/items'

function messageOf(err: unknown): string {
  return err instanceof Error ? err.message : 'Unexpected error'
}

export function useItems() {
  const items = ref<Item[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function load(): Promise<void> {
    loading.value = true
    try {
      items.value = await fetchItems()
      error.value = null
    } catch (err: unknown) {
      error.value = messageOf(err)
    } finally {
      loading.value = false
    }
  }

  /** Validates with the shared schema, then creates the item. Returns true on success. */
  async function add(title: string): Promise<boolean> {
    const parsed = itemInputSchema.safeParse({ title })
    if (!parsed.success) {
      error.value = parsed.error.issues[0]?.message ?? 'Invalid item'
      return false
    }
    try {
      items.value.push(await createItem(parsed.data))
      error.value = null
      return true
    } catch (err: unknown) {
      error.value = messageOf(err)
      return false
    }
  }

  return { items, loading, error, load, add }
}
