import { IMessage, IMessageGroup } from '@/types'
import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import { IStateController } from './types/types'

export interface IMessageGroupsSlice {
  value: Array<IMessageGroup>
}

const initialState: IMessageGroupsSlice = {
  value: [],
}

function findMessageById(
  messageGroups: IMessageGroup[],
  id: string,
): IMessage | null {
  for (const messageGroup of messageGroups) {
    const message = messageGroup.messages.find((msg) => msg.id === id)
    if (message) return message
  }
  return null
}

function updateMessage(
  messageGroups: IMessageGroup[],
  id: string,
  update: (message: IMessage) => void,
) {
  const message = findMessageById(messageGroups, id)

  if (message === null) {
    throw new Error(`Message with id ${id} not found`)
  }

  update(message)
}

function updateMessagesById(
  messageGroups: IMessageGroup[],
  ids: string[],
  update: (message: IMessage) => void,
) {
  const idsSet = new Set(ids)

  for (const group of messageGroups) {
    for (const message of group.messages) {
      if (idsSet.has(message.id)) update(message)
    }
  }
}

export const messageGroupsSlice = createSlice({
  name: 'messageGroups',
  initialState,
  reducers: {
    addMessage: (state, action: PayloadAction<IMessage>) => {
      const message = action.payload
      const messageGroupsValue = state.value
      const lastGroup = messageGroupsValue[messageGroupsValue.length - 1]

      if (lastGroup && lastGroup.isMine === message.isMine) {
        lastGroup.messages.push(message)
      } else {
        messageGroupsValue.push({
          id: message.id,
          isMine: message.isMine,
          messages: [message],
        })
      }
    },
    deleteAllMessages: (state) => {
      state.value = []
    },
    setIsHighlighted: (state, action: PayloadAction<IStateController>) => {
      updateMessage(state.value, action.payload.id, (message) => {
        message.isHighlighted = action.payload.state
      })
    },
    setAsRead: (state, action: PayloadAction<string[]>) => {
      updateMessagesById(state.value, action.payload, (message) => {
        message.isRead = true
      })
    },
    setAsReadByOther: (state, action: PayloadAction<string[]>) => {
      updateMessagesById(state.value, action.payload, (message) => {
        message.isReadByOther = true
      })
    },
    setIsCopied: (state, action: PayloadAction<IStateController>) => {
      updateMessage(state.value, action.payload.id, (message) => {
        message.isCopied = action.payload.state
      })
    },
    setMessageEmoji: (
      state,
      action: PayloadAction<{ messageId: string; emojiId: string }>,
    ) => {
      updateMessage(state.value, action.payload.messageId, (message) => {
        message.emojiId = action.payload.emojiId
      })
    },
  },
})

export const {
  addMessage,
  deleteAllMessages,
  setIsHighlighted,
  setAsRead,
  setAsReadByOther,
  setIsCopied,
  setMessageEmoji,
} = messageGroupsSlice.actions
export default messageGroupsSlice.reducer
