import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from './ContextMenu'

describe('ContextMenu', () => {
  it('opens on contextmenu and renders items with slots and actions', async () => {
    const onSelect = vi.fn()
    render(
      <ContextMenu>
        <ContextMenuTrigger>Right click area</ContextMenuTrigger>
        <ContextMenuContent className="custom-menu">
          <ContextMenuLabel>Actions</ContextMenuLabel>
          <ContextMenuGroup>
            <ContextMenuItem onSelect={onSelect}>Reply</ContextMenuItem>
            <ContextMenuCheckboxItem checked>Pinned</ContextMenuCheckboxItem>
            <ContextMenuRadioGroup value="a">
              <ContextMenuRadioItem value="a">Option A</ContextMenuRadioItem>
              <ContextMenuRadioItem value="b">Option B</ContextMenuRadioItem>
            </ContextMenuRadioGroup>
            <ContextMenuSub>
              <ContextMenuSubTrigger>More</ContextMenuSubTrigger>
              <ContextMenuSubContent>
                <ContextMenuItem>Sub action</ContextMenuItem>
              </ContextMenuSubContent>
            </ContextMenuSub>
            <ContextMenuSeparator />
            <ContextMenuShortcut>Ctrl+K</ContextMenuShortcut>
          </ContextMenuGroup>
        </ContextMenuContent>
      </ContextMenu>,
    )

    const trigger = screen.getByText('Right click area')
    fireEvent.contextMenu(trigger)

    expect(await screen.findByText('Reply')).toBeInTheDocument()
    expect(screen.getByText('Actions')).toBeInTheDocument()
    expect(screen.getByText('Pinned')).toBeInTheDocument()
    expect(screen.getByText('Option A')).toBeInTheDocument()
    expect(screen.getByText('More')).toBeInTheDocument()
    expect(screen.getByText('Ctrl+K')).toBeInTheDocument()

    fireEvent.click(screen.getByText('Reply'))
    expect(onSelect).toHaveBeenCalledTimes(1)
  })
})
