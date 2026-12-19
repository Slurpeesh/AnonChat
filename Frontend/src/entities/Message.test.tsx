import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '@/test/utils'
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageGroup,
  MessageHeader,
} from './Message'

describe('Message primitives', () => {
  it('renders a message with alignment and content slots', () => {
    const { container } = renderWithProviders(
      <Message align="end">
        <MessageContent>
          <MessageHeader>Header</MessageHeader>
          <p>Body</p>
          <MessageFooter>Footer</MessageFooter>
        </MessageContent>
      </Message>,
    )

    const message = container.querySelector('[data-slot="message"]')
    expect(message).toHaveAttribute('data-align', 'end')
    expect(message).toHaveClass('data-[align=end]:flex-row-reverse')
    expect(screen.getByText('Header')).toHaveAttribute(
      'data-slot',
      'message-header',
    )
    expect(screen.getByText('Body')).toBeInTheDocument()
    expect(screen.getByText('Footer')).toHaveAttribute(
      'data-slot',
      'message-footer',
    )
    expect(screen.getByText('Header').closest('[data-slot="message-content"]'))
      .not.toBeNull()
  })

  it('renders a message group with custom classes', () => {
    const { container } = renderWithProviders(
      <MessageGroup className="custom-group">
        <div>Child</div>
      </MessageGroup>,
    )

    const group = container.querySelector('[data-slot="message-group"]')
    expect(group).toHaveClass('flex', 'custom-group')
    expect(screen.getByText('Child')).toBeInTheDocument()
  })

  it('renders an avatar', () => {
    const { container } = renderWithProviders(
      <MessageAvatar className="custom-avatar">A</MessageAvatar>,
    )

    const avatar = container.querySelector('[data-slot="message-avatar"]')
    expect(avatar).toHaveClass('custom-avatar')
    expect(avatar).toHaveTextContent('A')
  })
})
