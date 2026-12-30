<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { LockOutlined, RightOutlined, UserOutlined } from '@ant-design/icons-vue'
import { useConfigStore } from '@/stores/config'
import { useSessionStore } from '@/stores/session'
import { safeRedirect } from '@/utils/redirect'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const configStore = useConfigStore()
const session = useSessionStore()

const isMock = computed(() => configStore.config?.useMock === true)
const form = reactive({
  username: isMock.value ? 'admin' : '',
  password: isMock.value ? 'demo1234' : '',
})
const error = ref('')

async function submit(): Promise<void> {
  error.value = ''
  if (!form.username.trim() || !form.password) {
    error.value = t('auth.required')
    return
  }
  try {
    await session.login({
      userNameOrEmailAddress: form.username.trim(),
      password: form.password,
    })
    await router.replace(safeRedirect(route.query.redirect))
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '登录失败，请稍后重试'
  }
}
</script>

<template>
  <section class="login-card" aria-labelledby="login-heading">
    <header class="login-card__head">
      <p class="eyebrow">{{ t('auth.loginTitle') }}</p>
      <h2 id="login-heading">登录指挥中心</h2>
      <p class="login-card__sub">使用现有 Indoor LBS 账号接入人员定位、实时告警与设备管理工作台。</p>
    </header>

    <form class="login-form" novalidate @submit.prevent="submit">
      <div class="login-field">
        <label for="login-username">{{ t('auth.username') }}</label>
        <div class="login-field__control">
          <UserOutlined class="login-field__icon" aria-hidden="true" />
          <input
            id="login-username"
            v-model="form.username"
            name="username"
            type="text"
            autocomplete="username"
            :placeholder="t('auth.usernamePlaceholder')"
            :aria-invalid="Boolean(error)"
            required
          />
        </div>
      </div>

      <div class="login-field">
        <label for="login-password">{{ t('auth.password') }}</label>
        <div class="login-field__control">
          <LockOutlined class="login-field__icon" aria-hidden="true" />
          <input
            id="login-password"
            v-model="form.password"
            name="password"
            type="password"
            autocomplete="current-password"
            :placeholder="t('auth.passwordPlaceholder')"
            :aria-invalid="Boolean(error)"
            required
          />
        </div>
      </div>

      <p v-if="error" class="login-error" role="alert">{{ error }}</p>

      <button class="login-submit" type="submit" :disabled="session.loading">
        <span>{{ session.loading ? t('auth.submitting') : t('auth.submit') }}</span>
        <RightOutlined aria-hidden="true" />
      </button>
    </form>

    <div v-if="isMock" class="login-mock">
      <div class="login-mock__title">
        <span class="login-mock__dot" aria-hidden="true"></span>
        {{ t('auth.mockBadge') }}
      </div>
      <p>{{ t('auth.mockHint') }}</p>
      <code>{{ t('auth.demoAccount') }}</code>
    </div>

    <p class="login-card__foot">
      受控业务系统 · 登录即表示同意按照本单位信息安全策略使用数据
    </p>
  </section>
</template>

<style scoped>
.login-card {
  width: min(408px, 100%);
  padding: 30px 30px 24px;
  border: 1px solid rgba(0, 179, 255, 0.36);
  border-radius: 16px;
  background:
    linear-gradient(160deg, rgba(8, 48, 72, 0.82), rgba(0, 18, 42, 0.92)),
    #001a2d;
  box-shadow:
    0 28px 80px rgba(0, 3, 14, 0.66),
    0 0 32px rgba(0, 179, 255, 0.12),
    inset 0 1px rgba(173, 231, 255, 0.08);
  backdrop-filter: blur(16px);
}

.login-card__head {
  margin-bottom: 22px;
}

.login-card__head h2 {
  margin: 7px 0 8px;
  color: #f2fbff;
  font-size: 27px;
  font-weight: 700;
  letter-spacing: 0.04em;
}

.login-card__sub {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: 1.75;
}

.login-form {
  display: grid;
  gap: 16px;
}

.login-field {
  display: grid;
  gap: 7px;
}

.login-field label {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.login-field__control {
  position: relative;
}

.login-field__icon {
  position: absolute;
  top: 50%;
  left: 13px;
  color: rgba(0, 179, 255, 0.76);
  font-size: 16px;
  transform: translateY(-50%);
  pointer-events: none;
}

.login-field input {
  width: 100%;
  height: 44px;
  padding: 0 12px 0 39px;
  border: 1px solid rgba(11, 74, 102, 0.95);
  border-radius: var(--radius-sm);
  outline: none;
  background: rgba(0, 14, 32, 0.68);
  color: #f2fbff;
  font-size: var(--fs-md);
  transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
}

.login-field input::placeholder {
  color: rgba(130, 153, 191, 0.7);
}

.login-field input:hover {
  border-color: rgba(0, 179, 255, 0.62);
}

.login-field input:focus {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(0, 179, 255, 0.14);
}

.login-error {
  margin: -3px 0 0;
  padding: 9px 11px;
  border: 1px solid rgba(255, 92, 92, 0.4);
  border-radius: var(--radius-sm);
  background: rgba(255, 92, 92, 0.1);
  color: #ffc1c1;
  font-size: var(--fs-sm);
}

.login-submit {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  width: 100%;
  height: 44px;
  margin-top: 2px;
  border: 1px solid rgba(0, 221, 255, 0.78);
  border-radius: var(--radius-sm);
  background: linear-gradient(180deg, #1bc6ff, #0797c8);
  color: #002039;
  font-size: var(--fs-md);
  font-weight: 700;
  letter-spacing: 0.22em;
  cursor: pointer;
  box-shadow: 0 9px 24px rgba(0, 178, 238, 0.24);
  transition: filter var(--transition-fast), transform var(--transition-fast);
}

.login-submit:hover:not(:disabled) {
  filter: brightness(1.1);
  transform: translateY(-1px);
}

.login-submit:disabled {
  opacity: 0.64;
  cursor: wait;
}

.login-mock {
  margin-top: 18px;
  padding: 12px 13px;
  border: 1px dashed rgba(0, 179, 255, 0.38);
  border-radius: var(--radius-sm);
  background: rgba(0, 81, 120, 0.2);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.login-mock__title {
  display: flex;
  align-items: center;
  gap: 7px;
  color: #b8efff;
  font-weight: 600;
}

.login-mock__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--color-success);
  box-shadow: 0 0 10px rgba(103, 194, 58, 0.9);
}

.login-mock p {
  margin: 5px 0 7px;
}

.login-mock code {
  display: inline-block;
  padding: 3px 8px;
  border-radius: 3px;
  background: rgba(0, 14, 32, 0.58);
  color: #a5e7ff;
  font-family: var(--font-mono);
  font-size: 11px;
}

.login-card__foot {
  margin: 18px 0 0;
  color: rgba(130, 153, 191, 0.7);
  font-size: 10px;
  line-height: 1.6;
  text-align: center;
}
</style>
