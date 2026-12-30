<script setup lang="ts">
import { computed } from 'vue'
import { RouterView } from 'vue-router'
import { ConfigProvider as AConfigProvider, theme as antdTheme } from 'ant-design-vue'
import zhCN from 'ant-design-vue/es/locale/zh_CN'
import { useI18n } from 'vue-i18n'
import { useConfigStore } from '@/stores/config'

const { t } = useI18n()
const configStore = useConfigStore()

const antTheme = computed(() => ({
  algorithm: antdTheme.darkAlgorithm,
  token: {
    colorPrimary: '#00b3ff',
    colorInfo: '#00b3ff',
    colorSuccess: '#67c23a',
    colorWarning: '#ffa500',
    colorError: '#ff5c5c',
    colorBgBase: '#000f2a',
    colorTextBase: '#eaf6ff',
    colorBgContainer: '#001f30',
    colorBgElevated: '#01243c',
    colorBorder: '#0b4a66',
    colorText: '#eaf6ff',
    colorTextSecondary: '#a8c4e6',
    borderRadius: 5,
    controlHeight: 34,
    fontFamily: '"Microsoft YaHei", "Noto Sans SC", Arial, sans-serif',
  },
}))

async function retry(): Promise<void> {
  const loaded = await configStore.load()
  if (loaded) window.location.reload()
}
</script>

<template>
  <AConfigProvider v-if="configStore.config" :locale="zhCN" :theme="antTheme">
    <RouterView />
  </AConfigProvider>

  <div v-else class="boot-screen">
    <div class="boot-screen__mark" aria-hidden="true"></div>
    <p class="eyebrow">RUNTIME CONFIG</p>
    <h1>{{ t('common.configErrorTitle') }}</h1>
    <p>{{ configStore.error || t('common.configErrorDescription') }}</p>
    <button class="ui-button ui-button--primary" type="button" :disabled="configStore.loading" @click="retry">
      {{ configStore.loading ? t('common.loading') : t('common.retry') }}
    </button>
  </div>
</template>

<style scoped>
.boot-screen {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  height: 100%;
  padding: 30px;
  background:
    radial-gradient(circle at 50% 42%, rgba(0, 179, 255, 0.16), transparent 38%),
    var(--color-canvas);
  text-align: center;
}

.boot-screen__mark {
  width: 46px;
  height: 46px;
  margin-bottom: 10px;
  border: 2px solid var(--color-primary);
  border-top-color: transparent;
  border-radius: 50%;
  animation: spin 1.15s linear infinite;
}

.boot-screen h1 {
  margin: 2px 0 4px;
  color: #f2fbff;
  font-size: 24px;
}

.boot-screen p:not(.eyebrow) {
  max-width: 560px;
  margin: 0 0 10px;
  color: var(--color-text-secondary);
  line-height: 1.7;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
