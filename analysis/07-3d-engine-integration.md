# 07 三维引擎接入：从原项目拷入 htengine3d 并加载场景模型

> 日期：2026-12-30  
> 目标：按用户要求先不搬太多原始功能，只把原项目的三维引擎库与地图模型资源接入 Vue 工程，实际加载出三维场景。  
> 结论：**已成功加载**。进入 `vue-app` 的 `mapview` 即自动加载原 `htengine3d 8.0.21`，返回 7 个场景（室外、主楼、一层–五层），并可在下拉中切换楼层。后续已按用户要求移除 2D 演示画布与所有红框区域，只保留三维画布、加载进度和中央控制条。

## 1. 拷贝/引入内容

### 1.1 私有引擎包（vendored）

原引擎不在公共 npm（`htengine3d@8.0.21` 在 npmjs 返回 404），来自根项目 `node_modules`，已复制到：

| Vue 工程位置 | 来源 | 大小/说明 |
|---|---|---|
| `vue-app/vendor/htengine3d` | 根 `node_modules/htengine3d` | 1.3 MB，49 文件；`dist/index.js`、`dist/engine/**`、`dist/*.d.ts`；版本 `8.0.21`，ISC |
| `vue-app/vendor/dbTool` | 根 `node_modules/dbTool` | 0.01 MB；`1.0.9`，htengine3d 的 `require('dbTool')` 依赖 |
| `vue-app/vendor/heatMapTool` | 根 `node_modules/heatMapTool` | 0.02 MB；`1.0.4`，htengine3d 依赖 |

`vue-app/package.json` 增加：

```json
"htengine3d": "file:vendor/htengine3d",
"three": "0.155.0",
"axios": "0.26.1",
"jszip": "^3.10.1"
```

`vendor/htengine3d/package.json` 的 `dbTool`/`heatMapTool` 改为 `file:../dbTool`、`file:../heatMapTool`，避免 npm 去公共 registry 找私有包。`htengine3d` 间接依赖 `three`（0.155）与 `heatMapTool`；业务代码不直接 import `three`。

### 1.2 三维地图模型资源

最终只拷贝 htengine3d 实际读取的 `resource` 资源包：

```text
vue-app/public/legacy3d/resource/        ← 来源 src/assets/resource/
  param.text                             (31,896 bytes，场景/模型配置，引擎解密后读取)
  textures/                              (8 个文件，约 14.6 MB，含 rek_7.hdr 等)
  skybox/                                (6 张立方体贴图 px/nx/py/ny/pz/nz.jpg)
  model/                                 (61 个文件，约 190.1 MB：model_xm/model_tag 等 zip 与 glb)
```

共 **76 个文件，约 204.9 MB**。引擎 `basicPath` 设为 `/legacy3d/`，实际请求路径是 `/legacy3d/resource/...`。

> 过程中曾误把 `EngineFile/src`（旧 Starter 2D/3D 的脚本与模型）复制到 `public/legacy3d/EngineFile` 约 74 MB；确认 htengine3d 不读它后已删除。**不要用旧 `EngineFile/src/param.text` 代替 `resource/param.text`**。其他项目包（`resource2`、`resource张江`、`resource一中院` 等）没有拷入，保持工程体积可控；需要换项目时替换 `public/legacy3d/resource` 即可。

### 1.3 未拷的内容（本任务明确不需要）

- 旧 `EngineFile/js/{HtEngine,location,starter,AStar,workers}.js`、旧全局 `assets/src/js/*`、字体/图标/CSS、其他 angular 业务模块；
- 原 2D `Starter2d` 引擎与 `assets/src` 的 `map`/`resources`（当前只做三维先导，2D 仍保留演示画布）；
- `resource*` 其他项目模型、`assets/ycxm` 等旧大资产。

## 2. 关键实现

### 2.1 Vite 配置（必须）

`vue-app/vite.config.ts`：

```ts
optimizeDeps: {
  include: ['htengine3d'],
}
```

原因：`htengine3d` 通过 `file:`/junction 链接进入 `node_modules`，其入口是 CommonJS（内部还有 `require('./engine/...')`、`require('dbTool')` 等）；不显式 `optimizeDeps.include` 时，Vite 不会把它当普通依赖预打包，浏览器直接执行会报：

```text
exports is not defined
```

加上后 Vite 预打包为 `node_modules/.vite/deps/htengine3d.js`（约 3.5 MB，含 three 等），动态 import 正常。

### 2.2 三维引擎适配层

`vue-app/src/legacy/engine3d/htEngine3d.ts`：

- 暴露 `getHtEngine3DStarter()`（单例 Promise + 动态 `import('htengine3d')`）；
- `createStarter({ basicPath: new URL('/legacy3d/', location.origin).href, decoderModel: { model: 0, textStream: '' } })`；
- `Instance()` → `preloadModel()`；
- `initHtEngine3D(containerId, overrides)` 包装 `initEngineContainer(...)` 为 Promise（60s 超时），默认参数沿用原 map-dataview：
  - `dev:false, interval:0.2, heatMapColors:['#FFFF00','#FFA500','#FF0000'], zoomMax:1000, monitor:1, externalModels:[location2.glb…location12.glb], personInfos:[]`
- 额外导出 `HtSceneNode`/`HtEngineStarterLike` 等最小类型，避免业务组件直接依赖混淆包内部结构。

`vue-app/src/legacy/engine3d/sceneOptions.ts`：

- `flattenEngineScenes(scenes)` 将引擎返回的嵌套场景变成 `{ id, label }` 下拉选项；保留原始 `map` 数字/字符串值用于 `switchScene({ map })`；
- 有 Vitest：`sceneOptions.test.ts`（2 条）。

### 2.3 Vue 组件

`vue-app/src/views/map/components/HtEngine3D.vue`：

- 挂载后 `requestAnimationFrame` → `initHtEngine3D(containerId)`；提供 loading/ready/error 三态；
- 监听 `sceneChange` 并 `emit('sceneChange', sceneId)`；
- 监听 `sceneId` prop，变化时调用 `starter.switchScene({ map: sceneId })`；
- `defineExpose({ resetView, switchScene })`；
- 卸载只做 `removeListener/stopRotate` 尽力清理（**htengine3d 8.0.21 无公开 dispose API**）。

`vue-app/src/views/map/MapWorkspaceView.vue` 接入：

- 进入页面自动挂载并加载 htengine3d（无需按钮/深链）；顶部保留控制条：状态点、场景下拉、复位视角；
- 2D 演示画布（`MapStagePlaceholder`）与 `workspace` 演示 store 已随界面精简删除，`HtEngine3D` 是唯一的地图视图；
- 加载成功：`三维场景就绪 · 7 个场景`；生成 7 个场景选项；默认选中 `0 室外`；自动调用一次 `switchScene`；
- 页面只保留中央控制条、三维画布、加载进度条；左右告警/统计面板、地图工具列、楼层条、访客列表、顶部页面标题/用户信息和菜单、右上角引擎 ready 小标记均已按用户界面精简要求移除。

### 2.4 实际场景

`initEngineContainer` 回调 `res.data`：

```json
[
  { "name": "室外", "map": 0, "child": [] },
  {
    "name": "主楼",
    "map": 1723869108602,
    "child": [
      { "name": "二层", "map": 1, "child": [] },
      { "name": "三层", "map": 2, "child": [] },
      { "name": "四层", "map": 3, "child": [] },
      { "name": "五层", "map": 4, "child": [] },
      { "name": "一层", "map": 5, "child": [] }
    ]
  }
]
```

注意“主楼”的 `map` 不是小整数而是 `1723869108602`；不可用数组下标或 `mapCode-1` 代替。选择“主楼 / 二层”后传给引擎的是 `{map:1}`，画面切到二层室内平面（见 `artifacts/engine3d-floor2.png`）。

### 2.5 IndexedDB 模型缓存（引擎内部自动完成）

Vue 代码没有自己写 `indexedDB` 调用；是 `htengine3d` 引入的 `dbTool` 自动创建的缓存。静态证据：`vendor/htengine3d/dist/index.js` `require('dbTool')`，`vendor/dbTool/dist/DbUtils.js` 使用 `window.indexedDB.open(...)` 并创建 `keyPath:'id'` 的对象仓库。

浏览器探针 `scripts/indexdb-probe.mjs`（Edge headless，dev origin）实测：

- 加载三维引擎**之前** `indexedDB.databases()` 为 `[]`；点击加载并等缓存完成后出现 **1 个数据库 / 1 个对象仓库**（数据库/仓库名是 dbTool 的固定 GUID 前缀 + 引擎生成的随机后缀）。
- 仓库共 5 条记录，`id` 分别为 `sw`、`ot`、`ots`、`sn`、`ve`：
  - `sw.data`：1 个 GLB — `SW_FY.glb`（Blob 4,389,708 bytes）
  - `ot.data`：16 个 GLB（首项 `camera.glb`，Blob 386,404 bytes）
  - `ots.data`：1 个 GLB — `SW_QT.glb`（Blob 20,325,996 bytes）
  - `sn.data`：5 个 GLB（首项 `SN_1F.glb`，Blob 194,264 bytes）
  - `ve.data`：数值 `1723889945344`（引擎的版本/校验标记，非模型）
  - 即实际缓存了 **23 个解压后的 `.glb` Blob**，元素结构为 `{ key: '文件名.glb', blob: Blob }`；不是把原始 `.zip` 原样存进去。
- 浏览器 `navigator.storage.estimate()`：`usage ≈ 101,964,511 bytes`，`usageDetails.indexedDB` 与总 usage 相同（约 102MB，headless 测试上下文配额约 813MB）。
- **写入是异步渐进的**：刚出现“三维场景就绪”后立刻查，部分模型的 `data` 还是空数组；等约 30 秒后再查，23 个 GLB 才全部落库。如果页面在写完前关闭，可能只留下一部分缓存。
- **复用已验证**：`scripts/indexdb-reuse-probe.mjs` 在同一浏览器上下文加载一次→reload→再次加载三维：第二次仍请求 `param.text`、`textures/rek_7.hdr`、`skybox/*.jpg`，但 **不再请求 `sw.zip/ot.zip/ots.zip/sn.zip`**（second zips = `[]`），说明模型 ZIP 下载与解压已由 IndexedDB 缓存替代。
- 作用域：按 **origin + 浏览器 profile** 隔离；`http://127.0.0.1:5173` 与 production origin 不共享。首次加载/清站点数据/隐身窗口会重新下载；普通浏览器重启通常保留，但属于浏览器可清理的存储。当前 Vue 端没有缓存版本检查、清缓存按钮或迁移逻辑，这些由引擎内的 `ve`/dbTool 自行管理。

### 2.6 加载进度条（引擎内部真实里程碑）

实现位置：`vue-app/src/views/map/components/HtEngine3D.vue`；事件适配在 `htEngine3d.ts` 的 `subscribeHtModelDownloadProgress`。

- **公开事件未触发**：原项目注册的 `THREE_APP3D.addListener('loadProgress', ...)` 在 htengine3d 8.0.21 默认路径中没有发出任何事件（实测 30s 无回调；`onLoadProgress` 等关键字还会返回“无效监听关键字”错误包）。引擎的 `CommonUtils` 确实有进度发布代码，但当前版本默认模型路径没有走它。
- **改用真实下载完成事件**：引擎内部 `htEngine.pubsub` 会依次发布 `isSwDownload / isOtsDownload / isOtDownload / isSnDownload`，载荷 `{isOk:true}`，正好对应 `resource/model/model_xm/{sw,ot,ots,sn}.zip` 四个模型包。适配层订阅这 4 个内部事件（`{group, ok}` 小接口，隔离混淆包的内部字段）；订阅失败/版本变化时不会抛错，并由超时兜底。
- **阶段映射**（本地首次加载实测）：`6% 准备三维引擎` → `16% 引擎已就绪，正在装载场景配置、贴图与天空盒` → `40% 场景已初始化，正在加载场景模型包 (0/4)` → 每完成一个模型包 +15%：`55/70/85% (1..3/4)` → `100% 三维场景加载完成` → 停留 350ms 后 `status='ready'`、发出 `ready`、进度卡片从 DOM 移除（`v-if`）。
- **UI**：居中深蓝进度卡片，包含旋转指示、阶段文案、大号百分比、带闪光的渐变进度条（`role="progressbar"` + `aria-valuenow`）、四个模型包胶囊（未完成显示 spinner，完成显示对勾）。首次加载提示会写入 IndexedDB。加载完成后整张卡片消失，仅保留引擎正常视图与顶部状态条；失败时显示错误态。若 40s 后仍有模型包事件未返回，会在日志告警后按超时完成进度并退出进度条（避免卡死）。
- **ready 语义调整**：`HtEngine3D` 现在要等 4 个模型包完成事件（或兜底超时）后才 `emit('ready')`；`MapWorkspace` 的“三维场景就绪”和场景下拉也相应延后到模型真正加载完。
- **浏览器验证**：`scripts/progress-ui-smoke.mjs` 在同一页面 60ms 间隔采样，记录到 `9ms 6% → 1142ms 16% → 5133ms 40% → 8170ms 55% → 12206ms 70% → 12558ms 85% → 14943ms 100% → 15642ms 卡片消失/三维场景就绪`；`doneChips` 依次为 `0,0,1,2,3,4`；failed requests 0、console/page errors 0。
- 截图：`vue-app/artifacts/engine3d-progress.png`（进度中）、`engine3d-ready-after-progress.png`（完成后）。
- **缓存命中修复（用户反馈 40% 卡住）**：第一版只等 `is*Download` 事件；当 IndexedDB 已有模型时引擎**不会再次下载 ZIP**，因此 4 个事件都不会发生，进度会停在 40%，直到 40 秒超时兜底。修复：`htEngine3d.ts` 新增 `inspectHtModelCache()`，扫描 IndexedDB 中 dbTool 的 `{id,data}` 记录，按当前默认资源包期望数量 `sw=1, ots=1, ot=16, sn=5` 判断每组是否完整；启动时先读一次快照，已完整的组直接标记为完成；场景初始化回调后若启动时缓存已完整，**立即从 16% 跳到 100% 并消失**；未完整的组既接受引擎下载事件，也在等待期间每 450ms 轮询 IDB 兜底。若换成其他资源包导致数量不同，下载事件仍可驱动进度（可再校准 `HT_MODEL_CACHE_EXPECTED_COUNTS`）。
- **缓存复用验证**（`scripts/progress-cache-smoke.mjs`，同上下文首次加载完成后 reload → 再加载）：`缓存 {ot:16,ots:1,sn:5,sw:1}` → 7ms `6% 准备` → 5798ms `16% 检测到本地模型缓存，正在启动三维场景… doneChips=4` → 20471ms `100% 三维场景加载完成` → 20610ms 卡片消失 / `三维场景就绪 · 7 个场景`；无 `部分模型仍在后台加载` 超时兜底（旧实现会在 57s 才由兜底结束）。截图：`engine3d-cached-ready.png`。

## 3. 排障记录（后续开发会重复遇到）

1. **`exports is not defined`**：htengine3d 是 linked/file 依赖的 CJS，Vite 没预打包。解决：`optimizeDeps.include: ['htengine3d']`；改完用 `npm run dev -- --force` 重新优化。
2. **`Cannot read properties of null (reading 'encObj')`**：引擎请求了 `/legacy3d/resource/param.text`，但资源没拷（Vite SPA fallback 返回了 index.html 200，解密失败）。解决：把原 `src/assets/resource` 拷到 `public/legacy3d/resource`。
3. **路径不是 EngineFile**：htengine3d 的 `basicPath=/legacy3d/` 会请求 `/legacy3d/resource/...`；旧 `EngineFile/src/param.text` 是旧 Starter 用的，别混。用 Playwright `response` 监听可快速看出真实请求。
4. **场景下拉改了没效果**：确认 `<HtEngine3D :scene-id="engineSceneId">` 绑定了 prop；组件 watch 到 prop 才会 `switchScene`。仅 v-model 改变父状态不会自动驱动引擎。

实际成功加载时的资源请求（节选）：`resource/param.text`、`resource/textures/rek_7.hdr`、`resource/skybox/{px,nx,py,ny,pz,nz}.jpg`、`resource/model/model_xm/{sw,ot,ots,sn}.zip`；Dev/Preview 下均无 404 / failed request。

## 4. 验证结果

| 验证 | 结果 |
|---|---|
| `npm run typecheck` | 通过 |
| `npm run test` | **6 个测试文件 / 25 条通过**（新增 `sceneOptions.test.ts` 2 条） |
| `npm run build` | 通过；新增懒加载 chunk `dist-DHt_OQsm.js` ≈ **1,736.75 kB（gzip 552.87 kB）**（htengine3d+three）；初始 `index` JS ≈ 32 kB，无 500kB+ 警告出现在首屏（引擎 chunk 会有 chunk size warning，属预期） |
| Dev（`http://127.0.0.1:5173`）`scripts/engine3d-smoke.mjs` | **通过**：状态 `三维场景就绪 · 7 个场景`；选项 7 个；选择“主楼 / 二层”后场景值 `1`；failed requests 0 / HTTP≥400 0 / errors 0 |
| Production preview（`http://127.0.0.1:4173`，临时把 `dist/appconfig.json` 的 `useMock` 设为 true 以绕过尚未接入的真实登录；之后源码配置不变） | **通过**：同样 ready 7 个场景并可切二层，failed requests 0 / HTTP≥400 0 / errors 0 |
| 浏览器截图 | `vue-app/artifacts/engine3d.png`（室外/主楼外观）、`engine3d-floor2.png`（主楼二层室内平面）；1600×900 Edge headless，SwiftShader WebGL |

## 5. 当前边界与下一步

- **已实现**：引擎包/资源已拷入、可离线本地渲染默认 3D 模型/场景、场景切换、复位视角、懒加载、错误/加载态、深链、dev/prod bundle 验证。
- **未实现（下一步）**：
  1. 将演示 store 的实时人员/告警/访客映射到引擎 `setPoints`、`updatePersonInfo`、`offline`、`showPersonLabel` 等；先抓取真实 payload 并做 normalizer；
  2. 接入 `signalr-location` / `signalr-alarmLocation` 与 ConnectionManager；
  3. 3D 围栏/标签/轨迹/热力、点击人员/模型事件与现有面板联动；
  4. 2D `Starter2d` 引擎（当前演示画布仍是 UI 骨架）与 3D 之间切换；
  5. 3D 引擎生命周期：8.0.21 没有 dispose，需验证路由离开/重进、多 Tab、重复 init 的稳定性（必要时固定常驻宿主/iframe）；
  6. 资源包 205MB 的部署策略（CDN/静态服务、压缩、缓存头；其他项目包按需替换）、许可确认；
  7. `resource` 中 zip（`model_xm/sw/ot/ots/sn.zip`）在首屏会请求/解压，可加 loading 进度并考虑服务端解包版本；
  8. 生产构建的 Axios 0.26 等依赖安全审计（`npm audit` 目前 6 个问题，含 1 high，来自引擎旧依赖；仅引擎懒加载 chunk，但上线前需安全评估/升级或隔离）。

## 6. 关键文件索引

- `vue-app/vendor/htengine3d/`、`vendor/dbTool/`、`vendor/heatMapTool/`
- `vue-app/public/legacy3d/resource/`
- `vue-app/vite.config.ts`
- `vue-app/src/legacy/engine3d/htEngine3d.ts`、`sceneOptions.ts`、`sceneOptions.test.ts`
- `vue-app/src/views/map/components/HtEngine3D.vue`
- `vue-app/src/views/map/MapWorkspaceView.vue`
- `vue-app/scripts/engine3d-smoke.mjs`
- `vue-app/scripts/indexdb-probe.mjs`、`indexdb-reuse-probe.mjs`（IndexedDB 缓存结构/复用探针）
- `vue-app/scripts/progress-ui-smoke.mjs`（进度 UI 时间线验证）
- `vue-app/scripts/progress-cache-smoke.mjs`（IndexedDB 命中后的进度回归验证）
- `vue-app/artifacts/engine3d-progress.png`、`engine3d-ready-after-progress.png`、`engine3d-cached-ready.png`
- `vue-app/artifacts/engine3d.png`、`engine3d-floor2.png`
