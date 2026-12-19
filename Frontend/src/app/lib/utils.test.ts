import { describe, expect, it } from 'vitest'
import { cn, MESSAGE_AUTHOR_DIVIDER, MESSAGE_AUTHOR_ME } from './utils'

describe('cn', () => {
  it('joins truthy class names', () => {
    expect(cn('flex', 'items-center')).toBe('flex items-center')
  })

  it('supports objects, arrays and falsy values', () => {
    expect(cn('base', { active: true, hidden: false }, ['extra', null])).toBe(
      'base active extra',
    )
  })

  it('merges conflicting Tailwind classes', () => {
    expect(cn('p-2 text-sm', 'p-4')).toBe('text-sm p-4')
  })
})

describe('constants', () => {
  it('defines message author labels', () => {
    expect(MESSAGE_AUTHOR_ME).toBe('Me')
    expect(MESSAGE_AUTHOR_DIVIDER).toBe(':\u00A0')
  })
})
