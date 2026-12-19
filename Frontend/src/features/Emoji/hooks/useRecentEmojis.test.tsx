import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { EMOJI_IDS } from '@/features/Emoji/emojiMap'

const VALID_IDS = EMOJI_IDS.slice(0, 8)
const STORAGE_KEY = 'emoji-recent'

describe('useRecentEmojis', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.resetModules()
  })

  it('starts empty when storage has no recent emojis', async () => {
    const { useRecentEmojis } = await import('./useRecentEmojis')
    const { result } = renderHook(() => useRecentEmojis())

    expect(result.current.recent).toEqual([])
  })

  it('adds emojis newest first and deduplicates them', async () => {
    const { useRecentEmojis } = await import('./useRecentEmojis')
    const { result } = renderHook(() => useRecentEmojis())
    const first = VALID_IDS[0]!
    const second = VALID_IDS[1]!

    act(() => result.current.addRecent(first))
    act(() => result.current.addRecent(second))
    act(() => result.current.addRecent(first))

    expect(result.current.recent).toEqual([first, second])
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!)).toEqual([
      first,
      second,
    ])
  })

  it('keeps at most six recent emojis', async () => {
    const { useRecentEmojis } = await import('./useRecentEmojis')
    const { result } = renderHook(() => useRecentEmojis())
    const ids = VALID_IDS.slice(0, 7)

    for (const id of ids) {
      act(() => result.current.addRecent(id))
    }

    expect(result.current.recent).toHaveLength(6)
    expect(result.current.recent).toEqual(ids.slice(1).reverse())
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!)).toHaveLength(6)
  })

  it('loads valid stored emojis and filters out invalid ones', async () => {
    const first = VALID_IDS[0]!
    const second = VALID_IDS[1]!
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([first, 'not-a-real-emoji', second]),
    )

    const { useRecentEmojis } = await import('./useRecentEmojis')
    const { result } = renderHook(() => useRecentEmojis())

    expect(result.current.recent).toEqual([first, second])
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!)).toEqual([
      first,
      second,
    ])
  })

  it('throws when stored value is malformed JSON', async () => {
    localStorage.setItem(STORAGE_KEY, 'not-json')

    await expect(import('./useRecentEmojis')).rejects.toThrow()
  })

  it('returns an empty list when stored value is not an array', async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ id: VALID_IDS[0] }))

    const { useRecentEmojis } = await import('./useRecentEmojis')
    const { result } = renderHook(() => useRecentEmojis())

    expect(result.current.recent).toEqual([])
  })
})
