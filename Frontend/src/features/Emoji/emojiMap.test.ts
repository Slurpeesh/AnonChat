import { describe, expect, it } from 'vitest'
import { EMOJI_IDS, EMOJI_MAP } from './emojiMap'

describe('emojiMap', () => {
  it('has a non-empty list of emoji ids matching the map keys', () => {
    expect(EMOJI_IDS.length).toBeGreaterThan(0)
    expect(EMOJI_IDS).toEqual(Object.keys(EMOJI_MAP))
    expect(new Set(EMOJI_IDS).size).toBe(EMOJI_IDS.length)
  })

  it('uses lowercase normalized ids and maps each id to a component', () => {
    for (const id of EMOJI_IDS) {
      expect(id).toBe(id.toLowerCase())
      expect(id).toMatch(/^[0-9a-f]+$/)
      expect(typeof EMOJI_MAP[id]).toBe('function')
    }
  })
})
