import type { IMessage } from '@/types'
import { INVALID_EMOJI_ID } from '@/app/lib/utils'
import { describe, expect, it } from 'vitest'
import messageGroupsReducer, {
  addMessage,
  deleteAllMessages,
  setAsRead,
  setAsReadByOther,
  setIsCopied,
  setIsHighlighted,
  setMessageEmoji,
} from './messageGroupsSlice'

function createMessage(overrides: Partial<IMessage> = {}): IMessage {
  return {
    id: 'message-1',
    value: 'hello',
    isMine: true,
    isRead: false,
    isReadByOther: false,
    isHighlighted: false,
    isCopied: false,
    reply: null,
    emojiId: INVALID_EMOJI_ID,
    ...overrides,
  }
}

function withMessages(...messages: IMessage[]) {
  let state = messageGroupsReducer(undefined, { type: '@@INIT' })
  for (const message of messages) {
    state = messageGroupsReducer(state, addMessage(message))
  }
  return state
}

describe('messageGroupsSlice', () => {
  it('starts with an empty list', () => {
    expect(messageGroupsReducer(undefined, { type: '@@INIT' })).toEqual({
      value: [],
    })
  })

  it('groups consecutive messages from the same author', () => {
    const state = withMessages(
      createMessage({ id: 'm1', isMine: true }),
      createMessage({ id: 'm2', isMine: true }),
      createMessage({ id: 'm3', isMine: false }),
      createMessage({ id: 'm4', isMine: true }),
    )

    expect(state.value).toHaveLength(3)
    expect(state.value[0]).toMatchObject({
      id: 'm1',
      isMine: true,
    })
    expect(state.value[0]?.messages.map((message) => message.id)).toEqual([
      'm1',
      'm2',
    ])
    expect(state.value[1]?.messages.map((message) => message.id)).toEqual([
      'm3',
    ])
    expect(state.value[1]?.isMine).toBe(false)
    expect(state.value[2]?.messages.map((message) => message.id)).toEqual([
      'm4',
    ])
  })

  it('deletes all messages', () => {
    const state = withMessages(
      createMessage({ id: 'm1' }),
      createMessage({ id: 'm2' }),
    )

    expect(messageGroupsReducer(state, deleteAllMessages()).value).toEqual([])
  })

  it('toggles message flags and emoji', () => {
    let state = withMessages(
      createMessage({ id: 'm1' }),
      createMessage({ id: 'm2' }),
    )

    state = messageGroupsReducer(
      state,
      setIsHighlighted({ id: 'm1', state: true }),
    )
    state = messageGroupsReducer(
      state,
      setIsCopied({ id: 'm2', state: true }),
    )
    state = messageGroupsReducer(
      state,
      setMessageEmoji({ messageId: 'm1', emojiId: '1f44d' }),
    )

    expect(state.value[0]?.messages[0]).toMatchObject({
      id: 'm1',
      isHighlighted: true,
      emojiId: '1f44d',
    })
    expect(state.value[0]?.messages[1]).toMatchObject({
      id: 'm2',
      isCopied: true,
      emojiId: INVALID_EMOJI_ID,
    })
  })

  it('marks only the specified messages as read', () => {
    let state = withMessages(
      createMessage({ id: 'm1' }),
      createMessage({ id: 'm2' }),
      createMessage({ id: 'm3' }),
    )

    state = messageGroupsReducer(state, setAsRead(['m1', 'm3']))
    state = messageGroupsReducer(state, setAsReadByOther(['m2']))

    const messages = state.value[0]?.messages ?? []
    expect(messages.map((message) => [message.id, message.isRead])).toEqual([
      ['m1', true],
      ['m2', false],
      ['m3', true],
    ])
    expect(
      messages.map((message) => [message.id, message.isReadByOther]),
    ).toEqual([
      ['m1', false],
      ['m2', true],
      ['m3', false],
    ])
  })

  it('throws when updating an unknown message', () => {
    expect(() =>
      messageGroupsReducer(
        { value: [] },
        setIsHighlighted({ id: 'missing', state: true }),
      ),
    ).toThrow('Message with id missing not found')
  })
})
