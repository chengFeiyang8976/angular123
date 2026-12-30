# Raw 分析底稿说明

本目录是 6 个分领域子分析的原始底稿（保留逐文件行号、字段和缺陷细节），与 `../README.md`、`../01`–`../05` 配套：

| 文件 | 领域 |
|---|---|
| `map-and-dashboard.md` | 地图四视图、Starter2d/htengine3d/旧 Starter、实时载荷、视频、SignalR、dashboard/device-view |
| `loc-core.md` | lMaps、locationMarkers、locAlarms、locInspects、historyDataShow、statisticInfos、reportInfo、performmance、employeeAttendance、customerManager、ipCameras、alarmHistories |
| `loc-devices.md` | equipment、light-equipment、Device*、Whitelight、para-config、dynamic-mark-is-online、rangeSetting、locJudgeCarPosition |
| `admin-account.md` | admin 全部页面、organization-units/admin-user、ABP 管理面、account 登录/2FA/注册/支付 |
| `shell-and-shared.md` | 启动链、12 主题壳、菜单、会话、i18n、聊天/通知/资料弹窗、公共组件 |
| `visual-system.md` | 设计语言、token、样式加载链、组件/页面样式、资产盘点与视觉风险 |

**阅读口径更新**：底稿撰写过程中曾只发现 47 个非 assets NUL 文件；最终全量扫描为 **112 个 NUL 文件（49 个非 assets + 63 个 assets）**，并已确认 112 个全部能从 `../../angular123.zip` 恢复，恢复副本位于 `../reference/src/`（含 assets）。因此：底稿中“assets 没有参考副本/`assets/ycxm` 全零不可读”等句子是过程中的旧口径，以最终 `README.md`/`01`–`05` 和 `../inventory/zero-files.csv` 为准； `visual-system.md` 的视觉结论本身仍成立（资源内容可用恢复副本核对）。

底稿中的缺陷均为静态分析结论，未在真实后端/浏览器复现；需要运行时验证的项目在各底稿末尾列出。
