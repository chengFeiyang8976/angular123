<script setup lang="ts">
import { RouterView } from 'vue-router'
import { useConfigStore } from '@/stores/config'

const configStore = useConfigStore()
</script>

<template>
  <div class="auth-layout">
    <div class="auth-layout__backdrop" aria-hidden="true"></div>
    <header class="auth-layout__header">
      <div class="auth-brand">
        <span class="auth-brand__mark" aria-hidden="true">
          <span></span>
        </span>
        <div>
          <p class="auth-brand__kicker">INDOOR LBS · COMMAND CENTER</p>
          <h1>{{ configStore.config?.title || '人员定位系统' }}</h1>
        </div>
      </div>
      <span class="auth-layout__version">v{{ configStore.config?.version || '0.1.0-vue' }}</span>
    </header>

    <main class="auth-layout__content">
      <RouterView />
    </main>

    <footer class="auth-layout__footer">
      <span>人员定位 · 实时告警 · 设备管理</span>
      <span>Vue 3 迁移工程 · P1 基座</span>
    </footer>
  </div>
</template>

<style scoped>
.auth-layout {
  position: relative;
  display: grid;
  grid-template-rows: auto 1fr auto;
  min-height: 100%;
  overflow: auto;
  background: #00121f;
}

.auth-layout__backdrop {
  position: fixed;
  inset: 0;
  background:
    linear-gradient(90deg, rgba(0, 11, 27, 0.8), rgba(0, 16, 38, 0.42) 48%, rgba(0, 11, 27, 0.78)),
    radial-gradient(circle at 68% 45%, rgba(0, 152, 208, 0.2), transparent 46%),
    url('/brand/login_bg.png') center / cover no-repeat;
}

.auth-layout__backdrop::after {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgba(0, 179, 255, 0.035) 1px, transparent 1px),
    linear-gradient(90deg, rgba(0, 179, 255, 0.035) 1px, transparent 1px);
  background-size: 44px 44px;
  content: '';
  mask-image: linear-gradient(to bottom, transparent, #000 24%, #000 76%, transparent);
}

.auth-layout__header,
.auth-layout__content,
.auth-layout__footer {
  position: relative;
  z-index: 1;
}

.auth-layout__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24px;
  padding: 28px 36px 0;
}

.auth-brand {
  display: flex;
  align-items: center;
  gap: 14px;
}

.auth-brand__mark {
  position: relative;
  display: grid;
  width: 42px;
  height: 42px;
  place-items: center;
  border: 1px solid rgba(0, 179, 255, 0.8);
  border-radius: 12px;
  background: linear-gradient(145deg, rgba(0, 179, 255, 0.25), rgba(0, 75, 112, 0.18));
  box-shadow: 0 0 24px rgba(0, 179, 255, 0.2), inset 0 0 18px rgba(0, 179, 255, 0.14);
  transform: rotate(45deg);
}

.auth-brand__mark::before,
.auth-brand__mark::after {
  position: absolute;
  border: 1px solid rgba(112, 231, 255, 0.56);
  border-radius: 50%;
  content: '';
}

.auth-brand__mark::before {
  width: 22px;
  height: 22px;
}

.auth-brand__mark::after {
  width: 6px;
  height: 6px;
  border: 0;
  background: #d9fbff;
  box-shadow: 12px -11px 0 -1px #67c23a;
}

.auth-brand__mark span {
  width: 1px;
  height: 15px;
  background: linear-gradient(rgba(112, 231, 255, 0.9), transparent);
  transform: translate(5px, -5px) rotate(-45deg);
  transform-origin: bottom center;
}

.auth-brand__kicker {
  margin: 0 0 4px;
  color: rgba(0, 197, 255, 0.78);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.2em;
}

.auth-brand h1 {
  margin: 0;
  color: rgba(242, 251, 255, 0.95);
  font-size: clamp(22px, 2.1vw, 32px);
  font-weight: 700;
  letter-spacing: 0.08em;
  text-shadow: 0 2px 24px rgba(0, 179, 255, 0.24);
}

.auth-layout__version {
  padding: 5px 11px;
  border: 1px solid rgba(0, 179, 255, 0.24);
  border-radius: var(--radius-pill);
  background: rgba(0, 20, 45, 0.5);
  color: var(--color-text-secondary);
  font-family: var(--font-mono);
  font-size: 11px;
}

.auth-layout__content {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  min-height: 0;
  padding: 36px 10vw 28px 36px;
}

.auth-layout__footer {
  display: flex;
  justify-content: space-between;
  gap: 20px;
  padding: 0 36px 22px;
  color: rgba(168, 196, 230, 0.6);
  font-size: 11px;
  letter-spacing: 0.06em;
}

@media (max-width: 860px) {
  .auth-layout__header {
    padding: 20px 20px 0;
  }

  .auth-layout__content {
    align-items: center;
    justify-content: center;
    padding: 26px 20px;
  }

  .auth-layout__footer {
    flex-direction: column;
    gap: 4px;
    padding: 0 20px 16px;
  }

  .auth-layout__version {
    display: none;
  }
}
</style>
