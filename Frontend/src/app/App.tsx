import { useAppDispatch, useAppSelector } from '@/app/hooks/useActions'
import { APP_TITLE, INVALID_EMOJI_ID } from '@/app/lib/utils'
import { socket } from '@/app/socket'
import { setIsConnected } from '@/app/store/slices/isConnectedSlice'
import { setIsTyping } from '@/app/store/slices/isTypingSlice'
import { setIsWaiting } from '@/app/store/slices/isWaitingSlice'
import {
  addMessage,
  deleteAllMessages,
  setAsRead,
  setAsReadByOther,
  setMessageEmoji,
} from '@/app/store/slices/messageGroupsSlice'
import Loader from '@/features/Loader/Loader'
import Footer from '@/pages/Footer/Footer'
import Header from '@/pages/Header/Header'
import Main from '@/pages/Main/Main'
import { ReplySchema } from '@shared/schemas'
import { IReply } from '@shared/sharedTypes'
import MessageForm from '@/widgets/Form/MessageForm'
import Messages from '@/widgets/Messages/Messages'
import { useCallback, useEffect } from 'react'

export default function App() {
  const isConnected = useAppSelector((state) => state.isConnected.value)
  const isWaiting = useAppSelector((state) => state.isWaiting.value)
  const dispatch = useAppDispatch()

  useEffect(() => {
    function onConnect() {
      dispatch(setIsConnected(true))
      dispatch(setIsWaiting(true))
    }

    function onDisconnect() {
      dispatch(setIsWaiting(false))
      dispatch(setIsConnected(false))
    }

    function onWaitingStatus() {
      dispatch(deleteAllMessages())
      dispatch(setIsWaiting(true))
    }

    function onReadyStatus() {
      dispatch(deleteAllMessages())
      dispatch(setIsWaiting(false))
    }

    let titleChanger: ReturnType<typeof setInterval> | null = null

    function onMessage(
      messageId: string,
      value: string,
      socketId: string,
      reply: IReply,
    ) {
      const parsed = ReplySchema.safeParse(reply)
      if (!parsed.success) {
        console.error('Invalid reply from server:', parsed.error.issues)
        return
      }

      const isMe = socket.id === socketId

      if (!isMe && reply !== null) {
        reply.isRepliedMessageMine = !reply.isRepliedMessageMine
      }

      dispatch(
        addMessage({
          id: messageId,
          value,
          isMine: isMe,
          isRead: isMe,
          isReadByOther: !isMe,
          isHighlighted: false,
          reply,
          isCopied: false,
          emojiId: INVALID_EMOJI_ID,
        }),
      )

      if (document.hidden && titleChanger === null) {
        titleChanger = setInterval(() => {
          document.title =
            document.title === APP_TITLE ? 'New messages' : APP_TITLE
        }, 1000)
      }
    }

    function onOtherTyping(isTyping: boolean) {
      dispatch(setIsTyping(isTyping))
    }

    function onOtherRead(messageIds: string[]) {
      dispatch(setAsReadByOther(messageIds))
    }

    function onEmojiApplied(messageId: string, emojiId: string) {
      dispatch(setMessageEmoji({ messageId, emojiId }))
    }

    function onTabVisibility() {
      if (!document.hidden) {
        if (titleChanger !== null) {
          clearInterval(titleChanger)
          titleChanger = null
        }
        document.title = APP_TITLE
      }
    }

    document.addEventListener('visibilitychange', onTabVisibility)

    socket.on('connect', onConnect)
    socket.on('disconnect', onDisconnect)
    socket.on('waitingStatus', onWaitingStatus)
    socket.on('readyStatus', onReadyStatus)
    socket.on('message', onMessage)
    socket.on('otherTyping', onOtherTyping)
    socket.on('otherRead', onOtherRead)
    socket.on('emojiApplied', onEmojiApplied)

    socket.connect()

    return () => {
      document.removeEventListener('visibilitychange', onTabVisibility)

      socket.off('connect', onConnect)
      socket.off('disconnect', onDisconnect)
      socket.off('waitingStatus', onWaitingStatus)
      socket.off('readyStatus', onReadyStatus)
      socket.off('message', onMessage)
      socket.off('otherTyping', onOtherTyping)
      socket.off('otherRead', onOtherRead)
      socket.off('emojiApplied', onEmojiApplied)

      if (titleChanger !== null) {
        clearInterval(titleChanger)
        titleChanger = null
      }
    }
  }, [])

  const markAsReadByMe = useCallback((idsToMark: string[]) => {
    dispatch(setAsRead(idsToMark))
    socket.emit('messageRead', idsToMark)
  }, [])

  return (
    <div className="text-foreground h-dvh w-dvw flex flex-col overflow-hidden">
      <Header className="shrink-0" />
      <Main className="relative bg-background flex flex-col grow min-h-0 justify-between items-center p-5">
        <Messages
          className="z-10 relative w-full"
          markAsReadByMe={markAsReadByMe}
        />
        <MessageForm className="z-10 relative shrink-0" />
      </Main>
      <Footer />
      {!isConnected && <Loader text="Connecting..." />}
      {isWaiting && <Loader text="Waiting for chat buddy..." />}
    </div>
  )
}
