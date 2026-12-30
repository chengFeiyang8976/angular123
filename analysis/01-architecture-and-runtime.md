# 01 架构、启动、路由与运行基线

> 依据：`analysis/reference/src` 中的完整源码（归档恢复）与工作区可读文件。**分析阶段**工作区有 112 个全 NUL 文件，因此凡引用参考副本会注明 `reference/...`；这些文件已于 2026-12-30 的 P0 恢复到 `src/`（见 `06-implementation-milestone-1.md`）。本文保留分析时证据；静态分析，未连接后端。

## 1. 技术栈与依赖现状

### 1.1 核心框架

| 项 | package.json 声明 | 实际安装/说明 |
|---|---|---|
| Angular | `@angular/core/common/...` 8.0.0，animations/cdk `^8.0.0` | 8.0.0；View Engine 时代；AOT + `enableProdMode()` |
| TypeScript | 3.4.5 | 不能解析现代 TS 语法；Angular CLI 读 `src/tsconfig.json` |
| RxJS | `^6.5.2` | 6.5.2；大量 `subscribe`，没有统一 `takeUntil`/destroy 管理 |
| Angular CLI / build | `@angular/cli` 8.0.1，`@angular-devkit/build-angular` `~0.800.1` | `npm start` = `ng serve --host 0.0.0.0 --port 4200`；`npm run publish` = `ng build --prod` |
| ABP | `abp-ng2-module ^3.2.4`、`abp-web-resources ^3.8.5` | 全局 `abp` 对象 + `@abp/*` tsconfig 别名（映射 `node_modules/abp-ng2-module/dist/src/*`） |
| Node 基线 | 未声明 `engines` | 当前环境 Node v26.15.0；Angular 8 通常要求 Node 10/12/14，需用老 Node（建议 nvm/容器 Node 12 或 14）跑基线 |

### 1.2 显著版本错配与“依赖重武器”

| 依赖 | 版本/问题 | 实际用途 |
|---|---|---|
| `ng-zorro-antd` | 声明/安装 `11.4.1`，peerDependencies 要求 `@angular/* ^11.0.4`，与 Angular 8 不匹配 | `map-*` / `equipment` / `light-*` 用 `nz-switch`、`nz-progress`、`nz-icon`、`nz-radio`、`nz-divider`、`nz-carousel` 等 |
| `ngx-spinner` | `10.0.1`，peer 要求 Angular 10 | 根 `加载中……` 全屏 loading、业务页局部 spinner |
| `@ngrx/store` / `store-devtools` | `^10.0.0`，与 Angular 8 错配；**全仓库 0 处 import** | 未使用，可删 |
| `primeng` / `ngx-bootstrap` | 7.1.3 / 5.6.0 | 主要业务页面与后台表格/弹窗/树/下拉/日期 |
| `ng-zorro-antd` 样式加载 | 全量 `ng-zorro-antd.min.css` 在 angular.json 靠后；`core.less` 与 `layout.less` 又分别 import ng-zorro Less | 同一库三套加载，定制容易被后载入 min.css 覆盖 |
| 额外 UI 库 | Bootstrap 4.1.1、PrimeFlex 2、PrimeIcons 1、animate.css 3.7.1、SweetAlert2 8、Quill、cookieconsent、ngx-image-cropper、ng2-file-upload、ngx-charts、ng2-charts、@swimlane/ngx-charts | 历史模板/页面共用；并非都有实际使用 |
| 地图/3D | `ol 6.1.1`、`ngx-openlayers 0.8.22`、`htengine3d 8.0.21`、`@turf/* 5/6`、`chaikin-smooth`、`@tweenjs/tween.js` | **主地图 2D 是自研 `Starter2d`**（混淆的 `assets/src/js/start.js`，不是 OpenLayers）；3D 是 `htengine3d`（间接 three 0.155）或旧 `Starter`；OpenLayers 仅用于管理页编辑弹窗与 `realtime-location` 原型；Turf/tween 多数未实际使用 |
| 实时/工具 | `@aspnet/signalr 1.1.4`、`moment 2.29.1`、`moment-timezone`、`lodash 4.17.11`、`jquery 3.6.0`、`localforage`、`jszip` | 旧 SignalR 协议、日期、深拷贝/集合、Metronic/Bootstrap DOM 插件 |
| 全局脚本（index.html） | `/assets/http-live-player.js`、`EngineFile/js/{jQuery,HtEngine,location,starter,AStar}.js`、`EngineFile/video/js/*`、`assets/src/js/{core.js,org.js,ol.js,mainCore.v2.4.js,start.js,menuTree.js,pathOptimization.js}`、axios、forge、jquery-1.9.1 | 非 npm 模块，直接挂 `window`，Vue 不能仅迁组件 |

### 1.3 全局构建配置要点（`angular.json`）

- 构建输出：`outputPath: ../publish/ui`；`main: src/main.ts`；`tsConfig: src/tsconfig.json`；`index: src/index.html`。
- `assets`：`src/web.config`、`src/assets`、`src/metronic`（**目录不存在**，实际为 `src/assets/metronic`）、`src/favicon.ico`、`abp.signalr-client.js`（从 `abp-web-resources` 复制到 `/assets/abp`）、`@ant-design/icons-angular` 全量 SVG 到 `/assets/`。
- `styles`（按顺序，后加载覆盖前者）：Bootstrap → ngx-bootstrap datepicker → animate.css → Quill → famfamfam flags → PrimeNG + nova-light + PrimeIcons → SweetAlert2 → cookieconsent → 自定义 PrimeNG 补丁 → Poppins/Roboto → 自定义深色 bs-datepicker → Metronic vendors.bundle.css → `src/app/shared/core.less` → `src/app/shared/layout/layout.less` → `src/styles.css` → PrimeFlex → ng-zorro 全量 CSS → iconfont。
- `scripts`：SignalR、localforage、moment-with-locales、moment-timezone、push.js、quill、sweetalert2、cookieconsent、FreezeUI、ABP 资源 `abp.js`/`abp.sweet-alert.js`/`abp.notify.js`/`abp.freeze-ui.js`/`abp.moment.js`、Metronic `vendors.bundle.js` 与 `scripts.bundle.js`。
- `production` 配置：`optimization: false`、`outputHashing: "none"`、`sourceMap: false`、`extractCss: true`、`aot: true`、`buildOptimizer: false`；`fileReplacements` 将 `environment.ts` 换成 `environment.prod.ts`。这意味着发布包未做 JS/CSS 优化、文件名不带 hash，更新缓存风险高。
- `serve` 用 `proxy.conf.json`（内容 `{}`）；没有开发代理，开发环境靠 `appconfig.json` 的绝对地址跨域访问后端。
- 测试构建（`test`）的 styles/scripts 比 browser build 少 PrimeFlex、ng-zorro、iconfont、部分 assets 版样式；测试呈现与生产不完全一致。
- `src/tsconfig.json`（reference 可读）：`module: esnext`、`target: es5`、`lib: es6+dom`、`paths`：`@abp/* → node_modules/abp-ng2-module/dist/src/*`、`@app/* → ./app/*`、`@account/*`、`@shared/*`、`@node_modules/* → ../node_modules/*`、`@angular/* → ../node_modules/@angular/*`、`@metronic/* → ./assets/metronic/*`；`allowJs` 未开启，而 `historyDataShow` / `map-dataview` 存在从 JS/TS 文件导入的行为（如 `../../../assets/common/js/org.js`、`../../../assets/src/js/videoServer`、`../../../assets/typeConfig`），这是编译风险点。

## 2. 启动链与全局初始化

### 2.1 文件与执行顺序

1. **HTML 壳 `src/index.html`（reference）**：`<html lang="en" dir="ltr">`，标题硬编码“浦东法院人员定位系统”并注释保留多个其他客户标题；`<base href="/">`；内联 `html,body { font-family:"微软雅黑"; background:#002c37; min-width:1360px; margin:auto }`；`<head>` 直接加载 15+ 个全局脚本/字体 CSS（见上）；body 只有 `<app-root>`。
2. **`src/main.ts`（reference）**：`enableProdMode()` 在环境判断前无条件调用；import `moment-timezone` + 全量 locale + polyfills；`platformBrowserDynamic().bootstrapModule(RootModule)`；environment.hmr 时走 HMR bootstrap。
3. **`RootModule`（reference `root.module.ts`）**：
   - imports：`BrowserModule`、`BrowserAnimationsModule`、`AppModule`、`CommonModule.forRoot()`、`AbpModule`、`ServiceProxyModule`、`HttpClientModule`、`RootRoutingModule`、`MonitorProxyModule`、`RealProxyModule`、`LightProxyModule`、`CodeProxyModule`、`FormsModule`。
   - declarations：`RootComponent`（仅 `<router-outlet>`）。
   - providers：`API_BASE_URL` 工厂返回 `AppConsts.remoteServiceBaseUrl`；`APP_INITIALIZER` 工厂 `appInitializerFactory`；`LOCALE_ID` 返回当前 ABP 语言名；`NZ_I18N = zh_CN`（固定中文，与运行时语言切换不完全联动）；模块顶层 `registerLocaleData(zh)`。
4. **`appInitializerFactory`（reference `root.module.ts:47-81`）**：
   - `abp.ui.setBusy()`；
   - `AppConsts.appBaseHref = getBaseHref(platformLocation)`，计算 `appBaseUrl = origin + baseHref`；
   - `AppPreBootstrap.run(appBaseUrl, callback, resolve, reject)`；
   - 成功回调里 `AppSessionService.init()`，再 `initializeAppCssClasses(theme)`（`AppUiCustomizationService.init(theme)` + 写 `document.body.className`）、`initializeTenantResources`（租户 customCss/logo）、`initializeCookieConsent`、`registerLocales`，最后 `abp.ui.clearBusy()`；
   - install URL 分支：不请求 session，构造 default 主题并给 appSession theme/application.releaseDate 赋值，然后初始化 CSS class；
   - 还初始化 localforage（`driver: LOCALSTORAGE`、name `IndoorLbs`、store `abpzerotemplate_local_storage`）以及处理初始 URL 的 `account/logout?returnUrl=`。
5. **`AppPreBootstrap.run`（reference `AppPreBootstrap.ts`）**：
   - 通过 `XmlHttpRequestHelper` GET `assets/<environment.appConfig>`；
   - 把 `appBaseUrl` / `remoteServiceBaseUrl` 中 `{TENANCY_NAME}` 替换为子域 tenancyName；
   - 把 30+ 自定义开关从 JSON 写入静态 `AppConsts`（`Is3DDisplay`、`IsIframe`、`PermissionView`、`DealAlarmShow`、`IsOpenHeatRate`、`IsOpenDebug`……详见 04 文档）；
   - URL 含 `redirect=TenantRegistration` → 跳注册/选择版本；`impersonationToken` → `POST /api/TokenAuth/ImpersonatedAuthenticate?impersonationToken=...`；`switchAccountToken` → `POST /api/TokenAuth/LinkedAccountAuthenticate?switchAccountToken=...`；
   - `getUserConfiguration`：带 `Abp.TenantId`、`.AspNetCore.Culture` header 与 `Authorization: Bearer <token>`（如有）GET `{remoteServiceBaseUrl}/AbpUserConfiguration/GetAll`；`_.merge(abp, result)`；按返回选择 clock provider；根据 `AppConsts.localeMappings` 设置 moment locale，多时区时设 moment-timezone 默认时区；触发 `abp.dynamicScriptsInitialized`；读取 `Recaptcha.SiteKey` 与订阅到期提醒天数；
   - `DynamicResourcesHelper.loadResources(callback)` 根据主题动态注入 Metronic `style.bundle.css`、PrimeNG datatable CSS、各 `metronic-customize*.css` 与 ThemeAssetContributor 返回的字体 CSS。
6. **路由**：RootComponent 的 `<router-outlet>` 显示 AppComponent（`/app`）或 AccountComponent（`/account`）；默认路径由 `root-routing` 重定向到 `/app/main/mapview`。

### 2.2 启动阶段的关键现状/风险

- `enableProdMode()` 无条件调用：开发构建也关闭 Angular 断言，调试体验差。
- `abp.setting` / `abp.localization` / 权限表在 `AbpUserConfiguration/GetAll` 返回后才可用；很多组件在构造/字段初始化阶段直接读取 `abp.setting.get(...)` 或 `currentTheme`，依赖 APP_INITIALIZER 的先决顺序。Vue 必须把“运行时配置就绪”做成类型化 async bootstrap。
- 启动依赖 `assets/appconfig.json` 与 `AbpUserConfiguration/GetAll` 两个网络请求；当前工作区 appconfig 零填充/恢复后在 `src/assets/appconfig.json`，并且 `appconfig.production.json` 不完整。
- `RootModule` 同时 import `AppModule`（立即加载所有 layout、modal、shared 声明）与懒加载 `MainModule`/`AdminModule`；首屏 shared+toast+modals+chat 代码量不小，但没有真正代码分割优化（production optimization=false）。

## 3. 模块与路由结构

### 3.1 模块关系

```text
RootModule
 ├─ AbpModule / CommonModule.forRoot / Utils / ServiceProxyModule(主 API)
 ├─ MonitorProxyModule / RealProxyModule(service-home) / LightProxyModule / CodeProxyModule / OutLineProxyModule
 ├─ Browser(BrowserAnimations) / HttpClient
 ├─ RootRoutingModule
 │   ├─ '' -> /app/main/mapview
 │   └─ /account -> AccountModule (lazy)
 └─ AppModule (立即 import，含 AppRoutingModule)
     ├─ AppRouting: /app (AppComponent，双 AppRouteGuard)
     │   ├─ /app/notifications
     │   ├─ /app/main -> MainModule (lazy，无 canLoad)
     │   ├─ /app/admin -> AdminModule (lazy，canLoad: AppRouteGuard)
     │   └─ /app/** -> /app/notifications
     ├─ 12 个 theme layout + 12 个 brand + topbar/footer/nav/modals/通知/聊天
     ├─ shared common / utils / ABP providers
     └─ AppRoutingModule 中 lazy import('app/main/main.module') / ('app/admin/admin.module')
```

- `AppModule` `declarations` 包含所有 12 个 theme layout 与 brand、所有 chat/notification/profile 弹窗、`ThemeSelectionPanelComponent`、`NotificationsComponent`、`FilterOriganizationPipe`。`providers` 包含 `ImpersonationService`、`LinkedAccountService`、`UserNotificationHelper`、`ChatSignalrService`、`AlarmSignalrService`、`MessageService`、`appServices`、`NgxSpinnerService`、`NzConfigService`、`{provide: RouteReuseStrategy, useClass: SimpleReuseStrategy}` 等。
- `MainModule`（reference/工作区可读）是“大杂烩”：所有 main 页面、modal、OpenLayers、ECharts、ng-zorro 的 9 个模块、PrimeNG 全家桶等都在一个 module；没有 feature module 边界。另在 declarations 中把 `LMapsComponent` 和 `ViewLMapModalComponent`/`CreateOrEditLMapModalComponent`/`CreateOrEditVideoModalComponent` 重复声明 4 次、`LocationMarkersComponent` 等重复 2 次。
- `AdminModule` 声明并导入所有 admin 页面/共享组件（标准 ABP 页面 + `admin-user`、`ui-customization`、install 等）。`AccountModule` 独立声明 Account 页面（含支付/微信回调等）。

### 3.2 根路由与重定向

| 路径 | 目标/说明 | 保护 |
|---|---|---|
| `/` | redirect `/app/main/mapview`（`root-routing.module.ts:8`） | — |
| `/account/*` | lazy `AccountModule` | 按页面不同（见下） |
| `/app` | `AppComponent`，带 12 主题 layout 壳 | `canActivate` + `canActivateChild: AppRouteGuard` |
| `/app/notifications` | `NotificationsComponent` | 继承 /app guard |
| `/app`（空子路由） | redirect `/dashboard`（**根路由没有 /dashboard，死链**） | — |
| `/app/main/**` | lazy `MainModule`，无 `canLoad`；子路由 data.permission 全为 `''` | 子路由继承 AppRouteGuard，实际只查会话（且 iframe/install 豁免） |
| `/app/admin/**` | lazy `AdminModule`，`canLoad: AppRouteGuard`；子路由有 ABP 权限串（部分路由无） | 路由权限 + 模板权限 |
| `/app/**` | redirect `/app/notifications` | — |

### 3.3 Main 路由（31 个页面路由）

全部 `data.permission: ''`（`main-routing.module.ts:58-88`）。`data.keep: true` 只有 `dataview`、`mapview`、`deviceview` 三个（:79-81）。按产品菜单状态分组：

| 分类 | 路由（相对 `/app/main/`） | 组件 | 备注 |
|---|---|---|---|
| 顶部菜单可见（7） | `mapview` | `MapDataViewComponent` | 当前默认首页；2D/3D 实时定位工作台；keep |
| | `loc/lMaps` | `LMapsComponent` | 地图设置 + 摄像机设置 |
| | `loc/locationMarkers` | `LocationMarkersComponent` | 标签管理 |
| | `loc/customerManager` | `customerManagerComponent` | 访客管理 |
| | `loc/statisticInfos` | `StatisticInfosComponent` | 统计管理 |
| | `loc/locAlarms` | `LocAlarmsComponent` | 报警设置/报警查询 |
| | `loc/RangeSetting` | `RangeSettingComponent` | 区域设置（路径大小写敏感） |
| 路由在、菜单被注释（旧/隐藏核心） | `loc/ipCameras` | `IpCamerasComponent` | 与 lMaps 摄像机 tab 重复 |
| | `loc/alarmHistories` | `AlarmHistoriesComponent` | 与 locAlarms 历史 tab 重复；模板保留 ABP 权限串 |
| | `loc/locInspects` | `LocInspectsComponent` | 巡检胶囊 |
| | `loc/JudgeCarPosition` | `JudgeCarPositionListComponent` | 车位门限 |
| | `loc/history` | `HistoryDataShowComponent` | 轨迹回放/行为分析 |
| | `loc/attend` | `EmployeeAttendanceComponent` | 考勤 |
| | `loc/reportInfo` | `ReportInfoComponent` | 报表管理 |
| | `loc/performmance` | `PerformmanceComponent` | 进出统计/绩效 |
| | `loc/light-equipment` | `LightEquipmentComponent` | 照明设备台账 |
| | `loc/equipment` | `EquipmentComponent` | 智能照明监控 6 tab |
| | `loc/Whitelight` | `WhitelightComponent` | 灯控白名单 |
| | `loc/ParaConfig` | `ParaConfigComponent` | 参数配置 |
| | `loc/DynamicMarkIsOnline` | `DynamicMarkIsOnlineComponent` | 动态点名 |
| | `loc/DeviceManage` | `DeviceManageComponent` | WIFI/手持设备 |
| | `loc/DeviceCardAndLora` | `DeviceCardAndLoraComponent` | 测距卡/LoRa/分组 |
| | `loc/Device4GControlRealData` | `Device4GControlRealDataComponent` | 4G 焊机监控 |
| | `loc/Device4GControlAndFire` | `Device4GControlAndFireComponent` | 焊机/灭火器绑定 |
| | `loc/DeviceCardRealData` | `DeviceCardRealDataComponent` | 测距卡实时数据 |
| | `loc/DeviceWorkOrder` | `DeviceWorkOrderComponent` | 动火工单 |
| 旧地图/原型/未用（5） | `dataview` | `DataViewComponent` | 旧版数据大屏，keep；`AppRouteGuard.selectBestRoute` 固定回此路由 |
| | `mapLocation` | `MapLocationComponent` | 更早 2D+3D 地图，keep 已不在活动路由 |
| | `deviceview` | `deviceDataViewComponent` | 设备为主的地图视图，keep；菜单注释 |
| | `dashboard` | `DashboardComponent` | 原 ABP 租户 dashboard，模板几乎空白（仅空 kt-portlet） |
| | `realtimelocation` | `RealtimeLocationComponent` | 早期 OpenLayers 原型（测试按钮），非产品主线 |

> 路由文档与截图上的菜单状态取决于线上 `user.menuOrder`；上表“菜单可见”指 `AppNavigationService.getTopMenu()` 当前代码中启用的 7 项。`theme12` 的 `isShowMenu` 再按 `user.menuOrder` 过滤（空白 id 始终显示）。

### 3.4 Admin 路由（18 个页面路由）

`admin-routing.module.ts:28-45`：

| 路由（相对 `/app/admin/`） | 组件 | data.permission | 性质 |
|---|---|---|---|
| `users` | UsersComponent | `Pages.Administration.Users` | 标准 ABP 用户（创建/编辑/角色/权限/导入导出/模拟登录） |
| `roles` | RolesComponent | `Pages.Administration.Roles` | 标准 ABP 角色+权限树 |
| `auditLogs` | AuditLogsComponent | `Pages.Administration.AuditLogs` | 操作日志 + 实体变更 |
| `maintenance` | MaintenanceComponent | `Pages.Administration.Host.Maintenance` | 缓存/Web 日志（Host） |
| `hostSettings` | HostSettingsComponent | `Pages.Administration.Host.Settings` | Host 全局设置 |
| `editions` | EditionsComponent | `Pages.Editions` | 版本 CRUD/功能/迁移租户（Host） |
| `languages` | LanguagesComponent | `Pages.Administration.Languages` | 语言管理 |
| `languages/:name/texts` | LanguageTextsComponent | `Pages.Administration.Languages.ChangeTexts` | 多语言文本 |
| `tenants` | TenantsComponent | `Pages.Tenants` | 租户 CRUD/功能/模拟（Host） |
| `organization-units` | OrganizationUnitsComponent | `Pages.Administration.OrganizationUnits` | 定制组织树（成员/角色组件当前未挂载） |
| `subscription-management` | SubscriptionManagementComponent | `Pages.Administration.Tenant.SubscriptionManagement` | 租户订阅/支付历史 |
| `invoice/:paymentId` | InvoiceComponent | 同上 | 发票打印；参数是订阅支付记录 id |
| `tenantSettings` | TenantSettingsComponent | `Pages.Administration.Tenant.Settings` | 租户设置/Logo/CSS/SMTP |
| `hostDashboard` | HostDashboardComponent | `Pages.Administration.Host.Dashboard` | Host 统计 |
| `demo-ui-components` | DemoUiComponentsComponent | `Pages.DemoUiComponents` | ABP 模板演示/图标库（非业务） |
| `install` | InstallComponent | **无** | 首次安装向导；AppRouteGuard 对 install URL 直接放行 |
| `ui-customization` | UiCustomizationComponent | **无** | 12/13 主题布局设置；按钮按 `Pages.Administration.UiCustomization` 区分系统默认/个人 |
| `admin-user` | AdminUserComponent | **无** | 产品定制用户/操作角色/显示角色；菜单权限字符串是自定义 `Pages.Admin` |

`AdminInspectionComponent` 被声明但无路由，只有 "admin-inspection works!"，为死代码。

### 3.5 Account 路由（19 个页面路由）

外层 `AccountComponent` 壳（`/account`），children：

- 受 `AccountRouteGuard`（未登录才可进；`ss=true` 放行）：`login`、`register`、`register-tenant`、`register-tenant-result`、`forgot-password`、`reset-password`、`email-activation`、`confirm-email`、`send-code`、`verify-code`；`''` redirect `login`。
- 无守卫：`buy`、`extend`、`upgrade`、`select-edition`、`paypal-purchase`、`stripe-purchase`、`stripe-subscribe`、`stripe-update-subscription`；另外壳外 `wxloginCallback` 无守卫。
- 登录页只有用户名/邮箱、密码、可选图形验证码（由 `AppConfig:IsOpenCode` 控制），没有忘记密码/注册/邮箱激活/语言切换入口；这些路由仍可通过直链访问。2FA 由 `send-code`/`verify-code` 流程 + 内存态驱动；微信登录只有回调页，没有发起入口；支付是多步旧 Stripe/PayPal Checkout SDK 页面。

### 3.6 路由复用 `SimpleReuseStrategy`

- 只有 `route.data.keep` 为真的路由会 detach/store；`dataview`/`mapview`/`deviceview` 带 keep。
- cache key 只用 `route.routeConfig.path`（不是 full URL），无淘汰/清空机制；`shouldAttach` 只要同 key 存在就复用，即使目标路由未设 `keep`；`retrieve` 只拒绝 `loadChildren` 的配置。
- 结果：地图页的组件实例、地图引擎/OpenLayers 对象、SignalR 连接、`abp.event` listener、计时器常驻不销毁；同名子路径可能误命中缓存；从 keep 页再进入时 `ngOnInit` 不会重跑。Vue 不要复制此策略，改用 `KeepAlive`（按组件名/fullPath 缓存）并在 deactivated 暂停订阅、activated 刷新。

## 4. 认证、会话与路由守卫

### 4.1 登录/Token

- **登录接口**：`POST /api/TokenAuth/Authenticate`（`TokenAuthServiceProxy.authenticate`）；入参 `AuthenticateModel {userNameOrEmailAddress,password,twoFactorVerificationCode,rememberClient,twoFactorRememberClientToken,singleSignIn,returnUrl,code}`；返回 accessToken/encryptedAccessToken/expireInSeconds/shouldResetPassword/requiresTwoFactorVerification 等。
- **Token 保存**（`LoginService.login`）：`TokenService.setToken`（ABP 内存/浏览器存储）+ 加密 token cookie `AppConsts.authorization.encrptedAuthTokenName = 'enc_auth_token'`；可选 2FA remember cookie 一年。`rememberMe` 在代码中没有 UI，始终 false。
- **登录后**：如果 `returnUrl` 有值则 `location.href = returnUrl`，否则 `location.href = AppConsts.appBaseUrl`（整页重启）；不走 Vue/Angular 内部 `Router.navigate`。
- **退出**：`GET {remoteServiceBaseUrl}/api/TokenAuth/LogOut` 带 Bearer；回调清 token、清 `enc_auth_token` cookie、`location.href=''`。
- **登入 query 特殊参数**：`returnUrl`、`ss`（single sign in，登录页 `?ss=true` 放行账号守卫）、`impersonationToken`/`switchAccountToken`（bootstrap 自动换取 token）、`tenantId`。
- **ABP 头/租户**：请求依赖 `Abp.TenantId` cookie；bootstrap 配置请求与某些手工 XHR 带 `.AspNetCore.Culture`。生成代理本身不写这些头，由 `AbpModule` / `AbpHttpInterceptor` 处理。

### 4.2 `AppSessionService`

- 普通字段（非 Observable）：`_user`、`_tenant`、`_application`、`_theme`；getter `user/userId/tenant/tenancyName/tenantId/theme`、`getShownLoginName()`。
- `init()` 调 `Session/GetCurrentLoginInformations`，写入上述字段并把 **整个 `result.user` JSON 写入 `localStorage.baseInfo`**；成功返回 theme。
- `changeTenantIfNeeded()` 写 `Abp.TenantId` cookie 后 `location.reload()`；切换租户/账号靠整页刷新。
- **影响**：组件直接读 session 字段，不会响应式更新；Vue 应换 Pinia session store + 明确初始化 Promise。

### 4.3 `AppRouteGuard`（`src/app/shared/common/auth/auth-route-guard.ts`，工作区可读）

1. `UrlHelper.isInstallUrl(location.href)` → **true**（无登录）。
2. `AppConsts.IsIframe === true` → **true**（在检查 `session.user` 之前，完全绕过路由登录）。
3. 无 `session.user` → 跳 `/account/login` 并 false。
4. 路由 `data.permission` 为空/缺省 → **true**。
5. 有权限但未授予 → `selectBestRoute()`：未登录回 login；已登录 **硬编码 return `/app/main/dataview`**（后面的 ABP 权限分支全部不可达）。

`canLoad`/`canActivateChild` 都走上逻辑；`main` 没有 `canLoad`，所以其 chunk 对能进入 `/app` 的用户都能加载（实际仅靠父级 guard）。`AccountRouteGuard`：`ss=true` 放行；已有 session.user 则 `selectBestRoute()`（硬编码 `/app/main/mapview`）并 false；否则 true。由于项目 main 路由 data.permission 全空，页面级 ABP 权限主要由模板 `permission` pipe 或组件 `isGranted()` 来做按钮级控制，**不是安全边界**。

### 4.4 模板/菜单/命令权限

- `permission` pipe 调用 `PermissionCheckerService.isGranted`；`isGrantedAny` 在 AppComponentBase；菜单 `AppNavigationService.showMenuItem` 检查 permission/feature/session。
- `theme12` 顶部菜单 `isShowMenu(item)` **只检查 `menuOrder` 是否包含 item.id（或 id 为空）**，没有调用 permission check；当前 7 项均有 id（1/2/3/4/6/8 或空），非 superUser 的 menuOrder 决定可见性；`superUser = ['admin','cadmin','hfadmin','qmadmin']` 默认 `['1'..'8']`。
- `AppConsts.PermissionView` 在非 iframe/非 superUser 且 menuOrder 含 `'9'` 时被设为 true，用于若干模板隐藏导入/添加/编辑按钮；其他页面不检查。
- 线上会有 `user.menuOrder` DTO 字段；`AppComponentBase` 还从 `localStorage.baseInfo` 的 `organizationIds` 做组织/显示区域过滤（`DisplayService`）。这些是前端名称/字符串规则，不可替代服务端授权。

## 5. 接口模块与配置注入

### 5.1 模块加载与 API 基址

- 主 API 模块：`ServiceProxyModule`（reference，工作区零填充）；提供 87 个 `*ServiceProxy`（`service-proxies.ts`）。`RootModule` 的 `API_BASE_URL` 工厂返回 `AppConsts.remoteServiceBaseUrl`，`AppPreBootstrap` 在 bootstrap 时从 JSON 填充该静态值。
- 照明 API：`LightProxyModule` 提供 `ServicesLightService`、`ServicesControlService`、`ServicesTimeControlService`、`ServicesSeasonSettingService`、`ServicesAlarmControlService`、`ServicesEnergyService`、`ServicesMarkersService`；前 6 个构造时 baseUrl = `AppConsts.lightServiceBaseUrl + '/api/services/app'`，`ServicesMarkersService` 用 `AppConsts.remoteServiceBaseUrl + '/api/services/app'`。`service-light.ts` 多数方法返回类型写 `Observable<void>` 但实际响应解析为 JSON，TS 类型不可信；Vue 侧应重新生成/手写类型。
- `RealProxyModule`（`service-home.ts`：`ServicesHomeService` 3 方法，打 remote base）、`MonitorProxyModule`（`MonitorService.switchMonitor/killMonitor`，打 `VideoServiceBaseUrl`/硬编码 localhost:10006）、`CodeProxyModule`（`CodeService.getCode → /Code/getCode`）、`OutLineProxyModule`（`ServicesOutService.OutlineToken/getOutDetail`，打 remote base `/home/...`）。
- 所有代理通过 `Observable` 返回；生成 DTO 类使用 moment 以 `fromJS/toJSON` 反序列化日期。错误处理全局缺失；大量组件 `.subscribe` 不处理 error。
- API 目录：`inventory/api-proxies.csv`、`api-methods.csv`、`api-dtos.csv`、`api-enums.csv`。

### 5.2 配置文件

| 文件 | 用途 |
|---|---|
| `src/assets/appconfig.json`（dev） | 当前主要本地配置：`remoteServiceBaseUrl=http://192.168.31.62:22742`、`appBaseUrl=http://192.168.31.62:4200`、`lightServiceBaseUrl=http://192.168.31.61:22741`、`modelServiceBaseUrl=http://39.96.18.209:9999/tileset.json`、`HKCameraUrl`、`VideoServiceBaseUrl`、`VideoAnalysisSystemURL`、`IsIframe=true`、`Is3DDisplay=true`、`PermissionView=false`、`DealAlarmShow=true`、`IsOpenSeasonSetting=true`、`IsOpenControlAuthority=true`、`IsOpenHeatRate=true`、`generalDrawing:"室外"`、`SimulateLocation`、`heightScale`、`peopleModelScale=3`、`IsUseCameraCode=false`、`IsHKCamera=true`、`SimulateLocation`、`linkList`、`linkListSelectIndex`、`Version:"4.3.1"`、`localeMappings` 等 30+ 键 |
| `src/assets/appconfig.production.json`（prod） | **只有** `remoteServiceBaseUrl=http://39.96.18.209:8887`、`appBaseUrl=http://39.96.18.209:8888`、`lightServiceBaseUrl=http://39.96.18.209:8897`、`modelServiceBaseUrl=http://39.96.18.209:9999/tileset.json`、`localeMappings`；没有 `appAutoLoginConifg/Is3DDisplay/IsIframe/PermissionView/DealAlarmShow/HKCameraUrl/VideoServiceBaseUrl/...` |
| `src/environments/environment.ts/.prod.ts` | 只选 appConfig 文件名、hmr、production、`baseUrl`（`baseUrl` 在代码中未直接作为 API base 使用） |
| `nswag/service.config.nswag` | NSwag 配置：Swagger URL `http://127.0.0.1:22742/swagger/v1/swagger.json`；输出 `../src/shared/service-proxies/service-proxies.ts`；模板 Angular；`dateTimeType: MomentJS` |
| `nswag/refresh.bat` | 运行 `..\node_modules\.bin\nswag run` 重新生成主代理 |

**结论**：运行时配置是“随便加字段、无 schema、无 fail-fast”，且 dev/prod 键集差异巨大。Vue 需要 typed config + 完整默认值 + 校验，并在部署时按环境注入完整配置；不能依赖 undefined 的隐式 false。

## 6. 构建、部署与本地验证

### 6.1 分析阶段构建实测（恢复前）

在 P0 恢复前运行：

```text
$ node node_modules\@angular\cli\bin\ng build --prod
src/tsconfig.json(1,1): error TS1127: Invalid character.
Error: src/tsconfig.json(1,1): error TS1127: Invalid character.
```

退出码 1。原因是 `src/tsconfig.json` 全 NUL（791 个 NUL 字节，见 `zero-files.csv`），不是业务 TS 编译错误。**恢复后更新（2026-12-30）**：已恢复 112 个文件；在 Node v26.15.0 下加 `NODE_OPTIONS=--openssl-legacy-provider` 执行 `node node_modules\@angular\cli\bin\ng build --prod` 退出码 0（webpack 4 需 legacy OpenSSL provider）。旧应用仍建议用 Node 12/14 容器作稳定基线。

### 6.2 源码恢复步骤（P0 已执行第 1 步；其余为联调待办）

1. **已完成**：按 `zero-files.csv` 把 112 个文件从归档参考恢复到了原 `src/`。
2. 核对 `node_modules` 实际安装（Angular 8.0.0 与 ng-zorro 11 等错配仍然存在；可先 `npm ci --legacy-peer-deps` 或直接使用现有 node_modules）。
3. 固定 Node 12/14（`nvm use 12` 或容器），执行 `npx ng build --prod` 或 `npm start`；确认 `src/metronic` 的缺失是否导致额外告警；修正输出路径 `../publish/ui` 与 API 配置。
4. 连接可访问的后端/Swagger（`nswag` 里的 127.0.0.1 应替换成实际后端地址），确认 login、`AbpUserConfiguration/GetAll`、SignalR hubs 和静态资源；做基线截图/抓包。

### 6.3 测试现状

- 36 个 `*.spec.ts`（如 `equipment.component.spec.ts:1-25`）只声明单个组件、没有导入依赖模块/服务，也没有业务断言；按当前代码几乎不可能整体通过 Angular TestBed 依赖解析。它们不能作为回归保障。
- `e2e/app.e2e-spec.ts` 是 ABP 原装 Protractor：检查登录后 `\ADMIN`、`DEFAULT\ADMIN`；没有对 theme12、地图、定位、设备、报警的测试。
- 无 CI 配置（仓库无 `.github/workflows`、Azure pipeline 等）、无测试覆盖率报告、无 README 运行说明（README 只有 3 行上游链接）。
- Vue 项目应先建 **OpenAPI 合同测试 + 关键表单/坐标算法单测 + Playwright E2E + 截图 diff + 手工角色矩阵**，不要尝试迁移旧 spec。

### 6.4 部署痕迹

- `Dockerfile`：`FROM nginx`、`COPY . /usr/share/nginx/html`、`CMD ["nginx", "-g", "daemon off;"]`（会把整个上下文复制进 webroot，不适合生产；应多阶段构建只复制 `dist`）。
- `default.conf` / `nginx.conf`：SPA fallback `try_files $uri $uri/ /index.html`。
- `web.config`（原文件 UTF-16/含 NUL，工作区 NUL）：IIS rewrite/静态资源配置；`src/web.config` 作为 asset 复制。
- `outputPath: ../publish/ui` 暗示前后端发布目录并列；后续 CI 需独立替代。

## 7. 架构评估（面向重写）

**可保留的资产**：业务知识（坐标换算、报警类型/监视方式、标签/设备字段、页面路径）、静态图形/图标/模型资源、API 路径与 DTO 清单、`appconfig` 标志语义、页面 URL 约定、已存在的多语言词条来源（后端）。  
**不可直接搬的包袱**：12 个 theme layout 的 `*ngIf`、`ViewEncapsulation.None` 全局样式、`abp.event` 字符串事件总线、`appServices.globalVar`、localStorage 隐式缓存、整页 reload 的租户切换、旧 SignalR 客户端生命周期、jQuery/Metronic 插件、管理后台支付/租户完整套件、重复地图页。

**重写起点优先级**：

| 层 | 重写判断 |
|---|---|
| Shell/路由/认证 | 必须重做；保留 URL 与 `returnUrl`/`ss`/tenant 协议，去掉 iframe 免登录和明文凭证 |
| API/状态 | 必须重做；typed client + Pinia + 统一错误/加载/取消；后端权限兜底 |
| 视觉 | 以 `theme12` 为唯一首期产品壳；11 套 Metronic 主题归档；新建 token 层 |
| 2D 主地图 | 当前是混淆自研 `Starter2d`（非 OpenLayers）；先以引擎适配器/`markRaw`/iframe 隔离复用并稳定接口，再评估是否用现代 OpenLayers/Canvas 重写，不能假设旧 OL 残留可用；管理弹窗的 OL 像素投影/分图算法另行移植并单测 |
| 3D/视频/全局脚本 | 先适配器隔离（iframe/Web Component/vanilla controller 均可再评估），后决定重写或保留 |
| 业务 CRUD | 由低风险（地图/标签/统计/访客/区域/报警）逐页推进；设备/照明/隐藏路由以产品确认驱动 |
| 3D/支付/多租户/聊天 | 合同确认后再排期，避免首期把 3 万行边缘模块拖进关键路径 |

下一篇：[02 功能地图与逐域详解](02-functional-map.md)。
