<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { LockOutlined } from '@ant-design/icons-vue'

const { t } = useI18n()
const router = useRouter()
</script>

<template>
  <div class="state-page">
    <div class="state-card">
      <span class="state-card__icon"><LockOutlined aria-hidden="true" /></span>
      <p class="eyebrow">403 · FORBIDDEN</p>
      <h1>{{ t('common.forbiddenTitle') }}</h1>
      <p>{{ t('common.forbiddenDescription') }}</p>
      <button class="ui-button ui-button--primary" type="button" @click="router.push({ name: 'mapview' })">
        {{ t('common.backHome') }}
      </button>
    </div>
  </div>
</template>
