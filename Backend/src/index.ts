import { createChatServer } from './server'

const PORT = 5122

const { httpServer } = createChatServer()

httpServer.listen(PORT, () => {
  console.log(`Server is listening on port ${PORT}`)
})
