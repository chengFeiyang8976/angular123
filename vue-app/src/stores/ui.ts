import { ref } from 'vue'
import { defineStore } from 'pinia'

export const useUiStore = defineStore('ui', () => {
  const globalLoadingMessage = ref<string | null>(null)
  let loadingDepth = 0

  function beginLoading(message = '加载中…'): void {
    loadingDepth += 1
    globalLoadingMessage.value = message
  }

  function endLoading(): void {
    loadingDepth = Math.max(0, loadingDepth - 1)
    if (loadingDepth === 0) globalLoadingMessage.value = null
  }

  return { globalLoadingMessage, beginLoading, endLoading }
})
