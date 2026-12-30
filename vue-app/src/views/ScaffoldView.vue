<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { ArrowRightOutlined, CheckCircleOutlined, CodeOutlined, DatabaseOutlined } from '@ant-design/icons-vue'
import DataPage from '@/components/DataPage.vue'
import { moduleScaffolds } from '@/config/scaffolds'

const route = useRoute()
const { t } = useI18n()
const plan = computed(() => moduleScaffolds[String(route.name)])
const title = computed(() => (route.meta.titleKey ? t(route.meta.titleKey) : '业务模块'))
</script>

<template>
  <DataPage :eyebrow="plan?.phase || 'P2 · 迁移队列'" :title="title" :subtitle="plan?.summary || '该模块已注册到新路由与权限守卫，业务页面将在后续阶段迁移。'">
    <template #actions>
      <span class="status-chip status-chip--warning">路由与权限已接入 · 业务页待迁移</span>
      <RouterLink class="ui-button" :to="{ name: 'mapview' }">
        返回实时工作台
        <ArrowRightOutlined aria-hidden="true" />
      </RouterLink>
    </template>

    <div v-if="plan" class="scaffold-grid">
      <section class="scaffold-card scaffold-card--wide">
        <header class="scaffold-card__head">
          <span class="scaffold-card__icon"><CheckCircleOutlined aria-hidden="true" /></span>
          <div>
            <p class="eyebrow">迁移清单</p>
            <h2>本模块需要交付的能力</h2>
          </div>
        </header>
        <ul class="capability-list">
          <li v-for="item in plan.capabilities" :key="item">
            <span aria-hidden="true"></span>
            {{ item }}
          </li>
        </ul>
      </section>

      <section class="scaffold-card">
        <header class="scaffold-card__head">
          <span class="scaffold-card__icon"><CodeOutlined aria-hidden="true" /></span>
          <div>
            <p class="eyebrow">LEGACY REFERENCE</p>
            <h2>旧实现位置</h2>
          </div>
        </header>
        <ul class="reference-list">
          <li v-for="path in plan.legacySource" :key="path">
            <code>{{ path }}</code>
          </li>
        </ul>
      </section>

      <section class="scaffold-card">
        <header class="scaffold-card__head">
          <span class="scaffold-card__icon"><DatabaseOutlined aria-hidden="true" /></span>
          <div>
            <p class="eyebrow">DATA CONTRACT</p>
            <h2>接口 / 数据依赖</h2>
          </div>
        </header>
        <ul class="reference-list">
          <li v-for="api in plan.apiDependencies" :key="api">
            <code>{{ api }}</code>
          </li>
        </ul>
      </section>
    </div>

    <div v-else class="empty-state">
      <strong>该路由尚无可用的迁移底稿</strong>
      <span>请查看 analysis/config/scaffolds.ts 并补充模块范围。</span>
    </div>

    <div class="scaffold-note">
      <strong>里程碑说明</strong>
      <p>
        当前阶段先把 URL、权限键、布局壳、设计 token 与 API 边界打通。这里没有临时的假表格或假写操作；
        业务 CRUD 会按迁移矩阵在 P2 逐页替换为真实接口与真实交互。
      </p>
    </div>
  </DataPage>
</template>

<style scoped>
.scaffold-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(260px, 1fr);
  gap: 14px;
}

.scaffold-card {
  padding: 17px 18px;
  border: 1px solid rgba(11, 74, 102, 0.72);
  border-radius: var(--radius-sm);
  background: rgba(0, 18, 51, 0.36);
}

.scaffold-card--wide {
  grid-row: span 2;
}

.scaffold-card__head {
  display: flex;
  align-items: center;
  gap: 11px;
  margin-bottom: 14px;
}

.scaffold-card__icon {
  display: grid;
  width: 34px;
  height: 34px;
  flex: 0 0 34px;
  place-items: center;
  border: 1px solid rgba(0, 179, 255, 0.3);
  border-radius: 50%;
  background: rgba(0, 179, 255, 0.1);
  color: var(--color-primary-alt);
  font-size: 16px;
}

.scaffold-card__head h2 {
  margin: 2px 0 0;
  color: #eafaff;
  font-size: 15px;
  font-weight: 600;
}

.capability-list {
  display: grid;
  gap: 12px;
  padding: 0;
  margin: 0;
  list-style: none;
}

.capability-list li {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  color: var(--color-text);
  line-height: 1.65;
}

.capability-list li > span {
  width: 6px;
  height: 6px;
  flex: 0 0 6px;
  margin-top: 8px;
  border-radius: 50%;
  background: var(--color-primary-alt);
  box-shadow: 0 0 8px rgba(23, 198, 228, 0.76);
}

.reference-list {
  display: grid;
  gap: 9px;
  padding: 0;
  margin: 0;
  list-style: none;
}

.reference-list code {
  display: inline-block;
  padding: 3px 8px;
  border: 1px solid rgba(11, 74, 102, 0.6);
  border-radius: 3px;
  background: rgba(0, 12, 29, 0.52);
  color: #b4e8ff;
  font-family: var(--font-mono);
  font-size: 11px;
  word-break: break-all;
}

.scaffold-note {
  margin-top: 16px;
  padding: 14px 16px;
  border-left: 2px solid rgba(0, 179, 255, 0.66);
  background: rgba(0, 179, 255, 0.06);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.scaffold-note strong {
  color: #dff9ff;
  font-weight: 600;
}

.scaffold-note p {
  margin: 5px 0 0;
  line-height: 1.75;
}

@media (max-width: 1200px) {
  .scaffold-grid {
    grid-template-columns: 1fr;
  }

  .scaffold-card--wide {
    grid-row: auto;
  }
}
</style>
