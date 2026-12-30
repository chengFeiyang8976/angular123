# 06 实施里程碑 1：P0 恢复 + Vue P1 基座

> 日期：2026-12-30  
> 范围：按 `05-vue-rewrite-plan.md` 开始编码。未接入真实后端/引擎；`vue-app` 开发环境为 mock 演示模式。
>
> **M2 更新**：本文件记录 P1 基座首里程碑；随后已完成三维引擎接入（htengine3d 真实加载 7 个场景），测试现为 6 个文件 / 25 条，详见 [07-3d-engine-integration.md](07-3d-engine-integration.md)。

## 1. 完成内容

### 1.1 P0 基线恢复（已执行）

1. 按 `inventory/zero-files.csv` 从 `analysis/reference/src` 把 **112 个 NUL 文件**恢复到原 `src/`（49 个非资产源码/配置 + 63 个 assets）；恢复后关键文件可读。
2. 旧 Angular 基线构建验证：
   ```powershell
   $env:NODE_OPTIONS='--openssl-legacy-provider'
   $env:NG_CLI_ANALYTICS='false'
   node node_modules\@angular\cli\bin\ng build --prod
   ```
   **退出码 0**，生成 `main.js`/`polyfills`/`styles`/`scripts` 与 lazy chunks。说明：Node 26 需要 legacy OpenSSL provider；输出目录 `../publish/ui` 是旧构建生成的临时 3.28GB 产物，已清理，不进入交付。
3. 未启动旧 Angular 应用、未连接真实后端；旧基线“可构建”已确认，“可运行/登录/实时”仍需环境联调。
4. 初始构建失败证据保留在 `README.md`（修复前 `TS1127 Invalid character`）。本次修复只恢复被 NUL 覆盖的文件，未改业务逻辑。

### 1.2 Vue 工程（`vue-app/`）

| 能力 | 实现 |
|---|---|
| 工具链 | Vue 3.5、Vite 8、TypeScript 6、Pinia 4、Vue Router 5、vue-i18n 11、Zod 4、Ant Design Vue 4（按需引入） |
| 运行时配置 | `/appconfig.json` → Zod 校验/归一化 → `RuntimeConfig`（base URLs、features、timeout、mock 开关）；兼容旧 appconfig 的若干布尔字段；**忽略 IsIframe / appAutoLoginConifg** |
| 启动顺序 | `main.ts`：装载 Pinia/i18n → `configStore.load()` → `sessionStore.restore()` → 安装路由守卫 → Router → 挂载；配置失败显示可重试错误页 |
| 认证/会话 | `api/http.ts`（fetch 封装：base、Bearer、Abp.TenantId、Culture、timeout/Abort、ABP result 解包、ApiError）；`api/auth.ts`（真实 login / Session / AbpUserConfiguration 权限提取路径 + dev mock 分支）；`stores/session.ts` |
| 路由/权限 | `/account/login` guestOnly；`/app` requiresAuth；每个核心页 meta.permissions；403、404；旧重复 URL 前向重定向；`safeRedirect` 防开放重定向 |
| 产品壳 | `ProductShell.vue`（theme12）：菜单下拉（7 项按权限过滤）、系统标题、时钟（清理 timer）、用户下拉（admin 入口/退出）、`ProductLayout` 固定 1360px 桌面最小宽 |
| 视觉 | `tokens.css`（海军蓝/青蓝/语义色/字阶/间距/层级）、`base.css`（DataPage/DataTable/状态/弹窗等）、`antd.css`（唯一组件库暗色覆盖）、产品位图 `header_bg1.png/login_bg.png` 迁移到 `public/brand` |
| 登录 | `LoginView.vue`：深色世界地图背景 + 玻璃卡、表单校验、错误提示、mock 提示；成功后回 `redirect` 安全路径 |
| MapWorkspace | `MapWorkspaceView.vue` + `MapStagePlaceholder.vue`：左侧告警数据圆环/告警记录筛选、右侧人员统计/视频占位/区域统计、9 个工具按钮（active 状态）、楼层切换、访客三模式+搜索、可折叠侧栏、可收起访客条；**明确标注演示画布、引擎适配器待接入** |
| 首批 CRUD | `MarkersView.vue` + `stores/markers.ts`：搜索/组织/类别筛选、分页、新增/编辑/删除（本地 mock）、IdentifyID 补零/校验、表格空态、AntD Modal 表单校验；不冒充真实接口 |
| 其他业务路由 | `maps / visitors / statistics / alarms / zones / admin-users / organization-units` 已注册并受权限守卫，由 `ScaffoldView.vue` 展示迁移清单/旧代码位置/API 依赖（真实页面待 P2）；不放假表 |
| 国际化 | vue-i18n 基础 + `zh-CN.ts` 核心词条；菜单/登录/通用操作使用 `t()` |
| 测试 | Vitest 5：5 个测试文件 / **23 条通过**（runtime config、redirect、pagination、session mock 登录/恢复/退出、markers CRUD） |
| 浏览器冒烟 | `scripts/ui-smoke.mjs` 用 `playwright-core` + 系统 Edge headless：未登录重定向→登录→mapview→标签页打开弹窗→创建标签→旧 dataview 重定向→scaffold；**console/page errors = none**；截图 6 张存于 `vue-app/artifacts/`（忽略） |

## 2. 验证结果（2026-12-30）

| 命令 | 结果 |
|---|---|
| `npm run typecheck`（vue-tsc -b） | 退出 0 |
| `npm run test`（vitest run） | 5 文件 / 23 测试通过 |
| `npm run build`（vue-tsc -b && vite build） | 退出 0；按需 AntD 后首屏 index JS ~33.8kB gzip 13.8kB；最大懒加载页 MarkersView ~324kB（gzip 100kB）；无 >500kB chunk 警告 |
| `node scripts/ui-smoke.mjs` | 退出 0；流程通过，控制台无错误；产物 `artifacts/{login,mapview,markers,markers-dialog,markers-created,maps-scaffold}.png` |
| `npm audit --omit=dev --audit-level=high` | **M1 当时**退出 0；M2 接入 htengine3d 后其旧依赖 `axios@0.26.1` 触发 high 级安全告警，需在上线前隔离/升级评估（见 07 §5） |

> 截图由 1600×900、100% DPR 的 Edge headless 生成，仅用于检查布局/console；不是最终视觉验收。截图文件已加入 `vue-app/.gitignore`，本仓库没有 git，文件仍存在于磁盘供查看。

## 3. 关键设计决定（本里程碑）

- **开发非真实后端**：`.env.development` 默认 `VITE_USE_MOCK=true`；`.env.production` 默认 false。`public/appconfig.json` 不写 useMock，避免生产误用 mock。
- **UI 库只选 Ant Design Vue 4**；产品大屏/地图壳全部自建 CSS token，未引入 PrimeNG/BootstrapVue 第二套。AntD 按组件导入（`ConfigProvider/Input/Form/Modal/Select/message`），不 `app.use(Antd)`，削减首包约 1.2MB → 合理拆分。
- **权限键**暂时沿用旧菜单的 `Pages.*`（`Pages.Tenant.Dashboard`、`Pages.LMaps`、`Pages.LocationMarkers`、`Pages.StatisticInfos`、`Pages.LocAlarms`、`Pages.LocInspects`、`Pages.Admin`、`Pages.Administration.OrganizationUnits`）；这些是待后端确认项，不表示最终授权矩阵。
- **mock 登录无用户名白名单**：任意非空用户名 + ≥4 位密码；演示账号提示 `admin/demo1234`。这是 dev mock，不写入生产路径；生产真实认证尚未联调。
- **路由未保留 iframe 免登录**：旧 `IsIframe`、`appAutoLoginConifg` 被 schema 忽略；这是有意安全整改，若客户有 iframe 集成需单独做受限 SSO（见 05 Q9）。
- **旧 URL 先重定向**，不直接删路由；未迁移的模块用迁移说明页，防止导航 404 和“假功能”。
- **地图 2D 引擎未接入**：演示画布用 SVG + 标记点，明确写明 `Starter2d / htengine3d 适配器待接入`；没有在 mock 中假装实时定位/视频已完成。

## 4. 新增/修改文件索引

- 工程入口：`vue-app/package.json`、`vite.config.ts`、`vitest.config.ts`、`tsconfig.app.json`、`.env.*`、`public/appconfig.json`
- 核心：`vue-app/src/config/runtime.ts`、`src/api/http.ts`、`src/api/auth.ts`、`src/stores/session.ts`、`src/stores/config.ts`、`src/router/index.ts`、`src/router/guards.ts`、`src/main.ts`、`src/App.vue`
- UI：`src/layouts/ProductShell.vue`、`AuthLayout.vue`、`src/views/auth/LoginView.vue`、`src/views/map/MapWorkspaceView.vue`、`src/views/map/components/MapStagePlaceholder.vue`、`src/views/markers/MarkersView.vue`、`src/components/DataPage.vue`、`src/views/ScaffoldView.vue`、`src/views/ForbiddenView.vue`/`NotFoundView.vue`
- 样式：`src/styles/tokens.css`、`base.css`、`antd.css`
- 测试：`src/**/*.test.ts`（5 文件）；`scripts/ui-smoke.mjs`
- 归档恢复：`src/` 下 112 个文件（来自 `analysis/reference/src`）；原始 NUL 证据仍在 `analysis/inventory/zero-files.csv`

## 5. 未完成 / 下一步（按优先级）

| 优先级 | 事项 | 出口标准 |
|---|---|---|
| P0 | 连接真实后端/Swagger，验证 `api/auth.ts` 登录→Session→AbpUserConfiguration→权限；补 CORS/反向代理/配置；确认 ABP result 包裹形状、租户 cookie/culture、SignalR auth | 真实账号登录成功、菜单权限来自后端、退出/刷新/过期路径通过；写联调记录 |
| P0 | MapEngine PoC：Starter2d / htengine3d 在 Vue/Vite 中的加载（适配器或 iframe 宿主）与 dispose；真实 SignalR payload 抓包；决定视频方案 | 可显示一个真实场景/一个实时点/一条 alarmMessage；update 05 风险表 |
| P2 | 首批真实 CRUD：lMaps、visitors、statisticInfos、locAlarms、RangeSetting；抽 `MapEditor`（OL 10）、`OrgPicker`、`UploadField`、服务端分页 | 每页对接真实 API、有 loading/empty/error、分页/导入导出/权限可用 |
| P2 | 用户/组织：重构 admin-user，去掉硬编码密码/冲突编号；组织树 + marker 刷新；组织成员/角色是否保留待确认 | 权限矩阵测试 + 组织树变更后地图/标签缓存失效验证 |
| P3 | MapWorkspace 真实化：连接 ConnectionManager、alarmStore、realtimeStore；告警/访客/统计/楼层/围栏/视频 Provider；3D | 实时位置/告警/切换楼层/切页无泄漏的 E2E + 视觉回归 |
| P3 | 条件模块（历史/报表/考勤/巡检/照明/设备/工单）按产品范围开工；未确认不复制隐藏页面 | 每模块 RACI/范围签字 |
| 质量 | 补组件测试、Playwright 断言套件/CI、axe、视觉回归、i18n 全量抽取、依赖审计、真实后端契约测试 | CI 绿；无 critical/serious a11y；首屏/交互性能预算达标 |

## 6. 待确认（不阻塞当前里程碑）

1. 真实后端地址/Swagger 与 dev/prod 完整 `appconfig.json`；真实账号测试环境。
2. 主题仅 theme12？隐藏路由（设备/照明/历史/报表/巡检等）是否仍在用？
3. `menuOrder`/权限字典与 `admin-user`、标准 `users` 的最终模型。
4. MapEngine/视频/3D 是否纳入首期；iframe/SSO 客户集成方式。
5. 权限键是否继续沿用旧 `Pages.*` 字符串。

详见 `../vue-app/README.md` 与 `05-vue-rewrite-plan.md` 第 13 节。
