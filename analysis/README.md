# Angular 项目全面分析与 Vue 重写准备

> 分析对象：`D:\agent\angular123`（Doraq IndoorLbs Angular UI，ABP Zero 7 / Angular 8）  
> 分析日期：2026-12-29  
> 性质：基于完整源码的静态分析。未连接后端、未启动浏览器页面；除“构建失败”外，运行期行为均为源码推导，已在各报告中标明需运行确认的点。
>
> **实施更新（2026-12-30）**：已按计划开始编码。P0 已把 112 个 NUL 文件从归档恢复到 `src/`，旧 Angular 生产构建在 Node 26 + `NODE_OPTIONS=--openssl-legacy-provider` 下通过；Vue P1 基座已落地到 [`vue-app/`](../vue-app/README.md)。**M2 已把原项目 `htengine3d 8.0.21` 与 `resource` 三维资源包（约 205MB）接入 Vue，`mapview` 可加载 7 个三维场景并切换楼层**（见 [07-3d-engine-integration.md](07-3d-engine-integration.md)）。以下 01–05 报告保留**分析阶段**的“工作区零填充/当前不可构建”表述作为证据记录；当前进展、验证结果与下一步以 06/07 为准。

## 0. 先看这十条结论

1. **这是一个“人员定位 + 智能照明/设备”的指挥中心前端，不是普通 CRUD 后台。** 产品真实视觉是 `theme12` 深色驾驶舱壳；地图工作台、实时位置流、报警联动、设备控制才是业务核心，不能按 12 套 ABP 主题的模板页去理解它。
2. **分析初期发现工作区源码不完整（112 个全 NUL 文件），但父目录有完整归档；P0 已恢复。** 49 个源码/配置 + 63 个 assets（约 11.2 MB）被整文件 NUL 覆盖，包括入口/路由、`service-proxies.ts`、全局样式和部分 3D 资源。`../angular123.zip` 中这 112 个全部完好；最初构建失败于 `src/tsconfig.json(1,1) error TS1127`。分析用副本在 `analysis/reference/src`；**2026-12-30 已按 `zero-files.csv` 把这 112 个文件恢复到原 `src/`**，旧 Angular 生产构建随后通过（Node 26 + legacy OpenSSL；见 06）。
3. **规模比目录看起来大。** 非资产源码/模板/样式约 **708 个文件、17.1 万行**（TS 391 个 / 125,830 行）；`src/assets` 有 **2,804 个文件、3.13 GiB**。另有 220 个组件装饰器、8 个指令、6 个 Pipe、19 个模块、31 个 main 页面路由、18 个 admin 页面路由、19 个 account 页面路由。
4. **后端契约规模大，但生成代码不是手写业务。** 6 个代理源文件解析出 **98 个服务类、528 个方法、470 个 DTO、27 个枚举**；主代理 `service-proxies.ts` 单文件 52,419 行 / 2.10 MB。服务地址不只有一个：主 API、照明 API、模型/视频/摄像头 API 等分别配置。
5. **真正菜单只有 7 个入口 + 右上角 2 个管理入口。** 系统首页（当前为 `/app/main/mapview`）、地图管理、标签管理、访客管理、统计管理、报警查询、区域设置；右上角是用户管理（需再输一次管理密码）、机构管理、退出。大量设备/照明/巡检/历史模块的路由还在，但菜单被注释，只能直接输入 URL 访问，重写前必须向产品确认是否仍需保留。
6. **地图/定位代码高度重复，而且主地图不是 OpenLayers。** `map-dataview`（9,141 行 TS）、`map-location/data-view`（6,533 行）、`map-location`（4,873 行）、`device-dataview`（1,774 行）是四套同源/相近实现，合计约 **2.2 万行 TS**；主 2D 地图用自研 `Starter2d`（混淆的 `assets/src/js/start.js`），3D 用 `htengine3d` 或旧 `Starter`；OpenLayers 主要用于管理页的地图编辑弹窗和一个未接入的原型，主地图里的 OL 初始化代码实为死代码。四套各自重复 SignalR 连接、位置解析、视频、报警/图表逻辑。Vue 版应合并为一个 **MapWorkspace** 并先封装引擎适配层，不是把四份代码逐文件翻译。
7. **界面由 6 套库叠加而成。** Bootstrap 4.1.1、PrimeNG 7.1.3（浅色 nova-light 主题）、ngx-bootstrap 5.6、ng-zorro-antd 11.4.1、PrimeFlex 2、Metronic 同时存在；另有 SweetAlert2、ngx-spinner、perfect-scrollbar、ngx-charts、ECharts。`ViewEncapsulation.None` 和 `:host >>>` 让组件样式实际全局化。这是“重做设计系统”而不是“搬 CSS”。
8. **实时链路依赖旧协议、全局脚本与事件总线。** SignalR hub 包括 `signalr-location`、`signalr-alarmLocation`、`signalr-alarmHistoryLocation`、`signalr-chat`；`abp.event` 上至少有 **42 个**事件名；跨页状态靠 `localStorage` 的 `markerTreeData`、`layerTreeData`、`baseInfo`、`yk`、`light` 和 60s/20s/10s/3s 轮询。Vue 需把这些改为集中式 store、ConnectionManager 和显式缓存失效。
9. **有必须先处理的安全和正确性问题。** 开发 `appconfig.json` 的 `IsIframe:true` 会让 `AppRouteGuard` 直接跳过登录检查；`AccountComponent` 写着写死的 `cadmin/C@123` 自动登录；`admin-user` 编辑用户时把密码硬编码为 `qwertyuiop` 并清空未展示字段；用户管理菜单编号与权限编辑弹窗的中文映射自相矛盾；多处 `skipCount=page` 分页偏移错误；时间有硬编码 `+8h`。Vue 重写不能原样继承这些。
10. **建议路线：先恢复可构建基线，再并行“新壳/新数据层 + 逐页迁移”，3D/视频/旧引擎先用适配器隔离。** 首期只做 `theme12` 产品壳 + 核心定位/报警/标签/地图/统计/访客；把 11 套 Metronic 主题、支付/租户/语言/演示组件列为低优先级或退役。地图 3D、WebSocket 视频和旧全局脚本不做一次性重写，先通过有类型的 Legacy Adapter 复用，等 2D 新栈稳定后再替换。

---

## 1. 项目速览

| 维度 | 事实 |
|---|---|
| 业务定位 | 室内定位（Indoor LBS）、人员/标签、地图/电子围栏、实时报警、访客/考勤/巡检、智能照明与设备管理；明显是面向法院/厂区/楼宇的多项目白标前端 |
| 技术栈 | Angular 8.0.0、TypeScript 3.4.5、RxJS 6.5.2、Angular CLI 8.0.1；ABP Zero 7（`package.json:name=abp-zero-template`） |
| 模块 | `RootModule → AppModule → MainModule（懒加载）/ AdminModule（懒加载）`；`AccountModule` 独立懒加载；`root-routing` 默认跳 `/app/main/mapview` |
| 状态管理 | 没有实际使用 NgRx（`@ngrx/store` 仅依赖、0 处 import）；`AppSessionService` 非响应式字段；`appServices.globalVar` 任意键值袋；其余用 `abp.event` + `localStorage` + 整页刷新 |
| 代码规模 | 非资产文本源文件 708 个、约 170,984 行（TS 125,830 / HTML 27,325 / SCSS 13,025 / Less 4,502 / CSS 302）；其中 UI 组件 220 个、指令 8 个、Pipe 6 个、NgModule 19 个 |
| API 规模 | 98 个服务代理、528 个方法、470 个 DTO、27 个枚举；主 API 为 NSwag 生成，另有手写/generated 混用的 light/home/monitor/outline/code 服务 |
| 资产规模 | 2,804 个文件、3,362,137,880 B（约 3.13 GiB）；`assets/src` 1.29 GiB、`EngineFile` 565 MiB、多套 `resource*` 模型 110–231 MiB/套、`metronic` 77 MiB |
| 测试 | 36 个 `.spec.ts`，主要是 CLI 生成的 “should create” 样板；无业务断言；e2e 是 ABP 原装 Protractor 登录示例 |
| 构建状态 | 分析阶段因 112 个 NUL 文件不可构建（`src/tsconfig.json` 触发 `TS1127`）；**P0 恢复后旧 Angular 生产构建已通过**（Node 26 + legacy OpenSSL），Vue 工程 typecheck/test/build 也通过（见 06） |
| 活跃产品壳 | `theme12`：自绘 header、1360px 内容宽、顶部文字菜单、时钟、右上用户下拉、密码弹窗、报警轮询/推送；其余 11 套主题是 Metronic/ABP 模板 |

### 1.1 源码零填充与恢复（P0，已完成）

| 项目 | 分析阶段结果（历史证据；P0 已恢复 `src`） |
|---|---|
| 全 NUL 文件总数 | **112**：49 个非 assets 源码/配置 + 63 个 assets 文件 |
| 典型非 asset NUL | `src/main.ts`、`root.module.ts`、`root-routing.module.ts`、`index.html`、`styles.css`、`tsconfig.json`、`AppConsts.ts`、`app-component-base.ts`、`service-proxies.ts`、`service-light.ts`、`utils/*` 等 |
| 典型 asset NUL | `favicon.ico`、`assets/src/param*.text`、`assets/src/resources/factor/*`、`assets/ycxm` 的模型贴图/JS 等 63 个（共约 11.2 MB 含源文件） |
| 归档 | `D:\agent\angular123.zip`；112/112 个 NUL 文件均可从归档恢复并已解到 `analysis/reference/src`；归档的其余可读源码中 670 个与原工作区哈希一致，`tslint.json` 另有差异 |
| 当前状态 | 112 个文件已恢复到 `src/`；旧构建已通过（`NODE_OPTIONS=--openssl-legacy-provider`）；原始零填充证据仍在 `inventory/zero-files.csv` 与分析阶段报告中 |
| 恢复后校验 | 完整参考副本可读；`analysis/inventory/zero-files.csv` 列出每个文件与恢复状态 |
| 额外空文件 | 8 个组件样式/工具文件是 0 字节（如 `dashboard.component.css`、部分 `.less/.scss`），不属于 NUL，但也没有可用样式 |

> **不要直接把 `analysis/reference` 改名覆盖 `src` 除非你确认要修复本仓库。** 本交付只分析不改源码。迁移工程建议从干净仓库/归档恢复，重新跑基线构建和截图后再开始 Vue 项目。

详细证据与影响见 [01-architecture-and-runtime.md](01-architecture-and-runtime.md) 和 [inventory/zero-files.csv](inventory/zero-files.csv)。

---

## 2. 功能地图（按业务能力，而非 Angular 目录）

| 业务域 | 主要功能/页面 | 入口状态 | 主要 Angular 位置 | Vue 优先级 |
|---|---|---|---|---|
| 实时定位与地图工作台 | 2D `Starter2d` / 3D `htengine3d`/旧 `Starter` 定位显示、楼层/模型切换、人员统计、告警面板/记录、区域统计、实时视频、轨迹/严控/四摄、报警处理弹窗 | **菜单可见（系统首页）** `/app/main/mapview`；`/dataview`、`/mapLocation`、`/deviceview` 仍在路由但菜单不可见；`deviceview` 实际无地图 | `src/app/main/map-dataview`（当前主力）、`map-location`（两套旧实现）、`device-dataview`（设备数据） | P0/P1 核心 |
| 地图管理与摄像机 | 地图总图/分图、8 种分割、坐标标定、A* 黑白图、.ini 导入、底图上传、摄像机地址/位置/默认播放/启用 | **菜单可见** `/app/main/loc/lMaps`（地图管理） | `src/app/main/loc/lMaps`、`loc/ipCameras`（重复入口） | P1 |
| 标签/人员管理 | 人员/标签档案 CRUD、组织/标签筛选、Excel 导入导出、批量删除/全删、手持设备绑定、照片、访客标识、组织树 | **菜单可见** `/app/main/loc/locationMarkers`（标签管理） | `src/app/main/loc/locationMarkers` | P1 |
| 访客管理 | 按到院日期/人员查询、Excel 导入 MAC/RFID、分页、查看轨迹 | **菜单可见** `/app/main/loc/customerManager` | `src/app/main/loc/customerManager` | P1 |
| 统计管理 | 区域统计规则 CRUD（地图+区域多边形+时间+标签树） | **菜单可见** `/app/main/loc/statisticInfos` | `src/app/main/loc/statisticInfos` | P1 |
| 报警查询与报警规则 | 报警设置（类型/区域/时间/围栏/标签/监视方式）、报警历史查询与处理、下发/停止控制卡、实时刷新、声光配置 | **菜单可见** `/app/main/loc/locAlarms`（报警查询） | `src/app/main/loc/locAlarms`、`src/app/main/loc/alarmHistories`（重复入口） | P0/P1 |
| 区域设置 | 定位/吸附/优化/模拟区域和设备的电子围栏；路径优化（入口被注释）；OpenLayers 绘制保存 | **菜单可见** `/app/main/loc/RangeSetting` | `src/app/main/loc/rangeSetting` | P1 |
| 行为分析/轨迹回放 | 历史定位/轨迹查询、地图回放、日期/组织/人员筛选、导出 | 路由在，菜单项被注释 `/app/main/loc/history` | `src/app/main/loc/historyDataShow`（2,517 行 TS） | P2 |
| 报表/进出统计/考勤 | 进出/绩效统计、报表、考勤查询、脱岗详情、导出 | 路由在，菜单注释 `/loc/performmance`、`/loc/reportInfo`、`/loc/attend` | `performmance`、`reportInfo`、`employeeAttendance` | P2/P3 |
| 巡检 | 巡检点、巡检路线/周计划、巡检结果、地图点位/路线、标签树 | 路由在，菜单注释 `/loc/locInspects` | `src/app/main/loc/locInspects` | P3 |
| 智能照明监控 | 6 个 tab：控台、灯具、时控、统计图表、异常、季节；开关/调光/模式/对时/批量命令 | 路由在，菜单注释 `/loc/equipment` | `src/app/main/loc/equipment`（1,981 行 TS） | P2（按客户是否启用） |
| 照明设备台账 | 控台/灯具 CRUD、地图选点、感应距离/时间、设备状态 | 路由在，菜单注释 `/loc/light-equipment` | `src/app/main/loc/light-equipment` | P2/P3 |
| 设备/工单/卡类 | WIFI/手持设备、测距卡/LoRa/分组、4G 焊机/灭火器绑定、测距卡实时数据、动火工单、白名单、参数、动态点名、车位门限 | 路由在，菜单均注释或入口隐藏 | `src/app/main/loc/Device*`、`Whitelight`、`para-config`、`dynamic-mark-is-online`、`locJudgeCarPosition` | P3（先确认是否仍用） |
| 用户与组织（定制） | 用户设置/操作角色、显示角色（地图区域+组织范围）、电焊机绑定校验开关、组织树拖拽/增删改/导入、`markerTreeData` 缓存刷新 | 右上角“用户管理”（密码弹窗后进入）、“机构管理”；组织路由有权限 | `admin/admin-user`、`admin/organization-units` | P1（重构，不照搬） |
| ABP 管理后台 | 标准用户/角色/权限树、审计日志/实体变更、缓存/日志、Host/Tenant 设置、版本/租户、语言、订阅/发票、Host Dashboard、演示组件、安装、UI 定制 | 多数不在 theme12 菜单，仍可通过 URL 访问；部分权限保护 | `src/app/admin/*` | P3/退役或按合同保留 |
| 登录/账户 | 登录、图形验证码、2FA、找回/重置密码、邮箱激活、手机号注册、租户注册/版本选择、Stripe/PayPal 支付、微信回调 | 登录页为产品极简样式；其余页面有路由但登录页无入口 | `src/account/*` | P1 登录；其他按需求 |
| 聊天/通知/个人资料 | 聊天侧栏、通知中心、改密、头像、我的设置、关联账号、登录记录 | 原 ABP 模板功能，theme12 不显示 topbar 入口；部分已失效 | `src/app/shared/layout/{chat,notifications,profile}`、`src/shared/common` | P3/仅保留必要 |

### 2.1 关键业务流（需要迁移的“业务规则”）

1. **定位流**：`signalr-location` 推送位置 → 实际注入的 `MapViewSignalrService`/`MapSignalrService` 转 `app.locationService.locationReceived` → `MapDataViewComponent.dealMarkerLocation[3D]` 把 `location` 字符串解析为 2D `{mapcode,x,y,dianLiang}` 或 3D `{MapCode,DataX,DataY,DataZ,...}` → 按 MAC 在 `markerTreeData` 找人员 → 更新 2D `Starter2d` / 3D `htengine3d`（或旧 `Starter`）点位、人员电量/睡眠/心率、在线统计、访客列表。**主地图 2D 不是 OpenLayers**；OL 只在管理页的围栏/点位编辑弹窗和 `realtime-location` 原型中使用。`FaceRecognition`/`XinLv`/`statisticsMessage1` 的页面监听与实际 service 发出的示例事件存在错配，详见 04 文档。
2. **报警流**：`signalr-alarmLocation` → `alarmMessage` → `Theme12LayoutComponent.setAlarmMessage`（约 700 行事件解析）按 `cmd`/`alarmName`/`monitorStyle` 生成 `abp.alarm.info`、`abp.alarm.alert`、`abp.alalrm.sos`、`abp.alalrm.monitor`、`abp.light.open` → 地图页和 AppComponent 的 toast/告警面板/弹窗/声光/视频联动接收；`signalr-alarmHistoryLocation` → `isUpdateState` 让报警查询列表刷新。
3. **地图坐标流**：配准/区域/设备点位编辑使用像素底图坐标系，非经纬度；`LMapDto` 保存 `width/height`、`splitType`、`related*`、`cankao*`、`current*`；`CalculateService.GetMasterPoint/GetMasterMapAxis` 完成子图→总图坐标换算；各编辑表单把 GeoJSON 坐标 `y` 翻转为 `height - y`（`correctRegionY`）后保存，载入时再翻回。主地图 2D/3D 的实时渲染则是引擎自己的场景/模型坐标（2D Starter2d、3D htengine3d/旧 Starter），**不是 OpenLayers 图片底图**。
4. **策略/菜单权限流**：`theme12` 不使用 ABP 菜单权限判断，直接按 `user.menuOrder` 的 id 控制 7 个顶部项；`AppConsts.PermissionView` 控制多处隐藏写操作；`superUser` 用户名写死。权限仅是显示过滤，**必须由后端做最终授权**。
5. **设备/照明控制流**：`equipment` 通过 `ServicesLightService.editControl` 的 `type`（1/2/3）实现开/关/调光，`editControlType` 切手自动，`timeControl` 对时，`setTimeControlAllLight` 下发时控；`light-equipment` 只是台账 CRUD + 点选地图；`Device*` 为 4G/LoRa/卡片/工单业务；大批量按钮逐条发 HTTP，失败不回滚。

各模块的字段、按钮、校验、API 调用和缺陷见 [02-functional-map.md](02-functional-map.md) 的详解和 `analysis/raw/` 的原始分报告。

---

## 3. 界面布局、视觉与交互（速览）

### 3.1 产品壳 `theme12`

- `AppComponent` 按 ABP 设置 `App.UiManagement.Theme` 在 12 个 `*ngIf` layout 中选一个；当前产品化的是 `theme12`（`src/app/shared/layout/themes/theme12`）。
- 顶栏 `.header > .map_header` 绝对定位、`#000F2A` 底 + `header_bg1.png` 整幅皮肤：左上是当前菜单标题（下拉切换 7 项），居中 36px 白色 `systemTitle`，右侧 24px 青色时钟 + 日期 + 用户名下拉（用户管理/机构管理/退出），每秒刷新。
- 内容 `.index_center.w1360` 固定 1360px；页面自己让出 96px/60px 顶部间距。**全站 `min-width:1360px`，几乎没有响应式断点**；已有移动端模板是 ABP 残留，不能视为可用。
- 页面三类主骨架：
  1. **列表/查询页** `.list1_center > .det > .top/.down`：左上 180×40 伪 tab、右侧 `.table_opera`（查询 + 按钮）、下方 `perfect-scrollbar` + 原生 `<table cellspacing=1>`、绝对定位底部分页、空态 `暂无数据`。23+ 个 loc 页面复用。
  2. **地图工作台** `.home_main`：全屏深色地图 + 左侧 440px 告警/历史侧栏 + 右侧 440px 人员/视频/区域侧栏，二者可收起到 -480px；中间/上方有 KPI、告警环图；底部楼层 `nz-radio-group`、访客筛选条、工具图标、多个视窗弹窗；标题用带图标的 352px 卡片，面板大量绝对定位。
  3. **表单/弹窗**：Bootstrap grid + PrimeNG `p-dialog`/`p-dropdown`/`p-fileUpload`/`p-tree` + ngx-bootstrap `bsModal` + ng-zorro `nz-switch`/`nz-progress`/`nz-icon` 混用；按钮有 PrimeNG/Bootstrap/原生多套。
- **视觉 token（建议抽象，不是原工程已有变量）**：画布 `#000F2A`、高亮 `#00B3FF/#17c6e4`、按钮 `#037ca3`、登录按钮 `#00c5ff`、面板 `rgba(0,18,51,.5)` / `rgba(0,36,102,.3)`、边框 `#003446/#002466`、内发光 `#125d70/#0a2f39`、告警红 `#ff8080/#FF4500`、成功 `#67C23A/#52c41a`、警告 `#FFA500/#ffb822`；正文 13px、表格行 30px、标签 18px/字距 3px、头部时钟 24px、主标题 36px、竖排人数数字 62px；字体核心是系统“微软雅黑”，无中文 Web 字体。
- **资产**：`images/` 301 个（产品位图/图标）、`mapview*` ~187 张、`People/*`、`login_bg.png` 1920×900、`header_bg1.png` 2591×113、`Group 8.png` 200×176 被放大到 352×280；存在 10 个被引用但不存在的 `People/2`、`People/3` 图片；同名两套 `iconfont` 冲突，26 个 icon-* 类中至少 12 个缺字形；若干 PNG 实际是 JPEG/WebP/GIF；`src/metronic` 路径不存在（实际为 `src/assets/metronic`）。
- **主要问题**：`layout.less` 1,124 行大量死样式；地图 4K `highDefinition` 用复制整套 SCSS 实现，且 mapview 初始化把 `highDefinition` 写死 false、无 UI 可开启，样式又用不匹配的后代选择器，4K 路径实际不可达/不生效；全局 `* { margin:0;padding:0 }` + `ViewEncapsulation.None` + `!important` 使样式顺序敏感；62 个组件关闭样式封装，31 个 TS 使用 `:host >>>`；可访问性弱（`javascript:;` 链接、无 aria 的图标按钮、低对比小字、focus 被移除）。

完整 token 表、布局/组件样式清单和资产目录见 [03-ui-and-interaction.md](03-ui-and-interaction.md) 与 `analysis/raw/visual-system.md`。

---

## 4. 数据、实时与配置（速览）

### 4.1 启动与 API

- 启动链：`main.ts → RootModule 的 APP_INITIALIZER → AppPreBootstrap` 读取 `assets/appconfig*.json` 到 `AppConsts` → `GET /AbpUserConfiguration/GetAll` `_.merge(abp, result)` 得到权限/设置/本地化/语言 → `AppSessionService.init()`（`GET /api/services/app/Session/GetCurrentLoginInformations`；把 user 写入 `localStorage.baseInfo`）→ 动态加载主题 CSS、locale → `RootComponent <router-outlet>`。
- 根路由：`/` → `/app/main/mapview`；`/account` 懒加载；`/app` 受 `AppRouteGuard`；`/app/main` 懒加载 MainModule；`/app/admin` 懒加载 AdminModule（带 canLoad）。
- 主 API：`API_BASE_URL = AppConsts.remoteServiceBaseUrl`，从配置 `http://192.168.31.62:22742`（dev）或 `http://39.96.18.209:8887`（prod）。主要代理是 NSwag 12.3.11 生成的 `@Injectable ServiceProxy`，返回 RxJS Observable，内置 DTO 的 `fromJS/toJSON`（使用 moment 反序列化日期）。所有 528 方法/URL/参数在 `inventory/api-methods.csv`。
- 附加 API：`lightServiceBaseUrl`（`service-light.ts` 7 个服务，45 个方法打照明服务，4 个方法打主服务）；`home/outline/code` 少量自写/generated 服务；`MonitorService.switchMonitor/killMonitor` 打 `http://<AppConsts.VideoServiceBaseUrl>/switch` 与硬编码 `http://127.0.0.1:10006/kill`。
- 认证/租户协议：Bearer access token + 加密 cookie `enc_auth_token` + cookie `Abp.TenantId` + `.AspNetCore.Culture` header（bootstrap）以及 URL query `returnUrl/ss/impersonationToken/switchAccountToken`；SignalR 连接 query 带 `enc_auth_token`。Vue 请求层必须显式重现这些约定并做统一错误归一化。

### 4.2 实时/事件/本地状态

| 项 | 现状 |
|---|---|
| Hubs | `signalr-location`（位置/统计/离线/心率/二道门）、`signalr-alarmLocation`（实时报警）、`signalr-alarmHistoryLocation`（报警状态刷新）、`signalr-chat`（原 ABP 聊天）；统一经 `SignalRHelper` 动态加载 `assets/abp/abp.signalr-client.js`，`abp.signalr.remoteServiceBaseUrl + abp.appPath + hubName + ?enc_auth_token=` |
| 重连/生命周期 | 每个 SignalR Service 自己写 `start()/onclose` 10s 重连、延时 5s 初始化、`willConnect` 标志；地图页和 theme12 多处重复 `initSignalR`；离开路由时只有部分调用 disconnect；没有全应用 ConnectionManager |
| 事件总线 | `abp.event` 至少 42 个事件名：`app.locationService.locationReceived`、`abp.locationService.statisticsMessage`、`abp.locationService.offlineMessageReceived`、`abp.locationService.FaceRecognitionMessage`、`app.locationService.locationXinLvReceived`、`abp.locationService.shenYanHeartMessageReceived`、`abp.locationService.alarmMessage`、`abp.alarm.info/alert/query/light`、`abp.alalrm.sos/monitor`、`abp.origin.update`、`abp.originUnit.update`、`abp.light.open`、`abp.load.marker` 等 |
| localStorage | `markerTreeData`（组织+标签树，20+ 处读）、`layerTreeData`（总图/分图树，地图/设备页）、`baseInfo`（登录用户）、`yk`（当前严控对象）、`light`（声光状态）、`out`（访客/外部临时） |
| 轮询 | 列表页普遍 60s 全量刷新；`map-dataview` 20s 刷新统计/人员/报警、20s 休眠、3s 过滤、5s 组织树；`Device4GControlRealData`/`DeviceCardRealData` 10s；`theme12` 1s 时钟；大量 setInterval 未保存/未清理，切 tab 或页面隐藏仍继续请求 |
| 全局设置 | 运行时 `abp.setting.get(...)`：`AppConfig:title`、`Copyright`、`CrossIsOpen`、`WorkTypeSetting`、`AlarmTypeSetting`、`IsOpenCode`、`popTimeOut`、`operate_config:query`、`MapMarker:ImageUrl`、ABP 安全/注册/2FA 设置等 22 个 key。它们由服务端 `AbpUserConfiguration/GetAll` 而来，不在仓库内 |
| 运行时开关 | `appconfig.json` 约 30 个：`Is3DDisplay`、`IsIframe`（dev=true）、`PermissionView`、`DealAlarmShow`、`IsOpenHeatRate`、`IsOpenDebug`、`IsOpenSeasonSetting`、`IsOpenControlAuthority`、`cycleInterval`、`turnDistance`、`SimulateLocation`、`heightScale`、`IsUseCameraCode`、`IsHKCamera`、`HKCameraUrl`、`peopleModelScale`、`generalDrawing`、`IsJumpVideoAnalysisSystem`、`VideoAnalysisSystemURL`、`IsShowFaceRecognition`、`VideoServiceBaseUrl`、`linkList(SelectIndex)`、`IsHaveLightDataView`、`ConvertPosition`、`lightServiceBaseUrl`、`modelServiceBaseUrl`、`Version`、`localeMappings`；**`appconfig.production.json` 只保留 5 项左右**，其余为 undefined |

### 4.3 三张数据流图（文字版）

```text
配置/启动:  appconfig.json -> AppConsts ─┐
                                           ├─> AppPreBootstrap -> abp 全局配置 -> session/theme/locale
后端 ABP:  /AbpUserConfiguration/GetAll ─┘

实时:   SignalR hub ──> 事件转发器(abp.event) ──> MapWorkspace / AlarmCenter / LocAlarms
        location      -> 更新人员点、树、统计、访客
        alarmMessage  -> monitorStyle 解析 -> toast/弹窗/视频/SOS/声光/报警列表

数据:   ServiceProxy ──> 组件本地数组 ──> 模板；跨页靠 localStorage + 整页 reload
        markerTreeData / layerTreeData / baseInfo 是隐式共享 store，必须在 Vue 中用 Pinia 替换
```

更细的 API 方法、DTO 字段、事件 body 字段、坐标算法与配置矩阵见 [04-data-realtime-and-config.md](04-data-realtime-and-config.md)。

---

## 5. 高风险清单（Top 15）

| # | 问题 | 证据/影响 |
|---|---|---|
| R1 | 工作区 112 个整文件 NUL，`tsconfig.json` 都坏了，不能构建/不能运行 | `src/tsconfig.json` 全 NUL；`ng build --prod` 报 TS1127；归档可恢复 |
| R2 | `IsIframe=true` 绕过全部路由登录检查；`install` URL 也无条件放行 | `auth-route-guard.ts:21-31`；`appconfig.json:11` |
| R3 | 明文自动登录凭证 `cadmin/C@123`；残留 `pdfygl/Admin123456` 常量 | `account.component.ts:66-76`；`map-dataview.component.ts:9134-9136` |
| R4 | `admin-user` 编辑用户时强写密码 `qwertyuiop`、清空 email/角色/组织等未展示字段；`accordingRoleId` 强制 1 | `create-or-edit-user-modaly.component.ts:88-109,132` |
| R5 | 菜单编号自相矛盾：`theme12/getTopMenu`（1地图、2标签、3统计、4报警、6区域、8访客） vs `admin-user.menuOrders`（6设备、8焊机、3设备绑定等） vs 操作角色弹窗（8设备、7行为分析等） | `app-navigation.service.ts:52-81`；`admin-user.component.ts:46-54`；`create-or-edit-operate-modal.component.html` |
| R6 | 分页把 page 当 skipCount 的 bug 遍布 loc/设备页；`statisticInfos` 固定 9999 不分页；手写表和 p-table 两套分页逻辑 | 例 `locationMarkers.component.ts:296-300`、`lMaps.component.ts:220-230`；loc 报告 §0.4 |
| R7 | 时间硬编码 +8h、`moment.hour(23)` 原地改对象、日期转 query 再 Number 解析产生 Invalid Date；`customerManager` 传 moment 给 history | `history-data-show.component.ts`、`performmance.component.ts`、`customerManager.component.ts:...`；loc 报告 §0.4 |
| R8 | 依赖版本错配：Angular 8 配 ng-zorro 11（peer Angular 11）、ngx-spinner 10、@ngrx/store 10；`src/metronic` 目录缺失 | `package.json`；`node_modules/ng-zorro-antd/package.json`；`angular.json:23` |
| R9 | 产品/生产配置缺失：prod 只有 4 个顶层键，照明地址/模型/3D/视频/开关全部 undefined；dev 与 prod 行为相反 | `src/assets/appconfig.production.json` vs `appconfig.json` |
| R10 | 3.13 GiB assets + 多套重复模型包 + 单张 349 MiB PNG + 78 个 zip + 缺失被引用图片/12 个缺字形图标 | visual 报告 R9/R16；`assets/images/People/2|3` 缺失 |
| R11 | 12 主题/6 套 UI 库/样式全局泄漏（62 个 None、31 个 deep、多个 !important）+ 4K 复制 SCSS 且疑似失效 | visual 报告 R2/R5/R7/R14 |
| R12 | 4 套地图页重复 ~2.2 万行 TS + 三份 SignalR 服务副本 + 历史备份 html/zip；任何 bug 需改多处 | `map-dataview` 9,141 行；`map-location/data-view` 6,533 行等 |
| R13 | 大量 setInterval 不停；切 tab/keep-alive 后重复订阅、重复 SignalR 初始化；多处解析 localStorage 无空保护会抛错 | `theme12` 时钟未存 timer；`map-dataview` 轮询；`locationMarkers` 等直接 `.forEach` |
| R14 | 多处功能静态可见即损坏：主题4快选遗漏、聊天消息渲染失效、`light-equipment` 控台删除调用不存在方法、`Device4GControlAndFire` 焊机 tab 删除调灭火器 API、`DeviceManage` 手持分页查 WIFI、`admin-user` tab2 分页查用户、`admin-inspection` 无路由 | 各 raw 报告；重写前先做“保留/丢弃”决策，不能盲抄 |
| R15 | 无有效自动化测试；36 个 spec 为 CLI 样板，e2e 是原装 ABP；无 README 说明、无 API 类型契约以外的可用设计文档 | `*.spec.ts` 示例；`README.md` 仅 3 行上游链接 |

> 这 15 条是重写范围的输入，不等于全部 bug；完整缺陷清单在各 raw 报告。

---

## 6. Vue 重写总纲（详见 05 文档）

1. **P0 修复/冻结基线**：用归档恢复 112 个文件 → 老 Node 环境跑通 `ng build`/`ng serve` → 用真实后端/截图/抓包记录关键页面基线。当前工作区不要直接作为迁移源。
2. **P1 新骨架**：Vue 3 + TypeScript + Vite + Vue Router + Pinia；一个 `ProductShell`（theme12）+ 一个通用 `AdminLayout` + `AuthLayout`；不要再搬 12 个 layout。先实现 `theme12`，其余主题/功能按合同决定去留。
3. **P1 数据层**：从后端 Swagger 重新生成 typed API（或沿用 `api-*.csv` 清单逐项核对）；统一 `http`：baseURLs、Bearer、`enc_auth_token` 语义、租户/文化 header、ABP 错误格式；配置 schema 校验并给出 dev/prod 完整默认值，删掉 iframe 绕过与硬编码凭证。
4. **P1 状态与路由**：Pinia stores：`config`（appconfig + 设置 flags）、`session/permissions`、`orgMarkers`（含树和缓存失效）、`maps`、`realtime`（点位/在线统计）、`alarms`、`ui`（侧栏/密度）。路由保持旧 URL 兼容重定向；权限集中在 `route.meta.permission` + 全局守卫，页面不各自写 `isGranted` 或 `menuOrder`。
5. **P2 地图工作台**：合并四套地图页为单一 `MapWorkspace`。主 2D 是混淆的自研 `Starter2d`、3D 是 `htengine3d`/旧 `Starter`，**不是 OpenLayers**；先定义 `MapEngine` 适配接口，在 Vue 下用适配器/`markRaw` 复用现引擎（或 iframe 隔离）并保持幂等 init/dispose，OpenLayers 只用于管理页的地图编辑弹窗。能否/是否用现代 OpenLayers/Canvas 重写 2D 需单独 PoC，不能假设旧 OL 残留代码可用。同时提取 `CalculateService` 坐标公式（管理弹窗/子图映射）做单测；视频用 `WSAvcPlayer` + `VideoServiceBaseUrl` 封装；实时连接集中管理。
6. **P2 CRUD 页**：先迁低风险且菜单可见的 `lMaps`、`locationMarkers`、`statisticInfos`、`customerManager`、`locAlarms`、`rangeSetting`、`admin-user`/org；统一 `ListPage`、`DataTable`、`EntityPicker`、`MapPolygon/Picker`、`AppDialog`、分页/导出/上传；逐项修分页、时间、权限、缓存依赖。
7. **P3 其余**：history、performmance、reportInfo、attendance、inspection、light/设备/工单按“产品确认仍在用”的清单推进；未确认前不要在 Vue 中复刻 12 个隐藏设备页。
8. **退役清单**：11 套 Metronic 主题与运行时 style.bundle 注入、Demo UI、语言/租户/支付/发票等 ABP 自服务（除非合同要求）、重复的 map 旧实现、备份 HTML/zip、`reactive` 全局事件总线、`appServices` 任意键值袋、jQuery/Metronic 插件、硬编码多客户标题、无字形 iconfont、按路径重复的 CSS 复制块。
9. **验收**：URL 兼容（30+ main 路由/19 account/18 admin 逐项列出保留/重定向/退役）、视觉回归 1366×768/1920×1080/2560×1440/3840×2160、API contract tests、SignalR 断线/重连/告警矩阵（monitorStyle 5 位）、权限/租户隔离、导出导入、时长/时区和 4K 密度、性能预算（首屏 JS/CSS、3D/模型按需加载）。

---

## 7. 交付物导航

| 文档/目录 | 内容 |
|---|---|
| [01-architecture-and-runtime.md](01-architecture-and-runtime.md) | 技术栈、启动链、模块/路由/守卫、配置、构建/恢复/测试、架构评估 |
| [02-functional-map.md](02-functional-map.md) | 全功能地图、路由状态、逐域详解（地图/定位/标签/报警/区域/统计/访客/照明/设备/管理/账户） |
| [03-ui-and-interaction.md](03-ui-and-interaction.md) | 布局、视觉 token、组件/资产、交互模式、响应式、可访问性 |
| [04-data-realtime-and-config.md](04-data-realtime-and-config.md) | API 目录、DTO/枚举、SignalR/事件、存储、轮询、配置开关、坐标/时区/外部服务 |
| [05-vue-rewrite-plan.md](05-vue-rewrite-plan.md) | Vue 目标架构、路由/状态/API/实时/地图/UI 设计、模块迁移矩阵、阶段/测试/风险/待确认问题 |
| [06-implementation-milestone-1.md](06-implementation-milestone-1.md) | **已开始的实施记录**：P0 恢复与旧构建验证；`vue-app` P1 基座（登录/壳/MapWorkspace/首批 mock CRUD/测试结果/下一步） |
| [07-3d-engine-integration.md](07-3d-engine-integration.md) | **M2 三维引擎接入记录**：vendored htengine3d/dbTool/heatMapTool、205MB resource 资源包、Vite/懒加载/场景切换实现、排障与验证、下一步 |
| [inventory/README.md](inventory/README.md) | 机器可读 CSV/JSON 清单与口径（组件、服务、API、DTO、零填充文件） |
| [inventory/api-methods.csv](inventory/api-methods.csv) | 528 个 API 方法（服务/方法/HTTP/主机/路径/参数/返回类型） |
| [inventory/zero-files.csv](inventory/zero-files.csv) | 112 个 NUL 文件及归档恢复状态 |
| `analysis/raw/` | 6 份分领域深读原文：`map-and-dashboard.md`（地图核心）、`loc-core.md`、`loc-devices.md`、`admin-account.md`、`shell-and-shared.md`、`visual-system.md`；含逐文件行号和不确定项 |
| `analysis/reference/src/` | 从父目录归档解出的**只读分析参考副本**（所有非资产源码 + 112 个零填充文件的恢复版；原始 `src` 未动） |
| `analysis/tools/` | `inventory.mjs`、`api_catalog.mjs` 静态提取脚本，可复跑 |

### 阅读顺序建议

- 决策者/负责人：本 README → 05 的“阶段与范围/风险” → 05 的“逐模块迁移矩阵”。
- 架构师/开发负责人：01 → 04 → 05 → `map-and-dashboard.md` 与 `shell-and-shared.md`。
- UI/组件开发：03 → `visual-system.md` → 02 的页面布局细节。
- 测试/产品：02 的 2.1 业务流、05 的验收清单、各 raw 报告的“未验证项”。

---

## 8. 尚未验证/需要你拍板的问题

1. **线上实际启用范围**：theme12 是否唯一线上主题？hidden 的 20+ 设备/巡检/考勤/报表/历史页面是否仍在使用？取消菜单是临时裁剪还是永久退役？
2. **后端当前 Swagger/部署契约**：`nswag/service.config.nswag` 指向 `http://127.0.0.1:22742/swagger/v1/swagger.json`，本环境无法访问；`start.ts`、`abp.signalr-client.js` 等构建期/复制资产与真实接口大小写需后端确认。
3. **`menuOrder` 真实字典**：以哪一份为准（`theme12/getTopMenu`、`admin-user.component.ts` 还是操作角色弹窗）？`userAndRoleId` 与 `menuOrder` 的最终权限模型是什么？
4. **租户/客户范围**：是否保留多租户（ABP Tenant/数据库连接/订阅支付/语言）？还是单租户单项目部署？这决定是否重写整个 admin/account 约 3 万行。
5. **3D/视频/设备协议**：`htengine3d`/HtEngine 是否有新版、许可是否可迁移？`WSAvcPlayer` 视频转码服务是否有替代协议/新版 API？`appconfig.production.json` 为什么缺失大部分开关？
6. **时间语义**：多处 `+8h` 与 08:00 日界线是历史后端补偿还是业务规则？迁移前需用真实数据做时区对照。
7. **3.13 GiB 资产**：哪些 `resource*` 项目包在线上仍被加载？`assets/ycxm` 与旧 `map_xm` 是否已废弃？是否有 CDN/对象存储可迁？
8. **权限边界/安全整改**：是否允许改掉 iframe 免登录、自动登录、用户名超管名单、登录密码复用为删除校验？建议 Vue 版由后端 RBAC 做最终授权并单独列安全整改票。

> 说明：以上问题不阻止编写 Vue 骨架、2D 地图核心、CRUD 基础组件；但会影响 3D、视频、设备、支付/租户模块是否进入首期范围。
