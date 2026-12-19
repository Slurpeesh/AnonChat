import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import MotionSendHorizontal from './MotionSendHorizontal'

describe('MotionSendHorizontal', () => {
  it('renders an svg icon with forwarded props', () => {
    const { container } = render(
      <MotionSendHorizontal className="custom-send" data-testid="send-icon" />,
    )

    const svg = container.querySelector('svg')
    expect(svg).not.toBeNull()
    expect(svg).toHaveClass('custom-send')
    expect(svg).toHaveAttribute('data-testid', 'send-icon')
  })
})
