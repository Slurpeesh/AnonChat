import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '@/test/utils'
import { ConnectionManager } from './ConnectionManager'

const { mockSocket } = vi.hoisted(() => ({
  mockSocket: {
    connect: vi.fn(),
    disconnect: vi.fn(),
  },
}))

vi.mock('@/app/socket', () => ({
  socket: mockSocket,
}))

describe('ConnectionManager', () => {
  beforeEach(() => {
    mockSocket.connect.mockClear()
    mockSocket.disconnect.mockClear()
  })

  it('calls socket.connect when Connect is clicked', async () => {
    const user = userEvent.setup()
    renderWithProviders(<ConnectionManager />)

    await user.click(screen.getByRole('button', { name: 'Connect' }))

    expect(mockSocket.connect).toHaveBeenCalledTimes(1)
    expect(mockSocket.disconnect).not.toHaveBeenCalled()
  })

  it('calls socket.disconnect when Disconnect is clicked', async () => {
    const user = userEvent.setup()
    renderWithProviders(<ConnectionManager />)

    await user.click(screen.getByRole('button', { name: 'Disconnect' }))

    expect(mockSocket.disconnect).toHaveBeenCalledTimes(1)
    expect(mockSocket.connect).not.toHaveBeenCalled()
  })
})
