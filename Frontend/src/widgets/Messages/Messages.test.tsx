import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { INVALID_EMOJI_ID } from '@/app/lib/utils'
import { addMessage } from '@/app/store/slices/messageGroupsSlice'
import { setIsTyping } from '@/app/store/slices/isTypingSlice'
import { createTestStore, renderWithProviders } from '@/test/utils'
import type { IMessage } from '@/types'
import Messages from './Messages'

vi.mock('./ChatMessage', () => ({
  default: ({
    message,
    isLastMessage,
    isFirstInGroup,
    onMessageReply,
  }: {
    message: IMessage
    isLastMessage: boolean
    isFirstInGroup: boolean
    onMessageReply: (id: string) => void
  }) => (
    <div
      id={`message-${message.id}`}
      data-message-id={message.id}
      data-testid={`chat-message-${message.id}`}
      data-is-last={String(isLastMessage)}
      data-first-in-group={String(isFirstInGroup)}
    >
      <span>{message.value}</span>
      <button type="button" onClick={() => onMessageReply(message.id)}>
        reply-{message.id}
      </button>
    </div>
  ),
}))

function createMessage(overrides: Partial<IMessage> = {}): IMessage {
  return {
    id: 'm1',
    value: 'hello world',
    isMine: false,
    isRead: false,
    isReadByOther: false,
    isHighlighted: false,
    isCopied: false,
    reply: null,
    emojiId: INVALID_EMOJI_ID,
    ...overrides,
  }
}

interface ObserverRecord {
  callback: IntersectionObserverCallback
  observed: Element[]
  disconnected: boolean
}

const BaseIntersectionObserver = globalThis.IntersectionObserver
const BaseAudio = globalThis.Audio
let observers: ObserverRecord[] = []
let audioInstances: TestAudio[] = []

class TestIntersectionObserver implements IntersectionObserver {
  readonly root = null
  readonly rootMargin = ''
  readonly scrollMargin = ''
  readonly thresholds = []
  private readonly record: ObserverRecord

  constructor(callback: IntersectionObserverCallback) {
    this.record = { callback, observed: [], disconnected: false }
    observers.push(this.record)
  }

  observe(target: Element) {
    this.record.observed.push(target)
  }

  unobserve(target: Element) {
    this.record.observed = this.record.observed.filter((el) => el !== target)
  }

  disconnect() {
    this.record.disconnected = true
  }

  takeRecords(): IntersectionObserverEntry[] {
    return []
  }
}

class TestAudio {
  currentTime = 0
  pause = vi.fn()
  play = vi.fn().mockResolvedValue(undefined)

  constructor(public readonly src: string) {
    audioInstances.push(this)
  }
}

beforeEach(() => {
  observers = []
  audioInstances = []
  globalThis.IntersectionObserver =
    TestIntersectionObserver as unknown as typeof IntersectionObserver
  globalThis.Audio = TestAudio as unknown as typeof Audio
})

afterEach(() => {
  globalThis.IntersectionObserver = BaseIntersectionObserver
  globalThis.Audio = BaseAudio
  vi.useRealTimers()
})

function renderMessages(
  messages: IMessage[],
  options: { markAsReadByMe?: (ids: string[]) => void } = {},
) {
  const store = createTestStore()
  for (const message of messages) store.dispatch(addMessage(message))
  const markAsReadByMe = options.markAsReadByMe ?? vi.fn()
  const result = renderWithProviders(
    <Messages markAsReadByMe={markAsReadByMe} className="custom-messages" />,
    { store },
  )
  return { ...result, markAsReadByMe }
}

function setViewportMetrics(
  viewport: Element,
  values: { scrollHeight: number; clientHeight: number; scrollTop: number },
) {
  Object.defineProperty(viewport, 'scrollHeight', {
    configurable: true,
    value: values.scrollHeight,
  })
  Object.defineProperty(viewport, 'clientHeight', {
    configurable: true,
    value: values.clientHeight,
  })
  Object.defineProperty(viewport, 'scrollTop', {
    configurable: true,
    writable: true,
    value: values.scrollTop,
  })
}

describe('Messages', () => {
  it('renders message groups and typing indicator', () => {
    const { container, store } = renderMessages([
      createMessage({ id: 'm1', value: 'first', isMine: true, isRead: true }),
      createMessage({ id: 'm2', value: 'second', isMine: false }),
      createMessage({ id: 'm3', value: 'third', isMine: true, isRead: true }),
    ])

    expect(screen.getByText('first')).toBeInTheDocument()
    expect(screen.getByText('second')).toBeInTheDocument()
    expect(screen.getByText('third')).toBeInTheDocument()
    expect(container.querySelectorAll('[data-slot="message-group"]')).toHaveLength(3)
    expect(screen.getByTestId('chat-message-m1')).toHaveAttribute(
      'data-is-last',
      'false',
    )
    expect(screen.getByTestId('chat-message-m3')).toHaveAttribute(
      'data-is-last',
      'true',
    )
    expect(screen.getByTestId('chat-message-m1')).toHaveAttribute(
      'data-first-in-group',
      'true',
    )

    expect(screen.queryByText('Stranger typing')).not.toBeInTheDocument()

    act(() => {
      store.dispatch(setIsTyping(true))
    })
    expect(screen.getByText('Stranger typing')).toBeInTheDocument()

    act(() => {
      store.dispatch(setIsTyping(false))
    })
    expect(screen.queryByText('Stranger typing')).not.toBeInTheDocument()
  })

  it('marks unread messages up to the last visible one as read', () => {
    const { container, markAsReadByMe } = renderMessages([
      createMessage({ id: 'm1', value: 'one', isRead: false }),
      createMessage({ id: 'm2', value: 'two', isRead: true }),
      createMessage({ id: 'm3', value: 'three', isRead: false }),
    ])

    expect(observers[0]?.observed).toHaveLength(3)
    const m3 = container.querySelector('#message-m3')!

    act(() => {
      observers[0]!.callback(
        [
          {
            target: m3,
            isIntersecting: true,
            intersectionRatio: 1,
          } as IntersectionObserverEntry,
        ],
        {} as IntersectionObserver,
      )
    })

    expect(markAsReadByMe).toHaveBeenCalledWith(['m1', 'm3'])
  })

  it('does not mark messages as read when the tab is hidden', () => {
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    const { container, markAsReadByMe } = renderMessages([
      createMessage({ id: 'm1', value: 'one', isRead: false }),
    ])

    act(() => {
      observers[0]!.callback(
        [
          {
            target: container.querySelector('#message-m1')!,
            isIntersecting: true,
            intersectionRatio: 1,
          } as IntersectionObserverEntry,
        ],
        {} as IntersectionObserver,
      )
    })

    expect(markAsReadByMe).not.toHaveBeenCalled()
    hidden.mockRestore()
  })

  it('recalculates visible unread messages on tab visibility change', () => {
    const { container, markAsReadByMe } = renderMessages([
      createMessage({ id: 'm1', value: 'one', isRead: false }),
      createMessage({ id: 'm2', value: 'two', isRead: false }),
    ])

    const viewport = container.querySelector(
      '[data-radix-scroll-area-viewport]',
    )!
    const m1 = container.querySelector('#message-m1')!
    const m2 = container.querySelector('#message-m2')!

    const rect = (top: number, bottom: number) => ({
      top,
      bottom,
      height: bottom - top,
      left: 0,
      right: 100,
      width: 100,
      x: 0,
      y: top,
      toJSON: () => ({}),
    })

    viewport.getBoundingClientRect = vi.fn(() =>
      rect(0, 100),
    ) as unknown as typeof viewport.getBoundingClientRect
    m1.getBoundingClientRect = vi.fn(() =>
      rect(-40, 60),
    ) as unknown as typeof m1.getBoundingClientRect
    m2.getBoundingClientRect = vi.fn(() =>
      rect(100, 200),
    ) as unknown as typeof m2.getBoundingClientRect

    act(() => {
      document.dispatchEvent(new Event('visibilitychange'))
    })

    expect(markAsReadByMe).toHaveBeenCalledWith(['m1'])
  })

  it('shows back-to-bottom button when scrolled away and scrolls down on click', async () => {
    const { container } = renderMessages([
      createMessage({ id: 'm1', value: 'one', isRead: true }),
    ])

    const viewport = container.querySelector(
      '[data-radix-scroll-area-viewport]',
    )!
    setViewportMetrics(viewport, {
      scrollHeight: 1000,
      clientHeight: 100,
      scrollTop: 0,
    })

    expect(container.querySelector('button.absolute')).toBeNull()

    fireEvent.scroll(viewport)
    const backButton = await waitFor(() => {
      const button = container.querySelector('button.absolute')
      expect(button).not.toBeNull()
      return button as HTMLButtonElement
    })

    fireEvent.click(backButton)
    expect(viewport.scrollTop).toBe(1000)

    viewport.scrollTop = 950
    fireEvent.scroll(viewport)
    await waitFor(() => {
      expect(container.querySelector('button.absolute')).toBeNull()
    })
  })

  it('plays a sound for an incoming message when not at the bottom and scrolls for own messages', () => {
    const { container, store } = renderMessages([
      createMessage({ id: 'm1', value: 'one', isMine: true, isRead: true }),
    ])

    const viewport = container.querySelector(
      '[data-radix-scroll-area-viewport]',
    )!
    setViewportMetrics(viewport, {
      scrollHeight: 1000,
      clientHeight: 100,
      scrollTop: 0,
    })
    fireEvent.scroll(viewport)

    expect(audioInstances).toHaveLength(1)
    const audio = audioInstances[0]!

    act(() => {
      store.dispatch(
        addMessage(createMessage({ id: 'm2', value: 'incoming', isMine: false })),
      )
    })

    expect(audio.pause).toHaveBeenCalled()
    expect(audio.currentTime).toBe(0)
    expect(audio.play).toHaveBeenCalledTimes(1)
    expect(viewport.scrollTop).toBe(0)

    audio.play.mockClear()
    act(() => {
      store.dispatch(
        addMessage(createMessage({ id: 'm3', value: 'outgoing', isMine: true })),
      )
    })

    expect(viewport.scrollTop).toBe(1000)
    expect(audio.play).not.toHaveBeenCalled()
  })

  it('plays a sound for an incoming message while the tab is hidden', () => {
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)

    renderMessages([
      createMessage({ id: 'm1', value: 'incoming', isMine: false }),
    ])

    expect(audioInstances[0]?.play).toHaveBeenCalledTimes(1)
    hidden.mockRestore()
  })

  it('highlights a replied message and resets highlight after timeout', () => {
    vi.useFakeTimers()
    const scrollIntoView = vi.fn()
    Element.prototype.scrollIntoView = scrollIntoView

    const { store } = renderMessages([
      createMessage({ id: 'm1', value: 'one' }),
      createMessage({ id: 'm2', value: 'two' }),
    ])

    fireEvent.click(screen.getByText('reply-m2'))

    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth' })
    const getMessage = (id: string) =>
      store
        .getState()
        .messageGroups.value.flatMap((group) => group.messages)
        .find((message) => message.id === id)

    expect(getMessage('m2')?.isHighlighted).toBe(true)

    act(() => {
      vi.advanceTimersByTime(3000)
    })
    expect(getMessage('m2')?.isHighlighted).toBe(false)
  })

  it('unsubscribes observer and removes DOM listeners on unmount', () => {
    const { unmount } = renderMessages([
      createMessage({ id: 'm1', value: 'one' }),
    ])

    const removeSpy = vi.spyOn(document, 'removeEventListener')
    unmount()

    expect(observers[0]?.disconnected).toBe(true)
    expect(removeSpy).toHaveBeenCalledWith(
      'visibilitychange',
      expect.any(Function),
    )
    removeSpy.mockRestore()
  })
})
