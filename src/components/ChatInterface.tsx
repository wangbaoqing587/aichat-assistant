import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react'
import { streamChat } from '../api'
import type { Message } from '../types'
import { getFriendlyErrorMessage } from '../utils/errorMessage'
import { clearMessages, loadMessages, saveMessages } from '../utils/storage'
import { MarkdownContent } from './MarkdownContent'

function CopyButton({ content }: { content: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      className="text-xs text-gray-400 transition hover:text-gray-600"
    >
      {copied ? '已复制' : '复制'}
    </button>
  )
}

function MessageBubble({
  message,
  isThinking = false,
}: {
  message: Message
  isThinking?: boolean
}) {
  const isUser = message.role === 'user'
  const showCopy = !isUser && !isThinking && message.content.length > 0

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`flex max-w-[78%] flex-col gap-1 ${isUser ? 'items-end' : 'items-start'}`}
      >
        <div
          className={`rounded-xl px-3.5 py-2.5 text-[15px] leading-relaxed ${
            isUser
              ? 'rounded-tr-sm bg-[#95ec69] text-gray-900'
              : 'rounded-tl-sm bg-white text-gray-900 shadow-sm'
          }`}
        >
          {isUser ? (
            <p className="whitespace-pre-wrap break-words">{message.content}</p>
          ) : isThinking ? (
            <p className="text-gray-400">思考中...</p>
          ) : (
            <MarkdownContent content={message.content} />
          )}
        </div>
        {showCopy && <CopyButton content={message.content} />}
      </div>
    </div>
  )
}

export function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>(() => loadMessages())
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const abortRef = useRef<AbortController | null>(null)

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    const container = scrollContainerRef.current
    if (!container) return

    container.scrollTo({
      top: container.scrollHeight,
      behavior,
    })
  }, [])

  useEffect(() => {
    saveMessages(messages)
  }, [messages])

  useEffect(() => {
    scrollToBottom(isLoading ? 'auto' : 'smooth')
  }, [messages, isLoading, scrollToBottom])

  const handleClear = useCallback(() => {
    if (isLoading) return
    abortRef.current?.abort()
    clearMessages()
    setMessages([])
    setError(null)
  }, [isLoading])

  const handleSend = useCallback(async () => {
    const content = input.trim()
    if (!content || isLoading) return

    const userMessage: Message = {
      role: 'user',
      content,
      timestamp: Date.now(),
    }

    const assistantMessage: Message = {
      role: 'assistant',
      content: '',
      timestamp: Date.now() + 1,
    }

    const historyForApi = [...messages, userMessage]
    setMessages([...historyForApi, assistantMessage])
    setInput('')
    setError(null)
    setIsLoading(true)

    const controller = new AbortController()
    abortRef.current = controller

    try {
      await streamChat({
        messages: historyForApi.map(({ role, content: text }) => ({
          role,
          content: text,
        })),
        signal: controller.signal,
        onDelta: (chunk) => {
          setMessages((prev) => {
            const updated = [...prev]
            const last = updated[updated.length - 1]
            if (last?.role === 'assistant') {
              updated[updated.length - 1] = {
                ...last,
                content: last.content + chunk,
              }
            }
            return updated
          })
        },
      })
    } catch (err) {
      if (controller.signal.aborted) return

      setError(getFriendlyErrorMessage(err))
      setMessages((prev) => {
        const updated = [...prev]
        const last = updated[updated.length - 1]
        if (last?.role === 'assistant' && !last.content) {
          updated.pop()
        }
        return updated
      })
    } finally {
      setIsLoading(false)
      abortRef.current = null
    }
  }, [input, isLoading, messages])

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      void handleSend()
    }
  }

  return (
    <div className="flex h-full flex-col bg-[#ededed]">
      <header className="flex shrink-0 items-center justify-between border-b border-gray-300/60 bg-[#ededed] px-4 py-3">
        <h1 className="text-[17px] font-medium text-gray-900">AI 聊天助手</h1>
        <button
          type="button"
          onClick={handleClear}
          disabled={isLoading || messages.length === 0}
          className="rounded-md px-2 py-1 text-sm text-gray-500 transition hover:bg-gray-200/80 hover:text-gray-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          清空对话
        </button>
      </header>

      <div
        ref={scrollContainerRef}
        className="min-h-0 flex-1 overflow-y-auto px-3 py-4"
      >
        {messages.length === 0 ? (
          <div className="flex h-full items-center justify-center">
            <p className="text-sm text-gray-400">发送消息开始对话</p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {messages.map((message, index) => {
              const isLast = index === messages.length - 1
              const isThinking =
                isLoading &&
                isLast &&
                message.role === 'assistant' &&
                !message.content

              return (
                <MessageBubble
                  key={message.timestamp}
                  message={message}
                  isThinking={isThinking}
                />
              )
            })}
          </div>
        )}
      </div>

      {error && (
        <div className="flex shrink-0 items-center justify-between gap-3 bg-red-50 px-4 py-2.5 text-sm text-red-600">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="shrink-0 text-red-400 transition hover:text-red-600"
            aria-label="关闭错误提示"
          >
            ✕
          </button>
        </div>
      )}

      <footer className="shrink-0 border-t border-gray-300/60 bg-[#f7f7f7] px-3 py-3">
        <div className="flex items-end gap-2.5">
          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isLoading}
            placeholder={isLoading ? '思考中...' : '输入消息...'}
            rows={1}
            className="max-h-32 min-h-[40px] flex-1 resize-none rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-[15px] leading-snug text-gray-900 outline-none transition focus:border-[#95ec69] focus:ring-1 focus:ring-[#95ec69] disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400"
          />
          <button
            type="button"
            onClick={() => void handleSend()}
            disabled={isLoading || !input.trim()}
            className="shrink-0 rounded-lg bg-[#07c160] px-5 py-2.5 text-[15px] font-medium text-white transition hover:bg-[#06ad56] disabled:cursor-not-allowed disabled:bg-gray-300"
          >
            {isLoading ? '思考中...' : '发送'}
          </button>
        </div>
      </footer>
    </div>
  )
}
