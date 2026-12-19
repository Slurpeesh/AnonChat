import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from './Popover'

describe('Popover', () => {
  it('renders trigger and opens content on click', async () => {
    const user = userEvent.setup()
    render(
      <Popover>
        <PopoverTrigger>Open picker</PopoverTrigger>
        <PopoverContent className="custom-popover">
          <PopoverHeader>
            <PopoverTitle>Title</PopoverTitle>
            <PopoverDescription>Description</PopoverDescription>
          </PopoverHeader>
          <p>Popover body</p>
        </PopoverContent>
      </Popover>,
    )

    expect(screen.queryByText('Popover body')).not.toBeInTheDocument()

    const trigger = screen.getByRole('button', { name: 'Open picker' })
    expect(trigger).toHaveAttribute('data-slot', 'popover-trigger')

    await user.click(trigger)

    const body = await screen.findByText('Popover body')
    expect(body).toBeInTheDocument()
    expect(screen.getByText('Title')).toHaveAttribute(
      'data-slot',
      'popover-title',
    )
    expect(screen.getByText('Description')).toHaveAttribute(
      'data-slot',
      'popover-description',
    )
    expect(screen.getByText('Title').parentElement).toHaveAttribute(
      'data-slot',
      'popover-header',
    )

    const popup = document.querySelector('[data-slot="popover-content"]')
    expect(popup).toHaveClass('custom-popover')
  })

  it('calls onOpenChange when toggled', async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    render(
      <Popover onOpenChange={onOpenChange}>
        <PopoverTrigger>Toggle</PopoverTrigger>
        <PopoverContent>Content</PopoverContent>
      </Popover>,
    )

    await user.click(screen.getByRole('button', { name: 'Toggle' }))

    expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything())
  })
})
