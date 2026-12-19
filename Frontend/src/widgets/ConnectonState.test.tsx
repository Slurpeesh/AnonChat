import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { setIsConnected } from '@/app/store/slices/isConnectedSlice'
import { setIsWaiting } from '@/app/store/slices/isWaitingSlice'
import { createTestStore, renderWithProviders } from '@/test/utils'
import { ConnectionState } from './ConnectonState'

describe('ConnectionState', () => {
  it('shows disconnected and not waiting by default', () => {
    renderWithProviders(<ConnectionState />)

    expect(screen.getByText('Connected: false')).toHaveClass('bg-red-300')
    expect(screen.getByText('Waiting: false')).toHaveClass('bg-slate-300')
  })

  it('reflects connected and waiting state', () => {
    const store = createTestStore()
    store.dispatch(setIsConnected(true))
    store.dispatch(setIsWaiting(true))

    renderWithProviders(<ConnectionState />, { store })

    expect(screen.getByText('Connected: true')).toHaveClass('bg-green-400')
    expect(screen.getByText('Waiting: true')).toHaveClass('bg-yellow-300')
  })
})
