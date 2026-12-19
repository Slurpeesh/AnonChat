import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '@/test/utils'
import ThemeButton from './ThemeButton'

describe('ThemeButton', () => {
  it('toggles theme state and document class on click', async () => {
    const user = userEvent.setup()
    const { store } = renderWithProviders(<ThemeButton />)

    const button = screen.getByRole('button', {
      name: 'Change to dark theme',
    })
    await user.click(button)

    expect(store.getState().theme.value).toBe('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(
      screen.getByRole('button', { name: 'Change to light theme' }),
    ).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'Change to light theme' }),
    )
    expect(store.getState().theme.value).toBe('light')
    expect(document.documentElement.classList.contains('light')).toBe(true)
  })
})
