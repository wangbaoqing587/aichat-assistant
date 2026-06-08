import { CHAT_STORAGE_KEY } from '../constants/storage'
import type { Message } from '../types'

function isValidMessage(value: unknown): value is Message {
  if (!value || typeof value !== 'object') return false

  const message = value as Record<string, unknown>
  return (
    (message.role === 'user' || message.role === 'assistant') &&
    typeof message.content === 'string' &&
    typeof message.timestamp === 'number'
  )
}

export function loadMessages(): Message[] {
  try {
    const raw = localStorage.getItem(CHAT_STORAGE_KEY)
    if (!raw) return []

    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []

    return parsed.filter(isValidMessage)
  } catch {
    return []
  }
}

export function saveMessages(messages: Message[]): void {
  const persisted = messages.filter(
    (message) =>
      message.role === 'user' ||
      (message.role === 'assistant' && message.content.length > 0),
  )
  localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(persisted))
}

export function clearMessages(): void {
  localStorage.removeItem(CHAT_STORAGE_KEY)
}
