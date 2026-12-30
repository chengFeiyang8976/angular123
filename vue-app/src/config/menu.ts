export interface AppMenuItem {
  id: string
  labelKey: string
  routeName: string
  permissions: string[]
}

/**
 * The seven visible product entries mirror the legacy theme12 top menu.
 * Permission keys are provisional (lifted from the legacy menu/route config)
 * and must be confirmed against the current backend authorization matrix.
 */
export const mainMenuItems: AppMenuItem[] = [
  { id: 'home', labelKey: 'menu.home', routeName: 'mapview', permissions: ['Pages.Tenant.Dashboard'] },
  { id: '1', labelKey: 'menu.maps', routeName: 'maps', permissions: ['Pages.LMaps'] },
  { id: '2', labelKey: 'menu.markers', routeName: 'markers', permissions: ['Pages.LocationMarkers'] },
  { id: '8', labelKey: 'menu.visitors', routeName: 'visitors', permissions: ['Pages.LocationMarkers'] },
  { id: '3', labelKey: 'menu.statistics', routeName: 'statistics', permissions: ['Pages.StatisticInfos'] },
  { id: '4', labelKey: 'menu.alarms', routeName: 'alarms', permissions: ['Pages.LocAlarms'] },
  { id: '6', labelKey: 'menu.zones', routeName: 'zones', permissions: ['Pages.LocInspects'] },
]

export const adminMenuItems: AppMenuItem[] = [
  { id: 'adminUsers', labelKey: 'menu.adminUsers', routeName: 'admin-users', permissions: ['Pages.Admin'] },
  {
    id: 'organization',
    labelKey: 'menu.organization',
    routeName: 'organization-units',
    permissions: ['Pages.Administration.OrganizationUnits'],
  },
]
