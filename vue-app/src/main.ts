import { createApp } from 'vue'
import { createPinia } from 'pinia'
import 'ant-design-vue/dist/reset.css'
import './styles/tokens.css'
import './styles/base.css'
import './styles/antd.css'
import App from './App.vue'
import { i18n, translate } from './i18n'
import { router } from './router'
import { installRouterGuards } from './router/guards'
import { useConfigStore } from './stores/config'
import { useSessionStore } from './stores/session'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(i18n)

const configStore = useConfigStore(pinia)
const configLoaded = await configStore.load()

if (configLoaded) {
  const session = useSessionStore(pinia)
  await session.restore()
  installRouterGuards(router, pinia)
  app.use(router)

  router.afterEach((to) => {
    const base = configStore.config?.title || '人员定位系统'
    const pageTitle = to.meta.titleKey ? translate(to.meta.titleKey) : ''
    document.title = pageTitle && pageTitle !== to.meta.titleKey ? `${pageTitle} · ${base}` : base
  })

  await router.isReady()
}

app.mount('#app')
