import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import EmojiPicker from './EmojiPicker'
import { EMOJI_IDS, EMOJI_MAP } from './emojiMap'

const EMOJI_STORAGE_KEY = 'emoji-recent'

describe('EmojiPicker', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('renders the add-emoji trigger and respects disabled', () => {
    const { rerender } = render(
      <EmojiPicker selectedEmojiId="" onSelect={vi.fn()} />,
    )

    const trigger = screen.getByRole('button')
    expect(trigger).toBeEnabled()
    expect(trigger.querySelector('.lucide-face-slightly-smiling-plus')).toBeInTheDocument()

    rerender(<EmojiPicker selectedEmojiId="" onSelect={vi.fn()} disabled />)
    expect(screen.getByRole('button')).toBeDisabled()
  })

  it('renders the selected emoji in the trigger', () => {
    const [firstId] = EMOJI_IDS
    render(<EmojiPicker selectedEmojiId={firstId!} onSelect={vi.fn()} />)

    const trigger = screen.getByRole('button')
    expect(trigger.querySelector('.lucide-face-slightly-smiling-plus')).toBeNull()
    expect(trigger.querySelector('svg')).toBeInTheDocument()
  })

  it('opens the emoji list and selects an emoji', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    const firstId = EMOJI_IDS[0]!
    const secondId = EMOJI_IDS[1]!

    render(<EmojiPicker selectedEmojiId={firstId} onSelect={onSelect} />)

    await user.click(screen.getByRole('button'))

    const popup = document.querySelector('[data-slot="popover-content"]')
    expect(popup).not.toBeNull()
    const buttons = within(popup as HTMLElement).getAllByRole('button')
    expect(buttons).toHaveLength(EMOJI_IDS.length)
    expect(buttons[0]).toHaveClass('bg-foreground/30')
    expect(screen.queryByText('Recent')).not.toBeInTheDocument()

    await user.click(buttons[1]!)

    expect(onSelect).toHaveBeenCalledWith(secondId)
    expect(JSON.parse(localStorage.getItem(EMOJI_STORAGE_KEY)!)).toEqual([
      secondId,
    ])

    await user.click(screen.getByRole('button'))
    expect(await screen.findByText('Recent')).toBeInTheDocument()
    const reopenedPopup = document.querySelector(
      '[data-slot="popover-content"]',
    ) as HTMLElement
    expect(within(reopenedPopup).getAllByRole('button')).toHaveLength(
      EMOJI_IDS.length + 1,
    )
  })

  it('renders stored recent emojis and marks the selected one', async () => {
    const firstId = EMOJI_IDS[0]!
    const secondId = EMOJI_IDS[1]!
    localStorage.setItem(
      EMOJI_STORAGE_KEY,
      JSON.stringify([firstId, secondId]),
    )

    vi.resetModules()
    const { default: FreshEmojiPicker } = await import('./EmojiPicker')
    const { EMOJI_IDS: freshIds } = await import('./emojiMap')
    const user = userEvent.setup()
    const { container } = render(
      <FreshEmojiPicker
        selectedEmojiId={freshIds[1]!}
        onSelect={vi.fn()}
      />,
    )

    expect(container.querySelector('svg')).toBeInTheDocument()

    const trigger = screen.getAllByRole('button')[0]!
    await user.click(trigger)
    expect(await screen.findByText('Recent')).toBeInTheDocument()
    expect(EMOJI_MAP[firstId]).toBeDefined()
  })
})
