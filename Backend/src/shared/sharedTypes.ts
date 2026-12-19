import z from 'zod'
import { ReplySchema } from './schemas'

// Single source of truth for the Socket.IO protocol, shared by Backend and Frontend.

export type IReply = z.infer<typeof ReplySchema>

export interface ServerToClientEvents {
  waitingStatus: () => void
  readyStatus: () => void
  message: (
    messageId: string,
    msg: string,
    socketId: string,
    reply: IReply,
  ) => void
  otherTyping: (isTyping: boolean) => void
  otherRead: (messageIds: string[]) => void
  emojiApplied: (messageId: string, emojiId: string) => void
}

export interface ClientToServerEvents {
  createMessage: (msg: string, reply: IReply) => void
  typing: (isTyping: boolean) => void
  messageRead: (messageIds: string[]) => void
  applyEmoji: (messageId: string, emojiId: string) => void
}

export interface InterServerEvents {}

export interface SocketData {
  room: string
}
