import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { APP_TITLE, INVALID_EMOJI_ID } from '@/app/lib/utils'
import { createTestStore, renderWithProviders } from '@/test/utils'
import App from './App'

const socketMock = vi.hoisted(() => {
  const listeners = new Map<string, Set<(...args: unknown[]) => void>>()
  const socket = {
    id: 'me-socket',
    connected: false,
    connect: vi.fn(),
    disconnect: vi.fn(),
    emit: vi.fn(),
    on: vi.fn((event: string, handler: (...args: unknown[]) => void) => {
      const handlers = listeners.get(event) ?? new Set()
      handlers.add(handler)
      listeners.set(event, handlers)
    }),
    off: vi.fn((event: string, handler: (...args: unknown[]) => void) => {
      listeners.get(event)?.delete(handler)
    }),
  }

  return {
    socket,
    listeners,
    emit: (event: string, ...args: unknown[]) => {
      for (const handler of [...(listeners.get(event) ?? [])]) {
        handler(...args)
      }
    },
    clear: () => listeners.clear(),
  }
})

vi.mock('@/app/socket', () => ({
  socket: socketMock.socket,
}))

vi.mock('@/widgets/Messages/Messages', () => ({
  default: ({
    markAsReadByMe,
    className,
  }: {
    markAsReadByMe: (ids: string[]) => void
    className?: string
  }) => (
    <button
      type="button"
      className={className}
      onClick={() => markAsReadByMe(['m1', 'm2'])}
    >
      mark-as-read
    </button>
  ),
}))

vi.mock('@/widgets/Form/MessageForm', () => ({
  default: ({ className }: { className?: string }) => (
    <div data-testid="message-form" className={className} />
  ),
}))

const SERVER_EVENTS = [
  'connect',
  'disconnect',
  'waitingStatus',
  'readyStatus',
  'message',
  'otherTyping',
  'otherRead',
  'emojiApplied',
]

function renderApp() {
  const store = createTestStore()
  return renderWithProviders(<App />, { store })
}

function getMessages(store: ReturnType<typeof createTestStore>) {
  return store
    .getState()
    .messageGroups.value.flatMap((group) => group.messages)
}

describe('App', () => {
  beforeEach(() => {
    socketMock.clear()
    socketMock.socket.connect.mockClear()
    socketMock.socket.disconnect.mockClear()
    socketMock.socket.emit.mockClear()
    socketMock.socket.on.mockClear()
    socketMock.socket.off.mockClear()
    document.title = APP_TITLE
    localStorage.clear()
  })

  afterEach(() => {
    socketMock.clear()
    vi.useRealTimers()
  })

  it('connects the socket on mount, registers handlers and cleans up on unmount', () => {
    const { unmount } = renderApp()

    expect(socketMock.socket.connect).toHaveBeenCalledTimes(1)
    for (const event of SERVER_EVENTS) {
      expect(socketMock.socket.on).toHaveBeenCalledWith(
        event,
        expect.any(Function),
      )
      expect(socketMock.listeners.get(event)?.size).toBe(1)
    }
    expect(screen.getByTestId('message-form')).toBeInTheDocument()

    unmount()

    for (const event of SERVER_EVENTS) {
      expect(socketMock.socket.off).toHaveBeenCalledWith(
        event,
        expect.any(Function),
      )
      expect(socketMock.listeners.get(event)?.size).toBe(0)
    }
    expect(socketMock.socket.disconnect).not.toHaveBeenCalled()
  })

  it('updates connection and waiting states from socket events', () => {
    const { store } = renderApp()

    expect(store.getState().isConnected.value).toBe(false)
    expect(store.getState().isWaiting.value).toBe(false)
    expect(screen.getByText('Connecting...')).toBeInTheDocument()
    expect(
      screen.queryByText('Waiting for chat buddy...'),
    ).not.toBeInTheDocument()

    act(() => socketMock.emit('connect'))

    expect(store.getState().isConnected.value).toBe(true)
    expect(store.getState().isWaiting.value).toBe(true)
    expect(screen.queryByText('Connecting...')).not.toBeInTheDocument()
    expect(
      screen.getByText('Waiting for chat buddy...'),
    ).toBeInTheDocument()

    act(() => socketMock.emit('disconnect'))

    expect(store.getState().isConnected.value).toBe(false)
    expect(store.getState().isWaiting.value).toBe(false)
    expect(screen.getByText('Connecting...')).toBeInTheDocument()
    expect(
      screen.queryByText('Waiting for chat buddy...'),
    ).not.toBeInTheDocument()
  })

  it('clears messages and waiting state on waitingStatus and readyStatus', () => {
    const { store } = renderApp()

    act(() => {
      socketMock.emit('message', 'm1', 'hello', 'other-socket', null)
    })
    expect(getMessages(store)).toHaveLength(1)

    act(() => socketMock.emit('waitingStatus'))

    expect(getMessages(store)).toHaveLength(0)
    expect(store.getState().isWaiting.value).toBe(true)

    act(() => {
      socketMock.emit('message', 'm2', 'hello again', 'other-socket', null)
    })
    expect(getMessages(store)).toHaveLength(1)

    act(() => socketMock.emit('readyStatus'))

    expect(getMessages(store)).toHaveLength(0)
    expect(store.getState().isWaiting.value).toBe(false)
  })

  it('adds messages and derives ownership and read state', () => {
    const { store } = renderApp()

    act(() => {
      socketMock.emit('message', 'm1', 'mine', 'me-socket', null)
    })

    expect(getMessages(store)).toEqual([
      {
        id: 'm1',
        value: 'mine',
        isMine: true,
        isRead: true,
        isReadByOther: false,
        isHighlighted: false,
        isCopied: false,
        reply: null,
        emojiId: INVALID_EMOJI_ID,
      },
    ])

    act(() => {
      socketMock.emit('message', 'm2', 'reply', 'other-socket', {
        repliedMessageId: 'm1',
        value: 'mine',
        isRepliedMessageMine: false,
      })
    })

    expect(getMessages(store)[1]).toMatchObject({
      id: 'm2',
      value: 'reply',
      isMine: false,
      isRead: false,
      isReadByOther: true,
      isHighlighted: false,
      isCopied: false,
      emojiId: INVALID_EMOJI_ID,
      reply: {
        repliedMessageId: 'm1',
        value: 'mine',
        isRepliedMessageMine: true,
      },
    })
  })

  it('ignores server messages with an invalid reply payload', () => {
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {})
    const { store } = renderApp()

    act(() => {
      socketMock.emit('message', 'bad', 'text', 'other-socket', {
        repliedMessageId: 123,
      })
    })

    expect(getMessages(store)).toHaveLength(0)
    expect(consoleError).toHaveBeenCalledWith(
      'Invalid reply from server:',
      expect.any(Array),
    )
    consoleError.mockRestore()
  })

  it('handles typing, read and emoji events', () => {
    const { store } = renderApp()

    act(() => {
      socketMock.emit('message', 'm1', 'first', 'other-socket', null)
      socketMock.emit('message', 'm2', 'second', 'other-socket', null)
      socketMock.emit('message', 'm3', 'third', 'me-socket', null)
      socketMock.emit('message', 'm4', 'fourth', 'me-socket', null)
    })

    act(() => socketMock.emit('otherTyping', true))
    expect(store.getState().isTyping.value).toBe(true)

    act(() => socketMock.emit('otherTyping', false))
    expect(store.getState().isTyping.value).toBe(false)

    expect(
      getMessages(store).find((message) => message.id === 'm3')?.isReadByOther,
    ).toBe(false)

    act(() => socketMock.emit('otherRead', ['m3']))
    const messages = getMessages(store)
    expect(messages.find((message) => message.id === 'm3')?.isReadByOther).toBe(
      true,
    )
    expect(messages.find((message) => message.id === 'm4')?.isReadByOther).toBe(
      false,
    )

    act(() => socketMock.emit('emojiApplied', 'm2', '1f44d'))
    expect(getMessages(store).find((message) => message.id === 'm2')?.emojiId).toBe(
      '1f44d',
    )
  })

  it('marks messages as read and emits messageRead when Messages requests it', async () => {
    const user = userEvent.setup()
    const { store } = renderApp()

    act(() => {
      socketMock.emit('message', 'm1', 'first', 'other-socket', null)
      socketMock.emit('message', 'm2', 'second', 'other-socket', null)
    })
    expect(getMessages(store).every((message) => !message.isRead)).toBe(true)

    await user.click(screen.getByRole('button', { name: 'mark-as-read' }))

    expect(socketMock.socket.emit).toHaveBeenCalledWith('messageRead', [
      'm1',
      'm2',
    ])
    expect(getMessages(store).every((message) => message.isRead)).toBe(true)
  })

  it('blinks the document title for hidden-tab messages and resets on visibility', () => {
    vi.useFakeTimers()
    let hidden = true
    const hiddenSpy = vi
      .spyOn(document, 'hidden', 'get')
      .mockImplementation(() => hidden)
    const { unmount } = renderApp()

    act(() => {
      socketMock.emit('message', 'm1', 'ping', 'other-socket', null)
    })

    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(document.title).toBe('New messages')

    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(document.title).toBe(APP_TITLE)

    hidden = false
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'))
    })
    expect(document.title).toBe(APP_TITLE)

    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(document.title).toBe(APP_TITLE)

    hidden = true
    document.title = APP_TITLE
    act(() => {
      socketMock.emit('message', 'm2', 'ping again', 'other-socket', null)
      vi.advanceTimersByTime(1000)
    })
    expect(document.title).toBe('New messages')

    unmount()
    document.title = APP_TITLE
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(document.title).toBe(APP_TITLE)

    hiddenSpy.mockRestore()
    vi.useRealTimers()
  })
})
