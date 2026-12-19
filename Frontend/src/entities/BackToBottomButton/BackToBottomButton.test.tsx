import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import BackToBottomButton from './BackToBottomButton'

describe('BackToBottomButton', () => {
  it('renders an arrow button and forwards clicks', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    const { container } = render(
      <BackToBottomButton onClick={onClick} aria-label="Back to bottom" />,
    )

    const button = screen.getByRole('button', { name: 'Back to bottom' })
    expect(button).toBeInTheDocument()
    expect(container.querySelector('.lucide-arrow-down')).toBeInTheDocument()

    await user.click(button)
    expect(onClick).toHaveBeenCalledTimes(1)
  })
})
