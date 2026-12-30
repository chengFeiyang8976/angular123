# Indoor LBS · Vue 3 迁移工程

本目录是按 `analysis/05-vue-rewrite-plan.md` 启动的新前端工程，**不修改旧 Angular 源码业务**；P0 只从归档恢复了旧仓库的 112 个 NUL 源文件以验证基线。

## 当前里程碑（M2 · P1 基座 + htengine3d 三维引擎接入）

- Vue 3 + Vite + TypeScript + Vue Router + Pinia + vue-i18n + Zod。
- 一个 UI 组件库底座：Ant Design Vue 4（按需引入 `ConfigProvider / Form / Input / Select / Modal`，不全局注册）；产品大屏组件自建。
- 产品壳 `theme12`：居中系统标题、右上时钟；顶部菜单/用户下拉及左侧页面标题已按用户要求移除；暗色设计 token 已落地。
- 登录页（真实深色主题 + 本地演示会话）、`/account/login`、会话恢复、路由守卫（登录 / 访客 / 权限 / 403）。
- 主路由：`/app/main/mapview`（**三维画布，自动加载**）、`/app/main/loc/locationMarkers`（**可操作 mock CRUD**）；
- **三维引擎已真实接入**：`htengine3d 8.0.21` 本地 vendored；进入 `/app/main/mapview` 自动懒加载引擎与模型，得到 **7 个场景**（室外、主楼、主楼 / 一层…五层），可切换楼层、复位视角；
- 其余 7 个核心页面（lMaps、访客、统计、报警、区域、admin-user、organization-units）已注册真实路由 + 权限 + 迁移说明页；
- 旧重复路由做前端重定向：`dataview/mapLocation/deviceview/dashboard/realtimelocation → mapview`，`ipCameras → lMaps?tab=cameras`，`alarmHistories → locAlarms?tab=history`。
- 运行时配置通过 `/appconfig.json` 加载，Zod 校验；**不接受旧 `IsIframe` 免登录 / `appAutoLoginConifg` 硬编码自动登录**。

> MapWorkspace **只保留三维画布**（进入即加载），页面仅保留中央引擎状态/场景/复位控制条；2D 演示画布、左右面板、地图工具条、楼层条、访客列表及顶部菜单/用户信息均已移除。实时定位点、报警、视频等业务数据仍未接入，尚未接真实 SignalR 与 WSAvcPlayer。MapEngine / Realtime 架构设计见 `../analysis/05-vue-rewrite-plan.md` 第 6 节。

## 快速开始

```powershell
cd vue-app
npm install
npm run dev
```

打开 `http://127.0.0.1:5173/`。开发环境 `.env.development` 默认 `VITE_USE_MOCK=true`：

- 登录页已预填演示账号 `admin / demo1234`（任意非空用户名 + ≥4 位密码也能登录本地演示会话）。
- 会话保存在 `sessionStorage`；刷新页面保持登录，退出会清理。
- **仅供本地演示/验收**；生产构建 `.env.production` 默认 `VITE_USE_MOCK=false`，必须配置真实后端。

## 配置

| 位置 | 说明 |
|---|---|
| `public/appconfig.json` | 运行时配置（标题、版本、各服务 base URL、feature flags）；部署可替换，无需改构建 |
| `.env.development` | `VITE_USE_MOCK=true`、配置地址 `/appconfig.json` |
| `.env.production` | `VITE_USE_MOCK=false`、配置地址 `/appconfig.json` |
| `.env.example` | 环境变量说明 |

`appconfig.json` 新字段：`schemaVersion,title,version,locale,appBaseUrl,remoteServiceBaseUrl,lightServiceBaseUrl,videoServiceBaseUrl,hkCameraUrl,modelServiceBaseUrl,requestTimeoutMs,features`。同时兼容旧 `appconfig.json` 的 `HKCameraUrl / Is3DDisplay / IsOpenHeatRate / IsOpenSeasonSetting / IsOpenControlAuthority` 等布尔字段（`IsIframe` 与 `appAutoLoginConifg` 会被忽略）。

生产接入时：

- `remoteServiceBaseUrl`、`lightServiceBaseUrl`、`videoServiceBaseUrl` 配成网关/服务地址（空字符串代表同源）。
- 若服务端 CORS 不允许跨域，用反向代理把 `/api`、`/AbpUserConfiguration/GetAll` 等转发到后端，同时保留 `/appconfig.json` 由前端站点提供。
- `useMock` 严禁为 true 上线；真实认证目前只实现了 Bearer + `Abp.TenantId`/`.AspNetCore.Culture` + ABP `result` 解包的基础适配，**尚未在真实后端联调**。

## 脚本

```powershell
npm run dev         # Vite 开发服务 127.0.0.1:5173
npm run typecheck   # vue-tsc -b
npm run test        # vitest run（6 个测试文件 / 25 条）
npm run build       # vue-tsc -b && vite build
npm run preview     # 预览 dist
node scripts/ui-smoke.mjs  # Edge headless 冒烟 + 截图（需 dev server 已启动）
node scripts/engine3d-smoke.mjs  # htengine3d 加载/场景切换冒烟（需 dev server；可设 APP_URL 指向 preview）
node scripts/progress-ui-smoke.mjs  # 验证进度条实时推进、加载完成后消失
node scripts/progress-cache-smoke.mjs  # 验证 IndexedDB 缓存命中后不再卡 40%、直接完成
node scripts/layout-cleanup-smoke.mjs  # 验证收缩按钮/访客列表/顶部下拉已移除
```

`scripts/ui-smoke.mjs` 使用 `playwright-core` + 系统 Edge（`C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe`），截图输出到 `artifacts/`（已在 `.gitignore`）。

## 目录

```text
vue-app/
  public/appconfig.json / brand/ / favicon.svg
  public/legacy3d/resource/     # 从原项目 assets/resource 拷贝的 3D 资源包（~205MB，param/textures/skybox/model）
  vendor/                       # 私有引擎包：htengine3d / dbTool / heatMapTool
  src/
    api/          http.ts, auth.ts
    auth/token.ts
    config/       runtime.ts, menu.ts, scaffolds.ts
    i18n/         zh-CN.ts, index.ts
    layouts/      ProductShell.vue, AuthLayout.vue
    legacy/engine3d/  htEngine3d.ts, sceneOptions.ts（+ test）
    stores/       config/session/ui/markers
    router/       index.ts, guards.ts, route-meta.d.ts
    views/        auth/LoginView, map/MapWorkspaceView, map/components/HtEngine3D.vue,
                  markers/MarkersView, ScaffoldView, ForbiddenView, NotFoundView
    components/   DataPage.vue
    styles/       tokens.css, base.css, antd.css
    utils/        redirect.ts, pagination.ts (+ tests)
    tests/        setup.ts
  scripts/ui-smoke.mjs
  scripts/engine3d-smoke.mjs, progress-ui-smoke.mjs, progress-cache-smoke.mjs, layout-cleanup-smoke.mjs, indexdb-probe.mjs, indexdb-reuse-probe.mjs
```

### 设计 token

`src/styles/tokens.css` 是唯一原始值来源：`#000F2A` 画布、`#00B3FF/#17c6e4` 强调、半透明深蓝面板、1px 青蓝描边、20px 胶囊、`Microsoft YaHei / Noto Sans SC / PingFang SC` 中文栈、`--header-height: 76px`、`--rail-width: clamp(340px, 29vw, 420px)`。不要再往业务组件里写裸 hex。

## 三维引擎接入（M2）

- **引擎包**：`vendor/htengine3d/`（`8.0.21`，原私有包，含 `dist/engine` 与类型）；`dbTool@1.0.9`、`heatMapTool@1.0.4` 同为 vendored 包；`three@0.155.0`、`axios@0.26.1`、`jszip` 为公共依赖。`package.json` 用 `file:vendor/...` 引用。
- **资源位置**：`public/legacy3d/resource/` 从 `src/assets/resource/` 整体拷贝（76 个文件，约 205 MB）；子目录 `param.text`、`textures/`、`skybox/`、`model/` 是 htengine3d 读取 `basicPath=/legacy3d/` 时实际访问的目录。引擎请求的是 `/legacy3d/resource/param.text`，**不是**旧 `EngineFile/src/param.text`。原始 `src/` 未动。
- **加载方式**：进入 `/app/main/mapview` 时 `src/legacy/engine3d/htEngine3d.ts` 动态 `import('htengine3d')` → `Htengine3dStarter.createStarter({basicPath, decoderModel})` → `Instance()` → `preloadModel()` → `initEngineContainer(...)`；60 秒超时保护。`HtEngine3D.vue` 负责 loading/ready/error 展示、`sceneChange` 监听、场景切换、`resetView()` 暴露。
- **实际返回的场景**：`室外 (0)`、`主楼 (1723869108602)`，主楼子场景 `二层(1)、三层(2)、四层(3)、五层(4)、一层(5)`；`sceneOptions.ts` 扁平化为中文下拉选项（单测覆盖）。
- **Vite 关键配置**：`optimizeDeps.include: ['htengine3d']`。`htengine3d` 是 junction/file 依赖的 CommonJS，若不预打包，浏览器会报 `exports is not defined`；如缺了 `public/legacy3d/resource/` 下的文件，Vite 可能把 SPA fallback 的 index.html 当作 param.text 返回，从而报 `Cannot read properties of null (reading 'encObj')`。
- **已验证**：Edge headless dev 与 production preview 下都返回“三维场景就绪 · 7 个场景”，选择“主楼 / 二层”可切到室内平面，HTTP≥400=0 / failed requests=0 / console/page errors=0；截图见 `artifacts/engine3d.png`、`artifacts/engine3d-floor2.png`。
- **加载进度条**：加载期间显示阶段进度卡片（百分比、当前阶段、进度条、SW/OTS/OT/SN 四个模型包标记）；冷加载由引擎内部真实的下载完成事件推进（6%→16%→40%→每个模型包 +15%→100%），加载完成后卡片自动消失、才触发 ready；40 秒超时兜底。**缓存命中时**会读取 IndexedDB 的 `sw/ot/ots/sn` 模型数据，已完整的组直接标记完成，场景初始化回调后立即 100% 并消失，不再等待不会触发的下载事件；等待期间也会每 450ms 轮询 IDB 兜底。截图见 `artifacts/engine3d-progress.png`、`engine3d-ready-after-progress.png`。
- **IndexedDB 模型缓存（引擎自动）**：`htengine3d` 内置 `dbTool` 在首次加载时把 4 个 ZIP 中的 23 个 `.glb` 解压为 Blob 存入 IndexedDB（本次实测约 102MB；含 `sw/ot/ots/sn` 四组模型与 `ve` 版本标记）。Vue 端没有手写 IndexedDB 缓存。二次 reload 后不再请求这 4 个模型 ZIP（只重新请求 param/textures/skybox）。写入是异步渐进的，首次加载/清站点数据/新 origin 会重新填充。可用 `node scripts/indexdb-probe.mjs`、`node scripts/indexdb-reuse-probe.mjs` 验证，详见 `../analysis/07-3d-engine-integration.md` §2.5。
- **界面精简（2026-12-30，按用户红框最终版）**：已移除左右侧栏的收缩折叠、底部访客列表、左上主菜单/页标题、右上用户下拉/头像用户名、**左右整列告警与人员/视频/区域面板、右侧地图工具列、底部楼层切换条**。顶部只保留居中的系统标题与右上时钟；地图只保留中央的引擎状态/场景切换/复位/演示切换控制条，以及三维画布、加载进度和 IndexedDB 缓存。`layout-cleanup-smoke.mjs` 验证 `railToggles=0, visitorDock=0, dropdowns=0, mapRails=0, mapTools=0, floorBar=0, mapBottom=0, pageTitle=0, userName=0`；截图见 `artifacts/mapview-cleanup.png`、`artifacts/engine3d-cleanup.png`。
- **未做**：真人员点 / 离线 / 围栏 / 标签 / 轨迹 / 热力等业务点位调用；资源包只拷了默认 `resource`（其他项目 `resource张江/一中院/2/3/4` 未拷，替换 `public/legacy3d/resource` 即可切换）；引擎为单例且 8.0.21 无 dispose API；2D Starter2d 与 mock workspace store 已随演示画布移除。

## 已知限制 / 下一步

1. **三维引擎已接入，但业务实时层未接入**：htengine3d 场景加载/切换已验证；实时人员/告警/视频联动、SignalR ConnectionManager、WSAvcPlayer 仍是下一阶段（P3）工作。引擎无 dispose，路由离开/重进 3D 的实例复用策略需继续验证。
2. **只完成一个真实 CRUD 示例**：MarkersView 为 mock CRUD；其余页面是带权限的迁移说明页。不要把这个里程碑当作可生产替换。
3. **真实认证未联调**：`api/auth.ts` 已写真实登录/会话/权限读取路径，但 2FA、租户切换、Cookie 兼容、ABP 配置解包需后端联调验证；没有微信/支付/多租户。
4. **i18n 只覆盖核心壳/登录/通用词条**；业务中文仍需逐页抽取。
5. **测试基线**：6 个测试文件 / 25 条单测覆盖 config/redirect/pagination/session/markers/sceneOptions；尚无组件测试与 Playwright 断言套件（当前 smoke 是脚本，只验证关键路径无 console error）。无远端 CI。
6. **真实后端 Swagger 未生成**：API 目录仍以 `analysis/inventory/api-*.csv` 为清单；P2 开始前请用真实 Swagger 重新生成/校对类型。
7. **可访问性**：登录、菜单、弹窗、地图按钮已有 label/aria，但尚未跑 axe/键盘全链路回归。
8. 旧 Angular 仓库的原有 112 处 NUL 文件已通过 `analysis/reference/src` 恢复（`tslint.json` 未动）；旧构建已用 `NODE_OPTIONS=--openssl-legacy-provider` 验证通过（Node 26），详情见 `../analysis/06-implementation-milestone-1.md`。
9. **安全审计**：M1 时生产依赖 `npm audit --omit=dev` 为 0；接入 htengine3d 后其固定依赖 `axios@0.26.1` 出现 high 级安全告警（旧引擎 API 导致，当前仅懒加载 chunk 使用）。上线前必须确认引擎的 axios 使用面，评估替换/升级或隔离；不要把该依赖直接暴露到其他业务请求层。详见 `../analysis/07-3d-engine-integration.md` §5。

详见：

- [`../analysis/README.md`](../analysis/README.md) — 总报告
- [`../analysis/05-vue-rewrite-plan.md`](../analysis/05-vue-rewrite-plan.md) — 重写方案
- [`../analysis/06-implementation-milestone-1.md`](../analysis/06-implementation-milestone-1.md) — 本次实施记录、验证结果与下一步
- [`../analysis/07-3d-engine-integration.md`](../analysis/07-3d-engine-integration.md) — 三维引擎接入记录、资源清单、排障与后续
