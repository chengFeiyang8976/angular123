# 03 界面布局、视觉系统与交互

> 依据：`analysis/raw/visual-system.md`（逐 CSS 选择器/资产核验）与 `analysis/raw/shell-and-shared.md`（壳/布局/交互），结合 `02` 的功能细节。产品样式盘点口径：`src/app` + `src/account` 的 97 个产品样式文件、约 17,525 行；不计第三方 `assets/metronic` 的 1,100+ CSS。  
> 以下“视觉观感”由源码/CSS 推导；未做运行时截图，具体覆盖结果需恢复后基线验证。

## 1. 设计语言总览

### 1.1 核心定位：深色指挥中心，不是浅色业务后台

- **画布**：`#000F2A` 近黑海军蓝（`layout.less`/theme12/地图 SCSS 一致）；首屏 `index.html` 另有 `#002c37`（闪色/优先级冲突）。
- **强调**：亮青蓝 `#00B3FF`、`#17c6e4`、登录按钮 `#00c5ff`、深青按钮 `#037ca3`；大量半透明深蓝面板（`rgba(0,18,51,.5)`、`rgba(0,36,102,.3)`、`rgba(0,15,42,.8)`）和青蓝 1–2px 描边/内发光。
- **装饰**：位图皮肤（`header_bg1.png`、`login_bg.png`、`Group 8.png`、`index*.png`、`mapview/*`）；文字/数字是主要信息载体，图标体系混用。
- **密度**：桌面控制台式紧凑：表格行 30px、正文 13px、面板标题 16px、标签 18px/字距 3px、头部时钟 24px、主标题 36px、KPI 数字 62px。
- **动效**：`.4s` 按钮/标签过渡、`.6s` 侧栏展开/收起、`.3s` 关闭、0.8s 呼吸点、`animate.css` 全量引入；路由 `routerTransition` 滑入。
- **模式**：实际产品是单一深色（cockpit）；管理后台部分用内联深色压暗，支付/发票/host dashboard 仍保留浅色 Metronic 模板，形成“三段式”视觉不一致。

### 1.2 视觉签名（Vue 设计系统应保留）

1. `#000F2A` 深蓝底 + `#00B3FF/#17c6e4` 青蓝高亮；
2. 半透明深蓝面板 + 1px 青蓝描边 + 内发光 hover；
3. 圆角胶囊标题（20px 圆角、30/40px 高、渐变描边）+ 右侧青色计数；
4. 地图两侧 440px 渐变到透明的可折叠浮层，内嵌 352px 卡片；
5. 竖向数码管风格计数器（45×72px、62px 竖排、`num_bg.png` → 新实现建议 CSS/SVG）；
6. 列表页 180×40 标签、30px 表格行、13px 字、原生细网格 + 透明底；
7. 登录页世界地图插画 `login_bg.png` + 右侧 250px 玻璃卡 + 青色主按钮；
8. 红色报警悬浮/告警 toast（`#ff8080`）作为最高优先级视觉提示；
9. 所有业务文案中文化、领域化（“目标定位/在线人数/告警记录/区域统计”）。

## 2. 全局样式加载链与样式作用域

### 2.1 构建时与运行时的双加载

1. **angular.json 26 条全局 styles（顺序即层叠优先级）**：
   - Bootstrap 4.1.1 → ngx-bootstrap datepicker → animate.css → Quill → famfamfam flags → PrimeNG 7.1.3 + nova-light + PrimeIcons → SweetAlert2 → cookieconsent → 自定义 PrimeNG 补丁 → Poppins/Roboto → 深色 fork 的 `assets/ngx-bootstrap/bs-datepicker.css` → Metronic vendors.bundle.css → `src/app/shared/core.less` → `src/app/shared/layout/layout.less` → `src/styles.css` → PrimeFlex 2 → ng-zorro-antd.min.css → iconfont。
   - 结论：**ng-zorro 全量 min.css 最后加载**，会覆盖 `core.less` 的 `~ng-zorro-antd/ng-zorro-antd.less` 和 `layout.less` 的 entry.less 定制；PrimeNG 的浅色 nova-light 主题要靠后面的大量 !important/全局覆盖压暗。
2. **运行时 DynamicResourcesHelper**（`analysis/reference/src/shared/helpers/DynamicResourcesHelper.ts`）：按 `App.UiManagement.Theme` 再插入 `assets/metronic/themes/{theme}/css/style.bundle.css`（约 1.0–1.35MB）、PrimeNG datatable CSS、`common/styles/metronic-customize.css`、`themes/{theme}/metronic-customize.css`、`metronic-customize-angular.css`，以及 ThemeAssetContributor 附加字体 CSS（theme2/5/8/10 Asap Condensed，theme3/4/6/7/9 Montserrat；theme12 为空）。
3. `core.less` 只有 9 行（整包 import ng-zorro Less）；`layout.less` 1,124 行包含 ng-zorro entry、粗暴 reset `* { margin:0; padding:0; }`、旧 `.index_*`/`.slide_*` 大屏样式、全局 `.w1360`/`html,body{font-family:"微软雅黑";background:#000F2A;min-width:1360px}`、输入/下拉/树/滚动条/tooltip 覆盖；很多选择器（`.slide_left` 等）在 211 个产品模板中 0 使用。
4. 根 `index.html` 还有内联 `html,body {font-family:微软雅黑;background:#002c37;min-width:1360px;margin:auto}`；`src/styles.css`（reference 174 行）只有工具类/glowing/cesium-popup，不承担主体样式。
5. 组件样式 **不是隔离的**：62 个组件用 `ViewEncapsulation.None`（含大量 loc/设备/admin 页面），31 个 TS 里有 `:host >>>` / `/deep/` 覆盖 PrimeNG/ng-zorro 内部节点。任何迁移都要先区分“全局覆盖规则”和真正的组件局部 CSS。

### 2.2 字体与图标

- **中文字体**：系统“微软雅黑”（`layout.less:121` + `index.html`），没有中文 Web 字体；另有 56 处 `font-family: Microsoft YaHei`、4 处 `Source Han Sans CN`、7 处 `arial`；Metronic 引入 Poppins/Roboto/Montserrat/AsapCondensed（4.4MB 字体，主要服务原装后台/旧主题）。
- **字号实测高频**：14/16/18/22/30/32px，正文 12–14；非设计系统字阶，多为 px 魔法值。
- **图标同时 6 套**：Font Awesome 4/5（模板约 207 处）、Metronic flaticon（约 513 处）、PrimeIcons（约 82 处）、ng-zorro Ant 图标（49 处 `nz-icon`）、自研 iconfont（`font_2605296_auwq33dtwf9.css` 17 个字形 + `assets/iconfont/iconfont.css` 1 个字形，font-family 同名冲突，后者可能覆盖前者）、少数内联 SVG/图片。
- 模板实际使用 26 个 `icon-*` 类，其中 12 个在两套 iconfont 里都无定义：`icon-gongzhong`（25 次，最高频）、`icon-baojingzhiwen`（17）、`icon-zhuzhuangtu`（15）、`icon-linechart`、`icon-radio`、`icon-img`、`icon-color`、`icon-zuzhi`、`icon-jinggao1`、`icon-arrow-right`、`icon-only`、`icon-refresh`。**线上可能已有缺字图标**；Vue 应全部换成 SVG 图标系统并补齐设计。
- 图片资源里 `People/2/*`、`People/3/*` 共 10 张被模板引用的头像缺失；`loading.jpg` 实为 GIF、`login_bg3.png` 实为 JPEG、`num_bg.png` 实为 WebP。

## 3. 设计 Token（从 CSS 逆向，建议作为 Vue primitive/semantic token 初稿）

> 原工程几乎没有 CSS 自定义属性（仅 `device-dataview.component.scss` 少量 `--p-width`）；以下为**建议语义名**，并非现有变量。

### 3.1 颜色

| 语义 | 值 | 用途 |
|---|---|---|
| `--color-canvas` | `#000F2A` | theme12、地图、列表页底 |
| `--color-canvas-boot` | `#002c37` | index 内联首屏底（与 canvas 冲突，新系统统一） |
| `--color-surface-1` | `#001a23` | 弹窗/下拉/旧面板 |
| `--color-surface-2` | `#001f30` | 输入、树、滚动条轨道 |
| `--color-surface-3` | `#012638`/`#012d3b` | PrimeNG 下拉/表头 |
| `--color-panel` | `rgba(0,18,51,.5)` | `.list1_center` 列表面板 |
| `--color-panel-2` | `rgba(0,36,102,.3)` | 列表容器/表格/输入 |
| `--color-tab` | `rgba(0,179,255,.4)`（active `.6`） | 列表伪 tab |
| `--color-primary` | `#00B3FF` | 高亮数字、计数、图表主色 |
| `--color-primary-alt` | `#17c6e4` | 时钟/日期、次级数字 |
| `--color-accent-deep` | `#037ca3` | 主按钮/标签 hover |
| `--color-accent-hover` | `#00b0e9`/`#0c789f`/`#0e5e7d` | 多版本 hover，新系统收敛为一个 |
| `--color-auth-accent` | `#00c5ff`（hover `#0492bc`） | 登录按钮 |
| `--color-link` | `#1890ff`/`#108ee9` | Ant 链接/图标 hover |
| `--color-success` | `#52c41a`/`#67C23A` | 在线/启用/成功 |
| `--color-warning` | `#FFA500`/`#FF9000`/`#f7b733`/`#ffb822` | 低电量/告警数等（多值收敛） |
| `--color-danger` | `#FF4500`/`#ff8080`/`#fd397a` | 报警、电量、表单错误、告警 toast |
| `--color-muted` | `#8299BF`/`#909399`/`#888`/`rgba(255,255,255,.5)` | 次要/离线文字 |
| `--color-border` | `#003446`/`#002466`/`#023547`/`#0a2f39` | 面板/表格/输入细线 |
| `--color-border-strong` | `#125d70`/`#1facc0` | hover/发光 |
| `--color-chart-1..5` | `#0091fe #00c7d3 #12c37b #ff9000 #9732ec` | ECharts 折线/柱/饼主色板 |
| `--color-chart-axis` | `#96F5F6`/`#647ba1`/`#62799f`，网格 `rgb(12,46,108,.5)` | ECharts 轴/刻度 |
| `--color-chart-pie` | `rgba(0,126,255,.7)` 等 5 个半透明色 | 人员类型饼图 |
| 原装 Metronic 色 | `#5867dd/#a7abc3/#6c7293/#282a3c/#E08283/#8877a9/#FE21BE` 等 | 主题选择/发票/host dashboard，新系统不继承 |

### 3.2 字体/字号

| 语义 | 值 |
|---|---|
| `--font-sans` | `"Microsoft YaHei", "微软雅黑", "Noto Sans SC", Arial, sans-serif`（Vue 建议补 Noto Sans SC 子集或明确 Windows-only） |
| `--font-latin-data` | Poppins/Roboto（新系统可统一 Inter/系统无衬线，数字需等宽） |
| `--fs-xs / sm / base / md / lg / xl / display` | 9 / 12 / 13–14 / 16 / 18–22 / 24–36 / 36–62 px（设计时收敛） |
| `--fw-normal/medium/bold` | 400 / 500 / 700 |
| `--ls-tab` | 3px（列表标签） |
| `--lh-control` | 40px（标签/按钮控件） |

### 3.3 圆角、阴影、间距、层级

| 类别 | 值/用法 |
|---|---|
| 圆角 | 2–3（小）/4–5（输入、标签、面板）/8（登录卡）/10（弹窗）/20（标题胶囊）/50%（头像） |
| 边框 | 1px 常规细线；2px 输入/强调；强调框常配内发光（`#125d70 0 0 20px inset`、`#0a2f39 0 0 10px inset`），登录卡外发光 `0 0 15px 5px #013f51`，弹窗阴影 `0 3px 14px rgba(0,0,0,.4)` |
| 间距 | 4/5/10/15/20/30 px；`.det` 左右 20；列表页顶 96；表格行 30；控件 30/40/46 |
| 主要尺寸 | 内容框 `w1360`；theme12 头图约 64–72px 内容让位（页面自定 60/86/96）；地图侧栏 440px/内卡 352px；底部访客条宽 1125px；统计数字位 45×72px |
| 层叠建议（新） | map 1 / overlay panel 10 / header 20 / popover 30 / modal 40 / toast 50；旧代码从 2、3、9、10、94、999、1102、10001 到 99999999 无层次 |
| 动效 | 150/300/400/600ms；原值 `.4s` `.6s` `.3s`；告警呼吸 `0.8s ease-out infinite`；glowing `2s infinite` |

### 3.4 断点/响应式

- 基准是 **1360px 起的桌面大屏**：`html,body{min-width:1360px}`（`layout.less`/reference index/account）与 `.w1360`；地图/列表/主题12 外壳**无任何响应式断点**；只有少数原装 ABP 页面/聊天/版本选择有媒体查询；移动端模板（kt-header-mobile/offcanvas）在当前产品实际不可用。
- 实测产品样式：351 处 `position:absolute`、396 处固定 `width:px`、374 处固定 `height:px`；绝对定位布局是主要迁移难点。
- **4K/高清**：地图页把 SCSS 整份复制 ×2 作为 `.highDefinition` 块（`map-dataview.component.scss:2532-5016`、`device-dataview.component.scss:2721`、`history-data-show.component.less:220-224`）；但 map-dataview 在 `ngOnInit` 中把 `highDefinition` 写死为 `false`，无 UI 可切换，且根元素同时挂 `.home_main` 与 `.highDefinition` 而 SCSS 使用后代选择器 `.highDefinition .home_main`，**4K 规则实际既不可达也不匹配**；`nzWidth=140` 等分支同样不可达。Vue 应以 token/根 font-size/容器查询实现密度，不再复制 CSS。
- 建议验收视口：1366×768（最低）、1920×1080（主）、2560×1440、3840×2160（+100%/125% 缩放）；地图屏 <1600 时可让侧栏 320px 或默认收起；列表页 <1360 横向滚动表格而不是缩字。

## 4. 页面布局模式

### 4.1 产品壳 `theme12`

```text
┌──────────────────────────────────────────────────────────────────────┐
│ 当前菜单标题▾            header_bg1.png / 系统标题 36px        时间 24px │ 绝对 header #000F2A，z10
│                          日期 14px  用户名▾(用户/机构/退出)          │
├──────────────────────────────────────────────────────────────────────┤
│                    .index_center.w1360 (固定 1360)                    │
│  ┌────────────────────── 页面内容 router-outlet ───────────────────┐  │
│  └─────────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────┘
                           右下：.lightAlarm(300×170, 红色, z10001)
管理密码 p-dialog(300)、全局 toast / spinner 位于根
```

- 左上不是 logo，而是 `currentTitle` 下拉；中间是文字品牌 `systemTitle`，无 tenant logo（theme12-brand 未在模板使用）；右侧时钟/日期+用户下拉；无侧栏/footer（版权被注释）；下方内容区硬性 1360px 宽。
- 页面内容需要自己加 `margin-top:60/86px` 或 `.list1_center padding-top:96px!important` 来避让 header；Vue 建议改为 CSS Grid 的 app shell 区域，不再靠页面魔法 padding。

### 4.2 地图工作台（mapview 当前活动布局） 

```text
┌──────────── header(theme12, absolute) ────────────┐
│ [告警数据圆环]   [地图全屏：Starter2d/htengine3d] [人员统计 4KPI]   │
│ [历史告警视频]     + popup/tooltip           [实时视频预览]      │
│ [告警记录列表]                                 [区域统计表]      │
│   可折叠左栏 440                   可折叠右栏 440    │
│           中间右侧圆形工具条；加载进度遮罩              │
│      底部：楼层/模型单选；访客分类条+搜索+卡片（1125）        │
│      视频/报警处理/组织/标记详情弹窗（绝对定位）             │
└──────────────────────────────────────────────────────────┘
```

- 侧栏背景 `linear-gradient(90deg, rgba(0,15,42,1) 4%, ... 透明 95%)`；收起用 `left:-480px` / `right:-480px`（transition .3s–.6s）；面板卡片 352px 宽，使用 `Group 8.png` 背景（200×176 原图被拉伸到 352×280，视觉发糊）。
- 面板标题 `.title_tf`：40px/30px 高、圆角 20px、iconfont 图标 + 16px 标题 + 右侧青色 `.title_pip` 计数；环状 `nz-progress` 配 4 色（蓝/青/绿/黄绿），中心数字与标签；当前活动模板**没有 ECharts**（旧图表面板均在注释里；ECharts 在 equipment/device 等其它页）。
- 顶部地图 popup（`.ol-popup`/`cesium-popup`）：半透明蓝底、圆角 10、最小宽 280；`tooltip-view` 深色。
- 底部工具/访客条使用位图按钮（`AllPeople.png`/`ImportPeopleSelect.png`/`alarmPeopleRed.png` 等），选中/未选中两套图；搜索 input 为 `.s-input`；每张访客卡有头像、身份、证件号、来访时间、目标区域、轨迹/严控/四摄图标。
- 视频弹窗为完全手写 DOM + canvas/iframe，`width/height` 固定像素，使用 `top` 绝对定位；报警处理弹窗含 textarea+input+两个 Btn；组织弹窗内含 `#container1` 再渲染地图。
- 旧 `mapLocation` 布局另有顶部翻牌 KPI、左侧树、右侧 ECharts、底部灯控工具条；Vue 统一工作台时可将其交互归并为“报警/人员/区域/照明”面板变体，而非另一套页面。

### 4.3 列表/查询页骨架（`.list1_center`）

```text
┌ .list1_center (padding-top:96, bg rgba(0,18,51,.5)) ──────────────┐
│ ┌ .det (padding 5px 20px) ─────────────────────────────────────┐ │
│ │ [tab1 180×40][tab2...]                [筛选 label+input][查询] │ │
│ │                                        [导入][导出][添加]  .top  │ │
│ │ ┌ .down.table_list (grgba(0,36,102,.3), border #002466) ────┐ │ │
│ │ │ <perfect-scrollbar><table cellspacing=1>                  │ │ │
│ │ │ thead td: rgba(0,179,255,.4), 30px 行高, 13px, 居中     │ │ │
│ │ │ tbody td: 透明, hover #013b4e; 操作列 <a>编辑/删除        │ │ │
│ │ │ 空态 `.table_null` “暂无数据”                             │ │ │
│ │ │ 分页 .paginator-main (绝对底部居中)                        │ │ │
│ │ └────────────────────────────────────────────────────────┘ │ │
│ └──────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────┘
```

- 23+ 模板首行是 `.list1_center`（如 `locAlarms.component.html:1`）；右侧工具条 `.table_opera` 内 `.member_list`/`.radio_list`/`.date_list`/`.t_m`；输入 `.e_input`；按钮使用 PrimeNG pButton 或原生 `.btn`；右对齐 `.operate_btn`/`.a_h`。
- 查询控件：`bsDatepicker`（部分 `_d` 直接绑定）、PrimeNG `p-dropdown`（filter/virtualScroll）、原生 `<select>`、`p-fileUpload`；日期/下拉的宽度/行高由全局 layout.less 控制。
- 表格并非 PrimeNG：原生 `<table cellspacing="1">`，列宽内联 `style="width:150px"`，30px 行高，无 th（表头也是 td），无排序/选择器组件；checkbox 全选/批量逻辑在各页手写。
- 空态/加载：`.table_null` 文案 + `spinner.show()` 或 `primengTableHelper.isLoading` / `buttonBusy`。列表面板没有统一 skeleton/错误态。
- 旧/新两种后台页混用：`ipCameras`/`alarmHistories`/users 等用 PrimeNG p-table 的 `.primeng-datatable-container` + p-paginator；列表页样式与手写表不同，新系统应收敛为一套 DataTable。

### 4.4 表单与编辑弹窗

- 弹窗以 PrimeNG `<p-dialog>`（30 处，主要在 map/device/设备）与 ngx-bootstrap `bsModal`（82 个文件）并存；ng-zorro 弹窗基本不用。弹窗内部常是 Bootstrap `form-group row` + `col-*` 栅格、`p-dropdown/p-calendar/p-inputSwitch/p-fileUpload/p-tree/p-table`。
- 输入样式来自全局：`.e_input`、`.m-input`、`.ng-valid`、PrimeNG `.ui-inputtext`、Bootstrap `.form-control`、深色 bsDatepicker；禁用仍是浅灰 `#f4f4f4!important`，与深色不匹配。
- 模态标题/内容在 theme12 用 `:host >>> .ui-dialog` 深色覆写；其他页面多为默认 PrimeNG/BS 样式，靠 None 覆盖，视觉一致性差。
- 校验以模板驱动 `ngModel` + `required/maxlength/pattern` + `validation-messages` 为主（672 处 `[(ngModel)]`、120 个模板）；自定义验证器：`validateEqual`（确认密码）、密码复杂度 `requireDigit/requireLowercase/requireUppercase/requireNonAlphanumeric/requiredLength`、`validateLabel/validateUrl/validateUserLabel/validateIsNumber`；没有 Reactive Forms（0 处 FormBuilder/FormGroup），Vue 必须重建校验模型。
- 上传：`p-fileUpload` customUpload 手写 `HttpClient` FormData、`FileUploader`（头像/租户 Logo）或 `ng2-file-upload`，成功后 emit 事件刷新父列表；上传 URL 多样（`/File/UploadFilesToPath`、`/TenantCustomization/UploadLogo`、`/Profile/UploadProfilePicture` 等）。弹窗编辑失败多数只有 console 或无处理。

### 4.5 后台/管理页

- ABP 页面模板：`kt-subheader` + `kt-content` + `kt-portlet` + PrimeNG p-table；通过内联 `style="background-color: rgb(0,32,47)"` 局部压暗，或 None 样式覆盖表头/输入/下拉；`users`、`auditLogs` 等采用高级折叠筛选。
- 组织树页面只渲染树；`ui-customization` 用 ngx-bootstrap pills 及 12 张 `metronic-themes/*.png` 预览（其中 theme12 预览是原装 Metronic 截图，**与真实 theme12 不符**）。
- 发票/Host Dashboard 保留旧浅色 Metronic/flot 样式；`kt-*` 与 `m-*` 两代 class 并存。
- 建议 Vue 后台采用统一 AdminLayout + 同一套暗色 tokens；如无合同要求，首期只做 admin-user / 组织 / 必要设置，不复刻全部 ABP 页面。

### 4.6 登录/账户页

- `login_head` fixed 62px、`.login_bg` 全屏 `login_bg.png`（1920×900 深青世界地图点线）、`.login_det` 绝对定位 `top:50%; margin-top:-108px; right:22%; width:250px; background:rgba(0,43,53,.4); border-radius:8px; box-shadow:0 0 15px 5px #013f51`；输入图标 `login1.png`/`login2.png` + 透明背景 29px 输入、验证码行；主按钮 180×40 `#00c5ff`、hover `#0492bc`，文字“登 录”。
- 登录标题“浦东法院人员定位系统”硬编码；其他客户端名与旧公司名在 HTML 注释里。登录没有 forgot/register/2FA entry，这些页面仍用 ABP 原装 `kt-login__form` 风格，视觉不统一。
- 账户页全部 `min-width:1360`，登录卡在窄屏会溢出；`lang="en"` 与中文内容不符；可访问性需重新设计。

### 4.7 图表/仪表盘样式

- 活动 ECharts 主要在 `equipment`、旧 `map-location`/`data-view`（部分注释）、host-dashboard（原装）等；当前活跃的 mapview 只保留 `nz-progress` 告警环，没有活动 ECharts。图表高度固定（165/180/195/200/210px），TS 内联坐标轴颜色/图例/tooltip，无统一 theme。
- 统一色板 `#0091fe #00c7d3 #12c37b #ff9000 #9732ec`（部分 20 色槽循环）；饼图半透明版；轴色 `#96F5F6/#647ba1/#62799f`；无全局图表 wrapper/响应式 resize 策略，迁移应抽 ECharts theme + `useChart` composable。
- 原装 host-dashboard 用 ngx-charts / flot 遗留；Vue 不必保留。

## 5. 互动模式目录（迁移时逐条设计）

| 互动 | 现状 | Vue 设计要求 |
|---|---|---|
| 顶部菜单/伪 tab | 纯 `<a href="javascript:;">`/routerLink 手写 active class；地图内 tab 也多是静态；没有键盘 tab 语义 | 统一 `AppTab`/`RouterTabs`，带 keyboard/focus/ARIA；保持 URL 可回退（最好 query/path） |
| 查询/筛选 | 点击“查询”显式触发；有的 ngModelChange 即时查询（下拉）；日期 `bsValueChange`；`reset()` 清条件；部分字段无 UI 输入 | 表单模型与查询条件分离；debounce 即时筛选；重置回默认；空态/错误态可恢复 |
| 分页 | 手写 `skipCount=page` 或 p-table lazy；部分 rows 动态；部分不分页/固定 9999；`isSearchList` 隐藏分页 | 后端分页标准 `page/pageSize` → `skipCount` 换算；统一分页器；修 query 重入 |
| 弹窗/删除确认 | bsModal/p-dialog；删除用 `message.confirm`/SweetAlert2；部分空确认文字；`buttonBusy` 逐按钮 | 统一 AppDialog/ConfirmDialog，处理异步 loading/error/取消；删除显示对象名/权限 |
| 导入/导出/下载 | p-fileUpload/手写 Http POST FormData/直接 `<a href>`；文件下载 `FileDownloadService`（带 token）与直链并存；导出参数未编码问题 | 统一 upload/download 服务（Bearer、错误、进度、格式校验）；导出前确认过滤/范围；下载用 blob 或带 token fetch |
| 地图绘制/点选 | **管理页地图编辑弹窗**用 OpenLayers Draw/GeoJSON、右键删除、坐标翻转（多个 modal 复制；私有字段 `finishCoordinate_`）；**主工作台**用自研 Starter2d/htengine3d，围栏/标签由引擎 API 绘制，没有 OL 图层/绘制 | 编辑页抽 `MapEditor` + 绘图工具条；主工作台通过 `MapEngine` 适配器；数据层存标准 GeoJSON；投影与 y 翻转统一工具 |
| 地图交互 | 鼠标拖拽缩放、双击放大视频、滚轮/方向按钮地图滚动、click popup、组织树右键、拖拽节点移动 | 定义键盘+鼠标等价操作、焦点样式；地图指针事件与 Vue overlay 分层，避免 Vue 重渲染毁掉 OL 实例 |
| 实时/告警 | 轮询（60/20/10/3s）+ SignalR + `abp.event` + toast + 弹窗 + 自动播音频/声光 + 视频联动；`monitorStyle` 控制 | 集中 RealtimeStore + AlarmCenter；连接状态/重连提示；告警去重/合并；可配置静音/关闭；切页面暂停/恢复订阅；后台标签页降频 |
| 图表下钻/联动 | 告警环 hover 提示 / click 筛选；摄像头区域点击；部分 ECharts 有 click event | 统一图表事件契约；hover/click 状态反馈；表格与图表筛选联动 |
| 通知/加载/空态 | PrimeNG toast keys（主要 `tc`）、ngx-spinner、SweetAlert2、buttonBusy、`.table_null`、loading 遮罩；错误处理不足 | 统一 Snackbar/Toast 类型 + 全局错误拦截；skeleton/empty/error 三态；关键异步有取消/重试 |
| 主题/语言 | 快速主题面板（漏 theme4）、后台 Visual Settings、语言弹窗写入 cookie+reload；`NZ_I18N zh_CN` 硬编码 | 首期只保留产品主题；品牌/标题/版权/语言放 runtime config；主题切换无需整页 reload（或按后端约定） |
| 键盘/可访问性 | 无 tabindex/aria，链接 `user-select:none`，图标按钮无 label，输入 `outline:none`，微型文字/低对比；无统一 focus-visible | WCAG 2.1 AA 为门禁：focus-visible、button 语义、图标 aria-label、对比度、最小字号 12px、图表数据表替代 |

## 6. 资产盘点与治理

### 6.1 总量/分类（工作区实物，已含恢复验证）

- `src/assets`：**2,804 文件 / 3,362,137,880 B ≈ 3.13 GiB**；其中 `.zip` 78 个 1,020.7MiB、`.bmp` 70 个 758.5MiB、`.glb` 355 个 542MiB、`.png` 378 个 383.8MiB、`.jpg` 357 个 288.6MiB、`.hdr` 69 个 112.4MiB、CSS 1,242 个 68.8MiB、JS 77 个 16.2MiB、字体 93 个 ~6.2MiB、mp3 2 个 0.3MiB。
- 目录：`assets/src` 307 文件 1,292MiB（地图/3D 引擎资源、超大 map_xm PNG 349MiB、zips）；`EngineFile` 138/565MiB（HtEngine、location、模型 `model_xm.zip` 266MiB、glb/hdr）；`resource一中院/ resource/ resource张江/ resource4/ resource2楼办公室/ resource3/ resource2` 各 56–84 文件 110–231MiB（**多套项目重复模型包**）；`metronic` 1,301/77MiB（主题/字体/JS）；`images` 301/6.1MiB（产品位图）；`fonts` 69/4.4MiB（Poppins 25、Roboto 20、Montserrat 10、AsapCondensed 10）。
- 关键图片：`header_bg1.png`（2591×113）、`login_bg.png`（1920×900，另有 login_bg2/3）、`images/index1..index20` 头部/箭头/边框皮肤、`images/mapview` 127 文件 + `mapviewEnlarge` 60 文件（4K）、`dataview/Group 8*.png` 卡片边框、`images/People/1/1..5.png`（2/3 缺失）、`R0..R5.png`/`car.png`/`light.png`/`monitor.png`/`loading.png` 等；`mp3/info.mp3`、`info1.mp3` 报警音；`sampleFiles/ImportUsersSampleFile.xlsx`。
- 字体/图标：见 2.2；`src/assets/metronic` 是真实路径，angular.json 的 `src/metronic` 不存在；两套 `iconfont` 同名冲突；`font_2605296_auwq33dtwf9.{css,ttf,woff,woff2}` 由 index.html 加载。

### 6.2 引用与治理建议

- 资源引用混杂：模板绝对 `/assets/images/...` 或 `assets/images/...`；CSS 相对 `../../../assets/images/...`、webpack `~assets/...`；运行时 `AppConsts.appBaseUrl/assets/metronic/...` 或 `remoteServiceBaseUrl + filePath`；`index.html` 直接 `<script src="/assets/...">`（依赖 `<base href="/">`）。
- 恢复后可先跑无引用扫描；把资源分三层：
  - **brand**：logo/登录背景/header 皮肤/空态插画/地图标记等进公共 `/brand`；
  - **ui**：`Group 8` 等卡片边框改 CSS/SVG；`num_bg` 重新导出；`header_bg1`/`login_bg` 可保留并压缩成 WebP/AVIF；
  - **scene**：3D 模型/tiles/hdr/glb、EngineFile、resource*、map_xm 巨型 PNG 放进独立对象存储/CDN，按楼层/场景懒加载，不进设计系统包；去重 `resource*` 中相同 zip；删除未用 `assets/ycxm`（旧地图相关，当前 index.html 未引用）与废弃 gjc-624 前先确认。
- 修复 10 个 People 缺图、12 个缺字形、3 个扩展名不符文件；`appconfig*.json` 作为运行时配置不要混入资源哈希缓存。
- 资源命名统一英文语义 + content hash；禁止 `resource一中院`/`Group 8(2).png` 这类人工命名出现在新工程。

## 7. 视觉不一致/风险清单（按迁移影响排序）

1. **6 套 UI 组件系统 + 多个 CSS 注入入口**：无法“选一个 Vue 组件库+沿用旧 CSS”保持完全一致；需接受视觉重实现与审批差异。
2. **样式作用域泄漏/层叠顺序**：None 组件 + `!important` + 运行时 Metronic bundle + ng-zorro 三重加载；迁移需 token 化 + 分层 `@layer` + scoped。
3. **1360 固定画布/绝对定位**：产品桌面性明确，若要响应式/4K，要重新设计布局 token，不是加媒体查询即可。
4. **4K 复制 SCSS 且疑失效**：必须截图验证，Vue 用密度 token。
5. **颜色/字体无 token、多语义色值**：142 hex 出现 1,207 次、几乎无 CSS 变量；需要建立旧→新映射，清理重复。
6. **图标/图片缺失与扩展名错误**：上线可能出现空心图标/头像 404；需要补资源或重新设计 SVG 图标集。
7. **品牌/中文文案硬编码**：80/211 HTML 含中文（8,233 个汉字），TS 23,539 个汉字；标题/客户名在模板/配置/注释中多处，i18n/多租户品牌必须外置。
8. **视觉两代化/部分浅色后台**：发票/host-dashboard 未压暗；要统一暗色 token 或列入“明确浅色白名单”。
9. **位图皮肤放大发糊/旧样式死代码**：`Group 8.png` 200×176→352×280；`layout.less` 大量无模板匹配的 `.slide_*`/`.index_*`；抽取时以实际 DOM 使用为准。
10. **可访问性**：强调色对深蓝对比、小字、仅 hover、无 label、links not buttons；Vue 以门禁方式解决。

## 8. Vue 设计系统落地建议

1. **先做基线，再抽 token**：恢复完整仓库并运行旧应用后，在 1366/1920/2560/3840（以及 4K `highDefinition` 开关）截取 theme12 地图工作台、列表页、表单、登录、admin-user、org 等；记录图标缺失/4K 是否生效；用最终渲染结果决定旧规则去留。
2. **Token 三层**：primitive（navy/cyan/status/chart 五色）→ semantic（`--bg-canvas`, `--bg-panel`, `--text-primary`, `--border`, `--accent`, `--focus-ring` 等）→ component（按钮/标签/表格/面板标题/MapPanel 尺寸）。输出 Design Tokens JSON，生成 CSS Custom Properties 与 ECharts theme；避免组件硬编码 hex。
3. **组件库**：只选 **一个** Vue 3 UI 库做后台表单/弹窗/表格底座（Ant Design Vue 与现 ng-zorro/Ant 风格最近；Element Plus 也成熟；按团队熟悉度二选一）；地图/大屏自建 `PanelTitlePill`、`MapSideRail`、`KpiCounter`、`StatusDot`、`VisitorCard`、`AlarmDock` 等，不要再用 PrimeVue/BootstrapVue 叠第二套。用 CSS Grid/Flex + 少量原子类替代 Bootstrap 栅格/PrimeFlex。
4. **布局组件**：`ProductShell`（原 theme12，header+1fr 内容+overlay）、`AdminLayout`、`AuthLayout`、`MapWorkspace`（地图 slot + 左右可折叠 rail + 底部 dock）、`ListPage`（标题 tab + toolbar + table + pager）、`FormDialog`/`ConfirmDialog`/`AppDrawer`。页面不再写 margin-top:96px。
5. **主题/密度**：只保留 cockpit（深色）与 auth（登录）两个模式；4K/高密度用 `data-density` 的 token 缩放，不复制 CSS；字体建议带子集化中文 Web 字体（Noto Sans SC/Source Han Sans SC）或明确桌面 Windows-only 降级栈。
6. **图标/资产**：统一 SVG Sprite/Iconify；建旧 `fa/flaticon/pi/iconfont/nz-icon` → 新图标映射表；补齐 12 个缺字形；品牌资源走 runtime config/租户 branding；重型 scene 资源分服务/CDN。
7. **交互/可访问性**：所有按钮/链接使用语义化 button/a；表单 label + error `aria-describedby`；focus-visible；弹窗 focus trap/ESC；表格可键盘/有 caption；颜色对比 4.5:1；告警可关闭/静音；loading/empty/error 三态统一。
8. **门禁**：Storybook/Histoire 过 token 验收；Playwright 视觉回归按 4 个视口 + 关键状态（空/加载/错误/告警）；axe 无 critical；地图/报警路径做 E2E；首屏 JS/CSS 预算与 scene 资源按需加载。

下一篇：[04 数据、实时与配置](04-data-realtime-and-config.md)。
