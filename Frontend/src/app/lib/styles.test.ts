import { describe, expect, it } from 'vitest'
import {
  addStyleTagRemovingAllTransitions,
  removeStyleTagRemovingAllTransitions,
} from './styles'

describe('theme transition helpers', () => {
  it('adds a style tag disabling transitions and removes it', () => {
    const css = document.createElement('style')

    addStyleTagRemovingAllTransitions(css)

    expect(css.textContent).toContain('transition: none !important')
    expect(document.head.contains(css)).toBe(true)

    removeStyleTagRemovingAllTransitions(css)

    expect(document.head.contains(css)).toBe(false)
  })
})
