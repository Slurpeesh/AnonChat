import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { setReply } from '@/app/store/slices/replySlice'
import { setIsConnected } from '@/app/store/slices/isConnectedSlice'
import { setIsWaiting } from '@/app/store/slices/isWaitingSlice'
import { createTestStore, renderWithProviders } from '@/test/utils'
import type { IReply } from '@shared/sharedTypes'
import MessageForm from './MessageForm'

const { mockSocket } = vi.hoisted(() => ({
  mockSocket: {
    emit: vi.fn(),
    on: vi.fn(),
    off: vi.fn(),
  },
}))

vi.mock('@/app/socket', () => ({
  socket: mockSocket,
}))

function renderForm(configure?: (store: ReturnType<typeof createTestStore>) => void) {
  const store = createTestStore()
  configure?.(store)
  return renderWithProviders(<MessageForm />, { store })
}

describe('MessageForm', () => {
  beforeEach(() => {
    mockSocket.emit.mockClear()
    mockSocket.on.mockClear()
    mockSocket.off.mockClear()
  })

  it('is disabled when the socket is disconnected', () => {
    renderForm()

    expect(screen.getByPlaceholderText('Write a message')).toBeDisabled()
  })

  it('is disabled while waiting for a chat buddy', () => {
    renderForm((store) => {
      store.dispatch(setIsConnected(true))
      store.dispatch(setIsWaiting(true))
    })

    expect(screen.getByPlaceholderText('Write a message')).toBeDisabled()
  })

  it('sends a trimmed message on submit and clears the field', async () => {
    const user = userEvent.setup()
    const { store } = renderForm((store) => {
      store.dispatch(setIsConnected(true))
    })
    const textarea = screen.getByPlaceholderText('Write a message')

    await user.type(textarea, '  hello world  ')
    await user.click(screen.getByRole('button', { name: 'Send message' }))

    expect(mockSocket.emit).toHaveBeenCalledWith(
      'createMessage',
      'hello world',
      null,
    )
    expect(textarea).toHaveValue('')
    expect(store.getState().reply.value).toBeNull()
  })

  it('does not send an empty or whitespace-only message', async () => {
    const user = userEvent.setup()
    renderForm((store) => {
      store.dispatch(setIsConnected(true))
    })
    const textarea = screen.getByPlaceholderText('Write a message')

    await user.type(textarea, '   {Enter}')

    expect(mockSocket.emit).not.toHaveBeenCalledWith(
      'createMessage',
      expect.anything(),
      expect.anything(),
    )
  })

  it('sends on Enter and inserts a newline on Shift+Enter', async () => {
    const user = userEvent.setup()
    renderForm((store) => {
      store.dispatch(setIsConnected(true))
    })
    const textarea = screen.getByPlaceholderText('Write a message')

    await user.type(textarea, 'first{Shift>}{Enter}{/Shift}second')
    expect(textarea).toHaveValue('first\nsecond')
    expect(mockSocket.emit).not.toHaveBeenCalledWith(
      'createMessage',
      expect.anything(),
      expect.anything(),
    )

    await user.type(textarea, '{Enter}')
    expect(mockSocket.emit).toHaveBeenCalledWith(
      'createMessage',
      'first\nsecond',
      null,
    )
  })

  it('emits typing start and stop events', async () => {
    const user = userEvent.setup()
    renderForm((store) => {
      store.dispatch(setIsConnected(true))
    })
    const textarea = screen.getByPlaceholderText('Write a message')

    await user.type(textarea, 'a')
    expect(mockSocket.emit).toHaveBeenCalledWith('typing', true)

    await user.clear(textarea)
    expect(mockSocket.emit).toHaveBeenCalledWith('typing', false)
  })

  it('shows the reply preview and cancels it', async () => {
    const user = userEvent.setup()
    const reply: IReply = {
      repliedMessageId: 'message-1',
      value: 'quoted message',
      isRepliedMessageMine: false,
    }
    const { store } = renderForm((store) => {
      store.dispatch(setIsConnected(true))
      store.dispatch(setReply(reply))
    })

    expect(screen.getByText(/quoted message/)).toBeInTheDocument()
    expect(screen.getByText(/Stranger/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Cancel reply' }))
    expect(store.getState().reply.value).toBeNull()
  })

  it('sends a message with the reply and clears the reply', async () => {
    const user = userEvent.setup()
    const reply: IReply = {
      repliedMessageId: 'message-1',
      value: 'quoted message',
      isRepliedMessageMine: true,
    }
    const { store } = renderForm((store) => {
      store.dispatch(setIsConnected(true))
      store.dispatch(setReply(reply))
    })

    await user.type(
      screen.getByPlaceholderText('Write a message'),
      'answer{Enter}',
    )

    expect(mockSocket.emit).toHaveBeenCalledWith(
      'createMessage',
      'answer',
      reply,
    )
    expect(store.getState().reply.value).toBeNull()
  })

  it('subscribes to socket disconnect events and cleans up', () => {
    const { unmount } = renderForm()
    expect(mockSocket.on).toHaveBeenCalledWith(
      'disconnect',
      expect.any(Function),
    )

    unmount()
    expect(mockSocket.off).toHaveBeenCalledWith(
      'disconnect',
      expect.any(Function),
    )
  })
})
