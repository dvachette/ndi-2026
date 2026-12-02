import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createPinia } from 'pinia'
import ItemList from '@/components/ItemList.vue'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function mountList() {
  return mount(ItemList, { global: { plugins: [createPinia()] } })
}

describe('ItemList', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('renders the items returned by the API', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn<typeof fetch>()
        .mockResolvedValue(
          jsonResponse([{ id: 1, title: 'First', createdAt: '2026-01-01T00:00:00.000Z' }]),
        ),
    )
    const wrapper = mountList()
    await flushPromises()
    expect(wrapper.findAll('li').map((li) => li.text())).toEqual(['First'])
  })

  it('adds an item', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse([]))
      .mockResolvedValueOnce(
        jsonResponse({ id: 2, title: 'New', createdAt: '2026-01-01T00:00:00.000Z' }, 201),
      )
    vi.stubGlobal('fetch', fetchMock)
    const wrapper = mountList()
    await flushPromises()

    await wrapper.find('input').setValue('New')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/items',
      expect.objectContaining({ method: 'POST' }),
    )
    expect(wrapper.findAll('li').map((li) => li.text())).toEqual(['New'])
    expect(wrapper.find('input').element.value).toBe('')
  })

  it('validates the title before calling the API', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse([]))
    vi.stubGlobal('fetch', fetchMock)
    const wrapper = mountList()
    await flushPromises()

    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(wrapper.find('[role="alert"]').text()).toBe('Title is required')
  })
})
