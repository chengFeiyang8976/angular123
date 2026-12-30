# 05 Vue 重写方案与迁移路线

> 前置阅读：`README.md`、`01` 架构、`02` 功能、`03` UI、`04` 数据。本文给出可执行的目标架构、范围矩阵、阶段与验收门禁；工作量是相对量级，需在 P0 后端/引擎 PoC 后再定排期。  
> **核心原则：保留业务规则和数据契约，重做实现；先隔离不可替代的旧引擎，不把旧代码/problems 1:1 搬进 Vue。**

## 1. 重写目标与非目标

### 1.1 目标（首期 MVP）

- 以 **theme12 产品壳** 为唯一首期运营壳，支持 7 个菜单页 + 右上用户/组织管理：登录 → 地图工作台（mapview）→ 地图/标签/统计/访客/报警/区域 → 用户/组织管理。
- 做到 URL 兼容（保留书签/外部链接可达，废弃 URL 有明确重定向）、核心业务流程等价、权限由服务端兜底、实时/报警/视频可用、兼容既有后端。
- 建立新的类型化边界：Vue 组件 → Pinia/Composables → typed API/Realtime/MapEngine 适配层；旧 Angular 代码仅作迁移参考，不成为新工程的“隐藏依赖”。

### 1.2 非目标（首期默认不做，需确认才加）

- 不重写 11 套 Metronic 主题、不移植主题切换系统（online 若明确还要主题定制再另议）。
- 不默认重写多租户 Host 后台（租户/版本/订阅/发票/语言/支付/安装/演示组件）；保留必需的路由重定向或“仅管理员可用”的最小设置页。
- 不重写聊天/桌面通知/原 ABP 资料/关联账号弹窗全套，除非合同有明确需求。
- 不直接把 `.Vue` 组件和 `Starter2d`/`htengine3d`/`WSAvcPlayer` 混写；通过 `MapEngine`/`VideoProvider` 接口隔离。
- 不沿用 `IsIframe` 免登录、`cadmin/C@123`、`pdfygl/Admin123456`、`qwertyuiop`、superUser 用户名白名单、`menuOrder` 隐藏按钮作为权限方案。

## 2. P0：先把基线变成“可验证的真相”

> 当前工作区不能构建，不能以“源码看起来如此”直接开工 Vue。P0 完成前，任何坐标/引擎/实时协议决定都是猜测。

1. **恢复干净仓库**：按 `analysis/inventory/zero-files.csv` 从 `../angular123.zip` 恢复 112 个 NUL 文件到原始 `src`（或直接解压干净目录）；校验 `tsconfig.json`、`main.ts`、`service-proxies.ts` 等可读。保留 `analysis/` 分析材料。
2. **老环境构建/运行**：Node 12/14 + `node_modules`（Angular 8/CLI 8；如 `npm ci` 受 peer 冲突，使用 `npm ci --legacy-peer-deps` 或复用现有 node_modules）。跑 `ng build --prod`、`ng serve`，先修复仅由缺失 `src/metronic`/输出路径等造成的问题，不动业务逻辑。记录已知 baseline bug（4K、缺图、iconfont 缺字等）。
3. **连接真实后端并录基线**：通过可访问的后端 Swagger/抓包核对 `nswag/service.config.nswag`；至少录制：
   - `appconfig*.json`、`GET /AbpUserConfiguration/GetAll`、`GET /api/services/app/Session/GetCurrentLoginInformations`；
   - `GET /api/services/app/OrganizationUnit/GetOrganizationUnitsWithMarkers` 的完整样例（尤其 marker 的 `id` 是否 0、`mac`/`identifyID` 前缀、`locationMaker` 字段）；
   - `LMaps/GetMapList`、`DataView/GetCustomerTodayInfo`、`DataView/GetTodayCustomerList`、`DataView/GetAlarmIsComplete`、`AlarmHistories/GetAll`；
   - 2D/3D SignalR 的真实 `getLocationMessage`/`statisticsMessage`/`alarmMessage` 样本（含 `monitorStyle`）；
   - 引擎初始化回调的 `res[]`/`res.data[]` 以及 2D `mapcode`、3D `MapCode`↔engine sceneId 实际值。
4. **基线截图/录屏**：在 1366×768、1920×1080、2560×1440、3840×2160 与 100/125/150% 缩放下，截取登录、mapview（2D/3D 开/关、报警弹窗、视频弹窗、访客条）、列表页、编辑弹窗、admin-user、org、告警查询；记录 `highDefinition` 无效、icon 缺字、默认可见性等运行时事实。若没有可连后端/3D 资源，至少截空态/登录并写清限制。
5. **范围与安全拍板**：和产品/后端确认第 8 节迁移矩阵、`menuOrder` 字典、隐藏路由是否保留、3D/视频/照明是否首期、多租户/支付是否保留。安全整改项（取消免登录/硬编码）单独列票并获认可。
6. **PoC 三件套（少量时间，写入风险报告）**：
   - 在空白 Vue 3 页面加载 `Starter2d`（或封装 iframe 宿主）并初始化一个场景、显示一个点；
   - 在 Vue 下加载 `htengine3d` 一个模型/场景，验证事件→Vue 通信、dispose；
   - 连接真实 SignalR（旧 `@aspnet/signalr` 或新客户端）接收 10 条位置 + 1 条 alarmMessage。
   任一项不通，先解决/调整范围，不把问题带进业务开发。

**P0 退出标准**：旧项目可构建运行 + 关键 payload/引擎回调有样例 + 范围确认 + 三项 PoC 有结论 + baseline 截图/问题清单。

## 3. 目标技术栈与工程结构

### 3.1 推荐栈（可按团队替换，但原则不变）

| 关注点 | 建议 | 说明/取舍 |
|---|---|---|
| 框架/构建 | Vue 3.5+、Vite 6/7、TypeScript 5+、`<script setup lang="ts">` | 不沿用 Angular CLI/View Engine；enforce TS strict |
| 路由/状态 | Vue Router 4、Pinia（含 `pinia-plugin-persistedstate` 仅用于 UI 偏好） | 权限/业务状态不靠 localStorage 作为事实源 |
| UI 库 | **Ant Design Vue 4 或 Element Plus 2 二选一**（建议 Ant Design Vue，接近原 ng-zorro/后台表格迁移认知） | 仅用作管理页表单/弹窗/表格/下拉/日期等“底座”；产品大屏/地图自建 cockpit 组件，不再引 PrimeVue/BootstrapVue |
| HTTP/类型 | Axios 或 ofetch + OpenAPI 生成（`openapi-typescript` + `openapi-fetch` / `orval` / `hey-api` 均可） | 重新从真实 Swagger 生成；手写 wrapper 做 auth/tenant/错误/上传下载；不要复用 52k 行 NSwag class |
| 实时 | `@microsoft/signalr` 7/8 **先验证与后端协议**；若旧 ASP.NET Core SignalR 2.1 不兼容，则封装 `@aspnet/signalr 1.1.4` 为 LegacyTransport 适配器 | 单 ConnectionManager；类型化 payload；token 尽量用 header/accessTokenFactory，短期才兼容 query |
| 图表 | ECharts 5 + `vue-echarts` 或自建 `useECharts` | 统一主题 token、resize/dispose；删 ngx-charts/ng2-charts/flot |
| 地图编辑 | OpenLayers 10（仅管理页编辑器/可选 2D 重写） | 主地图 2D `Starter2d`、3D `htengine3d` 先用适配器；不直接复用旧 OL 残留 |
| 日期 | dayjs 或保留 moment 经封装；统一 ISO/时区约定 | 先确认后端时间格式，不再写 +8h |
| 图标 | Iconify/`unplugin-icons` 或本地 SVG sprite | 建立旧 icon class→SVG 映射；补 12 个缺字 |
| 测试 | Vitest + Vue Test Utils、Playwright、axe-core；MSW/Mock Service Worker 模拟 ABP API（可选） | 合同快照 + 坐标/报警纯函数黄金测试 + E2E + 视觉回归 |
| 质量 | ESLint/Prettier、Stylelint、TypeScript strict、CI | 禁止 `any` 扩散；API/DTO 类型先收紧 |

> 依赖版本以创建工程时最新 LTS 为准；核心是不再要 Angular 8/TS3.4/旧 View Engine 和无法对齐的 ng-zorro 11。

### 3.2 目标目录（建议）

```text
src/
  main.ts
  App.vue
  app/
    router/
      index.ts, routes/{auth,main,admin}.ts, guards.ts, route-meta.d.ts
    layouts/
      ProductShell.vue (theme12), AdminLayout.vue, AuthLayout.vue
    features/
      auth/ login, 2fa(optional)
      map-workspace/ MapWorkspace.vue, panels/{AlarmPanel,PeoplePanel,VideoPanel,AreaStats,VisitorDock}.vue,
                     engine/{MapEngine.ts, Starter2dAdapter.ts, Ht3dAdapter.ts, OpenLayersEditorAdapter.ts, video/VideoProvider.ts}
      markers/ maps/ cameras/ alarms/ zones/ statistics/ visitors/ history/ reports/
      lighting/ devices/ work-orders/ organization/ admin-users/
    components/
      layout/ (PageHeader, PanelTitlePill, MapSideRail, DockBar)
      data/ (DataPage, AppTable, AppPagination, EmptyState, LoadingBlock, ErrorBlock)
      form/ (AppDialog, ConfirmDialog, UploadField, MapPolygonField, MapPointField, OrgPicker, MapPicker, MarkerTree)
      charts/ (EChart, chartTheme)
    stores/ config.ts session.ts org.ts maps.ts realtime.ts alarms.ts visitors.ts ui.ts ...
    api/ http.ts, generated/{remote,light}.ts, modules/{...}.ts, files.ts
    realtime/ connectionManager.ts, channels.ts, normalizers/{location,alarm}.ts
    utils/ map/{projection,geojson,mapCode}.ts, time.ts, polling.ts, validators.ts
    styles/ tokens.css, base.css, layers.css, cockpit.css, auth.css
  public/legacy-engine/ (或独立静态服务，P0 决定；原混淆引擎/模型资源)
  locales/zh-CN.json
```

## 4. 路由、壳与权限

### 4.1 路由保留/重定向策略

- 保留产品核心 URL：`/`, `/account/login`, `/app/main/mapview`, `/app/main/loc/{lMaps,locationMarkers,customerManager,statisticInfos,locAlarms,RangeSetting}`, `/app/admin/admin-user`, `/app/admin/organization-units`；不在首期变更大小写（`RangeSetting` 保持原拼写，另加小写 alias 如需要）。
- 退役/重复 URL 先做 301/前端 redirect，不直接 404：
  - `/app/main/mapLocation`、`/app/main/dataview`、`/app/main/deviceview` → `/app/main/mapview`（或根据产品决定把 `dataview` 保留旧图表页的只读入口）；
  - `/app/main/loc/ipCameras` → `/app/main/loc/lMaps?tab=cameras`；
  - `/app/main/loc/alarmHistories` → `/app/main/loc/locAlarms?tab=history`；
  - `/app/main/dashboard`、`/app/main/realtimelocation` → `/app/main/mapview` 或下线（需确认）；
  - 隐藏设备/照明/巡检/报表/考勤/轨迹路由：按 8 节决策逐项“迁移/重定向/退役”。
- 路由 `meta`：`{titleKey, requiresAuth, permissions: string[], anyPermissions?, layout:'product'|'admin'|'auth', keepAlive?: boolean, breadcrumb?}`；`permission` 由后端返回权限动态匹配；菜单由一份 typed config 生成（不再 4 份硬编码数组）。
- `returnUrl` 继续支持但必须校验站内相对路径（避免开放重定向）；`ss`/`impersonationToken`/`switchAccountToken`/tenant 流程由 auth module 明确实现；**不复制 `IsIframe` 全局免登录**。若客户 iframe 集成确实需要免登录，设计受控 SSO 流程/后端短期票据，只对白名单嵌入域有效。
- 页面级权限：不要让 main 页面的权限为空作为默认；按产品重新列权限矩阵；无权限跳“403 页面”，不要固定跳 dataview。

### 4.2 壳与主题

- `ProductShell` = theme12 结构：顶部 header（当前菜单标题下拉/系统标题/时钟日期/用户菜单）、内容 `<router-view>`、全局 overlay 层（告警弹窗、视频 teleport、全局 loading）。
- 只保留一个产品主题（cockpit）+ AuthLayout；AdminLayout 同样深色 token，不再动态注入 Metronic theme bundle。主题/品牌字段从 runtime config 或 tenant branding API 来。
- 把 clock、菜单、当前标题、用户下拉从旧 layout 的 700 行业务解析中拆出：`useClock`、`MenuBar`、`UserMenu`；报警解析搬到 alarm store/service。
- 侧栏/抽屉用自研组件；不要引 Metronic/jQuery 插件控制 DOM。`PerfectScrollbar` → 原生滚动 + 自定义 scrollbar 样式。
- 路由复用：Vue `<KeepAlive :include="['MapWorkspace']">` 或 `route.meta.keepAlive`；onDeactivated 暂停轮询/视频并断开或降频订阅；onActivated 重新拉统计；不要在路由离开后让引擎/计时器孤儿化。

## 5. 状态与数据层设计

### 5.1 Pinia stores（声明边界）

| Store | 责任/主要 state | 不应放入的内容 |
|---|---|---|
| `useConfigStore` | `RuntimeConfig`（各 baseURL/flag/version）、ABP settings（title/copyright/theme/crossIsOpen/work/alarm type）、feature flags；启动时校验 | DOM/地图对象 |
| `useSessionStore` | user、tenant、application、permissions Set、menuOrder、`isAuthenticated`、`hasPermission()`、login/logout/refresh/tenant switch | 弹窗 UI 状态 |
| `useOrgStore` | 原始 `markerOrgItems`、标准化树、`byId/byMarkerId/byMac`、当前显示范围 orgIds、loading/error/stale；替代 markerTreeData | 地图引擎实例；树的高频位置属性可放 realtimeStore 或 `markRaw` meta |
| `useMapsStore` | `lMaps[]`、mapTree、`activeBusinessMapId`、`engineSceneIdByMapCode`、坐标投影/分层开关、cameras/fences/regions | 2D/3D engine 实例 |
| `useRealtimeStore` | `positions: Map<id, PersonPosition>`、online/offline counts、statistics/areas、lastUpdated、source connection state | 每秒变化的全量树深拷贝 |
| `useAlarmStore` | 未读告警、当日告警列表、按类型计数、正在显示的 toast/audio/video-link/声光状态、alarm deal 状态 | 报警解析分支塞在 layout |
| `useVisitorStore` | 今日访客统计、三模式列表、搜索、trace 标记、严控对象 | DOM class 操作 |
| `useUiStore` | 侧栏展开、访客条展开、面板显示、density/theme、全局 loading队列、toast 队列（也可用组件库 message） | 业务数据 |
| 领域 store（按需） | `useLightingStore`、`useDeviceStore`、`useWorkOrderStore`；用到才建，避免首屏加载所有 API | — |

**实现要点**：

- 实时 `positions` 高频更新建议放 `shallowReactive`/`markRaw` 的 MapController + 只在聚合数据更新时触发 Vue 渲染；Pinia 中存简洁状态，不把 OpenLayers/引擎对象变成深层 reactive Proxy（用 `markRaw`）。
- `orgStore` 的数据抓取用一个 async `loadOrgMarkers(force?)` + staleTime；`abp.origin.update` 改为 `orgStore.invalidate()` / `refresh()`；所有组件订阅 store，不再各自写 localStorage。
- 若需要兼容旧页/外部脚本，提供 `legacyStorageBridge` 只写不读或带开关；目标版本不再让业务依赖 `localStorage` 做事实源。

### 5.2 API 层

1. **从后端 Swagger 生成** `remote`/`light` 类型和客户端；用它校对 `inventory/api-methods.csv`。生成器不支持的 `Observable<void>` 实际返回 JSON 的 light 服务，手写类型修正并加运行时 schema（zod/Valibot，可选）。
2. `http.ts`：按 base 分实例；请求拦截加 Bearer、`Abp.TenantId`（若仍需 cookie/header）、`.AspNetCore.Culture`；401→refresh/login、403→无权限、422/ABP error→i18n toast；取消/超时；幂等 GET 去重（SWR 可选）。
3. 文件：`uploadFile(file,{url,fields,onProgress})`（FormData、Bearer、错误）、`downloadBlob(url)`（处理 Content-Disposition、文件名、token）；禁止页面里直接 `<a href="/File/...">`（除非临时兼容并加说明）。
4. 请求方法签名规范：分页统一 `PageQuery{page,pageSize}` → 适配旧 `SkipCount=(page-1)*pageSize`；**切页公式必须单测**（旧代码普遍错误，不要“照旧”）。
5. DTO 转换：不用 moment 对象进出组件；在 API 边界将日期转换为 ISO/dayjs，必要时保留 moment 适配旧输出。`mapcode`/ID/空字符串/null 做明确 normalize。

### 5.3 配置管理

- `RuntimeConfig` schema（Zod）包含 04 文档全部字段，**开发/生产分别完整**：base URLs、flags（默认值 + 校验）、version、locale mapping、linkList 等。生产缺失旧字段时 fail-fast 或显式默认（禁止默默 undefined）。
- 启动顺序：`loadRuntimeConfig()`（fetch `/appconfig.json`）→ `loadAbpUserConfig()` → `loadSession()` → mount app/router；失败显示可重试错误页，不进入半初始化壳。
- 运行时可热更新只用于标题/公告等非结构性字段；主题/租户变化走重新加载 session/theme 或页面 reload（先与后端对齐）。

## 6. 实时、报警与地图引擎设计

### 6.1 Realtime ConnectionManager

```text
ConnectionManager
 ├─ hub('location')       -> typed events: LocationEvent, StatisticsEvent, OfflineEvent, HeartRateEvent
 ├─ hub('alarmLocation')  -> AlarmMessageEvent
 ├─ hub('alarmHistoryLocation') -> AlarmStateEvent
 └─ hub('chat')           -> 可选，首期不接
订阅者：MapEngineAdapter、realtimeStore、alarmStore、videoStore
```

- 一个 hub 一个连接、一个重连循环（指数退避 + jitter，最大间隔/最大次数可配），连接 state 进 Pinia；`document.visibilitychange` 恢复/降频；登录/租户切换/退出时重建或 stop；组件 `onScopeDispose` 注销订阅而不是 stop 连接（连接引用计数归零才停）。
- **先解决事件错配**：以 P0 抓包为准，决定后端是 `getShenYanHeartMessage` 还是 `getLocationXinLvMessage`/`FaceRecognitionMessage`；如果后端会补发，更新 normalizer 映射并写契约测试；没补发就去掉死监听/死 UI。
- 认证：新 SignalR 客户端尽量用 `accessTokenFactory`/header；若必须兼容旧 `enc_auth_token` query，限定 HTTPS、短生命周期 token、日志脱敏，并列为安全债。
- 类型化事件：`normalizeLocation(raw, variant:'2d'|'3d')`、`normalizeStatistics`、`normalizeAlarm(raw)`；保留未知字段日志采样，不用 `parseInt(undefined)` 产出 NaN。

### 6.2 报警链路（从 theme12 拆出来）

1. `alarmLocation` 收到 `alarmMessage` → `normalizeAlarmEvent(raw)` 得到：
   ```ts
   interface AlarmEvent {
     cmd: string; alarmName: string; alarmTime: string;
     mac?: string; personLabel?: string; personCount?: number;
     peopleMapCode?: number; raw: unknown;
     monitorStyle?: { video:boolean; ui:boolean; sound:boolean; popup:boolean; light:boolean };
   }
   ```
2. `useAlarmStore.handle(event)`：更新 unread/records；`alarmActions` 触发 toast、音频（用户手势解锁 audio context）、弹窗/地图联动、声光标志；`alalrm.sos`/`alalrm.monitor`/`alarm.info` 用直接 store/事件总线替代字符串。
3. `monitorStyle` 以 04 文档的 0..4 索引为待确认协议；实现时用单个常量映射 + 单测覆盖 32 种组合；若产品确认“界面/声音…”旧含义，重写中修正。
4. 报警处理：`alarmStore.deal(id,{content,user})` 调 `editlarmContentNoUer`（注意拼写，按后端），成功后刷新列表/未读；字段 trim/长度/错误处理；历史查询走 API 分页。
5. 实时 `alarmHistoryLocation/isUpdateState` → alarm query store refetch/失效，不直接触发未知事件。

### 6.3 地图引擎适配（重写成败关键）

```ts
interface MapScene { engineId: number | string; businessMapId?: number; label: string; }
interface MapPoint { id: string; sceneId: number | string; type: string; x: number; y: number; z?: number; connect?: boolean; }
interface MapEngine {
  init(container: HTMLElement, options: EngineInitOptions): Promise<MapScene[]>;
  changeScene(scene: MapScene): void;
  setPoints(points: MapPoint[]): void;
  offline(id: string): void;
  setPersonInfo(info: PersonInfo): void;
  updatePersonInfo(info: PersonInfo): void;
  showPersonTag/tagOff(id): void;
  drawFence(fence: Fence): void; cancelFence(id: string): void;
  resetView(): void; applyRotate?(speed: number): void; stopRotate?(): void;
  dispose(): void;
  on<K extends keyof MapEngineEvents>(event: K, cb: (payload: MapEngineEvents[K])=>void): Unsubscribe;
}
```

- `MapWorkspace.vue` 只注入 `MapEngine` 接口、渲染 map container 和 UI overlays；2D `Starter2dAdapter`、3D `Ht3dAdapter`/`LegacyStarter3dAdapter` 实现它。若直接 import 混淆 JS 在 Vite 中不可行，退到 **iframe 宿主**：`legacy-engine-host.html` 用原生脚本初始化引擎，Vue 通过 `postMessage` RPC（带 requestId）调用接口；`iframe` 与主应用隔离 DOM/CSS/全局变量，代价是首屏和通信序列化。P0 PoC 两选一。
- **业务地图 code ↔ 引擎 sceneId**：引擎 init 返回 scene 列表，建立 `Map<number, engineId>`；`MapCode-1` 等不写进业务组件，只在 normalizer 中处理，并以真实数据生成黄金表。
- `MapWorkspace` 功能拆分：
  - `MapCanvas`（引擎）、`MapToolRail`（9 工具 + 动态工具，按 id 分派不是 index）、`FloorSwitchBar`、`LeftAlarmRail`、`RightPeopleVideoAreaRail`、`VisitorDock`、`AlarmDealDialog`、`PersonDetailDialog`、`OrgDialog`、`VideoWindowLayer`。
  - 面板显示/隐藏/折叠进 `useUiStore`；模型切换失败/加载进度/连接状态呈现给用户。
  - 2D 与 3D 都经适配器；2D 的额外灯控（map-location）作为可选 LightingPanel，不建第二个地图页。
- **2D 替换选项（仅为后续技术债）**：若决定弃用 Starter2d，建立 POC 用 OpenLayers 10 静态像素投影或纯 Canvas（人员图标、标签、围栏、场景切换、离线、A* 等）；需具备等价能力+性能测试+许可/模型资源评估后才排期，不在首期承诺。
- **3D**：首期按客户是否要求决定：若必须，适配器复用 htengine3d（首选 mapview 新路径）；旧 Starter 3D 只用于兼容旧页/旧模型，不双维护。材质/模型资源独立 CDN，懒加载；记录资源清单及许可。
- **视频**：`VideoProvider` 接口，`WsavcVideoProvider` 与 `IframeVideoProvider`；`VideoWindowLayer` 用 `<Teleport>` 管理 1 主 + 4 单窗 + 4 邻路，拖拽用 pointer events 自己实现，不往 `document` 叠监听；onUnmounted/关闭必须清理 `WSAvcPlayer` 并调用 `MonitorService.killMonitor`（修复 localhost 硬编码，以配置为准）。`WSAvcPlayer` 若必须全局脚本，动态 `loadScript` 并只加载一次。

### 6.4 轮询策略

- 用统一 `usePolling`（可放 store action 内）：`immediate`, `intervalMs`, `pauseOnHidden`, `pauseOnDeactivated`, `errorBackoff`, `AbortController`；不把 `setInterval` 局部化在组件里。
- 先与后端确认：有了 location SignalR，哪些（20s 统计/访客/ alarms）仍需 HTTP 轮询？能降频/改用推送就降；保留的周期可配置，隐藏标签页降频，离开地图停止。
- 列表页 60s 刷新改为复用 `useQuery`/store 的 `invalidate`；用户操作后精准刷新而非定时全量，减少 50 次/分的接口噪音。

## 7. UI 设计系统与组件落地

1. **token 先写文件**：`tokens.css` 用 03 文档的 primitive/semantic 表，ECharts theme、Tailwind/UnoCSS（若用）均引用 CSS vars；不允许页面再写 #000F2A/#00B3FF 魔法值。
2. **UI 组件映射**（建议）：
   - PrimeNG p-table/p-paginator → Ant Design Vue `a-table` 或自建 `AppTable`（服务端分页/排序/空态/错误态/加载；固定 30px 行高、深色 header，替代 cellspacing 表）。
   - PrimeNG p-dialog/bsModal → `a-modal` 或统一 `AppDialog`（focus trap/ESC/footer 统一）；SweetAlert2 confirm → `Modal.confirm`/`AppConfirmDialog`。
   - p-dropdown/p-calendar/p-fileUpload/p-tree → UI 库 Select/DatePicker/Upload/Tree；org/marker/map 选人选择器由业务组件包一层 `OrgPicker`/`MarkerPicker`/`MapPicker`。
   - ngx-bootstrap datepicker → UI 库 DatePicker（locale 跟随 i18n）；不要同时装两套。
   - perfect-scrollbar → CSS overflow + 自定义滚动条；ngx-spinner → 顶层 loading store + 局部 spin；PrimeNG toast → UI 库 message + 全局 AlarmToast。
   - ECharts 4/ngx-echarts → ECharts 5 + `EChart.vue`（自动 resize/dispose，option builder 使用 token）。
   - ngx-openlayers → 删除（只用于原型），管理页直接 OL 10。
3. **产品自定义组件**：`ProductShell`、`PanelTitlePill`、`MapSideRail`、`KpiCounter`（可选翻牌用 CSS 动画而非 DOM transform 10 位数字）、`VisitorCard`、`FloorSwitchBar`、`AlarmDock/Toast`、`StatusDot`、`TableToolbar`、`ListPage`、`FormGrid`。先做 Storybook/Histoire 展示，再业务用。
4. **布局/响应式**：沿用主题12 header 外观但用 CSS Grid `grid-template-rows:auto 1fr`；内容无需每页 `padding-top:96`。`min-width:1360` 是否保留需产品拍板；默认设计基准 1920×1080，最小 1366 宽可横向滚动；4K 用 `data-density`/root font-size token 缩放，不复制 CSS。地图侧栏可折叠并持久化在 UI store。
5. **可访问性**：form label、error `aria-describedby`、按钮而非 `<a href="javascript:;">`、图标按钮 `aria-label`、dialog title/ESC/focus trap/return focus、表格语义/caption、toast aria-live、颜色对比 4.5:1、键盘可操作（地图/面板/菜单至少可 Tab）。将其纳入 CI axe。
6. **文案/品牌**：所有标题、菜单、平台 name、copyright、客户标题进 `locales/zh-CN.json` + runtime config/tenant branding；不再用注释换客户；默认中文，预留 i18n API 兼容 ABP 语言键。
7. **资产**：按 03 §6 分层 brand/ui/scene；首期只搬当前 theme12 + mapview 用到的图，清理/重画位图卡片；场景模型与引擎资源放独立静态域名（版本化），不随 JS 主包发布；补齐 People/2/3 或移除缺省引用；重做 SVG 图标映射。

## 8. 逐模块迁移矩阵

> 优先级：P0=上线必需；P1=首批业务页；P2=条件/第二阶段；P3=退役或另行排期。风险 H/M/L 是相对值，需 P0 后复核。

| 模块/路由 | 目标（Vue） | 优先级 | 风险 | 依赖/前置 | 备注与验收 |
|---|---|---|---|---|---|
| 登录/会话/守卫 | AuthLayout + LoginView；session/config store；2FA 如需 | P0 | H（安全/协议） | 后端 token/租户/culture 协议确认 | 保留 returnUrl；移除 iframe 全局放行/硬编码；Token 存储策略先与后端安全评审；验证码、错误提示、2FA 可选 |
| theme12 产品壳/菜单/时钟/用户下拉 | ProductShell + typed menu config | P0 | M | 菜单/权限确认；标题/版权 settings | 7 菜单 + 右上入口；按 menuOrder 新字典；兼容 1360 外观；报警/故障 toast 从 layout 拆出 |
| 全局配置/ABP 接入 | `configStore` + startup pipeline + http wrapper | P0 | H | 完整 dev/prod appconfig、Swagger/接口抓包 | 缺失字段 fail-fast/默认显式；ABP cookie/header 兼容；有错误重试页 |
| `/app/main/mapview` 实时定位工作台 | MapWorkspace + MapEngine 适配器 + alarm/realtime/org stores | P1 | **H** | P0 PoC 引擎/信号R/3D 范围；真实 payload/地图 code 映射 | 不含旧图表面板/旧树；当前活动功能逐项验收：告警环、告警/历史视频、告警记录/处理、人员 4KPI、实时视频、区域统计、楼层切换、访客三模式、轨迹/严控/四摄/标记详情/充电/组织/加载；2D 必过，3D/视频按范围 |
| `/loc/RangeSetting` | RangeSettingPage + MapEditor | P1 | M | OL 10 编辑 PoC；坐标 y 翻转/分图约定 | 多边形 CRUD、区域类型、地图/Marker/Org picker；优化 tab 入口是否保留先确认；统一 GeoJSON schema |
| `/loc/lMaps`（地图+摄像机） | MapsPage (tabs) + MapPicker/CameraEditor | P1 | H | 标定公式/上传接口/8 分图/文件路径 | 移植 `splitTypeChange`、`related*` 计算、`correctRegionY`；导入 .ini；上传带 Bearer；合并 ipCameras；验证地图删除约束 |
| `/loc/locationMarkers` | MarkersPage + OrgPicker + MarkerForm | P1 | M | 三级组织真实规则、字段契约、照片规则 | 列表/筛选/CRUD/导入导出/批量删除；移除登录密码全删→服务端授权；修复参数错位/localStorage 依赖；`markerTreeData` 改 store |
| `/loc/customerManager` | VisitorsPage + history link | P1 | L-M | 导入格式/查询参数/time 协议 | 日期+人员过滤、导入、列表、查看轨迹；修 moment query→ISO；60s 轮询改 store；无需全量 API 大改 |
| `/loc/statisticInfos` | StatisticsRulesPage + ZoneEditor | P1 | M | 地图/区域组件、真实分页 API | 分页修复；编辑表单时间/区域/树；不要固定 9999；导出如需再补 |
| `/loc/locAlarms`（规则+查询） | AlarmsPage tabs + AlarmRuleEditor + history table + alarm store | P1 | **H** | P0 位置/报警样本、monitorStyle 枚举、报警 API | 规则表单类型联动/越界 schema 重新定义；历史行内处理；SignalR 状态；下发/停止；`dealAlarm` flag；去掉死导出/死 modal |
| `/admin/admin-user` + `/admin/organization-units` | AdminUsersPage + OrgTreePage + Permission/Pickers | P1 | H（数据模型） | `menuOrder` 真实字典/后端角色模型；删除 `qwertyuiop` 逻辑 | 用户设置/操作角色/显示角色/电焊机开关拆分；权限/角色/区域/组织范围；org tree CRUD/导入/事件；不要与标准 users 混用 |
| `/loc/history` | History replay page (可拆 HistoryPage + playback composable) | P2 | H | 历史轨迹数据、时间/时区、地图渲染方案（OL 或引擎回放） | 先确认是否仍需；不照搬 2517 行/5 个 zip；修 XSS/+8h/query Invalid Date；导出/访客入口 |
| `/loc/reportInfo` / `performmance` / `attend` | ReportsPage / PerformancePage / AttendancePage | P2 | M | 后端过滤语义、时区、导出接口 | 先确认范围；统一表格/筛选/分页/导出；不要 +8h；修调错接口/分页；可共用查报表组件 |
| `/loc/locInspects` | InspectionPage（点位/路线/结果/计划） | P2 | H | 巡检 DTO/流程/地图编辑 | 现有代码多代残留；先产品重新梳理需求再写，不能按旧 modal 抄 |
| `/loc/equipment` 智能照明监控 | LightingMonitor page + optional lighting store/Video? | P2（条件） | H | 照明服务真实响应类型、控制命令语义/权限、时区、设备协议 | 6 tab 按路由拆分；修轮询停止/批量逐条失败；开关/调光/时控/季节/统计；`light-Position` 删除或补齐 |
| `/loc/light-equipment` 照明台账 | LightAssetsPage | P2（条件） | M-H | 控制命令/点位/组织规则 | 控台/灯具 CRUD 地图点选、感应距离；修删除 handler、lookup、搜索；合并 organizer picker |
| 设备/卡/工单/LoRa/4G/白名单/参数/动态点名/车位（隐藏路由） | 各独立页面或统一 Device 子模块 | P3（先确认） | H | 真实业务是否使用 + API/协议/时区 | 建议拆散成领域页；不复制 TS 里的死地图/错绑接口；先列保留白名单 |
| `/account/register*`、密码重置、邮箱激活、2FA、微信 | Auth flows（仅保留合同必需） | P2/P3 | M-H | 多租户/产品范围；SMTP/短信/微信配置 | 登录页目前无入口，先确认是否继续运营；2FA 需改服务端 ticket/state；支付/注册保持页面多步流程 |
| 支付/Stripe/PayPal/租户/版本/订阅/发票/语言 | 重写或退役 | P3 | H | 商业模式与合同 | 旧 SDK 升级/合规评估；单租户则全部退役并 redirect |
| 标准 ABP 用户/角色/审计/缓存/设置/HostDashboard/Demo/Install/UI 定制 | 复用新 UI 库按需重做或退役 | P3 | M-H | 多租户/合同、权限模型 | 只保留必要：用户/角色/审计（若需要）；不搬 11 主题与 Demo |
| 11 个 Metronic 主题、聊天、通知中心、个人资料/Google Authenticator、QuickTheme | 不迁/按需求另做 | P3 | L-M | 产品/合同确认 | 删除 `theme-selection`/DynamicResources 捆绑；报警仍用新 Alarm 系统；聊天旧功能已有 bug 不值得照搬 |
| 旧地图重复页 `dataview/mapLocation/deviceview`、`dashboard/realtime-location` | redirect/移除；`deviceview` 的内容并入设备页面 | P1/P2 | L | 产品确认 | 避免 4 份引擎/告警逻辑继续分叉 |

## 9. 阶段计划与退出标准

| 阶段 | 内容 | 退出标准（可验收） | 相对工作量（假设） |
|---|---|---|---|
| **P0 修复与冻结** | 恢复 112 文件；老环境构建/运行；后端/抓包/截图；范围/安全确认；Starter2d/htengine3d/SignalR PoC | 旧应用可构建；关键 payload 样本与 baseline 截图归档；PoC 通过/替代方案定案；产品确认首期范围 | 1–2 人周（视后端可连性） |
| **P1 基座** | Vue 项目、tokens、ProductShell/AuthLayout、runtime config/ABP 配置、session/auth/guards、http/typed API、错误/加载/全局 toast、路由与 redirect、Design system 基础组件 | 登录成功→mapview 空壳可达；刷新/租户/returnUrl 正常；权限/403/重定向测试通过；build/lint/unit/a11y 基座 CI 绿 | 2–3 人周 |
| **P2 CRUD/管理** | lMaps、locationMarkers、statisticInfos、customerManager、locAlarms 规则/查询、RangeSetting、admin-user/org；ListPage/DataTable/Pickers/MapEditor/Upload/Export 复用组件 | 7 菜单页 + 用户/组织实现 CRUD/筛选/分页/导入导出；与 baseline 业务流程一致；关键分页/坐标/时间修复并经后端联调；E2E smoke 通过 | 4–6 人周（2 名前端并行时） |
| **P3 MapWorkspace** | 2D Starter2d 适配器、场景/楼层/人员/标签/围栏/摄像头、统计/访客/告警面板、实时 ConnectionManager、alarmStore、视频 WSAvc/iframe（如首期含）、3D htengine（如首期含） | 2D 实时位置/告警/访客/楼层/视频联调通过；playback/状态/事件/连接恢复测试；切页/keep-alive 无泄漏；3D 按范围单独签字 | 4–8+ 人周（引擎/视频 PoC 后细化） |
| **P4 条件模块** | 历史/报表/考勤/巡检；智能照明/设备/工单；按确认范围 | 每模块独立 UAT、字段/命令语义确认、性能与权限验收；不在范围内的隐藏页给出 redirect/下线说明 | 按范围另估（可能 +6–15 人周以上） |
| **P5 可选后台/账户** | 标准 ABP 管理、订阅/支付、多租户设置；或退役 | 合同要求功能全部通过；退役页面无死链/数据迁移脚本 | 按范围另估（可能很大，建议不做非必需） |
| **P6 切换/清理** | 双跑/灰度/旧 URL 监控、资源清理/CDN、删除旧工程依赖、文档/培训/回滚预案 | 关键路径 E2E/视觉/a11y/性能/安全检查通过；线上旧 URL 302/埋点确认；回滚与应急方案演练 | 2–3 人周 |

> 工作量仅用于初步排期：**不要在没有 P0 PoC 与产品范围前承诺日期**。其中 3D/视频/混淆引擎、后端不可用/文档缺失、多租户/支付是最大变量。

## 10. 测试与验收门禁

### 10.1 自动化层次

- **纯函数单测（最高性价比）**：`CalculateService` 8 种 splitType 的 `GetMasterPoint/GetMasterMapAxis` 黄金数据；`correctRegionY`/GeoJSON 双向转换；`normalizeLocation`（2D/3D、mac 前缀、别名）；`normalizeAlarm` + `monitorStyle` 32 组合；`mapCode↔sceneId` 映射；分页公式；时区转换；表单校验（identifyID 补零、URL、IP/端口、MAC 十六进制、密码复杂度）。
- **API contract tests**：从真实 Swagger/录制样本生成类型/接口清单；对每个 service wrapper 做路径/参数/解包测试（MSW/mock fetch）；特别校验 `LocationMarkers` 组织参数、`Attendance` 日期、`FindUsers` 分页、`light` 的 `Observable<void>` 实际 JSON。
- **组件测试**：DataPage/DataTable/Pickers/MapEditor/AlarmToast/VideoLayer 等；Vue Test Utils + mocking Pinia。
- **E2E（Playwright）**：
  1. 登录（含错误/验证码/2FA 可选/returnUrl）→ mapview；
  2. 实时 mock：位置→人员点/统计/访客/告警→告警 toast/处理；monitorStyle 各动作；
  3. 标签新增/编辑/删除/导入/导出；地图+摄像机创建与地图坐标标定；区域绘制保存；
  4. 报警规则新增、历史查询/处理；Visitors 查看轨迹；分页/搜索/重置；
  5. 用户/组织 CRUD 与权限无权限访问；退出/切账号。
- **角色/权限矩阵**：superUser、普通管理员、只读（9）、无权限用户；验证路由/按钮/API 403；不要把隐藏按钮当授权测试。

### 10.2 视觉回归与体验

- 基准截图：1366×768、1920×1080、2560×1440、3840×2160；100/125/150% DPR；关键状态（loading/空/错误/报警/视频开启/侧栏折叠）。使用稳定 mock 数据，屏蔽实时/时间区。比较对象是**重设计后经过批准的视觉稿**，不是要求逐像素等于旧页面；对已知差异逐项签字。
- 可访问性：axe/wcag2a/aa 无 critical/serious；键盘走通登录/列表编辑/弹窗/菜单；颜色对比/焦点/aria。
- 性能：定义首屏 JS/CSS gzip 预算（P0 后按 baseline 定，例如首屏不加载 3D/视频/旧资产）；地图引擎/模型按需加载；首个可用地图时间、长任务、内存（多轮切换楼层/路由后 JS heap 不持续增长）；`document.hidden` 降频；图片尺寸/格式。

### 10.3 安全验收

- 删除生产路径里的默认凭证与 iframe 全局放行；若客户要求 iframe 嵌入，必须白名单/签名/后端鉴权；token 不放日志/URL 可见位置（SignalR 兼容项限期整改）。
- 后端 API 应用层权限/租户隔离实测（前端只做 UX）；文件上传类型/大小/文件名/内容安全；下载授权；富文本/`innerHTML` 不再用于不可信用户数据。
- 依赖安全扫描（旧 init 依赖只用于 baseline，不进 Vue）、CSP、HTTPS、localStorage 不存敏感令牌（按后端方案）。

## 11. 风险登记与缓解

| 风险 | 概率/影响 | 缓解 |
|---|---|---|
| 后端/旧环境不可用，无法得到真实 payload/Swagger | 高/高 | P0 先攻克访问；若仍不可得，先搭纯 mock 壳但**不要冻结实时/坐标契约**；列出阻塞项给负责人 |
| `Starter2d`/htengine/旧 Starter 混淆、许可/维护不明 | 高/高 | 隔离适配器/iframe；与法务确认许可；只保证接口；2D 重写另立项目评估，不混入首期；保留旧引擎静态资源版本 |
| 3D 模型/资源不全或巨大（3.13GiB） | 高/高 | 资产清单/去重；只带目标租户用的模型；CDN/懒加载；P0 PoC 一个场景；首期不做 3D 需产品签字 |
| 视频转码/WSAvc 依赖本机 localhost 服务 | 高/中 | 作为外部服务边界；修复 kill 地址配置化；P0 验证是否仍使用；若不用则整块退役 |
| event/payload 错配与 0/1 基混乱 | 高/高 | P0 抓包 + 事件契约测试 + normalizer 单测；映射表可配置化；不靠推断 |
| 范围蔓延（隐藏页/旧主题/支付/多租户全要） | 高/高 | 第 8 节矩阵+产品签字的 MVP；把 P3/退役项列“后续变更单”；隐藏页未确认前不开发 |
| UI 还原度争议（6 套库、深色大屏 vs 新组件库） | 中/中 | token+关键视觉签名清单；原型确认；视觉回归按批准稿；不承诺像素级一致；重要页面先设计评审 |
| 权限/安全整改引发 iframe 客户/集成方反弹 | 中/高 | 安全方案与客户集成一起评审；短期受限 SSO/白名单；绝不保留硬编码密码到生产 |
| 时间/时区后端不一致 | 中/高 | P0 用真实边界数据对照；统一 ISO+时区方案；所有 +8h 旧逻辑当 bug 列表 |
| 老工程零填充/损坏使后续决策失真 | 已发生/高 | 归档恢复 + 校验和；所有分析文档标注 reference；重建干净基线与 CI；本次交付不改原 `src` |
| Vue/TypeScript/依赖升级供应链/学习成本 | 中/低 | 用官方稳定版本+锁文件；选一个 UI 库；基础模板/编码规范 |

## 12. 不应迁移/应清理清单

- **112 个被 NUL 覆盖的原文件**（恢复后只作参考；新工程不复制 NUL 文件/工作区问题快照）。
- 11 个 Metronic 主题 layout/brand/ThemeAssetContributor/动态 CSS 加载/theme-selection/UI customization 全套；`layout.less` 中无模板使用的 `.slide_*`/`.index_*` 旧壳样式。
- `appServices.globalVar`、`abp.event` 字符串总线、`localStorage.markerTreeData/layerTreeData` 作为跨页 store、`SimpleReuseStrategy` 的按 path 缓存。
- 重复地图页/重复 SignalR service 文件（3 个死 `*.services.ts` 与 `data-view.services.ts`）、死 OL 初始化代码、旧 `load3dModels`、`dashboard` 空壳、`realtime-location` 测试原型、`deviceview` 中复制的死地图代码、备份 HTML/zip（`map-dataview.component通用版本.html`、`20250927.html`、历史 zip、top-bar copy）、`admin-inspection` 占位。
- 硬编码凭证/用户名列表/全删登录校验：`cadmin/C@123`、`pdfygl/Admin123456/172.21.172.214`、`qwertyuiop`、`superUser` 名单、`menuOrder` 前端权限。
- 旧 demo/icon 库（`demo-ui-components` 4196 行图标）、旧语言/租户/订阅/支付/发票/安装（合同另议）、聊天失效渲染（`setChatMessageType` 被注释）、未挂载的 tenant-change/language-switch/theme12-brand/light-Position。
- 旧 iconfont 同名冲突与缺字、缺图 People/2/3、扩展名错误资源；除非补齐/重导出。
- 旧 js 库复制式依赖：PrimeNG 7/ngx-bootstrap/ng-zorro 11 混装、jQuery/Metronic JS 控件、SweetAlert2/quill/cookieconsent（如无必要）、ngx-charts/ng2-charts/flot。
- `IsIframe` / `ss` 作为绕过鉴权的默认开发配置；`appconfig.production.json` 的空缺字段；硬编码 127.0.0.1 kill 接口；静态 `AppConsts` 堆。

## 13. 开放决策（需产品/后端/运维给出结论）

| # | 问题 | 影响范围 | 建议默认（若无人反对） |
|---|---|---|---|
| Q1 | 线上 `App.UiManagement.Theme` 是否只有 theme12？是否保留任意主题/快速切换？ | Shell/UI 范围 | 只保留 theme12/cockpit；11 套退役 |
| Q2 | 隐藏的 equip/light/Device* / history/report/attend/inspect/car 是否还上线？ | 30%+ 工作量/范围 | 首期不做；仅保留 menu 主线 + 用户/组织；逐个变更单启用 |
| Q3 | 后端版本/真实 Swagger/部署 profile 是？`appconfig.production` 为什么不完整？ | P0/P1 所有集成 | 由后端负责人在 Kickoff 前提供可访问 Swagger/测试环境与完整 config |
| Q4 | 信号中心协议：`getShenYanHeartMessage` vs `getLocationXinLvMessage`/`FaceRecognitionMessage`；旧 `@aspnet/signalr` 是否可升级后端？ | 实时/心率/二道门 | P0 抓包；优先升级服务端到现代 SignalR，若不行短期保留 legacy transport |
| Q5 | `monitorStyle` 5 位真实定义与 `AlarmType` 全 22 类型映射？ | 报警/产品验收 | 给枚举/协议文档；先按 04 文档索引实现 32 组合测试 |
| Q6 | 地图编号：业务 mapcode/LMap code/type/id 与引擎 mapnum/MapCode 的映射；3D `MapCode-1` 是否正确？ | 地图核心/定位 | P0 采集真实映射，建单一 normalizer，不接受前端猜测 |
| Q7 | `aOriginalMarker` 的 id===0 白名单、`mac`前缀、GetOrganizationUnitsWithMarkers 真实样例；2D/3D 位置 payload | 实时位置/白名单 | 后端给样例并确认；移除 id===0 逻辑或修正 |
| Q8 | 多租户/订阅/支付/语言/微信/邮箱注册是否保留？ | 后台/帐户 30k+ 行 | 若是单租户单项目：全部退役（保留最小设置）；多租户另立项目 |
| Q9 | iframe 集成/免登录是否真实客户需求？可否用 SSO/令牌替代？ | 安全/登录 | 删除 iframe 全局免登录；白名单 SSO 方案 |
| Q10 | 时间语义：+8h/08:00 日界/本地时区/接口 DTO 的真实规则？ | 所有时间筛选/统计/照明 | 后端提供 UTC/Local 约定；新系统不做 +8h 补偿 |
| Q11 | 3D、视频 `WSAvcPlayer`、照明是否首期验收项？ | P3/P4 工作量/风险 | 2D + 报警 + 告警/人员/访客为首期；3D/视频作为可切换模块，P0 有 PoC 再承诺 |
| Q12 | 角色/菜单：`menuOrder` 真实字典、`userAndRoleId`/`accordingRoleId`/organizationIds 关系、`admin-user` vs `users` 谁是权威？ | 权限/管理页 | 后端提供权威模型/字典；新 admin-user 以它为准，不从前端猜 |
| Q13 | 3.13 GiB 资产哪些可删/可迁 CDN；旧 `assets/ycxm`、`gjc-624`、多套 resource 是否在用？ | 构建/部署/性能 | 资产审计后去重，拆出 scene 到对象存储/CDN；首期只带线上用到的包 |
| Q14 | 旧 URL/书签/外部跳转的兼容期限？ | 路由/重定向/埋点 | 至少一个发布周期前向重定向 + 监控；之后下线 |

---

**附：建议的 Kickoff 议程（1 天）**：P0 现状/风险（10 分钟）→ 产品范围与 Q1–Q14 决策（60 分钟）→ 后端 Swagger/config/payload 交接（30 分钟）→ 引擎/视频 PoC 演示计划（30 分钟）→ 设计 token 与关键页面原型评审（60 分钟）→ 排期与验收门禁确认（30 分钟）。

**下一篇/回看**：[README 总览](README.md)。
