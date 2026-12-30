import type { Pinia } from 'pinia'
import type { Router } from 'vue-router'
import { useSessionStore } from '@/stores/session'

export function installRouterGuards(router: Router, pinia: Pinia): void {
  router.beforeEach(async (to) => {
    const session = useSessionStore(pinia)
    if (!session.initialized) await session.restore()

    if (to.meta.requiresAuth && !session.isAuthenticated) {
      return {
        name: 'login',
        query: { redirect: to.fullPath },
      }
    }

    if (to.meta.guestOnly && session.isAuthenticated) {
      return { name: 'mapview' }
    }

    const requiredPermissions = to.matched.flatMap((record) => record.meta.permissions ?? [])
    if (requiredPermissions.length > 0 && !session.hasAllPermissions(requiredPermissions)) {
      return { name: 'forbidden' }
    }
    return true
  })
}
