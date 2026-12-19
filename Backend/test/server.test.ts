import assert from 'node:assert/strict'
import { afterEach, beforeEach, describe, test } from 'node:test'
import { io, type Socket } from 'socket.io-client'
import { createChatServer } from '../src/server'
import type {
  ClientToServerEvents,
  IReply,
  ServerToClientEvents,
} from '../src/shared/sharedTypes'

type ClientSocket = Socket<ServerToClientEvents, ClientToServerEvents>

interface TestServer {
  baseUrl: string
  errors: unknown[][]
  close: () => Promise<void>
  connectedSocketCount: () => number
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

async function waitForCondition(
  condition: () => boolean,
  timeoutMs = 2000,
): Promise<void> {
  const startedAt = Date.now()
  while (!condition()) {
    if (Date.now() - startedAt > timeoutMs) {
      throw new Error('Timed out waiting for condition')
    }
    await sleep(5)
  }
}

async function startTestServer(): Promise<TestServer> {
  const errors: unknown[][] = []
  const { httpServer, io: serverIo } = createChatServer({
    log: () => {},
    errorLog: (...args) => {
      errors.push(args)
    },
  })

  await new Promise<void>((resolve) => {
    httpServer.listen(0, '127.0.0.1', resolve)
  })

  const address = httpServer.address()
  if (address === null || typeof address === 'string') {
    throw new Error('Server address is unavailable')
  }

  return {
    baseUrl: `http://127.0.0.1:${address.port}`,
    errors,
    connectedSocketCount: () => serverIo.sockets.sockets.size,
    close: () =>
      new Promise<void>((resolve) => {
        serverIo.close(() => resolve())
      }),
  }
}

let server: TestServer
let clients: ClientSocket[] = []

function createClient(baseUrl: string): ClientSocket {
  const client = io(baseUrl, {
    autoConnect: false,
    transports: ['websocket'],
    forceNew: true,
    reconnection: false,
  }) as ClientSocket
  clients.push(client)
  return client
}

function onceEvent<K extends keyof ServerToClientEvents>(
  socket: ClientSocket,
  event: K,
  timeoutMs = 2000,
): Promise<Parameters<ServerToClientEvents[K]>> {
  return new Promise((resolve, reject) => {
    const listener = (...args: Parameters<ServerToClientEvents[K]>) => {
      clearTimeout(timeout)
      resolve(args)
    }
    const timeout = setTimeout(() => {
      socket.off(event, listener as never)
      reject(new Error(`Timed out waiting for "${String(event)}"`))
    }, timeoutMs)
    socket.on(event, listener as never)
  })
}

function collectEvents<K extends keyof ServerToClientEvents>(
  socket: ClientSocket,
  event: K,
): Array<Parameters<ServerToClientEvents[K]>> {
  const events: Array<Parameters<ServerToClientEvents[K]>> = []
  const listener = (...args: Parameters<ServerToClientEvents[K]>) => {
    events.push(args)
  }
  socket.on(event, listener as never)
  return events
}

async function connectAsWaiting(client: ClientSocket): Promise<void> {
  const waiting = onceEvent(client, 'waitingStatus')
  client.connect()
  await waiting
}

async function pairClients(
  baseUrl: string,
): Promise<[ClientSocket, ClientSocket]> {
  const first = createClient(baseUrl)
  await connectAsWaiting(first)

  const second = createClient(baseUrl)
  const firstReady = onceEvent(first, 'readyStatus')
  const secondReady = onceEvent(second, 'readyStatus')
  second.connect()
  await Promise.all([firstReady, secondReady])

  return [first, second]
}

beforeEach(async () => {
  server = await startTestServer()
})

afterEach(async () => {
  for (const client of clients) client.disconnect()
  clients = []
  await server.close()
})

describe('HTTP endpoints', () => {
  test('GET /healthz returns 200 OK', async () => {
    const response = await fetch(`${server.baseUrl}/healthz`)

    assert.equal(response.status, 200)
    assert.equal(response.headers.get('content-type'), 'text/plain')
    assert.equal(await response.text(), 'OK')
  })

  test('unknown routes return 404 Not Found', async () => {
    const response = await fetch(`${server.baseUrl}/unknown`)

    assert.equal(response.status, 404)
    assert.equal(response.headers.get('content-type'), 'text/plain')
    assert.equal(await response.text(), 'Not Found')
  })
})

describe('chat queue', () => {
  test('first client waits and second client gets paired', async () => {
    const first = createClient(server.baseUrl)
    await connectAsWaiting(first)

    const second = createClient(server.baseUrl)
    const firstReady = onceEvent(first, 'readyStatus')
    const secondReady = onceEvent(second, 'readyStatus')
    second.connect()

    await Promise.all([firstReady, secondReady])
    assert.equal(server.connectedSocketCount(), 2)
  })

  test('waiting client disconnect frees the queue slot', async () => {
    const first = createClient(server.baseUrl)
    await connectAsWaiting(first)
    first.disconnect()
    await waitForCondition(() => server.connectedSocketCount() === 0)

    const second = createClient(server.baseUrl)
    await connectAsWaiting(second)
    assert.equal(server.connectedSocketCount(), 1)
  })

  test('multiple pairs can chat in isolated rooms at the same time', async () => {
    const [firstA, firstB] = await pairClients(server.baseUrl)

    const secondA = createClient(server.baseUrl)
    await connectAsWaiting(secondA)

    const secondB = createClient(server.baseUrl)
    const secondAReady = onceEvent(secondA, 'readyStatus')
    const secondBReady = onceEvent(secondB, 'readyStatus')
    secondB.connect()
    await Promise.all([secondAReady, secondBReady])

    const firstAReceived = collectEvents(firstA, 'message')
    const firstBReceived = collectEvents(firstB, 'message')
    const secondAReceived = collectEvents(secondA, 'message')
    const secondBReceived = collectEvents(secondB, 'message')

    const firstAMessage = onceEvent(firstA, 'message')
    const firstBMessage = onceEvent(firstB, 'message')
    firstA.emit('createMessage', 'for first room', null)
    const [firstAArgs, firstBArgs] = await Promise.all([
      firstAMessage,
      firstBMessage,
    ])
    assert.equal(firstAArgs[1], 'for first room')
    assert.equal(firstBArgs[1], 'for first room')

    await sleep(50)
    assert.equal(secondAReceived.length, 0)
    assert.equal(secondBReceived.length, 0)

    const secondAMessage = onceEvent(secondA, 'message')
    const secondBMessage = onceEvent(secondB, 'message')
    secondA.emit('createMessage', 'for second room', null)
    const [secondAArgs, secondBArgs] = await Promise.all([
      secondAMessage,
      secondBMessage,
    ])
    assert.equal(secondAArgs[1], 'for second room')
    assert.equal(secondBArgs[1], 'for second room')

    await sleep(50)
    assert.equal(firstAReceived.length, 1)
    assert.equal(firstBReceived.length, 1)
  })

  test('disconnecting from a chat requeues the other client', async () => {
    const [first, second] = await pairClients(server.baseUrl)

    const secondTypingOff = onceEvent(second, 'otherTyping')
    const secondWaiting = onceEvent(second, 'waitingStatus')
    first.disconnect()

    assert.deepEqual(await secondTypingOff, [false])
    await secondWaiting

    const third = createClient(server.baseUrl)
    const secondReady = onceEvent(second, 'readyStatus')
    const thirdReady = onceEvent(third, 'readyStatus')
    third.connect()
    await Promise.all([secondReady, thirdReady])

    assert.equal(server.connectedSocketCount(), 2)
  })
})

describe('createMessage', () => {
  test('broadcasts a valid message to both clients in the room', async () => {
    const [first, second] = await pairClients(server.baseUrl)
    const reply: IReply = {
      repliedMessageId: 'original-id',
      value: 'quoted text',
      isRepliedMessageMine: true,
    }

    const firstMessage = onceEvent(first, 'message')
    const secondMessage = onceEvent(second, 'message')
    first.emit('createMessage', 'hello', reply)

    const [firstArgs, secondArgs] = await Promise.all([
      firstMessage,
      secondMessage,
    ])

    assert.deepEqual(firstArgs, secondArgs)
    assert.match(firstArgs[0], UUID_REGEX)
    assert.equal(firstArgs[1], 'hello')
    assert.equal(firstArgs[2], first.id)
    assert.deepEqual(firstArgs[3], reply)
  })

  test('rejects a message with an invalid reply payload', async () => {
    const [first, second] = await pairClients(server.baseUrl)
    const firstMessages = collectEvents(first, 'message')
    const secondMessages = collectEvents(second, 'message')

    first.emit(
      'createMessage',
      'should not be sent',
      { repliedMessageId: 123 } as never,
    )
    await sleep(100)

    assert.equal(firstMessages.length, 0)
    assert.equal(secondMessages.length, 0)
    assert.equal(server.errors.length, 1)
    assert.equal(server.errors[0]?.[0], 'Invalid reply from client:')
  })
})

describe('chat events', () => {
  test('typing is delivered only to the other client in the room', async () => {
    const [first, second] = await pairClients(server.baseUrl)
    const firstTyping = collectEvents(first, 'otherTyping')

    const secondTyping = onceEvent(second, 'otherTyping')
    first.emit('typing', true)
    assert.deepEqual(await secondTyping, [true])

    const secondTypingStopped = onceEvent(second, 'otherTyping')
    first.emit('typing', false)
    assert.deepEqual(await secondTypingStopped, [false])

    await sleep(50)
    assert.equal(firstTyping.length, 0)
  })

  test('messageRead is delivered only to the other client in the room', async () => {
    const [first, second] = await pairClients(server.baseUrl)
    const firstRead = collectEvents(first, 'otherRead')

    const secondRead = onceEvent(second, 'otherRead')
    first.emit('messageRead', ['message-1', 'message-2'])

    assert.deepEqual(await secondRead, [['message-1', 'message-2']])
    await sleep(50)
    assert.equal(firstRead.length, 0)
  })

  test('applyEmoji is broadcast to both clients in the room', async () => {
    const [first, second] = await pairClients(server.baseUrl)

    const firstApplied = onceEvent(first, 'emojiApplied')
    const secondApplied = onceEvent(second, 'emojiApplied')
    first.emit('applyEmoji', 'message-1', '1f44d')

    const [firstArgs, secondArgs] = await Promise.all([
      firstApplied,
      secondApplied,
    ])
    assert.deepEqual(firstArgs, ['message-1', '1f44d'])
    assert.deepEqual(secondArgs, ['message-1', '1f44d'])
  })
})
