# Shell 与 shared 层分析（Angular 8 + ABP Zero → Vue 重写输入）

- 项目：`D:\agent\angular123`；范围：`src/app/shared/layout`，`src/app/shared/common|dict|filter`，`app.component.*`、`app.module.ts`、`app-routing.module.ts`、`SimpleReuseStrategy.ts`、`main/*` 的 shell 集成、`src/account/account.component.*` 与语言切换、启动/全局样式。
- 只读分析，未修改任何 `src` 文件；未运行应用。以下运行时行为均为对源码的静态推导。
- **证据基线**：当前工作区有 47 个非 assets 文本源文件被完整 NUL 填充（字节数保留，无法阅读）；父级归档 `D:\agent\angular123.zip` 已解压为 `analysis/reference/src`，仅这些零填充文件由归档完整恢复，其余可读文件与工作区一致。本文引用约定：
  - `R:xxx` = `analysis/reference/src/xxx`（归档恢复副本，**不要与工作区可读文件混淆**）；
  - 其他 `src/...` 路径 = 当前工作区可读文件；
  - 行号为 `文件:起-止`。核心 base class / session / i18n pipe / `AppConsts` / 生成 API client 在工作区均为 NUL，只能以 `R:` 引用。
- 47 个零填充文件的完整路径见第 7 节；其中 `service-proxies.ts`（约 2.1 MB / 52,419 行）和 `service-light.ts`（约 130 KB）也不可读，这是本次分析最大的证据限制。
- 零填充判定方法：递归枚举 `src` 下非 assets 的非空 `.ts/.html/.less/.css/.json`，逐字节统计 `0x00` 数量，等于文件长度即记为 ZERO（未只统计文件头）；共 47 个。归档恢复副本对应 47 个路径均在 `analysis/reference/src` 下存在。

## 0. 结论摘要

1. 启动链是 `main.ts → RootModule → APP_INITIALIZER → AppPreBootstrap → AppSessionService.init() → RootComponent <router-outlet>`；`AppModule` 被 RootModule 立即导入，`/app` 路由注册在根 Router 上，`/account` 懒加载（`R:root-routing.module.ts:5-16`；`R:root.module.ts:237-272`）。
2. Shell 是“**AppComponent 按 `abp.setting.get('App.UiManagement.Theme')` 用一串 `*ngIf` 切换 12 个主题组件**”，每个主题组件自己包含 `<router-outlet>`；不是路由级 layout，也不是动态组件。`src/app/app.component.html:1-14`、`src/app/app.component.ts:52`。
3. 11 个主题是 Metronic 的 `kt-*` 骨架（侧栏/顶栏/页头/页脚组合不同），**theme12 是另一套产品化站点壳**：自绘顶部大屏条、固定 1360px 宽、无侧栏/无 Metronic topbar/无 footer，并接入 `signalr-alarmLocation` 报警流。`src/app/shared/layout/themes/theme12/theme12-layout.component.html:1-127`、`.ts:121-227`。
4. 菜单是**硬编码数组** `AppNavigationService.getMenu/getTopMenu/getAllMenu/getSideMenu`，不来自后端；权限校验收窄为 `PermissionCheckerService.isGranted` + 少量 feature/session 判断。`src/app/shared/layout/nav/app-navigation.service.ts:17-183`。
5. `main` 的所有路由 `data.permission` 都是空字符串，路由级权限基本未启用；`admin` 有权限串但 `admin-user`、`ui-customization`、`install` 无权限数据。`src/app/main/main-routing.module.ts:58-88`、`src/app/admin/admin-routing.module.ts:28-45`。
6. 路由复用仅对 `keep:true` 的 `dataview / mapview / deviceview` 生效，但缓存 key 只用 `routeConfig.path`，且无清理路径，存在同名冲突、永不销毁和旧数据泄漏风险。`src/app/SimpleReuseStrategy.ts:17-52`、`src/app/main/main-routing.module.ts:79-81`。
7. 会话/用户状态是 `AppSessionService` 若干**普通字段**（非 Observable），无全局响应式 store；跨组件同步靠 `abp.event`、`localStorage`（如 `baseInfo`）与整页 `location.reload()`。`R:shared/common/session/app-session.service.ts:6-104`。
8. `appServices` 只是 DI 单例里的 `globalVar` 任意键值袋（`Object.assign`），不是 `window` 全局；主要被地图组件用来共享图层/开关状态。`src/app/app.services.ts:1-18`。
9. Shell 功能（聊天、通知、资料弹窗、关联账号、登录尝试、快速主题）基本是 ABP Zero 模板原样保留，但被改成 PrimeNG toast、SignalR、ng-zorro 混用；其中若干明显断线/死代码（聊天消息解析未启用、alarm.light 事件无生产者、theme12 灯控面板初始化被注释）。
10. 安全/健壮性风险（细节见各节）：`AccountComponent` 里存在明文自动登录账号密码（`src/account/account.component.ts:66-76`）；`AppRouteGuard` 对 install 与 iframe 直接放行（`:21-31`）；客户端 `superUser/menuOrder` 参与权限/菜单过滤（`:172-180`）；`document.querySelector(...).setAttribute` 无空值保护（`app-routing.module.ts:58`）。

## 1. 启动与模块架构

### 1.1 入口 HTML（归档可读：`R:index.html`）

- 标题与分享 meta 硬编码为“浦东法院人员定位系统”，并保留多行注释掉的其它客户标题 → 多客户白标残留；`lang="en" dir="ltr"` 与实际中文界面不符。`R:index.html:3-22`。
- `<base href="/">`；viewport 为普通 `width=device-width, initial-scale=1`，但 inline `<style>` 强制 `html,body{min-width:1360px;background:#002c37;font-family:"微软雅黑"}` → **移动端 viewport 实际被固定最小宽度覆盖**。`R:index.html:25-36`。
- 在 Angular 启动前于 `<head>` 同步加载大量非 npm 供应商脚本：字体图标 CSS、http-live-player、jQuery、HtEngine/位置引擎/视频脚本、OpenLayers、axios、forge、jquery-1.9.1 等；这些是全局 `window.*` 依赖与迁移风险。`R:index.html:37-68`。
- body 仅 `<app-root>`。`R:index.html:70-72`。
- 全局构建样式由 `angular.json:36-63` 注入：Bootstrap、ngx-bootstrap datepicker、animate、quill、famfamfam-flags、PrimeNG 及 nova-light 主题、primeicons、sweetalert2、cookieconsent、FreezeUI、`src/app/shared/core.less`、**`src/app/shared/layout/layout.less`**、`src/styles.css`、primeflex、ng-zorro 全量 CSS、iconfont。脚本区：`@aspnet/signalr`、localforage、moment(-with-locales/-timezone)、push.js、quill、sweetalert2、cookieconsent、FreezeUI、ABP web resources、Metronic vendors/vendors.bundle 与 scripts.bundle（`angular.json:64-82` 附近）。

### 1.2 main.ts（`R:main.ts:1-34`）

- `enableProdMode()` 在 `environment.production` 判断之前**无条件调用**（`:11-14`），再按 env 进行一次；开发构建也禁用 Angular 断言/开发模式。
- 引入 `moment-timezone` 与全部 moment locale（`:3-4`）；`platformBrowserDynamic().bootstrapModule(RootModule)`（`:17-19`）；按 `environment.hmr` 决定 HMR bootstrap（`:25-34`）。
- `polyfills.ts` 在工作区为零；`R:polyfills.ts` 存在（650 字节）。

### 1.3 RootModule（`R:root.module.ts:1-275`）

`appInitializerFactory`（`:47-81`）的启动顺序：
1. `abp.ui.setBusy()`；`AppConsts.appBaseHref = getBaseHref(platformLocation)`，计算 `appBaseUrl = origin + baseHref`（`:51-55`）。
2. `AppPreBootstrap.run(appBaseUrl, callback, resolve, reject)`（`:57`）：
   - 非 install URL 时 `AppSessionService.init()`，成功回调里：
     - `initializeAppCssClasses(injector, result)`：`AppUiCustomizationService.init(theme)`，然后 `abp.session.userId` 有值时用 `getAppModuleBodyClass()`，否则 `getAccountModuleBodyClass()` 写 `document.body.className`（`:127-137`）；
     - `initializeTenantResources`：若 tenant 有 `customCssId` 追加 `<link id="TenantCustomCss">` 到 `/TenantCustomization/GetCustomCss?id=`；按 tenant logo 更新 `og:image`（`:139-170`）；
     - `initializeCookieConsent`（`:172-175`）；
     - `registerLocales(resolve,reject)`：非 `en-US` 动态 `import('@angular/common/locales/<angularLocale>.js')`、`registerLocaleData`，并 `NgxBootstrapDatePickerConfigService.registerNgxBootstrapDatePickerLocales()`，最后 `abp.ui.clearBusy()`（`:185-202`）。
3. Install URL 分支：`doConfigurationForInstallPage` 构造 default 主题（`getDefaultThemeForInstallPage`，`:93-110`），给 `appSessionService.theme` 和 `application.releaseDate` 赋值后初始化 body class，不走 session API（`:112-125`）。
4. `initializeLocalForage()`：强制 `LOCALSTORAGE` driver，name `IndoorLbs`，storeName `abpzerotemplate_local_storage`（`:83-91`）。
5. `handleLogoutRequest` 对 `account/logout` + returnUrl 的初始 URL 调用 `AppAuthService.logout(true, returnUrl)`（`:229-235`）。

Module 组装（`:237-272`）：`BrowserModule, BrowserAnimationsModule, AppModule, CommonModule.forRoot(), AbpModule, ServiceProxyModule, HttpClientModule, RootRoutingModule, MonitorProxyModule, RealProxyModule, LightProxyModule, CodeProxyModule, FormsModule`；声明 `RootComponent`（仅 `<router-outlet>`，`src/root.component.ts:3-7`）。
Providers：
- `API_BASE_URL` → `getRemoteServiceBaseUrl()`（`AppConsts.remoteServiceBaseUrl`，`:212-214,257`）；
- `APP_INITIALIZER` → `appInitializerFactory`，deps `[Injector, PlatformLocation]`（`:259-263`）；
- `LOCALE_ID` → `getCurrentLanguage()`（`abp.localization.currentLanguage.name`，`:216-218,265-267`）；
- `NZ_I18N` 固定 `zh_CN`（`:268`），与运行时 ABP 语言切换无关；
- `registerLocaleData(zh)` 在模块顶层调用（`:42-45`）。

其他启动辅助：`getBaseHref`（`:220-227`）；`initializeTenantResources` 用 `abp.setting.get(theme + '.App.UiManagement.Left.AsideSkin')` 拼 `og:image` 路径（`:160-168`）——这是 `ThemeHelper` 同类 key 规则的另一份内联复制。

### 1.4 AppPreBootstrap（`src/AppPreBootstrap.ts:15-213`）

- `getApplicationConfig`：XHR 取 `assets/<environment.appConfig>`（`:46-56`）；把 `appBaseUrl`/`remoteServiceBaseUrl` 中的 `{TENANCY_NAME}` 替换为子域 tenancyName，同时回填到 `AppConsts` 的**大量自定义运行期开关**：`appAutoLoginConifg, lightServiceBaseUrl, modelServiceBaseUrl, Is3DDisplay, IsOpenSeasonSetting, IsOpenControlAuthority, IsIframe, PermissionView, DealAlarmShow, IsOpenHeatRate, IsOpenDebug, turnDistance, cycleInterval, SimulateLocation, heightScale, IsUseCameraCode, IsHKCamera, HKCameraUrl, peopleModelScale, generalDrawing, IsJumpVideoAnalysisSystem, VideoAnalysisSystemURL, IsShowFaceRecognition, VideoServiceBaseUrl, linkList, linkListSelectIndex, IsHaveLightDataView, ConvertPosition` 及 `localeMappings`（`:55-100`）。
- `run`：`redirect=TenantRegistration` 跳注册；`impersonationToken` → `POST /api/TokenAuth/ImpersonatedAuthenticate?impersonationToken=`；`switchAccountToken` → `/api/TokenAuth/LinkedAccountAuthenticate?switchAccountToken=`；写入 accessToken 与加密 token cookie、清空 query、继续（`:17-40,114-160`）。
- `getUserConfiguration`：带 `.AspNetCore.Culture`、`Abp.TenantId`、Bearer 调 `GET {remoteServiceBaseUrl}/AbpUserConfiguration/GetAll`；`_.merge(abp,result)`；选择 clock provider（unspecified/utc/local）；按 `LocaleMappingService` 设置 moment locale 与 moment-timezone；`DynamicResourcesHelper.loadResources(callback)`（`:162-197`）。
- `DynamicResourcesHelper.loadStlyes()` 动态插入：`assets/metronic/themes/<theme>/css/style.bundle<span>.css`（RTL 用 `.rtl.css`）、PrimeNG datatable CSS、`assets/common/styles/metronic-customize.css`、`themes/<theme>/metronic-customize.css`、`metronic-customize-angular.css`，RTL 再加载 `abp-zero-template-rtl.css`；并把各 `XxThemeAssetContributor.getAssetUrls()` 拼到尾部（`R:shared/helpers/DynamicResourcesHelper.ts:28-58,60-112`）。主题字体资产贡献者本身在工作区可读，但它们只被这个零填充 helper 使用。
- `loadAssetsForInstallPage` 写 `abp.setting.values['App.UiManagement.Theme']='default'` 与 `default.App.UiManagement.ThemeColor='default'`（`:207-212`）。

### 1.5 AppModule 构成（`src/app/app.module.ts:96-201`）

- declarations：`AppComponent`、12 个 layout、12 个 brand、topbar、footer/stacked-footer、所有通知/聊天/资料/关联账号/登录尝试模态框、`ThemeSelectionPanelComponent`、`NotificationsComponent`、`FilterOriganizationPipe`（`:97-142`）。
- imports：CommonModule、FormsModule、HttpClient*、`ModalModule/Tooltip/Tabs/BsDropdown/Popover.forRoot()`、ng2-file-upload、`AbpModule`、`AppRoutingModule`、`UtilsModule`、`AppCommonModule.forRoot()`、`ServiceProxyModule`、`MonitorProxyModule`、`RealProxyModule`、`CodeProxyModule`、`OutLineProxyModule`、`LightProxyModule`、PrimeNG table/paginator/fileupload/progressbar/toast/dialog、PerfectScrollbar、Metronic `CoreModule`、NgxCharts、TextMask、ImageCropper、NgxSpinner（`:143-176`）。
- providers：`ImpersonationService, LinkedAccountService, UserNotificationHelper, ChatSignalrService, AlarmSignalrService, MessageService(prime), appServices, NgxSpinnerService, NzConfigService, {provide: RouteReuseStrategy,useClass: SimpleReuseStrategy}, PERFECT_SCROLLBAR_CONFIG`（`:177-192`）。
  - `ChatSignalrService`、`AlarmSignalrService`、`UserNotificationHelper` 是 app 级单例；`AlarmSignalrService` 即使不在 theme12 也会被实例化但只由 theme12 调用 `init()`。
- `forRoot()` 只返回 `providers:[appServices]`（`:194-200`），但根模块是直接 `imports: AppModule`，没有调用 `forRoot()`；`appServices` 已在上方 providers 注册一次。

### 1.6 路由结构

**根路由（`R:root-routing.module.ts:5-22`）**
- `''` → redirect `/app/main/mapview`（旧 mapLocation/dataview/deviceview 的候选作为注释保留，`:6-10`）；
- `account` → lazy `import('account/account.module')`（`:11-15`）；无根 wildcard。
- `RouterModule.forRoot(routes)`，无 preloading 策略（`:18-22`）。
- 监听 `NavigationEnd` 后按 URL 切换 body class；保留 `m-brand--minimize`、`m-aside-left--minimize` 等**旧 Metronic class**（`:52-77`），但 shell 实际用 `kt-*` class（`R:shared/common/ui/app-ui-customization.service.ts:13-81`），属于模板迁移遗留。

**App 路由（`src/app/app-routing.module.ts:9-39`）**
- `path:'app', component: AppComponent, canActivate:[AppRouteGuard], canActivateChild:[AppRouteGuard]`；
- children：`''` 下 `notifications` → `NotificationsComponent`；`''` → redirect `/dashboard`；`main` → lazy `MainModule`（`data:{preload:true}`，**无 canLoad**）；`admin` → lazy `AdminModule`（`data:{preload:true}`，`canLoad:[AppRouteGuard]`）；`**` → redirect `notifications`（`:16-36`）。
- 注意：`/app` 默认重定向目标是 `/dashboard`，但根路由没有 `/dashboard`，正常入口 `/app/main/mapview` 不经过它；直接访问 `/app` 存在死链风险。`notifications` 路由在 `/app` 下，故 `/app/notifications` 可直达。`data.preload` 在本仓库未见 `PreloadAllModules` 消费。
- 事件订阅：`RouteConfigLoadStart` → `abp.ui.setBusy()`，`RouteConfigLoadEnd` → `clearBusy()`（对每个懒加载全局遮罩）；`NavigationEnd` 更新 `meta[property=og:url]`，用 `document.querySelector(...).setAttribute` 无空值保护（`:47-60`）。

**主要子模块**
- `MainRoutingModule`（`src/app/main/main-routing.module.ts:38-95`）：`''` 下约 31 个组件路由；**58-88 行所有 `data.permission` 都是 `''`**（旧的权限串路由全部注释在 42-56）。`dataview / mapview / deviceview` 三个入口带 `data.keep:true`（79-81）；`mapLocation` 的 keep 已不在活动路由上（71）。
- `AdminRoutingModule`（`src/app/admin/admin-routing.module.ts:28-45`）：
  - `users → Pages.Administration.Users`；`roles → Pages.Administration.Roles`；`auditLogs → Pages.Administration.AuditLogs`；`maintenance → Pages.Administration.Host.Maintenance`；`hostSettings → Pages.Administration.Host.Settings`；`editions → Pages.Editions`；`languages → Pages.Administration.Languages`；`languages/:name/texts → Pages.Administration.Languages.ChangeTexts`；`tenants → Pages.Tenants`；`organization-units → Pages.Administration.OrganizationUnits`；`subscription-management` 与 `invoice/:paymentId → Pages.Administration.Tenant.SubscriptionManagement`；`tenantSettings → Pages.Administration.Tenant.Settings`；`hostDashboard → Pages.Administration.Host.Dashboard`；`demo-ui-components → Pages.DemoUiComponents`；
  - `install / ui-customization / admin-user` **无 permission data**（43-45）。
- `AccountRoutingModule`（`src/account/account-routing.module.ts:28-57`）：AccountComponent 壳 + children：`login/register/register-tenant/.../email-activation/confirm-email/send-code/verify-code` 走 `AccountRouteGuard`；支付/购买/升级/select-edition 等无 guard；`wxloginCallback` 在壳外。另有 constructor 监听 NavigationEnd 切换 body class（`:63-98`），与根路由的同类监听**重复**，且顺序不保证。

### 1.7 守卫与权限实际效果

`AppRouteGuard`（`src/app/shared/common/auth/auth-route-guard.ts:10-94`）：
- `canActivateInternal(data,state)`：
  1. `UrlHelper.isInstallUrl(location.href)` → 直接 `true`（`:21-23`）；
  2. `AppConsts.IsIframe === true` → 直接 `true`（`:28-31`，可在 iframe 下完全绕过登录校验）；
  3. `!this._sessionService.user` → `/account/login`（`:38-41`）；
  4. 无 `data` 或无 `data['permission']` → `true`（`:43-45`）；有 permission 且 `isGranted` → `true`，否则跳 `selectBestRoute()`（`:47-52`）。
- `canLoad` 在懒加载 admin 入口也调用同一逻辑（`:63-65`）；`canActivateChild` 委托 `canActivate`（`:59-61`）。由于 `main` 没有 canLoad，懒加载 chunk 对**已登录**用户总可下载；其子路由的 `permission:''` 视为无权限要求。
- `selectBestRoute()` 在 `!user` 时返回 `/account/login`，否则**第一条实际 return 固定为 `/app/main/dataview`**（`:67-73`）；下面按 `HostDashboard/Tenant.Dashboard/Tenants/Users` 判断的 ABP 模板分支与 `return '/app/notifications'` 是**不可达死代码**（`:76-94`）。该 dataview 与默认 mapview、AccountRouteGuard 的 mapview 不一致。
- `AccountRouteGuard`（`src/account/auth/account-route-guard.ts:15-43`）：`?ss=true` 放行；已有 user 则 `navigate(selectBestRoute())` 且 `selectBestRoute` 固定返回 `/app/main/mapview`（`:28-32`）；其余模板判断亦为死代码（`:34-43`）。
- 权限字符串散落在：菜单 `AppMenuItem.permissionName`（`src/app/shared/layout/nav/app-navigation.service.ts`）、路由 `data.permission`（admin-routing / main-routing）、模板 `permission` pipe（topbar 用户菜单、ui-customization）和 `checkFeature` pipe（topbar 聊天项）。没有集中权限枚举。
- 退出/登录：`AppAuthService.logout` 用 XHR `GET {remote}/api/TokenAuth/LogOut`（带 `Abp.TenantId` 与 Bearer），回调里清 token、清 `enc_auth_token` cookie、`location.href=''`（`src/app/shared/common/auth/app-auth.service.ts:8-31`）。`LoginService.login` 写 token + 加密 cookie 后强制 `location.href = appBaseUrl`（或 returnUrl），整页重启（`src/account/login/login.service.ts:137-178`）。

### 1.8 SimpleReuseStrategy（`src/app/SimpleReuseStrategy.ts:13-55`）

- 实现 `RouteReuseStrategy`；`_cacheRouters: {[key:string]: any}`，key 为 `route.routeConfig.path`（`:15,31`）。
- `shouldDetach`: 仅 `route.data.keep` 为真才返回 true（`:17-26`）；`store` 存 `{snapshot, handle}`（`:28-35`）。
- `shouldAttach`: 只要 `routeConfig` 存在且 cache 有同名 key 就返回 true（`:37-40`），**不检查该路由是否配置 `data.keep`**；`retrieve`: 拒绝 `routeConfig.loadChildren` 或 cache 不存在，返回缓存 handle（`:42-47`）；`shouldReuseRoute`: 仅 `future.routeConfig === curr.routeConfig`（`:49-52`，与 Angular 默认相当）。
- 实际 `keep:true` 仅在 `main-routing` 的 `dataview/mapview/deviceview`（`src/app/main/main-routing.module.ts:79-81`）。
- 风险/行为：
  1. 缓存 key 不是 `url`，不同父路径下同名子路由会互相覆盖/误 attach；
  2. 没有 `evict`/清空机制，detach 的组件实例（含 SignalR、地图、DOM 监听）一直驻留，内存/订阅泄漏；
  3. 可复用路由上 `OnInit` 不会重跑，但地图页各种 `abp.event.on` 与 `SignalRHelper.initSignalR` 已经注册；再次激活不会重建。`shouldAttach` 不检查 keep 还会让同名非 keep 路由复用缓存；
  4. 主题切换是整页 reload，所以不会跨主题复用；路由参数变化未被该策略比较。

### 1.9 Main 模块与 Account 模块（与 shell 的对接）

- `MainModule`（`src/app/main/main.module.ts:187-312`）是大杂烩：导入 PrimeNG 全家桶、ngx-bootstrap、`NgxEchartsModule`、`AngularOpenlayersModule`、**`@node_modules/ng-zorro-antd/*` 的 NzButton/NzProgress/NzIcon/NzList/NzTag/NzRadio/NzSwitch/NzInput/NzDivider/NzCarousel**、`NZ_ICONS` 全量 AntDesign 图标映射（`:126-160,178-185`），provider 注册 map/device alarm SignalR、`CalculateService`、`OlmapService`、datepicker 配置等（`:288-309`）。它不声明任何 layout；router-outlet 内容由 layout 负责。
  - 版本线索：`package.json` Angular `8.0.0`、CLI `8.0.1`、TypeScript `3.4.5`，但 `ng-zorro-antd` 是 `^11.4.1`，代码用 `@node_modules/...` 直接 import；这是升级/重写时必须先解耦的耦合点。
  - 顶层 `NgxBootstrapDatePickerConfigService.registerNgxBootstrapDatePickerLocales()` 在模块文件 import 时执行（`:107`），与 root.module 的再次调用重叠。
- `AccountModule`（`src/account/account.module.ts`）与 AccountComponent（见 §2.6）提供 `/account` 的登录/注册/支付壳，和 AppComponent 完全分离；`LanguageSwitchComponent` 在 declarations（`:82`）但全仓库**没有任何模板或代码引用 `<language-switch>`**。

## 2. 12 个主题与 theme12 特殊壳

### 2.1 共同基类

`ThemesLayoutBaseComponent extends AppComponentBase`（`src/app/shared/layout/themes/themes-layout-base.component.ts:8-60`）：
- 字段 `tenant: TenantLoginInfoDto`、`subscriptionStartType`、`editionPaymentType`、`installationMode=true`；
- `defaultLogo = AppConsts.appBaseUrl + '/assets/common/images/app-logo-on-' + this.currentTheme.baseSettings.menu.asideSkin + '.svg'`（`:15`）；
- `userMenuToggleOptions`（`ToggleOptions`，target `body`，切 `kt-header__topbar--mobile-on`/`kt-header-mobile__toolbar-topbar-toggler--active`，`:17-21`）；
- 订阅提示：`subscriptionStatusBarVisible()`（tenant 且 trial/即将过期）与 `subscriptionIsExpiringSoon()`（时区取 utc + `AppConsts.subscriptionExpireNootifyDayCount`，`:29-39`）；`getTrialSubscriptionNotification()` 用 `this.l('TrialSubscriptionNotification', <strong>版名</strong>, <a ...>...)`，返回值用 `[innerHTML]` 喂模板（`:49-59`）。
- 该基类不持有菜单、不发出数据请求；具体主题只补 offcanvas/header 引用与 `installationMode`。
- 每个主题 TS 的结构几乎相同（`default 35行 / theme2 37 / theme3 34 / theme4 30 / theme5 30 / theme6 36 / theme7 36 / theme8 30 / theme9 42 / theme10 30 / theme11 35`）；theme3/4/5/8/10 还会通过 `LayoutRefService.addElement('header', ...)` 注册 header（如 theme10 `:24-29`）；theme9 把 `kt_aside` ViewChild 与双 toggleBy 配置进 `menuCanvasOptions`（`:15-27`）；theme12 例外（756 行，见 §2.3）。

### 2.2 12 个主题结构对比（11 个 Metronic + theme12）

| 主题 | 左侧导航 / 菜单宽度定位 | Header 与顶部菜单 | 品牌 | 内容区与 footer | 备注 |
|---|---|---|---|---|---|
| default | `kt-aside`（fixed/static 由 theme 设置决定，`:29-30`）；`<side-bar-menu>`（`:36`） | `kt-header` + `topbar`（`:43-52`）；header menu wrapper 内遗留 `<button class="btn btn-primary">测试</button>`（`:45-49`） | `default-brand`（`:32`）在 aside 内，brand 有折叠按钮 `kt_aside_toggler`；`toggleLeftAside()` 切 `body.kt-aside--minimize`（`default-brand.component.ts:23-25`） | `kt-grid__item--fluid ...` 包 `<router-outlet>`（`:70-72`）；`<footer-bar>`（`:73`） | 唯一带“测试”按钮；ABP 原版侧栏主题 |
| theme2 | 无 aside（无 side-bar） | `kt-header__top>kt-container`: brand + topbar；`kt-header__bottom`: `<top-bar-menu>`（`:23-38`） | `theme2-brand` 在 header（`:27`），mobile logo 固定 `app-logo-on-dark.svg`（`:5`） | `kt-container kt-body kt-grid__item--fluid` 内容（`:56-60`）；`<stacked-footer-bar>`（`:64`） | 顶部菜单、非 tab；无侧栏 |
| theme3 | aside fixed（`:26-27`）；`<side-bar-menu *ngIf="currentTheme.isLeftMenuUsed">`（`:33`） | header 中 `<top-bar-menu>` + `<topbar>`（`:40-45`） | `theme3-brand` 在 aside（`:29`） | 内容 `:62-63`；`<footer-bar>`（`:65`） | 同屏可能有 top 菜单与侧栏（仅当 isLeftMenuUsed） |
| theme4 | 无 aside | 单 header 容器：brand、`<top-bar-menu>`、`<topbar>` 并排（`:21-28`） | `theme4-brand`（`:23`） | 双层 fluid wrapper 包 outlet（`:40-46`）；`<stacked-footer-bar>`（`:49`） | 无侧栏；顶部菜单 |
| theme5 | 无 aside | `kt-header__top`: brand+topbar；bottom: `<top-bar-menu>`（`:21-36`） | `theme5-brand`（`:25`） | 内容在 `:38-52`（mobile 订阅提示嵌在内容前）；`<stacked-footer-bar>`（`:55`） | 无侧栏；顶部菜单 |
| theme6 | aside fixed（`:24`），**aside 内无 brand**；side-bar 无条件（`:27`） | header 内有 `theme6-brand` + `<topbar>`（`:34-39`） | brand 在 header（`:36`） | outlet `:52-53`；`<footer-bar>`（`:55`） | 侧栏无品牌 |
| theme7 | aside fixed，brand 在 aside（`:24-27`）；side-bar 无条件（`:30`） | header 有空 `kt-header-menu-wrapper`（`:38-39`）+ topbar（`:40`） | `theme7-brand`（`:26`） | outlet `:54-55`；`<footer-bar>`（`:57`） | 顶部菜单区域是空壳 |
| theme8 | 无 aside | header top brand+topbar；bottom `<top-bar-menu [isTabMenuUsed]="true">`（`:24-40`） | `theme8-brand`（`:29`） | outlet `:57-61`；`<footer-bar>`（`:66`） | 双 header；tab 化顶部菜单 |
| theme9 | aside fixed，无 brand 在 aside（`:24-30`）；side-bar `*ngIf="isLeftMenuUsed"`（`:27`） | header：`kt-aside-toggler` + `theme9-brand` + topbar（`:34-45`） | brand 在 header（`:42`） | `kt-container kt-body` 内 outlet（`:57-61`）；`<footer-bar>`（`:64`） | aside 通过 `kt_aside_toggler` 折叠 |
| theme10 | 无 aside | header top brand+topbar；bottom `<top-bar-menu [isTabMenuUsed]="true">`（`:23-42`） | `theme10-brand`（`:28`） | outlet `:56-63`；`<footer-bar>`（`:65`） | 与 theme8 近似；额外注册 header 到 LayoutRefService |
| theme11 | header 在 `kt-wrapper` 顶层；`kt-container kt-body` 内嵌 `aside`（`:36-43`）；side-bar `*ngIf="isLeftMenuUsed"`（`:40`） | header 内 brand + topbar（`:28-35`） | `theme11-brand`（`:31`） | outlet `:57-59`；`<footer-bar [useBottomDiv]="false">`（`:62`） | 侧栏放在 body 容器内；`kt_aside_close_btn` 在 wrapper 顶层（`:22-24`） |
| theme12 | 无 Metronic aside；自绘顶部菜单（见 §2.3） | 无 `<topbar>` / `<top-bar-menu>` | 无 brand 使用（`theme12-brand` 被声明但不被模板使用） | `.index_center.w1360 > <router-outlet>`（`:73-75`）；无 footer（124-127 注释） | 产品特殊壳 |

共性与细节：
- 11 个 Metronic 主题都以 `<div id="kt_header_mobile" class="kt-header-mobile">` 开头（如 default `:2-22`、theme2 `:2-17`），带 `kt-header-mobile__toggler` 与 `ktToggle`；侧栏主题用 `ktOffcanvas [options]="menuCanvasOptions"`（default `:29-30`、theme6 `:24`、theme7 `:24`、theme9 `:24`、theme11 `:37`），非侧栏主题只有 mobile topbar toggle。
- `theme10`、`theme8` 的 `top-bar-menu [isTabMenuUsed]="true"` 在 TS 中控制 `kt-menu__item--tabs` 等类（`top-bar-menu.component.ts:107-153`）；`theme2/3/4/5` 不传，按普通 dropdown 菜单渲染。
- 11 个 Metronic 主题全部有 `<router-outlet>`（default `:71`，theme2 `:58`，theme3 `:63`，theme4 `:44`，theme5 `:51`，theme6 `:53`，theme7 `:55`，theme8 `:60`，theme9 `:60`，theme10 `:59`，theme11 `:58`）；footer 要么 `<footer-bar>`（default/3/6/7/8/9/10），要么 `<stacked-footer-bar>`（2/4/5），或 `<footer-bar [useBottomDiv]="false">`（11）。
- **所有可读 layout 模板都没有页面标题 / breadcrumb / subheader**；唯一带 `kt-subheader` 的是路由页 `notifications.component.html:2-14` 和 `ui-customization.component.html:2-12`。主内容页自己决定标题。
- 旧 `m-*` 与 `kt-*` 的 class 体系并存（`R:root-routing.module.ts:56-77` vs `R:shared/common/ui/app-ui-customization.service.ts:13-81`）；旧版 `getSelectEditionBodyClass()`、`getTopBarMenuContainerClass()` 返回 `m-*`（`:83-119`），为 ABP/Metronic 历史遗留。

### 2.3 theme12：产品专属的报警/大屏壳

**模板（`theme12-layout.component.html:1-127`）**
- 顶部 `.header > .map_header.clearfix.index_top`（`:1-72`）：
  - 左：`.menu.menu_left > .top_left` 一个 dropdown，带 `currentTitle` 与 `assets/images/index1.png`；下拉用 `*ngFor="let item of menu.items"`，`isShowMenu(item)` 为真才 `<a (click)="changeMenu(item.name)" [routerLink]="item.route" [queryParams]="item.parameters">`，否则渲染 `.hide-menu` 的禁用 `javascript:;`（`:3-27`）；
  - 中：`<img src="assets/images/header_bg1.png">` + 居中大标题 `{{systemTitle}}`（`:28-35`）；
  - 右：时间 `{{now|date:'HH:mm:ss'}}` 与日期 `{{now|date:'yyyy-MM-dd'}}` 每秒刷新（`:36-48`），以及 `currentUser` 下拉：用户管理（需要再输管理密码）、机构管理（`/app/admin/organization-units`）、退出（`:50-69`）。
- 内容：`<div class="index_center w1360"><router-outlet></router-outlet></div>`（`:73-75`）——**不在页面内容里留 padding-top 容器**，由全局 `.index_center`/页面 CSS 处理。
- `p-dialog`（宽度 300）管理密码弹窗：输入 `menuInput.pswd`，调用 `toLogin()`；隐藏 `menuInput.username`（`:76-103`）。
- 右下角 `div.lightAlarm` 条件 `isShowLightAlarm==true`：关按钮、标题“消息”、按 `light_alarm_list` 列出图标/报警名/计数，点 `toAlarmInfo(item)` 跳转（`:104-123`）。
- `.index_foot2` 版权/版本 footer 被注释（`:124-127`）。

**TS 关键行为（`theme12-layout.component.ts`）**
- 字段：`currentTitle='目标定位'`、`systemTitle='人员定位系统'`、`currentCopyrightInfo='版权所有：河南航飞光电科技有限公司'`（`:65-67`）；`show_query = abp.setting.get('operate_config:query') === 'True'`（`:91`）；`superUser=['admin','cadmin','hfadmin','qmadmin']`（`:89`）；`Is3DDisplay` 取 `AppConsts.Is3DDisplay`，并显式判断未定义则置 false（`:129-141`，其中 `==` 比较是 bug 但不改行为）。
- `ngOnInit`（`:121-227`）：
  1. `installationMode = UrlHelper.isInstallUrl(...)`；
  2. `menu = authPerpareMenus()` = `_appNavigationService.getTopMenu()`，并把 `performmance` 项按 `show_query` **splice 掉**（`:143,229-237`）；
  3. `currentTitle`：先 `getAllMenu()` 找 `router.url.endsWith(p.route)`，再用 `menu` 再找一次，赋值 `this.l(name)`（`:145-153`）；
  4. `currentUser`：iframe 时为 `'CAdmin'`，否则取 `_sessionService['user']['loginUserName']`，再回退 `userName`（`:158-169`，用下标访问私有字段）；
  5. 非 iframe 且非 superUser：`menuOrder = user.menuOrder.split(',')`，若含 `'9'` 则 `AppConsts.PermissionView=true`（`:170-181`）；
  6. `systemTitle = abp.setting.get('AppConfig:title')`、`currentCopyrightInfo = abp.setting.get('AppConfig:Copyright')`（`:186-187`）；
  7. `markerTreeData = JSON.parse(localStorage.getItem('markerTreeData'))`（`:189`）；随后 `getTreeDataFromServer()`、`getAlarmHistories()`、`setAlarmMessage()`（`:190-193`）；
  8. `abp.event.on('abp.alarm.query', ...)` 递减未读数、`abp.event.on('abp.origin.update', ...)` 重拉组织树（`:194-201`）；
  9. router 事件在 `dataview/mapview` 重取报警，在 `loc/history` 改标题“行为分析”、`loc/locAlarms` 改“报警管理”（`:203-217`）；`getCurrentRouter(router.url)` 按 URL 再映射一堆中文标题（`:218,239-278`）；
  10. `now = new Date(); setInterval(() => this.now = new Date(), 1000)`（`:219-222`）——**没有保存 timer id**，`ngOnDestroy` 里的 `clearInterval(this.timer)` 无效（`:680-683`）。
  11. `initLightAlarm()` 调用被注释（`:223`），实际不会请求灯控报警统计；`isShowLightAlarm` 因而保持 undefined。
- `getTreeDataFromServer()`（`:603-677`）：`SignalRHelper.initSignalR(() => AlarmSignalrService.init())`（`:607-610`）后调 `_organizationUnitService.getOrganizationUnitsWithMarkers()`，把结果写入 `localStorage.markerTreeData`，并用 `ArrayToTreeConverterService.createTree` 构建带 label/expandedIcon/leaf/data/icon 的树（`:611-676`）。
- `getAlarmHistories()`（`:689-707`）：`AlarmHistoriesServiceProxy.getAll('', endTimeFilter, startTimeFilter, -1, false, true, '', 0, 999)`，`result.items.filter(!isDeal)`，更新未读数，并 `abp.event.trigger('abp.alarm.info', dealAlarm.splice(0,6))`。
- `setAlarmMessage()`（`:348-586`）：监听 `abp.locationService.alarmMessage`（由 `theme12.services.ts:54-56` 从 `signalr-alarmLocation` 转发）；对 `cmd` 分类拼 `notifymsg` 字符串（`:411-483,551-583`），解析 `monitorStyle` 字符串的 5 位开关：`[0]` 视频联动 → `abp.alalrm.monitor`，`[2]` 语音 → `audio.play()`，`[3]` 弹框 → `abp.alarm.alert`，`[4]` 声光 → `abp.light.open`（`:520-548`）；再触发 `abp.alarm.info`（`:583`）。
- 其它：`changeMenu(name)` 直接 `this.currentTitle=this.l(name)`（`:685-687`）；`ngAfterViewInit` 只 `creatAudio()`（`:595-601,714-716`）；`toAlarmInfo` 按 `item.type` 路由到 `/app/main/loc/equipment` 或 `/loc/locAlarms` 带 `type` query（`:331-347`）；`toUsers()` 打开密码弹窗，`toLogin()` 调 `TokenAuthServiceProxy.login`，成功再跳 `/app/admin/admin-user`（`:725-750`）——**用户管理入口二次验证只在客户端流程里**。

**样式与资产**
- `theme12-layout.component.less:14-21` `.header{position:absolute;top:0;width:100%;background:#000F2A;z-index:10}`；`.main_title` 绝对居中 36px 白色标题（`:69-88`）；`.lightAlarm` 固定右下 300×170、红色底（`:131-149`）。
- `common.less:1-8` 仅 `.warn_text`；`theme12.services.ts:62-74` 延迟 5 秒后 `abp.signalr.connect()` + `startConnection(abp.appPath + 'signalr-alarmLocation')`，断线后 10 秒重连（`:22-32`）；`disconnect()` 设置 `willConnect=false` 并 stop（`:75-80`）。
- `theme12-brand` 文件存在并被 AppModule 声明（`app.module.ts:71,141`），但 layout 模板**未使用** `<theme12-brand>`；其 `clickTopbarToggle`（旧 `m-topbar--on`）和 `clickLeftAsideHideToggle` 无调用者（`theme12-brand.component.ts:25-31`）。
- Theme12 的“主题设置”组件（`src/app/admin/ui-customization/theme12-theme-ui-settings.component.html:1-138`）仍提供 fixed header/menu/footer/submenu 等选项并保存（TS `:27-49`），但 theme12 layout 只消费 `systemTitle` 等设置，**这些选项对 theme12 无实际渲染效果**；`abp.signalr` 属性由 `SignalRHelper.initSignalR` 初始化，并与 chat 共享全局 `abp.signalr` 对象。

### 2.4 主题选择机制（两条路径）

1. **快速面板（仅当设置开启）**：`AppComponent.isQuickThemeSelectEnabled = setting.getBoolean('App.UserManagement.IsQuickThemeSelectEnabled')`（`src/app/app.component.ts:37`）；根模板在 `!installationMode && isQuickThemeSelectEnabled` 时渲染 `<theme-selection-panel>`（`app.component.html:23`）；topbar 在相同条件下显示 `#kt_theme_selection_panel_toggle`（`topbar.component.html:21-27`）。
   - `ThemeSelectionPanelComponent`：`offcanvasOptions = {baseClass:'kt-demo-panel',closeBy:'kt-theme_selection_panel_close',toggleBy:'kt_theme_selection_panel_toggle'}`（`:16-21`）；`ngOnInit` 用 `currentTheme.baseSettings.theme`（`:29-31`）；`getLocalizedThemeName(str)=l('Theme_'+toPascalCase(str))`（`:33-35`）；`changeTheme(themeName)` → `UiCustomizationSettingsServiceProxy.changeThemeWithDefaultValues(themeName)` 成功后 **`window.location.reload()`**（`:37-41`）。
   - 面板模板硬编码 11 个选项：`default, theme2, theme3, theme5, theme6, theme7, theme8, theme9, theme10, theme11, theme12`（`:11-75`）——**漏了 theme4**；面板宽 320px（less `:1-3`）。
2. **后台“Visual Settings”页**：`UiCustomizationComponent` 拉 `getUiManagementSettings()` 按主题名数字排序（`ui-customization.component.ts:29-34`），模板 `*ngFor` 渲染 12 个设置子组件（`ui-customization.component.html:17-50`）；各 `themeN` 设置组件保存时改 `settings.theme='themeN'`，调 `updateDefaultUiManagementSettings`/`updateUiManagementSettings`/`useSystemDefaultSettings` 后 reload（theme2 TS `:22-43`，theme12 TS `:21-43`）。此页权限依赖模板 `permission` pipe：有 `Pages.Administration.UiCustomization` 显示“SaveAsSystemDefault”，否则显示“Save”与“UseSystemDefaults”（theme12 settings html `:119-137`）。
- 底层设置：`ThemeHelper.getTheme()` → `abp.setting.get('App.UiManagement.Theme')`；`getAsideSkin()`/`getHeaderSkin()` 用 `<theme>.App.UiManagement.Left.AsideSkin` / `<theme>.App.UiManagement.Header.Skin`（`ThemeHelper.ts:1-13`）；主题选择 API 见 `R:shared/service-proxies/service-proxies.ts:25614` 附近（`ChangeThemeWithDefaultValues`）及 `getUiManagementSettings` `:25558-...`。
- 主题信息来自 `AppSessionService.init()` 的 `GetCurrentLoginInformationsOutput.theme`（`R:shared/common/session/app-session.service.ts:63-72`）；`UiCustomizationSettingsDto` 含 `baseSettings` 与 server 计算的 `isLeftMenuUsed/isTopMenuUsed/isTabMenuUsed/allowMenuScroll`（`R:shared/service-proxies/service-proxies.ts:46607-46612`）。`AppComponent` 的 `theme` 则独立从 `abp.setting` 读取，两者来源不同。
- CSS 动态加载：`DynamicResourcesHelper`（见 §1.4）；`AppUiCustomizationService.getAppModuleBodyClass()` 依 `baseSettings.layout.layoutType/header.desktopFixedHeader/header.mobileFixedHeader/menu.fixedAside/menu.defaultMinimizedAside/menu.position===left/subHeader/footer` 拼 `kt-page--* kt-header--* kt-aside--* kt-subheader--*` 等（`R:shared/common/ui/app-ui-customization.service.ts:13-81`）；`getLeftAsideClass()` 依 `menu.submenuToggle` 与 `fixedAside`（`:91-103`）；`getSideBarMenuItemClass` 依 active/submenu（`:128-140`）。

### 2.5 12 个主题之外：主题资产贡献者

- 12 个 `Theme*AssetContributor` 都实现 `IThemeAssetContributor.getAssetUrls(): string[]`（`themes/ThemeAssetContributor.ts:1-3`）；例如 default 返回按 headerSkin/asideSkin 拼的 Metronic 皮肤 CSS（`themes/default/DefaultThemeAssetContributor.ts:5-16`），theme2 返回 `/assets/fonts/fonts-asap-condensed.css`（theme2 文件 `:4-6`），theme3/6 返回 montserrat，theme11/12 返回 `['']`。
- 它们只在 `R:shared/helpers/DynamicResourcesHelper.ts:60-112` 被 `new` 使用（非 Angular provider），所以属于**全局样式加载器的一部分**，不是可注入服务。

### 2.6 Account 壳（与 App 壳对比）

- `AccountComponent` 模板（`src/account/account.component.html:1-18`）是独立的极简登录壳：`.login_head` 固定标题（硬编码“浦东法院人员定位系统”，并保留多行注释的其它客户标题，`:1-12`）+ `.login_bg` 背景层（`:13-15`）+ `.login_det` 容器内仅 `<router-outlet>`，且 `*ngIf="!appAutoLoginConifg"`（`:16-18`）。**没有** App 的 topbar、侧栏、footer、通知、聊天、主题选择；App 壳与 Account 壳互不复用模板。
- `account.component.less`：HTML/body `min-width:1360px`、背景半透明（`:1-8`）；`.login_head` fixed 顶栏（`:11-29`）；`.login_bg` 引用 `assets/images/login_bg.png`（`:31-40`）；`.login_det` 绝对定位居中（`top:50%; right:22%; width:250px`）浮动登录框（`:42-56`）；`.fon` 表单内 `.in/.code/.btn` 等定宽输入样式（`:58-137`）。与 Metronic 的 `kt-*` 定位规则独立，仅与 theme12 的 1360 设计理念一致。
- `AccountComponent` TS（`src/account/account.component.ts:17-91`）：注入 `Router, LoginService, AppUiCustomizationService, ViewContainerRef`；`tenantChangeDisabledRoutes`（`:23-33`）为支付/注册/升级等页面禁用租户切换；`showTenantChange()`（`:48-58`）仅在启用多租户且 URL 不支持 tenancyName 且不在禁用路由时返回 true；`useFullWidthLayout()` 仅对 `/account/select-edition` 为 true（`:60-62`）；`ngOnInit` 先设 account body class（`:64-65`），若 `AppConsts.appAutoLoginConifg` 为 true 则用硬编码 `cadmin/C@123` 自动调用 `LoginService.authenticate`（`:66-76`）；`getBgUrl()` 拼当前主题的 `bg-4.jpg`（`:84-86`）但当前模板**未调用**，`showTenantChange/useFullWidthLayout/getBgUrl` 在当前模板均为未使用代码；`supportsTenancyNameInUrl()` 判断 `appBaseUrlFormat` 是否含 `{TENANCY_NAME}`（`:88-90`）。
- 账号侧路由守卫与顶栏语言：`AccountRouteGuard` 决定已登录用户的回跳（§1.7）；`account/language-switch.component.*` 只写 `Abp.Localization.CultureName` cookie 并 reload，无服务端持久化（`language-switch.component.ts:23-32`），且当前无模板引用（全仓库仅 `account.module.ts:16,82` 声明）——即 Account 壳与 App 壳**语言机制不一致且账号页实际无语言选择器**。
- 对比总结：App 壳是 12 主题、ABP 服务密集的单页应用；Account 壳是独立 CSS 定位的静态登录页（模板仅 18 行 + less 154 行），但两者通过 `AppUiCustomizationService` 的 `kt-*` body class、`getAccountModuleBodyClass`、root-routing 的 body class 监听挂钩；重写应把 Account 作为独立入口布局，不要把登录页塞进 App 主题壳。

## 3. 顶栏、菜单、权限与响应式

### 3.1 Topbar（`src/app/shared/layout/topbar.component.ts:12-170`、`.html:1-204`）

继承 `ThemesLayoutBaseComponent`，是 11 个 Metronic 主题共享的全局顶栏（theme12 不用）。模板元素顺序：
1. 订阅到期提示（仅桌面 `d-none d-lg-block`；trial/expiring 分支用 `getTrialSubscriptionNotification/getExpireNotification`，`:3-20`；移动端布局里另有 `mobile-subscription-warning` 副本，如 default layout `:54-68`）；
2. 快速主题 panel toggle（`:21-27`）；
3. 语言下拉，`languages.length > 1` 时显示，当前语言 `currentLanguage.icon`，点选 `changeLanguage(language.name)`（`:28-48`）；
4. `<div headerNotifications dropdown ...>`（`:50`）；
5. 用户下拉（`:51-187`）：用户卡背景 `currentTheme.baseSettings.theme + '/images/bg/bg-1.jpg'`（`:62`）；有 impersonation 时 `BackToMyAccount`（`:71-82`）；`ManageLinkedAccounts`（`:83-94`）+ 最近 linked users 列表（`:95-109`）；`ChangePassword`、`LoginAttempts`、`ChangeProfilePicture`、`MySettings`（`:110-157`）；`VisualSettings` 仅在**无** `Pages.Administration.UiCustomization` 权限时显示（`:158-169`，管理员从左侧 Administration 菜单进入此页）；`DownloadCollectedData`（`:170-181`）；`Logout`（`:182-184`）；
6. 聊天连接中 loading（isHost 或有 `App.ChatFeature`，且 `!chatConnected`，`:189-195`）；已连接时 `#kt_quick_sidebar_toggle` 图标（`:196-202`）。
- TS：`isHost = !_abpSessionService.tenantId`（`:50`）；language 过滤禁用语言（`:52`）；`isImpersonatedLogin = impersonatorUserId>0`（`:54`）；`currentLanguage`、`shownLoginName`、`tenancyName`、`userName`、`profilePicture`（默认 `default-profile-picture.png`，`:27`）；`getProfilePicture()` 调 `ProfileServiceProxy.getProfilePicture()` 转 base64（`:114-120`）；`getRecentlyLinkedUsers()` 调 `UserLinkServiceProxy.getRecentlyUsedLinkedUsers()`（`:122-126`）；`changeLanguage` 先 `ProfileServiceProxy.changeLanguage` 再写 `Abp.Localization.CultureName` cookie（5 年）并 reload（`:84-98`）；`downloadCollectedData` 调 `prepareCollectedData()` 后 `this.message.success(...)`（`:165-169`）。
- 事件：`profilePictureChanged`、`app.chat.unreadMessageCountChanged`、`app.chat.connected`、`app.getRecentlyLinkedUsers`、`app.onMySettingsModalSaved`（`:62-82`）。**没有 OnDestroy 取消订阅**。
- `defaultLogo` 和 `isQuickThemeSelectEnabled` 在字段初始化时读取（`:28,33`）；若 `currentTheme` 尚未赋值则构造期会抛错（正常由 root APP_INITIALIZER 保证）。

### 3.2 菜单定义（硬编码）

`AppNavigationService`（`src/app/shared/layout/nav/app-navigation.service.ts:9-184`）：
- `getMenu()`（`:17-48`）：ABP 原版侧栏；首页有 3 条“系统首页”分别 `/app/main/mapview`（Host Dashboard 权限）、`/app/main/mapview`（Tenant Dashboard 权限）、`/app/main/deviceview`（Tenant Dashboard 权限）——**同路由重复，deviceview 需另行命中**；含 Tenants、Editions、LocationMarkers、LMaps、AlarmHistories、Report、IpCameras、Administration 分组（OrganizationUnits、Roles、Users、Languages、AuditLogs、Maintenance、Subscription、VisualSettings、Host/Tenant Settings 两条重名）与 DemoUiComponents。
  - 注意 `Report → /app/main/loc/report` 在 main-routing 中无此路由（仅有 reportInfo）；`IpCameras` 存在但权限为空；`/app/main/loc/report` 不可达 → 遗留条目。
- `getTopMenu()`（`:50-82`）：产品菜单；7 条：系统首页 `/app/main/mapview`（无 id，权限 `Pages.Tenant.Dashboard`）、地图管理 id1 `/app/main/loc/lMaps`、标签管理 id2 `/locationMarkers`、访客管理 id8 `/customerManager`、统计管理 id3 `/statisticInfos`、报警查询 id4 `/locAlarms`、区域设置 id6 `/RangeSetting`；其余设备/巡检/考勤/车位等都被注释。图标字段是 `/assets/images/*.png`。
- `getAllMenu()`（`:84-108`）：与 top menu 近似但多“用户管理 `/app/admin/admin-user`”“机构管理 `/app/admin/organization-units`”且系统首页为 `/app/main/mapLocation`（旧路由）；仅 theme12 用于初始化标题匹配。
- `getSideMenu()`（`:109-137`）：**另一套未使用的侧栏菜单**（`Dashboard/.../mapLocation/Tenants/Editions/LMaps/LocationMarkers/Administration`），无 `ngOnInit` 调用者（`side-bar-menu.component.ts:58-66` 用 `getMenu()`）。视为死代码。
- `showMenuItem(menuItem)`（`:156-183`）：
  - `SubscriptionManagement` 在 tenant 且 `!tenant.edition` 时隐藏（`:158-160`）；
  - `requiresAuthentication && !user` 隐藏；`permissionName && !isGranted` 隐藏；feature check（tenant 或 `!abp.multiTenancy.ignoreFeatureCheckForHostUsers` 时）不满足隐藏（`:162-176`）；
  - 有子项且自身未隐藏 → 递归 `checkChildMenuItemPermission`（`:178-180`）。
  - `checkChildMenuItemPermission`（`:141-154`）**在第一个有权限的子项就 return true，遇到有子项的子项直接 return 其递归结果**，不是完整 OR 遍历，跨分组权限判断可能误判。
- `AppMenuItem`（`app-menu-item.ts:13-45`）：`permissionName` 非空时自动 `requiresAuthentication=true`；`featureDependency` 为函数，`hasFeatureDependency()/featureDependencySatisfied()`（`:47-57`）。但 `app-navigation` 所有 `new AppMenuItem(...)` 都未传 featureDependency，feature 检查分支目前不会触发。
- 菜单名/多语言：菜单 name 混用 ABP key（如 `LocationMarkers`）和中文硬编码（`地图管理`、`用户管理`）；模板一律 `{{item.name | localize}}`（side-bar `:70-71`），无对应 key 时回退原文（`R:shared/common/pipes/localize.pipe.ts:24-37`）。top-bar 菜单**不显示文字，只显示图片**（见 §3.3）。
- 当前项高亮：side-bar `ngOnInit` 记录 `router.url.split(/[?#]/)[0]`（`:58-66`），`isMenuItemIsActive` 用 route startsWith 或去尾斜杠比较（`:72-100`）；top-bar 用 `item.route === this.currentRouteUrl` 精确相等（`:159-169`）。

### 3.3 侧栏菜单与顶部菜单组件

**SideBarMenu（`src/app/shared/layout/nav/side-bar-menu.component.ts:11-154` + `.html:1-92`）**
- `ChangeDetectionStrategy.OnPush`；`menuOptions`：desktop submenu dropdown（body 需 `kt-aside--minimize`），tablet/mobile accordion，`accordion.expandAll=false`（`:25-46`）。
- 模板：`ktMenu [options]="menuOptions" [perfectScrollbar]="{wheelPropagation:false}" [ngStyle]="{'max-height':'90vh',...}" [class]="ui.getLeftAsideClass()"`（`:2-11`）；递归 `#mMenuItem` 模板渲染子项、外链 `target=_blank`、`queryParams`、icon、`{{item.name | localize}}`、badge 支路（虽 `AppMenuItem` 无 badge 字段）与子菜单箭头（`:16-91`）。
- `mouseEnter/mouseLeave` 使用旧 `m-aside-left--fixed/minimize/m-hover` body class 与 `KTUtil.isInResponsiveRange('desktop')`（`:106-153`）——与当前 `kt-aside--*` class 命名不一致，可能是 Metronic 旧版残留导致 hover 展开不生效。
- 没有收起状态的持久化；brand 折叠按钮直接改 body class（default brand `:23-25`）。

**TopBarMenu（`src/app/shared/layout/nav/top-bar-menu.component.ts:12-195` + `.html:1-16`）**
- 模板极简：`ktOffcanvas [options]="offcanvasOptions"`（`toggleBy:'kt_header_mobile_toggler'`），`<ul>` 遍历 `menu.items`，`*ngIf="showMenuItem(item)"`，只渲染 `<a [routerLink]="item.route" [queryParams]="item.parameters"><img height=70 width=70 src="{{item.icon}}"></a>`；**无文字标签/无子菜单展开**（`:1-16`）。
- offcanvas 选项 `baseClass:'kt-header-menu-wrapper'`（`:37-45`）；`isTabMenuUsed` 输入控制 tab 样式（`:19`）；active 判断精确 route 相等（`:159-169`）；`mouseEnter/mouseLeave` 操作 `kt-menu__item--hover`（`:71-84`）。
- `getTopMenu()` 的每条 id 在 getAllMenu/getTopMenu 都有对应，但 permission 对没有对应权限的条目会隐藏（`showMenuItem`）。
- `nav/top-bar-menu.component copy.html`（88 行）不在任何模板引用，是旧版富文本菜单的快照（包含完整嵌套菜单与 `kt-menu__item` 结构）；确认不同于当前 16 行模板，属于死文件。

### 3.4 移动端 / 响应式

- 移动结构的“存在性”：11 个 Metronic 主题有 `kt-header-mobile`，带 `kt-header-mobile__logo` 或 `__brand`（theme5 用 `__brand`，其余用 `__logo`）与 toolbar 的 aside toggle + `ktToggle` topbar toggle；`ktOffcanvas` 用于侧栏与 topbar menu。e.g. default `:2-22,29-30`、theme3 `:9-17,26-27,40-44`、theme10 `:9-16,23-42`、theme11 `:9-37`。topbar-menu 另有自己的 offcanvas（`top-bar-menu.component.ts:37-45`）。
- **但** 全局 `html,body{min-width:1360px}`（`R:index.html:29-36`）、`.w1360{min-width:1360px}`（`src/app/shared/layout/layout.less:147-150`）、theme12 `.index_center` w1360、账号页同款 min-width（`src/account/account.component.less:1-8`）以及 `layout.less` **无任何 `@media`**（全文检索 0 条），说明产品实际上按 1360px 桌面宽设计；移动端模板主要是模板自带、在该产品下不可用/未验收，改写时不要假设它已可用。
- body class 由 `getAppModuleBodyClass` 生成（`R:shared/common/ui/app-ui-customization.service.ts:13-81`）：`kt-page--fluid|fixed`、header fixed/static/mobile-fixed、aside fixed/static 或 minimize、`kt-quick-panel--right|left`、`kt-demo-panel--right|left`、subheader 等；`kt-subheader--enabled` 总是拼上。isRtl 时加 `kt-quick-panel--left kt-demo-panel--left`。
- account 侧 body class 固定 `'kt-header--fixed kt-header-mobile--fixed kt-subheader--fixed kt-subheader--enabled kt-subheader--solid kt-aside--enabled kt-aside--fixed kt-page--loading'`（`R:shared/common/ui/app-ui-customization.service.ts:83-85`）；`AccountComponent` 在 `ngOnInit` 直接 `document.body.className = getAccountModuleBodyClass()`（`src/account/account.component.ts:64-66`），与 `AccountRoutingModule` 的 NavigationEnd 处理重复。
- 全局 `layout.less` 1124 行含 `@import ~ng-zorro-antd/style/entry.less` 等，且定义 `.index_top/.top_left/.top_right/.slide_left/.slide_right/.w1360` 等 theme12 风格的全局选择器；**没有 scoped**，会污染其它主题；在 `angular.json:57-61` 全局加载。

## 4. 会话/用户状态、ABP 依赖、全局变量、i18n/权限管道

### 4.1 AppSessionService（`R:shared/common/session/app-session.service.ts:1-104`）

- 私有 `_user: UserLoginInfoDto`、`_tenant: TenantLoginInfoDto`、`_application: ApplicationInfoDto`、`_theme: UiCustomizationSettingsDto`；getter `user/userId/tenant/tenancyName/tenantId/theme`；`getShownLoginName()` 多租户时 `tenant\user` 或 `.\user`（`:18-61`）。
- `init()`（`:63-77`）`SessionServiceProxy.getCurrentLoginInformations().toPromise()` 后赋值，并把 `result.user` **整对象写入 `window.localStorage.baseInfo`**；返回 theme。
- `changeTenantIfNeeded(tenantId?)` 设置 `abp.multiTenancy.setTenantIdCookie` 并 `location.reload()`（`:79-87`）；`isCurrentTenant`（`:89-104`）。
- 无 `Observable`/`BehaviorSubject`/`computed`；每个组件各自拿 `appSession` 引用读字段。登录/切换账号/tenants 依赖整页 reload。
- 会话依赖 `SessionServiceProxy`（生成 client，工作区 NUL，见 `R:shared/service-proxies/service-proxies.ts:21459`）；`AbpSessionService`/`PermissionCheckerService` 来自 `abp-ng2-module`（`src/tsconfig.json` 的 `@abp/*` 别名，`R:tsconfig.json`），当前工作区同一文件 NUL。

### 4.2 AppComponentBase（`R:shared/common/app-component-base.ts:25-240`）

- 抽象基类，constructor 用 `Injector` 手动 `injector.get` 一堆：`LocalizationService, PermissionCheckerService, FeatureCheckerService, NotifyService, SettingService, MessageService(abp), AbpMultiTenancyService, AppSessionService, AppUiCustomizationService, AppUrlService, pMessageService(primeng/api), NgxSpinnerService`；并 `new PrimengTableHelper()`（`:25-59`）。
- 所有 shell 组件都继承它（直接或经 ThemesLayoutBase）；因此每个组件都隐式依赖上述 ABP services。
- 方法：`l(key,...args)`/`ls`（`:99-118`，`localization.localize` 后 fallback key，再 `abp.utils.formatString` + 递归 `flattenDeep`）、`isGranted/isGrantedAny`（`:120-138`）、若干校验正则（`:139-164`）、`s(key)=abp.setting.get(key)`、`appRootUrl()`（`:165-171`）、`currentTheme` getter 返回 `appSession.theme`（`:173-175`）、`getMap/getAllMap/getMarker/getDepartment/prefixInteger` 等依赖 `localStorage.layerTreeData/markerTreeData` 的数据助手（`:177-239`）、`getMapCode/getTableViewMaxCount` 等 DOM 读取（`:60-89`）。
- 硬编码 `superUser=['admin','cadmin','hfadmin','qmadmin']`（`:43`）；`DisplayService` 也有一份（`src/app/shared/common/display.service.ts:16`）；theme12 又有第三份（`:89`）——**前端按用户名判断超级用户**，不是后端授权。

### 4.3 `appServices` 全局变量模式（`src/app/app.services.ts:1-18`）

- `@Injectable() export class appServices { public globalVar: object = {}; setGlobal(data){Object.assign(this.globalVar,data)} getGlobal()... getGlobalByKey(key)... }`；没有泛型、没有通知、没有持久化、没有命名空间。
- 注入位置：AppModule providers（`app.module.ts:184`）与 `forRoot`（`:198`）；消费方主要是地图（`map-location.component.ts:82,2790,3173-3194` 写入 `displayFeatures,childMap,region,name,video,dormat`；`map-dataview.component.ts:75`、`device-dataview.component.ts:82`、`data-view.component.ts:69` 注入）；theme12 注入了它但 **唯一使用处是注释**（`theme12-layout.component.ts:115,384`）→ 目前只被地图/设备页使用。
- 它不是挂在 `window` 的全局；真正的全局是 `window.abp`（脚本加载）与 `window.KT*`/`KTOffcanvas`（`scripts.bundle.js`）以及 `window.localStorage`（`baseInfo/layerTreeData/markerTreeData/yk/light` 等）。

### 4.4 ABP 依赖与“nullable”点

- 代码直接引用全局 `abp` 的 `auth`（`getToken/setToken`）、`session`（`userId/tenantId`）、`setting`（`get/getBoolean/values`）、`localization`（`currentLanguage/languages`）、`multiTenancy`、`notify`、`message`、`event`、`ui.setBusy/clearBusy`、`utils`、`clock`、`timing`、`signalr`、`notifications`、`log`、`appPath`。在 `src/AppPreBootstrap.ts:175-196` 中由 `_.merge(abp,result)` 远程注入配置；这使 `abp.setting.get` 在 bootstrap 之后才可靠。
- `@abp/*` 包映射到 `abp-ng2-module`（`R:tsconfig.json` 的 paths）；使用到的 services 包含 PermissionCheckerService、FeatureCheckerService、LocalizationService、SettingService、NotifyService、MessageService、AbpMultiTenancyService、AbpSessionService、TokenService、UtilsService、AbpHttpInterceptor。`AbpModule` import 于 AppModule/AppCommonModule/AccountModule/RootModule。
- Nullable/防御情况：
  - `AppRouteGuard` 为 `AppConsts.IsIframe`、`IsHaveLightDataView` 明确补 undefined→false（`auth-route-guard.ts:24-36`），但 `IsIframe==true` 直接放行；
  - theme12 对 `AppConsts.Is3DDisplay`、`IsIframe` 补 undefined（`theme12-layout.component.ts:129-133,154-157`）；
  - Theme12 `markerTreeData`、`baseInfo`、`light` 直接 `JSON.parse(localStorage.getItem(...))`（`:189`，以及 `DisplayService` 里 `baseInfo` 直接使用），缺失时存在 null/exception 风险；`getTreeDataFromServer` 会重写 `localStorage.markerTreeData`。
  - `AppSessionService.getShownLoginName()` 无 user 时 NPE（`:46-53`）；Topbar `setCurrentLoginInformations` 取 `this.appSession.user.userName` 无保护（`topbar.component.ts:100-104`）；`AppComponent.ngOnInit` 用 `if (this.appSession.application)` 才初始化聊天（`:56-58`），但其它逻辑不要假设 user 存在。
  - `QueryParams`/`HTML` 多处 `[innerHTML]`（topbar subscription、chat-message text、theme12 标题等）需要 Vue 侧转义策略。

### 4.5 本地化与日期管道

- **Localization**：默认 source `IndoorLbs`（`R:shared/AppConsts.ts:47-49`）；`LocalizePipe` 通过 `LocalizationService.localize(key,source)`，无值 fallback key，然后 `abp.utils.formatString`（`R:shared/common/pipes/localize.pipe.ts:8-49`）；在 `UtilsModule` declarations/exports 中声明（`R:shared/utils/utils.module.ts:35-64`）。`AppComponentBase.l()` 是同一套逻辑的类方法（`R:shared/common/app-component-base.ts:99-118`）。`AppLocalizationService`（`src/app/shared/common/localization/app-localization.service.ts:5-28`）继承 `LocalizationService`，给 `l()/ls()` 加默认 source；`DateTimeService` 用它本地化 DateRangePicker 按钮。
- **其他 pipe**：`PermissionPipe`（name `permission`，transform 调 `isGranted`，另提供 `isGrantedAny`，`R:shared/common/pipes/permission.pipe.ts:4-35`）；`FeatureCheckerPipe`（name `checkFeature`，`FeatureCheckerService.isEnabled`，工作区可读 `src/shared/common/pipes/feature-checker.pipe.ts:4-18`）；`MomentFormatPipe`（name `momentFormat`，空值返回 `''`，否则 `moment(value).format(format)`）与 `MomentFromNowPipe`（`moment(value).fromNow()`）在 `UtilsModule` 声明/导出；本次只在归档副本确认其实现（`R:shared/utils/moment-format.pipe.ts`、`R:shared/utils/moment-from-now.pipe.ts`）。
- 模板实例：topbar `{{"ManageLinkedAccounts" | localize}}`、语言 `{{language.displayName}}`；head 通知 `{{notification.time | momentFromNow}}`（`header-notifications.component.html:36`）；通知页 `{{record.notification.creationTime | momentFormat:'llll'}}`（`notifications.component.html:78`）；theme12 原生 `date` 管道（`:40,45`）。
- **Locale**：`LOCALE_ID` 取 `abp.localization.currentLanguage.name`（`R:root.module.ts:264-267`）；非 en-US 时 root 动态加载 Angular locale（`:185-202`）；`moment.locale` 在 `AppPreBootstrap` 在配置加载后设置，并 `moment.tz.setDefault` 设置时区（`:180-188`）。**ng-zorro 的 `NZ_I18N` 固定 `zh_CN`**（`root.module.ts:268`），于 ABP 语言切换不完全联动。
- **语言切换**：顶部语言下拉 `TopBarComponent.changeLanguage()` → `ProfileServiceProxy.changeLanguage` → cookie `Abp.Localization.CultureName`（5 年）→ `window.location.reload()`（`topbar.component.ts:84-98`）；下拉只在 `languages.length>1` 时出现（`topbar.component.html:28`），语言列表来自 `this.localization.languages` 过滤 `isDisabled===false`（`topbar.component.ts:52`）。Account 的 `LanguageSwitchComponent` 只写 cookie + reload（`src/account/language-switch.component.ts:23-32`），但**未被任何模板引用**；account 也没有顶栏语言选择。
- 默认 source/keys 与中文硬编码混合；切语言后所有 TS 内硬编码中文（theme12 标题、菜单、alert 文案）不会翻译，重写需梳理。

## 5. 聊天、通知、资料/账号弹窗、快速主题、toast/报警事件

### 5.1 Chat（`src/app/shared/layout/chat/*`，9 文件）

- 组成：`chat-bar.component.ts:1-685` + `.html:1-199` + `.less:1-354`；`chat-signalr.service.ts:1-136`；`chat-friend-list-item.*`；`chat-message.*`；`ChatFriendDto.ts`。
- 壳集成：`AppComponent` 根模板 `<chat-bar #chatBarComponent *ngIf="!installationMode" [userLookupModal]="userLookupModal">`（`app.component.html:22`）；`<commonLookupModal #userLookupModal ...>`（`:21`）；`AppComponent` 在 `appSession.application` 存在时 `SignalRHelper.initSignalR(() => chatSignalr.init())`（`.ts:56-58`）；ChatBar 的 TS 是在 `ngAfterViewInit` 时才配置 `userLookupModal`（`:505-515`）。
- ChatBar 主机绑定：`id='kt_quick_sidebar'`、`class='kt-quick-panel'`（`chat-bar.component.ts:49-55`）；`ngAfterViewInit` 直接 `new KTOffcanvas(this.el.nativeElement,{overlay:true,baseClass:'kt-quick-panel',closeBy:'kt_quick_sidebar_close',toggleBy:'kt_quick_sidebar_toggle'})`，并监听 afterHide/afterShow 同步 `isOpen` 与 pinned（`:481-516`）；`showChatPanel()` 直接拼 `document.body.className`（`:668-671`）。→ 典型的“Angular 组件 + 全局 jQuery 插件操作 DOM”。
- 状态：`isOpen/pinned/selectedUser` setter 用 `LocalStorageService`（localforage wrapper）持久化键 `app.chat.isOpen/pinned/selectedUser`（`:86-134`）；`loadLastState` 恢复（`:388-407`）；`friends` 由 `ChatServiceProxy.getUserChatFriendsWithSettings()` 得到并计算 `serverClientTimeDifference`（`:372-380`）；`selectFriend` 懒加载历史消息（`:409-432`）；`loadMessages` 用 minMessageId 向前翻页（`:274-301`）。
- 发送：`sendMessage` 经 `ChatSignalrService.sendMessage`，payload `{tenantId,userId,message,tenancyName,userName,profilePictureId}`（`:448-471`）；未连接时 warn、callback 仍调（`chat-signalr.service.ts:98-123`）。附件：`p-fileUpload customUpload` 选择 → `uploadImage/uploadFile` 用 `HttpClient.post(FormData)` 到 `{remote}/Chat/UploadFile` → 把结果编成 `[image]{id,name,contentType}` / `[file]{...}` 文本发送（`chat-bar.component.ts:145-188`；模板 `:140-181`）；文本消息上限 4096（`:139`）；`shareCurrentLink` 发 `[link]{"message":location.href}`（`:151-154`）。
- 渲染：`<chat-message [message]>`（模板 `:105,119`）应有图片/文件/链接/文本分支，但 **`ngOnInit` 里 `setChatMessageType()` 被注释**（`chat-message.component.ts:23-25`），`chatMessageType/chatMessage` 未初始化 → 所有分支的 `*ngIf` 都为假，**聊天内容实际不显示**（文本分支还依赖未赋值的 `chatMessage`）；此外文本分支用 `[innerHTML]="chatMessage"`（模板 `:13`）→ XSS 面。附件展示 URL 带 `enc_auth_token`（`chat-message.component.ts:28-53`）。
- 事件集成：ChatSignalrService 把 hub 回调转成 `app.chat.messageReceived/friendshipRequestReceived/userConnectionStateChanged/userStateChanged/allUnreadMessagesOfUserRead/readStateChange`（`chat-signalr.service.ts:54-96`）；ChatBar `registerEvents()` 订阅并 `zone.run`，处理未读计数、通知点击打开侧栏等（`:528-666`）；初始化时按 feature 判定 `tenantToTenant/tenantToHost/interTenantChatAllowed`（`:677-684`）。未在销毁时解绑 `abp.event` Listener → 单页多次进入可能重复。
- 主机权限：topbar 的聊天 loading/图标仅当 `isHost || ('App.ChatFeature'|checkFeature)`；template 里 chat-bar 始终渲染（非安装模式），无权限时只是入口被隐藏。

### 5.2 通知中心（8 文件）

- `UserNotificationHelper`（`src/app/shared/layout/notifications/UserNotificationHelper.ts:21-136`）是 app 级 provider；`settingsModal` 字段由 AppComponent 注入（`app.component.ts:51`）。
  - `getUrl()` 映射 `App.NewUserRegistered → /app/admin/users?filterText=<email>`、`App.NewTenantRegistered → /app/admin/tenants?filterText=`、`App.GdprDataPrepared → /File/DownloadBinaryFile...`、`App.DownloadInvalidImportUsers → /File/DownloadTempFile...`（`:33-48`）；
  - `format()` 处理 text/time/icon/state/url/isUnread，100 字符截断（`:68-86`）；
  - `show()` 用 `abp.notifications.showUiNotifyForUserNotification` + Push.js 桌面通知（`Push.default.create('IndoorLbs',...)`，超时 6s，`:88-110`）；
  - `setAllAsRead/setAsRead` 调 NotificationServiceProxy 并触发 `app.notifications.refresh/read` 事件（`:113-131`）；`openSettingsModal()` 调注册的 modal（`:133-135`）。
- `HeaderNotificationsComponent`（`header-notifications.component.ts:13-104`）：`ngOnInit` 直接 `getUserNotifications(undefined,3,0)`（安装页直接 return，`:32-44`）；事件订阅 `abp.notifications.received`（实时 → helper.show + reload）、`app.notifications.refresh/read`（`:46-85`）；`unreadNotificationCount` 取 API 的 `unreadCount`；模板下拉头、全部已读、设置、最多 3 条、SetAsRead、空态、SeeAllNotifications（`.html:1-52`）。
- `NotificationsComponent`（`notifications.component.ts:18-133` + html）：路由页；`readStateFilter='ALL'`（`:23`），`getNotifications` lazy table + NotificationServiceProxy，支持 `readState=Unread` 与 `undefined`（`:74-92`）；`formatRecord` 走 helper；`deleteNotification` confirm + API；`openNotificationSettingsModal`；页面有 `kt-subheader`、通知列表/分页（html `:1-105`）。无权限数据，仅 login guard。
- `NotificationSettingsModalComponent`（`.ts:12-64` + html）：`show()` 拉 `getNotificationSettings`；`save()` 把 `settings.notifications` map 成 `NotificationSubscriptionDto[]` 后更新；模板含 `receiveNotifications` + 每类订阅 checkbox，disabled 联动（html `:14-45`）。表单没有 `name` 属性但有 `[(ngModel)]`（可能模板驱动问题）。
- 未读/全部已读的跨组件同步依赖 `abp.event` + 重取 API；通知设置 modal 在 AppComponent 根模板常驻，用 helper 的 `settingsModal` 字段。

### 5.3 资料/账号弹窗（profile 9 文件 + 根 6 文件）

- 根 AppComponent 常驻：`loginAttemptsModal`, `linkedAccountsModal` (`*ngIf="!installationMode"`), `changePasswordModal`, `changeProfilePictureModal`, `mySettingsModal`, `notificationSettingsModal`（`app.component.html:15-20`）。打开方式：统一 `abp.event.on('app.show.*Modal', () => modal.show())`（`app.component.ts:83-103`）；topbar 只 trigger 这些事件（`topbar.component.ts:129-147`）。关闭联动：linkedAccounts `(modalClose)="getRecentlyLinkedUsers()"` → AppComponent trigger `app.getRecentlyLinkedUsers` → topbar 重取；mySettings `(modalSave)` → trigger `app.onMySettingsModalSaved` → topbar 重新显示 login name（`app.component.html:16,19`；`app.component.ts:131-137`；`topbar.component.ts:75-81,153-155`）。
- **login attempts**（`login-attempts-modal.component.ts:12-57` + html）：`show()` 顺序调 `UserLoginServiceProxy.getRecentUserLoginAttempts()` 与 `ProfileServiceProxy.getProfilePicture()`，两者都返回后才 `modal.show()`；模板按 Success 用 alert-outline-success 否则 danger，显示 clientIpAddress/clientName/browserInfo/time，`getLoginAttemptTime` 用 `moment.fromNow()` + `YYYY-MM-DD hh:mm:ss`（`:54-56`）。无分页（`result.items` 全量）。
- **linked accounts**（`linked-accounts-modal.component.ts:17-97` + html）：`@ViewChild` `linkAccountModal/dataTable/paginator`；`getLinkedUsers(event)` 调 `UserLinkServiceProxy.getLinkedUsers(max,skip,sort)`，lazy p-table + paginator（`:35-47`）；`deleteLinkedUser` confirm → `UnlinkUserInput` → `unlinkUser`（`:57-75`）；`switchToUser` → `LinkedAccountService.switchToAccount`；`show()/close()`；`modalClose` emit（`:24,89-96`）。`getShownLinkedUserName` 加 `tenant\user` 前缀（`:49-55`）。模板包含 `linkedAccountsModal` 表格、总记录数、内嵌 `<linkAccountModal>`（html `:1-78`）。
- **LinkAccountModal**（`link-account-modal.component.ts:11-56` + html）：`LinkToUserInput`；`show()` 重置并预填 `tenancyName=appSession.tenancyName`；`save()` → `UserLinkServiceProxy.linkToUser` → success toast（`pMessage` key tc）→ close + `modalSave.emit`（`:29-50`）。模板要求 TenancyName（可空）、UserName/Password（required + validation-messages），提交按钮 buttonBusy（`:16-38`）。
- **LinkedAccountService**（`linked-account.service.ts:8-33`）：`switchToAccount(userId,tenantId)` 组 `SwitchToLinkedAccountInput` → `AccountServiceProxy.switchToLinkedAccount` → `targetUrl = appRootUrlOfTenant(tenancyName) + '?switchAccountToken=' + token`（有 tenantId 再加 `&tenantId=`）→ `AppAuthService.logout(true,targetUrl)`。`logout` 走 TokenAuth 登出后 `location.href=targetUrl` → `AppPreBootstrap.run` 识别 switchAccountToken 再调 `LinkedAccountAuthenticate` token 交换（`src/AppPreBootstrap.ts:34-35,138-160`）。这是一条完整全页跳转链。
- **change-password**（`.ts:12-67` + html）：`show()` 拉 `getPasswordComplexitySetting()` 后开窗；`save()` 用 `ChangePasswordInput{currentPassword,newPassword}` 调 `changePassword` → success toast → close（`:53-65`）。模板使用自定义验证器 `validateEqual/requireDigit/requireLowercase/...`（html `:21-24`），需要 `PasswordComplexitySetting` 字段；模板里确认密码用 `[ngModel]="passwordConfirm"` 但 TS 字段名是 `confirmPassword`（html `:37`）→ 确认密码不会双向同步，疑似 bug。
- **my-settings**（`.ts:19-117` + html）：`show()` 取 `getCurrentUserProfileForEdit()`，同时从 setting 读 `smsEnabled`、`isGoogleAuthenticatorEnabled`、`isPhoneNumberConfirmed`、`savedPhoneNumber`（`:52-64`）；模板 tabs：Profile（name/surname/email/phone/username/timezone-combo；`canChangeUserName` 非默认 admin）+ TwoFactorLogin（Google Authenticator QR；`updateQrCodeSetupImageUrl()`，`:66-71`）+ sms verify；`save()` 调 `updateCurrentUserProfile`，**直接改 `this.appSession.user` 的 name/surname/userName/emailAddress 字段**（`:100-104`），随后若 timezone 变更提示并 reload（`:110-114`）。`isTwoFactorLoginEnabledForApplication` 来自 `abp.setting.getBoolean('Abp.Zero.UserManagement.TwoFactorLogin.IsEnabled')`（`:47-50`）。`savedPhoneNumber/newPhoneNumber` 与 `smsVerificationModal` 子组件（`:22,73-85`）`changePhoneNumberToVerified()` 只改本地确认标志（`:82-85`）。
- **change-profile-picture**（`.ts:15-128` + html）：`ng2-file-upload` 到 `{remote}/Profile/UploadProfilePicture`，Bearer token，自定义表单 `FileType/FileName/FileToken`（`:72-97`）；`image-cropper` 4:4、`resizeToWidth=128`、`format=png`，文件最大 5MB（`:57-64`；html `:18-25`）；上传成功解析 `IAjaxResponse` → `updateProfilePicture(fileToken)`（x/y/w/h 都传 0，`:99-114`）→ 触发 `profilePictureChanged` 事件（topbar 重新取图）。
- **sms-verification**（`.ts:11-50`）：`VerifySmsCodeInputDto` + `newPhoneNumber` 输入，`verifySmsCode` 成功 close + `modalSave.emit`。
- **`impersonation`**：topbar 的 `backToImpersonator` 走 `ImpersonationService`（`topbar.component.ts:157-159`），该 service 在 `src/app/admin/users/impersonation.service.ts`，不在本报告 scope；登录/回调在 `src/AppPreBootstrap.ts:114-136`。

### 5.4 快速主题面板

见 §2.4。要点：由 `AppComponent.isQuickThemeSelectEnabled` 和安装模式共同控制；topbar 只在快速设置开启时出现图标；panel 的 `ktOffcanvas` 用的是 toggleBy 字符串（无 `ktToggle` directive）；变更成功后整页 reload，因此没有运行时主题状态同步。

### 5.5 Toast / 报警事件总线

- AppComponent 注册：
  - `abp.alarm.alert` → `pMessage.add({severity:'warn', key:'alarm', summary, detail, sticky:true})` + `cd.detectChanges()`（`app.component.ts:104-114`）；
  - `abp.alarm.light` → 同 key 'light'（`:115-125`）；全仓库只有 producer 在 theme12 `:528` 被注释 → **该 listener 无实际生产者**；
  - `alarm.light.colse` → `closeAlarm()`（`:126-128`）：调 `IOControlServiceProxy.closeControl()` 成功才 `localStorage.removeItem('light')`（`:143-149`）；此事件名全仓库**无 trigger**（无 `alarm.light.close` 生产者）→ 死监听。
- 根模板 toast（`app.component.html:24-45`）：默认 `<p-toast (onClose)="onCloseToast()">`（普通 `pMessage` key 未指定 → 默认 key）；`key="alarm"`、`key="xj"`、`key="light"` 的 `styleClass="alarm-toast"`；`xj` 有自定义模板但全仓库没有 `pMessage.add({key:'xj'})` 的生产者；`key="xj"` 注释里保留了一个“关闭声光报警”按钮但 `(click)` 被注释；`<p-toast position="top-center" key="tc">` 是多数业务 toast 的 key（全仓库 381 处 `pMessage.add` key 'tc'）；`ngx-spinner` 固定在根，`加载中……`（`:46-53`）。
- 报警链路：
  - `AlarmSignalrService` 只连接 `signalr-alarmLocation`（`theme12.services.ts:60-74`），把 `alarmMessage` 转 `abp.locationService.alarmMessage`；theme12 `setAlarmMessage` 监听后触发 `abp.alarm.alert`、`abp.alarm.info`、`abp.alalrm.sos`、`abp.alalrm.monitor`、`abp.light.open` 等；
  - 这些 `abp.alalrm.*`（拼写为 alalrm）事件由 main 的 map/device 组件消费（如 `map-dataview.component.ts:1505,1523,1561,1928`；`device-dataview.component.ts:764-814`）；`abp.alarm.info` 被多个地图组件消费；`abp.alarm.query` 由 `locAlarms.component.ts:365` 触发、theme12 监听减少未读。
  - 这些映射不在公共 service 中，而是 theme12 内 **700 行事件解析**，是重写时最需要拆出的领域逻辑。
- `AppComponent` 的两个 window 事件 `online/offline` 仅 `console.log` 与注释（`:59-66`），无实际行为。

## 6. 可复用 common 组件/服务清单

| 组件/服务 | 文件 | 用途与注意点 |
|---|---|---|
| `AppCommonModule` | `src/app/shared/common/app-common.module.ts:23-65` | 声明并导出 `TimeZoneComboComponent, CommonLookupModalComponent, EntityTypeHistoryModalComponent, EntityChangeDetailModalComponent, DateRangePickerInitialValueSetterDirective, DatePickerInitialValueSetterDirective`；providers `DateTimeService, AppLocalizationService, AppNavigationService`；`forRoot` 另给 `AppAuthService, AppRouteGuard`。 |
| `CommonLookupModalComponent` | `lookup/common-lookup-modal.component.ts:13-137` + html | 可配置 (`configure`) 的通用查找弹窗：`dataSource(skip,max,filter,tenantId)` 返回 `PagedResultDtoOfNameValueDto`，`canSelect` 支持 bool/Observable，`loadOnStartup/pageSize/title/isFilterEnabled`；lazy p-table + paginator；`shown()` 在真正显示时加载。**未 configure 就 `show()` 抛 Error**（`:61-67`）。被 ChatBar 配置为 `findUsers`（`chat-bar.component.ts:505-515`）。 |
| `EntityTypeHistoryModalComponent` | `entityHistory/entity-type-history-modal.component.ts:12-89` + html | 传 `entityTypeFullName/entityTypeDescription/entityId`，用 `AuditLogServiceProxy.getEntityTypeChanges(...)` 加载实体历史，表格 + 分页，详情打开 `EntityChangeDetailModalComponent`。`entityHistoryEnabled: false` 字段未使用。 |
| `EntityChangeDetailModalComponent` | `entityHistory/entity-change-detail-modal.component.ts:11-62` + html | 传 `EntityChangeListDto`，`getEntityPropertyChanges(record.id)`；`getPropertyChangeValue` 清引号、DateTime 类型用 moment 格式化、`'null'` → 空。 |
| `TimeZoneComboComponent` | `timing/timezone-combo.component.ts:19-62` | `ControlValueAccessor` + `<select [formControl]>`；`@Input defaultTimezoneScope`，`TimingServiceProxy.getTimezones(scope)`；被 MySettings 使用（`my-settings-modal.component.html:63`）。 |
| `DateTimeService` | `timing/date-time.service.ts:5-37` | 生成 daterangepicker 选项（Today/Yesterday/Last7Days/Last30Days/ThisMonth/LastMonth），`min 2015-05-01`，本地化按钮文案；`.ts` 里使用 `AppLocalizationService`。 |
| 日期初值指令 | `timing/date-picker-initial-value.directive.ts:5-27`、`date-range-picker-initial-value.directive.ts:5-28` | AfterViewInit 用 `setTimeout` 把 ngModel 的 moment 写进 input element value（`L` 格式或 range）。典型的 DOM 补丁式遗留组件。 |
| `PrimengTableHelper` | `R:shared/helpers/PrimengTableHelper.ts:5-77` | 每个 `AppComponentBase` 构造时 `new`；`predefinedRecordsCountPerPage=[5,10,25,50,100,250,500]`、默认 10、`isResponsive=true`、`getSorting`（table.sortField+ASC/DESC）、`getMaxResultCount/getSkipCount`（paginator 优先）、`shouldResetPaging(event)`、`showLoadingIndicator/hideLoadingIndicator` 用 `setTimeout(...,0)`。全站 p-table lazy 分页的公共约定。 |
| `AppUrlService` | `R:shared/common/nav/app-url.service.ts:5-76` | 由 `AppConsts.appBaseUrlFormat` + `appBaseHref` + `{TENANCY_NAME}` 生成租户根 URL；`LinkedAccountService` 用它拼接。 |
| ECharts 静态 option 集 | `common/chart/charts.ts`（1069 行）、`common/chartData/charts.ts`（730 行）、`common/charts/chart.ts`（84 行） | **只有导出的 option 常量，没有图表组件/主题注册**。`chart/charts.ts` 导出 `ePieChartOptions, eBarChartOptions, GaugeChartOptions, LineChartOptions, xPieoption, personChartOptions, chenChart1..4`；`chartData/charts.ts` 导出同名全集并新增 `AtChartOption, AlarmChartOption`；`charts/chart.ts` 只有 `ePieChartOptions, eBarChartOptions` 的第三份复制。硬编码深色 tooltip/图例/颜色，重复维护容易漂移；需从实际使用点收敛。 |
| 地图辅助服务 | `common/calculate.service.ts:5-453`、`common/olmap.service.ts:3-93`、`common/display.service.ts:10-164` | `CalculateService.GetMasterMapAxis/GetMasterPoint`（分图→总图坐标映射，15+ 种 splitStyle 分支）及内嵌 `Matrix` 类；`OlmapService.findTreeNodeRecursive/findTreeNodeByID/isOnline`；`DisplayService extends CalculateService`（构造函数带 treeData/features/parents），按组织 ID、显示区域 OpenLayers 几何 `intersectsCoordinate` 判断点是否可见，`superUser` 白名单。注意 `DisplayService` 标了 `@Injectable()` 但需手工 new；在 theme12 里只被注释的代码使用（`:382-405`）；`baseInfo` 从 localStorage 解析，含 `organizationIds` 字符串数组。 |
| 字典 | `shared/dict/alarm.ts:1-97`、`shared/dict/mapConfig.ts:1-77` | `alarmTypes`（0/1/2/3/4/9/10/19）、`alarmShowTypes`（界面/声音/弹框/视频联动；声光项被注释）、`weekShowTypes`（星期→mondayDo...）、`lightAlarmType`（过压/欠压/高温/低温/掉电/控制异常）、`ModelMapping`（主洗一层等层级→地图 code）、`model_px_switch`（空数组）、`model_tiles=[]`、`model_tiles1`（室外/主楼/一至十五层 id/label/code）。这些是项目/客户专属数据，不应作为通用常量进 Vue。`alarm.ts` 在 PowerShell 显示乱码是 GBK 读取假象，`read` 工具按 UTF-8 正常。 |
| 组织过滤 pipe | `shared/filter/index.ts:9-27` | `name:'replaceFilter', pure:false`；`transform(items: string,...args)` 若 items 为空返回 undefined，否则 **立即 `return 'ok'`**（`:20`）——后面循环删字符的代码永远不执行；全仓库无模板使用，仅在 AppModule 声明（`app.module.ts:90-94`），是无效占位。 |
| 右键菜单 | `common/menu/index.ts:19-89` | 原生 DOM 的 `ContextMenu(options)` 工厂 + 全局 `document.addEventListener('click', hideMenu)`（`:88`，模块加载即挂监听）；底部硬编码三项“严控/查看详情/查看历史轨迹”；被 map/device 页面 import（`map-dataview.component.ts:80` 等），是否真实实例化需看其 TS（本报告未展开 main 页），但该模块顶层给 document 挂监听本身就是副作用。 |
| 布局动画 | `R:shared/animations/routerTransition.ts:3-29` | `appModuleAnimation()`→`slideFromBottom()`（`:routeTransition` trigger，void padding-top 20px/opacity 0 → enter 0.33s ease-out）；`accountModuleAnimation()`→`slideFromUp()`（margin-top -10px、0.2s）。主题 layout 及部分页面用 `animations:[appModuleAnimation()]`；与 RouteReuseStrategy 缓存实例叠加时只在首次进入触发。 |
| `AppUiCustomizationService` | `R:shared/common/ui/app-ui-customization.service.ts:5-141` | 保存 `_theme`；`init(theme)`；`getAppModuleBodyClass`、`getAccountModuleBodyClass`、`getLeftAsideClass`、`isSubmenuToggleDropdown`、`getIsMenuScrollable`、`getSideBarMenuItemClass`。`getTopBarMenuContainerClass`（`:109-119`）返回 `m-*` 为死代码。 |
| `AppLocalizationService` | `src/app/shared/common/localization/app-localization.service.ts:5-28` | 继承 ABP `LocalizationService`，`l(key)` 默认 source，`ls(source,key)` 同上。 |

## 7. 文件级清单、不可读依赖、死代码/模板特征

### 7.1 `src/app/shared/layout` 清单（117 文件）

**A. 根与弹窗（可读）**
- `layout.less`（1124 行，全局样式、ng-zorro import、theme12/index_* selectors，无 @media）
- `topbar.component.ts`（170）/`.html`（204）
- `footer.component.ts`（22）/`.html`（24）；`stacked-footer.component.ts`（21）/`.html`（19）
- `login-attempts-modal.component.ts`（57）/`.html`（64）
- `link-account-modal.component.ts`（56）/`.html`（44）
- `linked-accounts-modal.component.ts`（97）/`.html`（78）
- `linked-account.service.ts`（33）
- `theme-selection/theme-selection-panel.component.ts`（42）/`.html`（80）/`.less`（62）
- `profile/change-password-modal.component.ts`（67）/`.html`（60）/`.less`（3）
- `profile/change-profile-picture-modal.component.ts`（128）/`.html`（34）
- `profile/my-settings-modal.component.ts`（117）/`.html`（100）
- `profile/sms-verification-modal.component.ts`（50）/`.html`（28）

**B. `chat/`（9）**：`chat-bar.component.ts`（685）/`.html`（199）/`.less`（354）、`chat-friend-list-item.component.ts`（34）/`.html`（24）、`chat-message.component.ts`（65）/`.html`（14）、`chat-signalr.service.ts`（136）、`ChatFriendDto.ts`（7）。

**C. `nav/`（8）**：`app-menu.ts`（13）、`app-menu-item.ts`（58）、`app-navigation.service.ts`（183）、`side-bar-menu.component.ts`（154）/`.html`（92）、`top-bar-menu.component.ts`（195）/`.html`（16）、`top-bar-menu.component copy.html`（88，**未引用**）。

**D. `notifications/`（8）**：`UserNotificationHelper.ts`（136）、`header-notifications.component.ts`（104）/`.html`（52）、`notification-settings-modal.component.ts`（64）/`.html`（47）、`notifications.component.ts`（133）/`.html`（105）/`.less`（15）。

**E. `themes/` 公共文件（3）**：`ThemeAssetContributor.ts`（3）、`ThemeHelper.ts`（14）、`themes-layout-base.component.ts`（60）。

**F. 12 个主题组件（每人 5 个文件，除 theme12 有额外 3 个）**：
- 每个 `themes/<t>/<t>-layout.component.html`、`<t>-layout.component.ts`、`<t>-brand.component.html`、`<t>-brand.component.ts`、`Theme<N>ThemeAssetContributor.ts`（default 的 contributor 为 `DefaultThemeAssetContributor.ts`）；
- 各行（html 行/ts 行）：default 77/35；theme2 69/37；theme3 69/34；theme4 54/30；theme5 59/30；theme6 59/36；theme7 62/36；theme8 72/30；theme9 68/42；theme10 70/30；theme11 67/35；theme12 127/**756**；
- theme12 额外：`theme12-layout.component.less`（149）、`theme12.services.ts`（81）、`common.less`（8）；
- brand 组件为 6–32 行模板 + 23–32 行 TS；全部 `ViewEncapsulation.None` 风格。

### 7.2 `shared/common|dict|filter` 清单

- `common/app-common.module.ts`（66）、`auth/app-auth.service.ts`（33）、`auth/auth-route-guard.ts`（95）
- `common/calculate.service.ts`（453）、`common/chart/charts.ts`（1069）、`common/chartData/charts.ts`（730）、`common/charts/chart.ts`（84）、`common/display.service.ts`（160）、`common/olmap.service.ts`（93）
- `common/entityHistory/entity-type-history-modal.component.ts`（89）/`.html`（89）、`entity-change-detail-modal.component.ts`（62）/`.html`（37）
- `common/localization/app-localization.service.ts`（28）
- `common/lookup/common-lookup-modal.component.ts`（137）/`.html`（84）
- `common/menu/index.ts`（88）
- `common/timing/date-picker-initial-value.directive.ts`（27）、`date-range-picker-initial-value.directive.ts`（28）、`date-time.service.ts`（37）、`timezone-combo.component.ts`（62）
- `dict/alarm.ts`（97）、`dict/mapConfig.ts`（77）
- `filter/index.ts`（27）
- 额外发现 `common/node_modules/.package_versions.json`（2 字节，误提交的空包目录，应纳入清理核对）；`src/app/shared/animations` 目录**不存在**，动画在 `src/shared/animations/routerTransition.ts`（工作区零填充）。

### 7.3 工作区被零填充、归档恢复可读的 47 个文件

> 工作区路径 `src/...` 文件全部 NUL；归档副本为 `analysis/reference/src/...`。恢复副本是否完整由 lead 的 SHA-256 比对保证；本报告独立抽查了 `main.ts/root.module.ts/index.html/styles.css/app-component-base.ts/service-proxies.ts` 的长度与内容存在性。

```
src/index.html
src/main.ts
src/polyfills.ts
src/root.module.ts
src/root-routing.module.ts
src/shared/animations/routerTransition.ts
src/shared/AppConsts.ts
src/shared/code/code.ts
src/shared/common/app-component-base.ts
src/shared/common/common.module.ts
src/shared/common/nav/app-url.service.ts
src/shared/common/pipes/localize.pipe.ts
src/shared/common/pipes/permission.pipe.ts
src/shared/common/session/app-session.service.ts
src/shared/common/session/cookie-consent.service.ts
src/shared/common/ui/app-ui-customization.service.ts
src/shared/helpers/DomHelper.ts
src/shared/helpers/DynamicResourcesHelper.ts
src/shared/helpers/FormattedStringValueExtracter.ts
src/shared/helpers/HtmlHelper.ts
src/shared/helpers/PrimengTableHelper.ts
src/shared/helpers/SignalRHelper.ts
src/shared/helpers/SubdomainTenancyNameFinder.ts
src/shared/helpers/UrlHelper.ts
src/shared/helpers/XmlHttpRequestHelper.ts
src/shared/monitor/montior.ts
src/shared/service-home/service-home.ts
src/shared/service-light/service-light.module.ts
src/shared/service-light/service-light.ts
src/shared/service-outline/service-outline.ts
src/shared/service-proxies/service-proxies.ts
src/shared/service-proxies/service-proxy.module.ts
src/shared/utils/array-to-tree-converter.service.ts
src/shared/utils/busy-if.directive.ts
src/shared/utils/button-busy.directive.ts
src/shared/utils/friend-profile-picture.component.ts
src/shared/utils/script-loader.service.ts
src/shared/utils/style-loader.service.ts
src/shared/utils/tree-data-helper.service.ts
src/shared/utils/utils.module.ts
src/shared/utils/validation/equal-validator.directive.ts
src/shared/utils/validation/password-complexity-validator.directive.ts
src/shared/utils/validation-messages.component.ts
src/styles.css
src/test.ts
src/tsconfig.json
src/typings.d.ts
```

（`src/shared/service-light/service-light.module.ts`、`service-proxies/service-proxy.module.ts` 也是零填充；`src/app/shared/common/node_modules/.package_versions.json` 为 2 字节非 NUL 文件，不在此列。）

对 shell 的直接后果：`AppComponentBase`（AppComponent/Topbar/全部 layout/聊天/通知/资料的父类）不可读；`AppSessionService`、本地化/权限 pipe、`UtilsModule`、`PrimengTableHelper`、URL/SignalR helper、所有服务代理类和 provider module 不可读 —— 这些是运行时必需依赖，**当前工作区源码快照无法单独构建/静态验证**，必须以归档副本或后端 Swagger 补齐。

### 7.4 死代码 / 模板残留 / 未接线（按证据）

- `AccountModule` 声明 `LanguageSwitchComponent`（`account.module.ts:82`）但无模板引用；其只写 cookie 的逻辑从未被使用。
- `AppNavigationService.getSideMenu()`（`:109-137`）未被调用；侧栏用 `getMenu()`。
- `nav/top-bar-menu.component copy.html` 未引用；`topbar.component.html` 的 `VisualSettings` 链接仅在**无** `Pages.Administration.UiCustomization` 权限时出现（角色流设计，勿误认 bug），但管理员的同名入口在侧栏。
- `FilterOriganizationPipe` 恒返回 `'ok'` 且未使用（`filter/index.ts:16-20`）；`replaceFilter` 在后代模板检索 0 命中。
- `AppRouteGuard.selectBestRoute()` 在固定 `return '/app/main/dataview'` 之后的 ABP 分支全为死代码（`:72-93`）；`AccountRouteGuard` 同（`:28-42`）。
- `Theme2..Theme12` 的 `Theme*AssetContributor.getAssetUrls` 中空字符串占位无副作用（如 theme11/12）；主题4 快速选择缺失（panel html），但后台设置/选择器包含 theme4。
- `app.component.html` 的 `xj` toast 无生产者；`alarm.light.colse` 无生产者；`abp.alarm.light` 唯一 producer 被注释；`AppComponent` 的 online/offline 监听只打印/注释。
- theme12：`initLightAlarm()` 调用被注释（`:223`）→ 灯控报警盒数据源未启动；`ngOnDestroy` 的 `clearInterval(this.timer)` 无匹配赋值（timer 从未保存，`:219-222,680-683`）；`ngOnDestroy` 未退订 router 事件与若干 `abp.event`；`theme12-brand` 声明未使用；`showMenuLink/show_admin_menu` 等字段未驱动模板；`toLocalarm` 未被模板使用。
- `chat-message.component.ts` 的消息类型解析被注释（`:23-25`）→ 消息渲染分支失效；`change-password-modal` 的 `passwordConfirm`/`confirmPassword` 命名不一致（html `:37` vs ts `:20`）；`notification-settings-modal` 的 checkbox `[(ngModel)]` 缺 name（html `:19,32`）；`my-settings` 的 `[(ngModel)]="user.phoneNumber"` 缺 name（html `:37`）。
- `AppUiCustomizationService.getTopBarMenuContainerClass()` 返回 `m-*`（`:109-119`）无调用；`getSelectEditionBodyClass()`（`:87-89`）遗留。
- `src/app/shared/common/node_modules/.package_versions.json` 是误生成的 2 字节文件。
- `compatibility`：`core.less` 与 `layout.less` 全局 import `ng-zorro`（`layout.less:1-2`），而 npm Angular 8 与 ng-zorro 11 的版本不匹配；`main.module.ts` 还使用 `@node_modules/...` 硬编码路径。这类构建耦合需在重写时显式隔离。

## 8. Vue 重写建议（面向 shell/shared）

### 8.1 先分层：把“壳”和“页面”拆开

建议 5 层结构（按现网行为而非 Angular 结构映射）：
1. **App bootstrap**：`main.ts` 负责加载运行时配置（`assets/appconfig.json`）→ `GetAll` ABP 用户配置 → session，等价于 `src/AppPreBootstrap.ts` + `R:root.module.ts` 的 APP_INITIALIZER。可在 Vue 里用 router guard + async `initApp()`，不要保留 47 个 hidden 依赖；配置需版本化 schema。
2. **RootLayout**（对应 AppComponent 根）：全局 toast host（PrimeNG→如 PrimeVue/自定义 toast 或统一消息中心）、全局 spinner、全局 modal host（登录尝试/关联账号/改密/头像/我的设置/通知设置）、Chat 侧栏、快速主题面板、全局 alarm 事件桥。现模板中 modal host 在 AppComponent 根，切换主题不应重挂。
3. **ThemeShell**：把 11 个 Metronic 主题抽象为配置驱动（aside/topbar/footer/主题CSS/body class preset），用 `component :is` 或一个 `ThemeLayout` 组件 + 配置。**theme12 单独作为 `ProductSiteShell` 组件**，不要试图塞进 Metronic 主题配置；其数据结构（systemTitle/menuOrder/getTopMenu）与顶栏行为完全不同。
4. **PageLayout**：各页面自行声明标题/工具条；当前没有任何 shell 级 title/breadcrumb 路由机制，重写不要凭空加默认依赖，先对现有页面逐个补。
5. **Feature modules**：地图/设备/报警等按现有 main 路由懒加载拆分；聊天、通知、资料弹窗作为共享 feature 模块。

### 8.2 主题策略（建议只保留两个主题族 + 可选皮肤）

- 先做“功能验收等价格式”：产品实际使用的是 theme12 还是 Metronic 主题需要产品/部署配置确认（本仓库无法从静态源码得知线上 `App.UiManagement.Theme`）。若线上唯一是 theme12，则 **Metronic 11 主题可整体归档**；若确实客户会切换，建议：
  - 复用同一套结构 token（aside 宽度、fixed、topbar、header 分层、footer），用 CSS variables/配置生成；theme2/4/5/8/10 的 top 菜单与 1/3/6/7/9/11 的侧栏是两组模板，不是 11 套独立业务。
  - 主题 CSS 加载改 Vite 的静态 chunk 或按需 `<link>`；不再把 `document.body.className` 当主题状态，改为根元素 `data-theme`/class 由 Pinia store 决定；`theme12` 的 `.header/.index_top/.w1360` 从全局 `layout.less` 抽出为 scoped 模块。
  - 快速主题面板、后台 Visual Settings 直接走现有 `UiCustomizationSettings` API（`getUiManagementSettings/changeThemeWithDefaultValues/updateUiManagementSettings/updateDefaultUiManagementSettings/useSystemDefaultSettings`），设置成功后整页 reload 可改为 `location.reload()`（与后端一致）或重新拉 session+theme；注意补 theme4 的遗漏 & 处理 `isLeftMenuUsed/isTopMenuUsed/isTabMenuUsed` server 标志。
  - 主题设置 UI 中 theme12 的无效选项（fixed header/subheader/menu/footer）应删除或明确禁用。

### 8.3 状态、路由、守卫

- **状态**：用 Pinia 的 `useSessionStore` 替代 `AppSessionService`（user/tenant/application/theme、`getShownLoginName`、`changeTenantIfNeeded`、`init`），并保留 `baseInfo` 的兼容读写（有外部页面/老代码读 localStorage）；`theme` 与 `menuOrder/loginUserName` 的处理要与 theme12 对齐。不要把 `appServices` 原样带过来——把 `displayFeatures/childMap/region/name/video/dormat` 收敛成地图 feature store；不再 `Object.assign` 无类型袋子。
- **路由**：Vue Router 的 route meta 表达 `{requiresAuth, permissions, keepAlive}`；`/app` 作为受保护壳，`/account` 为公开壳；将 `/app` 默认 redirect 改为有效路由（或保留 `/app/main/mapview`），修掉 `/dashboard` 死链；url/权限数据统一为一份常量/生成类型，别再一份在主路由全空、一份在 admin 有值。使用后端返回的权限 + 菜单（若后端无接口，至少从现有硬编码 `AppNavigationService` 抽出 JSON 配置并标权限）。
- **守卫**：全局 `beforeEach` 里：初始化 session → 未登录去 `/account/login?returnUrl=`；已登录访问 `/account/login` 回 `/app/main/mapview`；按 route meta permission 判断，无权限回最佳路由。**不要复刻 install/iframe 的放行逻辑**为默认行为（若是实际客户需求，作为显式配置/白名单并以后端鉴权兜底）。当前“用户名在 superUser 列表/`menuOrder` 含 9”是前端显示过滤，不能当安全边界；`admin-user` 二次密码入口更应走正式权限/服务端校验。
- **keep-alive**：对重地图页用 `<router-view v-slot><keep-alive :include="[...]">` 或自定义缓存表，key 用 `route.fullPath`/name，提供 `onActivated` 刷新数据、`onDeactivated` 暂停/恢复订阅；绝不复刻按 `routeConfig.path` 的全局缓存不清理。路由离开时应释放 SignalR/地图实例/`abp.event` 等价订阅。
- **布局与路由**：把 layout 放在路由层（`/app` 的父 route component 内 `<router-view>`），主题切换只换 ThemeShell/皮肤而不重建页面树；保留/迁移 `routerTransition` 可以用 CSS transition，但不要在 `<router-view>` 外写多份 `*ngIf` 主题组件（现 Angular 11 个 layout 都各带一份 outlet）。

### 8.4 i18n 与日期

- 保留 ABP localization source/key（`IndoorLbs`）+ 参数 `formatString` 语义；用 vue-i18n 或自建 `t(key, ...args)` 兼容 `l/ls`，fallback 到 key。将 TS 内中文硬编码（theme12 标题、菜单、报警提示、登录页标题）抽成 key，切语言后才真正生效。
- 采用服务端 `/AbpUserConfiguration/GetAll` 返回的 `localization.languages/currentLanguage` 与设置；语言切换沿用 `ProfileServiceProxy.changeLanguage` + cookie + reload（或重新拉取配置后 i18n 动态切换，需验证 ABP 的 cookie/Culture 约定）。`LOCALE_ID/LOCALE_ID` 在现代 Vue 无对应 Angular 依赖，可映射为 dayjs/moment locale；若要兼容 moment，必须继续在 bootstrap 后设置 `moment.locale`/时区。
- 把 `momentFormat/momentFromNow` 两个 pipe 换成 dayjs/Intl 时注意 `llll`、时区、server-client 时间差（聊天 `serverClientTimeDifference`）；`ngx-bootstrap`/ng-zorro 日期组件是独立 i18n，后续可统一。`NZ_I18N` 硬编码 zh_CN 与运行时 ABP 语言不一致的问题不要继承。

### 8.5 ABP 集成风险与迁移清单

- **Bootstrap 契约**：`assets/appconfig.json` 的字段（`appBaseUrl/remoteServiceBaseUrl`、`{TENANCY_NAME}` 模板、`appAutoLoginConifg` 等约 30 个开关）与 `AbpUserConfiguration/GetAll` 的 merge 语义必须显式定义类型和默认值；`abp` 全局对象要替换为类型化 `AbpRuntime`。Vue 版可在 `main.ts` await `loadAppConfig()` + `loadAbpUserConfig()` 后再 `app.mount`，并保留一个 `window.abp` 兼容 shim 供未迁移的 main 页使用（但新代码不依赖它）。
- **API 层**：`service-proxies.ts`（52,419 行手工生成）是许多页面 + shell 的硬依赖；shell 用到的 `ProfileServiceProxy`、`UserLinkServiceProxy`、`NotificationServiceProxy`、`UiCustomizationSettingsServiceProxy`、`SessionServiceProxy`、`AccountServiceProxy`、`ChatServiceProxy`、`FriendshipServiceProxy`、`UserLoginServiceProxy`、`TimingServiceProxy`、`AuditLogServiceProxy`、`OrganizationUnitServiceProxy`、`AlarmHistoriesServiceProxy`、`TokenAuthServiceProxy` 等应优先用 OpenAPI/NSwag 重新生成或抽象成少量 hand-written typed clients。Base URL 通过 `API_BASE_URL` 注入现等价于 `AppConsts.remoteServiceBaseUrl`；错误响应需统一处理。
- **认证/多租户**：Access token 在 `abp.auth`、加密 token cookie 名 `enc_auth_token`（`R:shared/AppConsts.ts:51-53`）、租户 cookie `Abp.TenantId`、`.AspNetCore.Culture` header、`returnUrl/ss`、`impersonationToken/switchAccountToken` 登录参数都是前后端协议，不能省略；`AccountComponent` 明文自动登录（`cadmin/C@123`，`account.component.ts:66-76`）应删除或改为仅开发构建的显式环境开关。
- **SignalR**：`@aspnet/signalr 1.1.4` + 动态注入的 `assets/abp/abp.signalr-client.js` 是旧 ASP.NET Core SignalR 协议；端点 `signalr-chat`、`signalr-alarmLocation`、`signalr-location`、`signalr-alarmHistoryLocation` 等。重写要么继续用同版本信号协议/同 hub 名，要么后端升级到 ASP.NET Core SignalR v2+ 并同步改客户端。`SignalRHelper.initSignalR` 可被多个组件重复调用（每个地图页也调），Vue 应集中为一个 ConnectionManager，管理 qs token、连接生命周期、断线重连、跨弹窗事件；`abp.signalr` 全局对象替换成模块。
- **Push/notify**：Push.js 的桌面通知权限 + `abp.notifications` UI toast + 浏览器内 PrimeNG toast 三套通道并存，重写时先梳理事件源（`abp.notifications.received`/`app.notifications.*`）再统一。用户桌面通知可用 Notification API 替代。
- **Metronic / jQuery 全局**：`KTOffcanvas/KTUtil/KTApp`、`ktMenu/ktToggle/ktHeader/ktOffcanvas` directives、`perfectScrollbar`、`bootstrap dropdown` 等把行为绑在 DOM class 上；Vue 重写需替换成 Vue 侧抽屉/菜单/下拉，尤其在 Chat、ThemeSelection、侧栏、topbar-menu。可以直接把 Metronic 仅作静态 CSS，但不要混用其 JS 生命周期。
- **第三方页面资产**：HtEngine、视频、OpenLayers、three-ish 引擎与 3D 页面（`Is3DDisplay`）在 `index.html` 以全局脚本方式加载；shell 的 theme12 还引用 `assets/images/index1.png/index3.png/header_bg1.png`、`assets/mp3/info.mp3`。这些静态资产路径与 CDN 需逐一登记，Vue 公共资源目录不要随意改 `assets/`。
- **主题12 的领域耦合**：`setAlarmMessage` 拼字符串解析 `monitorStyle` 5 位、`cmd` 分类、`alarming persons`/`peopleMapCode`/`mac` 字段、`localStorage.yk`、`markerTreeData` 是业务逻辑；重写建议单独成 `AlarmPresenter`/composable 并写单元测试，不要塞进 layout 组件。`menuOrder` 是 DTO 里的自定义字段（`R:shared/service-proxies/service-proxies.ts` 的 `UserLoginInfoDto.menuOrder`），与 `getTopMenu` 的 id 强耦合（'1'...'8'），新增菜单必须同时改菜单 id、后端用户 menuOrder、theme12 标题映射。
- **回归重点**：主题切换（12 条路径，含 theme4 快选缺失、theme12 无效设置）、登录后 reload 流、linked account 切换、头像上传、通知已读事件、聊天消息渲染（当前失效）、theme12 报警、地图 keep-alive 返回、侧栏高亮、语言切换、ABP 配置未加载时的空值表现。建议把现有 47 个可恢复文件的 API 行为作为基准测试用例，先建自动化 smoke 再改 Vue。
