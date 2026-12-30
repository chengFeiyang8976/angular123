export interface ModuleScaffold {
  phase: string
  summary: string
  capabilities: string[]
  legacySource: string[]
  apiDependencies: string[]
}

/**
 * Temporary metadata for routes whose Vue pages are queued after the P1
 * foundation milestone. These pages are real routes guarded by permissions;
 * only their business UI is still pending.
 */
export const moduleScaffolds: Record<string, ModuleScaffold> = {
  maps: {
    phase: 'P2 · 首批业务页',
    summary: '地图设置与摄像机设置双 Tab：替换旧版 lMaps 页面，并统一吸收重复的 ipCameras 页面。',
    capabilities: [
      '地图分幅 / 标定参数 / 底图文件与 A* 黑白图上传',
      '摄像机 RTSP、默认播放、位置、围栏与启用状态',
      '.ini 批量导入与地图关联资源约束',
      '统一地图选择器与像素/GeoJSON 坐标转换工具',
    ],
    legacySource: ['src/app/main/loc/lMaps', 'src/app/main/loc/ipCameras'],
    apiDependencies: ['LMapsService', 'IpCamerasService', '/File/ImportMapInfoFromInt'],
  },
  visitors: {
    phase: 'P2 · 首批业务页',
    summary: '访客查询：按到院日期与人员筛选，导入 MAC/RFID，查看访客轨迹跳转。',
    capabilities: [
      '日期 / 人员筛选、服务端分页与空态',
      'Excel 导入 MAC 与 RFID',
      '列表与历史轨迹跳转（ISO 时间参数）',
      '替代 60s 全量轮询的按需刷新',
    ],
    legacySource: ['src/app/main/loc/customerManager'],
    apiDependencies: ['CustomerManageService.getAll', '/File/ImportMacAndRFID'],
  },
  statistics: {
    phase: 'P2 · 首批业务页',
    summary: '统计规则管理：地图 + 区域 + 时间 + 组织/标签树，替换固定 9999 条不分页的旧列表。',
    capabilities: [
      '区域统计规则 CRUD 与标准分页',
      '地图/区域绘制编辑器（OpenLayers 10，地图编辑专用）',
      '开始/结束时间与区域 GeoJSON 的明确 schema',
      '标签 / 组织选择器复用',
    ],
    legacySource: ['src/app/main/loc/statisticInfos'],
    apiDependencies: ['StatisticInfosService', 'LMapsService.getLMapForView'],
  },
  alarms: {
    phase: 'P2 · 首批业务页 + P3 实时联调',
    summary: '报警设置与报警查询双 Tab：规则表单的地图围栏、类型联动与历史处理。',
    capabilities: [
      '报警类型联动的规则编辑器（含越界 16 坐标专用 schema）',
      '监视方式 5 位开关的枚举化与单测',
      '报警历史查询、行内处理、权限与未读计数',
      'SignalR 的 alarmHistoryLocation / isUpdateState 刷新',
    ],
    legacySource: ['src/app/main/loc/locAlarms', 'src/app/main/loc/alarmHistories'],
    apiDependencies: ['LocAlarmsService', 'AlarmHistoriesService', 'DataViewService.uplaodDataControlCard'],
  },
  zones: {
    phase: 'P2 · 首批业务页',
    summary: '区域设置：定位、吸附、优化、模拟、设备区域与点位，统一区域类型与多边形编辑器。',
    capabilities: [
      '8 类 RangeType 与多边形/点位地图编辑',
      '区域删除前关联校验与保存错误处理',
      '优化区域“先删后建”改为原子请求或后端事务',
      '权限/只读模式与操作日志',
    ],
    legacySource: ['src/app/main/loc/rangeSetting'],
    apiDependencies: ['ExamineAreaSettingService', 'RangeSettingService.getOptimization*'],
  },
  'admin-users': {
    phase: 'P2 · 权限与账号',
    summary: '定制用户管理：重构用户、操作角色、显示角色三套模型，去掉硬编码密码与冲突的菜单编号。',
    capabilities: [
      '用户新增/编辑：密码重置走专门流程，编辑不清空未展示字段',
      '操作角色与菜单权限字典由后端返回（替代前端硬编码编号）',
      '显示角色：地图区域 + 组织范围编辑器',
      '电焊机绑定校验开关拆分到设备模块',
    ],
    legacySource: ['src/app/admin/admin-user'],
    apiDependencies: ['UserService', 'MenuService', 'AccordingRoleService', 'OrganizationUnitService'],
  },
  'organization-units': {
    phase: 'P2 · 权限与账号',
    summary: '组织机构管理：先完成组织树 CRUD，再按产品确认挂载成员与角色管理。',
    capabilities: [
      '组织树加载、新增、重命名、拖动移动、删除',
      '组织变更后刷新 marker 树并通知依赖方',
      'Excel 导入导出与后端权限校验',
      '成员/角色面板是否继续使用待产品确认',
    ],
    legacySource: ['src/app/admin/organization-units'],
    apiDependencies: ['OrganizationUnitService', '/File/ImportGroupInfoFromInt'],
  },
}
