import { fireEvent, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { ScrollArea, ScrollBar } from './ScrollArea'

describe('ScrollArea', () => {
  it('renders children and forwards viewport ref and scroll events', () => {
    const onScroll = vi.fn()
    const ref = createRef<HTMLDivElement>()

    const { container } = render(
      <ScrollArea ref={ref} className="custom-scroll" onScroll={onScroll}>
        <div>Scrollable content</div>
      </ScrollArea>,
    )

    expect(screen.getByText('Scrollable content')).toBeInTheDocument()
    const root = container.firstElementChild
    expect(root).toHaveClass('relative', 'overflow-hidden', 'custom-scroll')

    const viewport = container.querySelector<HTMLDivElement>(
      '[data-radix-scroll-area-viewport]',
    )
    expect(viewport).not.toBeNull()
    expect(ref.current).toBe(viewport)

    fireEvent.scroll(viewport!)
    expect(onScroll).toHaveBeenCalledTimes(1)
  })

  it('renders a horizontal scrollbar with orientation classes', () => {
    const { container } = render(
      <ScrollArea type="always" className="custom-scroll">
        <ScrollBar orientation="horizontal" className="custom-bar" />
      </ScrollArea>,
    )

    const scrollbar = container.querySelector(
      '[data-orientation="horizontal"]',
    )
    expect(scrollbar).not.toBeNull()
    expect(scrollbar).toHaveClass('h-2.5', 'flex-col', 'custom-bar')
  })
})
