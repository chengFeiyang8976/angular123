import { ref } from 'vue'
import { defineStore } from 'pinia'
import { loadRuntimeConfig, setRuntimeConfig, type RuntimeConfig } from '@/config/runtime'

export const useConfigStore = defineStore('config', () => {
  const config = ref<RuntimeConfig | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function load(): Promise<boolean> {
    loading.value = true
    error.value = null
    try {
      const loaded = await loadRuntimeConfig()
      setRuntimeConfig(loaded)
      config.value = loaded
      document.title = loaded.title
      return true
    } catch (cause) {
      config.value = null
      error.value = cause instanceof Error ? cause.message : '运行时配置加载失败'
      return false
    } finally {
      loading.value = false
    }
  }

  return { config, loading, error, load }
})
