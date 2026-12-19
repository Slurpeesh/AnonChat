import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Button, buttonVariants } from './Button'

describe('Button', () => {
  it('renders a button with default slot and handles clicks', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Click me</Button>)

    const button = screen.getByRole('button', { name: 'Click me' })
    expect(button).toHaveAttribute('data-slot', 'button')
    expect(button).toHaveClass('bg-accent')

    await user.click(button)
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('applies variants and sizes through buttonVariants', () => {
    expect(buttonVariants({ variant: 'destructive' })).toContain('text-danger')
    expect(buttonVariants({ variant: 'ghost' })).toContain('hover:bg-foreground/30')
    expect(buttonVariants({ size: 'icon-lg' })).toContain('size-9')
  })

  it('does not fire clicks when disabled', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(
      <Button disabled onClick={onClick}>
        Disabled
      </Button>,
    )

    await user.click(screen.getByRole('button', { name: 'Disabled' }))
    expect(onClick).not.toHaveBeenCalled()
  })
})
