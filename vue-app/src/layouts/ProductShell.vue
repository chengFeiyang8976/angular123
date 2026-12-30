<script setup lang="ts">
import { computed } from 'vue'
import { RouterView } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useClock } from '@/composables/useClock'
import { useConfigStore } from '@/stores/config'

const { t } = useI18n()
const configStore = useConfigStore()
const { time, date } = useClock()

const systemTitle = computed(() => configStore.config?.title || t('common.appNameFallback'))
</script>

<template>
  <div class="product-shell">
    <header class="product-header">
      <div class="product-header__art" aria-hidden="true"></div>
      <div class="product-header__inner">
        <div class="product-header__center">
          <h1>{{ systemTitle }}</h1>
          <p>室内定位 · 实时告警 · 设备管理</p>
        </div>

        <div class="product-header__right">
          <div class="header-clock" aria-label="当前时间">
            <span class="header-clock__time">{{ time }}</span>
            <span class="header-clock__date">{{ date }}</span>
          </div>

        </div>
      </div>
    </header>

    <main class="product-content">
      <RouterView />
    </main>
  </div>
</template>

<style scoped>
.product-shell {
  display: grid;
  grid-template-rows: var(--header-height) minmax(0, 1fr);
  width: 100%;
  height: 100%;
  min-width: 1360px;
  overflow: hidden;
  background: var(--color-canvas);
}

.product-header {
  position: relative;
  z-index: var(--z-header);
  height: var(--header-height);
  border-bottom: 1px solid rgba(0, 179, 255, 0.2);
  background: #000f2a;
  box-shadow: 0 12px 30px rgba(0, 3, 12, 0.35);
}

.product-header__art {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(90deg, rgba(0, 15, 42, 0.96), rgba(0, 36, 68, 0.26) 32%, rgba(0, 35, 68, 0.18) 68%, rgba(0, 15, 42, 0.96)),
    url('/brand/header_bg1.png') center / cover no-repeat;
  opacity: 0.9;
}

.product-header__art::after {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(0, 10, 28, 0.06), rgba(0, 15, 42, 0.5));
  content: '';
}

.product-header__inner {
  position: relative;
  display: grid;
  grid-template-columns: minmax(180px, 1fr) auto minmax(280px, 1fr);
  align-items: center;
  gap: 22px;
  height: 100%;
  padding: 0 24px;
}

.product-header__center {
  grid-column: 2;
  min-width: 0;
  text-align: center;
}

.product-header__center h1 {
  margin: 0;
  overflow: hidden;
  color: #f8fdff;
  font-size: clamp(24px, 2.25vw, 34px);
  font-weight: 700;
  letter-spacing: 0.08em;
  line-height: 1.15;
  text-overflow: ellipsis;
  text-shadow: 0 2px 22px rgba(0, 179, 255, 0.36);
  white-space: nowrap;
}

.product-header__center p {
  margin: 3px 0 0;
  color: rgba(151, 226, 255, 0.66);
  font-size: 10px;
  letter-spacing: 0.3em;
}

.product-header__right {
  grid-column: 3;
  display: flex;
  align-items: center;
  justify-self: end;
  gap: 22px;
}

.header-clock {
  display: flex;
  align-items: baseline;
  gap: 10px;
  padding-right: 18px;
  border-right: 1px solid rgba(0, 179, 255, 0.22);
  white-space: nowrap;
}

.header-clock__time {
  color: var(--color-primary-alt);
  font-family: var(--font-mono);
  font-size: 24px;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.header-clock__date {
  color: var(--color-primary-alt);
  font-size: 13px;
  font-weight: 500;
}

.product-content {
  position: relative;
  min-height: 0;
  overflow: hidden;
  background: var(--color-canvas);
}

@media (max-width: 1500px) {
  .product-header__inner {
    padding: 0 18px;
    gap: 14px;
  }

  .header-clock__date {
    display: none;
  }

  .product-header__right {
    gap: 12px;
  }
}
</style>
