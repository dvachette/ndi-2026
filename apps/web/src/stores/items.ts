import { defineStore } from 'pinia'
import { useItems } from '@/composables/useItems'

// Setup store: the items state is shared by every component using it
export const useItemsStore = defineStore('items', () => useItems())
