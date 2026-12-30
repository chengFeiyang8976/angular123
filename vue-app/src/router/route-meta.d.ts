import 'vue-router'

export {}

declare module 'vue-router' {
  interface RouteMeta {
    titleKey?: string
    requiresAuth?: boolean
    guestOnly?: boolean
    permissions?: string[]
    menuKey?: string
  }
}
