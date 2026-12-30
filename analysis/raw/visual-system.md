# Angular 8 + ABP Zero 产品视觉设计系统与 UI 样式调研（Vue 重写前置）

- 调研对象：`D:\agent\angular123`（Angular 8.0.0 + ABP Zero 7.0.0 模板，产品名常见为“人员定位系统/智能照明与人员定位系统”）。
- 调研问题：真实产品的视觉语言、样式入口、设计 token、页面与组件样式模式、资产类别、重复库与迁移风险，并给出 Vue 设计系统抽取建议。
- 口径：产品代码 = `src/app`（191 个 HTML、93 个 Less/Scss、294 个 TS）+ `src/account`（20 个 HTML、4 个 Less、32 个 TS），不含 `src/assets/metronic` 的第三方 CSS；产品样式共 97 个文件、17,525 行，出现 1,207 次十六进制颜色、142 个不同 hex（不含 `rgb()/rgba()`）。
- 限制：本次为静态源码调研，**未启动应用、未做浏览器截图**。凡称“视觉观感”均来自 CSS 数值或直接查看图片资源；运行时行为标注“需运行时确认”。
- 只读约束：未修改任何源码；唯一写入为本文件。

> **证据路径约定**
> - `src/...:行号` = 工作区文件（可读）。
> - `analysis/reference/src/...:行号` = 父目录 `D:\agent\angular123.zip` 归档中解压到 `analysis/reference` 的**非 assets 参考副本**（父级 lead 提供），用于补齐工作区被零填充的文本。两处内容若同时存在且可读则只引工作区。
> - 业务目录 `src/assets` 没有参考副本，分析基于工作区实物。

---

## 0. 材料可信度：工作区零填充 vs. 归档参考副本（重要）

工作区不是“只有 styles.css 坏了”，而是有一批源码被 **全 NUL 字节（0x00）覆盖**，文件大小仍在。归档参考副本可读，因此本报告以参考副本补全入口级分析；但 Vue 迁移若要复用/对照原实现，必须先修复这些文件。

| 工作区文件（零填充） | 字节数 | 归档参考副本 | 说明 |
|---|---:|---|---|
| `src/styles.css` | 2,822 | `analysis/reference/src/styles.css`（174 行，完整 CSS） | 全 NUL，非空内容见 §1.3 |
| `src/index.html` | 2,992 | `analysis/reference/src/index.html`（74 行） | 全 NUL；页面标题、内联关键 CSS、全局 script、iconfont link 都在此 |
| `src/main.ts`、`src/polyfills.ts`、`src/tsconfig.json`、`src/typings.d.ts`、`src/test.ts` | 992 / 650 / 791 / 1,120 / 1,113 | 同名参考文件可读 | 应用引导、编译配置 |
| `src/root.module.ts`、`src/root-routing.module.ts` | 10,510 / 3,265 | 同名参考文件可读 | `NZ_I18N` 等全局注入点（参考 `root.module.ts:40-43`） |
| `src/shared/**` 下大量 TS（`AppConsts.ts`、`app-component-base.ts`、`service-proxies.ts` 等约 39 个） | 最大 `service-proxies.ts` 2,096,208 | 同名参考文件可读 | 本报告不依赖这些实现细节 |
| `src/assets/ycxm/js/core.js`（3,584,472）等 8 个 assets 文本 | 3.58MB 等 | **无**（assets 未解压） | 工作区资产中的零填充文件，本报告不作为分析依据 |

其它来源可信度：
- 第三方库版本以 `package.json` 与 `node_modules/<pkg>/package.json` 实际安装值为准。
- `src/assets` 统计来自 PowerShell 实测：`Get-ChildItem -Recurse -File` 汇总字节数。
- 归档参考副本只用于文本核对，本报告不改写它。

---

## 1. 全局样式入口与加载链路

### 1.1 `angular.json` 的 26 条全局 styles（构建时）

`angular.json:36-63` 的 styles 顺序即层叠优先级（同一构建下自下而上覆盖）。按语义分组：

1. **Bootstrap 4.1.1**（`angular.json:37`）：`node_modules/bootstrap/dist/css/bootstrap.min.css`
2. **ngx-bootstrap 5.6.0 日期选择器**（`:38`）：`node_modules/ngx-bootstrap/datepicker/bs-datepicker.css`
3. **animate.css 3.7.2**（`:39`）：`animate.min.css`
4. **Quill 1.3.6**（`:40-41`）：`quill.core.css`、`quill.snow.css`
5. **famfamfam-flags** 精灵图 CSS（`:42`）
6. **PrimeNG 7.1.3 + 主题 + PrimeIcons 1.0.0**（`:43-45`）：`primeng.min.css`、`themes/nova-light/theme.css`（**浅色主题**）、`primeicons.css`
7. **SweetAlert2 8.14 + cookieconsent**（`:46-47`）
8. **项目自定义 PrimeNG 补丁**（`:49-52`）：`file-upload`、`autocomplete`、`tree`、`context-menu`
9. **字体**（`:53-54`）：`fonts-poppins.css`、`fonts-roboto.css`
10. **项目自定义 BsDatepicker 深色版**（`:55`）：`src/assets/ngx-bootstrap/bs-datepicker.css`（19,597 B，与 `node_modules` 的 16,889 B 不同，属于覆盖版）
11. **Metronic 5/6 时代 vendors 全局 CSS**（`:56`）：`src/assets/metronic/vendors/global/vendors.bundle.css`
12. **产品自定义 Less**（`:57-58`）：`src/app/shared/core.less`、`src/app/shared/layout/layout.less`
13. **“全局” `styles.css`**（`:59`）
14. **PrimeFlex 2.0.0、ng-zorro-antd 11.4.1 全量 CSS、iconfont**（`:60-62`）

> 注意：ng-zorro 的 CSS 在层叠顺序的**最后**（`:61` 之后只有 iconfont）。`core.less` / `layout.less` 中对 ng-zorro 的 Less 定制因此会被后面的 `ng-zorro-antd.min.css` 再覆盖一遍，详见 §1.5、§7。

`angular.json:64-81` scripts 同时加载：SignalR、localforage、moment(-timezone)、push.js、Quill、SweetAlert2、cookieconsent、FreezeUI、ABP 资源、Metronic vendors.bundle.js 与 scripts.bundle.js。**jQuery 3.6.0 也在依赖里**（`package.json:52`），大量 ngx-bootstrap/Bootstrap dropdown、Metronic 插件依赖它。

测试配置 `angular.json:139-165` 的 styles 列表**少了** PrimeFlex、ng-zorro、iconfont、ngx-bootstrap 的 assets 版等，测试呈现的样式与生产不完全一致（不影响主结论，但迁移前做视觉回归要注意）。

### 1.2 `src/app/shared/core.less` 与 `layout.less` 都存在（不是缺失）

- `core.less`（9 行）：`core.less:4` 直接 `@import "~ng-zorro-antd/ng-zorro-antd.less";`，仅把默认 Less 主题整包引入；`core.less:9` 的 `@primary-color: #1890ff` 被注释，等于使用 ng-zorro 默认主题。
- `layout.less`（1,124 行、23,120 B）：
  - `layout.less:1-2` 又引入 `ng-zorro-antd/style/entry.less` 与 `ng-zorro-antd/button/style/entry.less`；
  - `layout.less:3-7` 对 `topbar, top-bar-menu, theme4-brand` 设 `display:flex`；
  - `layout.less:77-80` 全局 `* { margin:0; padding:0; }`（粗暴 reset，与 Bootstrap/PrimeNG/Metronic 的原始间距设计冲突）；
  - `layout.less:119-127` `html, body { font-family:"微软雅黑"; background:#000F2A; min-width:1360px; margin:auto; }`；
  - `layout.less:975-979` 全站 WebKit 滚动条（见 §5）；
  - 其余大量是**旧版大屏外壳/主题遗留**：`.index_top`、`.slide_left`、`.slide_right`、`.index_foot1/2`、`.common_up`、`.analyze_center`（参考 `.index_top` 系列 152-307、`.slide_left` 347-523、`.index_box` 338-345、`.common_up` 389-398 与 569-578 重复、`.analyze_center` 753-973）。这些选择器在模板中几乎没有对应标记：`slide_left/slide_right/index_foot1/top_center/common_up/tab_left` 在 211 个产品模板中 **0 次**以 class 出现；`index_top`、`top_left`、`top_right`、`index_center`、`w1360` 仅在 theme12 外壳出现 1 次。即 **layout.less 大部分是死样式或仅被 theme12 间接复用少量规则**，是抽取 token 时的“假来源”，需甄别。
- `src/app/app.component.scss`（211 行，`app.component.ts` 使用 `encapsulation: ViewEncapsulation.None`）：
  - `:2` `@import "~ol/ol";`（OpenLayers 样式随组件加载）；
  - `:52-59` `.list1_center { padding-top:96px!important; background:rgba(0,18,51,.5) }`；
  - `:61-94` 列表页标签页；
  - `:121-167` 列表容器与表格；
  - `:181-184` 全局 `.ui-button { background-color:#037ca3!important; border-color:#037ca3!important; }`；
  - `:209-211` `.ui-toast { width:25em!important }`。
- `src/account/account.component.less`（154 行，`account.component.ts:12-16` 的 `ViewEncapsulation.None`）：登录页的全部视觉（标题、世界地图背景、玻璃卡片、按钮）都在这里，而不是 `login.component.less`。
- `src/account/login/login.component.less` 仅 19 行，只给第三方登录入口（openid/wsfederation）配 16px 图标，是 ABP 模板残留；`login.component.ts:16` 的 `styleUrls` 只引用这一个，登录视觉靠 `account.component.less` 的全局作用域生效。
- `theme12/common.less` 只有 `.warn_text { color:#888; font-size:11px; ... }`（`:1-8`）；`theme12-layout.component.less` 149 行（`:14-149`），是 theme12 外壳样式。

### 1.3 归档参考版 `index.html` 与 `styles.css` 的内容（工作区为 NUL）

**`analysis/reference/src/index.html`**
- `:3` `<html lang="en" dir="ltr">`，虽然产品界面是中文；`:25` viewport 为 `width=device-width, initial-scale=1`，但 `:33` 又强制 `min-width:1360px`。
- `:9` `<title>浦东法院人员定位系统</title>`；`:7-11` 与 `:19-22` 的注释保留多客户标题：“智能照明与人员定位系统”“综合练习和素质考核一体化综合软件”“张江法庭人员定位系统”“上海市第一中级人民法院定位系统”——同一份代码多项目交付的直接证据。
- `:28-36` 内联 `<style>`：`html,body { font-family:"微软雅黑"; background:#002c37; min-width:1360px; margin:auto; }`。**背景色 #002c37 与 layout.less:123 的 #000F2A、theme12-layout.component.less:19 的 #000F2A 不一致**（首屏闪色/优先级打架）。
- `:38` `<link rel="stylesheet" href="/assets/font_2605296_auwq33dtwf9.css">`（第二套 iconfont，见 §6.3）。
- `:39-66` 直接在 `<head>` 引入 15+ 个全局脚本：`/assets/http-live-player.js`（409,849 B）、`EngineFile/js/jQuery.js`、`HtEngine.js`、`location.js`、`starter.js`、`AStar.js`、`EngineFile/video/js/*`、`src/js/core.js`、`common/js/pathOptimization.js`、`src/js/org.js`、`src/js/ol.js`、`mainCore.v2.4.js`、`start.js`、`menuTree.js`、`common/common/axios.min.js`、`forge.min.js`、`jquery-1.9.1.js`。
  → 说明产品**不是纯 Angular SPA**：3D/地图引擎、HT 引擎、老 jQuery 脚本都靠 index.html 全局挂载，Vue 重写必须处理这些命令式全局依赖，而不能只迁移组件。
- `:56-62` 同时还有 `jQuery.js`（EngineFile 下）和 `jquery-1.9.1.js` 两个 jQuery，加上 npm jQuery 3.6——**三套 jQuery**并存。

**`analysis/reference/src/styles.css`（174 行，全量可读）**
- 主要是 margin/padding/width 的原子工具类（`.margin-left-5`、`.width-percent-10` ...），`:1-77`；
- `:93-109` `@keyframes glowing { 0%/50%/100% opacity .3/1/.3 }` + `.glowing { animation: glowing 2s infinite; }`（用于订阅警告等）；
- `:110-112` 隐藏 bs-datepicker 预置按钮最后一个；
- `:113-174` `.cesium-popup*` 深色弹窗：`.cesium-popup-background { background:rgba(35,72,72,.6); border-radius:6px }`、`.cesium-popup-content { font-size:13px }`、`box-shadow:0 3px 14px rgba(0,0,0,.4)`、关闭按钮 `Tahoma,Verdana`。
- 这些样式在工作区是 **2,822 个 NUL 字节**，源文件若不被参考副本覆盖，构建产物里的工具类和 3D 弹窗样式会整体消失。

### 1.4 运行时再注入一套 Metronic + ABP 主题 CSS

`analysis/reference/src/shared/helpers/DynamicResourcesHelper.ts:40-47` 显示：应用启动后会按当前 ABP 设置的主题 theme id，用 `StyleLoaderService` 依次注入：

1. `/assets/metronic/themes/{theme}/css/style.bundle{.rtl}.css`（各约 1.0–1.35 MB）
2. `/assets/primeng/datatable/css/primeng.datatable{.rtl}.css`
3. `/assets/common/styles/metronic-customize.css`
4. `/assets/common/styles/themes/{theme}/metronic-customize.css`
5. `/assets/common/styles/metronic-customize-angular.css`
6. 主题附加资源（`Theme12ThemeAssetContributor.getAssetUrls()` 返回 `['']`，等于无）：`DynamicResourcesHelper.ts:60-112`。theme2/5/8/10 会附加 `fonts-asap-condensed.css`，theme3/4/6/7/9 附加 `fonts-montserrat.css`。

要点：
- 动态加载的 Metronic `style.bundle.css` **不在 angular.json 的 styles 中**，即同一页面同时有静态 26 条 + 运行时的 5 条主题 CSS；Metronic 主题文件（theme12 的 1.32 MB bundle）和 ng-zorro CSS、PrimeNG、Bootstrap 一起竞争。
- `theme12` 对应 `assets/metronic/themes/theme12/` 下 1,184 个 CSS 文件（全主题合计），但 theme12 实际是自研深色外壳（§4.1），Metronic theme12 的 kt-* 主题只对管理页/旧页产生背景性影响。
- 主题 id 来自 ABP 设置 `App.UiManagement.Theme`（`ThemeHelper.ts:4-5`），`app.component.ts:52` 在 `ngOnInit` 中读取后转小写，并用 `[ngIf]` 在 12 个 layout 中选一个（`app.component.html:2-13`）。也就是**产品默认视觉并非硬编码 theme12，而是由后端设置决定**；UI 定制页可以切换 12 套（`ui-customization.component.html:18-50`）。

### 1.5 “组件样式”实际是全局的

- **62 个组件**设置 `encapsulation: ViewEncapsulation.None`（实例：`src/app/admin/users/users.component.ts:20`、大量 `src/app/main/loc/*`、`chat`、`audit-logs`、`ui-customization` 等）；33 个 loc 组件使用 None。它们 stylesheet 中的 `body .ui-*`、`.ui-table`、`.dropdown-menu`、`.m-input` 等会直接污染全站。
- 31 个 TS 文件的样式数组里出现 `:host >>> ...` / `::ng-deep` / `/deep/`（实例：`theme12-layout.component.ts:45-59` 用 `:host >>> .ui-dialog .ui-dialog-titlebar` 等 3 处；`history-data-show`、`rangeSetting` 等）。app/account 的 `.less/.scss` 文件中反而**没有** `::ng-deep`，即跨组件覆盖主要靠 None + 内联 `>>>`。
- 因此无法用普通“组件内部样式”思维评估风险：Vue 迁移时必须先把这部分隐式全局规则显式化、命名空间化，否则样式泄漏会跟随组件搬运。

### 1.6 构建入口层面的硬伤

1. **`src/metronic` 不存在**，但 `angular.json:23` 资产列表仍有 `"src/metronic"`；实际目录是 `src/assets/metronic`（77 MiB）。至少会造成构建告警/资产缺失，严格版本可能直接失败，需要确认。
2. 上述 NUL 文件（尤其 `index.html`、`main.ts`、`root.module.ts`、`styles.css`）意味着**当前工作区不能直接编译**；必须用参考副本修复后，才谈迁移基线。
3. **依赖版本错配**：`package.json:17-18` `@angular/core: ^8.0.0`、`@angular/common: 8.0.0`；`package.json:60` `ng-zorro-antd: ^11.4.1`，而实际安装的 `node_modules/ng-zorro-antd/package.json` peerDependencies 要求 `@angular/* ^11.0.4`；另有 `@ngrx/store ^10.0.0`（`package.json:28`）配 Angular 8。说明现工程靠 `--legacy-peer-deps`/忽略 peer 才能安装，运行时 API 兼容性无法保证。**Vue 重写不要沿用这套版本组合**。
4. PrimeNG 7.1.3 的默认主题是 **nova-light**（`angular.json:44`），产品靠后置的深色覆盖把它压暗；一旦少载入某条自定义 CSS，页面就会回到白底浅色。

---

## 2. 视觉语言总览：深色“指挥中心”

### 2.1 主张
产品核心不是 ABP 的浅色后台，而是 **深海军蓝底 + 高亮青蓝 + 半透明玻璃/发光描边 + 大量位图装饰的指挥中心式大屏**；管理/账务类页面则大多沿用 ABP/Metronic 的浅色组件，再用内联深色背景压暗，形成“深色驾驶舱 + 未完全改造的深色化后台 + 登录页玻璃卡”的三段式。

### 2.2 关键特征
| 维度 | 特征 | 证据 |
|---|---|---|
| 画布 | `#000F2A` 近黑海军蓝；全屏绝对定位，`min-width:1360px` | `src/app/shared/layout/layout.less:119-127`；`src/app/main/map-dataview/map-dataview.component.scss:19-26`；`src/account/account.component.less:5-7` |
| 强调色 | `#00B3FF`（主亮青）、`#17c6e4`（时钟/标题数字）、`#037ca3`（深青按钮）、`#00c5ff`（登录按钮） | `src/app/main/map-dataview/map-dataview.component.scss:108,130,419-422`；`src/app/app.component.scss:181-184`；`src/account/account.component.less:118-137` |
| 面板 | `rgba(0,18,51,.5)`、`rgba(0,36,102,.3)`、`rgba(3,28,73,.8)`、`rgba(0,15,42,.8)` 等半透明层；细 1–2px 青蓝边框 | `src/app/app.component.scss:58,123,134`；`src/app/main/map-dataview/map-dataview.component.scss:722,944` |
| 渐变 | 左右侧栏 `linear-gradient(90deg, rgba(0,15,42,1) 4% → 0 95%)`；标题胶囊用“内容/边框”双背景裁剪（注释掉但仍是设计意图），另有 `linear-gradient(80deg, rgba(0,179,255,.9)...)` 版本 | `src/app/main/map-location/map-location.component.scss:158-172,79-82`；`src/app/main/map-dataview/map-dataview.component.scss:198-203` |
| 发光 | 内阴影/外发光青绿色：`#125d70 0 0 20px inset`、`#0a2f39 0 0 10px inset`、`#013f51` 等 | `src/app/shared/layout/layout.less:187-189,340`；`src/account/account.component.less:51` |
| 密度 | 紧凑：表格行 30px、正文 13px、标签 180×40px、标题 30–40px、侧栏固定 352px 内容 | `src/app/app.component.scss:66-79,138-145`；`src/app/main/map-location/map-location.component.scss:58-83` |
| 装饰 | 依赖 `index*.png`、`header_bg1.png`、`Group 8.png`、`mapview*` 位图；低分辨率拉伸 | `src/app/shared/layout/layout.less:230,356-370`；`src/app/main/map-dataview/map-dataview.component.scss:81-84` |
| 模式 | 实际为**单一深色模式**（用 ABP 的 12 套 theme 布局切换，而不是颜色模式切换）。登录页是唯一明显的“浅色覆盖层”：`account.component.less:5` 的 `background:rgba(255,255,255,.5)` | `src/account/account.component.less:5-7`；`src/app/app.component.html:1-14` |
| 动效 | `transition: all .4s`（按钮/标签）、`.6s`（侧栏滑入）、`.3s`（关闭）、`warn .8s infinite` 呼吸点、`glowing 2s infinite`；全站引入 animate.css；路由用 Angular `[@routerTransition]` | `src/app/app.component.scss:79,111`；`src/app/main/map-dataview/map-dataview.component.scss:326,631-647`；`analysis/reference/src/styles.css:93-109` |

### 2.3 排版
- **中文字体只有系统“微软雅黑”**：`layout.less:121` 的 `font-family:"微软雅黑"`，app/account 内有 56 处 `font-family: Microsoft YaHei`；另有 4 处 `Source Han Sans CN`（`map-dataview...scss:1636,4122` 等）与 7 处 `arial, sans-serif`（表格数字/日期），以及 Poppins/Roboto 作为 PrimeNG 数据表的西文字体（`src/assets/primeng/datatable/css/primeng.datatable.css:30-42,62-65`）。**没有中文 Web 字体**，跨平台（Linux/容器/PDF）渲染会掉字。
- 层级（实测 app/account 样式 font-size 频次）：14px(50)、16px(64)、18px(30)、22px(17)、30px(14)、32px(11)、12px(11)、13px(8) 为主；极端值 9px（角标）、62px（竖排人数数字）、52px 一处。页面主标题 36px（`theme12...less:79`），时钟 24px（`:44`），列表标签 18px 且 `letter-spacing:3px`（`app.component.scss:77-78`）。
- 字重：400/500/bold 混用；没有设计化字阶，px 硬编码为主（rem 只出现在个别 Bootstrap/Metronic 残留里）。
- 竖向数字是特色：`.person_static .box-item { width:45px; height:72px; background:url(~assets/images/num_bg.png); font-size:62px; writing-mode:vertical-lr; text-orientation:upright }`（`map-dataview.component.scss:650-695`）——数码管风格的翻牌计数器，依赖 `num_bg.png`（实际内容是 WebP，见 §6.9）。

### 2.4 图标系统（同时 6 套在跑）
- **Font Awesome 4/5 混用**：模板里 `class="fa fa-*"` 约 207 次（如 `users.component.html:16` `far fa-file-excel`，`:44` `fa fa-plus`）。
- **Metronic flaticon 字体**：约 513 次（`users.component.html:59` `flaticon-search-1`；`topbar.component.html:24` `flaticon-interface-7`）。
- **PrimeIcons**：约 82 次（`locAlarms.component.html:46` `pi pi-search`）。
- **ng-zorro 的 Ant Design 图标**：49 个 `<nz-icon>`/`nz-icon` 用法（`map-dataview.component.html:22-23` 用 `nzType="caret-left"`、`nzTheme="outline"`）；`angular.json:30-34` 还把 `@ant-design/icons-angular` 的内联 SVG 整包拷到 `/assets/`。
- **两套自研 iconfont**（同名 `font-family:"iconfont"`）：`src/assets/font_2605296_auwq33dtwf9.css`（17 个字形，由 index.html 加载）与 `src/assets/iconfont/iconfont.css`（仅 1 个字形 `icon-biaoqian-shuimian-28`，由 angular.json:62 加载）。**同名 @font-face 冲突**，后加载者可能覆盖前者，导致 17 个图标失效。模板共使用 26 个 `icon-*` 类，其中 **12 个在这两份 CSS 里完全没有定义**：`icon-gongzhong`、`icon-baojingzhiwen`、`icon-zhuzhuangtu`、`icon-linechart`、`icon-radio`、`icon-img`、`icon-color`、`icon-zuzhi`、`icon-jinggao1`、`icon-arrow-right`、`icon-only`、`icon-refresh`。而使用最多的是缺失的 `icon-gongzhong`（25 次）、`icon-baojingzhiwen`（17）、`icon-zhuzhuangtu`（15）。→ 生产环境很可能已经出现“空心图标/缺字”，迁移时要重新配图。
- simple-line-icons 在 package.json:78 有依赖，模板中 0 使用。

---

## 3. 设计 Token 表（best-effort，从 CSS/模板反推）

> 下方“建议名”是给 Vue 设计系统用的语义命名，不是原工程已有变量。原工程几乎没有 CSS 自定义属性（仅 `device-dataview.component.scss:2110-2143` 出现局部 `--p-width`），其它全部是魔法值。

### 3.1 色彩

| 建议 token | 值 | 典型用途 | 证据 |
|---|---|---|---|
| `--color-canvas` | `#000F2A` | 全局深色画布 / theme12 header / 地图区 | `src/app/shared/layout/layout.less:123`；`theme12-layout.component.less:19`；`map-dataview.component.scss:23,40` |
| `--color-canvas-boot` | `#002c37` | index.html 首屏内联背景（与上冲突） | `analysis/reference/src/index.html:32` |
| `--color-surface-1` | `#001a23` | 弹窗/下拉/旧面板 | `layout.less:123`（注释）；`users.component.less:55,104` |
| `--color-surface-2` | `#001f30` | 输入框、侧栏树、滚动条轨道 | `layout.less:420,476,976`；`users.component.less:81` |
| `--color-surface-3` | `#012638` / `#012d3b` | PrimeNG 下拉面板、表头 | `layout.less:865,876,397`；`users.component.less:100` |
| `--color-panel` | `rgba(0,18,51,.5)` | `.list1_center` 列表页大背景 | `src/app/app.component.scss:58` |
| `--color-panel-2` | `rgba(0,36,102,.3)` | 列表容器、表格容器、输入框 | `app.component.scss:123,134,141`；`layout.less:1016` |
| `--color-tab` | `rgba(0,179,255,.4)`；active/hover `.6` | `.left a` 标签 | `app.component.scss:75,88,93` |
| `--color-primary` | `#00B3FF` | 标题计数、图表主色、高亮数字 | `map-dataview.component.scss:108,130,280` |
| `--color-primary-alt` | `#17c6e4` | 头部时间/日期、次级数字 | `theme12-layout.component.less:37,43`；`map-dataview.component.scss:422` |
| `--color-accent-deep` | `#037ca3` | 主要按钮/标签 hover | `app.component.scss:182-183`；`layout.less:437,958` |
| `--color-accent-hover` | `#00b0e9` / `#0c789f` / `#0e5e7d` | 不同页面各自的 hover（不统一） | `app.component.scss:116`；`users.component.less:12`；`layout.less:813-816` |
| `--color-auth-accent` | `#00c5ff`；hover `#0492bc` | 登录按钮 | `account.component.less:127,136` |
| `--color-link` | `#1890ff`；`#108ee9` | Ant 链接、图标 hover | `map-dataview.component.scss:473,532` |
| `--color-success` | `#52c41a`、`#67C23A`、`yellowgreen` | 在线/启用状态、滚动条角（误用） | `map-dataview.component.scss:470,495`；`locAlarms.component.html:149`；`layout.less:979` |
| `--color-warning` | `#FFA500`、`#FF9000`、`#f7b733`、`#ffb822`（Metronic 体系） | 低电量、告警数、数字强调 | `map-dataview.component.scss:31,391,419` |
| `--color-danger` | `#FF4500`、`#ff8080`、`#fd397a` | 电量告警、报警 toast、表单错误 | `map-dataview.component.scss:28,178-180`；`layout.less:44` |
| `--color-muted` | `#8299BF`、`#909399`、`#888`、`rgba(255,255,255,.5)` | 次要文字/离线 | `map-dataview.component.scss:349,968`；`locAlarms.component.less:5`；`theme12/common.less:2` |
| `--color-border` | `#003446`、`#002466`、`#023547`、`#0a2f39` | 面板/输入/表格线 | `app.component.scss:97,126`；`layout.less:389-398,569-578`；`map-dataview.component.scss:40` |
| `--color-border-strong` | `#125d70`、`#1facc0` | hover 边框、发光 | `layout.less:187,221,650` |
| `--color-chart-1..5` | `#0091fe #00c7d3 #12c37b #ff9000 #9732ec`（循环四次，共 20 色槽） | ECharts 折线/柱/饼 | `src/app/main/map-dataview/map-dataview.component.ts:6851` |
| `--color-chart-pie` | `rgba(0,126,255,.7) rgba(0,239,253,.7) rgba(38,233,154,.7) rgba(151,50,236,.7) rgba(255,144,0,.7)` | 人员类型饼图 | `map-dataview.component.ts:8351` |
| `--color-chart-axis` | `#96F5F6`、`#647ba1`、`#62799f`；网格 `rgb(12,46,108,.5)` | 坐标轴/刻度/分割线 | `map-dataview.component.ts:6905,6941,6951-6961,7920-7945` |
| `--color-legacy-metronic` | `#5867dd`、`#a7abc3`、`#6c7293`、`#282a3c`、`#E08283`、`#8877a9`、`#FE21BE` 等 | 主题选择激活态、ABP 发票、host dashboard 表头等 | `theme-selection-panel.less:25-35`；`host-dashboard.component.less:23,27,67`；`invoice.component.less:67,75,79`；`assets/common/styles/themes/theme12/metronic-customize.css:7-12` |

### 3.2 字体与排版

| 建议 token | 值 | 用法 | 证据 |
|---|---|---|---|
| `--font-sans` | `"微软雅黑", "Microsoft YaHei", Arial, sans-serif` | 全局中文正文 | `layout.less:121`；`account.component.less` 无声明但继承 |
| `--font-latin-data` | `Poppins, Roboto`（表格）；`arial, sans-serif`（自绘表） | PrimeNG 数据表、ECharts 表格 | `primeng.datatable.css:31,39,63`；`map-dataview.component.scss:264` |
| `--font-alternate` | `'Source Han Sans CN'`、`'Courier New'` | 少量覆盖 | `map-dataview.component.scss:1636` |
| `--fs-xs/sm/base/md/lg/xl` | 9 / 12 / 13–14 / 16 / 18–22 / 24–36 px | 角标→正文→小节标题→页面标题 | `layout.less:319,441,463,515,629,694,714,236`；`theme12...less:44,79`；`app.component.scss:143` |
| `--fw-normal/medium/bold` | 400 / 500 / 700 | 标题、标签、计数 | `theme12...less:34,42,74`；`map-dataview.component.scss:132,418` |
| `--ls-tab` | `3px` | 列表页标签 | `app.component.scss:78` |
| `--lh-tab` | 40px（height 与 line-height 同值） | 标签/按钮 | `app.component.scss:72-73` |

### 3.3 圆角、边框、阴影

| 建议 token | 值 | 用法 | 证据 |
|---|---|---|---|
| `--radius-xs/sm/md/lg/pill` | 2–3 / 4–5 / 8 / 10 / 20px；头像类 50% | 输入 4、登录卡 8、弹窗 10、标题胶囊 20 | `layout.less:1019-1021`；`account.component.less:54`；`mainCore.scss:7`；`map-location...scss:78` |
| `--border-width` | 1px 常规；2px 输入/强调框 | 细线表格 + 粗青边框并置 | `app.component.scss:97,126`；`layout.less:392,420-421` |
| `--shadow-glow-inset` | `#125d70 0 0 20px inset` / `#0a2f39 0 0 10px inset` | tab hover、卡片 | `layout.less:188,340` |
| `--shadow-glow` | `0 0 15px 5px #013f51` | 登录卡 | `account.component.less:51` |
| `--shadow-popup` | `0 3px 14px rgba(0,0,0,.4)` | Cesium 弹窗 | `analysis/reference/src/styles.css:127,149` |
| `--shadow-glow-strong` | `#125d70 0 0 40px inset` | 头部下拉菜单项 hover | `layout.less:220-225,303-307` |
| `--shadow-light-menu` | `0px 2px 2px 2px #ddd` | 右键菜单（**亮色例外**） | `layout.less:1097` |

### 3.4 间距、尺寸、层叠

| 建议 token | 值 | 用法 | 证据 |
|---|---|---|---|
| 间距基数 | 5 / 10 / 15 / 20 / 30 px；页面左右 20；小间隙 10；控件行高 30/40/46 | `.det` padding 5px 20px、`.list1_center` padding-top 96px、表格行高 30、标签高 40、工具栏 46 | `app.component.scss:56,61-64,72,139`；`map-dataview.component.scss:335,345,505` |
| 头部高度 | 64–72px（header 高 64、内容顶部 margin 56/60/86px、列表页 padding-top 96px） | theme12 头图 | `layout.less:171-172,230`；`map-dataview.component.html:21`；`map-location.component.html:24,57`；`app.component.scss:56` |
| 内容宽 | 外壳 `w1360`；地图侧栏总宽 440、卡 352；页脚工具栏 785/253px；旧 index_box 1360×735 | 固定像素画布 | `layout.less:147-150,338-345`；`map-dataview.component.scss:67,79,503` |
| 状态点 | 7–15px 圆点（`.light_status` 10px、`.default-video` 15px、呼吸点 7px） | 在线/设备状态 | `layout.less:1072-1078`；`locAlarms.component.less:1-8`；`map-dataview.component.scss:597-631` |
| z-index 层 | 地图 `2` → 面板 `3` → 折叠把手 `9` → header `10` → 旧 z-index 94 → 右键菜单 `999` → `.ui-toast 1102` → 报警浮窗 `10001` → 行内 dropdown `99999999` | 层叠无序、跨度大 | `app.component.scss:9,172-174`；`theme12...less:20,138`；`layout.less:1089-1091`；`theme12-layout.component.html:10` |
| 动效时长 | `.4s`（按钮、tab、hover）、`.6s`（抽屉/滑入）、`.3s`（关闭）、`0.5s ease-in-out`（数字翻转）、`0.8s ease-out infinite`（呼吸） | 过渡不统一 | `app.component.scss:79,111`；`layout.less:211,377,560`；`map-dataview.component.scss:631,693` |

### 3.5 断点 / 响应式 / 高清

- **设计基准是“横向 1360px 起的桌面大屏”**：`html,body { min-width:1360px }`（`layout.less:124`、参考 index.html:33），地图/标题面板全部 `position:absolute`（app/account 样式中有 351 处 absolute、396 处 width px、374 处 height px）。
- 自定义 @media **极少**：仅 `host-dashboard.component.less:83`（≤768）、`invoice.component.less:139,207`（≤768、print）、`chat-bar.component.less:59,205,216`（≤1024/767、≥767）、`select-edition.component.less:171,185`（1025–1399、≤1024）、`light-Position.component.less:1`（≥576）。即地图工作台、列表页、theme12 外壳**没有任何响应式断点**。
- 其余响应式来自 Bootstrap 栅格（`row/col-*`、`d-none d-lg-block`，如 `users.component.html:53-55`、`topbar.component.html:3`）。
- **4K 高清模式 = 复制整套 SCSS 再 ×2**：
  - `map-dataview.component.scss:2532` 起 `.highDefinition { ... }` 一直到文件末尾 `:5016`，把 `440px` 写成 `440*2px`、`70px` 写成 `140` 等（如 `:2550` 起 `width: 440*2px; min-height: 500*2px;`）。
  - 同类实现还在 `device-dataview.component.scss:2721`（整文件 5,207 行）与 `history-data-show.component.less:220,224`（两个 `.highDefinition` 块）。
  - 打开方式：`map-dataview.component.html:1` 根元素 `[ngClass]="[highDefinition ? 'highDefinition' : '']"`；`nz-progress` 在 4K 下把 `nzWidth` 从 70 换成 140（`:81-94`）。
  - **静态分析发现可能失效**：`.highDefinition` 与 `.home_main` 被放在**同一个根元素**上（HTML:1），而 SCSS 写的是后代选择器 `.highDefinition { .home_main { ... } }`。编译结果 `.highDefinition .home_main` 要求 `.home_main` 是后代，因此 2,484 行 4K 规则很可能根本不匹配（`history-data-show` 的裸 `.highDefinition{padding-top:30px}` 除外）。**需运行时截图确认**；若属实，这是“大屏 4K 适配实际未生效”的高优先级缺陷。
  - 这种复制方案本身也不可维护：每个屏一份 ×2 SCSS，改一次要改两处；Vue 应改为 token 级缩放（见 §8）。

---

## 4. 页面布局模式

### 4.1 theme12 外壳（产品实际使用的深色驾驶舱外壳）

模板：`src/app/shared/layout/themes/theme12/theme12-layout.component.html:1-127`；样式：`theme12-layout.component.less:14-149`。

- 结构：`.header > .map_header.clearfix.index_top`（固定顶部）；左上是**当前菜单标题** `currentTitle` 的下拉（`html:4-26`），不是 logo；中间 `img[src=assets/images/header_bg1.png]`（`:28`，2591×113 的蓝白 header 皮肤）+ 绝对居中的 `main_title`（`:29-35`），使用 `systemTitle`，字号 36px 白粗体（less:69-88）；右侧是 `date_time`（24px 青色时间 + 14px 日期，less:27-46）与 `.top_right` 用户下拉（`html:50-69`，含“用户管理/机构管理/退出”硬编码中文）。header 里没有主题切换、没有大菜单。
- 主体：`<div class="index_center w1360"><router-outlet></router-outlet></div>`（`:73-75`）——内容被严格放进 1360px 宽且无顶部 padding 的容器，页面自己用 margin/padding 让出 header（地图 60/86px、列表 96px）；不同页面的让位值不一致。
- Popup：`p-dialog width="300" header="请输入管理密码"`（`:76-103`）配 `:host >>>` 深色样式（`theme12-layout.component.ts:45-59`）：标题栏 `rgba(0,179,255,.6)`、内容 `rgba(0,15,42,.8)`、文字白；关闭 X 用 `.pi-times` 变白。表单是 Bootstrap `row/col-4/col-8` + `<input class="s-input">`（这个类在样式中查无定义）+ `form-group`。
- 角落报警浮窗 `.lightAlarm`：`position:fixed; right:20px; bottom:17px; width:300px; height:170px; background:rgba(255,128,128,1); color:#000; font-weight:bold; z-index:10001`（less:131-142），内部用 `pTemplate`/PrimeGrid `ui-g` 展示。红色警报浮窗与整站深蓝形成最大视觉反差。
- 底部版权被整段注释（`html:124-127`），但 TS 里仍有 `currentCopyrightInfo = '版权所有：河南航飞光电科技有限公司'`（`theme12-layout.component.ts:66`）。
- 品牌：`theme12-brand.component.html`（默认 ABP logo + 租户 logo `GetTenantLogo`，`:4-5`）存在，但 theme12 外壳 HTML **没有引用 `<theme12-brand>`**；实际用文本 `systemTitle` 作为品牌。因此 tenant logo 定制在 theme12 下不生效。
- 外壳默认文案硬编码：`currentTitle='目标定位'`、`systemTitle='人员定位系统'`、版权“河南航飞光电科技有限公司”（`theme12-layout.component.ts:65-67`），报警音 `./assets/mp3/info.mp3`（`:75`）。

### 4.2 地图工作台 / 数据大屏（map-location、map-dataview、device-dataview 同族）

模板：`src/app/main/map-location/map-location.component.html`（360 行）与 `map-dataview.component.html`（777 行）；样式：`map-location.component.scss`（1,029 行）、`data-view.component.scss`（1,376 行）、`map-dataview.component.scss`（5,016 行，含 4K 部分），另有 `device-dataview`（5,207 行）。全部 `styleUrls` 同时挂 `ol.scss`（OpenLayers 官方样式压缩单行）与 `mainCore.scss`（`.ol-popup` 弹窗，`mainCore.scss:1-48`）。

- 根：`.home_main { width:100%; height:calc(100vh - 2px); background:#000F2A; overflow:hidden }`（`map-dataview.component.scss:19-26`；map-location:16-23）。
- 地图层：`<div #mapDiv id="container" class="map">` 占满；`.map { width:100%; height:100%; position:relative; overflow:hidden; z-index:2 }`（`app.component.scss:4-10`）。OpenLayers popup 用绝对定位的 `.ol-popup`（`mainCore.scss:1-12`，半透明蓝底 `rgba(0,20,255,.41)`、圆角 10、min-width 280）。
- 浮层骨架：`<div style="margin-top:60px" class="content clear_fix">`（`map-dataview.html:21`）→ 左/右绝对定位 `.tab.left_tab/right_tab`（宽 440px，高 100%，背景从深蓝向透明渐变；`scss:63-84,195-204`）→ 折叠手柄 `<i nz-icon [ngClass]="['close_icon','close_icon_left']" [nzType]="...caret">`（`html:22-23`）。侧栏收起用 `left:-480px` / `right:-480px`（`:205-210`，`.tab_close` 另有 `right:50px; transition:all .3s` 在 `:324-327`）。
- 面板块：`.tab_content` 352px 宽、280px 高，`background-image:url('../../../assets/images/dataview/Group 8.png'); background-repeat:no-repeat; background-size:100% 100%`（`scss:77-84`）——**用 200×176 的位图拉成 352×280 的圆角描边卡片**。
- 面板标题：`.title_tf` 40px 高，圆角 20px，双线性渐变做渐变描边（注释实现）+ `.title_text 16px`、右侧 `.title_pip` 计数 `#00B3FF`（`map-location.component.scss:73-115`；`map-dataview.component.scss:85-134` 采用 30px 高、16px 标题的变体）。标题图标是 iconfont（`html:74` `icon-gongzhong`，缺字形，见 §2.4）。
- 顶部居中 KPI：`.person_static` 绝对居中（`position:absolute; top:10px; left:50%; transform:translateX(-50%)`），两个 `.person_s_item`（“在线人数/总灯数”），每位的 45×72px 竖排数字 + 62px 数码管字体（`scss:650-701`，`map-location.component.html:24-56`）。
- 列表/表格不用 table：`.tab_table` 用 `display:flex; justify-content:space-between` 的 `.t_head/.t_body/.t_item` 三列（`scss:262-302`），行高 28px，`hover` 变 `rgba(0,0,0,.3)`。
- 底部工具栏：`.footer_tool` 存在**两份互相覆盖的定义**（`:328-338` 宽 253px；`:498-529` 宽 785px、高 46、`rgba(0,145,254,.2)`、圆角 5、`overflow-x:scroll`）。`.footer_info` 35px 高、居中、`rgba(255,255,255,.5)` 文本（`:339-350`）。工具栏图标 26px、hover `#108ee9`。
- 图表区：ECharts（`<div echarts [options]=...>`，见 `map-location.component.html:68-69`、`map-dataview.component.html:503-518`），`.home_pie 195px`、`.home_guage 165px`、`.home_line 350/395×200`、`.alarm_static 152px` 等固定高度（`map-dataview.component.scss:1-17,351-359`）。ECharts options 里还有自己的色板/axis（§3.1），和 CSS 变量完全脱钩。
- 视频/iframe 弹窗：`iframe{ border:none }`，`.normal_dialog_*`、`.large_dialog_*` 用 `top` 定位（`scss:2509-2524`）。
- 其他：`nz-carousel`、`nz-progress`（环宽随 4K 切换）、`nz-icon`；ng-zorro 与 PrimeNG 同时出现（data tables 的 `.ui-g` 是 PrimeFlex/PrimeNG 网格 class）。
- `data-view.component.html` 与 `data-view.component.scss` 是上述的等价副本（382/1,376 行），另有 20250927 与“通用版本”两个 786 行 HTML 备份（`map-dataview.component20250927.html`、`map-dataview.component通用版本.html`）——**生产目录里躺着历史副本**，Vue 迁移不要把旧版本当新需求。

### 4.3 列表 / 查询页（`.list1_center`，所有 loc 管理页的统一骨架）

代表：`src/app/main/loc/locAlarms/locAlarms.component.html:1-60`（标签 + 查询 + 按钮组）；`DeviceManage.component.html:1-50`。

- 根：`<div class="list1_center" [@routerTransition]>`（23 个模板首行）。`app.component.scss:52-59`：`padding-top:96px!important; background:rgba(0,18,51,.5)`（即 header 下方 96px 起）。`.det` padding `5px 20px`（`:61-64`）。
- 标签栏：`.top .left a` 180×40，`#fff` 18px，`letter-spacing:3px`，背景 `rgba(0,179,255,.4)`；`.active` 与 `:hover` 都是 `.6`（`:66-94`）；可选 `.w_120` 120px（`:82-84`）。这是纯 `<a href="javascript:;">` + 组件 `currentTabIdx` 手写 tab，不是组件库 Tabs。
- 查询区：`.table_opera`（`layout.less:998-1022`）内有 `.member_list/.radio_list/.date_list/.t_m`（inline-block、label 间距 15px）和 `.e_input { background:rgba(0,36,102,.3); border:1px solid #003446; color:#fff; padding:7px; border-radius:4px }`（`layout.less:1014-1021`）。日期用 `bsDatepicker`（`locAlarms.component.html:17-19`），下拉用 PrimeNG `<p-dropdown>`（`DeviceManage.html:13-15`）。筛选 label 硬编码中文。
- 按钮组：`.operate_btn { float:right; display:flex; align-items:center }`；`.a_h` 20px 间隔；按钮是 PrimeNG `<button pButton icon="pi pi-search" label="查询">`（`locAlarms.html:46`、`DeviceManage.html:28-32`）或 `p-fileUpload`。`.opera_btn .btn+.btn { margin-left:5px }`（`layout.less:26-30`）。
- 表格：`<perfect-scrollbar><table cellpadding="0" cellspacing="1">`（`locAlarms.html:63-64`）——**不是组件库表**，用 HTML 原生 table + `cellspacing=1` 露出 1px 网格线：`td { border:1px solid #003446 }`（`app.component.scss:96-98`）、`.down table { background:rgba(0,36,102,.3); width:100% }`、`td { height:30px; color:#fff; font-size:13px; text-align:center }`、`thead td { background:rgba(0,179,255,.4) }`（`:132-151`）。列宽全部 `td style="width:150px"` 内联（`locAlarms.html:67-105`）。
- 列表容器：`.down` 背景 `rgba(0,36,102,.3)`、`border:1px solid #002466`、`min-height:445px`、`height:calc(100% - 96px)`（`app.component.scss:121-130`）；行 hover `background:#013b4e!important`（`:164-167`，全局 `td` 级别）。
- 分页：`.paginator-main { position:absolute; bottom:30px; left:50%; transform:translateX(-50%) }`（`:158-163`）——PrimeNG 分页器被绝对定位在容器底部。`ui-paginator` 背景被改成 `rgba(0,179,255,.3)`，圆角 5（`src/assets/primeng/datatable/css/primeng.datatable.css:105-110`），而分页数字圆点 35px（`:117-143`，ABP 模板自带）。
- 状态开关：`<span class="default-video" [ngStyle]="{'background': ... ? '#67C23A' : '#909399'}">`（`locAlarms.html:149`；`locAlarms.component.less:1-8`，15px 圆点）——用圆点表达布尔状态。
- 很多 loc 组件只带 3–20 行局部 Less（如 `DeviceManage.component.less` 11 行、`DeviceManage.component.scss` 170B 的常见“模板化”残片），其余全部依赖 `.list1_center` 全局样式。

### 4.4 表单 / 编辑弹窗
- 弹窗以 PrimeNG `<p-dialog>` 为主（30 处），少数 ng-zorro；弹窗内是 Bootstrap `form-group row` + `col-*` 栅格 + `<label class="col-4">`（`theme12-layout.component.html:79-99`）。
- ABP 风格弹窗通常由 `p-dialog` + `form-group` + `<input class="form-control">` 构成，编辑表单字段直接使用全局 `.form-control`（Bootstrap）与 PrimeNG `p-dropdown`/`p-calendar`/`p-inputNumber`（`<p-calendar>` 6 处，`bsDatepicker` 20 处）。`src/assets/common/styles/themes/theme12/metronic-customize.css:1-5` 还单独调了移动端 header 高度。
- 输入控件深色规则分散：`.m-input`、`.ng-pristine`、`.ng-valid` 被 `users.component.less:80-94` 全局改为 `#001f30 / 2px #003446 / 白`，`.ng-valid` 还带 `!important`；`.form-control:disabled { background-color:#f4f4f4!important }`（`src/assets/common/styles/metronic-customize.css:87-89`）仍是浅色。
- 按钮区：`.opera_btn`（flex，gap 5px，`layout.less:26-30`）或 `p-footer` + `.btn.btn-sm.btn-primary`（theme12:92-100）；`buttonBusy` 指令切忙碌文案。
- 大量内联 `style`（`style="margin-top:10px;height:240px"`、`style="width:150px"`）与在 TS 里拼接的 `[ngStyle]` 颜色（`locAlarms.html:149`）——迁移时不能只读 stylesheet。

### 4.5 管理后台（ABP Zero 原装 + 深色遮罩式改造）
- 模板是 ABP/Metronic 的 `kt-subheader` + `kt-content` + `kt-portlet kt-portlet--mobile` 结构（`src/app/admin/users/users.component.html:1-50`）；搜索表单是 `input-group` + `.form-control.m-input` + 按钮（`:56-60`）；高级筛选在可折叠 `row` 内（`:66-99`）；数据表是 PrimeNG `<p-table>` 的 `primeng-datatable-container`（`:104-110`）。
- 为了压成深色，页面里直接写内联背景：`<div class="kt-subheader kt-grid__item" style="background-color: rgb(0, 32, 47)">`（`users.component.html:2`）与 `<div class="kt-portlet kt-portlet--mobile" style="background-color: rgb(0, 32, 47)">`（`:49`）；说明产品没有真正做后台主题，只局部填色。
- `users.component.less` 通过 `ViewEncapsulation.None` 做全局覆盖：`.m-input` `#001f30/#003446`（`:80-84`）；`.ui-table .ui-table-tbody tr` 透明底白字（`:95-98`）；`.ui-table-thead th { background:#012d3b!important; color:#fff }`（`:99-102`）；`.dropdown-menu { background:#001a23 }`（`:103-106`）；`.kt-subheader__title span { color:#fff }`（`:117-121`）。
- 主题/UI 定制页：`src/app/admin/ui-customization/ui-customization.component.html:17-50` 用 ngx-bootstrap `<tabset type="pills">`，tab 头是 12 张预览图（`:20` `'/assets/common/images/metronic-themes/' + theme + '.png'`，150px 宽）。theme12 的设置表单（`theme12-theme-ui-settings.component.html:1-138`）仍是“固定 header / subheader 样式 / 菜单 fixedAside / footer”这些 ABP 通用项，对自研 theme12 外壳基本无实际作用。
- host dashboard（`host-dashboard.component.less`）是 ABP 原装遗留：用 `@primeNgDataTableTheme(#E08283)` / `#8877a9`（`:15-28`）、`.portlet`、`.flot-x-axis`、`m-subheader`（`:60-86`），与现在的 `kt-*` 完全不是一代 Metronic；说明模板叠了至少两代 Metronic 的 CSS/思路。
- 发票页 `invoice.component.less:1-80` 是原装 Metronic invoice（`#9bbffa`、`#4487f5`、`#FE21BE`），未做深色化。

### 4.6 登录 / 账户
- `src/account/account.component.html:1-18`：`.login_head`（fixed 62px，标题 `login_title` 30px 白粗体）——当前启用 `<span class="login_title">浦东法院人员定位系统</span>`（`:9`），周围注释着“国能神东洗选中心上湾选煤厂智能照明与人员定位系统”“陕煤集团神木张家峁矿业有限公司…”“陕煤集团小保当矿业有限公司…”“XX集团XXXXXXXX有限公司…”“综合练习和素质考核一体化综合软件”“山东嘉兰华机电设备有限公司-测距报警管理系统”等多客户标题。
- 背景：`.login_bg { position:absolute; width:100%; height:100%; background:url("../assets/images/login_bg.png") no-repeat; background-size:cover }`（`account.component.less:31-40`）。我查看了该资源：1920×900 深青底 + 蓝色世界地图点线 + 光点，正是产品主视觉。
- 卡片：`.login_det { position:absolute; top:50%; margin-top:-108px; right:22%; width:250px; background:rgba(0,43,53,.4); box-shadow:0 0 15px 5px #013f51; border-radius:8px; padding:15px 0 45px }`（`account.component.less:42-56`），`.fon` 左右 18px（`:58-60`）。表单顶部“用户登录” `#86c3d5` 18px（`:62-65`）。
- 输入：`.in` 绝对定位图标 + 透明输入（`login1.png`、`login2.png` 28px 高、`:67-112`，`login.component.html:4-20`）；实际 input 的 padding/高度 29px、16px 白字；`.code` 为验证码行（`account.component.less:67-98`，`login.component.html:21-27`）。
- 主按钮：180×40、`#00c5ff`、圆角 3、16px、hover `#0492bc`、`transition: all .4s`（`account.component.less:114-137`）。按钮文字“登 录”（`login.component.html:29`）。
- 其他账户页（forgot-password/register 等）使用 ABP 的 `kt-login__form` / `btn btn-primary kt-login__btn-primary`（`src/account/password/forgot-password.component.html:1-20`），与登录页的自定义 `.login_det` 表单不是一套视觉；`select-edition.component.less` 是 ABP 原装升级页（含 1024/1399 媒体查询）。

### 4.7 仪表盘 / 图表页面
- 真正的运营大屏是 §4.2 的 ECharts 自定义页；host-dashboard 是 ABP 原装 `ngx-charts`/flot 遗留（`host-dashboard.component.less:96-112` 调 SVG margina）。
- ECharts 深色主题**没有集中定义**：每个组件 TS 里重复 `textStyle`、`axisLabel`、`splitLine` 颜色（如 `map-dataview.component.ts:6905-6965`；`data-view.component.ts:4660-4900` 大段重复）。迁移时应先抽一个 ECharts theme。

---

## 5. 组件样式模式速查

| 组件 | 主要实现 / 选择器 | 样式特征 | 证据 |
|---|---|---|---|
| 主按钮 | PrimeNG `pButton`（无 class）→ `.ui-button`；Bootstrap `.btn-primary`；ng-zorro `.ant-btn-primary` 并存 | PrimeNG 按钮被全局强制 `#037ca3`、hover inset 发光；Bootstrap 仍是 Bootstrap 蓝；ng-zorro 是 Ant 蓝。**三套蓝** | `app.component.scss:181-184`；`app.component.scss:115-118`；`theme-selection-panel.less:25-35` |
| 自定义小按钮 | `.btn1`（55×25，`#037ca3`，圆角 3，hover 发光）；`.top .right a`（100×30，`#037ca3`，圆角 3） | 12px 字，`.4s` 过渡 | `layout.less:434-450,600-650`；`app.component.scss:100-119` |
| 输入 | `.e_input`、`.m-input`、`.ng-valid`、PrimeNG `.ui-inputtext`、Bootstrap `.form-control`、ngx-bootstrap datepicker | 深色输入统一 2px `#003446` 边框 + `#001f30` 底；聚焦 `#007ad9`；禁用仍是 `#f4f4f4` | `layout.less:1014-1021`；`users.component.less:80-94`；`src/assets/ngx-bootstrap/bs-datepicker.css`（深色 fork） |
| 表格（产品） | 原生 `table[cellspacing=1]`，类 `.down.table_list`、`td` | 30px 行高、13px 字、`#003446` 网格线、表头 `rgba(0,179,255,.4)`、hover `#013b4e!important` | `app.component.scss:96-98,132-167` |
| 表格（后台） | PrimeNG `<p-table>` + `.primeng-datatable-container` | ABP 定制的 Poppins/Roboto 表头 14px/300、行 padding 8px 10px、分页透明底；被 None 样式压暗 | `primeng.datatable.css:30-65,105-110`；`users.component.less:95-102` |
| 弹窗 | PrimeNG `p-dialog`（30 处）、ngx-bootstrap/ng-zorro | theme12 用 `:host >>>` 深色标题栏/内容；SweetAlert2 `.swal2-popup { background:#02252f }` 且标题白 `!important` | `theme12-layout.component.ts:45-59`；`layout.less:139-145`；`account.component.less:139-144` |
| Tabs | 产品页手写 `<a>` 标签（`.list1_center .det .top .left a`）；管理页 ngx-bootstrap `<tabset>`（43 处，含 pills） | 手写标签 180×40、18px、字距 3、激活/悬停 `.6` 蓝；ABP tabs 使用 Metronic `kt-tabs-line`；主题选择页强调色 `#5867dd` | `app.component.scss:66-94`；`ui-customization.component.html:17-50`；`theme-selection-panel.less:15-61` |
| 卡片 / 面板 | `.tab_content`（背景图卡片）、`.kt-portlet`（后台）、`.static_item`（80px 小卡） | 圆角 4–5、半透明底 + 1px 描边；后台卡片靠内联 `rgb(0,32,47)` 压暗；小卡 `rgba(3,21,51,.7)` | `map-dataview.component.scss:77-84,378-392`；`users.component.html:49` |
| 树 | PrimeNG `<p-tree>`（20 处）+ `perfect-scrollbar`（54 处）；`src/assets/primeng/tree/css/primeng.tree.css` | 树过滤器 `#001f30` 底、2px `#003446`；节点标签强制 Poppins 14px（后又 13px 覆盖）、hover 透明；`.ui-widget-content { border:none!important }` | `primeng.tree.css:1-57`；`layout.less:472-516` 的旧版 `.tree`；`map-dataview.component.html:27-47`（注释块内） |
| 滚动条 | 全局 `::-webkit-scrollbar`；另用 `perfect-scrollbar`/`ngx-perfect-scrollbar` | 宽 5px、高 2px，轨道 `#001f30`，滑块 `#000F2A`（几乎与轨道同色，可辨识度低），**corner `#179a16` 绿色** | `layout.less:975-979` |
| Tooltip | ngx-bootstrap `.tooltip-inner` 深色 `rgba(0,17,24,.7)`、箭头 `#009688`；PrimeNG tooltip 未定制 | 两套 tooltip 视觉不一致 | `layout.less:990-997` |
| 下拉菜单 | Bootstrap `.dropdown-menu` + ngx-bootstrap `dropdownToggle`；PrimeNG `p-dropdown` | 亮色默认菜单在 `layout.less:59-63` hover `#f4f5f8`，而 `users.component.less:103-110` 又设 `#001a23/#0c789f`；`.common_up` 内 `.ui-dropdown` 变深（`layout.less:399-408,864-923`） | 同左 |
| 状态/通知 | `.lightAlarm` 浮窗；`.alarm-toast .ui-toast-message { background:#ff8080!important }`；`ngx-spinner bgColor="rgba(3,124,163,0.8)" color="#037ca3"` | 红色告警 + 青色 loading；文案“加载中……”硬编码 | `theme12...less:131-142`；`app.component.scss:178-180`；`app.component.html:46-53` |
| 图表 | ECharts（`ngx-echarts`）为主；后台遗留 `@swimlane/ngx-charts`、`ng2-charts`、flot | 高度写死 165/180/195/200/210px；TS 内联色板；无全局 ECharts theme | `map-dataview.component.scss:1-17,160-168`；`package.json:31,61,64` |

---

## 6. 资产清单、引用方式与硬编码

### 6.1 总量
- `src/assets`：**2,804 个文件，3,362,137,880 字节（约 3.13 GiB）**。
- 按扩展名（文件数 / 约 MiB）：`.zip` 78 / 1,020.7；`.bmp` 70 / 758.5；`.glb` 355 / 542.0；`.png` 378 / 383.8；`.jpg` 357 / 288.6；`.hdr` 69 / 112.4；`.css` 1,242 / 68.8；`.js` 77 / 16.2；`.svg` 28 / 4.8；字体（ttf/woff/eot/woff2）93 / ≈6.2；`.mp3` 2 / 0.3；`.gif` 6；`.xlsx` 1。
- 图标字体：ttf 25 + woff 24 + eot 23 + woff2 21。

### 6.2 目录体量与主要分组
| 目录 | 文件数 | 约 MiB | 内容 |
|---|---:|---:|---|
| `src/assets/src` | 307 | 1,292.1 | 最大头：地图/三维引擎资源（含单文件 348.9 MiB 的 `map_xm/*.png`） |
| `src/assets/EngineFile` | 138 | 564.8 | 3D 引擎 JS/model（`model_xm.zip` 266.3 MiB 等） |
| `src/assets/resource一中院`、`resource`、`resource张江`、`resource4`、`resource2楼办公室`、`resource3`、`resource2` | 56–84 各 | 109.6–231.1 各 | **多个项目/楼栋各复制一份 3D 模型包**（`resource*/model/model_xm/*.zip`、`model_tag/*.zip`、`.glb`、`.hdr` 纹理） |
| `src/assets/metronic` | 1,301 | 77.0 | Metronic 第三方主题（`themes` 69.0、`vendors` 6.9、`common` 0.8、`core` 0.3、`app` 0.01；`themes` 下 1,184 个 CSS） |
| `src/assets/ycxm` | 49 | 8.8 | 老地图/监控相关 CSS/JS（部分为 0 字节） |
| `src/assets/images` | 301 | 6.1 | 产品位图（见下） |
| `src/assets/fonts` | 69 | 4.4 | Poppins 25 个、Roboto 20 个、Montserrat 10 个、AsapCondensed 10 个 |
| `src/assets/gjc-624` | 6 | 2.3 | 另一套引擎 |
| `src/assets/common` | 62 | 1.9 | ABP 公共图（logo、默认头像、主题预览、社交图标等） |
| `src/assets/demo` / `demo1` | 9 各 | 0.67 各 | 演示资源 |
| `src/assets/mp3` | 2 | 0.3 | `info.mp3`（241,834 B）、`info1.mp3`（74,232 B）— 报警音 |
| `src/assets/iconfont` | 4 | 0.006 | 仅 1 个字形的第二套 iconfont |
| 其它 | | | `FreezeUI`、`primeng`、`ngx-bootstrap`、`abp-web-resources`、`sampleFiles/ImportUsersSampleFile.xlsx`、`appconfig*.json`、`font_2605296_auwq33dtwf9.{css,ttf,woff,woff2}`、`http-live-player.{js,zip}` |

`src/assets/images` 细分：`mapview` 127 文件/1.08 MiB、`mapviewEnlarge` 60/0.72、`dataview` 40/0.26、`People`（仅 `People/1/1..5.png` 5 个）；根级有 `index1..index20`（头部/边框/滑出箭头/底栏皮肤）、`header_bg1.png`、`login_bg*.png`、`logo*.png`、`loading*.png`、`num_bg.png`、`R0..R5.png`、`car*.png` 等。`svg` 仅在 `common/images` 的 ABP 默认 logo（`app-logo-on-*.svg` 4 个）与少量其他。

### 6.3 字体与图标字体
- `angular.json:53-54` 的 Poppins/Roboto 是 Metronic 正文字体；`theme2/5/8/10` 在运行时额外加载 `fonts-asap-condensed.css`，`theme3/4/6/7/9` 加载 `fonts-montserrat.css`（`DynamicResourcesHelper.ts:60-112` 与各 ThemeXAssetContributor）。这 4 个字体家族在 product/app 的 Less 里基本没直接用，属于 Metronic 主题残留。
- 两套 `iconfont` 同名冲突（§2.4）：
  - `src/assets/font_2605296_auwq33dtwf9.css:1-9` 定义 `font-family:"iconfont"`，17 个字形（`icon-jinru`、`icon-SOS`、`icon-gaowenbaojing` 等）；由 `analysis/reference/src/index.html:38` 在 `<head>` 直接 `<link>`。
  - `src/assets/iconfont/iconfont.css:1-17` 也定义 `font-family:"iconfont"`，仅 `icon-biaoqian-shuimian-28`；由 `angular.json:62` 作为全局 CSS 加载。
  - `src/assets/iconfont/iconfont.js` / `.json`（1 个 glyph）是 iconfont.cn 导出的 symbol/元数据，模板中未见 `<svg><use>` 体系的使用。
- 其它图标：Font Awesome 来自 `node_modules`（未在 styles 数组显式看到 FA CSS，推测由 Metronic vendors.bundle.css 或 ABP 资源带入——需运行时确认）；flaticon 字体内置于 Metronic 主题 CSS；PrimeIcons 独立 CSS；Ant 图标内联 SVG 整包（`angular.json:30-34`）。

### 6.4 图片与装饰资源（重点识别的背景/Logo）
- **header 皮肤**：`src/assets/images/header_bg1.png`（2591×113，蓝白科技感横条，theme12 实际用 `<img>` 撑满 header，宽度 100%）；旧版 `header_bg.png`、`index4/5/14/16.png`、`index8.png`、`index9/10/13/15/20.png` 等在 `layout.less` 里被引用（如 `:230` `index5.png`、`:552,604`）。其中 `index*.png` 仍存在，但相关类多数已无模板使用（§1.2）。
- **登录背景**：`login_bg.png`（实际 PNG，1920×900）、备选 `login_bg2.png`、`login_bg3.png`（**PNG 扩展名、内容实际为 JPEG**）；`login1.png`、`login2.png` 输入图标；`login_icon.png`、`logo1.png`、`logo.jpg`（多客户品牌/示例 logo）。
- **数图卡片皮肤**：`dataview/Group 8*.png`（1x 200×176 / `@2x` 约 2 倍，另有 `Group 8(1..4)` 与 `Group 8@2x(1..4)` 变体）、`Shape*.png`、`mapview/*BackColor.png`、`CenterTitleBackColor.png`、`peopleBackColor.png` 等（`map-dataview.component.scss:81,1434,1564,1943-2037` 等 20+ 处）。`Group 8.png` 在 CSS 中被拉到 352×280（尺寸约 1.76× / 1.59× 放大），必然发糊。
- **地图/人像图标**：`mapview` 127 个（`AllPeople.png`、`alarmPeopleRed.png`、`LockTarget.png`、`checkTrace.png`、`showFence.png`、`video4.png`、`enlarge.png`、`RequirePowerPeople.png`…，文件名语义化较好但被 CSS 直接按路径引用）；`mapviewEnlarge` 60 个供 4K。
- **头像**：模板引用了 `assets/images/People/{1,2,3}/{1..5}.png` 共 15 个路径（约 50+ 次引用），但磁盘上**只有 `People/1/1..5.png` 5 个文件**；`People/2/*`、`People/3/*` 的 10 个文件全部缺失（例如 `map-dataview.component.ts:286` 用 `./assets/images/People/1/1.png`，同文件及 `historyDataShow` 等还会出现 2、3 类路径；已用 `Test-Path` 逐条核对）。另有 `assets/common/images/default-profile-picture.png`、ABP sampleProfilePics 10 张。
- **主题预览**：`src/assets/common/images/metronic-themes/{default,theme2..theme12}.png`（各 35–113 KB，12 张）；我查看的 `theme12.png` 是 **Metronic 原装后台截图**（“METRONIC / UI Features”），**不是产品 theme12 深色驾驶舱的真实截图** → UI 定制页的预览会误导。
- **Logo**：`assets/common/images/app-logo-on-dark.svg` 等 4 个 ABP 默认 logo，被多数原装 theme brand 引用（§4.1）；`assets/common/images/logo.*`；产品自有 `assets/images/logo*.png/jpg`。theme12 外壳使用文字标题，不显示 logo。
- 其它：`num_bg.png`（实际 WebP 内容），`loading.png`（35 处模板引用最多），`box.png`、`car.png`、`light.png`、`monitor.png`、`dot.png`、`SW_LYQ*.png` 等设备/业务图标。

### 6.5 音频与样表
- `src/assets/mp3/info.mp3`、`info1.mp3`：报警提示音；theme12 TS `alarmAudio = './assets/mp3/info.mp3'`（`theme12-layout.component.ts:75`）。是否有 `new Audio(...).play()` 受浏览器自动播放策略限制（需运行时确认）。
- `src/assets/sampleFiles/ImportUsersSampleFile.xlsx`：用户 Excel 导入样例（`users.component.html:39` 的链接指向 `/assets/sampleFiles/...`）。
- `src/assets/appconfig.json`（1680 B，开发）/`appconfig.production.json`（811 B）：`remoteServiceBaseUrl`、`modelServiceBaseUrl`（`json:7` 指向公网 IP 的 tileset.json）、`linkList`（`:30` “张江法庭|http://…|院本部|http://…”）、`generalDrawing:"室外"`、`Is3DDisplay` 等运行时开关——**资产/主题的运行时行为由这个配置驱动**，Vue 需建立等价 runtime config。

### 6.6 3D / 地图重资产（与视觉强相关，但不应进入设计系统包）
- `src/assets/EngineFile`（HtEngine）：`js/jQuery.js`、`HtEngine.js`、`location.js`、`starter.js`、`AStar.js`、`video/js/*`（index.html 直接 script）；模型 `model_xm.zip` 266 MiB、大量 `.glb`（355 个，542 MiB）——人物/场景 3D 模型。
- `src/assets/src` 中的 `map_xm` 超大地图 PNG（349 MiB 单张！）、`param_gb.json`（0 字节，不可用）等。
- 多套楼栋资源 `resource*` 全量复制同一模型包：`model_tag.zip` 21.5 MiB × 7 套、`sn.zip` 约 18.8–44.6 MiB × 多套，**重复浪费可能数百 MiB**。
- 78 个 `.zip` 共 1.0 GiB，`.bmp` 758.5 MiB，`.hdr` 112.4 MiB 等说明 3D tiles 的纹理/光照文件也在 assets 里。
- 结论：设计系统抽取只应处理 `common/images`、`images` 中 UI 用图、字体与 iconfont；**不要把 3D/地图 tiles 纳入设计 token 或组件库包**。

### 6.7 资源引用方式
- 模板：绝对路径 `assets/images/header_bg1.png`（`theme12...html:28`）、`assets/images/mapview/...`、`assets/common/images/app-logo-on-dark.svg`（`theme2-brand...html:4`）、`/assets/common/images/metronic-themes/theme12.png`（`ui-customization.component.html:20`）；`/assets/images/login1.png`（`login.component.html:5`）。
- CSS：从 `src/app/...` 相对引用 `url('../../../assets/images/dataview/Group 8.png')`（`map-dataview.component.scss:81`）；`url(~assets/images/num_bg.png)` 用 webpack `~` 别名（`:676`）；`url('assets/images/index5.png')` 这种相对根路径在 `layout.less:230` 等大量出现（Less 原样保留，依赖 base href）。
- 运行时：`AppConsts.appBaseUrl + '/assets/metronic/themes/' + theme + '/css/style.bundle.css'`（`DynamicResourcesHelper.ts:41`）；`remoteServiceBaseUrl + '/TenantCustomization/GetTenantLogo...'`（`theme12-brand.component.html:5`）。
- 入口：`index.html` 直接 `/assets/EngineFile/js/...`、`/assets/src/js/...`（参考 index.html:41-66）、`/assets/font_2605296_auwq33dtwf9.css`（`:38`）；`<base href="/">`（`:12`）。
- 图片以位图为主，**没有处理管线**（无 WebP/AVIF 输出、无 `srcset`；@2x 只在少数 dataview 图有）。文件名/目录名含中文与业务词，说明 assets 是人工拷贝堆出来的。

### 6.8 硬编码的中文选词与品牌标识（Vue 必须外置）
- 211 个产品 HTML 中 **80 个含中文，共 8,233 个汉字**；TS 中 **23,539 个汉字**（含注释、toast、菜单、日志等，按全文统计）。典型“硬编码大本营”：theme12 外壳菜单与标题（`theme12-layout.component.ts:65-67`）、`locAlarms.component.html:5-6`（“报警设置/报警查询”）、`DeviceManage.component.html:6-7`（“WIFI设备管理/手持设备管理”）、`map-dataview.component.html:73-75`（“告警数据/历史告警/告警记录”）、`theme12-layout.component.html:59-66`（“用户管理/机构管理/退出”）、`account.component.html:9`（“浦东法院人员定位系统”）。
- 多客户名/项目名写死在代码：`analysis/reference/src/index.html:7-11,19-22`、`src/account/account.component.html:2-10`、`src/app/shared/layout/themes/theme12/theme12-layout.component.ts:66`（“河南航飞光电科技有限公司”）、`src/assets/appconfig.json:30`（“张江法庭/院本部”）。同一套 UI 靠改注释切换客户，说明**品牌/标题是编译期配置而不是运行时租户配置**（ABP 的 tenant logo 只在原生 theme brand 中使用）。
- 大量 ABP 本地化 key（`{{"Users" | localize}}` 等）与硬编码中文混用，例如 `users.component.html` 全量本地化，而 `locAlarms.component.html` 基本全中文硬编码（`locAlarms.component.html:5-6,11,16,26,92-101`）。Vue 迁移要决定哪些用 vue-i18n、哪些从后端设置下发。

### 6.9 资源卫生
- 扩展名与真实格式不符共 3 处：`src/assets/images/login_bg3.png`（内容 JPEG）、`src/assets/images/loading.jpg`（内容 GIF）、`src/assets/images/num_bg.png`（内容 WebP）。浏览器多数能嗅探，但 CDN/构建/类型检查会踩坑。
- 模板引用但**不存在**的图片（已逐个 Test-Path）：`assets/images/People/2/1..5.png`、`assets/images/People/3/1..5.png` 共 10 个；模板引用的 `assets/images/map.png` 仅存在于注释中，不构成问题。需在 Vue 迁移时重新补图或确认这些类型不再使用。
- 尺寸过小却用于大背景（`Group 8.png` 200×176 → 352×280；`num_bg.png` 490 B），位图皮肤放大发糊，且主题换色必须重做图片（无法用 CSS 变量调色）。
- `src/assets/src/param_gb.json`、`zTreeStyle.css`、`assets/ycxm/**` 等多个 **assets 文本文件也是 0 字节**（举例见 §0）；`assets/src/js/core.js` 等被 index.html 引用的脚本需确认存在且非空（本报告只检查到 `assets/ycxm/js/core.js` 为零，未逐条比对）。
- logo 资源重复：`assets/images/logo.png`、`logo.jpg`、`logo1.png`、`assets/common/images/logo.png/svg`、`assets/common/images/app-logo-on-*.svg` 多套并存。

---

## 7. 视觉不一致 / 重复库 / 迁移风险清单

| # | 问题 | 证据 | 对 Vue 迁移的影响 |
|---|---|---|---|
| R1 | **工作区 Zero-fill**：样式入口、引导文件、全局样式全为 NUL | §0 表；`src/styles.css` 2822 B 全零 | 无法直接构建/拍摄基线；须先从参考副本恢复，才能做视觉回归对比 |
| R2 | **6 套 UI 武器**：Bootstrap 4.1.1、PrimeNG 7.1.3(+nova-light)、ng-zorro 11.4.1、PrimeFlex 2、ngx-bootstrap 5.6、Metronic（+SweetAlert2/ngx-spinner/perfect-scrollbar/animate.css/ECharts/ngx-charts） | `angular.json:36-63`；`package.json:16-83` | 任意 Vue 组件库都无法逐像素复刻这些主题叠加；必须做“视觉重实现”而非“样式搬运”，并接受像素级差异评审 |
| R3 | **依赖错配**：Angular 8 配要求 Angular 11 的 ng-zorro 11.4.1；@ngrx/store 10 配 Angular 8 | `package.json:17-18,28,60`；`node_modules/ng-zorro-antd/package.json` peerDependencies | 现工程运行脆弱、升级路径不存在；Vue 侧要重选栈，不能参照其版本矩阵 |
| R4 | ng-zorro 样式被加载 **三遍**（min.css + core.less 的 ng-zorro-antd.less + layout.less 的 entry.less/button entry），且层叠上 min.css 最后 → core.less 的 Less 主题定制会被覆盖 | `angular.json:57-61`；`core.less:4`；`layout.less:1-2` | 说明原“主题定制”部分可能一直不生效；抽取时要判断哪些视觉是真正生效的（以最终渲染为准） |
| R5 | PrimeNG 默认 **浅色 nova-light**，靠大量 `!important` 与 `ViewEncapsulation.None` 手动压暗 | `angular.json:44`；`users.component.less:95-121`；`app.component.scss:181-184` | 任何漏改的组件都会白底黑字；Vue 应改为真正的 dark tokens，而不是外挂覆盖 |
| R6 | 全局 reset + min-width 1360 + 351 处 absolute + 396/374 处固定 px 宽高，无地图/列表断点 | `layout.less:77-80,119-127`；§3.5 | 直接照搬会得到一个不可响应式化的桌面壳；Vue 需重建布局原语与断点 |
| R7 | **4K 用复制整套 SCSS ×2**，且 `.highDefinition .home_main` 与根元素同层的用法疑似让 4K 规则失效 | `map-dataview.component.scss:2532-5016` vs `map-dataview.component.html:1`；device-dataview:2721；history:220-224 | 维护成本翻倍、两个画布密度分叉；Vue 应用 rem/scale token 或 container query，而不是复制 |
| R8 | 颜色无 token：142 个 hex、1207 次出现、几乎无 CSS 变量；同一语义多个值（画布 `#000F2A` vs `#002c37`；hover `#00b0e9`/`#0c789f`/`#0e5e7d`） | §3.1；`layout.less:123`；参考 index.html:32 | 迁移前必须建 token 映射表，否则会“忠实复制混乱” |
| R9 | **同名 iconfont 冲突 + 12/26 个图标缺字形**；FA4/5、flaticon、PrimeIcons、Ant icon 并存 | §2.4；`iconfont.css`、`font_2605296...css` | 界面已有缺字风险；Vue 应统一 SVG 图标系统并补齐设计资源 |
| R10 | 字体：无中文 Web 字体，强依赖 Windows「微软雅黑」+ 其余拉丁字体 4 套 | §2.3 | macOS/Linux/移动端字形与行高偏移；需自带或明确系统字体栈 |
| R11 | 位图皮肤被拉伸（Group 8 200×176→352×280）且主题换色依赖重做位图 | `map-dataview.component.scss:81-84` | 高 DPR 下发糊；Vue 用 CSS 渐变边框/SVG，位图只保留插画类 |
| R12 | 后台页面用内联 `background-color: rgb(0,32,47)` 压暗、发票/host dashboard 未压暗 → 深浅混搭 | `users.component.html:2,49`；`invoice.component.less:1-80`；`host-dashboard.component.less:15-28` | 必须先决定后台是“正式暗色”还是“保留浅色”，不能继续半改造 |
| R13 | 旧 Metronic `m-*`/`portlet`/`flot-*` 与 `kt-*` 两代并存；`map-dataview` 里 AngularJS 时代的 `.ng-enter/.ng-leave/.view-page` 样式无模板使用 | `host-dashboard.component.less:75-86`；`map-dataview.component.scss:925-936`；模板中 `view-page/ng-enter` 0 次 | 大量死 CSS；抽取 token 时需剔除，避免把废弃风格带入新系统 |
| R14 | 样式作用域非局部：62 个 `ViewEncapsulation.None`、33 个 loc 组件；31 个 TS 里 `:host >>>` | §1.5；`users.component.ts:20`；`theme12-layout.component.ts:45-59` | 组件间样式隐式耦合、顺序敏感；Vue scoped/层叠层要重新梳理，不能按文件机械翻译 |
| R15 | 多份“同页”模板/样式副本并存：`data-view.component.scss`（1376 行）≈ map 大屏；`map-dataview.component20250927.html` / `…通用版本.html`；`.footer_tool` 同文件两处（328/498）、`.common_up` 两处（389/569） | §4.2；`layout.less:389,569` | 迁移需求源不唯一；先用 git 历史与引用关系确认“当前版本” |
| R16 | 资产 3.2 GiB + 多套 3D 资源重复 + 78 个 zip 及大量 bmp/hdr；单张 PNG 349 MiB；`src/metronic` 路径缺失；People/2、People/3 的 10 个被引用图片缺失 | §6.1–6.6；`angular.json:23` | Web 首屏/构建/CI 成本高；Vue 必须把地图 3D 资源拆包/懒加载/去重，且修正资产清单与补图 |
| R17 | 可访问性缺陷：`* {margin:0;padding:0}`、`input{outline:none}`、链接 `user-select:none`，大量 9–13px 文本、仅 hover 反馈、无 aria 的图标按钮 | `layout.less:77-80,110-112,129-133`；§2.3；`theme12-layout.component.html:89-105` 图标无 label | Vue 设计系统需把 a11y 纳入 token/组件契约（focus-visible、最小字号、对比度） |
| R18 | 品牌/标题/多客户名硬编码；主题选择页用错的静态预览图；12 套 theme 布局由后端设置决定 | §6.8、§4.5；`ui-customization.component.html:20`；`app.component.html:2-13` | 新站需要“租户=主题 token + 品牌资源 + 标题”的运行时配置模型，不要复用 12 套布局 |
| R19 | 登录页与账户其他页视觉不统一（`.login_det` 自定义 vs `kt-login__form` 原装）；登录 `.less` 只有社交图标样式 | §4.6；`login.component.less:1-19` | 账户流程重写时要统一 auth layout，不能逐页照搬 |
| R20 | 大量硬编码中文（80/211 HTML，8,233 汉字）+ 注释掉的旧客户标题；ABP localize 与中文混用 | §6.8 | i18n 与自动化文案扫描要作为迁移验收项；否则英文/多租户需求会二次返工 |

---

## 8. 面向 Vue 设计系统的抽取建议（不含实现代码）

### 8.1 先做“视觉考古”，再做组件库
1. 用参考副本恢复工作区，跑一次原应用；在 1920×1080 下对 8 类页面各存一张截图：theme12+地图（map-location/map-dataview/device-dataview）、loc 列表页、地图数据浮层、admin 用户页、UI 定制、登录页、host dashboard、手机宽度（验证 min-width）。截图是唯一能判断 §1.5 覆盖顺序、4K `highDefinition` 是否失效、iconfont 缺字的依据。
2. 建立“**最终渲染规则**”清单（仅保留实际生效的 CSS）：对 17,525 行产品样式做无引用扫描（PurgeCSS/手动），把 `layout.less` 中无模板使用的 `.slide_left/.slide_right/.index_foot*/.common_up` 等、`map` 中 `.ng-enter` 的 AngularJS 遗留剔除。避免把死样式误当设计规范。
3. 把 142 个 hex 归并为 **20 个左右的语义 token**（§3.1 表可直接作初稿），记录“旧值 → 新 token”的映射；对每个 token 标注来源是“产品大屏”还是“ABP/Metronic 原装”。

### 8.2 Token 分层建议
- **L1 基础色板（primitive）**：navy 系列（`#000F2A/#001a23/#001f30/#012638`）、cyan 系列（`#00B3FF/#17c6e4/#00c5ff/#037ca3`）、语义色（success/warning/danger）、中性色（muted/border）、图表 5 色盘。
- **L2 语义 token**：`--bg-canvas`、`--bg-panel-translucent`、`--border-panel`、`--text-primary/secondary/disabled`、`--accent`、`--focus-ring`、`--shadow-glow` 等；L1 到 L2 的映射用主题（`data-theme="cockpit"`）挂载，不再散落 hex。
- **L3 组件 token**：button/tag/table/toolbar/panel-title 等专属尺寸与颜色（例如 title pill 的 20px 圆角、30/40px 高度、渐变描边）；避免组件里再出现原始值。
- 输出 **Design Tokens JSON**（W3C Design Tokens 风格均可）作为单一事实源，生成 CSS Custom Properties、ECharts theme、图标颜色变量；Vue 侧通过 CSS 变量使用。
- 必须随主题输出的还有：**typo**（中文优先的字体栈 + 字重阈值 + 12/13/14/16/18/22/24/36 字阶）；**space**（4/5/10/15/20/30）；**radius**（2/3/4/5/8/10/20）；**motion**（150/300/400/600ms，减少 0.8s 呼吸动画）；**z-index 层**（map 1 / panel 10 / header 20 / popover 30 / modal 40 / toast 50；替代 99999999）。
- 中文 Web 字体建议自带子集化字体（Noto Sans SC / Source Han Sans SC subset）或明确“仅桌面 Windows”并设计降级栈；不要依赖只写 `"微软雅黑"`。

### 8.3 组件库与依赖策略
- **只选一个** Vue 3 组件库作为“后台表单/弹窗/表格”的底座，并用它的主题变量去映射 L2/L3 token。建议按团队熟悉度在 **Ant Design Vue**（与现 ng-zorro/Ant 视觉与 API 最接近，管理后台迁移认知成本低）与 **Element Plus** 之间二选一；**不要**为了保真再引 PrimeVue 或 BootstrapVue（等于复制 R2 的多库冲突）。
- 大屏/地图页的浮层、标题胶囊、数字计数器、工具栏属于**产品自有组件**，在选定库之上自建（PanelCard、PanelTitlePill、KpiCounter、MapSideRail、AlertDock、TableToolbar、StatusDot、ChartCard 等），不要硬凹组件库的 Card/Collapse 外观。
- 替换清单（按原库）：Bootstrap 栅格/工具类 → CSS Grid + Tailwind/UnoCSS 或自有 layout 原子类（只取用到的部分）；ngx-bootstrap dropdown/datepicker → 选定库的 Dropdown/DatePicker；PrimeNG table/tree/dialog/button → 选定库；ng-zorro progress/carousel/icon → 选定库 + SVG 图标；perfect-scrollbar → 原生 `overflow:auto` + 自定义细滚动条；SweetAlert2 → 选定库 Modal/Message 或保留 SweetAlert2（其深色 token 并入主题）；ECharts 保留（Vue 封装），移除 ngx-charts/ng2-charts/flot 遗留。
- 只保留 **两个** 颜色模式：`cockpit`（深色，映射原大屏/列表/后台的深色意图）与 `auth`；不建议重建 12 套 Metronic theme。ABP 的 `App.UiManagement.Theme` 若还必须保留，映射成“布局预设（仅 cockpit）”，不再渲染 12 个外壳。
- 用 CSS `@layer`（reset → tokens → base → layout → components → utilities → page）替代“加载顺序赌博”；所有覆盖用组件自身的 `data-v`/scoped 选择器，禁止再写 `ViewEncapsulation.None` 等价物。

### 8.4 布局与响应式
- 定义 **AppShell**：Header 64–72px（背景 `header_bg1.png` 可保留，作为 `background-image` 或 `<img>` 均可用；中心标题 36px 白 + 24px 青色时钟），内容区最大宽度从 1360px 改为“至少 1360，1920 自适应”，左侧/右侧通过布局 slot 挂载，不再让页面各自 `margin-top:96px`。
- 定义 **MapWorkspace** 布局：全屏地图 slot + 左右侧栏（默认 440px 内嵌 352px 内容卡，收起后 -480px）+ 顶部 KPI + 底部工具栏；用 CSS Grid/绝对定位收敛为一个组件，并支持折叠状态持久化。
- 定义 **ListPage** 布局：标题标签（180×40、18px、字距 3px）+ 查询工具条 + 表格 + 底部分页；表格改由组件库 table 承担（保留 30px 行高、透明底、表头淡蓝、hover 深蓝，颜色用 token），去掉 `cellspacing=1` 与内联 `td width`。
- 定义 **AuthLayout**：全屏 `login_bg.png` 封面 + 右侧 250px 半透明卡（8px 圆角、外发光 `#013f51` 可降级为 token 阴影）+ 180×40 主按钮；账户其他页统一到同一 layout。
- 定义 **AdminLayout**：保留 `kt-*` 的层级感（subheader / content / portlet）但用组件库重实现；后台深色化用 token 而不是内联 `rgb(0,32,47)`；发票/host dashboard 要么补全主题，要么明确列为“保留浅色”的白名单。
- 响应式：以 **1366×768（最低）/ 1920×1080（主）/ 2560×1440 / 3840×2160** 四个基准做设计；地图屏在 <1600px 时侧栏降至 320px 或默认收起；列表页在 <1360px 时允许横向滚动表格，不要缩小字体。
- 4K/高密度：用根字号缩放或容器查询实现（例如 `data-density="uhd"` 时 section tokens ×2，ECharts 的 fontSize/padding 同步从 token 读取）；**禁止再次复制整份 CSS**。同时把 `highDefinition` 的 bug 写进基线测试（截图对比开关前后是否变化）。

### 8.5 资产与图标策略
- **分层**：`brand`（logo、登录背景、header 皮肤、空状态插画、地图标记图标 → 进设计系统包，走 `/brand` 公共路径）；`ui`（dataview 卡片皮肤 → 能 CSS 化的全部 CSS 化）；`scene`（3D 模型、tiles、bmp/hdr、EngineFile、resource* → 独立静态服务/CDN，按场景按需加载，不进组件库）。
- 图标：以 **SVG sprite / Iconify** 为唯一系统，建立旧 class → 新 SVG 的映射表；把 12 个缺字形（§2.4）按截图或业务补设计；Font Awesome/flaticon/PrimeIcons/Ant 在迁移期间可逐页面替换，最终只保留一种（建议 SVG，避免字体加载与字形覆盖问题）。若保留 iconfont，统一到一个家族名并只带 woff2。
- 重资产：3D/tiles 从 3.2 GiB 中拆出后，先去重 `resource*` 下相同的 `model_tag.zip` / `model_xm` / 贴图；`src/assets/src/map/map_xm/*.png` 这种百 MB 级 png 检查是否可切瓦片/压缩；删除 78 个 zip 中的重复包；修 3 个扩展名不符的图片；修 `src/metronic` 路径；补齐或删除 `People/2`、`People/3` 的缺失引用。
- 字体：Poppins/Roboto/Montserrat/AsapCondensed 只有已被 Metronic 原装后台/旧主题使用，Vue 后台若不再使用 Metronic，可只留 Poppins 或换成更少字的拉丁字体；中文字体 subset 放 `brand/fonts`。
- 位图皮肤：`Group 8.png` 这类卡片框用 CSS `border-image`/`linear-gradient`/SVG 重画；`header_bg1.png`（2591×113）已是 2x 级别，可保留；`login_bg.png` 1920×900 做主视觉可保留并额外导出 WebP/AVIF；`num_bg.png` 重新导出 PNG 并接受 2x。
- 资源命名：新系统用英文语义命名 + 内容 hash，不再出现 `resource一中院`、`Group 8(2).png` 这类不可索引的名字。
- i18n/配置：把 `systemTitle`、`copyright`、客户名、登录标题、菜单名、列表标签全部迁入 `locales/zh-CN.json` 或运行时 `appconfig`（tenant branding）；logo 与标题按租户/项目下发（对齐 ABP `TenantCustomization/GetTenantLogo` 的能力），去掉注释切换客户的做法。

### 8.6 迁移顺序（建议）
1. **冻结现状**：恢复参考副本、可构建运行、截取 8×4 张基线图（含 4K/高清、不同主题设置、登录态/角色）。记录 console 的 iconfont 缺字、4K 差异。
2. **Token 与主题**：按 §8.2 建 tokens JSON + CSS vars + ECharts theme + 字体栈；产出“视觉对照表”（旧→新）。
3. **Shell 与公共件**：AppShell、AuthLayout、AdminLayout、MapWorkspace、ListPage；PanelTitlePill、KpiCounter、StatusDot、TableToolbar 等（先 Storybook/Histoire 预览）。
4. **按业务切页**：先登录 → 地图大屏（含 3D/OL 集成、信号 R）→ loc 列表页 → admin 页（用户/角色/租户等 ABP 页面）；每页迁完做截图 diff 与 URL/权限/ACTIONS 对齐。
5. **资产治理与清理**：拆 scene 资源、去重、图标替换、i18n、旧 CSS 删除；最后删掉 12 主题外壳及 Metronic 运行时注入链路。
6. **门禁**：视觉回归（Playwright 截图 diff，按 1366/1920/2560/3840 与至少 2 个主题/密度）；a11y（axe）；E2E 冒烟（登录、地图加载、告警、列表 CRUD、主题切换）；性能预算（首屏 JS/CSS 体积、3D 资源按需）。

### 8.7 不要做的事
- ❌ 不要 1:1 复制 `layout.less` / `map-dataview.component.scss`（其中大量死样式、失败覆盖与 4K 复制块）。
- ❌ 不要同时引入 Bootstrap + Prime 系 + Ant 系三套 Vue UI 库来“求同款”。
- ❌ 不要把 12 套 Metronic 主题、`src/assets/metronic` 的 77 MiB 与 `theme-selection-panel` 搬进 Vue 新项目。
- ❌ 不要用 `!important` 与全局 reset 去修组件库样式；用 token/层叠层级。
- ❌ 不要复刻 `ViewEncapsulation.None` 的“全局补丁式”编码文化；用设计系统组件与变体解决。
- ❌ 不要把 3D/地图重资产塞进 monorepo 静态资源里；它们是另一类（场景数据）治理问题。

---

## 9. 关键证据索引（便于复核）

| 事实 | 位置（repo-relative） |
|---|---|
| 26 条全局样式与层级 | `angular.json:36-63` |
| 资产清单含不存在的 `src/metronic` | `angular.json:20-35`（`:23`） |
| `styles.css` 全 NUL（2,822 B） | 工作区 `src/styles.css`；参考 `analysis/reference/src/styles.css` 174 行可读 |
| `index.html` 全 NUL；客户标题、内联 CSS、15+ 全局脚本、iconfont link | 工作区 `src/index.html`；参考 `analysis/reference/src/index.html:7-11,25,28-36,38-66` |
| core.less 整包引入 ng-zorro Less；layout.less 再引 entry/button | `src/app/shared/core.less:4`；`src/app/shared/layout/layout.less:1-2` |
| 全局 reset、`微软雅黑`、`#000F2A`、min-width 1360 | `src/app/shared/layout/layout.less:77-80,96-127` |
| 旧大屏外壳（大部分未被模板直接使用） | `src/app/shared/layout/layout.less:152-751`，对照 211 个 HTML 的 class 检索 |
| 滚动条 5×2px、`#179a16` corner | `src/app/shared/layout/layout.less:975-979` |
| 全局 tooltip 深色 | `src/app/shared/layout/layout.less:990-997` |
| `.table_opera`、`.e_input` | `src/app/shared/layout/layout.less:998-1022` |
| 列表页骨架 `.list1_center` 与表格 | `src/app/app.component.scss:52-167` |
| `.ui-button` 全局强制 `#037ca3!important` | `src/app/app.component.scss:181-184` |
| 应用级 theme 选择 + 深色根 | `src/app/app.component.html:1-14` |
| theme12 外壳模板（header 图、标题、`index_center w1360`、密码弹窗、报警浮窗） | `src/app/shared/layout/themes/theme12/theme12-layout.component.html:1-127` |
| theme12 样式（header/时钟/标题/报警） | `src/app/shared/layout/themes/theme12/theme12-layout.component.less:14-149` |
| theme12 深色对话框样式与硬编码标题/音频 | `src/app/shared/layout/themes/theme12/theme12-layout.component.ts:45-67,75` |
| theme12 预览图是 Metronic 截图 | `src/assets/common/images/metronic-themes/theme12.png`（已查看）；`ui-customization.component.html:20` |
| 12 主题的运行时 CSS 注入 | `analysis/reference/src/shared/helpers/DynamicResourcesHelper.ts:28-58,60-112` |
| 主题选择面板强调色 `#5867dd` | `src/app/shared/layout/theme-selection/theme-selection-panel.less:25-35` |
| 用户管理：kt 结构 + 内联深色 | `src/app/admin/users/users.component.html:1-12,44,48-60,104-110` |
| 用户管理：None 作用域 + 深色覆盖 | `src/app/admin/users/users.component.ts:18-24`；`users.component.less:53-56,80-121` |
| UI 定制 12 tabs 与 theme12 设置表单 | `src/app/admin/ui-customization/ui-customization.component.html:17-50`；`theme12-theme-ui-settings.component.html:1-138` |
| host dashboard 旧 Metronic 类与自定义表头色 | `src/app/admin/dashboard/host-dashboard.component.less:15-28,60-92` |
| 发票原装 Metronic 颜色 | `src/app/admin/subscription-management/invoice/invoice.component.less:1-80` |
| 登录页标题与多客户注释 | `src/account/account.component.html:1-17` |
| 登录页视觉（玻璃卡/输入/按钮/背景） | `src/account/account.component.less:1-154`；`login.component.html:1-31` |
| 登录社交图标样式（模板残留） | `src/account/login/login.component.less:1-19` |
| 地图大屏根与侧栏 | `src/app/main/map-dataview/map-dataview.component.html:1,21-24,71-98,99-144` |
| 地图大屏 SCSS（背景/渐变/卡片/表格/呼吸点） | `src/app/main/map-dataview/map-dataview.component.scss:19-40,63-84,198-204,262-302,631-701,931-936,1017-1035` |
| 4K 复制块起点/范围 | `map-dataview.component.scss:2532-5016`；`device-dataview.component.scss:2721`；`history-data-show.component.less:220-224` |
| map 侧唯一 popup 全局样式 | `src/app/main/map-dataview/mainCore.scss:1-48` |
| map-location 渐变标题与 352 卡 | `src/app/main/map-location/map-location.component.scss:58-84,158-172` |
| 图表色板与轴色 | `src/app/main/map-dataview/map-dataview.component.ts:6851,6905-6961,7920-7945,8351` |
| 列表页原生表 + PrimeNG 按钮示例 | `src/app/main/loc/locAlarms/locAlarms.component.html:1-60,62-150`；`locAlarms.component.less:1-8`；`.list1_center` 的 23 个模板首行 |
| PrimeNG 数据表字体 AFB 定制 | `src/assets/primeng/datatable/css/primeng.datatable.css:30-65,105-110,117-143` |
| 数据树深色 | `src/assets/primeng/tree/css/primeng.tree.css:1-57` |
| 自定义深色 datepicker | `src/assets/ngx-bootstrap/bs-datepicker.css:1-10,531-538`（文件 19,597 B，与 node_modules 版不同） |
| 两套 iconfont 定义与缺失字形 | `src/assets/font_2605296_auwq33dtwf9.css:1-86`（17 glyph）；`src/assets/iconfont/iconfont.css:1-17`（1 glyph）；`src/assets/iconfont/iconfont.json:1-16`；模板使用 26 类/12 类无定义 |
| `Group 8.png` 拉伸使用 | `src/app/main/map-dataview/map-dataview.component.scss:81-84`；资源 200×176 |
| 头像/头像路径、地图图 | `src/assets/images/People/...`；`src/assets/images/mapview/...`；模板引用示例 `theme12-layout.component.html:28`、`ui-customization.component.html:20` |
| 报警音与运行时配置 | `theme12-layout.component.ts:75`；`src/assets/appconfig.json:7,30` |
| 内联 CSS 背景色与深色画布冲突 | 参考 `index.html:32`；`layout.less:123`；`theme12-layout.component.less:19` |
| 依赖版本/peer 冲突 | `package.json:16-83`；`node_modules/ng-zorro-antd/package.json`；`package.json:28,60` |

---

### 附：Vue 设计系统落地时可直接复用的“视觉签名”清单
1. **#000F2A 画布 + #00B3FF/#17c6e4 青蓝高亮**（低饱和深蓝底上的亮青）；
2. **半透明深蓝面板（rgba(0,18,51,.5) / rgba(0,36,102,.3)）+ 1px 青蓝描边 + 内发光 hover**；
3. **圆角胶囊标题（20px 圆角、30/40px 高、渐变边框）+ 右侧青色计数**；
4. **侧栏渐变到透明的 440/352px 地图浮层，可折叠为 -480px**；
5. **数字竖排计数器（45×72px、62px 字号、`num_bg.png`→重建为 CSS/SVG）**；
6. **紧凑列表页：180×40 标签、30px 表格行、13px 字号、透明底细网格**；
7. **登录页世界地图全屏插画 + 右侧 250px 玻璃卡 + 青色主按钮**；
8. **红色报警浮窗（300×170、右下角固定、z-index 最高）**；
9. **图标与文案全部中文化、业务化（“目标定位/在线人数/告警记录/区域统计”）**；
10. **背景位图皮肤要重画为可 token 化的 CSS/SVG，不再依赖放大位图**。
