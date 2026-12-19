import { act, fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  INVALID_EMOJI_ID,
  MESSAGE_AUTHOR_ME,
  MESSAGE_AUTHOR_OTHER,
} from '@/app/lib/utils'
import {
  addMessage,
  setMessageEmoji,
} from '@/app/store/slices/messageGroupsSlice'
import { useAppSelector } from '@/app/hooks/useActions'
import { createTestStore, renderWithProviders } from '@/test/utils'
import type { IMessage } from '@/types'
import { EMOJI_IDS } from '@/features/Emoji/emojiMap'
import ChatMessage from './ChatMessage'

const { mockSocket } = vi.hoisted(() => ({
  mockSocket: {
    emit: vi.fn(),
  },
}))

vi.mock('@/app/socket', () => ({
  socket: mockSocket,
}))

function createMessage(overrides: Partial<IMessage> = {}): IMessage {
  return {
    id: 'm1',
    value: 'hello world',
    isMine: true,
    isRead: true,
    isReadByOther: false,
    isHighlighted: false,
    isCopied: false,
    reply: null,
    emojiId: INVALID_EMOJI_ID,
    ...overrides,
  }
}

interface MessageHarnessProps {
  message: IMessage
  isLastMessage?: boolean
  isFirstInGroup?: boolean
  onMessageReply?: (id: string) => void
}

function MessageHarness({
  message,
  isLastMessage = true,
  isFirstInGroup = true,
  onMessageReply = vi.fn(),
}: MessageHarnessProps) {
  const liveMessage = useAppSelector((state) =>
    state.messageGroups.value
      .flatMap((group) => group.messages)
      .find((item) => item.id === message.id),
  )

  if (!liveMessage) return null

  return (
    <ChatMessage
      message={liveMessage}
      isLastMessage={isLastMessage}
      isFirstInGroup={isFirstInGroup}
      onMessageReply={onMessageReply}
    />
  )
}

function renderMessage(
  overrides: Partial<IMessage> = {},
  props: Omit<MessageHarnessProps, 'message'> = {},
) {
  const message = createMessage(overrides)
  const store = createTestStore()
  store.dispatch(addMessage(message))
  const onMessageReply = props.onMessageReply ?? vi.fn()
  const result = renderWithProviders(
    <MessageHarness message={message} {...props} onMessageReply={onMessageReply} />,
    { store },
  )
  return {
    ...result,
    message,
    onMessageReply,
  }
}

describe('ChatMessage', () => {
  const originalClipboard = Object.getOwnPropertyDescriptor(
    navigator,
    'clipboard',
  )

  beforeEach(() => {
    mockSocket.emit.mockClear()
  })

  afterEach(() => {
    vi.useRealTimers()
    if (originalClipboard) {
      Object.defineProperty(navigator, 'clipboard', originalClipboard)
    } else {
      delete (navigator as unknown as { clipboard?: unknown }).clipboard
    }
  })

  it('renders my message with author, secondary bubble and single check', () => {
    const { container } = renderMessage({
      isMine: true,
      isRead: true,
      isReadByOther: false,
    })

    expect(screen.getByText('hello world')).toBeInTheDocument()
    expect(screen.getByText(MESSAGE_AUTHOR_ME)).toBeInTheDocument()

    const messageEl = container.querySelector('[data-slot="message"]')
    expect(messageEl).toHaveAttribute('data-align', 'end')

    const bubble = container.querySelector('[data-slot="bubble"]')
    expect(bubble).toHaveAttribute('data-variant', 'secondary')
    expect(container.querySelector('.lucide-check')).toBeInTheDocument()
    expect(container.querySelector('.lucide-check-check')).toBeNull()
    expect(
      container.querySelector('[data-slot="bubble-reactions"]'),
    ).toBeNull()
  })

  it('shows double check when the other user read my message', () => {
    const { container } = renderMessage({
      isMine: true,
      isRead: true,
      isReadByOther: true,
    })

    expect(container.querySelector('.lucide-check-check')).toBeInTheDocument()
    expect(container.querySelector('.lucide-check')).toBeNull()
  })

  it('renders unread or highlighted messages as alert bubbles', () => {
    const { container, rerender, store, message } = renderMessage({
      isMine: false,
      isRead: false,
    })

    expect(screen.getByText(MESSAGE_AUTHOR_OTHER)).toBeInTheDocument()
    expect(container.querySelector('[data-slot="message"]')).toHaveAttribute(
      'data-align',
      'start',
    )
    expect(container.querySelector('[data-slot="bubble"]')).toHaveAttribute(
      'data-variant',
      'alert',
    )
    expect(container.querySelector('.lucide-check')).toBeNull()
    expect(
      container.querySelector('[data-slot="bubble-reactions"]'),
    ).not.toBeNull()

    act(() => {
      store.dispatch(
        addMessage({ ...message, id: 'm2', isRead: true, isHighlighted: true }),
      )
    })

    rerender(
      <MessageHarness
        message={{ ...message, id: 'm2', isRead: true, isHighlighted: true }}
      />,
    )

    expect(container.querySelector('[data-slot="bubble"]')).toHaveAttribute(
      'data-variant',
      'alert',
    )
  })

  it('uses secondary bubble for read, non-highlighted messages', () => {
    const { container } = renderMessage({
      isMine: false,
      isRead: true,
      isHighlighted: false,
    })

    expect(container.querySelector('[data-slot="bubble"]')).toHaveAttribute(
      'data-variant',
      'secondary',
    )
  })

  it('hides the author header when not first in group', () => {
    renderMessage({}, { isFirstInGroup: false })

    expect(screen.queryByText(MESSAGE_AUTHOR_ME)).not.toBeInTheDocument()
    expect(screen.getByText('hello world')).toBeInTheDocument()
  })

  it('renders reply preview with the original author', () => {
    renderMessage({
      isMine: false,
      reply: {
        repliedMessageId: 'orig-1',
        value: 'quoted text',
        isRepliedMessageMine: true,
      },
    })

    expect(screen.getByText('quoted text')).toBeInTheDocument()
    expect(screen.getByText(`${MESSAGE_AUTHOR_ME}:`)).toBeInTheDocument()

    const replyButton = screen
      .getByText('quoted text')
      .closest('button') as HTMLButtonElement
    expect(replyButton).not.toBeNull()
  })

  it('calls onMessageReply on a short reply click and ignores drags', () => {
    const { onMessageReply } = renderMessage({
      isMine: false,
      reply: {
        repliedMessageId: 'orig-1',
        value: 'quoted text',
        isRepliedMessageMine: false,
      },
    })

    const replyButton = screen
      .getByText('quoted text')
      .closest('button') as HTMLButtonElement

    fireEvent.pointerDown(replyButton, {
      clientX: 10,
      clientY: 10,
      button: 0,
    })
    fireEvent.pointerUp(replyButton, { clientX: 40, clientY: 10, button: 0 })
    expect(onMessageReply).not.toHaveBeenCalled()

    fireEvent.pointerDown(replyButton, {
      clientX: 10,
      clientY: 10,
      button: 0,
    })
    fireEvent.pointerUp(replyButton, { clientX: 14, clientY: 12, button: 0 })
    expect(onMessageReply).toHaveBeenCalledWith('orig-1')
  })

  it('sets reply from the context menu', async () => {
    const { container, store } = renderMessage({
      isMine: true,
      value: 'reply target',
    })

    fireEvent.contextMenu(container.querySelector('[data-slot="bubble"]')!)

    const replyItem = await screen.findByText('Reply')
    fireEvent.click(replyItem)

    expect(store.getState().reply.value).toEqual({
      repliedMessageId: 'm1',
      value: 'reply target',
      isRepliedMessageMine: true,
    })
  })

  it('copies message text, marks it copied and resets after timeout', () => {
    vi.useFakeTimers()
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })
    const { container, store } = renderMessage({
      isMine: true,
      value: 'copy me',
    })

    fireEvent.contextMenu(container.querySelector('[data-slot="bubble"]')!)
    fireEvent.click(screen.getByText('Copy'))

    expect(writeText).toHaveBeenCalledWith('copy me')
    const stored = store
      .getState()
      .messageGroups.value.flatMap((group) => group.messages)[0]
    expect(stored?.isCopied).toBe(true)

    act(() => {
      vi.advanceTimersByTime(3000)
    })
    expect(
      store.getState().messageGroups.value.flatMap((group) => group.messages)[0]
        ?.isCopied,
    ).toBe(false)
  })

  it('emits applyEmoji for chosen emoji and toggles the same emoji off', async () => {
    const user = userEvent.setup()
    const secondId = EMOJI_IDS[1]!

    const { container, store, message } = renderMessage({
      isMine: false,
    })

    const trigger = container.querySelector(
      '[data-slot="bubble-reactions"] button',
    ) as HTMLButtonElement
    await user.click(trigger)

    const popup = document.querySelector(
      '[data-slot="popover-content"]',
    ) as HTMLElement
    const grid = popup.querySelector(
      '[data-radix-scroll-area-viewport]',
    ) as HTMLElement
    const buttons = within(grid).getAllByRole('button')
    await user.click(buttons[1]!)

    expect(mockSocket.emit).toHaveBeenCalledWith(
      'applyEmoji',
      message.id,
      secondId,
    )

    act(() => {
      store.dispatch(
        setMessageEmoji({ messageId: message.id, emojiId: secondId }),
      )
    })

    await user.click(trigger)
    const updatedPopup = document.querySelector(
      '[data-slot="popover-content"]',
    ) as HTMLElement
    const updatedGrid = updatedPopup.querySelector(
      '[data-radix-scroll-area-viewport]',
    ) as HTMLElement
    await user.click(within(updatedGrid).getAllByRole('button')[1]!)

    expect(mockSocket.emit).toHaveBeenLastCalledWith(
      'applyEmoji',
      message.id,
      INVALID_EMOJI_ID,
    )
  })

  it('disables the emoji picker for my messages except the applied emoji', () => {
    const { container, unmount } = renderMessage({ isMine: true })
    expect(
      container.querySelector('[data-slot="bubble-reactions"]'),
    ).toBeNull()
    unmount()

    const second = renderMessage({
      isMine: true,
      emojiId: EMOJI_IDS[0]!,
    })
    const trigger = second.container.querySelector(
      '[data-slot="bubble-reactions"] button',
    ) as HTMLButtonElement
    expect(trigger).toBeDisabled()
  })
})
