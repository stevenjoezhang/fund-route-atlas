# 资金路线图谱

React + TypeScript/TSX + Vite 的多来源融合图谱。Cytoscape.js 渲染账户与转账方向，ELK 分层排列节点。所有来源默认同时启用，来源标注在边上。

在线访问：[fund-route-atlas.pages.dev](https://fund-route-atlas.pages.dev/)

## 本地运行

需要 Node.js 22.12+（或满足 Vite 8 要求的较新版本）。

```sh
npm ci
npm run dev
npm test
npm run build
```

开发服务器会打印本地网址。生产输出在 `dist/`，可由静态服务器托管；不能直接双击 HTML 运行模块应用。

## Cloudflare Pages 自动部署

本仓库通过 Cloudflare Pages 原生 GitHub 集成部署，无需在 GitHub 中保存 Cloudflare API 密钥。

- Pages 项目：`fund-route-atlas`
- 生产分支：`main`；推送后自动测试、构建并更新正式站点。
- 其他分支：自动生成预览部署。
- 仓库根目录构建，Node.js 24，构建命令 `npm test && npm run build`，输出目录 `dist`。
- GitHub 仓库根目录对应本地 `fund-route-atlas/app/`，不是其上一级研究目录。独立检出时使用仓库内的数据及原图快照。

构建设置由 Cloudflare Pages 项目管理；`.openai/hosting.json` 是此前 Sites 部署的元数据，Cloudflare Pages 不使用它。

## 数据与融合规则

- 权威转录数据位于上一级 `data/atlas.json`。`sync-data` 在开发和构建前同步到 `src/data/atlas.json`，并复制六张代表性原图到 `public/sources/`。
- 仓库内的数据快照和原图也纳入版本控制，因此独立检出本前端后仍可构建；上一级数据存在时优先同步。
- 账户按规范节点 ID 融合，保留跨地区和不同卡产品的区别。Sniper 图中重复的“美股”框作为展示别名合并。
- 边按起点、终点、操作类型和原图可用性状态合并绘制；每条 `claims` 完整保留。币种筛选在合并之前作用于原始记录，通道信息保留在记录详情中。
- 双向连接独立，标叉记录独立。图上的来源数量是来源版本数量，并非独立作者验证数。
- 集合成员以无箭头虚线连接，不参与转账边、费用计算或自动找路。
- 全库共 69 个规范节点、96 条方向连接、123 条原始线路记录；53 条产品/费用等附注在节点和边详情中显示。
- 首次打开聚焦 IBKR 周边以保证文字可读，六个来源全部启用。“返回全景”或“恢复全部数据”可显示完整融合图。

## 代码

- `src/model.ts`：只读数据投影、节点别名、来源与方向保真。
- `src/Graph.tsx`：ELK 布局、Cytoscape 交互、缩放与 PNG 导出。
- `src/App.tsx`：多来源/币种筛选、全局账户搜索、线路表、逐条出处和原图弹窗。
- `src/model.test.ts`：融合、反向记录、集合、币种和出处保真的回归测试。

筛选偏好只保存在浏览器 localStorage。无用户银行账号、服务器数据库或交易操作。当前可用性未核验，界面没有计算“最佳路线”。

## 来源与使用边界

六个图像来源为 MAOMOMO（CNID、环球 1.3）、DtDt666、Lucy、Sniper 和 Nico。原始链接、版本日期、转录置信度及来源状态保存在 `src/data/atlas.json`，界面中也可逐条查看出处。

`public/sources/` 中的第三方图片用于原始资料核对，版权归原作者所有。本仓库公开不意味着这些图片获得了开源授权，也不代表原作者认可本项目。若发现转录错误或图片权利问题，请通过仓库 Issue 联系维护者。

本项目是历史资料的整理与可视化，不提供金融、税务或法律建议，不保证任何转账或投资线路当前可用、合规或适合特定用户。不存在连线仅表示资料未记载，不表示线路不可用；不同来源数量也不等于独立验证次数。

图谱中的机构标识来自 [Simple Icons](https://github.com/simple-icons/simple-icons)、[中国银行标识库](https://github.com/cellier/bank-icon-cn)、[Web3 Icons](https://github.com/0xa3k5/web3icons)、[selfh.st](https://github.com/selfhst/icons)、[global-bank-logos](https://github.com/auraveni/global-bank-logos)、机构官网及其他素材库。部分账户使用所属集团标识，不意味着不同地区实体相同。标识及商标归各自权利人所有，展示不代表机构背书；品牌矢量资源与商标使用可能受各品牌政策限制。

全部 42 个具名机构主体均已匹配标识。汇立、富融、天星、PAObank、FSMOne、iFAST Global Bank、Fiat24、MyFin、胜利证券、长桥、盈立和哈富使用位图，其余为矢量。确切下载地址和格式见 `scripts/collect-bitmap-logos.mjs` 与 `scripts/collect-logos.mjs`；TokenPocket 标识来自其[官方品牌素材包](https://www.tokenpocket.pro/en/brandkit)，IBKR 图形来自 selfh.st。部分是对应机构的 App Store 应用图标，并非官方 logo 文件。天星、PAObank 节点分别使用更名后的 EleBank 和 Ping An Digital Bank 应用标识，原图中的历史名称保留。MyFin 原图主体尚待进一步核验；集合节点不冒用单一机构标识。
