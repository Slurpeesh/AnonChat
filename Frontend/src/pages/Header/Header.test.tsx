import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { createTestStore, renderWithProviders } from '@/test/utils'
import { setIsConnected } from '@/app/store/slices/isConnectedSlice'
import { setIsWaiting } from '@/app/store/slices/isWaitingSlice'
import Header from './Header'

vi.mock('@/app/socket', () => ({
  socket: {
    connected: false,
    connect: vi.fn(),
    disconnect: vi.fn(),
  },
}))

describe('Header', () => {
  it('renders the logo title and theme button', () => {
    const store = createTestStore()
    const { container } = renderWithProviders(
      <Header className="custom-header" />,
      { store },
    )

    const header = screen.getByRole('banner')
    expect(header).toHaveClass('custom-header')
    expect(screen.getByRole('heading', { name: 'AnonChat' })).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Change to dark theme' }),
    ).toBeInTheDocument()
    const logoLink = container.querySelector('header a')
    expect(logoLink).toHaveAttribute('href', '')
  })

  it('shows connection debug controls in development', () => {
    const store = createTestStore()
    store.dispatch(setIsConnected(true))
    store.dispatch(setIsWaiting(false))

    renderWithProviders(<Header />, { store })

    expect(screen.getByText('Connected: true')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Connect' })).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Disconnect' }),
    ).toBeInTheDocument()
  })
})
