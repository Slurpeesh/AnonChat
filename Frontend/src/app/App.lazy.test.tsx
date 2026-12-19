import { render, screen } from '@testing-library/react'
import { Suspense } from 'react'
import { describe, expect, it, vi } from 'vitest'
import AppLazy from './App.lazy'

vi.mock('./App', () => ({
  default: () => <div>Lazy app loaded</div>,
}))

describe('App.lazy', () => {
  it('lazily loads the App component inside Suspense', async () => {
    render(
      <Suspense fallback={<div>Loading...</div>}>
        <AppLazy />
      </Suspense>,
    )

    expect(await screen.findByText('Lazy app loaded')).toBeInTheDocument()
  })
})
