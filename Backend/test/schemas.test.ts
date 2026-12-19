import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { ReplySchema } from '../src/shared/schemas'

describe('ReplySchema', () => {
  test('accepts null', () => {
    assert.deepEqual(ReplySchema.safeParse(null), { success: true, data: null })
  })

  test('accepts a valid reply', () => {
    const reply = {
      repliedMessageId: 'message-1',
      value: 'quoted text',
      isRepliedMessageMine: false,
    }

    assert.deepEqual(ReplySchema.safeParse(reply), {
      success: true,
      data: reply,
    })
  })

  test('rejects missing fields', () => {
    const result = ReplySchema.safeParse({ repliedMessageId: 'message-1' })
    assert.equal(result.success, false)
  })

  test('rejects fields with invalid types', () => {
    const result = ReplySchema.safeParse({
      repliedMessageId: 'message-1',
      value: 42,
      isRepliedMessageMine: 'yes',
    })
    assert.equal(result.success, false)
  })

  test('rejects unknown fields', () => {
    const result = ReplySchema.safeParse({
      repliedMessageId: 'message-1',
      value: 'quoted text',
      isRepliedMessageMine: true,
      extra: 'not allowed',
    })
    assert.equal(result.success, false)
  })
})
