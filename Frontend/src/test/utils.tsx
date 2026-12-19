import { configureStore } from '@reduxjs/toolkit'
import { render, type RenderOptions } from '@testing-library/react'
import type { ReactElement, ReactNode } from 'react'
import { Provider } from 'react-redux'
import isConnectedReducer from '@/app/store/slices/isConnectedSlice'
import isTypingReducer from '@/app/store/slices/isTypingSlice'
import isWaitingReducer from '@/app/store/slices/isWaitingSlice'
import messageGroupsReducer from '@/app/store/slices/messageGroupsSlice'
import replyReducer from '@/app/store/slices/replySlice'
import themeReducer from '@/app/store/slices/themeSlice'

export function createTestStore() {
  return configureStore({
    reducer: {
      isConnected: isConnectedReducer,
      messageGroups: messageGroupsReducer,
      isWaiting: isWaitingReducer,
      theme: themeReducer,
      reply: replyReducer,
      isTyping: isTypingReducer,
    },
  })
}

export type TestStore = ReturnType<typeof createTestStore>

export function renderWithProviders(
  ui: ReactElement,
  options: {
    store?: TestStore
    renderOptions?: Omit<RenderOptions, 'wrapper'>
  } = {},
) {
  const store = options.store ?? createTestStore()

  function Wrapper({ children }: { children: ReactNode }) {
    return <Provider store={store}>{children}</Provider>
  }

  return {
    store,
    ...render(ui, {
      wrapper: Wrapper,
      ...options.renderOptions,
    }),
  }
}
