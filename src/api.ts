import type { Message } from './types'

const DEFAULT_API_URL =
  'https://open.bigmodel.cn/api/paas/v4/chat/completions'
const DEFAULT_MODEL = 'glm-4-flash'

interface ZhipuStreamChunk {
  choices?: Array<{
    delta?: {
      content?: string
    }
  }>
}

interface ZhipuErrorResponse {
  error?: {
    message?: string
  }
  message?: string
}

export interface StreamChatOptions {
  messages: Pick<Message, 'role' | 'content'>[]
  onDelta: (content: string) => void
  signal?: AbortSignal
}

function getApiKey(): string {
  const apiKey = import.meta.env.VITE_ZHIPU_API_KEY
  if (!apiKey) {
    throw new Error('未配置 API Key，请在 .env 文件中设置 VITE_ZHIPU_API_KEY')
  }
  return apiKey
}

function getApiUrl(): string {
  return import.meta.env.VITE_ZHIPU_API_URL ?? DEFAULT_API_URL
}

function getModel(): string {
  return import.meta.env.VITE_ZHIPU_MODEL ?? DEFAULT_MODEL
}

async function parseErrorMessage(response: Response): Promise<string> {
  const fallback = `API 请求失败 (${response.status})`
  const text = await response.text()

  if (!text) return fallback

  try {
    const json = JSON.parse(text) as ZhipuErrorResponse
    return json.error?.message ?? json.message ?? fallback
  } catch {
    return text
  }
}

function parseStreamLine(line: string, onDelta: (content: string) => void): boolean {
  const trimmed = line.trim()
  if (!trimmed.startsWith('data:')) return false

  const data = trimmed.slice(5).trim()
  if (data === '[DONE]') return true

  try {
    const parsed = JSON.parse(data) as ZhipuStreamChunk
    const content = parsed.choices?.[0]?.delta?.content
    if (content) onDelta(content)
  } catch {
    // 忽略无法解析的片段
  }

  return false
}

export async function streamChat(options: StreamChatOptions): Promise<void> {
  const { messages, onDelta, signal } = options

  const response = await fetch(getApiUrl(), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getApiKey()}`,
    },
    body: JSON.stringify({
      model: getModel(),
      messages,
      stream: true,
    }),
    signal,
  })

  if (!response.ok) {
    const detail = await parseErrorMessage(response)
    if (response.status === 401) {
      throw new Error('401 Unauthorized: API Key 无效或已过期')
    }
    if (response.status === 429) {
      throw new Error('429 rate limit: 请求过于频繁')
    }
    throw new Error(detail)
  }

  if (!response.body) {
    throw new Error('响应体为空，无法读取流式数据')
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''

      for (const line of lines) {
        if (parseStreamLine(line, onDelta)) return
      }
    }

    if (buffer.trim()) {
      parseStreamLine(buffer, onDelta)
    }
  } finally {
    reader.releaseLock()
  }
}
