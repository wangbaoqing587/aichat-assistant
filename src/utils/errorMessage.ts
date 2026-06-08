export function getFriendlyErrorMessage(error: unknown): string {
  if (!(error instanceof Error)) {
    return '发送失败，请稍后重试'
  }

  const message = error.message

  if (
    message.includes('Failed to fetch') ||
    message.includes('NetworkError') ||
    message.includes('Load failed')
  ) {
    return '网络连接失败，请检查网络后重试'
  }

  if (message.includes('未配置 API Key')) {
    return '未配置 API Key，请在 .env 文件中设置 VITE_ZHIPU_API_KEY'
  }

  if (
    message.includes('401') ||
    message.toLowerCase().includes('unauthorized') ||
    message.includes('身份验证')
  ) {
    return 'API Key 无效或已过期，请检查配置后重试'
  }

  if (message.includes('429') || message.includes('rate limit')) {
    return '请求过于频繁，请稍后再试'
  }

  if (message.includes('500') || message.includes('502') || message.includes('503')) {
    return 'AI 服务暂时不可用，请稍后重试'
  }

  if (message.includes('响应体为空')) {
    return 'AI 服务响应异常，请稍后重试'
  }

  return message || '发送失败，请稍后重试'
}
