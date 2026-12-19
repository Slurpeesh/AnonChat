import type { IReply } from '@shared/sharedTypes'
import { describe, expect, it } from 'vitest'
import isConnectedReducer, { setIsConnected } from './isConnectedSlice'
import isTypingReducer, { setIsTyping } from './isTypingSlice'
import isWaitingReducer, { setIsWaiting } from './isWaitingSlice'
import { selectLastMessage } from '@/app/store'
import { addMessage } from './messageGroupsSlice'
import replyReducer, { setReply } from './replySlice'
import themeReducer, { setTheme } from './themeSlice'
import { createTestStore } from '@/test/utils'

describe('simple slices', () => {
  it('isConnected toggles connection state', () => {
    expect(isConnectedReducer(undefined, { type: '@@INIT' }).value).toBe(false)
    expect(
      isConnectedReducer(undefined, setIsConnected(true)).value,
    ).toBe(true)
    expect(
      isConnectedReducer({ value: true }, setIsConnected(false)).value,
    ).toBe(false)
  })

  it('isWaiting toggles waiting state', () => {
    expect(isWaitingReducer(undefined, { type: '@@INIT' }).value).toBe(false)
    expect(isWaitingReducer(undefined, setIsWaiting(true)).value).toBe(true)
    expect(isWaitingReducer({ value: true }, setIsWaiting(false)).value).toBe(
      false,
    )
  })

  it('isTyping toggles typing state', () => {
    expect(isTypingReducer(undefined, { type: '@@INIT' }).value).toBe(false)
    expect(isTypingReducer(undefined, setIsTyping(true)).value).toBe(true)
    expect(isTypingReducer({ value: true }, setIsTyping(false)).value).toBe(
      false,
    )
  })

  it('reply stores and clears the current reply', () => {
    const reply: IReply = {
      repliedMessageId: 'message-1',
      value: 'quoted text',
      isRepliedMessageMine: true,
    }

    expect(replyReducer(undefined, { type: '@@INIT' }).value).toBeNull()
    expect(replyReducer(undefined, setReply(reply)).value).toEqual(reply)
    expect(replyReducer({ value: reply }, setReply(null)).value).toBeNull()
  })
})

describe('themeSlice', () => {
  it('applies the initial theme class to the document', () => {
    expect(themeReducer(undefined, { type: '@@INIT' }).value).toBe('light')
    expect(document.documentElement.classList.contains('light')).toBe(true)
  })

  it('switches state and document class when theme changes', () => {
    const darkState = themeReducer({ value: 'light' }, setTheme('dark'))
    expect(darkState.value).toBe('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(document.documentElement.classList.contains('light')).toBe(false)

    const lightState = themeReducer(darkState, setTheme('light'))
    expect(lightState.value).toBe('light')
    expect(document.documentElement.classList.contains('light')).toBe(true)
    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })
})

describe('selectLastMessage', () => {
  it('returns null when there are no message groups', () => {
    const store = createTestStore()

    expect(selectLastMessage(store.getState())).toBeNull()
  })

  it('returns the last message from the store', () => {
    const store = createTestStore()

    store.dispatch(
      addMessage({
        id: 'm1',
        value: 'first',
        isMine: true,
        isRead: true,
        isReadByOther: false,
        isHighlighted: false,
        isCopied: false,
        reply: null,
        emojiId: '',
      }),
    )
    store.dispatch(
      addMessage({
        id: 'm2',
        value: 'second',
        isMine: true,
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
