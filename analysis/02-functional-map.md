# 02 功能地图与模块详解

> 本文按“业务能力”组织，详细到每个菜单/路由、页面结构、主要交互、数据依赖与历史坑位。逐文件行号、API 签名和更多缺陷在 `analysis/raw/` 的 6 份分报告里；本文用于统一重写范围与验收口径。  
> 所有“可见/隐藏/疑似废弃”判断基于当前代码的菜单与路由配置，不等于线上实际启用；需要产品确认的项目在末尾单列。

## 1. 状态判定口径

| 标签 | 含义 |
|---|---|
| **菜单主线** | 当前 `AppNavigationService.getTopMenu()` 中启用，且在 theme12 顶栏由 `menuOrder` 过滤的入口 |
| **右上入口** | `theme12-layout.component.html` 右上用户下拉中的“用户管理/机构管理/退出” |
| **路由保留、菜单隐藏** | `main-routing.module.ts` 仍有活动路由，但 `getTopMenu()`/`getAllMenu()` 对应项被注释；只能直接输 URL 或从其他页跳转 |
| **原型/遗留** | 无菜单、空模板、原 ABP 仪表盘、测试按钮等，不应按产品功能迁移 |
| **未挂载/死代码** | 组件被声明但无路由/无模板引用，或入口被注释 |

## 2. 产品壳与全局导航

### 2.1 `AppComponent` 主题切换

- `app.component.ts:52` 在 `ngOnInit` 读取 `abp.setting.get('App.UiManagement.Theme').toLocaleLowerCase()`；`app.component.html:2-13` 用 12 条 `*ngIf` 渲染 `default-layout`、`theme2-layout` … `theme12-layout`。每个 layout 自己带 `<router-outlet>`。
- `theme12-layout` 是产品自研壳；其余 11 个是 Metronic/ABP 模板壳，有侧bar/顶栏/footer 等不同组合。ABP 的 Ui Customization 可切换主题并 reload；线上实际使用 theme12 是依据产品菜单/标题/样式/工作区证据推断，**仓库无数据库设置，不能 100% 证明线上值**。
- `AppComponent` 同时挂全局：登录记录、关联账号、改密、头像、我的设置、通知设置弹窗；聊天栏、快速主题面板；PrimeNG toast（默认 key、`alarm`、`xj`、`light`、`tc`）；全局 `ngx-spinner` “加载中……”。这些都会在 Vue 根壳重新设计（不要逐弹窗照搬）。

### 2.2 theme12 专属壳

| 区域 | 内容/行为 |
|---|---|
| 左上 | 当前菜单标题 `currentTitle`（默认“目标定位”）+ `index1.png` 下拉箭头；下拉列出 `getTopMenu()` 7 项，按 `menuOrder` 显示/禁用；点击更新标题并 routerLink 跳转；当前标题也随 URL 变化而改写（`getCurrentRouter`） |
| 中上 | `header_bg1.png` 全宽皮肤 + `systemTitle`（来自 `abp.setting.get('AppConfig:title')`，默认“人员定位系统”，36px 白色居中） |
| 右上 | 时间 `now` 每秒刷新（24px 青色 HH:mm:ss）+ 日期；用户名下拉（当前用户来自 session `loginUserName`/`userName`，iframe 下为 `CAdmin`）：用户管理 → 打开“请输入管理密码”弹窗 → 再调 `TokenAuthServiceProxy.login` 校验 → 成功跳 `/app/admin/admin-user`；机构管理 → `/app/admin/organization-units`；退出 → `AppAuthService.logout()` |
| 内容 | `<div class="index_center w1360"><router-outlet></router-outlet></div>`，页面各自让出 96/60px 顶部间距 |
| 右下角 | `.lightAlarm` 300×170 红色悬浮告警，`isShowLightAlarm` 时显示图标+报警名+数量，点击按 `type` 跳 equipment 或 locAlarms；但 `initLightAlarm()` 调用当前被注释，因此当前实际不显示 |
| 管理密码弹窗 | `p-dialog` 300px，Bootstrap 行/列表单，`s-input` 类无样式定义；验证结果判断 `result['result']===0`；仅客户端入口，不构成权限边界 |

### 2.3 菜单/标题/权限注意点

- `getTopMenu()`：`系统首页 mapview`、`1 地图管理 loc/lMaps`、`2 标签管理 loc/locationMarkers`、`8 访客管理 loc/customerManager`、`3 统计管理 loc/statisticInfos`、`4 报警查询 loc/locAlarms`、`6 区域设置 loc/RangeSetting`（`app-navigation.service.ts:50-81`）。`getAllMenu()` 多“用户管理/机构管理”（route 分别 admin-user、organization-units，但首页路径是旧 `mapLocation`）用于标题匹配。
- `menuOrder` 来自登录 session 的 `user.menuOrder`，superUser 默认 `['1','2','3','4','5','6','7','8']`；非 superUser 才按实际字符串拆；若含 `'9'` 则设 `AppConsts.PermissionView=true`。`admin-user` 角色编辑器和本菜单对 1/2/3/4/6/8 的中文含义不一致（见 5.3）。
- `currentTitle` 默认 `'目标定位'`，某些 URL 映射为“行为分析”“报警管理”“用户管理”“机构管理”等；列表页内还有自己的标题 tab，因此存在两级“标题”。
- 顶部菜单不调用 `permissionChecker`，只按 menuOrder（及 id 为空）；侧栏 `AppNavigationService.getMenu()` 才走 ABP permission/feature 检查。API 仍应对所有写操作鉴权。

## 3. 地图与实时定位核心

### 3.1 四套地图视图对照

| 路由/组件 | 文件规模（TS/HTML） | 当前角色 | 页面与主要能力 |
|---|---|---|---|
| `/app/main/mapview` `MapDataViewComponent` | 9,141 行 TS / 778 行 HTML；SCSS 5,016 行（其中后 2,484 行是 `.highDefinition` 复制块，且 `highDefinition` 写死 false） | **当前默认首页 / 菜单主线**，`keep:true` | **2D `Starter2d` + 新 3D `htengine3d 8.0.21`** 的实时定位工作台：告警数据环、历史告警视频、告警记录、人员统计、实时视频、区域统计、楼层切换、访客三类筛选条、轨迹/严控/四摄、报警处理、标记详情、组织/充电人员弹窗、视频多窗 |
| `/app/main/dataview` `DataViewComponent` | 6,533 行 TS / 382 行 HTML；SCSS 1,376 行 | 旧版数据/图表页，`keep:true`；Guard fallback 指向它，但菜单不含 | **2D `Starter2d` + 旧 `Starter` 3D**；常规进入显示左侧人员类别环/30 天趋势/区域饼图/部门饼图/超员统计，右侧视频+巡检/报警趋势图；`?title` 时 `dataView=false` 才显示旧树布局；无当天四指标卡/访客条；有大量过期/可能空引用的图表与 3D/视频代码 |
| `/app/main/mapLocation` `MapLocationComponent` | 4,873 行 TS / 360 行 HTML；SCSS 1,029 行 | 最早版地图页，仍可路由但菜单被注释 | **2D `Starter2d` + 旧 `Starter` 3D**；灯控+人员混合：顶部在线人数/总灯数翻牌 KPI、左侧人员统计/人员详情/报警轮播、右侧设备监控/电量峰值/车间列表、底部地图切换、右侧 9 个灯控/标签/严控工具；部分视频/休眠 UI 已删但 TS 残留 |
| `/app/main/realtime-location` `RealtimeLocationComponent` | 171 行 TS / 53 行 HTML | **原型/遗留**，菜单注释 | 唯一真正用 `ngx-openlayers` 静态图的页面：左侧 p-tree + 测试按钮，无业务接入；用于早期验证 |

> 重写结论：`mapview` 是新系统的唯一“实时定位工作台”蓝本；`dataview`/`mapLocation`/`deviceview` 只作为需求补集和历史行为参考，不分别复制成 Vue 页面。四个页面的组件内大多逻辑共享但已经分叉，任何能力都要对照“最新 mapview 是否仍有活动模板/方法”确认，不能把其他旧页面的已注释功能当新需求。

### 3.2 当前地图工作台（`mapview`）的界面结构

> 依据为剥除 HTML 注释后的活动模板（`map-dataview.component.html:1-777`）；注释中的旧图表/人员树在“活动模板”中并不显示。

| 区域 | 活动内容 | 主要交互 |
|---|---|---|
| 全屏地图 | `<div #mapDiv id="container" class="map">` + 残留的 `#popup` / `#tooltip-view` DOM | 真正接管容器的是自研 2D `Starter2d` 或 3D `htengine3d`；`ol-popup`/`cesium-popup` 未初始化；3D 支持点击人员/模型打开视频，2D 主页面没有地图点击监听 |
| 左侧栏 `.left_tab`（440px，深蓝→透明渐变，可折叠到 -480px） | **告警数据**：`alarmTypeInfoList` 的 `nz-progress` 环形指标 + 数量；**历史告警**：`<iframe>`/canvas 视频（`alarmHistoryInfo` 选中时播放，`showMergVideo9` 放大），取决于 `is_use_yushi_cameraCode`；**告警记录**：每条告警时间、告警类型、人员、目标地点、告警地点，未处理项显示处理按钮；已处理项打勾 | 悬停环形提示 tooltip、点击环形下钻/过滤；点击告警视频回放（`checkHistoryVideo`）；点击处理图标打开“报警处理”小窗；侧栏收展按钮 `nz-icon caret-*` |
| 右侧栏 `.right_tab`（440px，可折叠） | **人员统计**：总人数、实时人数、离院人数、报警人数（`TodayCurrentCustomer`）；**实时视频**：当前摄像头名 + 点击展开 `monitors` 列表选择，`<canvas id="videoCanvas">` 或 iframe；双击放大、关闭；**区域统计**：楼层/区域/访客人数三列表格 | 摄像头选择、切换/双击合并视频、关闭；视频由 WSAvcPlayer 或海康/宇视 iframe；统计数据每 20s 刷新 |
| 顶部/中上 | 加载进度遮罩：`nz-progress` circle + `loadingPercent`（0→100，每 1.5s 加 1，到 97 才停） | 初始化时遮挡地图，成功加载后消失 |
| 中部工具条 | `.model_operate` 右侧竖排 9 个圆形图标（`modelOperates`，按 id/索引分派）：返回上一级、复位、场景旋转、电子围栏、摄像头区域、需充电人员、人员标签（3D 同时建筑标签）、离线人员位置（仅 3D）、自动跟踪（仅 3D）；`IsJumpVideoAnalysisSystem` 为 true 时追加“视频分析系统”按钮，严控后追加“取消严控”按钮 | 按钮以数组索引分派、动态 push 后索引会漂移；`show` 字段模板不判断（9 个始终显示）；严控中禁止切模型 |
| 底部 | 楼层/模型单选组 `nz-radio-group`（`aTile_list`：室外、主楼、1–15 层等）；另有一个只显示当前模型名的单选；访客筛选条（所有访客 / 重点人员 / 报警人员）+ 搜索框 + 可折叠卡片列表（姓名、身份、证件号、来访时间、目标区域、轨迹/严控/四摄图标） | 切换楼层触发模型/地图切换；访客条按名称/证件过滤；卡片操作：看轨迹（`showHistoryTrace`）、设严控（`setMarkFocus`，写 localStorage `yk`）、显示四摄（`setShowFourCamera`，打开 4 路视频弹窗） |
| 视频/报警弹窗 | 4 个单路视频窗 `dialog_video*`、1 个四路视频窗 `dialog_video_NearFourVideo`；`dialog_alarmDeal`（处理描述+处理人员+保存）；`displayElectronModel`（需充电人员）；`displayOriMarker`（组织机构 + `#container1` 地图）；`displayModel` 标记详情（姓名/性别/电话/ID/头像/部门/类别/其他信息） | 手动打开/关闭；`onSaveAlarmDeal` 调报警 API 后刷新；组织弹窗可拖点/选择；视频弹窗为绝对定位普通 DOM 不是组件库 dialog |
| 其它 | 模型列表 `p-dropdown`（仅 3D 构建）、`p-contextMenu #cm`（无绑定，因组织树已注释）、`nz-icon` 折叠按钮、隐藏/注释的旧图表块 | 2D 模式下左上模型下拉无选项；`dataView` 变量永远为 true；`highDefinition` 永远 false |

**当前活动模板中已不显示的旧能力（全部在 HTML 注释中，代码可能还残留）**：左侧标签树、旧“今日告警”圆环组、30 天院区人数折线、区域/部门饼图、人员溢出表、二道门人员数据、出入统计、旧 ECharts 图表面板、底部灯控工具条/版权等。**不要把注释里的能力作为当前版本验收项**；它们可能代表历史版本的需求，需产品确认。

### 3.3 主地图 2D 渲染：自研 `Starter2d`，不是 OpenLayers

- **真实渲染链**：`map-dataview`、`map-location`、`data-view` 都从 `assets/src/js/start.js` 导入 `Starter2d`（该文件是**单行混淆 JS**，不是 npm 包）；3D 旧路径导入 `assets/EngineFile/js/starter.js` 的 `Starter`。`map-dataview` 的新 3D 路径使用 `htengine3d`。定位到源码时 `map-dataview.component.ts:68,91` 是 import 行；`#mapDiv`/`#container` 就是传给引擎的 `<div id="container" class="map">`。
- **2D 初始化**：`new Starter2d().initEngineContainer({ container:'container', basicPath:'../../../assets/src/', threshold:50 }, callback)`（mapview 在 `ngOnInit` 中延迟 3s 执行）；回调数组元素被读为 `{mapnum,name}`，用于生成 `aTile_list`（地图/楼层模型列表，`id/label/show/code`）。2D 不使用 `LMaps.filePath` 作为底图，资源由引擎的 `basicPath` 自行加载；OL 的 `ImageStatic` 与此无关。
- **2D 运行调用面**（只能从调用点推断混淆引擎 API）：`SetPoint({map, mac, position:{x,y}, type})`、`UpdatePersonInfoById(...)`、`ShowPersonTag/CancelPersonTag`、`OffLine(id)`、`DrowFence({id,map,color,width,points})`、`cancelFence/closeFence`、`ChangeSceneto({map})`、`Reset()`、`clear()` 等；`map-location` 还由引擎事件 `clickFactor`（`res.type===2` 时按灯 id 打开灯控弹窗）和 `setModelOnScene/delModelOnScene` 驱动灯模型。2D 主地图没有 OL 的 Draw/Modify/Select/Overlay；**2D 点位/围栏/标签全部通过引擎命令绘制**。
- **OpenLayers 的真实边界**：在 `map-dataview`/`map-location`/`data-view` 中虽 import 了 `ol` 类型/Feature/Projection/ImageLayer/VectorSource，但静态扫描没有 `new Map(...)`、`new ImageLayer(...)`、`map.addInteraction` 或 `new Overlay`；`#popup`/`#tooltip-view` 也没有内容填充。`mapNodeSelect/selectMaps` 基本不可达，`map-location` 的 SOS 严控会走到未初始化的 `this.map/this.layer`。因此这些是未清理的旧实现，**不是可用的 OL 图层**。OpenLayers 实际真正初始化/渲染的只有：`/realtime-location`（ngx-openlayers 静态地图原型）、lMaps 摄像机/地图 modal、locAlarms/rangeSetting/statisticInfos/locInspects/history 等**管理页的地图编辑弹窗**。
- **`layerTreeData` 的定位**：`LMapsServiceProxy.getMapList()` 构造 `[{label:'总图', data:lMap, children:[...]}]` 写入 localStorage，供业务 `mapcode↔id` 查找、地图编辑 modal 和 `AppComponentBase.getMapCode` 使用；它**不驱动引擎的场景切换**。引擎真正的场景列表来自 `Starter2d`/`htengine3d`/`Starter` 的初始化回调；这两套编号空间不是同一事物，却都叫“地图/楼层 code”。当前用 `my_model_px_switch` / 各组件回调映射衔接，`model_px_switch` 还是共享模块级数组，多次 init 会 push 重复项。
- **`DisplayService`/`appServices`**：显示范围过滤在 `DisplayService` 里用 `baseInfo.organizationIds` 遍历树节点并调用 OL 几何 `intersectsCoordinate` 判断显示区域（只用于显示角色相关场景，非主地图渲染）。`appServices` 存 `displayFeatures/childMap/region/name/video/dormat` 六个全局杂项；`superUser` 名单在多处重复；Vue 应做显式 `DisplayScope` + 服务端 ACL，不照搬。

### 3.4 3D 渲染、坐标/载荷与 2D/3D 切换

- **分支**：`AppConsts.Is3DDisplay` 决定走 2D 还是 3D。`map-dataview`：2D→`initModelTwo()`（Starter2d），3D→`newload3dModels()`（`Htengine3dStarter`，实际路径），另有未被调用的旧 `load3dModels()`（旧 `Starter`）；`map-location`/`data-view`：2D Starter2d、3D 旧 `Starter`（无 htengine）。`device-dataview` 模板没有地图容器，`ngOnInit`/`ngAfterViewInit` 也不初始化引擎（TS 里保留的地图代码是复制死代码）。
- **`htengine3d`（mapview 新 3D）**：`Htengine3dStarter.createStarter({basicPath:'../../../assets/', decoderModel:{model:0,textStream:''}})` → `Instance()` → `preloadModel()` → `initEngineContainer(initParam, callback)`。`initParam` 包括 `container:'container'`、`interval: cycleInterval/1000`、`heatMapColors:['#FFFF00','#FFA500','#FF0000']`、`zoomMax:1000`、`monitor:1`、`externalModels`（`location2.glb`…`location6.glb`、`location12.glb`、`camera.glb` 等，随源码硬编码）、`personInfos`。回调 `res.data[]` 读作 `{map,name,child[]}`，用于构建楼层面板；注册 `sceneChange/onClickPerson/onClickModel/loadProgress/onLabelLoaded/sceneState/heatMapClick` 等，多数 listener 只做日志/开关灯/视频，`onClickPerson` 在 `code===0` 时打开附近四路视频，`onClickModel` 打开 1–4 路视频。`htengine3d 8.0.21` 间接依赖 `three 0.155`（`node_modules/htengine3d/package.json`），但业务 TS 没有直接 import three。
- **旧 `Starter` 3D**：`initEngineContainer({container, basicPath:'../../../assets/EngineFile/src/', cycle, turnDistance, dev, ...}, cb)`，回调字段 `{mapnum,cn_name,isFirst,child}`；调用 `setPoints({id,type,points:[{x,y}],height,map,connect})`、`offline`、`setPersonInfo/UpdatePersonInfoById`、`showPersonLabel/showBuildLabel`、`DrowFence/openFence/closeFence/cancelFence`、`monitorTo/cancelMonitorTo`、`previousLevel/reSet/resetView/applyRotate/stopRotate` 等；map-location 的 3D 位置还可用 Web Worker + `workers.js` 做 A* 纠正（Worker 调用仅在 `dealMarkerLocation3D` 分支）。旧 `Starter` 是否基于 three 无法静态证实。
- **`modelServiceBaseUrl` 实际未在 map 范围读取**：配置里有 `.../tileset.json`，但当前 htengine 通过 `basicPath` + `externalModels` 加载，旧 Starter 通过 `basicPath` 加载；不能假设它是 HTTP 3D Tiles 入口。`htengine3d` 的 glb/场景资源完整性和场景坐标语义需引擎/后端确认。
- **坐标/载荷协议（必须统一适配）**：
  - 2D 位置事件：`message.location` 可为 JSON 字符串或对象，字段 `mapcode, x, y, dianLiang`（`message.macAddr` 带 `mac` 前缀，人员业务 id 普遍取 `.substring(3)`）；地图引擎用左上原点像素坐标，Y 翻转 `extent[3]-y` 在围栏/编辑 modal 中有，但主引擎的点使用 `{x,y}` 原样。
  - 3D 位置事件：`MapCode, DataX, DataY, DataZ, IsJump, AllMarks, DistanceNumber, OperationTime`；`MapCode` 需靠 `my_model_px_switch` 转成引擎 mapnum/sceneId，map-dataview 的 `dealMarkerLocation3D` 还先 `MapCode-1`，而 2D 用 `mapcode` 原值、旧页面映射使用 `mapcode-1` / `getMapByCode(Number(mapcode)+1)` 等不同约定，**存在 0/1 基混用风险**，必须用真实数据+引擎输出核清。
  - `heightScale` 字符串 `"0|1200|0|12"` 之类把 Z 线性映射到模型高度：`min2 + (z1-min1)*(max2-min2)/(max1-min1)`；`peopleModelScale` 控制人员模型缩放；`IsOpenHeatRate` 在代码里指“心率/体征”，不是热力图（htengine 的 `heatMapColors` 配置保留但 `getHeatMapInfoBy*` 未调用）。
  - **A* 网格**：`AStarDataServiceProxy.getAllLIst` 返回每项 `{mapCode,aStarDataInfo,gridSize,byteXLength,byteYLength}`；`aStarDataInfo` 是字符序列（0/1 障碍网格），map-location 交给 Worker、map-dataview 在主线程解析并对实时点做邻位修正（`AllMarks`/`GetCurrentPOsition/GetRightPosition`）；服务端路径 `DeviceInHandInfoServiceProxy.createAStarPath` 用配置 `SimulateLocation`（格式 `mac|x1|y1|x2|y2|mapCode`）做起点终点，不是用户画路径。
- **人员/设备类型**：2D 按 `locationMaker.imgUrl` 映射 `type_1..15`（15 个 People 图标，后两个目录资源缺失）；3D 按 `shapeSetting/colorSetting` 映射 `location2..location5` 等模型。2D 点击人员打开灯控只在 map-location；mapview 的 2D 主屏目前没有地图点击监听，视频/严控通过 3D 或访客卡片触发。
- **切换/生命周期**：`ngModelMapSelect`/下拉调用 `switchScene({map})`（htengine）或 `ChangeSceneto({map})`（2D）；严控中禁止切层；`sceneChange` 回调反向同步楼层。绝大多数 `setInterval`、`abp.event.on`、`router.events.subscribe`、文档 mousemove/mouseup 监听不清理；`keep:true` 复用让旧实例常驻，多实例重复 handler；`dispose`/`clear` 未统一调用。
- **重写策略**：不要直接重写 `Starter2d`/HtEngine 引擎。先定义 `Map2DEngine`/`Map3DEngine` 接口与适配器（init/changeScene/setPoints/offline/fences/labels/dispose + typed events），Vue 组件/Store 只依赖接口；完成真实数据 PoC 后再决定：
  1. **短期稳妥**：Vue 中用 `markRaw`/`shallowRef` 持有引擎实例，保留混淆 2D/htengine 3D 资源与初始化，新 UI/状态/实时适配层包在外面（迁移风险最低）；把旧 2D 引擎当黑盒，禁止在其上继续堆业务。
  2. **中期可选**：若现引擎无法维护/许可不明，2D 可重写为现代 OpenLayers/Canvas 静态像素场景（人员点、标签、围栏），需要实现引擎现有能力并用真实坐标数据回归；**不能假设原 OpenLayers 残留代码可复用**。
  3. 3D 替换为 three.js/新 htengine 版本或 iframe 隔离单独排期；不在 CRUD/Vue 基座首期一起重写。

### 3.5 视频监控子系统

- 主播放器：`WSAvcPlayer`（来自 `assets/http-live-player.js`）在 `<canvas>`/WebGL 上播放；`monitorSocket = 'ws://' + AppConsts.VideoServiceBaseUrl`；`WSAvcPlayer(canvas,'webgl',1,35)` → `connect(monitorSocket)` → 后 `switchMonitorSrc(url, uid)`；单页保留多个 `wsavc/wsavc1..wsavc9` 实例。
- 摄像头配置切换函数 `switchMonitorByCoordinate`/`switchMonitorByCoordinate1`、`isInVideoArea`/`isInPolygon`/`isInArea` 在地图坐标上判断当前点位是否落在摄像头区域（GeoJSON polygon）并自动切对应 RTSP；`getIpCameras`/`getIpCamerasInit` 加载摄像头。
- 两套取流路径：`IsUseCameraCode === true` 时用 iframe（嵌入 `HKCameraUrl` 等海康/宇视页面）；否则 WSAvcPlayer WebSocket canvas。代码另有 `IsHKCamera`/`HKcameraUrl`、`VideoAnalysisSystemURL`/`IsJumpVideoAnalysisSystem`、`IsShowFaceRecognition`（二道门）等开关。
- `MonitorService.switchMonitor(url, uid)` → `http://<VideoServiceBaseUrl>/switch?url=...&uid=...`；`killMonitor(uid)` → `http://127.0.0.1:10006/kill?uid=...`（**硬编码 loopback**）；视频转码服务地址与 API 需后端/运维给出现行部署。
- `WSAvcPlayer` 是全局脚本（不是 npm 包），Vue 版应封装成 `<VideoCanvas>`/`VideoController`，composable 管理实例生命周期，不把 9 个 canvas 和播放器引用塞进组件 data。
- 已知问题：摄像头/视频按钮逻辑与多组件重复；`showMergVideo9`/接近四路等 iframe 路径有硬编码 DOM id；`closeWsavc*` 多处手动清理；错误/重连未统一。迁移时须确认视频服务协议版本，不可只换 UI。

### 3.6 实时位置/状态链路

| Hub | 客户端服务类 | 事件（客户端注册） | 转发/用途 |
|---|---|---|---|
| `signalr-location` | **实际注入**：`MapSignalrService`（`map-location/maplocation.services.ts`，被 map-location、data-view 引用）、`MapViewSignalrService`（`map-dataview/maplocation.services.ts`，被 mapview 引用）、`deviceViewSignalrService`（`device-dataview/maplocation.services.ts`，被 deviceview 引用） | 均为 `getLocationMessage`、`statisticsMessage`、`getOfflineMessage`、`getShenYanHeartMessage` | 对应 `app.locationService.locationReceived`、`abp.locationService.statisticsMessage`、`abp.locationService.offlineMessageReceived`、`abp.locationService.shenYanHeartMessageReceived` |
| `signalr-location` | **未被 import 的死文件**：`map-location/data-view.services.ts`、`map-dataview/map-dataview.services.ts`、`device-dataview/device-dataview.services.ts` 中另一个 `MapSignalrService` | 注册 `getLocationMessage`、`getLocationXinLvMessage`、`statisticsMessage`、`FaceRecognitionMessage`、`getOfflineMessage` | 这些文件会让读者误以为 `locationXinLvReceived`/`FaceRecognitionMessage` 有生产者；实际注入的 service 并不注册后两个事件 |
| `signalr-alarmLocation` | `AlarmSignalrService`（theme12.services.ts） | `alarmMessage` | `abp.locationService.alarmMessage`（再进入 theme12 的 700 行报警解析） |
| `signalr-alarmHistoryLocation` | `locAlarmSignalrService`（locAlarms.services.ts） | `isUpdateState` | `abp.locationService.isUpdateState`（locAlarms 刷新历史） |
| `signalr-chat` | `ChatSignalrService` | 若干聊天事件 | 原 ABP 聊天（当前渲染有断线，低优先级） |

- 典型位置消息（源码可确认字段）：`message.macAddr`（常见 `mac` 前缀，业务取 `substring(3)`；deviceview 的卡号逻辑是否带前缀待确认）、`message.location` 可为 JSON 字符串或对象；2D 字段 `mapcode,x,y,dianLiang`，3D 字段 `MapCode,DataX,DataY,DataZ,IsJump,AllMarks,DistanceNumber,OperationTime`。地图组件按 `markerTreeData` 的 `locationMaker.identifyID` 找人员，更新 2D/3D 点位、电量、睡眠/心率、在线列表、统计与严控状态。
- **事件错配（重要）**：实际注入的 location service 不发 `getLocationXinLvMessage` 或 `FaceRecognitionMessage`，但 data-view/mapview/deviceview 仍监听 `locationXinLvReceived`、`FaceRecognitionMessage`（永远收不到）；`statisticsMessage1` 更是无任何 service 注册；`getShenYanHeartMessage` 只有 map-location 的监听有效（且要求 `!Is3DDisplay && IsOpenHeatRate`）。Vue 必须先与后端确认当前协议（`getShenYanHeartMessage` 还是 `getLocationXinLvMessage`）并统一事件名。
- 心跳/低电量：`updateMarkersPoint`/`setPowerStyle`、Sleeping Marker；电池 `dianLiang` 使用步进映射；睡眠状态 `getSleepingMarker` 每 20s 只置位不复位；具体字段受客户协议影响，需真实样本。
- 连接生命周期：`SignalRHelper.initSignalR(callback)` 动态插入 `assets/abp/abp.signalr-client.js`（由 build 从 node_modules 复制），设置 `abp.signalr.qs='enc_auth_token='+cookie`、`remoteServiceBaseUrl`、`url:'/signalr'`；各 Service `init()` 调 `abp.signalr.connect()`（默认 `/signalr` 连接）**再** `startConnection(abp.appPath + hubName, configure)`，所以一页可能同时有 `/signalr` + `signalr-location` + theme12 `signalr-alarmLocation` 多条连接；`onclose` 里 10s 递归重连、`start` 初连也无限重试。Vue 必须集中 ConnectionManager，去掉不必要的默认 `/signalr` 连接并做引用计数。

### 3.7 人员树、显示范围、访客与告警处理

- `markerTreeData`：来源 `OrganizationUnitServiceProxy.getOrganizationUnitsWithMarkers()`，包含组织节点和人员节点（`isMarker=true` 时挂 `locationMaker`、`markerId`、`identifyID`、`imgUrl`、`memberDianliang`/`memberSleeping` 等运行态字段）。**当前主要由 theme12 初始化时拉取并写 `localStorage.markerTreeData`**；地图/设备组件自己也调接口建局部树，但多数 modal/设备页直接从 localStorage 解析。若线上不是 theme12，多个页面会拿不到缓存。`getTreeDataFromServer` 每次重建树但 `aOriginalMarker` 集合不清空。
- **白名单高风险 bug**：`getTreeDataFromServer` 只对 `item.id===0` 的人员/组织项 push 到 `aOriginalMarker`，实时位置处理 `judgMarkerExitOriginal(message.macAddr)` 用它决定是否绘制/更新。如果后端返回的 marker 行 `id` 并非都为 0（正常应不同），则绝大多数实时位置会被丢弃。必须用真实 `getOrganizationUnitsWithMarkers` 响应确认并重写这段白名单逻辑。
- 树节点字段/组织：`OrganizationUnitDto` 有 `parentId/code/displayName/memberCount/roleCount/imgColor/imgContent/imgUrl`；`MarkerOrganizationUnitViewDto` 有 `markerTitleName/isMarker/markerId/locationMaker/imgUrl`；树构建用 `ArrayToTreeConverterService.createTree(items,'parentId','id',null,'children',映射)`。
- 显示范围/角色：`DisplayService.JudgeMacIsBelongDisplay` 根据 `baseInfo.organizationIds`、子组织递归、以及组织几何区域显示过滤；`AppServices` 的 `displayFeatures` 等让地图只显示该用户可见的人员/区域；`superUser` 白名单绕过；这部分需要 Vue 权限/store + 后端真实 ACL 对齐。
- 访客条：`TodayCurrentCustomer` 汇总（`todayOnlineSumCount/todayCurrentOnlineCount/todayOutlineCount/todayAlarmCount`），底部 `g_customerList` 来自 `getCustomersList`，按三种模式（所有/重点/报警）和搜索过滤；`isBlack/isAlarm/isHaveTrace/isOnline` 控制图标；点击轨迹进入历史页，严控写 `localStorage.yk`，四摄打开 4 路视频弹窗。访客数据刷新：20s 轮询 + 初始化/延时刷新。当前实现只在**返回列表数量变化**时替换 `g_customerList`（同数量但人员/状态变化会 stale），搜索每次 ngModelChange 直接请求、无防抖；三类按钮每次点击都用 `document.querySelectorAll` 再叠加 click 监听。
- 告警处理：`displayModel`/`dialog_alarmDeal` 中 `alarminfoId`、`alarmDealDetail`、`alarmDealPeople`；`onSaveAlarmDeal` 校验后 `editlarmContent` 或对应处理 API，触发刷新；`abp.alarm.info` listener 接收 theme12 解析后的告警并更新 `alarmHistoryInfo`（最多? 按代码）、`historyInfo`、告警计数；`abp.alarm.query` 减少未读。**这是跨两个组件字符串协议，必须写测试。**
- 组织弹窗/充电弹窗：`getEthElectric`/`getTodayCurrentCustomer` 等；`getDormatMarker`（休眠/休眠人员）与 `getSleepingMarker` 20s 拉取；`displayElectronModel` 显示 `electronTemp`（需充电人员），触发逻辑见 component；这些是低优先级但属于工作台能力。
- 告警提示/弹窗：`abp.alarm.alert`/`abp.alarm.light` → `AppComponent` PrimeNG sticky toast；`abp.alarm.info` → 地图组件内的告警记录；`abp.alalrm.sos`/`abp.alalrm.monitor` → 地图组件 SOS 弹窗/视频联动；`abp.light.open` → 声光报警。`monitorStyle` 第 1 位（index 0）视频、index 2 声音、index 3 弹框、index 4 声光；index 1 “界面”在 theme12 解析中未见直接分支，需核对旧含义。

### 3.8 其它地图页可作为需求参考的能力

- `map-location`：灯控+人员混合：顶部在线/总灯数翻牌 KPI、左侧人员统计 ECharts 饼图 + 人员详情轮播 + 灯/人报警轮播、右侧设备在线/离线 4 计数块 + 电量峰值折线 + 车间列表统计/单灯搜索、右侧 9 个工具（人员/建筑标签、复位、返回、开关所有灯、切换灯控模式、需充电人员、车间列表、取消严控）、底部楼层、人员详情/单灯灯控弹窗；`openSingleLight`/`closeSingleLight`/`switchSingleModeD`/`switchSingleModeP`/`SwitchLightContronl` 直接操作照明。**2D/3D 均为旧 Starter 引擎；模板无视频 canvas 但 TS 仍调 `showVideo()`，3D 销毁还有 `THREE_APP` 空引用等历史问题。** 如果照明联动仍在线上使用，这些交互是权限/协议参考，Vue 工作台可做成可选“照明控制”面板，不另起一套地图页。
- `data-view`：常规进入是旧版数据/图表页（不是与 mapview 相同的访客/告警布局）：左侧人员类型 `nz-progress` 环、30 天人数趋势、区域统计饼图、部门统计饼图、超员统计表（或 FaceRecognition 二道门卡），右侧视频 + 当日巡检统计、当日报警统计、近 30 天报警趋势；`?title` 时 `dataView=false` 显示老的人员树/旧布局。存在大量在 chartInit 之前调 `setOption` 的空引用风险、监听死事件、旧 Starter 3D；仅作旧图表维度/需求参考，不应作为活动页面迁移。
- `device-dataview`：**模板没有 `#container` 地图，初始化也不启动任何引擎**；实际是设备数据页：设备树（按组织+分组）、4G 设备/测距卡/LoRa/分组列表、动火票（WorkOrderOnlineEdit）表、报警历史/处理、今日设备报警统计卡；10s 定时刷新、报警处理 `editlarmContentNoUer`；TS 里的整段地图/位置/视频代码是未执行复制残留。模板还调用了未定义的 `contextMenu()`，在严格模板检查下可能编译失败。重写时作为独立“设备监控”页面，不复刻地图页壳。

## 4. `loc` 业务模块（菜单主线 + 隐藏路由）

### 4.1 十二个目录一览

| 目录（路径 `/app/main/loc/...`） | 业务/核心组件 | 主要能力 | 菜单状态 |
|---|---|---|---|
| `lMaps` | 地图设置 + 摄像机设置（`LMapsComponent`、`CreateOrEditLMapModal`、`CreateOrEditVideoModal`） | 地图文件/几何/8 种分割/坐标/黑白图；摄像头 RTSP/区域/高度/角度/默认/启用；.ini 导入 | **地图管理（菜单主线）** |
| `locationMarkers` | 标签管理（`LocationMarkersComponent`、`CreateOrEditLocationMarkerModal`） | 标签档案 CRUD、组织/标签筛选、Excel 导入导出、批量/全删、手持设备、照片、证件/属性 | **标签管理（菜单主线）** |
| `locAlarms` | 报警设置/报警查询（`LocAlarmsComponent`、`CreateOrEditLocAlarmModal`） | 报警规则 CRUD、围栏/越界多边形/人员树/监视方式；历史筛选与处理意见；下发/停止控制卡；SignalR | **报警查询（菜单主线）** |
| `RangeSetting` | 区域设置（`RangeSettingComponent`、`CreateOrEditrangeSettingModal` 等） | 定位/吸附/优化/模拟/设备区域/模拟点位的多边形/点编辑；路径优化 tab 被注释 | **区域设置（菜单主线）** |
| `statisticInfos` | 统计管理（`StatisticInfosComponent`、modal） | 区域统计规则 CRUD（地图+时间+区域+标签/组织树） | **统计管理（菜单主线）** |
| `customerManager` | 访客查询（`customerManagerComponent`） | 到院日期/人员过滤、导入 MAC/RFID、列表、查看轨迹 | **访客管理（菜单主线）** |
| `locInspects` | 巡检（`LocInspectsComponent`、`inspects-point/route`、service-model） | 巡检点/巡检路线/周计划/结果，地图绘制、人员树 | 路由保留、菜单隐藏 |
| `historyDataShow` | 轨迹回放/行为分析（`HistoryDataShowComponent`） | 历史定位/轨迹、日期/时间/组织/人员/地图、回放滑杆/速度/暂停、访客卡片、导出 | 路由保留、菜单隐藏 |
| `reportInfo` | 报表管理（`ReportInfoComponent`、`OriganizationGroup`） | 进出/静态双报表、日期/班次/组织/人员、导出 | 路由保留、菜单隐藏 |
| `performmance` | 进出统计/绩效（`PerformmanceComponent`、`drawMap`、`perOriModal`） | 左侧结果表 + 右侧筛选（日历/时间/组织/人员/地图/画区域）、最后位置、导出、明细 | 路由保留、菜单隐藏 |
| `employeeAttendance` | 考勤查询（`EmployeeAttendanceComponent`） | 日期/人员筛选、脱岗明细/更多、导出、60s 刷新 | 路由保留、菜单隐藏 |
| `ipCameras` | 摄像机管理（`IpCamerasComponent`） | 标准 ABP 风格 p-table + 高级筛选 + modal CRUD（与 lMaps 摄像机 tab 重复） | 路由保留、菜单隐藏 |
| `alarmHistories` | 报警历史（`AlarmHistoriesComponent`） | 标准 p-table + 时间/类型过滤 + modal（但 CreateOrEdit DTO 只有 id，无实际创建意义） | 路由保留、菜单隐藏 |
| `locJudgeCarPosition` | 车位门限（`JudgeCarPosition`，`src/app/main/loc/locJudgeCarPosition`） | 点位/门限 CRUD + 地图选点 | 路由保留、菜单隐藏 |

> 上表 14 行中，`loc-core` 的 12 个目录之外，`RangeSetting`、`locJudgeCarPosition` 由设备/其它报告细分。`main-routing` 另有 `loc/Device*` 等 12 个设备目录，见第 5 节。

### 4.2 菜单主线的五个关键业务页（详述）

#### 4.2.1 地图设置与摄像机（`lMaps`）

- **页面**：两个伪 tab“地图设置/摄像机设置”；工具栏只有“导入(.ini)”“添加地图” / 摄像机下拉 +“添加摄像头”；无地图搜索/分页（有 p-paginator 但列表全量过滤参数）。
- **地图表**：编号(code)、名称、类型、宽度、高度、分割类型、操作(编辑/删除)；**摄像机表**：行号、视频地址、名称、所属地图、首页默认播放绿/灰点、高度、角度、cameraCode、是否启用绿/灰点、操作。
- **地图编辑**：`CreateOrEditLMapModal` 包含底图上传（`/File/UploadFilesToPath`）、名称/类型/尺寸、`splitType` 8 类、分割后 snap 宽高、参考当前/参考全图/当前坐标计算（公式 `related*`）、GeoPoint X/Y、车间/楼层、A* 黑白图上传（`/File/UploadAStarFilesToPath`）；`checkParamsValidate` 仅对 undefined 做检查；`splitTypeChange` 生成 `mapSnap`；保存前再算一次。
- **摄像机编辑**：`CreateOrEditVideoModal` 含 RTSP 地址/名称/所属地图/默认/高度/角度/code/启用、地图上画区域（`GeoJSON`，`geoVideoString` 为点位或视频位置，`geoRegionString` 为范围）、OpenLayers `Draw`（依赖私有字段 `finishCoordinate_`）、y 翻转、`validateUrl`/`validateLabel`；`ipCameras` 页是同一实体的另一套 ABP 风格 CRUD。
- **数据/缓存**：`LMapsServiceProxy` 的 `getAll` 有 30+ 数值范围过滤参数（当前页面基本全 null）；`getMapList` 每次列表成功后重建 `layerTreeData`（`localStorage`）；`IpCamerasServiceProxy` / `StatisticInfosServiceProxy.getAllLMapForLookupTable`；`getLMapForView` 被 8 个地图 modal 使用；`.ini` 导入 `POST /File/ImportMapInfoFromInt`；地图删除前 confirm 提示先删关联报警/巡检/摄像头。
- **坑**：地图标定公式需保留并单测；`getLayers` 假设 `type===0` 总图存在；重复声明 4 次；View modal 死代码、`lMap-organizationUnit-lookup` 半成品；视频 modal 默认开关状态复位、`finishCoordinate_` 私有字段；列表 60s 轮询重复拉 `getMapList`/重写 cache。

#### 4.2.2 标签管理（`locationMarkers`）

- **列表**：标题“标签管理”；标签下拉、组织机构选择、重置查询、导入 Excel、导出、全部删除、添加标签。表格列：全选框、IdentifyID、姓名、性别、组织、人员类别、证件号、电话、OtherInfo、操作(编辑/删除)；底部批量删除（有勾选时出现）；分页；空态。
- **表单**：`CreateOrEditLocationMarkerModal`（PrimeNG dialog + 分段/多 tab，模板中 code/教育/交底/手持设备字段被注释但模型仍带默认值）：
  - 基础：姓名、性别（男0/女1）、人员类别（`AppConfig:WorkTypeSetting` 逗号串或 `typeConfig.js` 回退）、IdentifyID（hex，≤12，保存左补 0 到 12 位，大写）、证件号、电话、其他信息；
  - 组织（三级组织选择，`level=3` 规则在 lookup modal）、照片（jpg/jpeg、≤30KB、必须 130×160 像素；上传到 `/File/UploadFilesToPath`）、颜色/形状（r1/r2、形状等资源）；
  - 设备绑定（`DeviceInHandInfo` 下拉，`deviceInHandInfoId`）、`outSiders`/访客标记等字段；保存校验 name/identifyID/organizationUnitId，电话格式，保存后刷新 `markerTreeData` + `abp.origin.update`。
- **批量/导入导出**：导入 `POST /File/ImportMarkerInfoFromInt`（FormData `file`，.xls/.xlsx）；模板下载 `/File/DownExcel`，导出 `getLocationMarkersToExcel` → `FileDto` → `/File/DownloadTempFile`；批量删除 `deleteAll(ids)`；“全部删除”需在弹窗中再次调用 `TokenAuthServiceProxy.login` 验证当前用户密码后 `deleteAllByNoParamter()`——**不要复用此模式**，Vue 用后端二次确认/权限。
- **数据/权限**：`LocationMarkersServiceProxy.getAll` 第 13 参名 `organizationUnitDisplayNameFilter`，前端传的是组织 id（契约待确认）；`isGranted` 完全不用于本页（只 `PermissionView`）；缓存 `markerTreeData` 空时会抛错；分页 `skipCount=page`；默认页大小由 `getTableViewMaxCount()` 动态决定。

#### 4.2.3 报警设置/查询（`locAlarms`）

- **Tab 1 报警设置**：工具栏 `下行MAC` + 下发/停止（`DataViewServiceProxy.uplaodDataControlCard(mac, flag)`，拼写为后端原名）+ 添加报警（`PermissionView==false`）；表格列：地图/名称/类型/开始/结束/超员人数/超时(s)/聚集半径(m)/高度/离地高度/透明度/是否启用(绿灰点)/操作；编辑/删除；无搜索（虽然代理支持）。
- **报警规则编辑器**（`CreateOrEditLocAlarmModal`）：
  - 字段：名称、地图（LMap 选择）、报警类型（非法闯入/闯出、区域超员、脱岗、全域聚集、SOS、越界、滞留、静默、人卡分离等；`alarmTypes` 字典 + 运行时 `AppConfig:AlarmTypeSetting`）、`gatherRadius`、`beginTime/endTime`、超员人数、超时、`fenceHeight/fenceOpacity/fenceOffset`、启用、监视方式（界面/声音/弹框/视频联动，5 位字符串 `monitorStyle`）、颜色、区域/标签 tab；`department` 组织 id 逗号串、`markerIds`；
  - 按类型联动禁用/显示：0/1 禁用数值；2 禁用 gatherRadius；4 使用整图（移除 Draw）；8 越界模式隐藏 tabs，显示 A/B 两矩形共 16 个数字输入；5/8 跳过数值校验；19 禁用人数/半径；SOS/越界跳过标签校验等；
  - 地图上 `Draw` 多边形/标签树选择人员，`GeoJSON.writeFeature` 后 `correctRegionY` 原地翻转；`all region` 空坐标时写空环；`monitorStyle` 数组与 `selectedCategories` 两套状态可能不同步；
  - **越界模式**把 16 个数按每 2 个组成 `{x,y}` 对象（不是标准 GeoJSON 坐标数组），保存为 `[[{x,y}×4],[...]]` 字符串，判定是两 Polygon 顶点互相包含（不判定边相交）；Vue 必须定义清晰 schema，不愿样继承。
- **Tab 2 报警查询**：日期范围（`bsDatepicker`，起止都绑 `_d` 且 id 重名）、报警类型 select（全部、alarmTypes、SOS 5、越界 8）；表格列：编号/名称/产生时间/类型/关联标签/处理意见/处理人/处理时间（`DealAlarmShow` 控制）；未处理行内 input + “处理”链接 → `editlarmContent({id,alarmContent})`；未处理/已处理状态；处理成功后 `abp.alarm.query` 减少 unread；SignalR 刷新。
- **数据**：`LocAlarmsServiceProxy` 方法、`AlarmHistoriesServiceProxy` 查询/编辑/删除；`IOControlServiceProxy`（声光配置，入口被注释）；SignalR 见 3.6；60s 定时刷新仅刷新 tab0；`delete`/导出无模板入口，`getLocAlarmsToExcel` 等未接。
- **坑**：`filterText` 无输入恒空；日期字段重名；`getTableViewMaxCount` 判断错变量；历史行内修改 dirty；`alarmTypes` 只有 8 项而枚举有 22 项（SOS/越界由模板补，其他类型需按设置）；`param` 类型 19 的文案与字段语义需后端确认；SignalR helper 动态脚本由 build 复制，不在源码 assets 中。

#### 4.2.4 访客管理（`customerManager`）

- 页面标题“访客查询”；筛选：到院日期 `bsDatepicker`（绑 `minGenerateTimeFilter._d`）+ 人员 `p-dropdown`（filter/virtualScroll，`markers` 来自 marker 树）+ 查询 + 导入 `.xls/.xlsx`；表格列：姓名、性别、身份证、身份类型、进院时间、是否离院、离院时间、目标地点、创建时间、绑定 RFID、绑定 MAC、操作（查看轨迹）；空态+分页。
- 数据：`CustomerManageServiceProxy.getAll`，60s 周期刷新；导入 `POST /File/ImportMacAndRFID`（FormData，需确认字段名）；`checkTrace(record)` 跳 `/app/main/loc/history` 并带查询参数。代码有 `macaddr` 下拉绑定错误（用 `bindTime`）、把 moment 对象直接写 query 的静态风险。

#### 4.2.5 统计管理（`statisticInfos`）

- 无搜索列表：所在地图、名称、开始/结束时间、操作（编辑/删除）；工具栏“添加统计”；`p-paginator` 存在但查询固定 `skipCount=0,maxResultCount=9999`（分页无效）。
- `CreateOrEditStatisticInfoModal`：名称、起止时间、部门/组织、地图、区域 GeoJSON（OpenLayers Draw）、标签树/组织；`StatisticInfosServiceProxy` CRUD + `getAllLMapForLookupTable`；列表每 60s 刷新；`statisticInfo` 嵌套字段。
- 坑：`moment('HH:mm')` 与字符串/moment 混用；保存成功却用 warn toast；导出函数无入口；60s 轮询；View modal 死代码。

### 4.3 隐藏但保留路由的 loc 模块（确认是否仍用）

- **区域设置 `RangeSetting`**：菜单唯一启用的设备域页面。单 tab“区域设置”；工具栏“新增区域”；表：区域名称/所属地图/操作；`CreateOrEditrangeSettingModal`（地图+多边形绘制/标签/区域类型 RangeType 0..6/坐标），`ExamineAreaSettingServiceProxy`/`RangeSettingServiceProxy` CRUD；路径优化 tab 被注释但代码保留（`CreateOrEditrangeSettingOptimizationModal`、先按名称删再批量 createOrEdit，无事务，`isOutBounds` 未定义）。区域类型枚举：0 吸附、1 定位、2 优化判断、3 优化模拟、4 优化、5 模拟点位、6 设备区域。注意高亮/覆盖与 `$` 分隔旧数据格式。
- **巡检 `locInspects`**：三 tab 巡检点/路线/结果；点位与路线均 OpenLayers 地图绘制、标签/组织树；周计划/巡检类型（正常/按周）、告警方式；代理 `InspectInfo/InspectPoint/InspectHistory`、`LMaps.getLMapForView`、`CalculateService`；DTO/旧 modal 残留、`mapCode` id↔code 转换、分页 bug、`isOutBounds` 未定义、`item['name']` 不存在、`InspectPoint.getAll` 把 nameFilter 当 sorting。
- **历史轨迹 `historyDataShow`**：2,517 行单体；OpenLayers 5 图层、Overlay/Select、滑杆/速度/暂停/时间轴、人员/访客卡片；`MarkerLoctionHistoriesServiceProxy.getHistoryList/getHistoryListByMap/getCurrentDayOnlinePeopleList/getDateList`、`DataView.getTodayCustomer`、`LMaps.getMapList`、`CalculateService/OlmapService`；日期/query 时间解析有 Invalid Date 风险，+8h；`innerHTML` 拼用户数据（XSS 面）；5 个历史 zip 备份未用。
- **报表 `reportInfo`**：两 tab（进出/静态）、组织树（`reportOriganzationGroupModel` 不限层级，emit `{type,data}`）、日期/班次/人员筛选、导出 `DownExcelForJinJieReport` / `DownExcelStaticForJinJieReport`；`Attendance.getAllByJinJie`/`getAllStaticByJinJie`；分页/标签与 API 语义需确认。
- **进出统计/绩效 `performmance`**：左结果表 + 右侧筛选/组织/标签/地图/绘区；`ReportServiceProxy.getReport`、`MarkerLoctionHistories.getDateList`、`LMaps.getMapList`、`OrganizationUnit.getOrganizationUnits`；`DrawMapModal` 最后位置、`PerOriganizationComponent` 组织选择（emit 扁平 `{id,level,displayName}`）；导出 `/File/DownExcelForReportHainei`；`skipCount=page`、+8h、URL 未编码等。
- **考勤 `employeeAttendance`**：日期区间（实际 max/min 同值绑定需确认）、人员下拉、查询、脱岗 dialog、导出 `/File/DownExcelForAttendance`、60s 刷新；分页 bug。
- **`ipCameras` / `alarmHistories`**：标准 ABP p-table 风格的重复页面；前者与 lMaps 摄像机 tab 同实体，模板保留 `Pages.IpCameras.Create/Edit/Delete`；后者与 locAlarms 报警查询重复，模板保留 `Pages.AlarmHistories.*`；alarmHistories 的 `CreateOrEditAlarmHistoryDto` 只有 `id`，新增/编辑没有实际字段可编辑。
- **`locJudgeCarPosition`**：车位/CarPosition 门限 + 地图点位 OpenLayers Draw Point；命名沿用巡检（deleteInspectPoint 等）；入口隐藏，先确认业务是否还使用。

### 4.4 loc 横切问题（重写必读）

- 手写列表分页 `skipCount = event.page` 普遍错误（只有 `ipCameras`、`alarmHistories` 用 `getSkipCount` 正确）；`getTableViewMaxCount()` 随窗口高度改变 rows，造成固定 rows 与变量 pageSize 混淆。
- 时间 `+8h`、日期/时间字符串、`moment.hour(23)` 原地修改、`moment` 直接进 queryParams 等多处；统一 ISO-8601（带时区）/后端约定。
- 坐标 y 翻转 8 处复制；`layerTreeData` 的根/总图 code 约定、`mapcode` 0/1 基准需用真实数据验证；新建 Vue 前抽取投影/GeoJSON 工具。
- 多页直接从 `markerTreeData`/`layerTreeData` 读取，没有缓存时抛错；页面依赖访问顺序；重写用 Pinia 共享 store + 初始化加载 + 失效。
- 导出两条路径：`FileDownloadService` 下载临时文件（带 token 拦截器）vs 直接 `<a href>`；后者可能 401；导入直接 `HttpClient` 手拼 `/File/...` 并手动加 Bearer；重写统一为上传/下载服务。
- 大量死代码/重复 modal（view modal、lookup modal、create-or-edit-locInspect、导出/删除未接等）；不要机械 1:1 移植。

## 5. 设备、照明与工单模块（13 个目录）

> 这些页面路由都在 `/app/main/loc/*`，`data.permission:''`；当前顶部菜单只启用 `RangeSetting`，其余设备/照明/工单菜单被注释。下面按业务拆分，详细字段与行号见 `analysis/raw/loc-devices.md`。

### 5.1 智能照明监控 `equipment`

- **六个 tab**：0 灯具监控（默认/实际初始化 currentTabIdx=4 控台监控，需对照模板）；1 时控计划；2 统计分析（ECharts）；3 灯具异常；4 控台监控（默认）；5 季节时间（`IsOpenSeasonSetting` 控制）。（模板顺序 `:5-12`：控台监控、灯具监控、时控计划、统计分析、灯具异常、季节时间；`currentTabIdx=4` 初始为控台监控）
- **控台监控**：地图/设备/控台下拉、日期区间、刷新/同步时间/切手动/切自动/开灯/关灯/设置光亮/设置时控（仅 `PermissionView=false`）等按钮；控台/灯具监控表，`nz-switch` 开关与手自动，checkbox 批量；设备离线禁止开灯。
- **灯具监控**：按灯具名/控台过滤、灯具列表、状态/电压/电流/温度/功率/亮度/在线时间等；单灯/批量开关与调光。
- **时控计划**：四个时段卡片、`CreateOrEditTimeDto`（时段开始/结束/亮度/类型/启用/currentSeason/季节设置），新增/编辑/删除/下发（`setTimeControlAllLight`）；保存时间 **+8h**、检查启用时段不重叠；`light-task` modal；`getAllByNoPage` 供批量选择；季节 overlay。
- **统计分析**：日期范围、地图、日/月/年切换、三图（能耗折线、报警饼图、报警柱线图）；`ServicesEnergyService.getEnyStatic/getAllLightEnergy...`、`getAllLightSumAlarm...`、`getAllLightAlarm...`；导出 `/File/DownLoadLightReportExcel`（直接 URL）。
- **灯具异常**：报警类型筛选、分页列表、`ServicesAlarmControlService.getHistoryAll`；`alarmEditModel` 配置四类阈值（`lightAlarmKey/lightAlarmStr/lightAlarmValue`，`createOrEdit(params)`）。
- **季节时间**：春夏秋冬各 StartDate/EndDate/StartDayTime/EndDayTime，`lightTaskModel` 中启用季节开关时自动填当前季节日期；`season-setting` modal；保存 `+8h`/08:00。
- **权限/开关**：`PermissionView` 隐藏写按钮，`IsOpenSeasonSetting` 控制季节 tab，`IsOpenControlAuthority` 判断被整段注释；无 `isGranted`。新增组件 `light-Position` 无模板引用无保存按钮、实际未启用。
- **风险**：统计 tab 切换时 `clearInterval(this.loadTimer)` 后再不恢复（轮询死亡）；批量命令没有 checked 时可能对当前记录全部执行；逐个 HTTP 不等待结果就弹成功；切 tab 不重置/重置过多筛选；`timeControlFlag/Type` 业务语义需后端确认；ECharts option 千行内联。

### 5.2 照明设备台账 `light-equipment`

- 两个 tab：**控台管理**（控台地址/名称/所属车间/地图/负责人/状态/更新时间；CRUD，`CreateOrEditControlDto` 27 字段，含双 IP/端口、三条链路 network/channel/transferMode/启用、地图点位置 GeoJSON）与**照明设备管理**（名称、MAC/地址、所属控台、地图、链路、高度、电压/电流/温度/功率/耗电量/在线状态；`CreateOrEditLightDto` 12 字段；地图点选择）。
- 设备操作：状态下拉过滤（全部/离线/在线，把当前项排首位）、添加设备/控台、设置感应距离/时间（全局 `SignalLimitDto{Distance,MinuteInfo}` 或单灯 `SignalLimitByLightDto{LightMac,...}`，距离选项 0.001/0.5/2.../20、时间 1/3/5/10min）、编辑/删除。
- 通用 `reportOriganzationModel`（组织/人员选择，三级规则）：`type=1` 车间必须三级组织、`type=2` 负责人/人员要求 `!code`（从 marker tree）；`origanization-group` 版本基本逐行复制只放宽层级校验。
- 子 modal：`light-control`（地图点 Draw、Y 翻转、校验 12 个必填、控台链路、MAC 8 位十六进制、`LMaps.getLMapForView`）、`light-device`（链路/高度/控台选择、MAC≤12、`light-control-table` 弹窗控台选择；`filterText` 未传导致搜索无效）、`light-control-table`（p-table lazy 选控台，传 `(2,skip,8)`）、`origanization-person/group`。
- **风险**：控台删除按钮绑定 `deleteLocAlarms(record.locAlarm)`，组件无该方法（点击报错）；专用组织/地图 lookup 未使用、实际用通用 lookup；SN 长度/必填矛盾；控台删除调用缺失；`getControl`/`getTree` 依赖缓存；`setSwitchModel` 未用；无导出；`light-Position` 未用。

### 5.3 设备/卡/工单（全部隐藏路由）

| 目录 | 主要业务与页面 | 主要 API/特点 | 静态可见问题（重写前确认） |
|---|---|---|---|
| `DeviceManage` | WIFI 设备（MapCode/点/SSID/信号/信道/形状颜色）与手持设备两 tab；导入/导出 WIFI；地图点选 | `ZH_WifiInfoServiceProxy`、`DeviceInHandInfoServiceProxy`、`LMaps`；`/File/ImportWifiDeviceInfoFromInt`、`/File/DownExcelByDevice` | 手持 tab 分页调 WIFI 列表（`paginate` 固定 `getDeviceList`）；`isSearchList=true` 后不恢复；lMap code 换算；`minlength/maxlength=4` 与保存补 12 位不一致 |
| `DeviceCardAndLora` | 测距卡、LoRa 基站、测距卡分组三 tab；卡关联 LoRa+三级组织、SN 补零；分组两卡+超限距离+时隙号 | `DeviceCardServiceProxy`、`DeviceLoraServiceProxy`、`DeviceGroupServiceProxy`、解除绑定 `sendMes(flag)` | 专用组织 lookup 实际没用（用 locationMarker 的通用版）；`sendMes` 返回值忽略；分页/缓存问题 |
| `Device4GControlRealData` | 4G 焊机实时/历史数据两 tab；日期筛选、导出；10s 轮询；解除绑定指令 | `Device4GControlServiceProxy.getAll/getAllByHistory`、`Device4GControlBind.sendMes`；`/File/DownDeviceBindHistoryExcel` | 计时器泄漏；历史 `skipCount1` 混用；`_d` 绑定；状态中文串 |
| `Device4GControlAndFire` | 焊机绑定 + 灭火器绑定两 tab，各有 modal CRUD | `Device4GControlBindServiceProxy`、`BindFireDeviceServiceProxy` | 焊机 tab 删除误调灭火器 `deleteDeviceFire`（严重）；无搜索；`PermissionView` 只隐藏部分 |
| `DeviceCardRealData` | 测距卡实时数据（读取双卡电压/状态/在线/距离/RSSI/运行状态） | `DeviceRealDataServiceProxy.getAllList`、`DeviceCardServiceProxy.getAll`；10s 轮询 | checkbox 无绑定；page→skipCount；原始缩放系数 |
| `DeviceWorkOrder` | 工单 / 在线编辑两 tab；图片+Excel 上传、表单详情、在线表格批量保存、删除、导出 | `WorkOrderServiceProxy`、`WorkOrderOnlineEditServiceProxy`、`DeviceGroup`；`/File/DownWorkOrderExcel` | 在线编辑 tab 分页调错接口；只编辑 9 列可能丢失其他字段；`PermissionView` 未用；上传字段多 |
| `Whitelight` | 灯控白名单：4 种文件导入入口（四个同名 p-fileUpload）、全部删除、同步位置、导出 | `ServicesLightService.getAllWhiteLight/DeleteAllByNoParamter/UpdateLightPosition`；`/File/DownWhiteLightExcel` | 共享 template ref；无权限/筛选；导入语义 UI 混乱；全删风险 |
| `para-config` | 历史轨迹/系统参数两栏，11 个配置（8+3，两次 createOrEdit） | `ParaConfigSettingServiceProxy.getAll/createOrEdit` | tenantId 硬编码 1；无校验/dirty；与 appconfig 开关可能重叠 |
| `dynamic-mark-is-online` | 左侧组织/人员树 + 右侧三栏；为“明天”设置应到名单；日期选择、保存 | `DynamicMarkIsOnlineServiceProxy.getAllList/createOrEdit` | 初始化顺序：ngOnInit 查询早于 ngAfterViewInit 建树；客户端日期判断；缓存人员树 |
| `locJudgeCarPosition` | 车位/门限列表 + 地图点选 modal | `JudgeCarPositionServiceProxy`、`LMaps` | 命名复制巡检；mapCode 同时当 code/id；无输入校验；菜单隐藏 |

### 5.4 设备/照明横切问题

- 分页普遍 `skipCount=event.page`；多处切 tab/分页调错接口。
- 批量命令逐条发送、不等待失败、无回滚；`PermissionView` 仅少数模板使用。
- 时间 `+8h`（时控/季节/监控）及 08:00 日界、`hour(0)` 等语义必须与后端确认。
- 导入/导出大量直接 `<a href>` 不带 token、URL 参数未编码；重写统一使用带 auth 的 fetch/blob 方式。
- 依赖 `markerTreeData/layerTreeData` 缓存且无空保护；应改 Pinia + API 初始化。

## 6. 管理与账户模块

### 6.1 组织机构/用户（产品定制，优先级 P1）

**`admin-user`（右上“用户管理”）**
- 顶部三个 tab：用户设置、操作角色设置、显示角色设置（第三个入口在 HTML 被注释，仍保留代码）。页面无路由权限、tab 内无 `isGranted`；点击右上入口需先输入当前用户密码，校验通过才跳转（仅客户端）。
- 用户设置：自绘表格 + `p-paginator`，列编号/用户名/操作角色(`menuOrder` 原样)/操作；`UserServiceProxy.getUsers(...)`；顶部“电焊机绑定校验”开关调用 `Device4GControlBind.getElectricState/updateElectricState`（与用户管理无关的业务，重写应拆走）。
- 操作角色：`MenuServiceProxy` CRUD（`CreateOrEditMenuDto{name,menuOrder}`），菜单权限 checkbox 值域是写死的中文 id（1 地图管理、2 标签管理、4 报警管理、6 区域设置、8 设备管理、7 行为分析、9 只读；3/5 隐藏）。`formatMenu` 映射却用另一套编号（6 设备管理、5 工单、8 焊机、3 设备绑定、7 实时状态……）——**编号冲突**。
- 显示角色：`AccordingRoleServiceProxy` CRUD；`CreateOrEditDisplayModal` 用 OpenLayers 在底图（`loading.png`、extent 1152×328）画多边形/编号点，右侧组织 `p-pickList`，保存 `rangeRegions`（GeoJSON 字符串，y 翻转）+ `organizationIds`；这是“地图区域 + 组织范围”的显示权限模型。
- 用户编辑 `CreateOrEditUserModaly`：用户名/密码/操作角色下拉；编辑时 `getUserForEdit` 后硬编码 `password='qwertyuiop'`，清空 email、phone、角色/组织等（见安全 R4）；**Vue 不应照搬该编辑实现**。
- 分页 bug：`paginate` 固定 `getAllUsers()`，tab1/2 翻页会展示错数据；`skipCount` 是页码而非 skipCount；`maxResultCount=getTableViewMaxCount()`。

**`organization-units`（右上“机构管理”）**
- 页面模板当前只渲染 `<organization-tree>`；`organization-unit-members/roles`、`add-member/add-role` 组件虽声明但未挂载，成员/角色管理在当前 UI 不可达。
- 组织树：PrimeNG `p-tree` + 右键菜单（修改/添加子组织/删除；拖动移动 `moveOrganizationUnit`）；加载 `OrganizationUnitServiceProxy.getOrganizationUnits()`，用 `ArrayToTreeConverterService`；新增/编辑 modal 仅 displayName（≤12）；删除后刷新 `getOrganizationUnitsWithMarkers()` 写 `localStorage.markerTreeData` 并触发 `abp.origin.update`；支持 .ini 导入 `/File/ImportGroupInfoFromInt` 与 `/File/DownGroupExcel` 下载。
- 风险：右键菜单权限硬编码；`ManageOrganizationTree` 绑定只在初始拖拽，菜单仍开放；组织树/成员/角色组件不完整；三级组织限制散落多个 lookup（部分 page 要求，部分不限）。

### 6.2 标准 ABP 管理页面（默认不在 theme12 菜单；低优先级/按合同保留）

| 页面 | 功能与关键点 | 重写建议 |
|---|---|---|
| `users` | 标准 ABP 用户 p-table：搜索/权限/角色/锁定筛选、创建/编辑（资料/角色/组织三 tab、随机密码、2FA 开关、激活邮件）、权限树、解锁、删除、导入 Excel `/Users/ImportFromExcel`、导出、模拟登录 | 若合同保留多角色管理，可迁；不要与 `admin-user` 混成一个模型；权限/动作按标准 ABP 重做 |
| `roles` | 角色列表（静态/默认 badge）、创建/编辑（权限树）、删除、实体历史入口 | 权限树组件可抽通用 `PermissionTree` |
| `auditLogs` | 操作日志 + 实体变更两 tab、lazy p-table、日期/用户/服务/方法/浏览器/异常/耗时过滤、只读详情、导出 Excel；审计耗时列 HTML 未输出（bug） | 组件化服务端过滤表；复用详情抽屉 |
| `maintenance` | 缓存列表/清单个/清全部、Web 日志/下载/刷新（Host） | Host 运维页，可不进首期；不要照搬 DOM 高度计算 |
| `hostSettings` | General/租户管理/用户管理/安全/邮件/发票/Other：时区、租户自注册、默认版本/功能、密码复杂度、锁定、2FA、SMTP 测试、账单、QuickTheme | 拆 Host/Tenant 两个表单 composable；字段多，建议首期不做或按需 |
| `tenantSettings` | General/Appearance(Logo/CSS 上传+清空)/UserManagement(自注册/LDAP)/Security/Email/Invoice/Other；直接写 `appSession.tenant.logoId/customCssId` + 操作 `<link id=TenantCustomCss>` | 改成响应式 branding 资源 store；模板 `setRandomPassword` 未定义残留 |
| `editions` | 版本 CRUD、功能树（FeatureTree，可复选框/文本/数字/下拉）、价格、试用/过期动作、移动租户到另一版本；Host | 仅多租户商业模式需要；复杂但独立 |
| `languages` / `languages/:name/texts` | 语言列表/CRUD/设默认、文本翻译按源（默认 `IndoorLbs`）/目标语言/过滤/编辑 | 若仍多语言保留；否则只读取后端中文包 |
| `tenants` | 租户 CRUD、数据库连接、版本、订阅期限、功能树、两步模拟登录、解锁、实体历史 | 多租户 Host 专用；按合同决定 |
| `subscription-management` / `invoice/:paymentId` | 当前租户订阅/支付历史/发票创建与打印（浏览器打印）/Stripe/PayPal 续订/切换循环支付 | 除非真实收费，首期退役；支付 SDK 太旧需整体重做 |
| `hostDashboard` | 新租户/收入统计、图表、即将到期/最近租户；部分占位统计/模板绑定未定义成员 | 低优先级；原 ABP 图表可删除 |
| `demo-ui-components` | 4196 行图标库 + 日期/上传/编辑器示例 | **明确不迁移**，删除路由或隐藏 |
| `ui-customization` | 13 个主题设置（实际 12 布局 + theme12）、预览图、保存系统默认/个人/恢复；每主题字段不同 | 首期只保留产品主题/品牌参数；移除 11 套 Metronic 配置 |
| `install` | 首次安装向导：连接串/管理员密码/客户端/服务端 URL/默认语言/SMTP/账单，`checkDatabase`、`setup` | 部署运维专用，独立 host/脚本；不要放在普通 SPA 路由 |

### 6.3 Account/Auth 细节（按页面）

- **登录**：产品极简深色登录页（世界地图 `login_bg.png` + 右侧 250px 玻璃卡）；字段仅用户名/密码/可选验证码；`validation-messages` 外层 `*ngIf="!touched"` 造成失焦后错误提示消失；无忘记密码/注册/语言切换/记住我入口；`LoginService` 处理 2FA/密码重置/returnUrl，成功后整页跳转。
- **2FA**：`send-code` 选择 provider、`verify-code` 输入码 + 90 秒倒计时；中间态仅在 `LoginService.authenticateModel/authenticateResult` 内存中，刷新/直进会退回 login；无恢复码。
- **找回/重置密码、邮箱激活**：标准 ABP 表单，依赖 `c` 链接参数 + `resolveTenantId`；重置密码 `tenantId === NaN` 永假；重复密码单向绑定；成功后可能自动登录；登录页没有入口。
- **注册**：`register` 是租户内手机号+短信验证码+密码+reCAPTCHA；`register-tenant` 是 Host 创建租户+管理员邮箱/密码+版本/支付类型；验证码/短信倒计时；注册后 `TenantRegistrationHelperService.registrationResult`（内存）驱动结果/支付页，刷新丢失。
- **版本选择/支付**：`select-edition` 免费/试用/购买/升级入口；`buy`/`extend`/`upgrade` 选择月/年周期、循环支付、网关；`CreatePayment` 返回 paymentId → 旧 Stripe Checkout / PayPal Checkout JS SDK 页面；成功后 POST successUrl、更新内存 registrationResult、跳转；支付路由无 AccountRouteGuard，旧 SDK 下架风险；重写通常需新版 Stripe/PayPal 或不做。
- **微信登录**：`wxloginCallback` 仅处理回调（code/state → `ExternalAuthenticate`），登录页没有发起按钮；`LoginService.getIsWeChatEnabled` 未在页面调用；属于半挂载能力。
- **账号壳**：`AccountComponent` 有 `appAutoLoginConifg` + 硬编码 `cadmin/C@123`（仅配置开启时生效）；`<tenant-change>`/`<language-switch>` 未挂载；`currentYear`/`getBgUrl` 等未用。

## 7. 共享与模板功能（Shell/Shared）

- **聊天**：`chat-bar` + `chat-signalr.service` + `commonLookupModal` 搜人；发文本/图片/文件/链接；`ChatServiceProxy` 好友/历史；localforage 保存打开/pin/选中；但 `chat-message` 的消息类型解析 `setChatMessageType()` 被注释，当前消息很可能不显示；`[innerHTML]` 有 XSS 风险；`theme12` 不显示 topbar 聊天入口，低优先级。 
- **通知中心**：`UserNotificationHelper` + `header-notifications`（只用于 Metronic topbar，theme12 无入口）+ `notifications` 路由 + `notification-settings-modal`；调 `NotificationServiceProxy`；桌面 Push.js 通知；unread 事件跨栏；可保留必要能力（报警通知另走 theme12 事件，不走这里）。
- **个人资料/账号弹窗**：登录记录、关联账号（链接/切换/解绑）、改密、头像上传裁剪、我的设置（Profile/2FA/短信）、通知设置；大量在 AppComponent 根以 `abp.event` 打开；theme12 没有 topbar 调用入口，当前用户基本触达不到，重写时可简化/按需做。改密/重置等有命名不一致等静态 bug。
- **`appServices`**：带类型的 Injectable 任意键值袋（`globalVar`、set/get/getByKey）；地图页存 `displayFeatures/childMap/region/name/video/dormat`，没有响应式/类型/清理；Vue 用 Pinia 或组合式局部状态。
- **路由/页面切换动画**：`routerTransition.ts` 定义 `appModuleAnimation()`/`accountModuleAnimation()`（滑入），theme12 使用；Vue 用 CSS transition / `<Transition>`。
- **静态/遗留**：快速主题面板（11 项，漏 theme4）、ThemeSelectionPanel、12 主题 brand、`theme12-brand` 未使用、FilterOriganizationPipe 恒返回 'ok' 未使用、language switch 未用、模板 topbar-menu copy 文件、演示页面、旧 hostDashboard CSS（Metronic m-*）等。

## 8. 功能保留/迁移/退役建议表（供产品确认）

| 组 | 功能 | 建议 |
|---|---|---|
| 必迁 P0/P1 | 登录、session/权限、theme12 壳、mapview 实时定位、地图/标签/报警/统计/访客/区域 7 个菜单页、admin-user（重构）/组织树（修正权限）、基础上传/导出/导入 | 作为 Vue 首个可用版本（MVP）范围 |
| 条件迁移 P2 | 历史轨迹、报表、进出统计、考勤、巡检、智能照明 `equipment`、`light-equipment` | 先确认线上是否启用/合同是否包含；按模块独立验收 |
| 低优先 P3 | 设备/卡/LoRa/4G/工单/白名单/参数/动态点名/车位、标准 ABP 用户/角色/审计/设置等 | 仅保留必要管理能力；可用新后台或直接废弃隐藏页面 |
| 明确退役候选 | Demo UI、install 进 SPA 路由、旧 `dashboard`/`realtime-location`/`dataview`/`mapLocation`/`deviceview` 重复页、11 套 Metronic 主题、支付/租户/语言/发票（若单租户）、聊天/旧通知、备份 HTML/zip、重复 lookup/view modal | 先做“是否还有 URL/书签/流程依赖”的审计，再删 |

**仍需产品确认的关键功能**：`IsOpenSeasonSetting`/照明模块是否启用；设备/工单模块是否仍用；`history`/`performmance`/`reportInfo`/`attendance`/`locInspects` 是否还上线；多租户与订阅支付是否保留；隐藏菜单是临时裁剪还是永久；3D 是否是首期验收项；视频是否仍用 WSAvcPlayer；`menuOrder` 真实字典与权限模型。

下一篇：[03 UI、布局与交互](03-ui-and-interaction.md)。
