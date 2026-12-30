## Doraq IndoorLbs · Angular UI（旧前端）与 Vue 迁移工程

本仓库根目录保留原 Angular 8 + ABP Zero 前端，用于迁移对照与回归基线；**新前端在 [`vue-app/`](vue-app/README.md)**。

- Vue 工程快速开始：`cd vue-app && npm install && npm run dev`（开发环境默认 mock 模式，详见 [vue-app/README.md](vue-app/README.md)）。
- 三维引擎已接入：`mapview` 点击“加载三维引擎”或访问 `/app/main/mapview?engine=3d` 可加载 `htengine3d` 的 7 个场景并切换楼层（详见 [analysis/07-3d-engine-integration.md](analysis/07-3d-engine-integration.md)）。
- 完整源码分析、Vue 重写方案与实施里程碑：[`analysis/README.md`](analysis/README.md)、[`analysis/05-vue-rewrite-plan.md`](analysis/05-vue-rewrite-plan.md)、[`analysis/06-implementation-milestone-1.md`](analysis/06-implementation-milestone-1.md)。
- 旧 Angular 基线：原项目 112 个被 NUL 覆盖的源/资源文件已从 `../angular123.zip` 恢复（见 `analysis/inventory/zero-files.csv`）；在 Node 26 下用 `NODE_OPTIONS=--openssl-legacy-provider node node_modules/@angular/cli/bin/ng build --prod` 已验证可构建。
- 上游模板说明：https://www.aspnetzero.com/Documents/Getting-Started-Angular
