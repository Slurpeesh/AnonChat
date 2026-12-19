import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import PageLoadingScreen from './PageLoadingScreen'

describe('PageLoadingScreen', () => {
  it('renders the loading status with animated spinner', () => {
    const { container } = render(<PageLoadingScreen />)

    const status = screen.getByRole('status')
    expect(status).toHaveTextContent('Loading AnonChat...')
    expect(screen.getByText('Loading AnonChat...')).toBeInTheDocument()

    const spinner = container.querySelector('svg')
    expect(spinner).toHaveAttribute('aria-hidden', 'true')
    expect(spinner).toHaveClass('animate-spin')
  })
})
