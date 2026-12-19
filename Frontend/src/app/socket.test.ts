import { afterEach, describe, expect, it, vi } from 'vitest'

const { mockIo } = vi.hoisted(() => ({
  mockIo: vi.fn((..._args: unknown[]) => ({ id: 'mock-socket' })),
}))

vi.mock('socket.io-client', () => ({
  io: mockIo,
}))

describe('socket', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
    mockIo.mockClear()
  })

  it('creates a non-auto-connecting socket for the dev backend URL', async () => {
    vi.resetModules()
    mockIo.mockClear()

    await import('./socket')

    expect(mockIo).toHaveBeenCalledWith('http://localhost:5122', {
      autoConnect: false,
    })
  })

  it('uses VITE_BACKEND_URL in production', async () => {
    vi.resetModules()
    mockIo.mockClear()
    vi.stubEnv('PROD', true)
    vi.stubEnv('VITE_BACKEND_URL', 'https://backend.example.test')

    await import('./socket')

    expect(mockIo).toHaveBeenCalledWith('https://backend.example.test', {
      autoConnect: false,
    })
  })
})
