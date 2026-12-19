import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Bubble, BubbleContent, BubbleGroup, BubbleReactions } from './Bubble'

describe('Bubble', () => {
  it('renders bubble metadata and variant/align classes', () => {
    const { container } = render(
      <Bubble variant="secondary" align="end" className="custom-bubble">
        <BubbleContent>Message text</BubbleContent>
      </Bubble>,
    )

    const bubble = container.querySelector('[data-slot="bubble"]')
    expect(bubble).toHaveAttribute('data-variant', 'secondary')
    expect(bubble).toHaveAttribute('data-align', 'end')
    expect(bubble).toHaveClass('custom-bubble')
    expect(
      container.querySelector('[data-slot="bubble-content"]'),
    ).toHaveTextContent('Message text')
  })

  it('supports the alert variant and group layout', () => {
    const { container } = render(
      <BubbleGroup className="custom-group">
        <Bubble variant="alert">
          <BubbleContent>Alert</BubbleContent>
        </Bubble>
      </BubbleGroup>,
    )

    expect(container.querySelector('[data-slot="bubble-group"]')).toHaveClass(
      'custom-group',
    )
    expect(container.querySelector('[data-slot="bubble"]')).toHaveAttribute(
      'data-variant',
      'alert',
    )
  })

  it('renders reactions aligned to a side', () => {
    const { container } = render(
      <BubbleReactions side="top" align="start" className="custom-reactions">
        <button type="button">👍</button>
      </BubbleReactions>,
    )

    const reactions = container.querySelector(
      '[data-slot="bubble-reactions"]',
    )
    expect(reactions).toHaveAttribute('data-side', 'top')
    expect(reactions).toHaveAttribute('data-align', 'start')
    expect(reactions).toHaveClass('custom-reactions')
    expect(screen.getByRole('button')).toBeInTheDocument()
  })
})
