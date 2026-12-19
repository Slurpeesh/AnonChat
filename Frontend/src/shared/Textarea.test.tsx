import { createRef } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Textarea } from './Textarea'

describe('Textarea', () => {
  it('renders a textarea, forwards ref and calls onChange', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const ref = createRef<HTMLTextAreaElement>()

    render(
      <Textarea
        ref={ref}
        aria-label="Message"
        placeholder="Type here"
        onChange={onChange}
      />,
    )

    const textarea = screen.getByRole('textbox', { name: 'Message' })
    expect(textarea).toHaveAttribute('data-slot', 'textarea')
    expect(ref.current).toBe(textarea)

    await user.type(textarea, 'hi')
    expect(onChange).toHaveBeenCalled()
    expect(textarea).toHaveValue('hi')
  })

  it('supports disabled state', () => {
    render(<Textarea aria-label="Disabled" disabled />)

    expect(screen.getByRole('textbox', { name: 'Disabled' })).toBeDisabled()
  })
})
