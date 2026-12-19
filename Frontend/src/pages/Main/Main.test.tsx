import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import Main from './Main'

describe('Main', () => {
  it('renders a main landmark with background and children', () => {
    const { container } = render(
      <Main className="custom-main">
        <p>Content</p>
      </Main>,
    )

    const main = screen.getByRole('main')
    expect(main).toHaveClass('flex', 'flex-col', 'custom-main')
    expect(screen.getByText('Content')).toBeInTheDocument()

    const background = container.querySelector('main > div')
    expect(background).not.toBeNull()
    expect(background).toHaveClass('absolute', 'size-full', 'bg-cover')
    expect(background?.getAttribute('style')).toContain('background-image')
  })
})
