# 地图与数据大屏模块静态分析报告

> 范围：`src/app/main/map-location`（含 `elec-model`、`data-view.component.*`）、`src/app/main/map-dataview`（含 `elec-model`）、`src/app/main/device-dataview`、`src/app/main/realtime-location`、`src/app/main/dashboard`；同时检查了路由、`theme12-layout`、`AppConsts`、`AppComponentBase`、SignalRHelper、service-proxies、地图相关的 light/home/monitor 服务与 DTO。
> 本报告只做静态阅读，未修改任何 `src` 文件；唯一写入为本文件。
> 结论只基于仓库可见源码；后端实际返回值、真实环境 appconfig、私有引擎内部实现、服务端权限/主题配置属于「无法从仓库验证」的内容（见 §15）。

---

## 0. 证据基础与可验证边界

### 0.1 工作区 NUL 文件与参考副本

- 原工作区 `src` 中大量文件被全 NUL 覆盖（按 lead 最新统一口径，共 **112 个全 NUL 文件**，包含 assets 与配置）。这些文件的**原路径仍在工作区**，但没有可读内容。
- 本次分析从 `analysis/reference/src/` 的恢复副本读取此前不可读的核心依赖，恢复副本与原工作区非-零源码逐文件哈希一致（lead 提供）。报告用以下约定区分证据来源：
  - `src/app/...`、`src/assets/...`：直接读工作区可读文件。
  - `REF:shared/...`、`REF:app/...`：读 `analysis/reference/src/...` 的恢复副本；对应工作区同名文件在原工作区为 NUL（例如 `src/shared/AppConsts.ts`、`src/shared/service-proxies/service-proxies.ts`）。
  - `node_modules/...`：依赖包，属于仓库内文件。
- 因此，**本报告不再把 AppConsts / AppComponentBase / service-proxies / SignalRHelper / utils 等记为“不可验证”**；只有运行时/后端/私有引擎内部等仍不可验证（§15）。
- 恢复副本同样提供了 `analysis/reference/src/assets/appconfig.json`、`appconfig.production.json` 与 `environment*.ts`；这对判断 2D/3D 默认行为很关键（§0.2）。

### 0.2 核心配置：开发环境与生产环境的显著差异

`AppPreBootstrap.getApplicationConfig()` 从 `assets/<environment.appConfig>` 读取 JSON，然后逐项赋给 `AppConsts`（`REF:AppPreBootstrap.ts:46-99`，字段赋值 `:55-89`）。`environment.ts` 用 `appconfig.json`，`environment.prod.ts` 用 `appconfig.production.json`（`REF:environments/environment.ts:6-11`、`REF:environments/environment.prod.ts:3-8`）。

| AppConsts 字段 | 开发 `appconfig.json` | 生产 `appconfig.production.json` | 代码缺省/实际效果 |
|---|---|---|---|
| `remoteServiceBaseUrl` / `appBaseUrl` | `http://192.168.31.62:22742` / `:4200` | `http://39.96.18.209:8887` / `:8888` | 由环境决定 |
| `lightServiceBaseUrl` | `http://192.168.31.61:22741` | `http://39.96.18.209:8897` | 由环境决定 |
| `modelServiceBaseUrl` | `http://39.96.18.209:9999/tileset.json` | 同左 | **本模块没有代码引用它**；3D 模型 URL 由 htengine3d/私有引擎内部决定，无法核实是否使用 |
| `Is3DDisplay` | `true` | 缺失 | `== true` 才用 3D；缺失→false，走 2D |
| `IsOpenControlAuthority` | `true` | 缺失 | false→全部灯控被拒 |
| `IsIframe` | `true` | 缺失 | false→正常登录 + 权限守卫；开发配置则绕过登录守卫（`REF:app/shared/common/auth/auth-route-guard.ts:24-31`） |
| `PermissionView` | `false` | 缺失 | false |
| `IsOpenHeatRate` / `IsOpenDebug` | `true` / `false` | 缺失 | false/false |
| `turnDistance` | `3000` | 缺失 | map-location 缺省 `-1`（关闭转头） |
| `cycleInterval` | `200` | 缺失 | 组件默认 600；map-dataview 读到缺失会把 `AppConsts.cycleInterval` 置 100 |
| `IsUseCameraCode` / `IsHKCamera` | `false` / `true` | 缺失 | false/false，视频走本地 WSAvcPlayer 而不是 iframe |
| `HKCameraUrl` | `http://137.41.61.183:8889/cn/` | 缺失 | 代码硬编码 demo 默认同 URL（`map-dataview.component.ts:362` 等） |
| `peopleModelScale` | `3` | 缺失 | 默认 2 |
| `generalDrawing` | `室外` | 缺失 | 默认 `室外` |
| `ConvertPosition` | `true` | 缺失 | false→不把分图坐标转总图 |
| `IsJumpVideoAnalysisSystem` | `false` | 缺失 | false |
| `IsShowFaceRecognition` | `false` | 缺失 | false→data-view 走 `!FaceRecognition` 的超员统计分支 |
| `VideoServiceBaseUrl` | `192.168.31.61:10006` | 缺失 | `initVideoServer1()` 生成 `ws://undefined`；WSAvcPlayer 连接失败（视频不可用） |
| `heightScale` | `0\|1200\|0\|12` | 缺失 | 默认 `0\|256\|-2.1\|1.01` |
| `SimulateLocation` | `000000000417\|971\|1139\|1577\|1123\|0` | 缺失 | 默认 `000000000412\|971\|1139\|1577\|1123\|0` |
| `linkList` | 张江法庭/院本部两个 URL | 缺失 | 代码内同名默认值 |

证据：`REF:assets/appconfig.json:2-31`、`REF:assets/appconfig.production.json:1-44`、`src/shared/AppConsts.ts:16-39` 字段声明（工作区 NUL，`REF:shared/AppConsts.ts:16-39` 可读）。
**重写风险**：同一构建产物换 `appconfig.*.json` 后 3D/热力/控制权限/坐标转换/视频将整批从“开启”变“关闭”。Vue 版应将配置集中、带类型和默认值，并在启动时校验/显式报错，不能依赖 `== undefined` 分支。

### 0.3 若干实现层面的全局问题（后续章节会反复引用）

- 很多判断写成了比较而非赋值：`AppConsts.Is3DDisplay == undefined;`（没有 `=`，`map-dataview.component.ts:1231-1234`、`map-location.component.ts:1021-1028`、`data-view.component.ts:998-1004` 等）。结果仍是 undefined→false，但意图（补默认值）没有实现。
- 组件用 `let thisComponent = this` 捕获到函数作用域；`ngOnInit` 中先使用后声明（例如 `map-dataview.component.ts:1219-1224` 使用 `thisComponent`，声明在 `:1315`）。因为回调异步执行才没在初始化时崩，但阅读和重构都危险。
- 大量 `setInterval` / `setTimeout` 不保存句柄，`ngOnDestroy` 只清理了少数命名定时器，导致视图销毁后继续轮询/操作 DOM（§9.4）。
- 组件依赖大量 `document.getElementById`、`document.addEventListener`、直接改 DOM class/style，未在 ngAfterViewInit 判断元素存在；部分模板已删但 TS 仍调用，运行时会空引用（§3.4、§5.9、§6.4）。
- `abp.event.on`、`router.events.subscribe`、引擎 `addListener` 注册后基本不注销；ABP 事件总线是全局的，切页/重进会累积旧组件回调。

---

## 1. 路由、布局与组件总览

### 1.1 路由

`MainRoutingModule` 把以下组件挂在 `/app/main` 下（`src/app/main/main-routing.module.ts:58-88`）：

| 路由 | 组件 | 文件 | 备注 |
|---|---|---|---|
| `/app/main/mapLocation` | `MapLocationComponent` | `map-location/map-location.component.ts` | 旧版 2D/3D 地图 + 灯控页 |
| `/app/main/dataview` | `DataViewComponent` | `map-location/data-view.component.ts` | 更早版本的数据地图页，仍在路由 |
| `/app/main/mapview` | `MapDataViewComponent` | `map-dataview/map-dataview.component.ts` | 当前最完整的地图页（2D/3D + 告警/视频/访客） |
| `/app/main/deviceview` | `deviceDataViewComponent`（类名小写 d） | `device-dataview/device-dataview.component.ts` | 设备卡片/工单页，**不渲染地图** |
| `/app/main/realtimelocation` | `RealtimeLocationComponent` | `realtime-location/realtime-location.component.ts` | 唯一实际使用 OpenLayers 的页面 |
| `/app/main/dashboard` | `DashboardComponent` | `dashboard/dashboard.component.ts` | 旧 ABP 仪表盘壳 |
| `/app/main/loc/*` | loc 等页面 | 不在本报告范围 | 地图页跳转目标：`loc/history`、`loc/equipment`、`loc/locAlarms` 等 |

- `dataview` / `mapview` / `deviceview` 的 route data 有 `keep: true`（`main-routing.module.ts:79-81`），但全 `src` 检索不到 `RouteReuseStrategy` 或读取 `keep` 的代码（无匹配），`keep` 实际无效。
- 所有 route 的 `permission` 都被置为空字符串（`main-routing.module.ts:58-88`）。父路由 `/app` 的 `AppRouteGuard` 仍会做会话/安装/Iframe 判断（`src/app/app-routing.module.ts:11-26`；`REF:app/shared/common/auth/auth-route-guard.ts:18-65`）；`data.permission` 为空时直接放行（`:43-45`）。
- 守卫的 `selectBestRoute()` 在用户不存在时返回 `/account/login`，有用户则无条件返回 `/app/main/dataview`（`REF:app/shared/common/auth/auth-route-guard.ts:67-73`），后面的权限分支是死代码；因此登录后的默认页就是 **data-view（旧版）**，不是 map-dataview。
- `app-routing` 的空路径重定向 `/dashboard` 位于 `/app` 子路由（`src/app/app-routing.module.ts:16-21`），与 `/app/main/dashboard` 不同层级。

### 1.2 主题布局依赖

- `AppComponent` 按 `theme` 值渲染 `default-layout` … `theme12-layout`（`src/app/app.component.html:2-13`）；`theme` 来自 `abp.setting.get('App.UiManagement.Theme')`（`src/app/app.component.ts:52` 附近，见 `:48-55`）。**仓库不能证明目标租户实际使用 theme12**。
- `theme12-layout`（唯一与地图强耦合的布局，见 §10.3）的 HTML 为顶部绝对定位 header + `.index_center.w1360` 内的 `<router-outlet>`（`src/app/shared/layout/themes/theme12/theme12-layout.component.html:1-75`）。
- `.w1360 { min-width: 1360px; margin: auto; }`（`src/app/shared/layout/layout.less:147-150`）；`.index_center { background:#000F2A; height:100% }`（`:326-336`）。header 绝对定位、line-height 73px（`src/app/shared/layout/themes/theme12/theme12-layout.component.less:14-30`）；地图模板用 `margin-top:60px` 把左右面板推到 header 下方（`map-dataview.component.html:21`；`data-view.component.html:22`；map-location 无这层，其面板从 `top:0` 开始，源码中可见未对齐）。
- **响应式**：4 个地图 SCSS 中 `@media` 数量均为 0（逐文件统计）；固定 440px 侧栏、352/400px 内容、`calc(100vh - 2px)` 等，属于桌面大屏固定布局。theme12 的 `min-width:1360px` 已说明小屏会出现横向挤压，而 `.home_main { overflow:hidden }`（`map-dataview.component.scss:19-26`）会裁切。device 中央表宽 1030px + 左440px + 右440px，设计宽度约 1920px（`device-dataview.component.scss:2032-2040`）。
- 地图页的 `highDefinition` 放大模式从未被设为 true（`map-dataview.component.ts:1269` 仅设 false；device 中也没有赋值）。且模板把 `highDefinition` 加在 `.home_main` 同一元素上（`map-dataview.component.html:1`），而 SCSS 写成 `.highDefinition .home_main` 后代选择器（`map-dataview.component.scss:2532-2538`），即使启用也匹配不到。**高分辨率模式是死功能**。

---

## 2. 地图视觉与技术栈（2D/3D、OL、引擎、坐标、图层、工具）

### 2.1 真实渲染链：不是 OpenLayers，而是自有 Map 引擎

| 页面 | 2D 引擎 | 3D 引擎 | 备注 |
|---|---|---|---|
| map-location | `Starter2d`（`src/assets/src/js/start.js`，import `map-location.component.ts:85`） | `Starter`（`src/assets/EngineFile/js/starter.js`，`:83`） | 三选一按 `AppConsts.Is3DDisplay`（`:1025-1030`、`:1103-1115`）；引擎挂在 `#container`（模板 `map-location.component.html:18`） |
| data-view | `Starter2d`（`data-view.component.ts:65`） | 旧 `Starter`（`:62`） | 3D 用 `load3dModels()`（`:1538-1738`），非 htengine3d |
| map-dataview | `Starter2d`（`map-dataview.component.ts:68`） | **htengine3d 8.0.21**（`:91`、`:2105-2407`） | `newload3dModels()` 为实际路径；旧 `load3dModels()`（`:2408-2667`）仍保留但未被调用 |
| device-dataview | 无（模板没有 `#container` 地图 DOM） | 无 | TS 里保留了整段地图代码，但 `ngOnInit`/`ngAfterViewInit` 不初始化引擎（`:599-823`、`:963-966`） |
| realtime-location | ngx-openlayers `aol-map`（模板 `:39-50`） | 无 | `AngularOpenlayersModule` 在 `main.module.ts:94,216` 导入 |
| dashboard | 无（只残留 `Projection` 对象） | 无 | `dashboard.component.ts:325-330` 未用于任何模板 |

- 导入的两个 `Starter2d`/`Starter` 均为 `src/assets` 下的**单行混淆 JS**（`src/assets/src/js/start.js:1`、`src/assets/EngineFile/js/starter.js:1`，另有 `start1.js/main.js/mainCore*.js/menuTree.js/org.js` 也为混淆版）。只能根据调用面推断 API；内部坐标系、渲染实现、是否用 three.js 无法静态确认。
- `htengine3d` 自身依赖 `three ^0.155.0`、`heatMapTool`（`node_modules/htengine3d/package.json:28-35`，版本 `:50`）；仓库的 `package.json:51` 声明 `htengine3d ^8.0.21`。**因此 map-dataview 的新 3D 路径间接基于 three.js**，但 scoped TS 中没有直接 `import three`；`map-location`/`data-view` 的旧 3D `Starter` 是否基于 three 不可证实。
- `package.json` 同时有 `ol ^6.1.1`（`:70`）、`ngx-openlayers ^0.8.22`（`:66`）、`ngx-echarts ^4.2.2`（`:65`）、`chaikin-smooth ^1.0.4`（`:46`）、`@aspnet/signalr ^1.1.4`（`:27`），项目框架为 Angular 8.0.0（`:17-26`）。

### 2.2 OpenLayers 在四个地图组件中基本是“残留/死代码”

- 在 `map-location`、`data-view`、`map-dataview` 的 TS 中**找不到 `new Map(...)`、`new ImageLayer(...)` 或 `this.map = ...` 赋值**；只有：
  - `map-location` 在字段中构造了 `ImageLayer` 类型变量（未实例化）、`VectorSource`/`VectorLayer`（`:295-379`），以及 `Select`（`:374-379`）；`mapNodeSelect()` 里却调用 `self.layer.setSource(source)` 和 `self.map.setView(new View(...))`（`:3680-3698`）。`layer` 和 `map` 从未初始化；`selectMaps()`→`mapNodeSelect()` 仅在 `jianKong()`（`:677-738`）这条路上会被调用（SOS 严控）。
  - map-dataview/data-view 的 `mapNodeSelect/selectMaps/getMapByCode/getMapByMapId/initMapSelect` 在模板中没有任何调用（全文件只出现定义），所以 OL 分支不可达。
  - `#mapDiv` 与 `#container` 是同一个 div（`map-dataview.component.html:14` 等）；真正吃它的是引擎的 `initEngineContainer({container:'container'})`（`map-dataview.component.ts:2014-2017`、`:2191-2210`）。
- OpenLayers 在范围内真正**被初始化并渲染**的只有 `realtime-location`：
  - `<aol-map [height]="'700px'" (onDblClick)="dbClick($event)">`，包含 default interaction/controls、fullscreen、`aol-view`（自定义 projection、zoom 2、center [512,484]），以及每个 `currentLayer` 一个 `aol-layer-image`/`aol-source-imagestatic`（`realtime-location.component.html:39-50`）。
- OL 的 `Select(pointerMove)` 在 map-location 没有 `addInteraction`；`Overlay` 弹框 `#popup`/`#tooltip-view` 没有任何 `new Overlay` 或填充内容的代码（`map-location.component.ts:1710-1776` 的 `htmlMarkerInfo`/`htmlDefaultMakerInfo` 用 `overlay.setPosition` 但 overlay 从未构造），仅 `closePop()` 隐藏 DOM。**OL 弹框、Select、地图切换、图片底图加载这一整套当前都是非可达/未完成代码**。

### 2.3 引擎初始化、模型与资源

- **Starter2d（2D）**：
  - map-location：`initEngineContainer({container:'container', basicPath:'../../../assets/src/', threshold:50}, cb)`（`:1448-1457`）；data-view 相同（`:1489-1497`）；map-dataview 相同（`:2010-2018`）。
  - 回调 `res[]` 的字段被读取为 `{mapnum, name}`（map-location `:1462-1474`；map-dataview `:2035-2049`），生成 `aTile_list`（id/label/show/code）与 `my_model_px_switch`。
  - 2D 点位通过 `SetPoint({map,mac,position:{x,y},type})`、`setModelOnScene/delModelOnScene`（灯）、`setPersonInfo`/`updatePersonInfoById`（人员/灯信息）、`ChangeSceneto({map})` 操作（map-location `:1889-1900`、`:4200-4250`、`:4709-4722`；map-dataview `:3138-3147`）。
  - 2D 没有 XYZ 瓦片、没有 cluster/heatmap/WebGL 点图层；只有固定场景 + 模型 + 标签。地图底图由 `basicPath` 的引擎资源自行加载，**不读取 `LMaps.filePath`**（`getMapList` 只被用来建图层树/localStorage，见 §2.4）。
- **旧 Starter（3D）**：
  - map-location：`initEngineContainer({container:'container', basicPath:'../../../assets/EngineFile/src/', setInterpolationInterval:600000, cycle:1100, turnDistance:3, dev:IsOpenDebug}, cb)`（`:1504-1517`）；data-view 相同但 cycle 用 `this.cycleInterval`、并调用 `interpolationPoints`（`:1543-1556`）；map-location 也调用 `interpolationPoints`（`:1525-1527`）。
  - 回调 `res[]` 字段 `{mapnum, cn_name, isFirst, child[]}`（map-location `:1536-1580`）。
  - 3D 点位 `THREE_APP3D.setPoints({id,type,points:[{x,y}],height,map,connect})`；`offline({id})`、`setPersonInfo`、`UpdatePersonInfoById`、`showPersonLabel/cancelPersonLabel`、`showBuildLabel`、`monitorTo/cancelMonitorTo`、`DrowFence/openFence/closeFence/cancelFence`、`previousLevel/reSet/resetView/applyRotate/stopRotate` 等（见 map-location `:1504-1678`、`dealMarkerLocation3D` `:2008-2136`；调用点极多）。
  - map-location 的 3D 位置还会丢给 Web Worker `../../../assets/EngineFile/js/workers.js`，Worker 回传后 `setPoints(event.data)`（`:2043-2068`）；对应 `createWorker(f)` 动态创建 Blob Worker 的方法（`:2001-2006`）在范围内无调用。map-dataview 在 3D 内直接做 A* 解码与修正（§2.6）。
- **htengine3d（map-dataview 新 3D）**：
  - `Htengine3dStarter.createStarter({basicPath:'../../../assets/', decoderModel:{model:0,textStream:''}})` → `Htengine3dStarter.Instance()` → `preloadModel()` → `initEngineContainer(initParam, cb)`（`:2114-2210`）。
  - `initParam`：`container:'container'`、`dev:IsOpenDebug`、`interval:cycleInterval/1000`、`heatMapColors:['#FFFF00','#FFA500','#FF0000']`、`zoomMax:1000`、`monitor:1`、`externalModels`：`location2.glb`…`location6.glb`、`location12.glb`、`camera.glb`（type `location7`，scale 0.3）以及 `personInfos`（`:2191-2208`）。模型路径是相对 basicPath 的 `assets/`（`:2199-2206`）。
  - 回调 `res.data[]` 字段被读取为 `{map,name,child[{map,name}]}`（`:2215-2248`）；默认 `currentSelectedModel='SW'`、`currentSelectedModelName='室外'`（`:254,672`）。
  - `modelTitleList=[0,1723869108602,5,1,2,3,4]`、`heightScale='0|256|-2.1|1.01'`、`peopleModelScale=2` 做为初始值（`:387-406`），但实际值会被 AppConsts 覆盖（§0.2）。
  - 事件面：`sceneChange`、`onClickPerson`、`onClickModel`、`loadProgress`、`onLabelLoaded`、`sceneState`、`heatMapClick` 均注册了 `addListener`（`:2292-2405`），其中大部分只 `console.log`；`onClickPerson` 打开附近四路视频（`code==0`），`onClickModel` 打开 1-4 号视频弹窗并校验重复。
- 3D 底图/瓦片：没有发现 Cesium/3D Tiles 引用；`AppConsts.modelServiceBaseUrl`（指向 `tileset.json`）在本范围无读取。htengine3d 通过 basicPath 和 externalModels 加载 glb/内部场景；旧 Starter 通过 `basicPath:'../../../assets/EngineFile/src/'` 加载资源。**具体 glb/tileset 目录结构与是否全部存在无法由本仓库验证**。
- `mapConfig`：`model_tiles=[]`、`model_px_switch=[]` 是**空数组常量**（`REF:app/shared/dict/mapConfig.ts:50-58`，工作区 `src/app/shared/dict/mapConfig.ts` 对应位置同）；`model_tiles1` 是另一组 16 项静态楼层（`:59-77`），只被 theme12 用。组件实际地图列表是把引擎回调 `push` 进 `model_tiles` 得到的（例如 map-location `aTile_list=model_tiles`，`:168`，init 时 `push`）。这意味着：
  - `aTile_list` 与 `model_tiles` **共享同一个模块级数组**；多次实例化/切页/引擎重载会把条目重复累积（map-dataview 的 `newload3dModels` 会先把本地 `aTile_list=[]`/`my_model_px_switch` 设为新数组（`:2110-2112`），但 2D `initModelTwo` 不重置；map-location 也不重置）。
  - `my_model_px_switch` 在不同组件之间共享 `model_px_switch`，同一页面多次 init 会重复 push（map-dataview `:2035-2053`、`:2215-2247`、map-location `:1476-1479`、`:1538-1579`）。
  - 这与 `mapConfig.ts` 文件头的 `ModelMapping`（业务模型 code 与地图 maps 对应）完全脱节，`ModelMapping` 在 scoped 文件里没有被使用。

### 2.4 坐标系统、投影与坐标转换

- **图像像素坐标系**：OL 的 `Projection({code:'xkcd-image', units:'pixels', extent:[0,0,width,height]})`，`ImageStatic` 的 `imageExtent` 同 extent，View center 为 extent 中心、zoom 2、maxZoom 6（`map-location.component.ts:3668-3697`；`map-dataview.component.ts:917-947`；`data-view.component.ts:...` 同构）。realtime 写死 `po` 为 `[0,0,1024,968]`、zoom2、center[512,484]，`extent` 也写死（`realtime-location.component.ts:27-45`）。
- **地图元数据**：`LMapDto` 含 `width,height,filePath,code,id,type,current*/cankao* / related* 边界,horizontalSize,verticalSize,splitType,workShop,floor`（`REF:shared/service-proxies/service-proxies.ts:39100-39250`）；`splitType` 枚举 0..7 对应整图/上下或左右二宫格/三宫格/四宫格/六宫格（`:39252-39261`）。`geoPointX/geoPointY` 存在，但在本范围没有任何使用。
- **分图→总图**：`CalculateService.GetMasterPoint(childToMaserMapAxis, currentPoint, splitStyle, childMapWidth, childMapHeight)` 根据 splitStyle 选定宫格偏移 `zerox/zeroy`、`penx/peny`，再按 `relatedLeftTopX/Y`、`relatedpRigthBottomX/Y` 缩放（`REF:app/shared/common/calculate.service.ts:68-267`；`GetMasterMapAxis` 在 `:14-66` 但在 scoped 文件中无调用）。`DisplayService.coordConversion` 复用它并用于显示区域判断（`REF:app/shared/common/display.service.ts:144-158`）。
- **Y 轴方向**：2D 地图（OL 图像像素，原点左上）与 GeoJSON（也以左上为原点）之间多处用 `extent[3] - y` 翻转，例如 map-location `correctRegionY`（`:3782-3799`）、`brawLocAlarmRegion`（`:3157-3163`）、map-dataview `correctRegionY`（`:9125-9132`）以及摄像头点/区域绘制（map-dataview `:4911-4979`）。3D 引擎使用 `DataX/DataY/DataZ`，并以 `heightScale` 线性映射 Z 到模型高度：`min2 + (z1-min1)*(max2-min2)/(max1-min1)`（map-dataview `:3476-3487`；map-location `dealMarkerLocation3D` 同样实现）。
- **2D 实时载荷**（SignalR `getLocationMessage` 的 `message.location`，可能是 JSON 字符串）：字段 `mapcode, x, y, dianLiang`（map-location `:1863-2000`；map-dataview `:3054-3341`）；`message.macAddr` 带 `mac` 前缀，代码绝大多数用 `.substring(3)` 去前缀（map-location `:1872`，map-dataview `:3065`）。
- **3D 实时载荷**：`location` 内字段 `MapCode, DataX, DataY, DataZ, IsJump, AllMarks, DistanceNumber, OperationTime`（字段读取见 map-dataview `:3377-3487`；map-location `:2008-2068`）；旧引擎路径用 `my_model_px_switch` 将业务 `MapCode`（pxNum）映射到引擎 mapnum（modelNum）（map-location `:2033-2041`）；map-dataview 里 `mapCode_1` 用 `my_model_px_switch` 匹配，同时在 `dealMarkerLocation3D` 先把 `currentMapCode = parseInt(geo.MapCode) - 1`（`:3412`），两者相差 1，**存在明显的 2D/3D MapCode 语义混乱/off-by-one 风险**，实际是否如此需后端与运行确认。
- **设备/人员图标类型**：2D 依据 `locationMaker.imgUrl` 匹配 15 个 People 图标转为 `type_1..type_15`（data-view `:2138-2185`；map-dataview `:3084-3137`）；3D 依据 `shapeSetting/colorSetting` 映射 `location2..location5`（map-dataview `:3392-3407`），旧 data-view 3D 同构。map-dataview 新 3D 还通过 `initParam.externalModels` 声明 `location2`…`location12`、`location7`（camera）等模型；`personInfo.heightOffset` 用 `peopleModelScale`（`:2145-2152`）。
- A* 数据（`AStarDataServiceProxy.getAllLIst`）：每项 `{mapCode, aStarDataInfo, gridSize, byteXLength, byteYLength, tenantId, updateTime, id}`（`REF:...service-proxies.ts:28937-28988`），`aStarDataInfo` 是长度 `byteXLength*byteYLength` 的字符序列，逐字符转成 0/1 网格。map-location/data-view 把它直接存 `g_map2d`（map-location `:3851-3888`；data-view `:1740-1768`）；map-dataview 也存（`:2669-2698`），并在 3D 实时数据中按每个 `AllMarks` 的 mapcode 做 `GetCurrentPOsition/GetRightPosition` 障碍纠正（`:3414-...`），同时建 `g_map2d_section`。map-location 旧 3D 用 Web Worker 完成同样工作（`:2043-2068`）。
- 服务端 A* 路径：`SetStartPoint()` 读取配置字符串 `SimulateLocation`（`mac|x1|y1|x2|y2|mapCode`），在 3D 中摆放两个 `location13/location14` 模型，然后 `DeviceInHandInfoServiceProxy.createAStarPath({macaddress,mapCode,startPointX,startPointY,endPointX,endPointY})`（map-dataview `:8760-8798`；data-view `:6226-6263`）。**不是鼠标绘制**，起点终点来自配置。

### 2.5 图层、围栏、摄像头、建筑标签

- OL 图层（残留）：`markLayer`/`childrenMapLayer`/`displayAreaMapLayer`/`regiondisplayLayer` + 对应 VectorSource（map-location `:295-379`；data-view `:...`；map-dataview `:604-639`）；`layerSource/layer` 仅是 `ImageLayer` 声明。`mapNodeSelect` 里 `initMapSelect()` 会清空 `displayAreaLayerSource`、`videoAreaLayerSource`、`vectorSource`（map-dataview `:872-876`），但 mapNodeSelect 本身不可达。
- 3D/2D 围栏不是 OL 的 Draw/Modify：由后端数据经 `getIpCameras()`（`IpCamerasServiceProxy.getAll('', '', '', 0, 9999)`，map-dataview `:4829-4861`）、`getExamineArea()`（`ExamineAreaSettingServiceProxy.getAll('',0,9999)`，`:4863-4876`）、`initRegionData()`（`LocAlarmsServiceProxy.getAll('',-1,null,null,'','',0,99)`，`:6210-6227`）取得，然后：
  - 2D：`drawVideoPolygon/drawAlarmPolygon` 把 GeoJSON 的 `geometry.coordinates[0]` 直接转 `[x,y]`，调用 `THREE_APP.DrowFence({id,map,color,width,points})`（`:4911-4928`、`:6229-...`）。
  - 3D：`drawVideoPolygon3D` 读 `geoRegionString`/`geoVideoString`（JSON 字符串），对相机点用 `{x,y}` 且 `map=getMapCode(item.map)-1`，调用 `THREE_APP3D.openFence({id,map,color,fenceHeight,points,opacity,h_posistion_offset})`（`:4969-5048`）；电子围栏用 `locAlarm.{regionGeojsonStr,fenceOpacity,fenceHeight,fenceOffset} `（`:6271-6321`）；考核区域用 `regionGeojsonStr.split('$')` 可包含多个多边形，颜色由 `colorSetting` 1..5 映射并调用 `closeFence`（`:4929-4967`、`:8414-8428`）。
  - `cacleAlarm/cacleVideo/cacleExamine` 根据各自 `alarmOrigin/videoOrigin/ExamineAreaGeoList` 再调 `cancelFence/closeFence`（map-dataview `:8398-8428`），依赖引擎支持按 id 取消。
  - 摄像头点模型：`videoPoint={id,type:'location7',point:{x,y},height:cameraHeight,map, ...}` + `openFence`（map-dataview `:4995-5012`）。
- 摄像头/围栏数据字段：`IpCamerasServiceProxy.getAll(filter,lMapNameFilter,sorting,skip,max)` → `PagedResultDtoOfGetIpCameraForViewDto`，每项 `{ipCamera: IpCameraDto, lMapName}`；`IpCameraDto` 字段 `geoVideoString,isDefault,urlAddress,name,cameraType,lMapId,geoRegionString,cameraHeight,cameraRotateAngle,cameraCode,isOpenCamera,id`（`REF:...:31117-31194`，`GetIpCameraForViewDto` `:37948-37986`，paged `:37900-37946`）。map-dataview `getIpCameras()` 把 `item.ipCamera['map']=item.lMapName` 后存 `videoAreaGeoList`（`:4834-4837`），并构建 `monitors:[{label,value,url,code}]`，`isDefault===1` 时加入 `defaultMonitor`（`:4839-4851`）。
- 建筑标签仅 3D：`showBuildLabel/cancelBuildLabel` 通过工具栏 `modelOperates` 人员标签 case 触发（map-dataview `:8493-8530`）；2D 没有建筑标签实现。

### 2.6 轨迹、平滑线、聚合、编辑、热力

- **无 OL Draw/Modify/Cluster/Heatmap**：全 scoped TS 扫描不到 `ol/interaction/Draw`、`Modify`、`ol/source/Cluster`、`ol/layer/Heatmap` 等导入/构造；无点聚合、无鼠标画围栏、无顶点编辑。唯一 OL 交互是 map-location 构造但未挂载的 `Select(pointerMove)`（`:374-379`）。
- **轨迹**：没有在地图上绘制历史轨迹的能力；`toLocHistory()` 和 `showHistoryTrace()` 都是 `router.navigate(['/app/main/loc/history'], queryParams… )` 跳转（map-location `:2845-2852`；map-dataview `:4816-4823`、`:6088-6115`），完整轨迹由 loc/history 页面实现。
- **平滑线工具**：`chaikin-smooth` 在 map-location 引入并实现 `drawArc`/`makeSmooth`（`:74`，`:2588-2660`），但 `drawArc/makeSmooth` 在范围内没有任何调用。旧 data-view 中没有等价 drawArc 调用。3D 引擎自己的 `interpolationPoints` / `cycle` / `setInterpolationInterval` 负责实时点位插值（移动平滑），不是历史轨迹。
- **热力图**：无 OL 热力图；htengine3d `initParam.heatMapColors` 配置热力色带（map-dataview `:2195`），并注册了只打印的 `heatMapClick` 监听（`:2364-2366`）；DataViewServiceProxy 有 `getHeatMapInfoByPeople()` / `getHeatMapInfoByAlarm()`（`REF:...:4577-4684`）但 scoped 内没有调用。`IsOpenHeatRate` 的“热力”在代码里实际指人员心率/体征的标签显示，而不是热力图（map-dataview `:3158-3184`，map-location `:1189-1236`）。
- **A* 避障/平滑**：map-location 在 `dealMarkerLocation3D` 用 Worker，`dealMarkerLocation3D1` 用本地 A*；map-dataview `dealMarkerLocation3D` 直接在主线程解码网格并对 `AllMarks` 做碰撞点找右邻；均只影响实时点位的落点/connect 平滑（§2.4）。`g_map2d` 为空时直接采用服务器坐标。
- **无任何键盘快捷键**：5 个模板没有 `keydown/keyup/keypress` 绑定；交互均为 click/dblclick/contextmenu/mouseenter/mouseleave + 引擎内部手势。引擎内部是否支持键盘平移/缩放无法验证。

---

## 3. `map-location` 旧版地图/灯控页（`/app/main/mapLocation`）

### 3.1 模板布局区域

文件 `src/app/main/map-location/map-location.component.html`（360 行）。

- **地图底层**：`#tooltip-view` Cesium 风格残留（`:2-10`），`#container.map` 引擎容器（`:17-19`），`#popup.ol-popup` 残留（`:20-22`）。`#tooltip-view`/`#popup` 从未被生成（见 §2.2）。
- **左上数字牌**（`:24-56`）：在线人数 `#person_n` 与总灯数 `#light_n`，每个数字位初始为 `0123456789`，由 `increaseNumber()`（`:2733-2739`）每 10s 算 `realMarkerList.length`（3 位补零）与 `onlineLightCount+offlineLightCount`（4 位补零）后做 `translate(-50%, -{digit*10}%)` DOM 动画（`:2741-2771`）。这是纯 DOM 翻牌，不是图表。
- **左侧面板**（`:57-150`，`.tab.left_tab`，固定 440px、`tab_content` 352px，见 SCSS `:44-176`）：
  - 折叠按钮 `close_icon_left`，`toOpen('left_menu_close')` 切换 `left_tab_close`（`:58-60`）。
  - **人员统计**：ECharts `[options]="ePieChartOptions"`，`(chartInit)="onChartInit($event,1)"`（`:62-71`）。
  - **人员详情**：`nz-carousel`（`[nzDots]=false`），表格列：姓名、人员类别、位置、状态；数据 `ori_markers`，点击项 `(contextmenu)="contextmenu($event,item)"` 弹出 HTML 自绘右键菜单；状态由 `dianLiang` 判断“在线/离线”；标题右显示 `ori_label`（`:72-111`）。
  - **报警信息**：左右箭头 + `nz-carousel` 两页：灯具报警 `light_alarm_list`、人员报警 `person_alarm_list`（图标+名称+次数），点击 `toAlarm(item)` 跳 loc 页面；空数据“暂无数据”（`:112-149`）。
- **右侧面板**（`:151-270`，440px）：
  - **设备监控**：4 个可点击计数块（在线灯具/离线灯具/在线控台/离线控台）→ `toEquiment(type,state)` 跳 `/app/main/loc/light-equipment`（`:158-193`；方法 `:4860-4870`）。
  - **电量峰值**：ECharts lineChartOptions，id 4（`:195-207`）。
  - **车间列表统计**：搜索框 `onInputSearch`（1s 防抖服务端搜索）；列表 `lightListStatic`（按部门的总灯数/在线率/常亮/人来灯亮/亮灯数）→ 点击 `clickLightItem` 取 `getAllByDepartmentId` 展示 `light_list`；返回按钮；灯具表列：灯名、电流(A)、电压(V)、状态；`toSwitchLight(item)` 是空实现（`:208-267`、`:4698-4704`、`:4705-4750`、`:4762-4769`、`:4772-4791`）。
- **右侧竖工具条** `#model_operate`（`:272-284`，`margin-top:66px`，`model_operates` 在 SCSS 中为 fixed 右侧）——8 个初始图标：tags 人员标签、map-marker 建筑标签、refresh 模型复位、chevron-left 返回上一级、power-off 开关所有灯、clone 切换灯控模式、mobile 需充电人员、eye/“车间列表”（数组初始 `id8 icon eye`，但后续 push 的 `contronlTool` icon times 为“取消严控”）。具体 `showLabel(index)` 分支：0 人员标签、1 建筑标签、2 复位、3 返回、4 开关所有灯、5 切换灯控模式、6 需充电人员、7 车间列表、8 取消严控（`:765-941`，`.modelOperates` 字段见 `:410-477`，`contronlTool` `:478-483`）。取消严控按钮 `modelOperates.pop()` 动态移除（`:962-980`）。
- **底部地图切换**：`nz-radio-group` 绑定 `currentSelectedModel`，`(ngModelChange)="ngModelMapSelect($event)"`；选项来自 `aTile_list` 中 `item.show` 的条目；左右箭头 `mapScroll('l'/'r')`（`:285-300`）。第二条 radio 只显示当前模型名称（`:301-309`）。
- **对话框**：
  - 人员详情 `p-dialog` `[(visible)]="displayModel"`：姓名、性别、部门（`locationMaker.original.split('-')[2]`）、人员类别、头像、ID、其他信息（`:311-335`）。
  - 灯具控制 `displayModel1`：开灯/关灯/切手动/切自动四个按钮，操作 `currentClickLightMac`（`:337-348`）。
  - 需充电人员 `displayElectronModel`（仅显示 `electronTemp` 字符串）、车间列表 `displayfactoryModel`（`aTitle_list_Factory` 按钮，点击 `ngModelMapSelect(item.id)`）（`:349-356`）。
  - 加载进度 `nz-progress` 圆环（`:357-359`）。

### 3.2 交互流与工具

- 地图点击：2D 引擎 `addListener("clickFactor", res)`，当 `res.type==2` 时，用 `res.data.id` 在 `lightIdAndMacList` 中找灯名，打开 `displayModel1` 单灯控制弹窗（`:1483-1500`）。3D 用 `onClickPerson` 同样打开灯控弹窗（`:1608-1620`）。`PermissionView` 为 true 时不允许灯控弹窗（`:1487-1498`）。
- 3D 场景切换 `sceneChange` 回调根据 `res.mapNum` 在 `aTile_list` 中找模型并同步 `currentModelCode/currentSelectedModel/currentSelectedModelName`（`:1622-1633`）；2D `ChangeSceneto({map})`（`:4717-4722`）。
- 3D 回调里初始化完模型后，用 `markerTreeData[0].children` 三层循环生成每个人员的 `personInfo`（id=identifyID、头像 remoteServiceBaseUrl+imgUrl、info 数组含 mac/姓名/性别/电话/部门/人员类别），`THREE_APP3D.setPersonInfo`（`:1635-1670`）。2D 则用 `objArr`（id 与 `mac{id}` 两条）在 `getTreeDataFromServer` 里 `setPersonInfo`（`:3348-3531`）。
- 工具条开关逻辑：
  - 0 人员标签：3D `showPersonLabel({id,name})`/`cancelPersonLabel`；2D `ShowPersonTag(item)`/`CancelPersonTag({id})`（`:792-835`）。
  - 1 建筑标签：3D `showBuildLabel/cancelBuildLabel`（`:837-876`）。
  - 2 复位：`modelReset()`（3D `reSet()`，2D `Reset()`；`:4804-4812`）。
  - 3 返回上一级：3D `previousLevel()`，2D `ngModelMapSelect(0)`（`:4814-4824`）。
  - 4 开关所有灯：`StatusopenLight111` 取反 → `openLight111()` → 权限判断/二次确认 → `editControlAllLight({isOpen})`（`:4022-4055`）。
  - 5 切换灯控模式：`StatusLightMode` 取反 → `SwitchLightContronl()` → 权限判断/确认 → 对 `lightPointIdList` 逐盏 `editControlType({LightId,Mode})`（`:3972-4020`）。
  - 6 需充电人员：`showElectricModel()` 仅把 `otherInfo['ElectricPerson']` 显示到 p-dialog（`:947-951`）。
  - 7 车间列表：`displayfactoryModel=true`（`:942-946`）。
- **右键菜单**：`contextmenu(e,node)` 用 `ContextMenu({menus:[...]})`（`src/app/shared/common/menu/index.ts` 的 DOM 版本）创建 `ul#menu_r.custom-context-menu`，菜单项“严控/查看详情/查看历史轨迹”；严控时要求在线且不重复严控，调用 `THREE_APP3D.monitorTo` 或 `THREE_APP.monitorTo`，把 `personControlStatus` 置 true，并把 `contronlTool` push 到工具栏（map-location `:4598-4676`）。`ContextMenu` 只支持 `name/onClick`，`display:false` 字段不生效（参考 `REF:app/shared/common/menu/index.ts:19-49`），所以“严控”菜单项不会隐藏。每次调用都会创建/复用同一个 `ul`，但 `document.addEventListener('click',…)` 每次都加一个关闭监听，**累积监听器**（`:4673-4675`）。节点来自左侧列表 `ori_markers` 项（`:96-104`）；不是树。
- 严控（SOS）流程：`set_pio_Feature()` 写 localStorage `yk`、高亮树节点、定位地图到 feature extent、zoom 3（`:740-763`）；`jianKong()` 先 `selectMaps(mapcode)`（会触及未初始化的 OL map，§2.2），再等 `vectorSource` 中出现 `mac{identifyID}` 的 feature（最多 66 次×2s），然后 `set_pio_Feature`（`:696-738`）。`cacelContronl()` 调 `cancelMonitorTo/CancelMonitor` 并 `modelOperates.pop()`（`:962-980`）。`abp.alalrm.sos` 事件先清缓存，再查找树节点并 `jianKong`（`:1168-1180`）；页面启动后 1s 还会从 localStorage `yk` 恢复严控（`:1136-1157`）。
- **过滤/搜索**：车间列表灯具搜索 `onInputSearch` 1s 防抖后 `ServicesLightService.getAllByLightName(name)`（`:4745-4770`）；空输入关闭列表并清空。其余过滤为 `onFilter()`（每 3s 查第一个 `input` 值，遍历 `newworkersList` 按 name 匹配，body 基本为空，map-location 模板并未渲染它需要的树）；`onInputChange` 为空壳。
- **选择/多选**：没有多选控件；`checkOptionsOne`（人员/访客/承包商/车辆，disabled+checked）只在模板注释中（data-view `:283`）出现；map-location 模板连 checkbox 也没有。`selectedVlabelShows[0..4]` 只在 `checkChange()`（`:3167-3206`）里修改，但 map-location 模板没有任何 `checkChange` 绑定 → 休眠标签/子图边界/围栏等 5 个图层开关永远 false。`highDefinition` 不存在于 map-location。
- 键盘：无绑定；`ngAfterViewInit` 里原本有一段 `eventManager.addGlobalEventListener('window','keyup.esc',…)` 被注释（`:1131-1133`）。

### 3.3 数据流与生命周期

- 依赖注入（`:265-290`）：`Router`、`NgZone`、`CalculateService`、`OlmapService`、`MapSignalrService`、`OrganizationUnitServiceProxy`、`AStarDataServiceProxy`、`ArrayToTreeConverterService`、`LMapsServiceProxy`、`MonitorService`、`IpCamerasServiceProxy`、`LocAlarmsServiceProxy`、`appServices`、`ServicesHomeService`、`ChangeDetectorRef`、`ServicesOutService`、`ServicesLightService`、`ServicesControlService`、`ServicesEnergyService`、`ServicesAlarmControlService`、`ServicesMarkersService`、`EventManager`。
- `ngOnInit`（`:1018-1442`）：
  1. 从 `AppConsts` 读 flags（`Is3DDisplay/IsOpenDebug/IsOpenControlAuthority/PermissionView/IsOpenHeatRate/turnDistance`），很多写成 `==` 而非赋值（§0.3）。
  2. `getAStarData/getLightAll/getLayers/getAllControls/getMarkerTotal/getEnergyStatic/getEquipmentStatic/getLightOri` 并发启动（`:1081-1091`）。
  3. `loadingPercent` 每 1.5s +1，>96 停止（`:1092-1097`）；`markerImageUrl = abp.setting.get('MapMarker:ImageUrl')`、`showBrounds = abp.setting.get('AppConfig:CrossIsOpen')==='true'`（`:1099-1102`）；`isMac` 用 UA 正则（`:1098`）。
  4. 2s 后（若 `isLoadData`，即 URL 含 `mapLocation`）：初始化 2D/3D，`getAllLights`，启动 60s 的 `all_light_timer`（`getAllLights+getEquipmentStatic`），`getTreeDataFromServer`、`getRealMarker`、`getEnergyStatic`、`getAlarmList`（`:1103-1129`）。`isLoadData` 在构造时写死按路由 URL 判断（`:693`），若组件被复用/路由变化不会重算。
  5. 1s 后注册 `app.locationService.locationReceived` 并读 `yk` 恢复严控（`:1136-1157`）；**1s 内到达的实时消息会丢**。
  6. 注册信号中心全局事件：`offlineMessageReceived`→`offlineMarkerLocation`、`alalrm.sos`、`shenYanHeartMessageReceived`（仅在 `!Is3DDisplay && IsOpenHeatRate` 时用消息 `{mac,heartRate,systolicBloodPressure,diastolicBloodPressure,bloodOxygen}` 更新 3D？实际用 `THREE_APP.updatePersonInfoById`——2D 引擎也维护同一人员信息，`:1182-1237`）、`alalrm.monitor`（仅计算 videoArea 是否有对应 map，未进一步动作，`:1239-1251`）、`abp.alarm.info`（写 `historyInfo` 文本数组，`:1253-1272`）、`abp.locationService.statisticsMessage`（大段统计树生成/默认角色过滤/需充电人员列表 `ElectricPerson`，`:1273-1410`）、`abp.origin.update`→重取树、`abp.light.open`→localStorage `light=1`（`:1412-1419`）。
  7. 启动一个 60s 的 `alarmRegionTimer`，回调仅注释掉的 `initRegionData`（`:1420-1422`）→ 空转。
  8. `SignalRHelper.initSignalR(() => MapSignalrService.init())`（`:1423-1425`）。
  9. 订阅 `router.events`（不注销），通过 `event.constructor.name === 't'` 的脆弱方式判断导航完成；进入 mapLocation 时 `THREE_APP.ReLoadThree()`、`getLightAll()`；离开时 `ClearMemory()`（`:1426-1441`）。在 3D 模式下 `THREE_APP` 未定义，这些调用会空引用。
- `ngAfterViewInit`（`:2723-2730`）：再次 `getTreeDataFromServer()`；`!isMac && showVideo()`（但模板无 `#videoCanvas`，见 §3.4）；`increaseNumber()` 启动 10s `timer`。
- `ngOnDestroy`（`:3208-3230`）：仅清 `timer/alarmRegionTimer/locationTime/all_light_timer`；`this.cd.detach()`；`this.THREE_APP.clear()`（3D 模式 undefined 会报错）；`closeWsavcClient()`；`_mapLocatonSignalrService.disconnect()`。**未清**：`loadTimer`（局部）、2s/1s timeout、`dormateTimer`（仅开关时清），未注销任何 `abp.event`、router 订阅，未释放 3D 引擎；local arrays 不清。
- 2D/3D 数据入口：
  - `getRealMarker()`：`ServicesHomeService.getRealMarkerLocatoin()` → 对每个 `result.values[i]` 调用 `dealMarkerLocation(item,true)`（`:1802-1813`）。
  - `dealMarkerLocation(message,dormat)`（`:1863-2000`）：`message.location` 若是字符串先 parse；`judgMarkerExitOriginal(message.macAddr)` 查白名单（`aOriginalMarker`）；2D 把 `geo.x,y` 与 `mapcode` 交给 `THREE_APP.SetPoint({map:mapcode,mac:macNoPrefix,position:{x,y},type:'type_1'})`，更新 `realMarkerList`、`allMarkInfoHeartRate`（电量字段 `basicInfo[2].v = dianLiang+'%'`）、`ori_markers`（在线人员列表的顺序/电量）与 `MacInMapNameInfo`（来自 `aTile_list` 的 label）。`isExit` 直接引用 `isExit.name`，若 `isExit` 为 undefined 而进入分支就会崩；实际范围是否进入取决于白名单（§15）。
  - `dealMarkerLocation3D`（`:2008-2136`）：`geo.DataX/Y`、`geo.MapCode`→通过 `my_model_px_switch` 找 `mapCode_`；把 `{mapCode_,x,y,macAddr,IsJump,AllMarks,g_map2d}` 发 Worker 或本地 A*，Worker 回数据 `THREE_APP3D.setPoints(event.data)`；更新 `allMarkInfo`（这里用 `p_phone` 存电量文本，是遗留字段复用）、`realMarkerList`、`ori_markers`；标签显示受 `modelOperates[0].checked`（人员标签）控制。
  - `offlineMarkerLocation(mac,isDormat)`（`:1816-1860`）：`mac` 先 `substring(3)`；从 `realMarkerList`/`ori_markers` 移除；若与 `yankongMember` 的 identifyID 相同则取消严控；3D `THREE_APP3D.offline({id})` / 2D `THREE_APP.OffLine({id})`。注意 map-location 只做了离线移除，不做“历史位置”绘制（该页 `History` 列表无地图点）。
  - `getDormatMarker(checked)`（`:1648-1699`）消费 `ServicesHomeService.getSleepRealDataList()` 的 `result.values`；`checked=false` 时 `offlineMarkerLocation(element.macAddr,false)`，否则 `dealMarkerLocation(element,true)`。它只能由不存在的 `checkChange` 触发（见 §3.2），实际休眠功能不可达。
  - `getTreeDataFromServer()`（`:3332-3534`）通过 `OrganizationUnitServiceProxy.getOrganizationUnitsWithMarkers()` 取 `result.items`；把 `isMarker` 项推入 `ori_markers_chen`，按 `locationMaker` 构 `workersList/objArr`，`setTreeInfo()` 计算各层 `totalNum/onlineNum` 并拼 `label`；末尾 `ArrayToTreeConverterService.createTree(...,'parentId','id',null,'children',mappings)`。**只对 `item.id===0` 的项 `aOriginalMarker.push({mac:'mac'+identifyID,parentId})`**（`:3354-3363`）；`aOriginalMarker` 本身从不重置、`judgMarkerExitOriginal` 用它按 `message.macAddr` 查找（`:2856-2858`）——若请求返回的 id 每行不都为 0，白名单至多一条，2D/3D 消息都会被拒（这需要后端数据确认，见 §15）。
  - `getTreeDataFromServer` 会多次调用（ngOnInit 的 2s 回调、ngAfterViewInit、`abp.origin.update`）且不清 `aOriginalMarker`，数组会重复累积；`markerTreeData` 也不写 localStorage。
  - 1s 后 `getRealMarker` 在 2s 的 `initModelTwo/Three` 之前执行；实时位置可能在引擎未 ready 时处理，依赖引擎容忍。
- `isSuperUser()` 从 `baseInfo.loginUserName||baseInfo.userName` 与 `superUser=['admin','cadmin','hfadmin','qmadmin']` 比较；`IsIframe` 时固定用 `CAdmin`（`:2607-2684`）；`baseInfo` 从 localStorage 读取一次（`:388`）。`abp.setting.get` 从服务端设置读取 `MapMarker:ImageUrl`、`AppConfig:CrossIsOpen` 等（`isLoadData` 之外）。
- 本地持久化：`layerTreeData`（`getLayers()` 写，`:3277-3280`）；`yk`（严控，`set_pio_Feature` 写、`clearYkStorage` 删、初始恢复）；`light=1`（`abp.light.open` 时写）；`baseInfo` 只读。无对 `markerTreeData` 的写入（该键由 theme12 写，§10.3）。

### 3.4 本轮静态阅读发现的高风险点（map-location）

1. `ngAfterViewInit` 调 `showVideo()`（非 Mac），但模板中**没有** `videoCanvas`/`videoBox`/`monitors` 下拉或 `isClient/isInstallServer` UI；`document.getElementById('videoCanvas')` 为 null → `new WSAvcPlayer(null,…)` 可能抛错，且 `getIpCameras()` 在 map-location 中从未调用（只有注释 `:3151,3724`；map-location 也没有 `getIpCamerasInit` 方法）。视频侧栏逻辑在 map-location 中是“模板已删、TS 残留”。
2. `ngOnInit` 调 `getEnergyStatic()`（`:1087`）时若 `lChartsIntance` 尚未由 `(chartInit)` 赋值就直接 `return`（`:4366-4368`）；之后仅 2s 回调再调用一次。如果 ECharts 初始化晚于该回调，电量图不会更新。`getLightOri()`（`:4516-4567`）则**没有**判空就在 subscribe 里 `_this.echartsIntance.setOption`，HTTP 可能早于 chartInit → 空引用。
3. `getAlarmList()` 调用 `ServicesAlarmControlService.getAlarmStatic()` 后再嵌套 `getMarkersAlarmCount()`，后者是 remoteService 的 `/AlarmHistories/GetAllAlarmCount`；若前者返回非数组会直接 `.map` 崩（`:4448-4512`）。
4. 3D 模式下 `ngOnDestroy` 的 `this.THREE_APP.clear()` 和 `router.events` 里的 `THREE_APP.ReLoadThree/ClearMemory` 是空引用；`ngAfterViewInit` 的 `showVideo`/`increaseNumber` 也跑。
5. `openSingleLight/closeSingleLight/editControlType` 的参数对象在 `mapCenter` 里用 `lightId/Mode`，在 service-light 中 `editControl` 会 **`delete input['type']`** 后 POST（`REF:shared/service-light/service-light.ts:250-260`），所以传入的 `type` 会在发请求前被删除，只用来选 URL。
6. `mapNodeSelect` 触达未初始化的 OL layer/map（见 §2.2），SOS 严控会先把 `this.map`/`this.layer` 空引用打出来；且 `jianKong` 还 `selectMaps`→`mapNodeSelect`，与真实 2D 引擎无关。
7. `getEquipmentStatic`/`getAllLights` 每 60s 拉 30000 条灯并重建 2D/3D 模型/人信息（`getAllLight(…30000…)`），即使 3D 只是离线/重设 point，负载与闪烁风险大（`:4085-4092`、`:1118-1124`）。
8. `getAllLights` 中 `var mapC = parseInt(mapcode.node) - 1` 而 `model_px_switch[i].pxNum == mapC`（`:4114-4122`）；3D 灯模型的 `map` 使用 `mapC`，即已减 1 的码。与实时人员 3D 的 `MapCode` 是否一致、以及 `aTile_list` id/code 的关系不一致（§2.4/§15）。
9. `getMarkerTotal`/`getLightAll`/`getEquipmentStatic` 等只执行一次；`equipmentStatic` 只在 `getAllLights` 的 60s timer 里刷新，但 `getAllLights()` 在 `isLoadData=false` 直接 return（`:4081-4083`），若脱离 mapLocation 路由但组件仍存活，数字会停更。
10. `getLightOri()` 的 `legend.data` 传入的是对象数组（含 name/value），ECharts 只接受 name 字符串或数据项；且拼图点击回调被注释（`:4559-4564`）。
11. `onFilter()` 每 3s 读取 `document.querySelector('input')`——是**全页第一个 input**，未必是目标树搜索框；在含多个输入时误判（`:3162`? 实际 map-location 的 onFilter 未定义？map-location 方法表没有 `onFilter`，只有 data-view/map-dataview/device 有）。map-location 无此定时器；该点对 data-view/map-dataview/device 适用（§9）。

---

## 4. `data-view` 旧版数据页（`/app/main/dataview`）

> 组件类 `DataViewComponent`，模板与样式位于 `map-location/` 目录，却由 `/app/main/dataview` 路由挂载（`main-routing.module.ts:79`）。它是 map-dataview 的早期版本，很多功能后来在 map-dataview 中重做；本文只记其差异和高风险点，相同的通道/协议不再重复。

### 4.1 模板区域

`src/app/main/map-location/data-view.component.html`（382 行）：

- 地图容器同 map-location（`#container.map`，`:16`）；`#tooltip-view`/`#popup` 残留。
- **左侧面板**（`:22-171`）：
  - `*ngIf="dataView==false"` 时显示组织树 `p-tree`（`filter`、`contextMenu #cm`、`onNodeExpand/Collapse`、`(contextmenu)="contextMenu($event,node)"`、电量样式、人员标签、睡眠图标）（`:26-48`）。
  - `dataView==true` 时显示：**人员类别统计**（`workTypeList` 的圆环 `nz-progress`，悬浮显示 `labelSumCount` 人数；`:50-73`）；**近30天院区人数变化趋势图**（`lineChartOptions`，type3；`:74-88`）；**区域统计**（`ePieChartOptions` type1；`:89-103`）；**部门统计**（同一 `ePieChartOptions` type4；`:104-116`）；`!FaceRecognition` → **统计列表**（`aOverFlowPerson` 的区域/在线上限/超员表；`:117-145`）；`FaceRecognition` → **二道门人员数据**（识别总人数/陌生人/车辆，`FaceRecognitionSumNum…`；`:146-170`）。
- **右侧面板**（`:172-270`）：RTSP 摄像头下拉（`monitors`、`showRtspSelect`、点击 `selectMonitor(item,i)`）+ `ffmpegPlugAddress` 下载插件链接（非 Mac 可点；Mac 显示“插件只支持 Windows”）；`isInstallServer` 时显示 `isClient`；**视频 canvas `#videoCanvas`**（dblclick 放大 `showMergVideo`），`displayModal` 关闭；`dataView==false` → 区域统计、历史报警记录；`dataView==true` → **当日巡检统计**（`AtChartOption` type5）、**当日报警统计**（`AlarmChartOption` type6）、**近30天报警数量变化趋势图**（`lAlarmChartOptions` type7），最后两块 `max_h_45`（`:174-269`）。
- 右侧工具条 `model_operate` 用 `*ngFor` 显示 `modelOperates`（模板不再过滤 `.show`），共 10 项（`:274-280`）。
- 底部：地图切换 radio（`aTile_list`）、当前模型 radio；`footer_info` 版权（`:281-313`）。
- 弹窗：需充电人员、组织机构 `p-dialog`（内部 `#container1` 给 3D MenuTree）、人员详情、`p-contextMenu #cm`（`:315-378`）；加载圆环（`:379-381`）。
- 模板里 `*ngIf="dataView==true"` 的多数图表代码**块被注释**（`:375-523` 等）；真实可见的是上面列出的未注释块。`checkOptionsOne` 的 `nz-checkbox-group` 在注释中（`:282-284`），所以 `checkChange` 仍无 UI。

### 4.2 行为与差异（相对 map-dataview）

- `ngOnInit`（`data-view.component.ts:878-...`）：`activatedRoute.snapshot.queryParamMap.get('title')` 存在时 `dataView=false`，否则 true（`:879-885`）。**它尊重 query param**，map-dataview 随后无条件 `dataView=true`（map-dataview `:1057`）——所以 `?title` 对 map-dataview 无效。
- 初始化 2D/3D 是**立即**（3D `load3dModels()` / 2D `initModelTwo()`，`:1011-1020`），不像 map-dataview 延迟 3 秒；`ngAfterViewInit` 还会向 `document.body` 注入 `div.tile_load` + `<span class="load_progress">` 并每 666ms 递增，直到 >90（`:3510-3537`）；3D/2D 初始化回调里通过 `document.getElementsByClassName('tile_load')[0].parentNode.removeChild(...)` 删除（`:1511-1512`、`:1563-1564`）。如果引擎初始化失败或 `showVideo` 报错，全屏 loading 覆盖层会残留。
- 3D 使用旧 `Starter`，不是 htengine3d（`:1538-1738`）。3D 加载中额外调用 `ZH_WifiInfoServiceProxy.getAll('', '', 0, 1000)`（`:1659-1666`），把 `result.items` 存 `AllWifiInfo`，用 `deviceName/deviceMac/ssid/signalIntension/channel/remake/devicePointGeojsonStr/mapCode/shapeSetting/colorSetting` 构造 `personInfo`，并按 shape/color 映射 `location5..location8` 后 `THREE_APP3D.setPoints({map:person.mapCode-1, …})`（`:1659-1727`）。map-dataview 删掉了这段 WiFi 加载（只留未调用的 `getDeviceList()`）。
- 工具栏：`modelOperates` 为 10 项 id 1,2,4,5,6,7,8,9,10,11；index→case 映射见 `handleClickMenu`（`:5941-6188`）。与 map-dataview 的主要差别：case2 场景旋转参数 `speed:1.5`（map-dataview 是 `autoRotateSpeed:0.8`）；case6 人员标签使用 `onlineMarkers/onlineWifis/AllOutLineMarkOrg` 数组逐个 `showPersonLabel` 并支持取消（`:6006-6041`）；case9 离线位置，case10/11 与轨迹/取消严控；e-fence/camera/examine 逻辑同源。
- `isJumpVideoAnalysisSystem` 为 true 时，将 `contronlTool1`（id13，轨迹）push 进 modelOperates（`:967-971`）；case10 在 `IsJumpVideoAnalysisSystem` true 时切换 `SetStartPoint()/CancelSetStartPoint()`，否则 `cacelContronl()`（`:6161-6187`）。map-dataview 的 case9 对应“跳转视频分析 URL/取消严控”，逻辑不同。
- 视频：模板 `#videoCanvas` 存在，`getIpCamerasInit()` 在 `ngAfterViewInit` 立即调用（`:3510-3511`）；`getIpCamerasInit` 取 IpCameras 后调用 `showVideo()`（`:4877-4909`），`showVideo()` 会 `new WSAvcPlayer`（`:...`）。`is_use_yushi_cameraCode`/HK 分支与 map-dataview 类似，但 early 版本没有四个视频弹窗与“附近四路”。`showMergVideo()` 存在（`:3829-`），`onHide()` 等；`getDataByCardSN` 等设备逻辑不在此。
- `getIpCameras()` 同样构造摄像头围栏/监视器图标 feature，但仅在注释中调用（`:812-813` 等），与 §2.2 的 OL 死代码一致。
- 左侧图表：`dataView==true` 时 `getEnergyStatic`, `getInspectsCharts`, `getWorkTypeCharts`, `getCurrentDayAlarmCharts`, `getAlarmNearlyDaysCharts`, `drawDepartmentChart`, `handlerOverFlowPerson` 均在 ngOnInit 立即调用（`:1052-1084`），之后 60s timer 更新（`:1086-1096`）、20s 后再次初始（`:1061-1073`）、3D init 时也调用 `drawDepartmentChart/getWorkTypeCharts`（`:1123-1126`）。这些调用在 ECharts `chartInit` 之前就可能执行，`_this.aChartsInstance.setOption` 等没有判空 → 运行时报错/不更新（`:5850-...`、`:4901-...`）。
- `getTodayCurrentCustomer` 不存在于 data-view（map-dataview 才有）；data-view 不显示当天四指标卡。
- `getCustomersList`/访客底部面板不存在于 data-view。
- `dataView` 切换：ngOnInit 后没有任何代码把 dataView 从 true→false，也没有 UI 切换按钮；因此 `/app/main/dataview?title=...` 才可看到树/旧布局，常规进入显示图表布局。
- 旧版有 `IsOpenHeatRate` 但 data-view 的心率监听挂在 `app.locationService.locationXinLvReceived`（`:1167-...`）——由于注入的 MapSignalrService 不触发该事件，**data-view 心率更新是死代码**（与 map-location/map-dataview 比较，§10.1）。`FaceRecognitionMessage` 同理。
- 3D 时地图点位仍用 `dealMarkerLocation3D`（`:2397-3197`）；它包含早期版本的 `createAStarPath`、摄像头点、A* 解码、`THREE_APP3D.setPoints` 等；由于 `Is3DDisplay` 由配置决定（开发 true、生产 false），data-view 的两套代码都需保留到 Vue 重写决定。

---

## 5. `map-dataview` 当前主地图页（`/app/main/mapview`）

> 本文件最大（9140 行 TS、5016 行 SCSS、777 行 HTML），是 map-location + data-view 特性的重做版；模板带 `highDefinition` class 但实际未启用（§1.2）。

### 5.1 模板区域（`src/app/main/map-dataview/map-dataview.component.html`）

- **左上数字牌** 不再存在（对比 map-location）。
- **左侧面板**（`:21-292`，`margin-top:60px`；折叠按钮 `close_icon_left`；`.tab.left_tab`）：
  - 旧版组织树/聊天/人员类别/趋势/部门统计等大段注释（`:25-70`、`:145-291`）。
  - **“告警数据”圆环组**（`:71-98`）：`alarmTypeInfoList`（`getAlarmInfoTypeCharts()` 的返回，`labelCount=completeCount+noCompleteCount` 并设置颜色/`show=false`）；圆环 `nz-progress`，`(mouseenter/leave)` 控制 `item.show`，点击 `handleSingleClickProhress(item)` 设置 `currentSelectAlarmInfo` 并刷新告警历史；`*ngIf="!highDefinition"` 70px，`highDefinition` 140px；模板上 `highDefinition` 永远 false（§1.2）。
  - **“历史告警”**（`:99-112`）：`#videoBox9.normal-canvas` 内 `<iframe id="myIframe" (dblclick)="showMergVideo9()" src="">`；`displayModal9` 时显示“关闭”；`showMergVideo9/onHide9` 等为 iframe 放大/恢复（`:5677-5684`、`:5692-5699`）。**注意这个 iframe 是历史回放视频容器，不是列表**；`checkHistoryVideo()` 会给它写 `src`（§5.5）。
  - **“告警记录”**（`:113-144`）：`alarmHistoryInfo_filter` 列表，每项 `alarmHistory`：`generateTime|momentFormat:'HH:mm:ss'`、告警类型 `alarmType[alarmType]`、人员 `relateInfo`、目标地点 `targetLocation(...)`（除类型 2/4 外；=从 `HistoryMarkInfos` 里按 personName、bindTime < 报警时间找最近记录，找不到“无”）、`name`；`video_playback` 图标→`checkHistoryVideo(id,generateTime)`；`deal_alarm` 图标仅在 `!isDeal` 时→`onShowalarmDeal(id)`；`processed` 标记在 `isDeal` 时显示（`:120-143`）。
  - 其他 tab_content（人员类别/趋势/区域/部门/统计列表/二道门等）均在注释中，当前不可见。
- **右侧面板**（`:293-525`，`right_tab`，内嵌 `perfect-scrollbar`）：
  - **人员统计**（`:296-321`）：4 个数字卡 `TodayCurrentCustomer.{todayOnlineSumCount,todayCurrentOnlineCount,todayOutlineCount,todayAlarmCount}`（todayOnlineSumCount 总人数/实时人数/离院人数/报警人数）。
  - **摄像头/视频**（`:326-346`）：`shengxiangtouName` 下拉，`handleRtspSelect()` 切换 `showRtspSelect`，`monitors` 异步列表，点击 `selectMonitor(item,i)`；`is_use_yushi_cameraCode==false` 显示 `<canvas id="videoCanvas">`（dblclick `showMergVideo`），true 显示 `<iframe id="myIframe_real">`；`displayModal` 显示“关闭”；原 ffmpeg 下载链接与 `isInstallServer` 文本被注释掉（`:337-340`）。
  - **区域统计**（`:347-373`）：`statisticsList` 表，列 `floorInfo`、`name`、`value`，来自 statisticsMessage 累积静态树后排序（§5.3）。
  - 右侧面板其余旧图表（访客实时数据/趋势/历史报警/区域统计等）全部注释（`:375-523`）。
- **右侧工具条**（`:530-536`）：`modelOperates` 全部显示，点击 `handleClickMenu(item,i)`, `active` class 由 `item.checked`；图标用 `item.icon`（数组字段，初始是 `chevron-left/refresh/plus/print/video/mobile/tags/map-marker/alarmInfo` 等语义字符串，不是 `pi-` 前缀；模板当前直接 `[ngClass]="[item.icon]"`，所以 CSS 需要匹配同名图标类，见 SCSS `:1870-1934` 的 `.alarmInfo/.zoomMax` 等；这些是自定义图标类，不是 pi 字体）。
  - 9 个初始工具（`modelOperates` 数组见 TS `:488-568`；`contronlTool1` `:575-580`，`contronlTool` `:581-586`）：
    1. 返回上一级（chevron-left）
    2. 复位（refresh）
    3. 场景旋转（plus；3D toggle `applyRotate`，速度 0.8）
    4. 电子围栏（print；toggle getAlarm polygons）
    5. 摄像头区域（video；toggle getIpCameras）
    6. 需充电人员（mobile；弹 dialog）
    7. 人员标签（tags；3D 同时 showBuildLabel+showPersonLabel，2D `personTagInfo.forEach(ShowPersonTag)`）
    8. 离线人员位置显示（map-marker；仅 3D `ShowOutLineMark/cacleOutLineMark`）
    9. 自动跟踪（alarmInfo；仅 3D 切换文案 AlarmFirst/强制跟踪；不切模式时无效果）
    - 若 `IsJumpVideoAnalysisSystem==true`，`ngOnInit` 末尾 push `contronlTool1`（id10，icon `zoomMax`，title 张江法庭），这时 index 9 走“打开 VideoAnalysisSystemURL 并下载”而不是取消严控；`contronlTool`（id11，times，取消严控）只会在 `setControl/setControlForOrg` 时 push（`:7984-7992`、`:8033-8041`）。
- **下拉选择模型**（`:538-542`）：`p-dropdown [(ngModel)]="currentSelcetModelInfo" [options]="model_listinfos" [filter]="true" [showClear]="true" (onChange)="ngModelModelDropDownListSelect($event)"`，位于左上 `.model_list_info`；`model_listinfos` 在 htengine3d 回调中构建，值 `{label,value:{id,labelName}}`（`:2268-2280`）。`model_linklistinfos` 的第二个下拉在注释（`:543-550`），但 ngOnInit 仍解析 `AppConsts.linkList` 为 `model_linklistinfos` 并默认选 index（`:1244-1267`）。
- **底部地图条**（`:551-578`）：`footer_tool`（当前位置 margin-top 100，`bottom:150px` CSS；因 `bottom_menu_close` 类设置），左右箭头 `mapScroll`，`nz-radio-group` 绑定 `currentSelectedModel`，选项来自 `aTile_list`（`item.show` 恒 true），切换 `ngModelMapSelect($event)`；第二条 radio 显示 `currentSelectedModelName`。
- **访客底部面板** `footer_tool_chen`（`:580-657`）：
  - 三个筛选按钮：所有访客/重点人员/报警人员 → `switchCustomerMode(0/1/2)`；输入框 `customerFilter` 最大32，`(ngModelChange)="changeInputValue($event,'customerFilter')"` + click；`close_icon_down` 折叠（`bottom_menu_close`）。
  - 访客列表 `g_customerList`，每项用 `item.bindTime` 当 class；卡片显示 `iconUrl/personName/identityType/identityCardId/bindTime/accessAddr`、`isBlack` 显示“重点”图标、`isAlarm` 显示报警图标；操作：`isHaveTrace(item)` 时显示轨迹图标→`showHistoryTrace(item)`；`isOnline(item)` 时显示严控图标→`setMarkFocus(item)`、四路摄像头图标→`setShowFourCamera(item)`（`:597-654`）。点击整卡 `setMarkFocus1(item)` 高亮并（在线时）严控。`isOnline` 是 `!isLeave` 且有 `HistoryMarkInfos` 中 trace 且在 `onlineMarkers` 找到同 id 的 mac（`:6188-6206`）。
  - 访客列表没有分页；个人数据来自 `getTodayCustomerList(filter,blackFlag,alarmFlag)`，最多全量（无 size 参数）。
- **固定视频弹窗**（`:663-710`）：4 个 `div#dialog_video..4` 手动拖动定位（绝对 fixed；初始 CSS left 16% top10% 660×530），每个含 header、关闭 span、`canvas#videoCanvas1..4`（非宇视模式）或 `iframe#myIframe_real1..4`（宇视模式）；`#dialog_video_NearFourVideo`（`:696-710`）含 4 个 canvas/iframe（5..8），标题“实时视频”。模板始终存在，默认 CSS 可能未隐藏？需看 CSS 初始 display（`dialog_video` style 无 `display:none` 可见于 SCSS `:1704-`；是否通过 class `normal_dialog_video` 在别处隐藏无法确认，见 §15）。由 `showVideoModel*` 写 `src` 并 `displayVideoModel=true`，关闭用 `onHideVideo*`（`:5685-5738` 等）。
- **报警处理固定面板**（`:712-737`）：`#alarmDeal`，textarea `alarmDealDetail`、input `alarmDealPeople`；取消 → `onHidealarmDeal()`；保存 → `onSaveAlarmDeal()`（校验两字段和 `alarminfoId!=-1`，POST `editlarmContentNoUer`）。
- 其他 dialog（`:740-776`）：需充电人员（`displayElectronModel`）、组织机构（`p-dialog` 内 `#container1`，`displayOriMarker`，当前无打开按钮；`InitOrg()` 只定义未调用）、人员详情（`:750-772`）。`p-contextMenu #cm` 存在但无 `[contextMenu]` 绑定（当前组织树注释），**未使用**。loading 圆环。
- 所有 4 个视频弹窗 CSS + 报警处理弹窗 CSS 采用固定定位/宽像素；拖动逻辑是纯 `document.addEventListener`（§5.5），未在关闭时移除。

### 5.2 初始化与 2D/3D 布局细节

- `ngOnInit`（`:1048-1976`）极长：
  1. `this.login()`（空操作，仅存在硬编码 `pdfygl/Admin123456/172.21.172.214` 的局部变量，`:9133-9137`—**安全风险**）；读 queryParam `title` 设置 dataView=false，但下一行**无条件 `this.dataView=true`**（`:1050-1057`），所以 URL 参数无效。
  2. 读取 `AppConsts` 各项 flags（`:1063-1218`），包括 `cycleInterval/SimulateLocation/heightScale/IsUseCameraCode/IsHKCamera/peopleModelScale/HKCameraUrl/generalDrawing/IsJumpVideoAnalysisSystem/IsShowFaceRecognition/IsOpenDebug/ConvertPosition`；`is_use_yushi_cameraCode`/`is_use_HK_cameraCode` 成为两个独立布尔（可同时 true，iframe URL 选 HK 优先）。
  3. 解析 `AppConfig:WorkTypeSetting` 逗号分隔为 `aWorkType`，`AppConfig:AlarmTypeSetting` 为 `alarmTpyeList`（`:1146-1170`）；`abp.setting.get('AppConfig:Copyright')`；`AppConsts.linkList` 解析 `model_linklistinfos`（`:1244-1267`）。
  4. `highDefinition=false`（`:1269`）；`getTreeDataFromServer()`（`:1270`）；`setTimeout(3s)` → 若 3D `newload3dModels()`，否则 `initModelTwo()`（`:1271-1282`）。
  5. 构建 `aTitle_list_Factory` 初始 `{id:'SW',label:currentSelectedModelName…}`（`:1284-1289`）；视频服务选择 `IsvideoServer`（恒 false，走 `initVideoServer1()`）：`monitorSocket='ws://' + AppConsts.VideoServiceBaseUrl`（`:1977-2009`）。
  6. `getExpireDayByLight()`（`:1313`）、`getCustomersList()`（`:1314`）、`getRealMarker()`（`:1326/1344`）、`getAlarmInfoTypeCharts()`（`:1328/1346`）、`loadTodayPersonTrace()`（`:1357`）、`getTodayCurrentCustomer()`（`:1358`）、`getAlarmHistories()`（`:1359`）。
  7. 时间轮：20s `oriTimer`（`getAlarmInfoTypeCharts`、`getTreeDataFromServer`、`getCustomersList`、`updatePersonInfo`、`loadTodayPersonTrace`、`getTodayCurrentCustomer`、`getAlarmHistories`、`getTodayBlackAndAlarmPerson`）（`:1360-1383`）；20s 休眠标签（`:1385-1387`）；3s `onFilter()`（`:1388-1390`）；5s orgtime（若 `displayOriMarker`，对 `newworkersList` 做 `menuTree.setPointMac`/`offLine`）（`:1391-1409`）；另一次 `getAlarmInfoTypeCharts()`（`:1410-1414`）。
  8. 全局事件注册（§10.2）：`app.locationService.locationReceived`（`:1417-1466`）：若 3D → `dealMarkerLocation3D`，否则 `dealMarkerLocation`；然后若 `yankongMember` 存在且 mac 匹配，解析 `geo.MapCode/DataX/DataY` 并利用 `videoAreaGeoList` 找同层（`getMapCode(item.map)-1`）的摄像头，调 `switchMonitorByCoordinate`（宇视 iframe）或 `switchMonitorByCoordinate1`（传统 WSAvc）切换 RTSP（`:1425-1464`）。**这里 3D 字段 DataX/DataY 被喂给 2D `isInPolygon`，没有做 3D 投影/楼层换算**。
     - `app.locationService.locationXinLvReceived`（`:1468-1495`，只在非 3D 生效）：把 `message.xinLvInfo` parse 后 `element.temperature/heartRate/isWear` 写入 `personXinLvInfo`，`THREE_APP.UpdatePersonInfoById(element)`；而 `getTreeDataFromServer` 初始化 `personXinLvInfo=[]` 后从未往里 push，因此该监听实际无对象可更新（`:6469-6471` 声明、`:1397` 为空）。**该事件也不由注入的 signalr service 触发**（§10.1）。
     - `abp.locationService.offlineMessageReceived`（`:1496-1503`）→ `offlineMarkerLocation(mac.macAddr)`（不去 `mac` 前缀，函数内部 `:2799` 去掉）。
     - `abp.alalrm.sos`（`:1505-1521`）→ `setControl(node.data)`（若 `AlarmFirst`）；`abp.alalrm.monitor`（`:1523-1559`）→ 找同层摄像头区域并切换（非严控监听则也会切）；`abp.alarm.info`（`:1561-1639`）→ 数组时重建 `historyInfo`（取 `{alarmHistory}`，按 generateTime 倒序）并 unshift 单对象；`abp.locationService.statisticsMessage`（`:1641-1787`）→ 生成 `staticTreeData` 根“总人数”，子项来自每个 `{label,value,allMarks,floorLabel}`；`isSuperUser` 与角色显示过滤；`ElectricCount` 分支构造 `ElectricPerson`（把 allMarks 按 mac 对应树节点 name 拼成 `name(identifyID)`），`otherInfo` 存总人数等；随后把子项映射 `statisticsList:{name,value:Number(data),floorInfo}` 并按 value 降序（`:1755-1769`）——即右下面板“区域统计”。
     - `statisticsMessage1`（`:1788-1914`）：与 statisticsMessage 复制的一套（旧），会调用 `getLightOri` 并以 Pie 数据填充；但 map-dataview 注入的 signalr service 不发此事件，**死监听**。
     - `abp.locationService.FaceRecognitionMessage`（`:1916-1921`）：写 `FaceRecognitionSumNum=message.sumCountLabel`, `FaceRecognitionStrangerbabyNum=message.strangerbabyCountLabel`, `FaceRecognitionCarNum=message.sumCarNumber`；注入的 service 不发此事件，**死监听**（这些模板字段本身也在注释区）。
     - `abp.origin.update` → `getTreeDataFromServer()`（`:1923-1926`）；`abp.light.open` → localStorage `light=1`（`:1928-1931`）。
  9. `SignalRHelper.initSignalR(() => MapViewSignalrService.init())`（`:1932-1934`）；router.events 订阅（`:1935-1975`）仅做 dataView=true/重复取数据的注释逻辑，没有注销；`dataView` 永远是 true。
- **2D/3D 引擎回调（5.2.1 2D）**：`initModelTwo`（`:2010-2059`）：`Starter2d.initEngineContainer` 回调中设置 `right_menu_close=true,left_menu_close=true,bottom_menu_close=true`、`showLoading=true`、`loadingPercent=100`，并构建 `aTile_list/my_model_px_switch`；若 `res[i].mapnum==0` 记录 `currentModelCode/currentSelectedModel/currentSelectedModelName`；本路径不添加任何 2D 点击监听。
- **`newload3dModels`**（`:2105-2407`）：前述 htengine3d；回调中清空并重建 `model_listinfos`、`aTile_list`（按 `map` 排序；当 `aTile_list.length===modelTitleList.length` 时按静态顺序重排（`:2250-2266`））；构建 `personInfos`（**同一人推两条**：id=`p_id` 和 id=`mac{p_id}`，`allMarkInfoHeartRate` 也两条，含心率/血压/血氧占位，`:2128-2186`）；初始化 3D；注册 `sceneChange/onClickPerson/onClickModel/loadProgress/onLabelLoaded/sceneState/heatMapClick` 等。
- **`updatePersonInfo`**（`:2060-2104`）：每 20s 遍历树的 3 层，对 3D 调 `THREE_APP3D.updatePersonInfo(personInfo)` + `updataLab({id,content:name})`；2D 模式不处理。`personInfo` 字段只有 mac/姓名/性别/部门/类别（电话注释）；2D 模式的心率/电量由 `dealMarkerLocation` 的 `allMarkInfoHeartRate` 更新。
- **旧 `load3dModels`**（`:2408-2667`）：保留旧 `Starter` 的完整代码，但未调用；含 `interpolationPoints`、3D 标签、event listeners 等，属于死代码但仍编译/被打包。

### 5.3 状态/数据流（map-dataview）

- 入口状态：
  - **树** `markerTreeData: TreeNode[]`：`getTreeDataFromServer()`（`:6465-6718`）由 `OrganizationUnitServiceProxy.getOrganizationUnitsWithMarkers()` 拉取；对 `item.id===0` 才 push `aOriginalMarker`（同 §3.3 的白名单风险）；对非 marker 组织单元构造 `parentsOriginal/parentOrgChen/organizationList`（`{organizeId,organizeName,pid,level:code.split('.').length}`）；对 marker 用 `locationMaker` 构造 `workersList/objArr/personTagInfo`（含 `mac{id}` 双 id）、`allMarkInfoHeartRate`（若 `!Is3DDisplay`，根据 IsOpenHeatRate 决定是否加载心率字段）；用 `ArrayToTreeConverterService` 生成树并加 label `displayName(onlineNum/totalNum)`；所有数组在函数开头清空，但 `aOriginalMarker` **未清空**。`personTagInfo` 是 2D 标签开关的数据源（`id,id' = mac'+id,name,color:'red'`）。
  - **aOriginalMarker**：只在树加载时 push id===0 项；`judgMarkerExitOriginal` 按含前缀的 `message.macAddr` 查找（`:4826-4828`）。因 `aOriginalMarker` 只用于 `dealMarkerLocation*`，这决定了是否绘制/更新；属于高优先级待确认风险。
  - **onlineMarkers/onlineWifis/AllMarkOrg/AllMarkOrg1/AllOutLineMarkOrg**：实时位置/离线位置缓存，`onlineMarkers` 在 2D 用 `macAddr` 作为 id，3D 用去前缀 mac；`updatePersonInfo` 和 `isOnline` 依赖这些。
  - **layerTreeData**：`getLayers()`（`:6353-6387`）由 `LMapsServiceProxy.getMapList()` 构造（类型 0 是根“总图”，type≠0 是子图）；排序按 `lMap.code`，写 `localStorage.layerTreeData`（`:6382-6385`，供 `AppComponentBase.getMapCode/getMap` 及 theme12 使用）。它不驱动引擎场景切换（场景来自引擎自身回调），而是业务地图码→业务数据的映射；OL 的 `mapNodeSelect` 在 map-dataview 没有模板入口。
  - **aTile_list / model_listinfos / currentSelectedModel**：来自 3D htengine3d 的 `res.data`（map 0 根，非 0 有 child）；2D 来自 Starter2d 的 `res[].mapnum/name`；`currentSelectedModel` 初值 'SW'（3D 约定）/2D 默认 engine mapnum==0；`currentSelectedModelName` 默认 '室外'。`ngModelMapSelect(event)`（`:8156-8178`）与 `ngModelModelDropDownListSelect`（`:8180-8212`）：关闭 popup，若 `personControlStatus` 为真提示“严控中，禁止操作”；否则 3D `switchScene({map:event})`、2D `ChangeSceneto({map:event})`，并更新 `currentSelectedModel/Name`；`mapScroll(orient)` 只做 `footMapList.nativeElement.scrollLeft` 加减/按模型 label 置位（`:6389-6417`）。
  - **模型切换的双向同步**：`sceneChange` 监听把引擎回调的 `res.data.sceneMap` 与 `aTile_list.find(id===sceneMap)` 匹配，回填 `currentModelCode/currentSelectedModel/currentSelectedModelName/currentSelcetModelInfo`（`:2292-2315`）。
  - **currentSelcetModelInfo** 初始 `{label:'二楼',value:{id:1,labelName:'二楼'}}`（`:255-261`），与默认 '外部' 不一致，仅 3D 加载后会重置，2D 模式下 dropdown 显示“二楼”但不一定对应引擎；`model_listinfos` 仅 3D 构建（2D `initModelTwo` 不构建），**2D 模式下该下拉为空**。
  - **currentSelectedModelName** 在 2D 引擎回调 mapnum==0 时被 `res[i].name` 覆盖，3D 用 `AppConsts.generalDrawing` 覆盖；`modelTitleList` 仅当列表长度恰为 7 时重排（3D 分支），否则引擎顺序。
- **访客状态**：`g_customerList`（`CustomerInfo[]`），`customerFilter`、`customerBlackFlag/customerAlarmFlag`；`getCustomersList()` 只有 `g_customerList.length != res.length` 时才整体替换（`:8283-8293`）→ 同数量但人员/状态变化时列表不更新（严重 stale）。`switchCustomerMode` 设置两个布尔后调 `getCustomersList`，并用 `document.querySelectorAll('.footer_tool_btn i')` 每次重新 `addEventListener('click',…)` 来切 `.footer_tool_btn_check`（`:8320-8331`）；模板已有 `(click)`，行为与每个筛选按钮的绑定叠加，而且每次点都会给所有 i 再加监听。`changeInputValue` 每次 ngModelChange 即请求列表（无防抖，`:8334-8337`）。
  - `HistoryMarkInfos`（`:6157-6166`，每 20s `getCustomerIsHaveTrace()`）：访客轨迹记录 `HistoryMarkInfo[]`；`isHaveTrace` 用 `identityCardId+bindTime+personName` 匹配（`:6184-6186`）；`setMarkFocus1` 用 `document.getElementsByClassName(data.bindTime)[0]` 直接加 class（若找不到会崩；同一 bindTime 重复也会错；`:6116-6126`）；`setMarkFocus` 先找 onlineMarkers 中的 mac，离线提示，然后找树节点 `setControl`（`:6127-6148`）；`setShowFourCamera` 用 `HistoryMarkInfos.find(...).mac` 打开四路（`:6150-6156`）。
- **统计轮询**：每 20s `getTodayCurrentCustomer`（`:2701-2707`）`TodayPeopleOnlineTypeInfo` 直接赋给模板；`getAlarmInfoTypeCharts`（`:8374-8396`）取 `AlarmIsComplete[]`；`getAlarmHistories`（`:8945-8983`）只在 `result.items.length == this.alarmHistoryInfo.length` 时逐项替换（若告警数不变但某条状态变化，仍能逐项替换；数量改变则整体重建），再 `filter(item=>item.alarmHistory.alarmType==currentSelectAlarmInfo)`；默认 currentSelectAlarmInfo=0。
- **告警处理**：`onShowalarmDeal(id)` 只改 class/记录 id（`:5739-5746`）；`onSaveAlarmDeal`（`:8984-9004`）校验 → 构造 `new UpdateAlarmContentByNoUserDto()` 设置 `alarmContent/alarmDealUser/id` → POST → `getAlarmHistories()` + success toast + close。无乐观更新。
- **告警视频回放**：`checkHistoryVideo(aid,generationTime)`（`:5867-5911`）→ `getAlarmPositionIpCamera(aid)`（string）→ 生成 `g_src`/`g_src1`：相对 `../../../assets/demo/app/demo.html?cameraCode=...&start=生成时间-20s&end=生成时间+20s` 或 `demo1`，HK 用 `HKcameraService+'ReViewVideo.html?...'`；设置 `#myIframe` 的 src（依据 `#videoBox9` 是否含 `normal-canvas` 选择 src）；`null` 或空提示“无回放数据”。页面上的 `displayModal9`/`showMergVideo9/onHide9` 控制 iframe 放大/关闭（`:5677-5699`）。
- **附近四路/视频弹窗**：
  - `showVideoModel..4`（`:4541-4737`）：按 `videoInfo.id` 在 `videoAreaGeoList` 中找摄像头名，找不到直接 return；为相应 `#dialog_videoN` 绑定拖动（mousedown/mousemove/mouseup 均加在 `document`，关闭按钮 addEventListener）、设置 `videoHeadN`，若宇视则 `showVideoByNameN(cameraCode)`（iframe 相对静态页或 HK URL），否则 `showVideoByNameN(urlAddress)`（WSAvcPlayer + `MonitorService.switchMonitor`）；同一 id 重复打开会被 `onClickModel` 前半段检查并 alert 拒绝（`:2370-2373`）。
  - `openNearFourVideo(mac)`（`:5818-5865`）→ `getPersonPositionFourIpCamera(mac)` 返回 `IpCameraDto[]`（1..4 路）并按数量依次 `showVideoByName5..8`；>4 被截断；无摄像头 alert。`onClickPerson` 先在 3D 回调调用它（`:2317-2343`），`showVideoByName*` 会为每路创建独立 WSAvcPlayer，连接 `monitorSocket` 后 1.5s `switchMonitorSrcN(uid)`。
  - `showVideo()`（`:5049-5109`）用于右侧小窗：宇视 iframe 或 WSAvcPlayer；`getIpCamerasInit()` 在 `ngAfterViewInit`（`:4738-4765`）调用，取得 monitors 后如果默认 `defaultMonitor.length===1` 才 `showVideo`，否则 `isClient='未设置默认摄像头！'`；`selectMonitor`/`selectMonitor1` 分别服务不同服务模式（`IsvideoServer` 恒 false→WSAvc，`:5937-6056`）；`switchMonitorSrc`/`killMonitorProcess` 调用 `MonitorService.switchMonitor/killMonitor`（`:6058-6086`）。
  - `showVideoByName1..4` 的 `iframe src` 相对路径为 `../../../assets/demo_realN/app/demo.html?cameraCode=`；HK 用 `HKcameraService+'realDataVideoN.html?cameraCode='`；`byName5..8` 类似（`:5254-5357` 系列）。`myIframe_real` 主小窗用 `demo1/app/demo.html`（`:5061`）。
  - 关闭逻辑 `onHideVideo*`/`closeWsavc*Client`：仅当 wsavc 对象存在 `uid` 时 `killMonitorProcess(uid)` + `disconnect()`（`:5597-5670`、`:5685-5738`、`:6345-6352`）；`closeWsavc1..9Client` 只清单个；**没有统一在 ngOnDestroy 调用**（`closeWsavcClient` 被注释，`:6339`），WSAvc 进程/本地服务可能泄漏。
  - `is_use_yushi_cameraCode` 来自 `AppConsts.IsUseCameraCode`；HK 来自 `IsHKCamera`；两者能同时 true 时，宇视 URL 逻辑优先被 HK 覆盖（`showVideo`、`selectMonitor` 等）。
- **离线标签**：`ShowOutLineMark()`（`:8717-8743`）调 `ServicesHomeService.getOutLineMarkerLocatoin()`，取 `values[i].{mac,loc_x,loc_y,map_num}`，把 mac 去 `mac` 前缀后 `THREE_APP3D.setPoints({id,type:'location2',points:[{x:loc_x,y:loc_y}],height:0,map:map_num,connect:false})`；`cacleOutLineMark()` 对 `AllOutLineMarkOrg` 逐个 `offline({id})`。仅 3D 生效（工具栏 case7 有 `Is3DDisplay` 判断）。
- **摄像头/围栏/考核查询**：`getIpCameras()` 的 `IpCamerasServiceProxy.getAll('', '', '', 0, 9999)` 在工具栏 case4 点击时才执行（2D/3D 可执行），结果 `videoAreaGeoList` 每项带 `map=lMapName`；`getExamineArea()` 在 case8? map-dataview 的 case8 已改成自动跟踪，不再有考核区域工具；`getExamineArea()` 方法仍存在但无调用（`:4863-4876`）→ **考核区域功能当前不可达**。`initRegionData()` 由工具栏 case3 调用，OK。
- **地图切换/显示模式**：`ngModelMapSelect`/`ngModelModelDropDownListSelect`/`mapScroll` 已述；`selectMaps/mapNodeSelect` 在 map-dataview 是死代码。`openLight111`、`SwitchLightContronl`、`getAllLights` 在 map-dataview 不存在（它的灯控在哪？→ **map-dataview 没有灯控，只有 map-location 有**）；map-dataview 的 `ON` 只有摄像头/告警/人员标签等。`showFactoryModel` 也不存在。
- **设备列表/工单**：map-dataview 有 `getDeviceList()`（`ZH_WifiInfoServiceProxy.getAll('', '', 0, 1000)`，`:9111-9123`）但无调用；`getDeviceWorkOrders` 不存在；设备功能已迁移到 device-dataview。

### 5.4 map-dataview 的图表

- 只有 `getAlarmInfoTypeCharts()` 的圆环是当前模板实际显示的“图表”；`alarmTypeInfoList` 来自 `DataViewServiceProxy.getAlarmIsComplete()`，`labelCount=completeCount+noCompleteCount`，颜色数组（8 色）并 `item.show=false`；`alarmSumTypeCount` 计算总数（`:8374-8396`）。`getAlarmIsComplete()` 的 DTO `{label,completeCount,noCompleteCount}`（`REF:...:31568-31610`）。点击圆环→`handleSingleClickProhress`：`parseInt(this.alarmType[item.label])`（`AlarmType` 是 TS 字符串枚举，可反向映射为数字）；若后端 label 不在枚举中则 `parseInt(undefined)`→NaN，随后 `filter(alarmType==NaN)` 永远空列表，**label 契约需确认**。
- 其它图表函数虽保留：
  - `getEnergyStatic()`（`:6849-6970`）用 `getPersonCountChangeList()` → `lChartsInstance.setOption`（按日期 `dateInfo` 数字取 `String(...).slice(4,8)`，按 `personTypeDtos[].labelCount` 生成多条 line；`smooth:true`、`symbol:'none'`、颜色 `#0091fe/#00c7d3/#12c37b/#ff9000/#9732ec`）。模板中对应的 lineChart div 已在注释区（`:193-223` 旧注释），`lChartsInstance` 初始化类型 3 的 chart 没有真实 DOM，**该方法当前无可见绑定**，但 `getEnergyStatic()` 仍被 `ngOnInit` 注释（`:1318`）不会调用。
  - `getAlarmNearlyDaysCharts()`（`:6975-7097`）用 `getAlarmCountChangeDto()`；`getCurrentDayAlarmCharts()`（`:7102-7197`）用 `getAlarmIsComplete()`；`drawDepartmentChart()`（`:7597-...`）用 `getDepartmentOnlinePeopleList()`；`getInspectsCharts()`（`:8251-8279`）用 `getInspectInfoList()`；`getWorkTypeCharts()`（`:8349-8370`）用 `getPersonTypeList()`；`handlerOverFlowPerson()`（`:8814-8820`）用 `getOverflowPeopleList()`。这些调用在 map-dataview 的 ngOnInit/模板中**大多被注释**（`:1327-1338`、`:1346-1356`、`:1363-1369`），只有 `getAlarmInfoTypeCharts` 保留 → 图表接口当前实际只调到 `getAlarmIsComplete`。
  - `getCustomersList()` 顶部的 `getCustomerTodayInfo` 提供四指标卡（非图表）；`statisticsList` 是 SignalR 输出表（非图表）。
- 响应式/渲染：圆环用 `nz-progress`（NG-ZORRO 11）而非 ECharts；`formatCircle=(percent)=>`${percent}`` 显示百分数（`:378`）；`getAlarmIsComplete` 的 `labelCount` 是绝对数，却作为 `nzPercent` 的百分比传入？`nz-progress [nzPercent]="item.labelCount"`（模板 `:85`）——若 labelCount 是计数（如 12），会显示 12% 而不是占比；`alarmSumTypeCount` 另行合计。**这是 UI 语义风险**：`nzPercent` 应传 0-100 比例，而这里传的是 complete+noComplete 的数量；除非后端 labelCount 本就是 0-100 的百分比（DTO 注释未说；从 alarmSumTypeCount 又把各项 labelCount 相加可推断它是计数）。Vue 重写要复核。
- `highDefinition` 分支的 `nzStrokeWidth=16`、width 140 不可达。

### 5.5 关键模板/类对照的缺口与风险（map-dataview）

- 模板调用的 `getMapCode(item.map)` 继承自 `AppComponentBase`（`REF:shared/common/app-component-base.ts:60-77`），依赖 `localStorage.layerTreeData`；`getLayers()` 的异步结果若晚于首帧，则 `getMapCode` 返回 undefined → `parseInt(undefined)`→NaN → `drawVideoPolygon`/`openFence` 的 map 为 NaN；无判空。
- 模板 `[ngClass]="[highDefinition ? 'highDefinition' : '']"` 与 SCSS 后代选择器不匹配（§1.2）；`highDefinition` 永 false。
- 模板 `alarmHistoryInfo_filter` 和 `statisticsList` 没有空态/错误态；`getAlarmHistories` 的 `currentSelectAlarmInfo` 默认 0（非法闯入），若 `getAlarmInfoTypeCharts` 返回的 label 顺序非 0 起，历史过滤错配。
- `statisticsList` 的 `item.value=Number(e.data)` 若 data 为 null→0；`e.floorInfo` 可能 undefined；`statisticsMessage` 每次重置 `staticTreeData` 并遍历 `message`；服务端若返回空/非数组，`.forEach` 会抛错（无类型守卫）。
- 地图上的弹窗（详情、充电人员）用 PrimeNG `p-dialog`，视频/报警处理用原生 fixed div；关闭行为有 `onHide`/手动 class 两套；两边定位/样式未统一。`p-dialog` 的 `displayModel` 在人员详情打开，但 `onHideMarker` 在 hiding 时仅把 displayModel=false；`markerTemp` 只有 `head/value`（value 从未使用）。
- 模板引用了 `cm`（`p-contextMenu` 的局部 ref）但 `p-tree` 的组织树已注释（`:26-48`），所以 `contextItems`/`contextMenu()`/`#cm` 无入口；`contextMenu()` 里用 `node['data']['isMarker']`，若树恢复才有效。
- **`showVideoModel` 的拖拽不清理**：每次打开视频 `document.addEventListener('mousemove'/'mouseup')` 都会再加；关闭不会移除；四个弹窗各自重复；多次打开会线性累积全局监听器（`:4550-4578` 等）。
- `dialog_video` CSS 初始状态没有确定性 `display:none`（`SCSS:1704` 只定义位置/背景；组件用 `displayVideoModel` 变量但模板未绑定它的 `*ngIf`/class，`displayVideoModel` 只在 TS 设 true，实际显示由 CSS 与 setAttribute 决定；**需运行确认四弹窗是否默认可见**）。`displayModal`/`displayModal9` 同理。
- `showVideoByName*` 的 `canvas.getContext("webgl")` 仅调用一次且未检查 null（`showVideo` 系列 `:5081` 等）；若浏览器禁 WebGL，直接崩。
- `getAlarmIsComplete` 的 label/`AlarmType` 映射问题（§5.4）；`handleSingleClickProhress` 同时用 `item.labelCount` 作为 `nzPercent`。
- `onShowalarmDeal`/`onHidealarmDeal` 用 `document.getElementById('alarmDeal').classList`，无空值判断；`onSaveAlarmDeal` 的 `alarmDealDetail`/`alarmDealPeople` 没 trim，纯空格可通过校验；`alarminfoId` 初始 -1。
- `switchMonitorByCoordinate` 内联 `document.getElementById('myIframe_real').setAttribute('src', src)` 在非宇视/模板 iframe 未条件渲染时会空引用（模板 iframe 是 `*ngIf="is_use_yushi_cameraCode==true"`，非宇视模式下元素不存在，而 `switchMonitorByCoordinate` 仍会被 `yankong` 流程按 `is_use_yushi_cameraCode` 分支避免；但 `switchMonitorByCoordinate` 也可能因其他调用进入）。
- `getCustomersList` 只有数量变化才更新（§5.3），`switchCustomerMode` 的 DOM 监听叠加（§5.3）。
- `onFilter()`（`:8851-8874`）每 3s 取 `document.querySelector('input')`，用 `element1.name == inputValue` 精确匹配 `newworkersList`，命中且在线时本应 `setControl`，但调用被注释（`:8862-8867`），所以**每 3s 的查找结果无人使用**；且 `document.querySelector` 不限于树搜索框。`setMarkFocus` 等会重复触发 `cacelContronl` 等。
- `getSleepingMarker()`（`:2729-2752`）每 20s 只把在线且睡眠的 tree 节点 `memberSleeping=1`，从不复位/清除；`getDormatMarker(checked)` 只在地图 `mapNodeSelect` 的 imageloadend 回调里（OL 死代码）或 `getSleepRealDataList` 的外部调用，map-dataview 当前没有显式休眠开关 UI → 休眠状态可能永远不显示/不清除。
- 3D 标签显示依赖 `modelOperates[index]['checked']`，但 `handleClickMenu` 的 index 与数组 push 的 `contronlTool`/`contronlTool1` 叠加后**索引会漂移**：初始 9 项 index 0-8，如果 push contronlTool，原 8（自动跟踪）不变，index9 才是取消；如果 IsJump 为 true，则 push contronlTool1（在 ngOnInit）后再 push contronlTool 时会变 index10。`case 9` 在 IsJump true 时打开视频分析，else 取消严控（`:8683-8709`）；只有在 `IsJumpVideoAnalysisSystem==false` 且按钮被 `setControl` push 后才有 index9 取消严控；没有统一按 id 分发，脆弱。`modelOperates` 有 `show` 字段但模板 `*ngFor` 不判断 `item.show`（`:531`），`show:false` 的 8/9 项仍渲染（模板 `:531-535`），故始终显示 9 个图标；这是有意的？还是 bug，需产品确认。
- 模板中没有“退出严格监控/自动跟踪”等键盘入口；所有操作用点击，无键盘事件。

---

## 6. `device-dataview` 设备数据页（`/app/main/deviceview`）

### 6.1 模板区域

`src/app/main/device-dataview/device-dataview.component.html`（225 行）：

- 没有 `#container` 地图、没有 `#topic-view` 之外的 tooltip、没有 `aol-map`、没有 `canvas` 视频、没有图表；整体仍是 `.home_main/.map_main/.content` 框架，但背景是空的自有 `.content`（`:1-13`）。
- **左侧树**（`:13-41`）：`close_icon_left` + `.tab.left_tab`（`style="margin-top:84px"`）→ `.tab_content1` 内 `perfect-scrollbar` → `p-tree [value]="markerTreeData" [filter]="true" [loading]="origainalLoading" (onNodeExpand)/(onNodeCollapse) filterPlaceholder="请输入测距卡名称"`；节点模板显示 label、`node.data.memberDianliang` 颜色/电量图标（`setPowerStyle`，休眠图标已注释）；`(contextmenu)="contextMenu($event,node)"`（**:模板调用了未定义的方法**，类中只找到 `hideMenu`，`:1471`）。
- **中间设备表** `.device-content`（就在 left_tab 后的 DOM，`position:absolute; left:440px; width:1030px; height:890px; margin-top:104px`，`SCSS:2032-2040`）。模板这里只留下 **动火作业票表**（`:79-111`）：表头 9 列 `动火安全作业票编号/动火部位/动火项目/卡片编号/电焊机编号/动火人/看火人/配合人/动火作业动态风险管控`；数据 `workOrderEditList` 的 `homeWorkNum/homeWorkPartment/homeWorkProject/cardNum/deviceNum/workFirePeople/lookFirePeople/cooperatingPeople/homeWorkProjectCurrentState`。上面的“卡测距实时信息展示”整表被注释（`:42-78`），所以 cardRealDataInfo 的测距表当前不可见（TS 仍每 5s 拉数据并计算 cardSN1/cardSN2/cardIntervalNum，死显示）。
- **右侧面板**（`:112-189`）：`close_icon_right` + `.tab.right_tab`（`padding-top:96px`）→ `perfect-scrollbar`：
  - **设备监控**（`:114-156`）：4 统计块 `报警总量/当天报警量/未处理报警量/已处理报警量`，绑定 `sumAlarmCount/todaySumAlarmCount/sumNotDealAlarmCount/sumDealAlarmCount`（来自 `AlarmHistoriesServiceProxy.getTodayDeviceStaticDataList()` → `NameValueDto[]` 的 `name` 匹配，`:1097-1118`）。
  - **告警记录**（`:157-187`）：`alarmHistoryInfo_filter` 列表；显示 `generateTime`、`alarmType`（模板用的是 `item.alarmHistory.name` 显示在“告警类型”，`mac` 显示在“告警分组”）、`relateInfo`、isDeal 状态、未处理时 `deal_alarm` 点击 `onShowalarmDeal(id)`（`:166-184`）。无搜索/筛选。
- **报警处理固定面板**（`:197-222`）：与 map-dataview 同构的 `#alarmDeal`，`onHidealarmDeal/onShowalarmDeal/onSaveAlarmDeal`。
- 无工具栏模型切换、无 “modelOperate”、无 `p-dialog`、无 `ffmpeg` 下载、无视频、无路由跳转按钮（除 `showMarkerModel/showHistoryTrace` 在 TS 保留但模板不调用）。

### 6.2 数据流与生命周期

- `ngOnInit`（`:599-823`）：
  - `getTreeDataFromServer()`（`:603`）；`isMac`、`markerImageUrl`、`showBrounds` 读取（`:604-608`）；`getCardData/getLoraData/getGroupData/GetAlarmHisCount`（`:609-612`）；1s 后 `getCardRealData/getDeviceWorkOrders`（`:613-616`）；立即 `getAlarmHistories()`（`:620`）。
  - 启动 **5s** 定时器 `oriTimer1`：`getCardData`、`getLoraData`、`getGroupData`、`getCardRealData`、`GetAlarmHisCount`、`getAlarmHistories`、`getDeviceWorkOrders`（`:625-636`）。无 `clearInterval` 句柄，`ngOnDestroy` 不会清它。
  - 注册 `app.locationService.locationReceived`：解析 `message.location`；**用 `message.macAddr` 原样**调 `_olmapService.findTreeNodeRecursiveDevice(..., message.macAddr, PTreeFindIdType.MacID)`（`:638-653`）；而该服务比较 `deviceCardDto.cardSN`（`REF:app/shared/common/olmap.service.ts:36-55`）、树/卡片数据用 `cardSN`；map 版本对人员位置消息一律 `.substring(3)`。**如果设备消息也带 `mac` 前缀，这一路会找不到节点/更新失败。**
  - 位置处理：无论是否找到节点，都 `new Feature({type:'icon',geometry:new Point([0,0])})`, `setId(message.macAddr)`, `Style`, `vectorSource.addFeature`，设置 properties `mapcode:0, markname: TreeNode.data.deviceCardDto.cardName, originCoordinate:[0,0]`（`:654-675`）；这些 feature 画在 OL 上，但本页没有 OL 地图/容器，纯内存；`markerTreeNode.data.deviceCardDto.cardName` 若节点 undefined，在 `if(markerTreeNode)` 判断前就用 `markerTreeNode.data`（`:673`）会空引用。
  - 电量：`parseFloat(geo.Card1Voltage) > 3.89→4,>3.79→3,>3.64→2,else 1`；写 `markerTreeNode.data.memberDianliang=geo.dianLiang<0?1:geo.dianLiang`, `memberSleeping=null`, `mapcode=0`；然后重建 `setTreeInfo(expansionTreeData(...))` 的祖先 label 计数并排序（`:680-744`）。这里用 `geo.Card1Voltage`（2D? 3D 设备字段的首字母大写），但 device 的设备消息与 map 人员消息共用同一 hub event `app.locationService.locationReceived`。
  - 订阅 `app.locationService.locationXinLvReceived` 空回调、`abp.locationService.offlineMessageReceived`（用 `message.macAddr` 调 `offlineMarkerLocation`、内部 `findTreeNodeRecursiveDevice(...,macAddr)`，同样前缀问题）、`abp.alalrm.sos` 空、`abp.alalrm.monitor` 空、`abp.alarm.info`（重建 `historyInfo`，并排序；不更新 `alarmHistoryInfo_filter`？模板 filter 用的是 `alarmHistoryInfo_filter`，由 `getAlarmHistories` 填；`abp.alarm.info` 只写 `historyInfo`，**设备告警列表可能只能靠 5s 轮询更新**）、statisticsMessage 空、FaceRecognition 空、origin.update→重取树、light.open 空（`:747-816`）。
  - `SignalRHelper.initSignalR(() => deviceViewSignalrService.init())`（`:817-819`）；router.events 空回调（`:820-822`）。
- 设备树 `getTreeDataFromServer()`（`:1192-1332`）：
  - `getOrganizationUnitsWithGroups()` → `ListResultDtoOfDeviceGroupOrganizationUnitViewDto`，每项 `{parentId,code,displayName,markerTitleName,isMarker,markerId,deviceCardDto,…}`（`REF:...:42652-42714`），`deviceCardDto` 字段 `{addTime,cardSN,cardName,loraId,organizationUnitId,id}`（`REF:...:32608-32653`）。
  - `item.id===0` 收集 `aOriginalMarker {mac: item.deviceCardDto.cardSN, parentId}`（`:1209-1216`）；非 marker → `parentsOriginal/parentOrgChen/organizationList{organizeId,organizeName,pid,level}`；marker → `workersList{name,cardName,mac:cardSN,organizeName:parentId,organizeId:parentId,colorSetting,shapeSetting}`、`personTagInfo` 两条（cardSN / `mac`+cardSN）；最终 `setTreeInfo` + `ArrayToTreeConverterService.createTree`；`leaf = isMarker`, `icon fa-user/fa-users`, label `displayName(onlineNum/totalNum)`（`:1208-1320`）。
  - `setTreeInfo()` 不计 `parentId===0` 的中间层？逻辑同 map：对根累计 `totalNum=data.filter(isMarker).length`，二级/三级用 parentId 对齐；设备数据层级不同（group/card）是否一致需后端确认。`origainalLoading=false`；`expanded=true`。
  - `getCardData`：`DeviceCardServiceProxy.getAll('', '', 0, 100000)` → `PagedResultDtoOfGetDeviceCardForViewDto`（items[].deviceCardDto）；`getLoraData`：`DeviceLoraServiceProxy.getAll('', 0, 100000)` → `PagedResultDtoOfDeviceLoraDto`；`getGroupData`：`DeviceGroupServiceProxy.getAll('', 0, 100000)` → `PagedResultDtoOfDeviceGroupDto`（`groupName/cardId1/cardName1/cardId2/cardName2/overDistance/intervalNum/id`）；`getCardRealData`：`DeviceRealDataServiceProxy.getAllList('', 2, '', 0, 100000)`（`AllCardStatus.全部=2`，参看 `REF:...:33408-33413`）→ `PagedResultDtoOfDeviceCardRealDataDto`，每项 `{number,dayDate,cardIntervalNum,cardDistance,cardOverDistance,cardRSSI,cardSN1,card1Voltage,card1State,card1IsRunning,cardSN2,card2Voltage,card2State,card2IsRunning,create_time,allCardStatus,id}`（`REF:...:33462-33560`）。`getCardRealData` 在订阅内用 `cardDataInfo.find(item.deviceCardDto.cardSN===item.cardSN1)`，找不到直接 `.deviceCardDto.cardName`/`.deviceCardGroup...`→**空引用风险**（数据尚未加载、卡片已删、SN 不匹配），并用 `cardGroupDataInfo.find(cardId1/cardId2)` 找 groupName（`:1159-1187`）。
- `getAlarmHistories()`（`:1709-1743`）：`AlarmHistoriesServiceProxy.getAll('', endTime, startTime, -1, false, true, '', 0, 999)`；start=`moment().format('yyyy-MM-DD')`（当日 00:00）、end=+1 day；如果现有列表长度等于新结果数量则按 index 对比替换（**对象引用比较，永远不等，逐项覆盖**；长度相同但某条改变可替换），否则整体 map 加 `show=false,labelCount='100'`；随后 `alarmHistoryInfo_filter = alarmHistoryInfo`（**未按 alarmType 过滤，设备页展示全部**）。`getAll` 的参数顺序是 `(filter, maxGenerateTimeFilter, minGenerateTimeFilter, alarmTypeFilter, isDealFlag, allAlarm, sorting, skip, max)`（`REF:...:941-952`），所以 map/device 传 end→start 正确。
- `workOrderEditList`（`:824-850`）：`WorkOrderOnlineEditServiceProxy.getAll(minGenerateTimeFilter, maxGenerateTimeFilter, '', 0, 1000)`，`min=moment().add(0,'days').set({hour:8,minute:0})`，`max=+1day 08:00`（`:434-441`）→ `PagedResultDtoOfWorkOrderEditDto` → 把每项 `workOrderInfoDtos` 展平（`workOrderEditList` 是 `WorkOrderInfoDto[]`）；`WorkOrderInfoDto` 字段除模板用 9 个外还有 `homeWorkLocation/homeWorkType/riskFactors/riskDescription/firePreventionMeasures/emergencyMeasure/riskAssessment_L/E/C/D/riskLevel/noteDate`（`REF:...:51486-51600`）。`getAll` 每 5s 会重复请求 1000 条并用 `result.items` 重新展平，无分页 UI。
- `getDeviceWorkOrders` 用固定的 8:00-次日 8:00，未用 `minGenerateTimeFilter/maxGenerateTimeFilter` 字段（字段仅用于此方法？该文件未见别处使用；可视为死字段）。

### 6.3 告警处理与 API

- `onShowalarmDeal(aid)` 只改 class/id（`:916-922`）；`onSaveAlarmDeal`（`:1744-1764`）同 map-dataview：校验非空、构造 `UpdateAlarmContentByNoUserDto {id,alarmContent,alarmDealUser}`、`AlarmHistoriesServiceProxy.editlarmContentNoUer`；成功后 `getAlarmHistories()` + toast；**没有关闭面板**（`onHidealarmDeal` 被注释掉，`:1762`）。
- 无上传/下载，无文件处理；`elec-model` 不在此页。
- `showMarkerModel`/`showHistoryTrace` 方法仍在（`:969-1034`），但模板没有触发它们的元素；`showHistoryTrace` 调 `DataViewService.getCustomerHistoryInfo(identityCardId, personName, bindTime)` 并导航到 `loc/history`（`:1007-1034`）——从设备页不会触发。
- `getTreeDataFromServer` 不写 localStorage；`offlineMarkerLocation` 会更新树标签；`toOpen` 只切换左右面板 class；`onNodeExpand/Collapse` 用 `treeTrackNode` 记录 label（不参与过滤）。

### 6.4 高风险点

1. **模板 `(contextmenu)="contextMenu($event, node)"`（template `:23`）而类中无 `contextMenu`** → 右键会抛错（JIT）；同时没有 `p-contextMenu` 组件/`contextItems`。这是明确的编译/运行缺口。
2. `ngOnInit` 位置回调在 `if (markerTreeNode)` 之前访问 `markerTreeNode.data.deviceCardDto.cardName`（`:671-675`），消息中的 mac 不能匹配时直接空引用。
3. device 位置消息用 `message.macAddr` 原样查 `cardSN`，而人员消息带 `mac` 前缀；是契约不一致还是 device 消息不带前缀需后端确认（§15）。
4. 5s 轮询 `oriTimer1` 未保存/未清理；`ngOnDestroy`（`:1043-1065`）只清 `timer/alarmRegionTimer/locationTime/all_light_timer`（这些在 device 中多数未定义），`this.cd.detach()`，`_mapLocatonSignalrService.disconnect()`；没有清理 `abp.event`/router/DOM 监听；`vectorSource`/feature 也不清。
5. `getCardRealData` 的嵌套 find 不判空，轮询初始化时 `cardDataInfo` 还未返回或卡片 SN 不在列表时崩；`cardSN1/2` 会改写成 `cardName(SN)` 字符串（`:1170-1173`），再次轮询时 `cardSN1` 仍是旧值？——每次响应是新对象，字符串替换只会在新 item 上做，但 `cardDataInfo` 的加载/5s 轮询可能错位；显示字段也混用。
6. 模板调用 `contextMenu`、`showMarkerModel` 无对应；TS 里大量地图/视频/图表逻辑（`Timer`, `THREE_APP`, `getIpCamerasInit` 等）完全不会被 device 页面触发，属于复制粘贴遗留，增加包体/维护风险。
7. 中间 `.device-content` 位置由 `left:440px` 固定；页面依赖 theme12 1360/1920 的宽度，且 `home_main overflow:hidden` 会裁切（§1.2/§6.1）。

---

## 7. `realtime-location`（`/app/main/realtimelocation`）

- 模板（`realtime-location.component.html`，53 行）：
  - 左侧 `col-3`：`tabset` 两个 tab：
    - **“标签”** `p-tree [value]="markerTreeData"`，默认模板显示 label、`memberCount`/`roleCount` 文案（`Members/Roles` 本地化 pipe）；无 `selectionMode`、无 node select。
    - **“地图”** `p-tree [value]="layerTreeData" selectionMode="single" (onNodeSelect)="mapNodeSelect($event)"`，模板显示 label 与 `node.data`；`layerTreeData` 由 `LMapsServiceProxy.getMapList()` 在 `ngOnInit` 构建。
    - 下面一个 `button (click)="test()"` 硬编码“测试”按钮。
  - 右侧 `col-9`：`aol-map [height]="'700px'" (onDblClick)="dbClick($event)"` + default interaction/controls/fullscreen + `aol-view [projection]="projection" [zoom]="2" [center]="[512,484]"` + `aol-layer-image *ngFor="let layer of currentLayer" [opacity]="layer.opacity" [extent]="layer.extent"` 内 `aol-source-imagestatic [url]="layer.url" [projection]="layer.projection" [imageExtent]="layer.imageExtent"`（`:39-50`）。
- TS（171 行）：
  - `zoom=5`（未用于模板，模板写死 2）；`extent=[0,0,1024,968]`；`po={code:'xkcd-image',units:'pixels',extent}`；`projection = new ol.proj.Projection(po)`（`:25-34`）。
  - `currentLayer` 初始 `[{lyrType:0, opacity:1, code:0, extent, projection, imageExtent, url:'/assets/images/zongtu.png'}]`（`:37-45`）；`getCenter = ext => extent.getCenter(ext)`（`:46`）。
  - `getTreeDataFromServer()`（`:101-158`）：`JSON.parse(window.localStorage.getItem('markerTreeData'))`；若 null，`ArrayToTreeConverterService.createTree` 用 `_.filter(null,…)` 空树（不报错）；映射 `label=displayName/folder icon/leaf=isMarker/selectable/memberCount/roleCount/icon`。**该 localStorage 键由 theme12 写入**（§10.3），本页自身/本页依赖的 LMaps 不写它；若没有 theme12，标签树为空。
  - `getLayers()`（`:60-100`）：`layerTreeData=[{label:'总图',data:{code:0},children:[]}]`；`LMapsServiceProxy.getMapList()` 对每个 `res`：`extent=[0,0,lyr.lMap.width,lyr.lMap.height]`、新 `Projection({code:'xkcd-image',units:'pixels',extent})`、`clyr={code,name,lyrType,opacity:1,extent,projection,imageExtent,url:filePath}` push `layers`；`lyrType!==1` 的 child `{label:name,data:{tpye:lyrType,code}}`（**`tpye` 是拼写错**），根节点是静态“总图”，未把 type===0 的 lMap 设为根（与 map-dataview 不同）；`currentLayer` 不会自动跟随选择，只有节点点击才切换。
  - `mapNodeSelect(event)`（`:161-169`）：遍历 `layers` 若 `p.code===node.data.code` 则替换 `currentLayer[0]`；不检查 ndefined，根节点/找不到就保持旧图层。
  - `test()`（`:52-54`）：把 `currentLayer[0]` 设成 `layers[0]`（若 `layers` 为空 → undefined 会破坏渲染；调用顺序上 `getLayers` 是异步 HTTP，按钮可能在返回前点）。`dbClick(event)`（`:55-59`）：拿 `event.map/coordinate` 后 `return false`，无行为。
  - 没有 `OnDestroy`、没有事件/Hub/timer；只有 HTTP `getMapList` 一次。
- **图像底图**：每个 `lMap.filePath` 应作为 `ImageStatic` 的 URL（这里未拼接 `remoteServiceBaseUrl`，与 map 版本 `remoteServiceBaseUrl + filePath` 不同）；坐标 extent 是 `[0,0,width,height]`，无 y 翻转/无 EPSG 转换；`currentLayer` 初始 `/assets/images/zongtu.png` 若 `getMapList` 未回或为空就一直显示。`imageExtent` 在 `aol-source-imagestatic` 中传入；`Projection` 实例传 `aol-view` 和 source（需要 ngx-openlayers 0.8.22 支持 `projection` 输入）。是否兼容 Angular 8 + OL6 需运行验证。
- 每行 `mapNodeSelect` 的 `node.data` 可能不是 `{code}`（根节点 `data:{code:0}` 有；子节点 data 有 `tpye/code`），根“总图”点击会查找 code 0 的图层→会找到但可能无匹配；不改 `currentLayer` 则无效果。
- **无 SignalR**；依赖 theme12 的树缓存是隐式耦合，Vue 重写应显式从 organization store 获取，不要复制 localStorage 依赖。

---

## 8. `dashboard`

- 模板（`dashboard.component.html`，16 行）实际渲染：
  - `div.kt-login__form [@routerTransition] #TenantDashboard` → `.kt-content…` → 一个 col-md-12 的 `.kt-portlet--height-fluid` → 一个 `div.kt-portlet__body [busyIf]="salesSummaryChart.loading"`（`:1-16`）。
  - 里面只有一行 `.row.list-separated.text-center` 及一个空的 `div`（`:7-10`）；**没有任何图表/表格的 DOM 绑定**。
  - 因此所有 ECharts/ngx-charts 的 helper class 只发请求，不渲染；`salesSummaryChart.loading` 的 busy 绑定是唯一模板关联。
- TS（`dashboard.component.ts`）：旧 ABP Zero 仪表盘代码仍在：
  - 抽象 `DashboardChartBase`（`loading`, `showLoading/hideLoading` 用 `setTimeout` 异步入队；`:9-19`）。
  - `SalesSummaryChart`（`:21-88`）：`totalSales/revenue/expenses/growth`，`data` 两系列 Sales/Profit（从 `items[].period/sales/profit` 转 `{name,value}`）；`reload(datePeriod)` 调 `TenantDashboardServiceProxy.getSalesSummary(datePeriod)`。
  - `RegionalStatsTable`（`:90-143`）：`stats`（`{countryName,sales,change[],averagePrice,totalPrice}`）→ `changeData=[{name:j+1,series:[{name:i+1,value:change[i]}]}]`；`colors` 4 色、`curveBasis`；`init()`→`reload()`→`getRegionalStats()`。
  - `GeneralStatsPieChart`（`:145-177`）：`data`：Operations/New Visits/Bounce，来自 `getGeneralStats()`；`reload` 调 `getGeneralStats()`。
  - `DailySalesLineChart`（`:179-214`）：`chartData` 从 `getSalesSummary(Monthly).salesSummary` 按 index+1 转 `{name,value}`；`reload` 未被调用。
  - `ProfitSharePieChart`（`:216-260`）：`chartData` 从 `profitShares[]` 映射 Product Sales/Online Courses/Custom Development/Other；`getChartItemName` 硬编码。
  - `DashboardHeaderStats`（`:262-281`）：4 个数字 + 固定 `*Change` 常量 76/85/45/57（从不赋值变化率）。
  - `MemberActivityTable`（`:283-304`）：`getMemberActivity()` → `memberActivities`。
  - `DashboardComponent`（`:307-366`）：构造 6 个 helper；`getDashboardStatisticsData(datePeriod)`（`:346-359`）调 `getDashboardData(datePeriod)` 并分别喂给 header/general/daily/profit/sales；`ngAfterViewInit`（`:361-365`）调 `getDashboardData(SalesSummaryDatePeriod.Daily)`、`regionalStatsTable.init()`、`memberActivityTable.init()`。
  - **初始实际 HTTP 请求**：`TenantDashboard/GetDashboardData?SalesSummaryDatePeriod=1`、`GetRegionalStats`、`GetMemberActivity`。`getGeneralStats`/`getSalesSummary(Weekly/Monthly)` 在 helper 的 `reload` 中但初始未触发。
  - 组件字段残留 `extent=[0,0,1024,968]`、`projection=new Projection({code:'xkcd-image',units:'pixels',extent})`（`:325-330`）未使用；导入 `curveBasis`、`lodash`、OL Projection 也是残留。
  - DTO（`REF:...:47946-48394`）：`GetMemberActivityOutput{memberActivities: MemberActivity{name,earnings,cases,closed,rate}}`；`SalesSummaryDatePeriod{Daily=1,Weekly=2,Monthly=3}`；`GetDashboardDataOutput{totalProfit,newFeedbacks,newOrders,newUsers,salesSummary[],totalSales,revenue,expenses,growth,transactionPercent,newVisitPercent,bouncePercent,dailySales[],profitShares[]}`；`SalesSummaryData{period,sales,profit}`；`GetSalesSummaryOutput{salesSummary}`；`GetRegionalStatsOutput{stats: RegionalStatCountry{countryName,sales,change[],averagePrice,totalPrice}}`；`GetGeneralStatsOutput{transactionPercent,newVisitPercent,bouncePercent}`。
  - API（`TenantDashboardServiceProxy`，`REF:...:22951-23225`）：`getMemberActivity` GET `/api/services/app/TenantDashboard/GetMemberActivity`（`:22964-23014`）；`getDashboardData(salesSummaryDatePeriod)` GET `.../GetDashboardData?SalesSummaryDatePeriod=...`（`:23015-23069`）；`getSalesSummary` GET `.../GetSalesSummary?...`（`:23070-23124`）；`getRegionalStats` GET `.../GetRegionalStats`（`:23125-23175`）；`getGeneralStats` GET `.../GetGeneralStats`（`:23176-23225`）。
  - CSS 文件 0 字节（`dashboard.component.css`），没有样式；动画 `appModuleAnimation()`。
  - 结论：dashboard 在本仓库中不是真正的业务仪表盘，只是旧模板壳；重写可从路由中降级/重定向，若要复用需重新设计所有图表组件与布局。

---

## 9. 状态流、生命周期、定时器总表

### 9.1 `ngAfterViewInit` / `ngOnDestroy` 一览

| 组件 | AfterViewInit | OnDestroy | 未清理 |
|---|---|---|---|
| map-location | `getTreeDataFromServer()`、`!isMac && showVideo()`、`increaseNumber()`（`src/app/main/map-location/map-location.component.ts:2723-2730`） | 清 timer/alarmRegionTimer/locationTime/all_light_timer；`cd.detach()`；`THREE_APP.clear()`；`closeWsavcClient()`；signalr disconnect（`:3208-3230`） | 2s/1s timeout、loadTimer、dormateTimer、局部 setInterval、所有 abp.event、router 订阅、3D 引擎 |
| data-view | `getIpCamerasInit()`、创建 body `.tile_load`、启动 666ms `loadTimer`（`data-view.component.ts:3510-3537`） | 同 map-location 的 4 个 timer + signalr disconnect；`cd.detach()`（`:4123-4145`） | 同上 + `loadTimer` 未清、`abp.event` 未清、1s/2s timeout、DOM `.tile_load` 未移除 |
| map-dataview | `getIpCamerasInit()`（`:4738-4765`） | `cd.detach()`、`historyInfo=[]`、signalr disconnect（`:6322-6344`） | **几乎全部**：5 个 setInterval、所有 abp.event、router、3D/2D 引擎、WSAvc 视频、DOM listener、4 个视频弹窗 |
| device-dataview | 空方法（`:963-966`） | `cd.detach()`、`historyInfo=[]`、signalr disconnect（`:1043-1065`） | 5s 轮询、所有 abp.event、router、vector features |
| realtime-location | 无（未实现） | 无 | `getMapList()` 订阅（若返回时组件已销毁会写数组）；无 timer |
| dashboard | 三组数据初始化（`:361-365`） | 无 `OnDestroy` | 所有 helper 的订阅由 HTTP 完成，无 cleanup |

### 9.2 定时器/轮询汇总

| 组件 | 周期 | 内容 | 句柄/清理 |
|---|---|---|---|
| map-location | 1.5s | `loadingPercent++` 至 >96（`map-location.component.ts:1092-1097`） | 局部 `loadTimer`，到达后自清；未在 destroy 清 |
| map-location | 2s 一次 + 1s 一次（setTimeout） | 引擎初始化/初始拉数据；注册 location 事件+恢复 yk | 无 |
| map-location | 10s | `increaseNumber`→`prepareLightPerson` 刷新两边数字（`:2733-2739`） | `this.timer` 在 destroy 清 |
| map-location | 60s | `getAllLights` + `getEquipmentStatic`（`:1118-1124`） | `all_light_timer` destroy 清；但 `isLoadData` false 时直接 return |
| map-location | 60s | `alarmRegionTimer` 空转（`:1420-1422`） | destroy 清 |
| map-location | 10s（仅 `checkChange(4)` 后） | 休眠标签拉取（`:3196-3204`） | 当前 UI 永不触发；`dormateTimer` 未在 destroy 清 |
| data-view | 1.5s + 666ms | loading 百分比 / body `.tile_load` 文本（`:987-992`、`:3522-3533`） | loadTimer 未清 |
| data-view | 20s、60s、10s、3s、5s | 初始延时重试 chart/`getRealMarker`；60s 图表+树；10s 休眠；3s `onFilter`；5s 组织显示 | 全部未存/未清 |
| data-view | setTimeout 20s | 多次重复 API 调用的初始化（`:1061-1073`） | 无 |
| map-dataview | 1.5s | loading 百分比（`:1219-1224`） | 局部，未清 |
| map-dataview | 20s | 8 个轮询请求 + `updatePersonInfo`（`:1360-1383`） | 局部 `oriTimer`，未清（`ngOnDestroy` 没有对应） |
| map-dataview | 20s | `getSleepingMarker`（`:1385-1387`）；另 `getTreeDataFromServer` 内部？无 | 无句柄 |
| map-dataview | 3s | `onFilter`（`:1388-1390`） | 无 |
| map-dataview | 5s | 组织机构 3D 弹窗在线状态（`displayOriMarker` true 时）（`:1391-1409`） | 无 |
| map-dataview | 3s（setTimeout 一次） | 3 秒后初始化 2D/3D（`:1271-1282`） | 无 |
| map-dataview | 20s（setTimeout 一次） | 首次延时重试图表/访客（`:1325-1342`） | 无 |
| device-dataview | 1s（setTimeout 一次） | 首次 `getCardRealData/getDeviceWorkOrders`（`:613-616`） | 无 |
| device-dataview | 5s | 7 个轮询请求（`:625-636`） | 局部 `oriTimer1`，未清 |
| 各页 | 视频 | `setTimeout 1500ms` 后 `switchMonitorSrcN(uid)`（map-location `:3035-3050`；map-dataview `:5085-5106`、`:5167` 等） | 无清除；组件销毁后仍可能 switch |

### 9.3 关键生命周期缺陷（聚合）

1. 定时器句柄局部化 + 无 `ngOnDestroy` 对应清理：销毁后仍调用 HTTP/引擎/DOM，导致重复数据、内存泄漏、弹 toast 等。Vue 重写需用统一 scheduler/AbortController 或在 `onUnmounted` 清理。
2. `abp.event.on` 永不 `off`：切换路由后再返回，会叠加 N 个处理器；每次位置消息被旧组件消费/写入旧数组/旧引擎。
3. 全局 `document.addEventListener`（右键菜单、视频拖拽、切换访客模式的 i 元素）每触发一次+1，不清理。
4. 大量 `setTimeout` 在回调前不验证组件存活/引擎是否初始化；组件销毁或 HTTP 回来前的 setState 对 Vue 需注意（但 Vue 一般安全，仍要 Abort）。
5. 视图切换后 SignalR 重连循环：`disconnect()` 设 willConnect=false 并 `stop()`；下一次组件 `init()` 重新 `abp.signalr.startConnection` 建新连接，但旧的 `onclose` 可能看到新 willConnect=true（共享 service 实例，上轮晚到的关闭事件会触发新的重连循环），有竞态。
6. map-location 的 1s/2s timeout 在 destroy 后仍执行；map-dataview 的 3s 模型初始化在快速切换路由后仍会对已销毁 DOM `document.getElementById('container')` 调引擎，风险高。
7. `cd.detach()` 在 map-location/data-view/device 的 destroy 调用，但没 reattach；如果组件被路由复用（目前没有 reuse），视图不更新。

---

## 10. SignalR、事件总线与轮询

### 10.1 四个 SignalR service 文件（实际使用与死文件）

`AppComponentBase`/地图组件 import 的服务取决于 import 路径；文件哈希：

| 文件 | 导出类 | 是否被 import | Hub 事件 |
|---|---|---|---|
| `src/app/main/map-location/maplocation.services.ts` | `MapSignalrService` | 是（map-location、data-view，`./maplocation.services`） | `getLocationMessage`、`statisticsMessage`、`getOfflineMessage`、`getShenYanHeartMessage`（`:53-70`） |
| `src/app/main/map-dataview/maplocation.services.ts` | `MapViewSignalrService` | 是（map-dataview，`:51`） | 同下（`getLocationMessage/statisticsMessage/getOfflineMessage/getShenYanHeartMessage`，`:53-70`） |
| `src/app/main/device-dataview/maplocation.services.ts` | `deviceViewSignalrService` | 是（device-dataview，`:58`） | 同上四事件（`:53-70`） |
| `src/app/main/map-location/data-view.services.ts` | `MapSignalrService` | 否（无 import） | 含 `getLocationXinLvMessage` + `FaceRecognitionMessage`（`:55-75`） |
| `src/app/main/map-dataview/map-dataview.services.ts` | `MapSignalrService` | 否 | 含 `getLocationXinLvMessage` + `FaceRecognitionMessage`（`:55-75`） |
| `src/app/main/device-dataview/device-dataview.services.ts` | `MapSignalrService` | 否 | 含 `getLocationXinLvMessage` + `FaceRecognitionMessage`（`:55-75`） |
| `src/app/shared/layout/themes/theme12/theme12.services.ts` | `AlarmSignalrService` | 是（theme12-layout，`:12,109`） | `alarmMessage`（`:52-57`），Hub `signalr-alarmLocation`（`:66`） |

- 哈希：三个死文件（data-view.services / map-dataview.services / device-dataview.services）完全相同（SHA256 前缀 `8B58202B8CEA`）；map-location/maplocation.services 与两个 `maplocation.services` 近似但不同（map-location 有 ShenYanHeart 无 XinLv；map-dataview/device-view 有 ShenYanHeart 无 XinLv；详见上表）。
- **事件名错配（重要）**：
  - 实际注入的 service 都不触发 `getLocationXinLvMessage`（`app.locationService.locationXinLvReceived`）或 `FaceRecognitionMessage`（`abp.locationService.FaceRecognitionMessage`）。因此：
    - map-location 监听 `app.locationService.locationXinLvReceived`？map-location 没有该监听，但监听 `shenYanHeartMessageReceived`（`map-location.component.ts:1182-1184`），这个由 service 触发 → 有效。
    - data-view 监听 `app.locationService.locationXinLvReceived`（`:1167`）→ **永远不触发**；监听的 `abp.locationService.FaceRecognitionMessage`（`:1395`）→ 永远不触发；无 `shenYanHeartMessageReceived` 监听。
    - map-dataview 监听 `app.locationService.locationXinLvReceived`（`:1469`）→ 永远不触发；`statisticsMessage1`（`:1788`）→ 没有 service 触发；`FaceRecognitionMessage`（`:1916`）→ 永远不触发；service 触发的 `shenYanHeartMessageReceived` 无监听。
    - device-dataview 监听 `locationXinLvReceived` 空回调（`:749`）→ 不触发；`FaceRecognitionMessage`（`:806`）→ 不触发；它注册了 `app.locationService.locationReceived`/offline/alarm.info/origin.update（有效，§6.2）。
  - 结果：心率/体温只在 map-location 生效（经 ShenYanHeart 事件，且仅 `!Is3DDisplay && IsOpenHeatRate`）；data-view/map-dataview 的心率代码是死代码。二道门 `FaceRecognitionMessage` 在三个页面都是死代码（data-view 模板甚至按 `FaceRecognition` 切分支，`FaceRecognition` 在默认配置 false）。若后端已改为发上面两个“新事件”，需同时修改 service 的 `connection.on` 名称（§15）。
- 三个实际使用的 service 几乎一致：`configureConnection(connection)` 保存 `locationHub`，定义 `start()` 循环 `connection.start()`，失败 `setTimeout(start,10000)`；`onclose` 重置 `isLocationServiceConnected=false`，若 `willConnect` 则 `start()`；注册 4 个 `connection.on`，触发 ABP 事件：
  - `getLocationMessage` → `app.locationService.locationReceived`
  - `statisticsMessage` → `abp.locationService.statisticsMessage`
  - `getOfflineMessage` → `abp.locationService.offlineMessageReceived`
  - `getShenYanHeartMessage` → `abp.locationService.shenYanHeartMessageReceived`
  （`map-location/maplocation.services.ts:18-70`）
- `sendCurrentMapID(oldMapid,newMapid,callback)`（`:73-96`）：连接未建立→warn“位置服务启动失败！”+callback；建立后 `locationHub.invoke('sendMessage',old,new)`；返回 truthy 结果时 `abp.notify.warn(result)`；catch 仅 log/回调。map-dataview 的 `mapNodeSelect` 调用它（`:912-916`）但 mapNodeSelect 不可达（§2.2）；map-location 的 `selectMaps` 走同一路；data-view 同样死。实际地图切换由引擎 `switchScene` 完成，**不调用 `sendMessage`**（map-dataview `ngModelMapSelect` `:8156-8178` 中没有 sendCurrentMapID）。因此“发送当前地图 ID 给后端”在真实 UI 路径上大多未发生，需确认是否影响统计/定位推送范围。
- `init()`（`:102-113`）：`willConnect=true`；`_zone.runOutsideAngular` 内先 `abp.signalr.connect()`（默认 `/signalr`，会 `invoke('register')`），再 `abp.signalr.startConnection(abp.appPath+'signalr-location', cb)`，成功 `.then` 触发 `app.locationService.connected`、设 `isLocationServiceConnected=true`；callback 里 `configureConnection(connection)` 注册事件。`configureConnection` 是否在成功后才调用？ABP 脚本在连接尝试时调用 `configureConnection`（`node_modules/.../abp.signalr-client.js:65-97`）；所以即使连接失败，事件已注册到失败的 connection 上。
- SignalR URL 构造：`SignalRHelper.initSignalR` 设置 `abp.signalr = {autoConnect:false, qs:'enc_auth_token=' + encodeURIComponent(cookie), remoteServiceBaseUrl: AppConsts.remoteServiceBaseUrl, url:'/signalr'}`（`REF:shared/helpers/SignalRHelper.ts:4-18`），动态插入 `<script src="${AppConsts.appBaseUrl}/assets/abp/abp.signalr-client.js">`（`:20-26`）；该脚本由 `angular.json:25-28` 从 `node_modules/abp-web-resources/...` 复制。ABP 的 `startConnection(url)` 会先 `if (abp.signalr.remoteServiceBaseUrl) url = abp.signalr.remoteServiceBaseUrl + url`，再追加 `qs`（`node_modules/abp-web-resources/Abp/Framework/scripts/libs/abp.signalr-client.js:65-73`）；所以完整地址为 **`{remoteServiceBaseUrl}{appPath}signalr-location?enc_auth_token={cookie}`**。默认 hub `abp.signalr.connect()` 用 `abp.signalr.url`（`'/signalr'`）→ `{remoteServiceBaseUrl}/signalr?...`（`:43-59`）。**`abp.signalr.connect()` 不幂等**：每次调用新建连接；地图 service 的 `init()` 与 theme12 AlarmSignalrService 的 `init()` 都调用，所以页面可能有 2 条默认 `/signalr` 连接 + `signalr-location` + `signalr-alarmLocation`。
- 重连/清理：`willConnect=false` 后 `locationHub.stop()`；`onclose` 仍会按 `willConnect` 决定重连；断线重连每 10s 无上限（`start` 递归）。`disconnect()` 不 `off` 事件、不注销 service 的事件，也不移除 ABP 全局事件。`onclose` 后 `isLocationServiceConnected` 在重连成功 `.then` 中设 true，但异常路径未设；`sendCurrentMapID` 可能误报未连接。
- `AppConsts.authorization.encrptedAuthTokenName='enc_auth_token'`（`REF:shared/AppConsts.ts:51-53`）；token 出现在 URL query，**会进入浏览器/服务器日志**（安全风险，ABP 旧版模式）。

### 10.2 ABP 事件（非 SignalR 直连）与 map 组件的契约

- map-location 注册：`app.locationService.locationReceived`、`abp.locationService.offlineMessageReceived`、`abp.alalrm.sos`、`abp.locationService.shenYanHeartMessageReceived`、`abp.alalrm.monitor`、`abp.alarm.info`、`abp.locationService.statisticsMessage`、`abp.origin.update`、`abp.light.open`（`map-location.component.ts:1136-1419`）。
- data-view 注册：`locationReceived`、`locationXinLvReceived`（死）、`offlineMessageReceived`、`alalrm.sos`、`alalrm.monitor`、`alarm.info`、`statisticsMessage`、`FaceRecognitionMessage`（死）、`origin.update`、`light.open`（`data-view.component.ts:1128-1409`），另 `statisticsMessage1`？data-view 未检查；它在 `:1395` 处理 Face。
- map-dataview 注册：`locationReceived`、`locationXinLvReceived`、`offlineMessageReceived`、`alalrm.sos`、`alalrm.monitor`、`alarm.info`、`statisticsMessage`、`statisticsMessage1`（死）、`FaceRecognitionMessage`（死）、`origin.update`、`light.open`（`map-dataview.component.ts:1417-1931`）。
- device 注册：`locationReceived`、`locationXinLvReceived`（空）、`offlineMessageReceived`、`alalrm.sos`（空）、`alalrm.monitor`（空）、`alarm.info`、`statisticsMessage`（空）、`FaceRecognitionMessage`（空）、`origin.update`、`light.open`（空）（`:638-816`）。
- 事件产生者（不在 map 组件内）：
  - `abp.alalrm.sos`/`abp.alalrm.monitor`/`abp.alarm.info`/`abp.light.open` 主要由 theme12-layout 的报警流程 `trigger`（`theme12-layout.component.ts:488-583`）；map-dataview `checkVideo()` 也会主动 `abp.event.trigger('abp.alalrm.sos',{mac})`（`:5918`，只在注释块中作为点击）——形成循环。
  - `abp.origin.update` 由组织机构维护页/其他组件触发（不在本报告）。
- 事件传参 `alalrm.sos` 在 theme12 中是 `mac` 对象（含 `alarmName,alarmTime,cmd,mac,alarmPersions,alarmPersionsCnt,alarmPoint,peopleMapCode,monitorStyle,...`，见 `theme12-layout.component.ts:411-583`）；map-dataview 的 SOS handler 用 `message.mac`（`:1510-1514`）；map-location 同（`:1172-1175`）；device 空。`alalrm.monitor` theme12 传 `mac` 对象（`alarmPoint:'x,y'`, `peopleMapCode`）；map-dataview 用它 `geo.alarmPoint.split(',')` 和 `getMapCode(item.map) ... parseInt(geo.peopleMapCode)+1`（`:1523-1559`）；map-location 只算出 `isCodeFull` 但什么也不做（`:1239-1251`）；data-view 同 map-dataview（`:1221-...`）。`abp.alarm.info` theme12 传单对象 `{generateTime,alarmType,relateInfo}`；另有历史数组（从 getAlarmHistories）触发 `abp.alarm.info`，map 监听同时处理数组/单对象（map-dataview `:1561-1639`；data-view `:1244-...`；map-location `:1253-1272`）。`abp.light.open` 无参，map 只写 localStorage `light=1`（模板没有用 `show_light_close` 的可见 UI）。
- ABP 事件总线无 off；一旦 map 页和 theme12 同时存活，theme12 触发一次 sos 会遍历所有历史 map 实例的 handler。`theme12-layout` 的 `ngOnInit` 订阅本身也不 off（`theme12-layout.component.ts:194-217`），且它的 `setAlarmMessage()` 在 `ngOnInit` 里注册，`ngOnDestroy` 仅断开 alarm hub（`:680-683`）。

### 10.3 theme12-layout 的跨模块依赖（必须纳入 Vue 重写）

- theme12 在 `getTreeDataFromServer()` 里调用 `OrganizationUnitServiceProxy.getOrganizationUnitsWithMarkers()`，并把 **原始 `result.items` 数组**写 `localStorage['markerTreeData']`（`src/app/shared/layout/themes/theme12/theme12-layout.component.ts:603-678`，写入在 `:611-613`）；它还构建自己的 TreeNode 保存到 `this.markerTreeData`（`:616-674`）。
- 读 `localStorage['markerTreeData']` 的代码：`AppComponentBase.getMarker/getDepartment`（`REF:shared/common/app-component-base.ts:209-235`）、`realtime-location.getTreeDataFromServer()`（`realtime-location.component.ts:101-158`）、theme12 自身 `:189`。`AppComponentBase.getMapCode/getMap/getAllMap` 读 `localStorage['layerTreeData']`（`:60-77`、`:177-208`），该键由 map-location/data-view/map-dataview 的 `getLayers()` 写。因此：
  - map 页面里的 `getDepartmentLabel()`（map-location `:4056-4067`、map-dataview `:6841-6844`、device `:1458-1461`）依赖 **theme12 的 markerTree 缓存**；如果实际 theme 不是 theme12 或 theme12 尚未完成请求，这些返回 `--`。
  - realtime-location 的“标签”树、AppComponentBase 的 `getMap`/`getMarker` 也依赖这两个 localStorage 键；**Vue 重写必须改为统一 store/服务，不能保留页面间 localStorage 约定**。
- theme12 的报警：`AlarmSignalrService.init()` 连接 `signalr-alarmLocation`，事件 `alarmMessage` 触发 `abp.locationService.alarmMessage`（`theme12.services.ts:52-73`）；`theme12-layout.component.ts:348-586` 的 `setAlarmMessage()` 注册该事件，处理 `notifymsg` 的字符串拼接（按 `cmd` 构造 `[cmd]|人员|报警名|mac|地图名|时间` 等）→ 写 `abp.alarm.info`、触发 `abp.alalrm.sos`/`abp.alalrm.monitor`/`abp.light.open`、音频 `audio.play()`；`monitorStyle` 的 5 位分别控制视频(0)/界面(1)/语音(2)/弹框(3)/声光(4)（`:520-547`）。`theme12` 的 `setAlarmMessage` 中还有未使用/被注释的 `isRejectAlarm`/角色显示区域逻辑（`:372-408`）。
- theme12 每 1s `now=new Date()` 的 `setInterval` 未保存/未清（`:220-222`）；`ngOnDestroy` 只 `clearInterval(this.timer)`（this.timer 从未赋值）；`getAlarmHistories()` 用 `AlarmHistoriesServiceProxy.getAll` 取当天未处理告警 → `abp.alarm.info` 前 6 条（`:689-706`）；`theme12` 在 `ngOnInit` 里保存 `currentTitle/systemTitle`、菜单/用户以及 `InstallationMode` 等。
- theme12 的 `getAlarmHistories()` / `setAlarmMessage()` 依赖 `this.markerTreeData`（原始缓存）与 `_olmapService.findTreeNodeRecursive(..., message.alarmPersions, PTreeFindIdType.MacID)`（`:417-423`）。**mac 与 identifyID 前缀假设**：theme12 用 `alarmPersions` 当 identifyID 去找（不加 mac 前缀）；map 的树节点 `locationMaker.identifyID` 是不带前缀的（§2.4）。这个是否一致需后端确认。
- theme12 菜单/路由标题、顶部时间、用户菜单、管理密码弹窗、灯控报警等不属于地图核心，但都包着 `<router-outlet>`，样式 `header` 绝对定位会遮住 map 顶层；`map-dataview/data-view` 的 `margin-top:60px` 就是为此。Vue 迁移需决定是否保留 theme12 作为全局 layout（建议保留为独立 shell，地图页作为子路由组件）。

---

## 11. API / 服务调用清单（按模块）

> 服务路径都来自生成 proxy（`REF:shared/service-proxies/service-proxies.ts`）或手写服务。`API_BASE_URL` 由 `root.module.ts:256-257` 用 `AppConsts.remoteServiceBaseUrl` 提供；部分手写服务直接拼 `AppConsts.lightServiceBaseUrl`。下表只列本 scope 组件**实际调用/保留调用**的方法，死方法也标注。

### 11.1 服务代理（remote service，路径前缀 `/api/services/app`）

| 调用方（行） | 方法（proxy 定义行） | HTTP path | 返回/用途 |
|---|---|---|---|
| map-dataview `:6364`；map-location `:3254`；data-view `:4165`；realtime `:70` | `LMapsServiceProxy.getMapList()`（`REF:...:12423-12474`） | GET `/LMaps/GetMapList` | `GetLMapForViewDto[]`；建 layerTreeData / realtime 图层 |
| map-location `:3338`；data-view `:4276`；map-dataview `:6475` | `OrganizationUnitServiceProxy.getOrganizationUnitsWithMarkers()`（`:16615-16665`） | GET `/OrganizationUnit/GetOrganizationUnitsWithMarkers` | `ListResultDtoOfMarkerOrganizationUnitViewDto`；树、人员元数据 |
| device `:1202` | `OrganizationUnitServiceProxy.getOrganizationUnitsWithGroups()`（`:16666-16716`） | GET `/OrganizationUnit/GetOrganizationUnitsWithGroups` | `ListResultDtoOfDeviceGroupOrganizationUnitViewDto`；设备树 |
| map-location `:3854`；data-view `:1743`；map-dataview `:2672` | `AStarDataServiceProxy.getAllLIst()`（`:1499-1551`） | GET `/AStarData/GetAllLIst` | `AStarDataForViewDto[]`；A* 网格 |
| map-dataview `:4832,:4880`；data-view `:3603,:3650`；map-location `:2862` | `IpCamerasServiceProxy.getAll(filter,lMapNameFilter,sorting,skipCount,maxResultCount)`（`:10968-11033`） | GET `/IpCameras/GetAll?Filter=&LMapNameFilter=&Sorting=&SkipCount=…&MaxResultCount=…` | `PagedResultDtoOfGetIpCameraForViewDto{items:[{ipCamera,lMapName}]}` |
| map-location `:3103`；data-view `:4018`；map-dataview `:6214` | `LocAlarmsServiceProxy.getAll(filter,alarmTypeFilter,maxBeginTimeFilter,minBeginTimeFilter,lMapNameFilter,sorting,skipCount,maxResultCount)`（`:12498-12573`） | GET `/LocAlarms/GetAll?...` | `PagedResultDtoOfGetLocAlarmForViewDto{items:[{locAlarm,lMapName}]}`（电子围栏） |
| map-dataview `:4866`；data-view `:3636` | `ExamineAreaSettingServiceProxy.getAll(sorting,skip,max)`（`:7755-7813`） | GET `/ExamineAreaSetting/GetAll?...` | `PagedResultDtoOfExamineAreaSettingDto`（考核区域） |
| map-dataview `:6452`；data-view `:4253` | `ExpireDayServiceProxy.getExpireDayByLight()`（`:8938-8990`） | GET `/ExpireDay/GetExpireDayByLight` | `number` 到期天数；`<7 && !=-1` 时 `this.message.info` 提示 |
| map-dataview `:8794`；data-view `:6260` | `DeviceInHandInfoServiceProxy.createAStarPath(input:CreateAStarPathDto)`（`:6705-6753`） | POST `/DeviceInHandInfo/CreateAStarPath` | `void`（A* 起终点） |
| data-view `:1659,:6513`；map-dataview `:9112`（未调用） | `ZH_WifiInfoServiceProxy.getAll(filter,sorting,skip,max)`（`:27449-27508`） | GET `/ZH_WifiInfo/GetAll?...` | `PagedResultDtoOfZH_WifiInfoDto`（WiFi 设备位置） |
| map-dataview `:8950`；device `:1714` | `AlarmHistoriesServiceProxy.getAll(filter,maxGenerateTimeFilter,minGenerateTimeFilter,alarmTypeFilter,isDealFlag,allAlarm,sorting,skipCount,maxResultCount)`（`:941-1010`） | GET `/AlarmHistories/GetAll?...` | `PagedResultDtoOfGetAlarmHistoryForViewDto` |
| device `:1100` | `AlarmHistoriesServiceProxy.getTodayDeviceStaticDataList()`（`:1062-1118`） | GET `/AlarmHistories/GetTodayDeviceStaticDataList` | `NameValueDto[]`（报警总量/当天/未处理/已处理） |
| map-dataview `:8994`；device `:1754` | `AlarmHistoriesServiceProxy.editlarmContentNoUer(input:UpdateAlarmContentByNoUserDto)`（`:1379-1429`） | POST `/AlarmHistories/EditlarmContentNoUer` | `void`（报警处理） |
| device `:1121` | `DeviceCardServiceProxy.getAll(filter,sorting,skip,max)`（`:5972-6031`） | GET `/DeviceCard/GetAll?...` | `PagedResultDtoOfGetDeviceCardForViewDto`（`deviceCardDto`） |
| device `:1135` | `DeviceLoraServiceProxy.getAll(sorting,skip,max)`（`:6831-6888`） | GET `/DeviceLora/GetAll?...` | `PagedResultDtoOfDeviceLoraDto` |
| device `:1148` | `DeviceGroupServiceProxy.getAll(sorting,skip,max)`（`:6203-6260`） | GET `/DeviceGroup/GetAll?...` | `PagedResultDtoOfDeviceGroupDto` |
| device `:1161` | `DeviceRealDataServiceProxy.getAllList(cardMac,allCardStatus,sorting,skip,max)`（`:7060-7120`） | GET `/DeviceRealData/GetAllList?...AllCardStatus=All&…`；`AllCardStatus.全部=2` | `PagedResultDtoOfDeviceCardRealDataDto` |
| device `:827` | `WorkOrderOnlineEditServiceProxy.getAll(minGenerateTimeFilter,maxGenerateTimeFilter,sorting,skip,max)`（`:27046-27107`） | GET `/WorkOrderOnlineEdit/GetAll?...` | `PagedResultDtoOfWorkOrderEditDto`（每项 `workOrderInfoDtos[]`） |
| dashboard `:350-352,363-364` 等 | `TenantDashboardServiceProxy.getDashboardData/getSalesSummary/getRegionalStats/getGeneralStats/getMemberActivity`（`:22964-23225`） | GET `/TenantDashboard/GetDashboardData?...`、`GetSalesSummary?...`、`GetRegionalStats`、`GetGeneralStats`、`GetMemberActivity` | DTO 见 §8；初始仅 `GetDashboardData(1)`、`GetRegionalStats`、`GetMemberActivity` |

**DataViewServiceProxy 详细（`REF:...:3541-4957`）**：

| 方法（定义行） | 参数/路径 | 组件调用（行）与用途 |
|---|---|---|
| `uplaodDataControlCard(mac,isOpen)`（`:3556-3610`） | GET `/DataView/UplaodDataControlCard?Mac=…&IsOpen=…` | 无调用（拼写保留） |
| `uplaodDataControlCardByNoPara()`（`:3611-3662`） | GET `/DataView/UplaodDataControlCardByNoPara` | map-dataview `:8754`（`UploadAlarm()`，从未从模板调用） |
| `getCustomerTodayInfo()`（`:3663-3714`） | GET `/DataView/GetCustomerTodayInfo` | map-dataview `:2703`，→ `TodayCurrentCustomer` |
| `getCustomerIsHaveTrace()`（`:3715-3773`） | GET `/DataView/GetCustomerIsHaveTrace` | map-dataview `:6159`（20s 轮询）→ `HistoryMarkInfos` |
| `getCustomerHistoryInfo(identityCardId,personName,bindTime)`（`:3774-3832`） | GET `/DataView/GetCustomerHistoryInfo?...` | map-dataview `:6094`（访客轨迹按钮）；device `:1013`（死方法）→ `HistoryMarkInfo` |
| `getPersonPositionIpCamera(markName)`（`:3833-3887`） | GET `/DataView/GetPersonPositionIpCamera?MarkName=…` | map-dataview `:5920`（`checkVideo`，当前模板仅注释块）→ `IpCameraDto` |
| `getAlarmPositionIpCamera(alarmId)`（`:3888-3942`） | GET `/DataView/GetAlarmPositionIpCamera?AlarmId=…` | map-dataview `:5873`（报警回放按钮）→ `string`（cameraCode） |
| `getPersonPositionFourIpCamera(mac)`（`:3943-3999`） | GET `/DataView/GetPersonPositionFourIpCamera?Mac=…` | map-dataview `:5820`（3D 人员点击/访客四路按钮）→ `IpCameraDto[]` |
| `getCustomerMacListBlackAndAlarm()`（`:4000-4059`） | GET `/DataView/GetCustomerMacListBlackAndAlarm` | map-dataview `:8297`（20s 轮询）→ `string[]`（3D 重点人员标签） |
| `getTodayCustomer(macAddrFilter,identityCardId,personName,bindTime)`（`:4060-4122`） | GET `/DataView/GetTodayCustomer?...` | 无调用 → `SingleCustomerInfo` |
| `getTodayCustomerList(filter,filterBlcakFlag,filterAlarmFlag)`（`:4123-4184`） | GET `/DataView/GetTodayCustomerList?...` | map-dataview `:8285`（访客列表）→ `CustomerInfo[]` |
| `getPersonTypeList()`（`:4185-4240`） | GET `/DataView/GetPersonTypeList` | map-dataview `:8352`（`getWorkTypeCharts`，当前模板/调用注释）；data-view `:5890`（getWorkTypeCharts，但调用在 ngOnInit/轮询里）→ `PersonTypeOnlineDto[]` |
| `getPersonCountChangeList()`（`:4241-4296`） | GET `/DataView/GetPersonCountChangeList` | map-dataview `:6852`（`getEnergyStatic`，未调用）；data-view `:4652`（getEnergyStatic，初始化调用）→ `PersonCountChangeDto[]` |
| `getInspectInfoList()`（`:4297-4352`） | GET `/DataView/GetInspectInfoList` | map-dataview `:8253`（未调用）；data-view `:5850`（初始化调用）→ `PersonTypeDto[]` |
| `getAlarmIsComplete()`（`:4353-4408`） | GET `/DataView/GetAlarmIsComplete` | map-dataview `:8377`（alarm circles）及 `:7104`（未调用）；data-view `:4903`（初始化调用）→ `AlarmIsComplete[]` |
| `getAlarmCountChangeDto()`（`:4409-4464`） | GET `/DataView/GetAlarmCountChangeDto` | map-dataview `:6978`（未调用）；data-view `:4778`（初始化调用）→ `AlarmCountChangeDto[]` |
| `getOverflowPeopleList()`（`:4465-4520`） | GET `/DataView/GetOverflowPeopleList` | map-dataview `:8816`（未调用）；data-view `:6282`（初始化调用）→ `OverflowPeopleDto[]` |
| `getDepartmentOnlinePeopleList()`（`:4521-4576`） | GET `/DataView/GetDepartmentOnlinePeopleList` | map-dataview `:7816`（`drawDepartmentChart`，未调用）；data-view `:5456`（初始化调用）→ `PersonTypeOnlineDto[]` |
| `getHeatMapInfoByPeople()`（`:4577-4628`） | GET `/DataView/GetHeatMapInfoByPeople` | 无调用 |
| `getHeatMapInfoByAlarm()`（`:4629-4684`） | GET `/DataView/GetHeatMapInfoByAlarm` | 无调用 |
| `getTransferControlInfo()`（`:4685-4736`） | GET `/DataView/GetTransferControlInfo` | 无调用 |
| `getAlarmCountChangeInfoDto()`（`:4737-4792`） | GET `/DataView/GetAlarmCountChangeInfoDto` | 无调用 |
| `getAlarmWarnDtos()`（`:4793-4848`） | GET `/DataView/GetAlarmWarnDtos` | 无调用 |
| `getProjectPersonCountChangeList()`（`:4849-4904`） | GET `/DataView/GetProjectPersonCountChangeList` | 无调用 |
| `getAlarmProjectDto()`（`:4905-4957`） | GET `/DataView/GetAlarmProjectDto` | 无调用 |

> 所有 DataView 方法都在本组件内以 `this._dataViewService.xxx(...).subscribe(...)` 使用，**没有统一错误处理/loading/取消订阅**（HTTP Observable 在组件销毁后仍可能回调）。

### 11.2 手写 light/home/monitor/outline 服务（实际路径）

| 服务.方法（定义行） | 实际 URL/参数 | 调用（行）/用途 |
|---|---|---|
| `ServicesLightService.getAllByDepartmentId(id)`（`REF:shared/service-light/service-light.ts:592-640`） | GET `{lightServiceBaseUrl}/api/services/app/Light/GetAllByDepartmentId?departmentId=…` | map-location `:1006`（左列表点击） |
| `ServicesLightService.getAllLight(allLightStatus,skipCount,lightMac,maxResultCount,controlTableId,lMapId)`（`:181-244`） | GET `/Light/GetAllList?AllLightStatus=…&SkipCount=…&MaxResultCount=…&ControlTableId=…&LMapId=…&LightMac=…` | map-location `:4085`（60s `getAllLights`，2,0,'',30000,-1,-1）→ `res.items[].{id,lightPosition,lightAddress,lightName,lightHeight,lightOpenOrCloseStatus,lightStatus,electricity,voltage,electricityConsumption,lMapId}` |
| `getAllLightToHome()`（`:534-588`） | GET `/Light/GetAll` | map-location `:3774`（`getLightAll` 分类列表）→ `lightListStatic[]`（`departMentId,sumLightNum,onlineRate,openlightsNumber,peopleLight,closelightsNumber`） |
| `getLightStatic()`（`:644-688`） | GET `/Light/GetOnlineLightAndControlTable` | map-location `:3996`（`getEquipmentStatic`）→ `{onlineLightCount,offlineLightCount,onlineControlTableCount,offlineControlTableCount}` |
| `getAllByLightName(name)`（`:958-985`） | GET `/Light/GetAllByLightName?LightName=…` | map-location `:4672`（搜索）→ `lightList[]`（`lightName,lightAddress,electricity,voltage,lightStatus,id`） |
| `editControl(input)`（`:250-302`） | 按 `input.type` 选 POST `/LightControl/OpenControl` / `CloseControl` / `ChangeOpenBrightingControl`；**发送前 `delete input['type']`** | map-location `:3902`（`openSingleLight` `{lightId,brighting:50,type:1}`）、`:3923`（close type:2） |
| `editControlType(input)`（`:422-473`） | POST `/LightControl/SwitchModeControl` | map-location `:3943,:3963,:4000,:4009`（单灯/全部切手动/自动，`{LightId,Mode}`） |
| `editControlAllLight(input)`（`:479-530`） | POST `/LightControl/OpenOrCloseAllLight` | map-location `:4048`（全开/关，`{isOpen}`） |
| `ServicesControlService.getAll(allControlTableStatus,skipCount,maxResultCount)`（`:1000-1054`） | GET `/ControlTable/GetAll?AllControlTableStatus=…&SkipCount=…&MaxResultCount=…` | map-location `:4324`（`getAllControls`，2,0,99）→ `res.items[].{controlTablePosition,controlTableAddress,controlTableName,controlTableStatus,departMentId}` |
| `ServicesEnergyService.getStatic()`（`:2476-2499`） | GET `/EnergyConsumption/GetEnergyConsumptionChart` | map-location `:4369`（须等 `lChartsIntance`）→ `{data,label}` |
| `ServicesAlarmControlService.getAlarmStatic()`（`:2244-2267`） | GET `/LightAlarmHistory/GetAllAlarmCount` | map-location `:4448`（`getAlarmList`）→ `[{alarmName,alarmCount,alarmType}]` |
| `ServicesAlarmControlService.getMarkersAlarmCount()`（`:2295-2318`） | GET `{remoteServiceBaseUrl}/api/services/app/AlarmHistories/GetAllAlarmCount` | map-location `:4477`（人员报警列表）→ `[{alarmName,alarmCount,alarmType}]` |
| `ServicesMarkersService.getMarksCount()`（`:2838-2882`） | GET `{remoteServiceBaseUrl}/api/services/app/LocationMarkers/GetMarksCount` | map-location `:4689`（总人数）→ number |
| `ServicesMarkersService.getMarksPieStatic()`（`:2883-2906`） | GET `/LocationMarkers/GetDepartment` | map-location `:4518`（`getLightOri` 饼图）→ `[{id,name,markNumber}]` |
| `ServicesMarkersService.getMarksByDepartment(id)`（`:2907-2934`） | GET `/OrganizationUnit/GetOrganizationUnitsWithMarkersByDepartmentId?DepartmentId=…` | map-location `:4571`（`getOriByDepartmentId`，当前无 UI 调用） |
| `ServicesHomeService.getRealMarkerLocatoin()`（`REF:shared/service-home/service-home.ts:69-113`） | GET `{remoteServiceBaseUrl}/File/GetRealDataList` | map-location `:1806`；map-dataview `:2782`（结果 `{values:[{macAddr,location:{dianLiang,…}}]}`）；data-view `:…` |
| `ServicesHomeService.getSleepRealDataList()`（`:117-161`） | GET `/File/GetSleepRealDataList` | map-location `:1650`；map-dataview `:2711,:2731`；data-view `:1774,:1794`（结果 `{values:[…]}`） |
| `ServicesHomeService.getOutLineMarkerLocatoin()`（`:21-65`） | GET `/File/GetOutLineDataInfo` | map-dataview `:8721`（离线位置；结果 `{values:[{mac,loc_x,loc_y,map_num}]}`）；data-view `:6195` |
| `MonitorService.switchMonitor(url,uid)`（`REF:shared/monitor/montior.ts:27-71`） | GET `http://{AppConsts.VideoServiceBaseUrl}/switch?url=…&uid=…` | map-location `:3071`；map-dataview `:6066` 等 9 路 `switchMonitorSrc` |
| `MonitorService.killMonitor(uid)`（`:76-119`） | GET `http://127.0.0.1:10006/kill?uid=…`（**硬编码 localhost**） | map-location `:3091`；map-dataview `:6084`；data-view `:4009`（`killMonitorProcess`） |
| `ServicesOutService.OutlineToken()` / `getOutDetail(mac)`（`REF:shared/service-outline/service-outline.ts:23-79`） | GET `/home/GetGZDtoken`（写 `localStorage['out']=token_type+'  '+access_token`）/ GET `/home/GetNewTrainTopicToUser?joySuchMac=…` | 均未调用；`_outService` 注入后未使用 |

> `AppConsts.lightServiceBaseUrl` / `remoteServiceBaseUrl` 的实际域名见 §0.2；`ServicesAlarmControlService.getMarkersAlarmCount` 与 `ServicesMarkersService.*` 把 remoteService 与轻量服务域名混用。`ServicesHomeService` 的 `baseUrl` 是 `API_BASE_URL` 注入值（`root.module.ts:256-257`），所以路径**没有** `/api/services/app` 前缀。`MonitorService` 的 `baseUrl` 字段未用于 URL；本地服务端口 `10006` 来自 `VideoServiceBaseUrl` 的端口部分还是硬编码，取决于分支。

### 11.3 DTO 与字段（按用途）

以下均在 `REF:shared/service-proxies/service-proxies.ts`（工作区对应文件为 NUL）。

- **地图元数据**：`GetLMapForViewDto{lMap:LMapDto}`；`LMapDto` 字段 `code,name,geoPointX,geoPointY,type,filePath,width,height,currentLeftTopY/X,currentRigthBottomY/X,cankaoCurrentLeftTopY/X,cankaoCurrentRigthBottomY/X,cankaoFullMapLeftTopY/X,cankaoFullMapRigthBottomY/X,relatedLeftTopX,relatedLeftTopY,relatedpRigthBottomX,relatedpRigthBottomY,horizontalSize,verticalSize,splitType,workShop,floor,id`（`:39100-39250`）；`splitType: MapSplitType` 0..7（`:39252-39261`）。
- **人员/组织**：`MarkerOrganizationUnitViewDto{parentId,code,displayName,markerTitleName,isMarker,markerId,locationMaker:LocationMarkerDto,imgUrl,lastModificationTime,lastModifierUserId,creationTime,creatorUserId,id}`（`:42524-42606`）；`LocationMarkerDto{code,name,workType,identifyID,phoneNum,idNumber,eduTime,jiaoDiTime,otherInfo,imgUrl,sex: Sex,outSiders,organizationUnitId,historyMacInfo,personType: PersonType,colorSetting,shapeSetting,deviceInHandInfoId,id}`（`:34714-34820`）；`Sex{男=0,女=1}`、`PersonType{员工=0,承包商=1,访客=2,司机=3,押运员=4}`（`:34822-34833`）。前端额外派生字段：`original`、`memberDianliang`、`memberSleeping`、`mapcode`、`onlineNum`、`totalNum`、`floorInfo` 等。
- **组织架构（device）**：`DeviceGroupOrganizationUnitViewDto{parentId,code,displayName,markerTitleName,isMarker,markerId,deviceCardDto:DeviceCardDto,lastModificationTime,lastModifierUserId,creationTime,creatorUserId,id}`（`:42652-42714`）；`DeviceCardDto{addTime,cardSN,cardName,loraId,organizationUnitId,id}`（`:32608-32653`）；`GetDeviceCardForViewDto{deviceCardDto,organizationUnitDisplayName,loraSN}`（`:32712-32754`）；`DeviceGroupDto{groupName,cardId1,cardName1,cardId2,cardName2,overDistance,intervalNum,id}`（`:32860-32922`）；`DeviceLoraDto{loraSN,loraChannel,loraIP,loraPort,loraNum,id}`（`:33248-33301`）；`DeviceCardRealDataDto{number,dayDate,cardIntervalNum,cardDistance,cardOverDistance,cardRSSI,cardSN1,card1Voltage,card1State,card1IsRunning,cardSN2,card2Voltage,card2State,card2IsRunning,create_time,allCardStatus,id}`（`:33462-33560`）；`AllCardStatus{离线=0,在线=1,全部=2}`（`:33408-33413`）。
- **工单**：`PagedResultDtoOfWorkOrderEditDto{totalCount,items:WorkOrderEditDto[]}`；`WorkOrderEditDto{addTime,orderGuid,workOrderInfoDtos:WorkOrderInfoDto[],id}`（`:51786-51840`）；`WorkOrderInfoDto` 字段见 §6.2（`:51486-51600`）。
- **摄像头/围栏/考核**：`GetIpCameraForViewDto{ipCamera:IpCameraDto,lMapName}`（`:37948-37986`）；`IpCameraDto`（`:31117-31195`）；`ListResultDtoOfGetIpCameraForViewDto/GetAll` 返回 `PagedResultDtoOfGetIpCameraForViewDto{totalCount,items}`（`:37900-37946`）；`IpCamerasServiceProxy.getAll` 的参数顺序见 §11.1。`GetLocAlarmForViewDto{locAlarm:LocAlarmDto,lMapName}`（`:39499-39537`）；`LocAlarmDto{name,alarmType,beginTime,endTime,overPersionCount,lessPersionCount,overSecond,regionGeojsonStr,gatherRadius,department,lMapId,monitorStyle,alarmDuration,colorSetting,fenceHeight,fenceOpacity,fenceOffset,isOpenAlarm,id}`（`:39539-39645`）；`AlarmType{非法闯入=0,非法闯出=1,区域超员=2,脱岗报警=3,全域聚集=4,SOS=5,休眠报警=6,工作报警=7,越界报警=8,滞留报警=9,静默报警=10,高风险闯入=11,净污区闯入=12,洗澡间滞留=13,超员缺员报警=14,交叉报警=15,超速报警=16,超时报警=17,跌落报警=18,人卡分离=19,超距报警=20,灭火器缺失=21}`（`:28628-28651`）。`ExamineAreaSettingDto{lMapId,name,regionGeojsonStr,colorSetting,lMapName,id}`（`:34400-34450`）。
- **告警**：`GetAlarmHistoryForViewDto{alarmHistory:AlarmHistoryDto}`（`:28520-28554`）；`AlarmHistoryDto{name,mac,generateTime,alarmType:AlarmType,relateInfo,alarmContent,isDeal,dealUser,dealDatetime,id}`（`:28556-28626`）；`UpdateAlarmContentByNoUserDto{id,alarmContent,alarmDealUser}`（`:28849-28891`）；`AlarmCountDtos{alarmName,alarmCount,alarmType}`（`:28893-28935`）；`NameValueDto`（用于设备统计）见 `GetTodayDeviceStaticDataList` 返回。
- **A***：`AStarDataForViewDto{tenantId,mapCode,aStarDataInfo,updateTime,gridSize,byteXLength,byteYLength,id}`（`:28937-28999`）；`CreateAStarPathDto{startPointX,startPointY,endPointX,endPointY,mapCode,macaddress}`（`:33192-33246`）。
- **访客/图表**：`TodayPeopleOnlineTypeInfo{todayOnlineSumCount,todayCurrentOnlineCount,todayOutlineCount,todayAlarmCount}`（`:30997-31043`）；`HistoryMarkInfo{mac,markName,startTime,endTime,personName,rfidId,bindTime,identityCardId,accessAddr,isLeave}`（`:31045-31115`）；`CustomerInfo{rfidId,identityCardId,accessAddr,identityType,bindTime,iconUrl,personName,isBlack,isAlarm,isLeave}`（`:31344-31434`）；`PersonTypeOnlineDto{label,labelCount,labelSumCount}`（`:31436-31478`）；`PersonCountChangeDto{dateInfo,personTypeDtos:PersonTypeDto[]}`（`:31480-31526`）；`PersonTypeDto{label,labelCount}`（`:31528-31566`）；`AlarmIsComplete{label,completeCount,noCompleteCount}`（`:31568-31610`）；`AlarmCountChangeDto{dateInfo,alarmIsCompletes:AlarmIsComplete[]}`（`:31612-31658`）；`OverflowPeopleDto{label,onlineCount,highLimitCount,overflowCount}`（`:31660-31706`）；`SingleCustomerInfo`（`:31202-31250`，未用）。
- **WiFi**：`ZH_WifiInfoDto{deviceMac,deviceName,addTime,colorSetting,shapeSetting,mapCode,devicePointGeojsonStr,remake,ssid,signalIntension,channel,id}`（`:...` 见 `service-proxies.ts` 中 `ZH_WifiInfoDto` 定义）。
- **dashboard**：见 §8。

### 11.4 上传、下载、文件与外部链接

- 范围内**没有上传控件/上传 API 调用**（`upload` 只在样式/注释中出现；`UploadAlarm` 方法名不代表文件上传）。
- data-view 模板唯一主动文件下载：`ffmpegPlugAddress = AppConsts.remoteServiceBaseUrl + '/Fileuploaded/ffmpeg-server.zip'`，非 Mac 点击下载本地视频转码插件；Mac 显示“插件目前只支持 Windows”（`data-view.component.ts:274`；`data-view.component.html:185-188`）。map-dataview 模板把这段注释掉（`:337-340` 等），map-location 没有。
- `AppConsts.HKCameraUrl` 的 HK 摄像机页面（`realDataVideo.html`、`ReViewVideo.html` 等相对名称）与 `../../../assets/demo*/app/demo*.html` 的演示 iframe 是外部/静态页；**它们的实际文件在本仓库 assets 是否齐全无法确认**（`src/assets/demo`、`demo1` 等目录存在，但未逐一验证）。
- 视频数据流不是文件上传/下载，而是本地 WebSocket 服务 `WSAvcPlayer.connect(monitorSocket)` + HTTP `MonitorService.switchMonitor/killMonitor`；`monitorSocket = 'ws://' + AppConsts.VideoServiceBaseUrl`（`initVideoServer1`，map-dataview `:1995-2009`）；`MonitorService.killMonitor` 硬编码 `http://127.0.0.1:10006/kill`，说明安装后的本地转码服务监听 10006，与 VideoServiceBaseUrl 的配置可能不一致（配置里 dev 为 `192.168.31.61:10006`，switchMonitor 用 IP 而 kill 用 localhost；若服务在另一台机器，kill 会失败）。本地服务安装包下载链接 `Fileuploaded/ffmpeg-server.zip` 是唯一可下载文件。
- 人员头像 `imgUrl` 拼接 `AppConsts.remoteServiceBaseUrl`（map-location `:2828`、`:1712`、`:1735`；map-dataview `:4798`）；缺省 `/assets/images/head.png`；浏览器直接加载，无鉴权 header；若文件路径需要 token 可能失效（未验证）。
- `AppConsts.authorization.encrptedAuthTokenName` / SignalR qs token 见 §10.1（URL query，安全提示）。
- `map-dataview` 的 `getDeviceList()` 若将来调用 `ZH_WifiInfoService.getAll` 也只是 JSON，无文件下载；`ServicesOutService.getOutDetail` 未调用。

---

## 12. 主题、样式、UI 组件与可访问性

- 全范围大量使用 NG-ZORRO（`nz-icon`, `nz-radio-group`, `nz-progress`, `nz-carousel`, `nz-tag`）、PrimeNG（`p-dialog`, `p-tree`, `p-dropdown`, `p-table`, `p-contextMenu` 及 `ngx-bootstrap` modal 的 `bsModal`）、`perfect-scrollbar`、ECharts `ngx-echarts` `[options]` + `(chartInit)`。这些库要在 Vue 重写中逐一替换（Naive UI/Element Plus + ECharts/`vue-echarts` 等）。
- 样式文件：
  - `map-location.component.scss` 1031 行、`data-view.component.scss` 1376 行、`map-dataview.component.scss` 5016 行、`device-dataview.component.scss` 5207 行；无媒体查询（§1.2）。`map-dataview`/`device` 中存在大段重复 `.highDefinition`（2x 尺寸）样式（`map-dataview.component.scss:2532-...`），但模式死。
  - `ol.scss` 3 份哈希完全相同（OL 6 自带样式）；`mainCore.scss` 3 份哈希完全相同（`.ol-popup` 等）；均属死代码/可去重。
  - 公共 `.clear_fix`、`.map_main` 等在各页重复；`device` 的 5207 行 SCSS 包含大量未用 `.model_operate/.footer_tool_chen` 等地图样式。Vue 重写应抽公共 layer/面板样式，删除设备页无用的地图 CSS。
  - `highDefinition` 的 `:host >>> .highDefinition .ui-dropdown` 选择器依赖根 class 作为祖先，同样不匹配（[ngClass] 与 .home_main 同元素）；移动端/高 DPI 都不生效。
- 可访问性：大量 `<i (click)="...">` 无 `tabindex`/`role`/键盘支持；无 `aria-label` 的图标按钮；输入框 placeholder 基本可用；`p-tree` filter 有 placeholder。没有键盘导航/焦点陷阱；视频弹窗/告警处理用 `div`，非 dialog role；`bsModal` 有 `role="dialog"` 但内部表单 `(ngSubmit)="save()"` 而该类没有 `save()`（elec-model 模板 `:5`，仅 `close()`；若回车提交会有问题）。
- `elec-model`（map-location）与 `elec-model-info`（map-dataview）是同一功能的两个副本：`appElecModel` 选择器同名，字段 `active/table_data`，`show(item)`/`close()`/`formatMac()`；模板都是 `p-table` + 姓名/mac/状态（`sleepMark===1?'休眠':'在线'`），`formatMac` 截掉前 3 个字符（`:55-58`）。但两个组件的模板/类文件哈希不同（仅类名/模板路径/文件名差异，内容近似）；当前 map-location 模板未引用 `<appElecModel>`，map-dataview 模板也没有引用（`@ViewChild('appElecModel')` 存在但没有模板标签）→ **elec-model 在两个页面均不可见**；`showElectricModel()` 实际用另一个 `p-dialog` 显示 `electronTemp` 文本。属于未完成的迁移残留。

---

## 13. 重复代码、死代码、跨依赖与安全/维护风险

### 13.1 重复/复制关系（含哈希）

- `map-location`、`map-dataview`、`device-dataview` 的 `ol.scss` 完全一致（SHA256 前缀 `09BA5EEA5F15`）；三份 `mainCore.scss` 完全一致（`089E0727A40B`）。
- 三个死 SignalR 文件 `data-view.services.ts`（map-location）、`map-dataview.services.ts`、`device-dataview.services.ts` 完全一致（`8B58202B8CEA`）；`map-location/maplocation.services.ts`（`03E8C46748FC`）与 `map-dataview/maplocation.services.ts`（`6FF9E198BE02`）、`device-dataview/maplocation.services.ts`（`6C7280CB4CD3`）仅类名/事件极少量差异（见 §10.1）。
- `map-dataview.component20250927.html` 与 `map-dataview.component通用版本.html` 完全一致（`A524A139BCAB`），均 787 行，是当前 777 行模板的较早版本（多了访客面板的 `display:none` 版本、人员类别/趋势图等；当前模板删除/注释了一部分）。均未被路由/`templateUrl` 引用，是归档残留，建议删除/移出构建。
- `device-dataview.component.ts` 的 1773 行中，地图/视频/图表相关方法与字段大量逐字复制自 map-dataview/data-view（如 `getIpCamerasInit`、`showVideo`、`dealMarkerLocation*`、`getMapByCode/selectMaps`、`getAlarmNearlyDaysCharts` 等），但模板没有地图/图表/视频入口，函数不会被调用（可通过 `ngOnInit`/模板引用确认）；仍是构建产物体积。
- `data-view` 与 map-dataview 是“同一产品的两代实现”：二者都包含 `getTreeDataFromServer`、`coordConversion`、`isSuperUser`、`setTreeInfo`、`getTreeDataFromServer1`、`getIpCameras*`、`selectMonitor*`、`initRegionData`、`contextMenu`、`handleClickMenu`、`getAlarmIsComplete` 等大量近乎同名同构函数；map-location 又是再早一代（灯控/数字牌为主，无访客）。三份总计 ~20,500 行 TS、7,600+ 行 SCSS、约 1,500 行 HTML（不含归档模板），**重写前应选一个主版本（建议 map-dataview + 从 map-location 移植灯控面板）并归档其余**。核对：`map-location.component.ts` 4872 行，`data-view.component.ts` 6532 行，`map-dataview.component.ts` 9140 行，`device-dataview.component.ts` 1773 行。
- `chart/charts.ts`（34,024 字节）与 `chartData/charts.ts`（26,097 字节）两套图表 options 并存；map-location/data-view import 前者，map-dataview import 后者（部分）；同名/同用途配置重复维护。

### 13.2 死代码/未接线的明确清单

- 三页的 OpenLayers Map/ImageLayer/Overlay/Select 代码（§2.2）；`mapNodeSelect/selectMaps/initMapSelect`（除 map-location SOS 路径外）。
- `map-location` 的 `getIpCameras()`/`getIpCamerasInit()`（未调用）；`showVideo()` 调用了但无 canvas；`getDormatMarker` 开关无 UI；`getShowMergVideo` 系列 map-location 没有视频；`getLightOri` 与 `getEnergyStatic` 初始竞态；`getEquipmentStatic` 依赖轮询；`getMapByMapId` 仅在 `getAllLights` 用。
- data-view 的 `load3dModels` 的 ZHWifi 之外的 `THREE_APP` 路径在 prod 2D 配置下不跑；心率/Face 事件死；OL 死；部分图表在 `dataView=true` 调用但 `aChartsInstance` 可能未初始化。
- map-dataview 的 `load3dModels`（旧）、`statisticsMessage1`、`FaceRecognitionMessage`、`locationXinLvReceived`、`getExamineArea`、`getInspectsCharts`/`getWorkTypeCharts`/`getEnergyStatic`/`getAlarmNearlyDaysCharts`/`getCurrentDayAlarmCharts`/`drawDepartmentChart`/`handlerOverFlowPerson`（调用/模板均注释）、`contextMenu`/`#cm`（无树入口）、`getDeviceList`、`getDeviceWorkOrders`（不在该文件）、`uplaodDataControlCardByNoPara`（无模板触发）、`getPersonPositionIpCamera`（`checkVideo` 仅注释块）。
- device 的 `getIpCamerasInit`/`showVideo`/`dealMarkerLocation`/`getMapByCode/selectMaps/getTreeDataFromServer1`/图表/视频/地图模型字段全部不可达；`getDataByCardSN` 无调用；`onFilter` 每 3s 运行但 `setControl` 注释；`showMarkerModel`/`showHistoryTrace` 无模板入口。
- dashboard 的所有图表 helper 不可见（模板无 DOM），只有 3 个 HTTP 请求发生。
- `ContextMenu` 自绘菜单的 `display:false` 字段无效（`REF:app/shared/common/menu/index.ts:19-49`），map-location 的“严控”菜单项当 `personControlData` 离线时仍可点，仅由 onClick 内再检查（`:4606-4649`）；与代码意图可能不符。
- `ModelMapping`、`ModelMapping` import、`extent`/`projection`（dashboard）、`curveBasis`（dashboard）等未使用符号；`Console`/`random` import 在某些文件也未使用。

### 13.3 安全/合规提示

- `map-dataview.component.ts:9133-9137` `login()` 内硬编码了账号/密码/IP（`pdfygl` / `Admin123456` / `172.21.172.214`），虽当前只赋值未发请求，但已进入源码/构建产物，应立即删除并轮换凭据。
- 仓库 appconfig 中包含内网/公网 IP、摄像机服务地址、`lightServiceBaseUrl` 等（`REF:assets/appconfig.json`）；属于配置外泄风险，非本次修改可解决。
- SignalR token 放 query string（§10.1）；摄像头 iframe URL 带 `cameraCode` 明文（`map-dataview.component.ts:5061-5066`、`:5886-5890`），是否要求鉴权由外部服务决定。
- 多处 `innerHTML` 拼接人员 label/姓名（`htmlMarkerInfo/htmlDefaultMakerInfo`，map-location `:1710-1776`）：**姓名、部门、otherInfo 等来自后端，直接进入 innerHTML，存在 XSS 风险**；Vue 重写应使用文本插值/DOM API，避免 `innerHTML`。此外 `alert()`/`confirm()` 大量使用（同步阻塞）。
- 当前 appconfig 使用 http 明文（`REF:assets/appconfig.json`），远程服务/摄像机/ws 均为 http/ws；Vue 版应评估 HTTPS/WSS、CORS 与混合内容。

### 13.4 可测试性

- 仅有的 spec 文件是默认 25 行的“should create”测试（map-location、elec-model、data-view 未见 spec、map-dataview 无 spec、device 无 spec、realtime 有 25 行默认 spec）。没有针对地图/坐标/筛选/数据流的测试。
- 大多数业务逻辑依赖 `document`、`localStorage`、私有引擎和 HTTP，无法单测；`ArrayToTreeConverterService` 的 `parentId=null` 根筛选可单测（`REF:shared/utils/array-to-tree-converter.service.ts:7-41`）。
- 现有 `map-dataview.component.spec.ts` 不存在（仅两个模板归档）；因此组件改动无回归网。

---

## 14. Vue 重写建议与风险（按优先级）

### P0（必须先决，否则会重写错或带病上线）

1. **确认实际主题/config**：目标租户是否用 theme12（决定 markerTreeData 缓存与报警事件是否存在）；生产构建使用 appconfig.production（缺 3D/热力/控制等 flag）还是手工配置；目标后端实际下发 2D 还是 3D 字段（`mapcode/x/y/dianLiang` vs `MapCode/DataX/DataY/DataZ`）。先采集 1 个租户的 `getLocationMessage`/`statisticsMessage`/`alarmMessage` 样本与 `getOrganizationUnitsWithMarkers` 样本（含 marker 的 `id` 是否为 0、mac 是否带前缀、`AlarmIsComplete.label` 是否匹配 `AlarmType` 名）。
2. **选一个主地图页**：建议以 map-dataview 为主（新 3D htengine3d、告警/视频/访客完整），把 map-location 的灯控/统计面板作为可选模块迁移，data-view 仅作旧行为参考；device 独立为“设备数据页”。否则三套坐标/事件/样式会继续分叉。
3. **封装引擎适配层**：为 2D `Starter2d` 与 3D（htengine3d / 旧 Starter）定义 TypeScript 接口（`init(container,options)`, `setScene`, `setPoints(PointInput[])`, `offline(id)`, `setPersonInfo`, `showPersonLabel`, `openFence/cancelFence`, `on(event,handler)`, `dispose()`），Vue 组件只依赖接口与适配器，避免模板里出现 `THREE_APP3D.xxx`。私有混淆 JS 无法审查，需把资源、着色器/模型、坐标系语义（尤其 `MapCode` 的 1 基/0 基）写成契约测试。
4. **坐标模型统一**：定义 `MapPosition {mapCode:number; x:number; y:number; z?:number}`；明确 2D 为左上原点像素、3D 为引擎坐标、`heightScale` 由配置；`splitType` 和 `related*` 的 `GetMasterPoint` 公式移植时加基准用例（0..7 宫格）。不要在组件里继续复制 `extent[3]-y` 逻辑。
5. **数据契约与后端联调**：明确 `aOriginalMarker` 白名单 bug（id===0）、`macAddr` 前缀、`isOnline/statistics` 形状、`ElectricCount` 字符串拼接、`getTodayCustomerList` 返回值可能为数组还是分页；地图元数据 `getMapList` 与引擎模型列表不是同一套 ID，Vue 需要一张 `mapBusinessCode ↔ engineSceneId` 的显式映射表（现有 `my_model_px_switch` 重复 push 且两套语义混用）。
6. **安全**：删除硬编码凭据（map-dataview `login()`），统一改为环境配置/后端设置；以 Vue 文本插值替代 `innerHTML` 拼人员信息；不要在新前端把 auth token 拼到 SignalR query（升级到支持 header/accessTokenFactory 的 SignalR 客户端需后端配合）。

### P1（功能重写的基本结构）

7. **状态层**：Pinia（或等效）按域拆分：`auth/config`、`organizationStore`（树 + rawItems + 在线计数，取代 localStorage 的 markerTreeData/layerTreeData 双缓存）、`mapStore`（maps/engine scene map、selectedMap、projection/pixel to master）、`realtimeStore`（位置/离线/人员 meta）、`alarmStore`、`visitorStore`、`videoStore`、`deviceStore`。用 `Map`/规范化 id 存储，避免每次全树深拷贝和 `data.filter` O(n²) 的 `setTreeInfo`。
8. **实时客户端**：一个 SignalR 客户端管理器（`@microsoft/signalr` 升级或有版本兼容方案），集中注册 location/alarm 两个 hub；事件 schema 用 zod/io-ts 校验；重连退避、订阅在 `onScopeDispose` 释放；不要每个页面 `abp.signalr.connect()` 两次。HTTP 轮询迁移为有生命周期的 `usePolling`（AbortController + visibilitychange 暂停）。保留“20s/5s/3s”的轮询频率需与后端确认是否仍需要（若 SignalR 已推统计，可降频/移除）。
9. **统一实时载荷适配**：写出 normalizer 同时兼容旧 2D 字段与 3D 字段、mac 前缀、大小写、字符串化 JSON；对缺失字段给出可观测错误，而非 `parseInt(undefined)`→NaN。把 `aOriginalMarker` 白名单逻辑移除或修成真正的“已录入标签集合”。
10. **地图 UI**：左右面板、底部模型条、访客面板、顶部工具条做成组件；固定 1360 min-width 的 theme12 shell 要么保留并加 scale，要么重做成响应式网格（需要产品确认目标屏幕分辨率）。删除 `highDefinition` 死模式或正确实现（模板/样式修好）。
11. **视频**：抽 `VideoService`：WSAvcPlayer（本地 WS）与 iframe（宇视/HK）为两种 provider；统一 1 主 + 4 弹窗 + 四路附近，明确谁负责 `MonitorService.killMonitor`；路由离开/`onUnmounted` 必须关闭所有 wsavc 与本地进程；避免在 Vue 中使用 `document.getElementById`；`dialog_video` 用 Teleport + 组件状态（位置/尺寸）管理拖拽和打开数（目前 4 个弹窗彼此独立但没有统一上限检查）。
12. **告警**：从 theme12 的字符串拼接事件中抽离 `AlarmEvent` 类型；在 Vue 报警 store 中解析 `alarmMessage` 的 `cmd/alarmName/alarmPersions/...`，统一生成 UI 提示/声音/视频联动/声光标志；现有 `monitorStyle` 5 位语义可保留但需文档化。`abp.alalrm.sos`/`alarm.info` 的真实载荷需与后端对齐（目前接口是“多态”的：数组/单对象/字符串）。
13. **权限**：现在所有地图路由 permission 为空、`IsIframe` 可绕过登录、`PermissionView` 仅用于隐藏灯控弹窗；Vue 版要求显式的路由 meta/permission 检查，不要沿用 dev Iframe 免登录配置作为生产默认。
14. **文件/下载**：仅保留 ffmpeg-server.zip 下载链接（改为显式配置/后端接口），确认是否需要鉴权；删除 `ServicesOutService` 的死注入/死调用或迁移其使用方（目前未调用）。

### P2（清理/质量）

15. **清理死代码**：三套 OL 地图/Overlay/Select/GeoJSON 读取（§2.2）、死 SignalR 文件、旧 `load3dModels`、旧图表调用、device 大段复制的地图代码、两个 elec-model 组件（如果确认不显示，则删除 `@ViewChild` 和 p-dialog 残留）、两个归档 HTML、重复 SCSS/OL CSS。Vue 新项目不建议直接搬这三份 20k 行 TS。
16. **CSS 去重与可读性**：本报告所在范围的 CSS 总行数约 12,600 行；将视觉变量（#000F2A 背景、#00B3FF 高亮、440px 侧栏、字体 Microsoft YaHei/Arial）抽建 token；删除重复 `.highDefinition` 块；用按组件拆分的 SCSS/`<style scoped>`；地图 CSS 与 theme12 header 的 `z-index`/`margin-top` 约定写入文档。
17. **可访问性与国际化**：为图标按钮加 `title`/`aria-label`，把音频/alert/confirm 改为无障碍的 toast/dialog；`Members/Roles` 等本地化字符串保留；`Copyright` 来自 `AppConfig:Copyright`（`map-dataview.component.ts:1063`），不要硬编码公司名。
18. **测试**：用录制的事件 JSON 跑 normalizer/坐标换算/树计数/A* 解码/访客筛选的单元测试；对视频 provider 用 mock；对 dashboard 若保留则用真实 DTO 快照测试（目前没有可见 UI，可先删路由页或重做）。补 `locationXinLvReceived`/`FaceRecognitionMessage`/`statisticsMessage1` 的契约测试以防再次出现“监听的名字和发的不一致”。
19. **可选的架构决策**：如果未来要完全摆脱私有引擎，可把 2D 引擎接口替换为 OpenLayers（静态图 + VectorLayer/Feature + 自研标签/围栏/聚合），3D 替换为 three.js/htengine3d 的公开 API；但当前 OpenLayers 代码没有完成初始化/绘制，不能假设“切回 OL 就能用”。3D 模型（location2..12/自定义 glb）与 `heightScale`/A* 逻辑是最大迁移不确定项。

### 14.1 建议的 Vue 抽象（可直接作为规格起点）

```ts
interface MapScene { id: number; code: number | string; label: string; visible?: boolean; }
interface MapPoint { id: string; scene: number; type: string; x: number; y: number; z?: number; height?: number; connect?: boolean; }
interface Map2DEngine {
  init(container: HTMLElement, opts: {basicPath: string; threshold?: number}): Promise<MapScene[]>;
  changeScene(scene: MapScene): void;
  setPoints(points: MapPoint[]): void;
  offline(id: string): void;
  setPersonInfo(info: PersonInfo): void;
  showPersonTag(info: Tag): void; cancelPersonTag(id: string): void;
  drawFence(fence: Fence): void; cancelFence(id: string): void;
  reset(): void; dispose(): void;
}
interface Map3DEngine extends Map2DEngine {
  previousLevel(): void; resetView(): void; applyRotate(opt: {speed: number}): void; stopRotate(): void;
  openFence(fence: Fence3D): void; closeFence(id: string): void;
  monitorTo(p: {id: string}, cb: (r: unknown) => void): void; cancelMonitorTo(...args: unknown[]): void;
  showBuildLabel(): void; cancelBuildLabel(): void;
}
```

（这只是从调用面归纳的契约，不代表现有引擎真实实现；`monitorTo/cancelMonitorTo` 等参数在不同旧版本中不一致，需以实际 3D 版本为准。）

---

## 15. 无法从仓库验证 / 需后端或运行时确认

1. **真实租户的主题**（`App.UiManagement.Theme`）：本仓库无法确定是否 theme12；非 theme12 时 `markerTreeData` 缓存不会由布局写入（realtime 标签树、AppComponentBase.getDepartmentLabel 会空/`--`），且报警事件链缺失（依赖 theme12 的 `AlarmSignalrService` + `setAlarmMessage`）。
2. **实际部署用 appconfig**：`appconfig.production.json` 缺少大多数地图功能键（§0.2）；生产构建若用它，3D/热力/控制权限等全部是 false，与开发 `appconfig.json` 完全不同。`appconfig.json` 中 `remoteServiceBaseUrl/lightServiceBaseUrl` 指向内网 IP，也可能是占位/历史值，实际环境无法验证。
3. **backend 字段语义**：2D `mapcode` 与 3D `MapCode` 是否同一编号空间（map-location 2D 直接用 `mapcode` 当场景号；3D 要查 `my_model_px_switch`；map-dataview 3D 又先 `MapCode-1`）；`DataX/DataY/DataZ` 单位；`AllMarks` 是否数组/对象；`DistanceNumber/OperationTime` 的真实含义（代码读取但未用于展示，map-dataview `:3386-3387`）。这些决定 §14 的坐标适配。
4. **`aOriginalMarker` 的 `id===0` 条件**（§3.3/§5.3/§6.2）：若 `getOrganizationUnitsWithMarkers` 的 marker 行 `id` 不是 0，则白名单只有根组织/少数行，实时位置被丢弃。需要真实接口响应确认；也应检查是否另有代码（未在范围）写 `aOriginalMarker`（本范围无）。
5. **设备 `macAddr` 前缀**（§6.2）：device location 原样用 `message.macAddr` 查 `cardSN`；map 人员用 `.substring(3)`；无法单凭代码判断设备 hub 消息是否含 `mac` 前缀。`geo.Card1Voltage/DataX` 的字段来源（设备消息还是人员消息复用了)`也未验证。
6. **SignalR 事件名**：实际注入的三个 service 没有 `getLocationXinLvMessage`/`FaceRecognitionMessage` 的 `connection.on`，但页面各自监听 `locationXinLvReceived`/`FaceRecognitionMessage`（§10.1）；`statisticsMessage1` 更是没有任何 service 注册。除非服务端/其他未读代码另行触发 ABP 事件（范围内没有），这些监听收不到。需确认是否早已删掉订阅（旧文件残留）或应在实际 service 中增加。`getShenYanHeartMessage` 与 `getLocationXinLvMessage` 谁是当前后端协议也需确认。
7. **主题12 `abp.locationService.alarmMessage` 的 `mac` 载荷**：`theme12-layout` 读取 `alarmPersions/alarmPersionsCnt/peopleMapCode/peopleMapName/alarmPoint/monitorStyle/cmd` 等（§10.3）；实际字段是否存在/大小写由后端决定，仓库不能验证。`abp.alalrm.sos` 与 `abp.alalrm.monitor` 的触发/参数顺序也有历史遗留（有些页面传字符串，有些传对象）。
8. **htengine3d / Starter / Starter2d 的真实行为**：`src/assets/src/js/start.js`、`EngineFile/js/starter.js` 等为混淆压缩单行，无法静态审查；`node_modules/htengine3d` 的 d.ts/实现未逐行核对；glb/场景资源是否完整、`initEngineContainer` 回调字段（`res.data[]` vs `mapnum/cn_name`）的实际版本差异、`switchScene({map})`/`{sceneName}` 参数差异、`cancelMonitorTo` 的参数是对象还是回调等，均需运行验证。
9. **`getTodayDeviceStaticDataList` 的返回**是不是 `NameValueDto[]`（proxy 声明如此）；设备页按 `name=='报警总量'` 等中文名匹配，若后端本地化/改名就全部为 0。
10. **`AlarmIsComplete.label` 是否等于 `AlarmType` 中文名**（§5.4）；否则圆环点击过滤为空。圆环 `nzPercent` 用 `labelCount` 是否是百分比（从 DTO 与合计逻辑推断为计数，但没有后端语义说明）。`AlarmType` 枚举有 0..21，而 theme12 只处理其中 0,1,2,3,4,5,6,8,9,10,19，其余类型会被默认 `Atype=0`（`theme12-layout.component.ts:551-583`），属于可能的语义丢失。
11. **`getMapList()` 的实际 `type` 值、`filePath` 是否带域名、`width/height` 与地图图片真实像素是否一致**：本范围代码假定 type=0 总图/其他为子图、图片 `width/height` 定义像素 extent，但无样例数据验证；`realtime` 未拼 `remoteServiceBaseUrl` 而 map 拼了，两者对外部 URL 的假定也可能不同。
12. **`panel`/“车间列表”数据**：map-location 使用 `LMaps` 的 `name` 作为“车间”标签（`getMapLabel` 用 `this.getMap(mapId)`，进而 `getDepartmentLabel` 依赖 localStorage）需要分类字段 `lMap.name`/`type` 的实际值；目前不能确定名字是否真是“车间”而非“楼层”。
13. **template `(contextmenu)="contextMenu(...)"` 的 device 页是否会报错**：JIT 下 Angular 会在事件绑定时取不到属性；若生产构建开启 AOT/fullTemplateTypeCheck，理论上编译期报错。我们未运行 `ng build` 验证；结论是“源码没有定义该方法”。
14. **CSS 可见性**：`dialog_video` 系列/告警处理面板是否有其他全局样式默认隐藏（各组件 SCSS 无 `display:none`；可能在 `styles.css` 或 `theme12-layout.less` 中有，但 `styles.css` 原为 NUL，参考可读；本次未发现 `dialog_video` 等选择器的默认隐藏规则）。因此不能仅凭 TS 变量断言它们何时可见；需要在运行环境检查。
15. **实际后端可访问性/鉴权**：`appconfig` 中的 IP/端口、`http://127.0.0.1:10006` 本地 ffmpeg 服务、HK 摄像机 URL、`tileset.json` 服务、ABP 服务端 `signalr-location`/`signalr-alarmLocation` 路径和 `register` 是否可用，均需目标网络/后端确认。仓库内的文件哈希/源码不能证明运行可用。
16. **许可/合规**：私有 `assets` 引擎（`start.js/starter.js` 等）与 `htengine3d`（版 8.0.21）许可/来源需法务确认；`node_modules/htengine3d/package.json` 的 `_resolved` 指向私网 registry `http://43.143.223.187:4873`，在 Vue 新工程中应使用可审计的依赖版本。

---

## 附录 A：文件覆盖清单（本报告实际阅读）

- **map-location**（`src/app/main/map-location/`）：`map-location.component.html`（360 行）、`.ts`（4872）、`.scss`（1031）、`data-view.component.html`（382）、`.ts`（6532）、`.scss`（1376）、`maplocation.services.ts`（116）、`data-view.services.ts`（121，未使用）、`ol.scss`（2 行/单行压缩 CSS）、`mainCore.scss`（48）、`map-location.component.spec.ts`（25）、`elec-model/elec-model.component.ts`（59）/`.html`（36）/`.less`（4）/`.spec.ts`（25）。
- **map-dataview**（`src/app/main/map-dataview/`）：`map-dataview.component.html`（777）、`.ts`（9140）、`.scss`（5016）、`map-dataview.services.ts`（121，未使用）、`maplocation.services.ts`（116，已用）、`ol.scss`（与上面同哈希）、`mainCore.scss`（同哈希）、`map-dataview.component20250927.html` 与 `map-dataview.component通用版本.html`（各 787，内容相同，未引用）、`elec-model/elec-model-info.component.ts`（59）/`.html`（36）/`.less`（4）/.spec.ts（25）。
- **device-dataview**（`src/app/main/device-dataview/`）：`device-dataview.component.html`（225）、`.ts`（1773）、`.scss`（5207）、`device-dataview.services.ts`（121，未使用）、`maplocation.services.ts`（116，已用）、`ol.scss`（同哈希）、`mainCore.scss`（同哈希）。
- **realtime-location**（`src/app/main/realtime-location/`）：`realtime-location.component.html`（53）、`.ts`（171）、`.scss`（0 字节）、`.spec.ts`（25）。
- **dashboard**（`src/app/main/dashboard/`）：`dashboard.component.ts`（366）、`.html`（16）、`.css`（0 字节）。
- **路由/布局/共享**：`src/app/app-routing.module.ts`、`src/app/main/main-routing.module.ts`、`src/app/main/main.module.ts`（组件声明/模块 import）、`src/app/app.component.html`、`src/app/shared/layout/themes/theme12/theme12-layout.component.html`（127）、`.ts`（756）、`.less`、`theme12.services.ts`、`src/app/shared/layout/layout.less`、`src/app/shared/common/menu/index.ts`、`src/app/shared/dict/mapConfig.ts`、`src/app/shared/dict/alarm.ts`、`src/app/shared/common/chart/charts.ts`、`chartData/charts.ts`。
- **恢复参考**（`analysis/reference/src/`）：`AppPreBootstrap.ts`、`AppConsts.ts`、`environments/environment.ts`、`environment.prod.ts`、`assets/appconfig.json`、`appconfig.production.json`、`shared/helpers/SignalRHelper.ts`、`shared/common/app-component-base.ts`、`shared/utils/array-to-tree-converter.service.ts`、`app/shared/common/auth/auth-route-guard.ts`、`app/shared/common/olmap.service.ts`、`calculate.service.ts`、`display.service.ts`、`shared/service-proxies/service-proxies.ts`（对应范围方法/DTO）、`shared/service-light/service-light.ts`、`shared/service-home/service-home.ts`、`shared/service-outline/service-outline.ts`、`shared/monitor/montior.ts`。
- **依赖/配置**：`package.json`、`angular.json`、`node_modules/htengine3d/package.json`、`node_modules/abp-web-resources/Abp/Framework/scripts/libs/abp.signalr-client.js`、`src/assets/src/js/start.js`（混淆，仅首行/调用面）、`src/assets/EngineFile/js/starter.js`（同上）、`src/assets/EngineFile/js/workers.js`、`src/assets/EngineFile/js/AStar.js`（调用面/import 名）。

### 附录 B：本报告用到的本仓库证据路径缩写

- `REF:...` 全部指 `analysis/reference/src/...`（工作区对应文件为 NUL 的恢复副本）；`src/...` 指工作区可读文件；`node_modules/...` 指依赖包。
- 若要复核本报告中的“NUL/参考副本”状态，工作区原路径仍是 `src/<同名路径>`，参考副本为 `analysis/reference/src/<同名路径>`；本报告没有改动两者中的任何文件，也未改动 `analysis/reference`。

---

*报告结束。*
