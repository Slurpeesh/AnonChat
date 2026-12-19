import { describe, expect, it } from 'vitest'
import { addMessage } from './slices/messageGroupsSlice'
import { selectLastMessage, store } from './index'

describe('store', () => {
  it('initializes all slices with defaults', () => {
    const state = store.getState()

    expect(state.isConnected.value).toBe(false)
    expect(state.isWaiting.value).toBe(false)
    expect(state.isTyping.value).toBe(false)
    expect(state.reply.value).toBeNull()
    expect(state.messageGroups.value).toEqual([])
  })

  it('selects the last message across groups', async () => {
    expect(selectLastMessage(store.getState())).toBeNull()

    await import('./slices/messageGroupsSlice')
    store.dispatch(
      addMessage({
        id: 'm1',
        value: 'first',
        isMine: true,
        isRead: false,
        isReadByOther: false,
        isHighlighted: false,
        isCopied: false,
        reply: null,
        emojiId: '',
      }),
    )
    expect(selectLastMessage(store.getState())?.id).toBe('m1')

    store.dispatch(
      addMessage({
        id: 'm2',
        value: 'second',
        isMine: false,
        isRead: true,
        isReadByOther: false,
        isHighlighted: false,
        isCopied: false,
        reply: null,
        emojiId: '',
      }),
    )
    expect(selectLastMessage(store.getState())?.id).toBe('m2')
  })
})
