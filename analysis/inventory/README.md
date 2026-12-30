# 静态提取清单

本目录是 Vue 重写前的机器可读盘点，与 `../*.md` 报告配套。

## 数据来源与口径

- 原始工作区：`D:\agent\angular123\src`。
- 分析阶段工作区存在 112 个**整文件 NUL 填充**的文件（49 个非 assets 源码/配置 + 63 个 assets，合计约 11.2 MB），当时无法构建。**2026-12-30 已按 P0 把这 112 个文件从归档恢复到原 `src/`；旧 Angular 构建已验证通过（见 `../06-implementation-milestone-1.md`）**；`zero-files.csv` 是恢复前的体检快照。
- 父目录 `D:\agent\angular123.zip` 保存了完整项目；已将全部非 assets 文本源码及 112 个零填充文件的恢复版解出到 `analysis/reference/src/`，用于**只读对照恢复分析**。
- `inventory.mjs` 优先读取恢复副本；`api_catalog.mjs` 只读恢复副本中的生成服务文件。资产总量等事实来自 `src/assets` 实物盘点。
- 以下 API 目录是**源码静态解析**结果，不是对运行中 Swagger 的验证：`proxyCount=98`（87 个主 API + 11 个附加服务）、`methodCount=528`、`dtoCount=470`、`enumCount=27`。

## 文件说明

| 文件 | 说明 |
|---|---|
| `components.csv` | 从 TS 装饰器提取的 `@Component/@Directive/@Pipe/@NgModule`：class、selector、模板/样式引用、行号。`selector` 为空的是模块行。 |
| `files.csv` | 恢复副本的可读源文件行数、字节数、NUL 检测（软链接恢复后无 NUL；8 个零字节组件样式被标为 ZERO_FILLED，属于空文件而非损坏）。 |
| `zero-files.csv` | 工作区原始扫描的全部 112 个 NUL 文件：类型（source/config 或 asset）、字节数、是否已在 `analysis/reference` 恢复。 |
| `service-usage.csv` | 组件服务注入与调用方法的静态提取（服务类型 → 方法 → 文件）。依据变量声明类型与 `this.var.method()` 匹配，可能漏掉动态调用。 |
| `signals.csv` | `.on(...)`、`.invoke(...)`、`startConnection(...)` 等静态提取（含 OpenLayers 事件同名噪声，需结合报告阅读；实际注入/死文件区分见 04 文档）。 |
| `appconsts-usage.csv` | `AppConsts.*` 引用位置，可用于梳理运行期开关。 |
| `api-proxies.csv` | 98 个服务类（含 light/home/monitor/outline/code 附加服务）、方法数、URL 前缀样本、源文件。 |
| `api-methods.csv` | 528 个代理方法：服务、方法、HTTP 动词、主机类别、路径、返回类型、参数。 |
| `api-dtos.csv` | 470 个 DTO 类及字段列表（字段偶有重复，是生成文件声明写法导致；以名称和语义为主）。 |
| `api-enums.csv` | 27 个枚举及取值（AlarmType、CameraType、MapSplitType、PersonType、RangeType 等）。 |
| `summary.json` / `api-summary.json` | 汇总计数。`summary.json.sourceRoot=analysis/reference/src`，是恢复副本上的 711 个非资产文本文件统计；**真实 NUL 体检以 `zero-files.csv` 为准**。 |

## 重新生成

```powershell
node analysis\tools\inventory.mjs
node analysis\tools\api_catalog.mjs
```

> `inventory.mjs` 只在恢复副本存在时读它，否则退回读取工作区 `src`；`api_catalog.mjs` 固定读取 `analysis/reference`。重跑不会改 source，也不会覆盖本 README。
