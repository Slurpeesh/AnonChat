import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '@/test/utils'
import Loader from './Loader'

describe('Loader', () => {
  it('renders the spinner and status text', () => {
    const { container } = renderWithProviders(
      <Loader text="Connecting..." />,
    )

    expect(screen.getByText('Connecting...')).toBeInTheDocument()
    expect(container.querySelector('.animate-spin')).toBeInTheDocument()
  })
})
