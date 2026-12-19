import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { EMOJI_IDS } from './emojiMap'
import EmojiSelectButton from './EmojiSelectButton'

describe('EmojiSelectButton', () => {
  it('renders the emoji and calls onSelect on click', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    const emojiId = EMOJI_IDS[0]!

    render(
      <EmojiSelectButton
        emojiId={emojiId}
        isSelected={false}
        onSelect={onSelect}
      />,
    )

    const button = screen.getByRole('button')
    expect(button.querySelector('svg')).toBeInTheDocument()

    await user.click(button)
    expect(onSelect).toHaveBeenCalledWith(emojiId)
  })
})
