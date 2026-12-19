import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import Footer from './Footer'

describe('Footer', () => {
  it('renders a link to the GitHub repository', () => {
    const { container } = render(<Footer />)

    const link = screen.getByRole('link', { name: 'Visit GitHub of author' })
    expect(link).toHaveAttribute('href', 'https://github.com/Slurpeesh/AnonChat')
    expect(link).toHaveAttribute('target', '_blank')
    expect(container.querySelector('footer svg')).toBeInTheDocument()
  })
})
