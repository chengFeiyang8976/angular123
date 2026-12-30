import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    redirect: '/app/main/mapview',
  },
  {
    path: '/account',
    component: () => import('@/layouts/AuthLayout.vue'),
    redirect: '/account/login',
    children: [
      {
        path: 'login',
        name: 'login',
        component: () => import('@/views/auth/LoginView.vue'),
        meta: { titleKey: 'auth.loginTitle', guestOnly: true },
      },
    ],
  },
  {
    path: '/app',
    component: () => import('@/layouts/ProductShell.vue'),
    meta: { requiresAuth: true },
    children: [
      { path: '', redirect: '/app/main/mapview' },
      {
        path: 'forbidden',
        name: 'forbidden',
        component: () => import('@/views/ForbiddenView.vue'),
        meta: { requiresAuth: true, titleKey: 'common.forbiddenTitle' },
      },
      {
        path: 'main/mapview',
        name: 'mapview',
        component: () => import('@/views/map/MapWorkspaceView.vue'),
        meta: {
          requiresAuth: true,
          titleKey: 'menu.home',
          menuKey: 'home',
          permissions: ['Pages.Tenant.Dashboard'],
        },
      },
      {
        path: 'main/loc/lMaps',
        name: 'maps',
        component: () => import('@/views/ScaffoldView.vue'),
        meta: {
          requiresAuth: true,
          titleKey: 'menu.maps',
          menuKey: '1',
          permissions: ['Pages.LMaps'],
        },
      },
      {
        path: 'main/loc/locationMarkers',
        name: 'markers',
        component: () => import('@/views/markers/MarkersView.vue'),
        meta: {
          requiresAuth: true,
          titleKey: 'menu.markers',
          menuKey: '2',
          permissions: ['Pages.LocationMarkers'],
        },
      },
      {
        path: 'main/loc/customerManager',
        name: 'visitors',
        component: () => import('@/views/ScaffoldView.vue'),
        meta: {
          requiresAuth: true,
          titleKey: 'menu.visitors',
          menuKey: '8',
          permissions: ['Pages.LocationMarkers'],
        },
      },
      {
        path: 'main/loc/statisticInfos',
        name: 'statistics',
        component: () => import('@/views/ScaffoldView.vue'),
        meta: {
          requiresAuth: true,
          titleKey: 'menu.statistics',
          menuKey: '3',
          permissions: ['Pages.StatisticInfos'],
        },
      },
      {
        path: 'main/loc/locAlarms',
        name: 'alarms',
        component: () => import('@/views/ScaffoldView.vue'),
        meta: {
          requiresAuth: true,
          titleKey: 'menu.alarms',
          menuKey: '4',
          permissions: ['Pages.LocAlarms'],
        },
      },
      {
        path: 'main/loc/RangeSetting',
        name: 'zones',
        component: () => import('@/views/ScaffoldView.vue'),
        meta: {
          requiresAuth: true,
          titleKey: 'menu.zones',
          menuKey: '6',
          permissions: ['Pages.LocInspects'],
        },
      },
      {
        path: 'admin/admin-user',
        name: 'admin-users',
        component: () => import('@/views/ScaffoldView.vue'),
        meta: {
          requiresAuth: true,
          titleKey: 'menu.adminUsers',
          permissions: ['Pages.Admin'],
        },
      },
      {
        path: 'admin/organization-units',
        name: 'organization-units',
        component: () => import('@/views/ScaffoldView.vue'),
        meta: {
          requiresAuth: true,
          titleKey: 'menu.organization',
          permissions: ['Pages.Administration.OrganizationUnits'],
        },
      },
      // Legacy routes retained as forward-only redirects. Duplicate implementations are retired.
      { path: 'main/mapLocation', redirect: '/app/main/mapview' },
      { path: 'main/dataview', redirect: '/app/main/mapview' },
      { path: 'main/deviceview', redirect: '/app/main/mapview' },
      { path: 'main/dashboard', redirect: '/app/main/mapview' },
      { path: 'main/realtimelocation', redirect: '/app/main/mapview' },
      { path: 'main/loc/ipCameras', redirect: { path: '/app/main/loc/lMaps', query: { tab: 'cameras' } } },
      { path: 'main/loc/alarmHistories', redirect: { path: '/app/main/loc/locAlarms', query: { tab: 'history' } } },
      {
        path: ':pathMatch(.*)*',
        name: 'app-not-found',
        component: () => import('@/views/NotFoundView.vue'),
        meta: { requiresAuth: true, titleKey: 'common.notFoundTitle' },
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/views/NotFoundView.vue'),
    meta: { titleKey: 'common.notFoundTitle' },
  },
]

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior: () => ({ top: 0 }),
})
