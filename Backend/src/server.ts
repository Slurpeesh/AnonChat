import type {
  ClientToServerEvents,
  InterServerEvents,
  ServerToClientEvents,
  SocketData,
} from './shared/sharedTypes'
import { ReplySchema } from './shared/schemas'
import { randomUUID } from 'crypto'
import { createServer, type Server as HttpServer } from 'http'
import { Server, type Socket } from 'socket.io'

type ChatServer = Server<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>
type ChatSocket = Socket<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>

export interface CreateChatServerOptions {
  corsOrigin?: string
  log?: (message: string) => void
  errorLog?: (...args: unknown[]) => void
}

export interface ChatServerInstance {
  httpServer: HttpServer
  io: ChatServer
}

export function createChatServer(
  options: CreateChatServerOptions = {},
): ChatServerInstance {
  const {
    corsOrigin = '*',
    log = console.log,
    errorLog = console.error,
  } = options

  const httpServer = createServer((req, res) => {
    if (req.url === '/healthz') {
      log('Server is healthy')
      res.writeHead(200, { 'Content-Type': 'text/plain' })
      res.end('OK')
    } else {
      res.writeHead(404, { 'Content-Type': 'text/plain' })
      res.end('Not Found')
    }
  })

  const io: ChatServer = new Server<
    ClientToServerEvents,
    ServerToClientEvents,
    InterServerEvents,
    SocketData
  >(httpServer, {
    cors: {
      origin: corsOrigin,
    },
  })

  let waitingId: string | null = null
  let waitingSocket: ChatSocket | null = null

  function joinQueue(socket: ChatSocket) {
    if (waitingId === null) {
      const id = randomUUID()
      waitingId = id
      socket.data.room = id
      socket.join(id)
      waitingSocket = socket
      socket.emit('waitingStatus')
    } else {
      socket.data.room = waitingId
      socket.join(waitingId)
      waitingSocket?.emit('readyStatus')
      socket.emit('readyStatus')
      waitingSocket = null
      waitingId = null
    }
  }

  io.on('connection', (socket) => {
    joinQueue(socket)
    socket.on('disconnecting', () => {
      if (socket.data.room === waitingId) {
        waitingId = null
      }
    })

    socket.on('disconnect', () => {
      socket.to(socket.data.room).emit('otherTyping', false)

      const roomId = socket.data.room
      const rooms = io.of('/').adapter.rooms
      const socketIds = rooms.get(roomId)
      socketIds?.forEach((socketId) => {
        const curSocket = io.sockets.sockets.get(socketId)
        if (curSocket !== undefined) {
          curSocket.leave(curSocket.data.room)
          joinQueue(curSocket)
        }
      })
    })

    socket.on('createMessage', (msg: string, reply) => {
      const parsed = ReplySchema.safeParse(reply)
      if (!parsed.success) {
        errorLog('Invalid reply from client:', parsed.error.issues)
        return
      }

      io.to(socket.data.room).emit(
        'message',
        randomUUID(),
        msg,
        socket.id,
        reply,
      )
    })

    socket.on('typing', (isTyping) => {
      socket.to(socket.data.room).emit('otherTyping', isTyping)
    })

    socket.on('messageRead', (messageIds) => {
      socket.to(socket.data.room).emit('otherRead', messageIds)
    })

    socket.on('applyEmoji', (messageId, emojiId) => {
      io.to(socket.data.room).emit('emojiApplied', messageId, emojiId)
    })
  })

  return { httpServer, io }
}
