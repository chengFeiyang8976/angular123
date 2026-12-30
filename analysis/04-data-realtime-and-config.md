# 04 数据层、实时事件、状态与运行时配置

> 数据来源：`analysis/reference/src` 中完整生成的代理（工作区原为零填充）和可读业务代码；API 清单由 `analysis/tools/api_catalog.mjs` 静态解析，未调用后端 Swagger。真实部署以可访问的 Swagger/抓包为准。

## 1. API 层全景

### 1.1 规模与文件

| 文件（reference） | 服务数 | 方法数 | 主机 | 说明 |
|---|---:|---:|---|---|
| `src/shared/service-proxies/service-proxies.ts`（52,419 行 / 2,096,208 B） | 87 | 472 | `remoteServiceBaseUrl` | NSwag 12.3.1 生成，主业务/ABP 标准 API；`@Injectable()` 构造注入 `HttpClient` + `API_BASE_URL`；含 440+ DTO/枚举类；日期用 moment |
| `src/shared/service-light/service-light.ts`（约 129 KB） | 7 | 49 | 45 个 `lightServiceBaseUrl`，4 个 `remoteServiceBaseUrl` | 手写风格的服务；`ServicesLightService`（18 方法）、`ServicesControlService`、`ServicesTimeControlService`、`ServicesSeasonSettingService`、`ServicesAlarmControlService`、`ServicesEnergyService` 走照明服务；`ServicesMarkersService` 3 方法走主服务 |
| `src/shared/service-home/service-home.ts` | 1 | 3 | `remoteServiceBaseUrl` | `ServicesHomeService`：`getOutLineMarkerLocatoin/getRealMarkerLocatoin/getSleepRealDataList` |
| `src/shared/monitor/montior.ts`（注意文件名拼写） | 1 | 2 | `VideoServiceBaseUrl`（switch） / 硬编码 `127.0.0.1:10006`（kill） | `MonitorService.switchMonitor(url,uid)`、`killMonitor(uid)`；视频转码服务控制 |
| `src/shared/service-outline/service-outline.ts` | 1 | 1（另有 1 个额外 URL） | `remoteServiceBaseUrl` | `ServicesOutService.OutlineToken()` → `/home/GetGZDtoken`；`getOutDetail(mac)` → `/home/GetNewTrainTopicToUser?joySuchMac=...`（方法体有 2 个 request，解析只取 public 方法计数；以文件为准） |
| `src/shared/code/code.ts` | 1 | 1 | `remoteServiceBaseUrl` | `CodeService.getCode()` → `/Code/getCode` |
| **合计** | **98** | **528** | | 470 个 DTO 类、27 个枚举（静态解析计数） |

> 注意：`service-light.ts` 等文件的方法返回类型常写 `Observable<void>`，但 `process*` 会把 JSON 赋给 `any`；`fromJS` 的 DTO 只在主代理完整生成。**TS 类型不能当作真实后端契约**，Vue 必须用 Swagger 重生成或以真实响应为准。

### 1.2 主要业务服务（按领域）

| 领域 | 主服务类（方法数）及代表方法 |
|---|---|
| 实时定位/大屏 | `DataViewServiceProxy`（25）：今日访客统计、实时/离线人员、今日/近 30 天报警、巡检/工作统计、A* 路径、客户信息等；精确方法列表见 `inventory/api-methods.csv` |
| 组织/标签 | `OrganizationUnitServiceProxy`（17）：`getOrganizationUnits`、`getOrganizationUnitsWithMarkers`、CRUD、成员/角色维护、`getOrganizationUnitsWithMarkersByDepartmentId`；`LocationMarkersServiceProxy`（12）：`getAll`、`getLocationMarkerForEdit`、`createOrEdit`、`delete`、`deleteAll`、`deleteAllByNoParamter`、`getLocationMarkersToExcel` |
| 地图/围栏 | `LMapsServiceProxy`（7）：`getAll`、`getMapList`、`getLMapForView`、`getLMapForEdit`、`createOrEdit`、`delete`、`getLMapForBackground`；`IpCamerasServiceProxy`（6）；`LocAlarmsServiceProxy`（10）；`StatisticInfosServiceProxy`（8）；`RangeSettingServiceProxy`（7） |
| 报警/巡检/历史 | `AlarmHistoriesServiceProxy`（11）：`getAll`、`getAlarmHistoryForEdit`、`createOrEdit`、`delete`、`deleteAll`、`editlarmContent`；`LocInspectsServiceProxy`（6）；`InspectInfoServiceProxy`（6）、`InspectPointServiceProxy`（5）、`InspectHistoryServiceProxy`；`MarkerLoctionHistoriesServiceProxy`（17）；`DataViewServiceProxy` |
| 统计/报表/考勤 | `ReportServiceProxy`（11）、`AttendanceServiceProxy`（5）、`StatisticInfosServiceProxy`、`ReportService` 等 |
| 人员/访客 | `CustomerManageServiceProxy`（4）、`AttendanceServiceProxy`、`LocationMarkerStatisticInfoRelationsServiceProxy`（6）、`ExamineReportServiceProxy` 等 |
| 照明 | `ServicesLightService`（18）：`getAllLight`、`getAllByLightName`、`getAllByDepartmentId`、`getLightStatic`、`getLightById`、`createOrEdit`、`delete`、`editControl`、`editControlType`、`editControlAllLight`、`timeControl`、`setTimeControl`、`setTimeControlAllLight`、`CreateSignalLimit`、`CreateSignalLimitByLight`、`getAllWhiteLight`、`DeleteAllByNoParamter`、`UpdateLightPosition`；`ServicesControlService`（4）、`ServicesTimeControlService`（5）、`ServicesSeasonSettingService`（5）、`ServicesAlarmControlService`（6）、`ServicesEnergyService`（10+，含按日/月/年拼接的信息方法）、`ServicesMarkersService`（3） |
| 设备/卡/工单 | `ZH_WifiInfoServiceProxy`、`DeviceInHandInfoServiceProxy`（5）、`DeviceCardServiceProxy`（5）、`DeviceLoraServiceProxy`（5）、`DeviceGroupServiceProxy`（5）、`Device4GControlServiceProxy`、`Device4GControlBindServiceProxy`（8）、`BindFireDeviceServiceProxy`、`DeviceRealDataServiceProxy`（2）、`WorkOrderServiceProxy`（5）、`WorkOrderOnlineEditServiceProxy`（4）、`DevicDevice...` 等 |
| 用户/组织/权限（ABP+定制） | `UserServiceProxy`（9）、`RoleServiceProxy`、`AccountServiceProxy`（11）、`ProfileServiceProxy`（13）、`TokenAuthServiceProxy`（13）、`SessionServiceProxy`（2）、`MenuServiceProxy`（4）、`AccordingRoleServiceProxy`（4）、`PaymentServiceProxy`（12）等 |
| 管理后台标准 | `TenantServiceProxy`（9）、`EditionServiceProxy`（8）、`LanguageServiceProxy`（7）、`AuditLogServiceProxy`（7）、`HostSettingsServiceProxy`、`TenantSettingsServiceProxy`、`UiCustomizationSettingsServiceProxy`、`NotificationServiceProxy`（6）、`ChatServiceProxy`、`FriendshipServiceProxy`、`InstallServiceProxy`、`CachingServiceProxy`、`WebLogServiceProxy` 等 |

**API 利用率**：项目有 528 个可调用方法，业务实际调用只覆盖其中一部分；大量方法/DTU 是 ABP 模板或旧版本残留。Vue 首期不要为未使用的后台/Payment/Tenant/Demo 方法生成全部客户端，按模块清单按需生成。

### 1.3 端点模式与协议约定

- 主 API URL 通常：`{remoteServiceBaseUrl}/api/services/app/{Controller}/{Action}`，HTTP 动词 `GET`（查询/动作）、`POST`（新增/修改/命令）、`PUT`（部分更新）、`DELETE`（删除）；生成客户端返回 RxJS `Observable<T>`，响应解析用 `process*` + DTO.fromJS。
- 非 `/api/services/app` 的独立端点：`/File/UploadFilesToPath`、`/File/UploadAStarFilesToPath`、`/File/ImportMapInfoFromInt`、`/File/ImportMarkerInfoFromInt`、`/File/ImportMacAndRFID`、`/File/ImportWifiDeviceInfoFromInt`、`/File/ImportGroupInfoFromInt`、`/File/DownExcel`、`/File/DownExcelByDevice`、`/File/DownLoadLightReportExcel`、`/File/DownExcelForJinJieReport`、`/File/DownExcelStaticForJinJieReport`、`/File/DownExcelForAttendance`、`/File/DownDeviceBindHistoryExcel`、`/File/DownWorkOrderExcel`、`/File/DownWhiteLightExcel`、`/File/DownExcelForReportHainei`、`/File/DownAlarmExcel`、`/File/UpdateLightPosition` 等（大量手拼 URL；部分带 query，直接 `<a>` 无 Bearer）。
- 用户导入：`POST {remote}/Users/ImportFromExcel`（FormData `file`，不是 `/api/services/app`）；租户 Logo/CSS：`{remote}/TenantCustomization/UploadLogo`、`/UploadCustomCss`、`GetCustomCss?id=`、`GetLogo?id=`、`GetTenantLogo?...`。
- 头像：`{remote}/Profile/UploadProfilePicture`（FormData FileType/FileName/FileToken）；聊天附件：`{remote}/Chat/UploadFile`；验证码：`{remote}/Code/getCode`。
- 视频：`MonitorService.switchMonitor(url,uid)` → `http://<AppConsts.VideoServiceBaseUrl>/switch?url=...&uid=...`；`killMonitor(uid)` → `http://127.0.0.1:10006/kill?uid=...`。
- 认证/租户头：见 01 §4；额外 `Abp.TenantId` cookie 在 `AppPreBootstrap`/手工 XHR 里显式加过。所有手写 `HttpClient.post` 要手动加 `Authorization: Bearer <token>` 的上传需统一替换为拦截器/请求封装。

### 1.4 核心 DTO/字段（从 `inventory/api-dtos.csv` 去重）

| DTO | 关键字段（`| undefined` 省略） |
|---|---|
| `LocationMarkerDto` | `id, code, name, workType, identifyID, phoneNum, idNumber, eduTime, jiaoDiTime, otherInfo, imgUrl, sex(Sex), outSiders, organizationUnitId, historyMacInfo, personType(PersonType), colorSetting, shapeSetting, deviceInHandInfoId` |
| `LMapDto` | `id, code, name, geoPointX/Y, type, filePath, width, height, currentLeftTopX/Y, currentRigthBottomX/Y（拼写 Rigth）, cankaoCurrentLeftTopX/Y, cankaoCurrentRigthBottomX/Y, cankaoFullMapLeftTopX/Y, cankaoFullMapRigthBottomX/Y, relatedLeftTopX/Y, relatedpRigthBottomX/Y（原文 pRigth）, horizontalSize, verticalSize, splitType(MapSplitType), workShop, floor` |
| `LocAlarmDto` | `id, name, alarmType(AlarmType), beginTime, endTime, overPersionCount, lessPersionCount, overSecond, regionGeojsonStr, gatherRadius, department, lMapId, monitorStyle, alarmDuration, colorSetting, fenceHeight, fenceOpacity, fenceOffset, isOpenAlarm`（`CreateOrEditLocAlarmDto` 多 `markerIds`） |
| `RangeSettingDto`/`ExamineAreaSetting` | 区域名称、类型 `RangeType`、地图、区域 GeoJSON、设备点位等（详细字段见 raw loc-devices §12；代码混用 RangeSetting 与 ExamineAreaSetting 两类） |
| `StatisticInfoDto` | `id, name, beginTime, endTime, department, lMapId, regionGeojsonStr` |
| `CustomerDto` | 21 字段：`id, dayDate, create_time, identityCardId, captureUrl, cardType, uploadId, personAddress, accessAddr, personSex, issuingAuthority, birthDate, identityType, bindTime, iconUrl, rfidId, personNation, personName, leaveTime, isLeave, mac` |
| `AlarmHistoryDto` | `id, name, mac, generateTime, alarmType(AlarmType), relateInfo, alarmContent, isDeal, dealUser, dealDatetime`（`CreateOrEditAlarmHistoryDto` 只有 `id`） |
| `IpCameraDto` | `id, geoVideoString, isDefault, urlAddress, name, cameraType(CameraType), lMapId, geoRegionString, cameraHeight, cameraRotateAngle, cameraCode, isOpenCamera` |
| `DeviceCardDto` | `id, cardSN, cardName, loraId, organizationUnitId, addTime` |
| `DeviceLoraDto` | `id, loraSN, loraChannel, loraIP, loraPort, loraNum` |
| `DeviceInHandInfoDto` | `id, deviceMac, deviceName, addTime` |
| `Device4GControlDto` | `id, beasonSN, currentState, cardSN, groupName, addTime, isOnline, isHaveElectirc, isDelete, imei, deviceName` |
| `DeviceCardRealDataDto` | `id, number, dayDate, cardIntervalNum, cardDistance, cardOverDistance, cardRSSI, cardSN1, card1Voltage, card1State, card1IsRunning, cardSN2, card2Voltage, card2State, card2IsRunning, create_time, allCardStatus(AllCardStatus)` |
| `WorkOrderDto` | `id, submitPeople, addTime, uploadImagePath, uploadExcelPath, remake, workOrderInfoDtos[]` |
| `InspectInfo`/`InspectPoint`/`IpCamera` 等 | 大量 `Get*ForViewDto`/`CreateOrEdit*Dto`，详见 `api-dtos.csv` 与 raw loc 报告 |

### 1.5 关键枚举（`api-enums.csv`）

- `AlarmType`（22 值）：0 非法闯入、1 非法闯出、2 区域超员、3 脱岗报警、4 全域聚集、5 SOS、6 休眠报警、7 工作报警、8 越界报警、9 滞留报警、10 静默报警、11 高风险闯入、12 净污区闯入、13 洗澡间滞留、14 超员缺员报警、15 交叉报警、16 超速报警、17 超时报警、18 跌落报警、19 人卡分离、20 超距报警、21 灭火器缺失。前端 `dict/alarm.ts` 只有 0/1/2/3/4/9/10/19；theme12 实时事件转换补了 5/6/8/9/10/19，但未覆盖 7/11–18/20/21——需产品确认显示映射。
- `MapSplitType`：0 整图、1 上下二宫格、2 左右二宫格、3 上下三宫格、4 左右三宫格、5 四宫格、6 上下六宫格、7 左右六宫格。
- `CameraType`：0 大华 RTSP、1 海康 RTSP；`AllCardStatus`：0 离线/1 在线/2 全部；`Sex` 0 男/1 女；`PersonType` 0 员工/1 承包商/2 访客/3 司机/4 押运员；`RangeType`：0 吸附区域/1 定位区域/2 优化判断区/3 优化模拟区/4 优化区域/5 模拟点位/6 设备区域；`InspectPointType` 0 巡检点/1 信标点；`InspectLineType` 0 正常巡检/1 按周巡检。
- ABP 标准：`EntityChangeType` Created/Updated/Deleted；`NotificationSeverity` Info/Success/Warn/Error/Fatal；`PaymentPeriodType` Monthly=30/Annual=365；`SubscriptionStartType` Free=1/Trial=2/Paid=3；`EditionPaymentType` NewRegistration=0/BuyNow=1/Upgrade=2/Extend=3 等。

## 2. SignalR 实时协议

### 2.1 Hubs、URL 与事件

| Hub 参数（`abp.appPath + ...`） | 服务类（重复副本） | 客户端注册事件 | 触发到 `abp.event` |
|---|---|---|---|
| `signalr-location` | **实际使用**：`MapSignalrService`（`map-location/maplocation.services.ts`，被 map-location、data-view 引用）、`MapViewSignalrService`（`map-dataview/maplocation.services.ts`，被 mapview 引用）、`deviceViewSignalrService`（`device-dataview/maplocation.services.ts`，被 deviceview 引用） | 均为 `getLocationMessage`, `statisticsMessage`, `getOfflineMessage`, `getShenYanHeartMessage` | `app.locationService.locationReceived`、`abp.locationService.statisticsMessage`、`abp.locationService.offlineMessageReceived`、`abp.locationService.shenYanHeartMessageReceived` |
| `signalr-location`（死代码） | `MapSignalrService`（`map-dataview/map-dataview.services.ts`、`map-location/data-view.services.ts`、`device-dataview/device-dataview.services.ts`） | `getLocationMessage`, `getLocationXinLvMessage`, `statisticsMessage`, `FaceRecognitionMessage`, `getOfflineMessage` | **没有任何组件 import 这三个文件**；页面监听的 `locationXinLvReceived`/`FaceRecognitionMessage`/`statisticsMessage1` 因此没有实际生产者（除非后端/其他未审代码另行触发 `abp.event`） |
| `signalr-alarmLocation` | `AlarmSignalrService`（`theme12/theme12.services.ts`） | `alarmMessage` | `abp.locationService.alarmMessage` |
| `signalr-alarmHistoryLocation` | `locAlarmSignalrService`（`loc/locAlarms/locAlarms.services.ts`） | `isUpdateState` | `abp.locationService.isUpdateState` |
| `signalr-chat` | `ChatSignalrService` | `getChatMessage`, `getAllFriends`, `getFriendshipRequest`, `getUserConnectNotification`, `getUserStateChange`, `getallUnreadMessagesOfUserRead`, `getReadStateChange` | `app.chat.*` 事件 |

- `SignalRHelper.initSignalR(callback)`：从 `enc_auth_token` cookie 取值，设置 `abp.signalr = { autoConnect:false, qs:'enc_auth_token=<encoded>', remoteServiceBaseUrl, url:'/signalr' }`，动态插入 `AppConsts.appBaseUrl + '/assets/abp/abp.signalr-client.js'`；`onload` 后才执行 callback。该脚本从 `node_modules/abp-web-resources/.../abp.signalr-client.js` 由 `angular.json` 的 assets glob 复制到 `/assets/abp/`，**不在 `src/assets` 中**。
- 每个地图 service `init()`（以及 theme12 的 `AlarmSignalrService.init()`）都会先 `abp.signalr.connect()`（连接默认 `{remoteServiceBaseUrl}/signalr?...`），再 `startConnection(...)` 连各自的命名 hub；**`abp.signalr.connect()` 不幂等**，一次进入地图页可能同时产生 `/signalr` + `signalr-location` + theme12 的 `signalr-alarmLocation` 多条连接。
- `abp.signalr.startConnection(url, configure)` 实现（node_modules 中）：`url = remoteServiceBaseUrl + url + '?enc_auth_token=' + ...`，即实际连接为 `remoteServiceBaseUrl + abp.appPath + 'signalr-location?enc_auth_token=...'`；使用旧 `@aspnet/signalr` 的 WebSocket 失败则降级 LongPolling。
- 客户端调用：`Map*SignalrService.sendCurrentMapID(oldMapid,newMapid,callback)` → `locationHub.invoke('sendMessage', oldMapid, newMapid)`；返回值/失败处理较粗。`LocAlarmSignalrService` 只有 server→client 事件。
- **重连逻辑重复**：每个服务 `configureConnection` 内 `start()` 失败 10s 递归；`connection.onclose` 若 `willConnect` 再 start；theme12/locAlarms `init()` 延迟 5s；`init()` 都会 `abp.signalr.connect()`，**没有按“同名 hub 已连接”去重**。切换页面/重复进入会残留或重复连接。Vue 应集中 ConnectionManager，按 hub 单例，引用计数开始/停止，指数退避重连，状态 store 与 UI 提示。
- 协议升级风险：后端若是旧 ASP.NET Core SignalR 2.1，`@microsoft/signalr` 新客户端不一定兼容；需先在真实环境验证。若后端可改，升级服务器并同步客户端是长期正解；若不可改，短期保留 `@aspnet/signalr 1.1.4` 但封装隔离。

### 2.2 `abp.event` 事件总线

静态扫描得到至少 **42 个事件名**（含大小写/拼写原样）；按链路分组：

- **位置/状态**：`app.locationService.locationReceived`、`app.locationService.locationXinLvReceived`、`abp.locationService.statisticsMessage`、`abp.locationService.offlineMessageReceived`、`abp.locationService.FaceRecognitionMessage`、`abp.locationService.shenYanHeartMessageReceived`、`app.locationService.connected`、`abp.locationService.isUpdateState`、`abp.locationService.alarmMessage`。
- **报警/控制**：`abp.alarm.info`、`abp.alarm.alert`、`abp.alarm.light`、`abp.alarm.query`、`abp.alalrm.sos`（拼写如此）、`abp.alalrm.monitor`、`abp.light.open`、`alarm.light.colse`（拼写如此，无生产者）、`abp.load.marker`。
- **组织/人员**：`abp.origin.update`（12 次 trigger、5 次 on）、`abp.originUnit.update`（组织树增改）。
- **聊天/通知/资料**：`app.chat.connected`、`app.chat.messageReceived`、`app.chat.unreadMessageCountChanged`、`app.chat.allUnreadMessagesOfUserRead`、`app.chat.userStateChanged`、`app.chat.userConnectionStateChanged`、`app.chat.readStateChange`、`app.chat.friendshipRequestReceived`、`abp.chat.friendListChanged`、`app.notifications.refresh`、`app.notifications.read`、`abp.notifications.received`、`profilePictureChanged`、`app.getRecentlyLinkedUsers`、`app.onMySettingsModalSaved`、`app.show.*Modal` 系列。
- **死/未用事件**：`abp.alarm.light` 唯一 producer（theme12 的 `abp.alarm.light` trigger 在注释里）无实际来源，但 AppComponent 有监听；`xj` toast 无 `pMessage.add` 生产者；`alarm.light.colse` 无 trigger；`app.locationService.statisticsMessage1` 无接收；若干 showModal 事件仅在 Metronic topbar 有用（theme12 无该入口）。Vue 不需要复刻事件字符串总线，改为 Pinia actions / 类型化 mitt 事件（按领域分）。

### 2.3 报警解析与 `monitorStyle`

- `Theme12LayoutComponent.setAlarmMessage` 监听 `abp.locationService.alarmMessage`，输入字段包括：`cmd`（报警类别中文串）、`alarmName`、`alarmTime`、`mac`、`macAddr`、`alarmPersions`、`alarmPersionsCnt`、`peopleMapCode`、`monitorStyle`（字符串 5 位 0/1）、`alarmnum`、可选 `allMarks` 等。
- 拼出的 `notifymsg` 字符串用于 UI toast；`monitorStyle` 按字符下标（0-based）：
  - `[0]==1` → 触发 `abp.alalrm.monitor`（视频联动）；
  - `[2]==1` → `this.audio.play()` 播 `./assets/mp3/info.mp3`（浏览器可能阻止自动播放）；
  - `[3]==1` → 触发 `abp.alarm.alert`（弹框 toast）；
  - `[4]==1` → 触发 `abp.light.open`（声光）；
  - 注释口头描述顺序“视频、界面、声音、弹框、声光报警”，index 1（界面）在本次解析里没有直接分支；旧字典 `alarmShowTypes` 的 value `'1','2','3','0'` 与这个索引体系也不是一一对应，需向后端/产品确认并统一为 enum/bit flags。
- 同时触发 `abp.alarm.info`（`generateTime`、`alarmType` 数字映射、`relateInfo`）供地图/大屏；SOS 另触发 `abp.alalrm.sos`；地图页监听到后显示告警/打开视频/SOS 弹窗。`abp.alarm.query` 在报警处理成功后由 locAlarms 触发，theme12 将 unread 计数减一。
- `initLightAlarm()` 当前在 theme12 ngOnInit 被注释；灯控报警浮窗数据不启动。`abp.alarm.alert`/`abp.alarm.light` → AppComponent 的两个 sticky p-toast（key alarm/light），三个 toast 模板（含 xj）由根更新。

## 3. 状态、缓存、轮询与存储

### 3.1 全局状态位置

| 状态 | 存放 | 特点 |
|---|---|---|
| 登录用户/租户/应用/主题 | `AppSessionService` 普通字段 + `localStorage.baseInfo`（整 user JSON） | 非响应式；切换租户/账号 reload；`baseInfo` 里含 `loginUserName/userName/organizationIds/menuOrder` 等被组件直接读 |
| 开关/feature flags | `AppConsts` 静态字段（bootstrap 从 appconfig 写入） | 全局可变静态，无 schema；生产配置缺失；测试/多实例不能并存 |
| ABP 权限/设置/本地化 | 全局 `window.abp`（`_.merge(abp, result)`） | 依赖外部脚本；所有 `abp.setting.get` 字符串 key |
| 地图/组织树缓存 | `localStorage.markerTreeData/layerTreeData` | 跨页隐式 store；无版本/过期/空保护；写入方（theme12/lMaps/locationMarkers/DeviceCard 等）与读取方分散 |
| 当前严控/声光 | `localStorage.yk`（JSON，包含 `locationMaker.identifyID` 等）、`localStorage.light` | 跨组件/刷新保持；删除时机不统一 |
| 地图页局部共享 | `appServices.globalVar`（displayFeatures, childMap, region, name, video, dormat） | 注入单例的任意键值，没有类型和响应式 |
| 组件局部列表/筛选 | 各组件字段 | 每个列表页独立维护 skipCount/filter/loading；筛选状态不恢复 URL（少数 queryParams） |
| 路由 keep 缓存 | `SimpleReuseStrategy._cacheRouters`（path 为 key，无淘汰） | 地图页状态/连接/监听常驻 |
| 临时跨页数据 | `TenantRegistrationHelperService.registrationResult` 内存单例（注册/支付）；2FA 的 `LoginService.authenticateModel/result` 内存 | 刷新丢失；支付成功回调直接改 `isActive`；Vue 应改服务端状态/流程票据 |

### 3.2 localStorage key 明细

| key | 写入 | 读取/用途 |
|---|---|---|
| `markerTreeData` | theme12 `getTreeDataFromServer`；locationMarkers 保存/删除后；DeviceCard 编辑保存后；organization-tree 删除后 | 地点/组织人员树、地图查找人员、loc 各 modal、访客/考勤/报表/巡检/动态点名/定位等 20+ 处 |
| `layerTreeData` | `lMaps.getLayers` 每次列表成功后；map 组件 `getLayers`/地图切换时 | `getAllMap/getMap/getMapCode`、地图选择、坐标 code/id 换算、巡检/统计/设备地图 modal |
| `baseInfo` | `AppSessionService.init()` | `DisplayService` 的 `organizationIds` 显示范围；组件读取当前用户；地图/主题12 用 `loginUserName/userName/menuOrder` |
| `yk` | 地图页设严控目标 | theme12 报警解析时判断当前严控对象，触发 `abp.alalrm.sos` 条件 |
| `light` | 某些灯控/声光操作 | AppComponent `closeAlarm` 后 remove；theme12 等判断 |
| `out` | 外部/临时输出（低频） | 其它模块 |
| localforage keys | ChatBar 的 `app.chat.isOpen/pinned/selectedUser` 等 | 只聊天使用；Vue 若做聊天可改持久化 plugin |

### 3.3 定时器/轮询扫描

静态扫描见 80 处 `setInterval/setTimeout`。主要节奏：

| 位置 | 周期/行为 | 清理现状 |
|---|---|---|
| theme12 layout | 1s 更新时间（`now`） | `this.timer` 未赋值，`ngOnDestroy` 的 clearInterval 无效；未退订 router/event |
| map-dataview / data-view | 20s：`getAlarmInfoTypeCharts`、`getTreeDataFromServer`、`getCustomersList`、`updatePersonInfo`、`loadTodayPersonTrace`、`getTodayCurrentCustomer`、`getAlarmHistories`、`getTodayBlackAndAlarmPerson`；20s `getSleepingMarker`；3s `onFilter`；5s 组织树 marker 同步；初始化 1.5s loading 进度；20s 后延迟统计 | 大量 setInterval 未保存/未清理；keep 路由复用后实例常驻；组件销毁时部分未 clear |
| map-dataview 初始化 | 3s 后加载 2D/3D 模型；20s 后再取数据/图表；`loadingPercent` 到 97 后清自身 | 依赖路由 reuse 的单例生命周期 |
| 6 个 loc 列表页（lMaps/locationMarkers/locAlarms/statisticInfos/attendance/customer） | 60s `reloadPage` 全量刷新 | 多数在 ngOnDestroy clear；页面隐藏仍请求；切 tab 可能重置/没重置 |
| equipment | 60s `reloadPage`；进入统计分析 tab `clearInterval(this.loadTimer)` 后不再恢复 | 轮询死亡 bug |
| Device4GControlRealData / DeviceCardRealData | 10s 刷新 | 切历史/离开可能泄漏 |
| DeviceManage/DeviceCardAndLora/DeviceWorkOrder 等 | 部分有 reload 定时；见 raw |
| 登录/2FA | 2FA 90 秒倒计时、短信 10 秒倒计时 | 组件销毁清理？需按页面验证 |
| 其它 | 地图弹窗中 `setTimeout` 延时加载、toast/buttonBusy setTimeout | 大多无 cancel |

**Vue 设计**：统一 `usePolling(task, interval,{pauseOnHidden, pauseOnRouteLeave, immediate, errorBackoff})`，`onScopeDispose` 清理；地图页 keep-alive 用 activated/deactivated 控制，不要保留无主计时器。

## 4. 运行时配置与 Feature Flag 矩阵

### 4.1 `appconfig.json` 字段（dev）与使用

| 字段 | dev 值 | 使用位置/含义 | prod 是否提供 |
|---|---|---|---|
| `remoteServiceBaseUrl` | `http://192.168.31.62:22742` | 主 API、SignalR remote、上传/下载/logo 基址 | ✅ `http://39.96.18.209:8887` |
| `appBaseUrl` | `http://192.168.31.62:4200` | 登录跳转、`SignalRHelper` 脚本、文件/静态 base | ✅ `http://39.96.18.209:8888` |
| `lightServiceBaseUrl` | `http://192.168.31.61:22741` | 照明服务代理 | ✅ `http://39.96.18.209:8897` |
| `modelServiceBaseUrl` | `http://39.96.18.209:9999/tileset.json` | 配置保留的模型地址；**当前地图范围未读取**（htengine 用 `basicPath` + `externalModels`，旧 Starter 用 `basicPath`），是否另有消费者待确认 | ✅ 同左 |
| `HKCameraUrl` | `http://137.41.61.183:8889/cn/` | 海康 iframe/相机 | ❌ |
| `VideoServiceBaseUrl` | `192.168.31.61:10006` | `monitorSocket='ws://'+...` / MonitorService switch | ❌ |
| `VideoAnalysisSystemURL` | `http://192.168.31.61:22742/` | 视频分析跳转 | ❌ |
| `appAutoLoginConifg` | false | True → AccountComponent 用硬编码 cadmin/C@123 自动登录 | ❌（undefined→falsy） |
| `IsIframe` | **true** | AppRouteGuard 跳过登录；theme12 用户固定 CAdmin；iframe 集成模式 | ❌（undefined→false） |
| `Is3DDisplay` | true | 地图 2D/3D | ❌ |
| `PermissionView` | false | 隐藏多处写按钮的只读模式（menuOrder 含 9 时也能置 true） | ❌ |
| `DealAlarmShow` | true | 报警处理列/处理人信息是否显示 | ❌ |
| `IsOpenSeasonSetting` | true | equipment 季节时间 tab | ❌ |
| `IsOpenControlAuthority` | true | 照明控制权限（多处判断被注释） | ❌ |
| `IsOpenHeatRate` | true | 心率显示（部分分支为空/待实现） | ❌ |
| `IsOpenDebug` | false | 地图调试工具/模型控制项 | ❌ |
| `IsJumpVideoAnalysisSystem` | false | 地图加入视频分析跳转按钮 | ❌ |
| `IsShowFaceRecognition` | false | 二道门人脸/陌生人数据面板 | ❌ |
| `IsHaveLightDataView` | false | 灯控数据视图/布局入口 | ❌ |
| `IsUseCameraCode` | false | 视频用 iframe（宇视 camera code）而非 WSAvc canvas | ❌ |
| `IsHKCamera` | true | 海康 iframe 相机路径 | ❌ |
| `peopleModelScale` | 3 | 3D 人员模型缩放 | ❌ |
| `heightScale` | `"0|1200|0|12"` | 楼层/高度映射（3D 模型） | ❌ |
| `SimulateLocation` | `"000000000417|971|1139|1577|1123|0"` | 模拟位置串（测试/演示） | ❌ |
| `generalDrawing` | `"室外"` | 默认总图/模型名称 | ❌ |
| `turnDistance` | 3000 | 路径/轨迹距离参数 | ❌ |
| `cycleInterval` | 200 | 地图刷新/模拟周期（代码有 fallback） | ❌ |
| `ConvertPosition` | true | 总图坐标转换开关 | ❌ |
| `linkList` | `"张江法庭|http://192.168.31.61:4200|院本部|http://192.168.31.61:4200"` | 多站点跳转 | ❌ |
| `linkListSelectIndex` | 1 | 默认站点索引 | ❌ |
| `Version` | `"4.3.1"` | 显示/版本 | ❌ |
| `localeMappings` | angular/moment 映射 | locale 库转换 | ✅（prod 有） |

> 归因：`AppPreBootstrap.getApplicationConfig` 逐字段赋给 AppConsts；生产配置缺字段时静态属性为 `undefined`。一些代码尝试兜底但写法有误（如 `AppConsts.Is3DDisplay==false;` 只是比较未赋值），所以线上 prod 是否真按默认 false 运行需结合实际部署配置。**Vue 以 schema 列出所有字段，prod 必须完整提供或显式默认。**

### 4.2 服务端 ABP Setting（运行时 `abp.setting.get`，不在 appconfig）

| Key | 用途 |
|---|---|
| `App.UiManagement.Theme` | AppComponent 选 12 个 layout；ThemeHelper 也读 |
| `AppConfig:title` / `AppConfig:Copyright` | theme12 系统标题/版权（默认文案仅 fallback） |
| `AppConfig:CrossIsOpen` | 是否显示越界报警（toString === 'true'） |
| `AppConfig:WorkTypeSetting` | 标签人员类别列表（逗号分隔） |
| `AppConfig:AlarmTypeSetting` | 报警类型列表（逗号分隔） |
| `AppConfig:IsOpenCode` | 登录图形验证码开关（'true'） |
| `AppConfig:popTimeOut` | 历史轨迹弹窗/回放 timeout |
| `MapMarker:ImageUrl` | 默认人员 marker 图标路径 |
| `operate_config:query` | 是否显示组合查询/performmance 菜单（'True'） |
| ABP 标准 | `App.UserManagement.*`（QuickTheme、self registration、captcha、SMS）、`App.TenantManagement.*`（注册/试用/订阅通知）、`Authentication.WeChat.IsEnabled`、`Recaptcha.SiteKey`、`Abp.Zero.UserManagement.TwoFactorLogin.*` 等 |

这些 settings 由服务端 `AbpUserConfiguration/GetAll` 注入 `abp`；Vue 需要求后端提供稳定配置接口或在 bootstrap 时读取并 typed store。

## 5. 外部依赖与运行时集成

| 外部/独立子系统 | 配置/入口 | 关键契约/风险 |
|---|---|---|
| 室内定位 SignalR | `signalr-location`，`remoteServiceBaseUrl` + `enc_auth_token` query | 旧 `@aspnet/signalr` 协议；payload 类型不固定（`location` 字符串/对象、`mapcode/mapCode` 大小写混杂）；重连/重复初始化 |
| 报警 SignalR | `signalr-alarmLocation`、`signalr-alarmHistoryLocation` | theme12 700 行字符串解析；`monitorStyle` 5 位；SOS/声光/视频联动 |
| 视频转码 | `VideoServiceBaseUrl`（`ws://...`）；MonitorService switch/kill | WSAvcPlayer 非 npm 全局脚本；硬编码 localhost kill；无鉴权/错误处理；多 canvas |
| 海康/宇视视频 | `HKCameraUrl`、`IsUseCameraCode`/`IsHKCamera`；`iframe#myIframe*` | iframe URL 拼接规则与跨域/登录 cookie；新旧两套分支 |
| 2D/3D/HT 引擎 | 2D 自研 `Starter2d`（`assets/src/js/start.js`，混淆单行 JS）；3D 旧 `Starter`（`EngineFile/js/starter.js`）；mapview 新 3D `htengine3d 8.0.21`（间接 three 0.155，`externalModels` glb）；`EngineFile/js/HtEngine.js`、`location.js`、`AStar.js`、`workers.js` 等 | 不是 OpenLayers；全局脚本/混淆资产，版本注释“针对神延西湾版本升级到 mainCore.v2.3”；旧引擎无类型边界；许可/升级路径未知；`modelServiceBaseUrl` 当前未读取 |
| 照明/设备服务 | `lightServiceBaseUrl`、`ServicesLightService` 等 | 返回类型声明不可靠；6 个服务多个基础路径；批量命令无事务；时区 |
| 外部文件/导入导出 | `{remote}/File/*`、`/Users/ImportFromExcel`、`/TenantCustomization/*` | 手拼 URL、直链无 Bearer、query 未编码；文件名/参数语义（Int/Excel 混用） |
| 高德/其他路线优化（可选） | `assets/common/js/pathOptimization.js`（module）、`org.js`、`assets/src/js` | 非 npm 模块；`historyDataShow` 有未用的 `PathOptimization` 等 import；路径优化 tab 被注释 |
| 通知/桌面 Push | `push.js`、`abp.notifications` | 浏览器权限；与 in-app toast 三套通道 |
| 支付/第三方登录 | Stripe Checkout 旧脚本、PayPal Checkout、微信 OAuth 回调、reCAPTCHA（reCAPTCHA base `https://recaptcha.net/recaptcha/api.js`） | 旧 SDK 可能不可用/不合规；登录页未挂 OAuth 入口；Vue 默认不做除非合同要求 |
| 码/模板生成 | `/Code/getCode`、`sampleFiles`、`cookieconsent`、`FreezeUI`、`SweetAlert2` | 多为旧辅助，按需替换 |

## 6. 坐标、时间与本地化数据约定

### 6.1 地图引擎与坐标/载荷约定（先区分两套体系）

**A. 主定位地图（实时渲染）**

- 2D 是自研 `Starter2d`（从混淆的 `assets/src/js/start.js` 导入），**不是 OpenLayers**；它用 `basicPath:'../../../assets/src/'` 自己加载固定场景/模型/标签资源，初始化回调 `{mapnum,name}` 产生场景列表，`SetPoint({map,mac,position:{x,y},type})` 绘制人员；`LMaps.filePath/width/height` 和 `layerTreeData` 不驱动它的底图/场景。3D 是旧 `Starter`（`EngineFile/js/starter.js`）或 mapview 的 `htengine3d`+`three`；`htengine3d` 通过 `externalModels` 的 glb 列表与 `basicPath:'../../../assets/'` 加载。
- **2D 实时载荷**（`signalr-location` → `getLocationMessage`）：`message.location` 可为 JSON 字符串或对象，字段 `mapcode, x, y, dianLiang`（部分读取 `power`）；`message.macAddr` 常带 `mac` 前缀，业务标识普遍取 `.substring(3)`。地图坐标是引擎内的场景像素/模型坐标；Y 翻转 `extent[3]-y` 主要出现在编辑用的 GeoJSON modal，主引擎的 2D 点坐标原样传 `x,y`。
- **3D 实时载荷**：`MapCode, DataX, DataY, DataZ, IsJump, AllMarks, DistanceNumber, OperationTime`；`heightScale`（如 `"0|1200|0|12"`）把 Z 线性映射到模型高度：`min2 + (z1-min1)*(max2-min2)/(max1-min1)`；`peopleModelScale` 控制人物模型缩放；`IsOpenHeatRate` 是**心率/体征**开关，不是热力图（`heatMapColors` 配置与未调用的 `GetHeatMapInfoBy*` 不代表活动热力图）。A*：`AStarDataServiceProxy.getAllLIst` 返回 `{mapCode,aStarDataInfo,gridSize,byteXLength,byteYLength}`，`aStarDataInfo` 字符序列按 0/1 障碍网格解码；map-location 用 Worker、mapview 主线程按 `AllMarks` 修正实时落点；服务端路径接口 `DeviceInHandInfoServiceProxy.createAStarPath` 以配置 `SimulateLocation` 为起终点（非用户绘路径）。
- **编号空间必须显式对齐**：业务地图 `layerTreeData` 的 `code/id/type`（总图 type===0、code===1 等假设）与引擎场景 `mapnum/MapCode` 是两套 ID，目前靠回调字段 `my_model_px_switch` 等换算；`model_px_switch`/`model_tiles` 是共享模块级数组，多实例 init 会重复 push；mapview 的 3D 分支中出现 `MapCode-1`、旧页面用 `mapcode-1`/`getMapByCode(Number(mapcode)+1)`、2D 直接用 `mapcode`。**必须用真实引擎返回值和后端样本建立 `businessMapCode ↔ engineSceneId` 映射并使用唯一 `MapProjection`/normalizer，不能猜 0/1 基。**
- 引擎版本/方法名差异：旧 Starter 回调 `{mapnum,cn_name,isFirst,child}`，htengine 回调 `res.data[]{map,name,child}`；`switchScene({map})` vs `ChangeSceneto({map})`；`openFence` 参数在旧/新版本不同；`cancelMonitorTo` 在一些版本是对象/回调参数。混淆 JS 内部行为、模型资源完整性和许可都无法从本仓库确认。

**B. 管理/编辑页的 OpenLayers（不是主地图）**

- lMaps 摄像机/地图 modal、locAlarms 围栏 modal、rangeSetting、statisticInfos、locInspects、history、performmance/drawMap、admin-user 显示角色编辑器等使用的是 **OpenLayers 6**；这里才是 `Projection(code:'xkcd-image', units:'pixels', extent:[0,0,w,h])` + `ImageStatic` 的像素图片底图、`Draw/GeoJSON` 等。
- 这些 modal 的底图来自 `LMapsServiceProxy.getLMapForView(id)` 的 `lMap.filePath/width/height`，`extent=[0,0,width,height]`；`LMapDto.related*/cankao*/current*/splitType` 用于分图→总图坐标计算；`CalculateService.GetMasterPoint/GetMasterMapAxis` 的算法与 `MapSplitType` 0..7（整图/上下或左右二、三、四、六宫格；6=上下一半×左右三分之一，7=上下三分之一×左右一半）需要单元测试。
- 保存/载入 modal 时用 `correctRegionY` 做 `y' = extent.height - y`，多处原地改数组/GeoJSON；统一为纯函数并避免双翻。`LocAlarm` 越界模式保存的是非标准 `[[{x,y}×4],[{x,y}×4]]`，`RangeSetting` 旧数据有 `$` 分隔；Vue 应定义明确 GeoJSON/领域 schema 并做兼容迁移。
- `code` 与 `id`、总图 `type===0`、`layerTreeData[0].data.lMap.id`、总图 `code===1` 的假设施于 loc/设备页各处；`mapcode` 与 `getMapByCode(code+1)` 偏移分散；必须用真实数据确认并写入共享工具测试。
- `DisplayService` 的显示范围过滤（组织 ID + `displayAreaLayerFeatures` 的几何 `intersectsCoordinate`）属于该“显示角色”模型，不是地图渲染；Vue 需改为显式 scope + 服务端 ACL。
- 主地图 2D 不要沿用 `layerTreeData` 的 `lMap.filePath` 作为“底图”的旧假设；管理页 OpenLayers 是另一条数据路径，两者目前共享“地图 code”却不同源，这是重写最容易被忽略的风险。

### 6.2 时间与时区

- 所有 DTO 时间由 NSwag 生成 `moment.Moment`，请求参数直接传 moment；JSON 通常为 ISO 字符串/微软日期格式；前后端时区语义未统一文档。
- **多处硬编码 +8h**：`history-data-show.component.ts:989-998,1033-1042,1107-1116,1158-1163`、`performmance.component.ts:200-209,250-259`；`light-task.component.ts:171-181`、`season-setting.component.ts:196-218`；`equipment` 日期设 08:00，`Device4GControlRealData` 用 `moment.hour(0)` 等。静态代码常同时使用 `moment().set('hour',...)` 原地修改；不可作为新系统规则，必须请后端给出 UTC/Local/带偏移的标准。
- `momentFormat` Pipe：空返回 ''，否则 `moment(value).format(format)`；`momentFromNow` 同。Angular date pipe（theme12 时钟）用浏览器本地；根 `LOCALE_ID` 来自 ABP 语言，`NZ_I18N` 固定 zh_CN，语言切换部分不联动。
- i18n：ABP source `IndoorLbs`，`l(key,...args)`/`localize` pipe fallback key；前端 `dict` 中文常量 + 大量硬编码中文（HTML 80/211 含中文 8233 字；TS 23539 字含注释/日志）。Vue 需建立 `zh-CN` JSON + `t()` 兼容层，服务端语言文本可继续走 ABP 本地化 API。

## 7. 数据层对 Vue 重写的直接约束

1. **API client 重新生成/分层**：先用 `nswag/service.config.nswag` 指向真实 Swagger 重新生成主代理，补全 light/home 服务类型；不要照搬 52k 行生成类和 moment DTO 构造器到新工程；用 openapi-typescript/orval/custom fetch wrapper；对 `/File/*`、上传/下载、自定义 API 单独建 module。
2. **统一 baseURLs**：`remoteServiceBaseUrl`、`lightServiceBaseUrl`、`videoServiceBaseUrl`、`modelServiceBaseUrl`、`HKCameraUrl` 等放 env/runtime config；Monitor kill 的 localhost 硬编码、`HKCameraUrl` 公网裸 IP 不可直接复用；CORS/allowlist 由服务端/网关配。
3. **请求/错误规范化**：Bearer 与租户 cookie/头、`enc_auth_token`、`.AspNetCore.Culture`、ABP AjaxResponse 解包（需真实响应验证）、401→登录/刷新 token、403→无权限页面、i18n 错误、traceId。当前大量组件无 error 处理。
4. **实时集中化**：每个 hub 一条连接、typed payload、订阅引用计数、重连/心跳/可见性策略、登录/租户切换时重建、离开地图自动释放；对 `monitorStyle` 写纯函数单测；不要把 theme12 700 行解析留在 layout。
5. **Store 边界**：`config`（runtime flags+settings）、`session`（user/tenant/permissions/menu）、`org`（树/人员/缓存）、`maps`（lMap/坐标/图层）、`realtime`（点位 map/在线统计/连接态，非响应式大对象用 markRaw）、`alarms`（实时队列/未读/处理）、`devices`/`lighting`（按需）、`ui`（抽屉/布局/密度）。清理 localStorage 依赖；如为兼容老页面需保留读写，集中封装 `LegacyStorageBridge` 并标注过期时间。
6. **轮询/日期/坐标工具**：统一 `usePolling`、date-time 工具（ISO/dayjs 或继续 moment 但封装）、`MapProjection`/`GeoJson` 工具；配套单测对照旧 JS 函数（可用 Node 脚本从参考代码抽纯函数做黄金数据）。
7. **安全**：删掉 `IsIframe` 免登录、`cadmin/C@123`、`pdfygl/Admin123456`、`qwertyuiop` 等；服务端必须对每个 API 做 role/tenant/row-level 校验；前端隐藏按钮只是 UX。

下一篇：[05 Vue 重写方案](05-vue-rewrite-plan.md)。
