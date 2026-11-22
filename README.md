# 四季の旅 · Japan Rail & Season Map

日本全域铁道与四季风物交互图鉴 — 面向日本自由行规划的静态 Web 地图应用。

- **在线访问**：[https://trainjapan.me](https://trainjapan.me)
- **技术栈**：Next.js 16 (App Router / Static Export) · React 19 · TypeScript · Tailwind CSS 4 · Framer Motion · Mapbox GL JS (`react-map-gl`)

---

## 网站做什么

本项目将**日本全国铁道路网**、**四季气候与花期实况**、**车站可达性与换乘寻路**以及**JR Pass 回本测算**整合在同一张交互地图上，帮助旅行者从“看线、选季、算券、排日程”一站完成前期规划：

1. **日本全域铁道图鉴与观景车窗**
   - 覆盖 **66 条**主力列车路线（新干线、观光特急、寝台列车与代表性私铁，GeoJSON 中按车道段细分为 **99 条**线路特征），提供停靠站、车种分级、运行规律、参考票价及 **263 张**列车实拍图。
   - 收录 **19 段**高景观价值车窗区间（如东海道新干线富士山段、五能线海岸段、立山连峰段等），标注左右靠窗选座方向并支持一键视角飞跃。

2. **四季风物诗与实况气象叠层**
   - 支持 **春（樱花前线）/ 夏（避暑气温）/ 秋（红叶前线）/ 冬（雪国积雪）** 四季切换，并联动展示 **51 个**四季地标与 **153 张**景点实拍图。
   - 支持叠加日本气象厅 **AMeDAS 实况观测**（实时气温、1 小时降水、积雪深度）与樱花/红叶花期实况数据。

3. **双站智能寻路、时间可达圈与列车运行模拟**
   - **双站寻路**：在 **327 座**主要车站网络中计算低换乘、耗时最优的铁路路线，并可直接将行程段加入日程。
   - **时间可达圈**：围绕 **12 个**区域门户城市（札幌、青森、仙台、东京、金泽、名古屋、京都、大阪、广岛、高松、福冈、鹿儿岛），直观查看 1h / 2h / 3h / 4h 铁路出行半径。
   - **动态列车模拟**：基于典型时刻表在地图上模拟列车运行位置（支持 1× / 60× / 300× 播放倍率）。

4. **多日行程编排、JR Pass 回本计算与集章护照**
   - 内置 **6 套**经典行程模板，覆盖 **18 种**全国与区域 JR Pass / 区域周游券及 **67 条**常见区间参考票价与补差规则。
   - 自动比对单买车票与单券/多券组合总价，给出最优买券窗口；支持分享链接导入、导出 `.ics` 日历与打印清单，以及按地区与线路打卡的铁道集章护照。

5. **全站检索与九大区域漫游**
   - 统一搜索框支持同时检索路线、车站、景点与双站直达路径；底部区域栏可一键飞跃至全国、关东、关西、北陆、东北、四国、九州、北海道、冲绳 9 个视角。

---

## 使用的数据来源

| 数据类别 | 来源与说明 | 仓库对应位置 |
| :--- | :--- | :--- |
| **铁道轨道与车站地理数据** | 日本国土交通省 国土数値情報 **MLIT N02-24** 铁路矢量数据（327 座车站、66 条线路 / 99 条线路特征） | `data/routes.json`, `data/rail_stations.json` |
| **生物季节平年值与气候区划** | 日本气象厅（JMA）**生物季節観測累年値 平年値（1991–2020）** 及 47 都道府县物候与气候多边形 | `data/jma_phenology_normals.json`, `public/climate-zones.json` |
| **实时气象观测（前端直连）** | 日本气象厅 **JMA AMeDAS** 公开防灾实况接口（`www.jma.go.jp/bosai/amedas`） | `lib/amedas.ts` |
| **花期实况前线（前端直连）** | 樱花与红叶实况前线公开 API（`seasons.kooexperience.com/api`） | `lib/liveSeasons.ts` |
| **票价、周游券与时刻数据** | 整理自各 JR / 私铁官网及 Yahoo! 乗換案内参考运价（18 种周游券、67 条常见区间、典型时刻与季节运行规则、19 段观景走廊与车站便当） | `data/jr_passes.ts`, `data/fare_legs.ts`, `data/chronotrains.ts`, `data/live_timetable.ts`, `data/rail_calendar.ts`, `data/scenic_corridors.ts`, `data/station_ekiben.ts` |
| **实拍图库** | 预压缩本地静态摄影资源（263 张列车实拍图 + 153 张景点实拍图） | `public/photo/`, `public/images/attractions/` |
| **矢量底图** | Mapbox `outdoors-v12` 样式 | `components/Map.tsx`, `lib/basemapThemes.ts` |

---

## 核心方法与工程实现

### 1. 离线铁道几何提取与多线共轨防重叠管线
在构建 `data/routes.json` 时，项目通过一套离线几何处理与校验管线解决公开铁路矢量数据的拓扑断点与共线遮挡问题：
- **拓扑节点收缩与时间量纲寻路**：对 MLIT N02 原始轨网执行度数=2 链节收缩（将 20,621 个顶点压缩至 2,767 个拓扑锚点，保留换乘节点），结合精确线路名/运营商/走廊过滤、显式断口桥接罚权、带 `cos(lat)` 纬度修正的转向惩罚以及端点正交投影吸附，生成贴合真实轨道的线形。
- **共用走廊车道求解（Min-Conflicts）与分段贴轨**：识别多条列车共用的铁道走廊束，采用多起点最小冲突局部搜索（min-conflicts）分配各线路整数车道偏移（`overlapOffset`），确保同向/逆向共轨路线在屏幕上互不覆盖；随后按顶点是否位于共用走廊将路线切分为极大连续段（`laneSegmentOf`），实现**共线区并行分道、独行区偏移归零贴轨**。
- **多级细节（LOD）构建**：构建前由 `scripts/sync_public_data.mjs` 以迭代式 Douglas-Peucker 算法生成轻量化 `public/routes.low.json`，在全国缩略视角优先渲染轻量化路网，放大后无缝加载全精度 `public/routes.json`。

### 2. 前端地图可视化与空间插值
- **运行时底图重着色**：`lib/basemapThemes.ts` 通过 Mapbox GL `setPaintProperty` 动态重设 `outdoors-v12` 各底图图层色彩（和纸 / 生成 / 墨绘等低饱和主题），让前景铁道与四季色带保持高可读性。
- **Web Mercator 陆地掩膜与 KNN-IDW 空间插值**：`lib/seasonField.ts` 将 47 都道府县多边形光栅化为 Web Mercator 网格掩膜，仅对日本陆地像素执行 K=8 近邻反距离加权插值（IDW，叠加平滑核与最大半径截断以防跨海伪彩），实时绘制 Canvas 气象与物候热力叠层。

### 3. 客户端寻路与周游券组合优化算法
- **状态空间 Dijkstra 双站寻路**：`lib/railPathfinder.ts` 在 `(stationId, routeId)` 状态空间中运行 Dijkstra 最短路，引入 14 分钟换乘惩罚抑制无意义换乘，并自动将同线路连续站点合并为可读乘车区间。
- **加权区间调度动态规划（Weighted Interval Scheduling DP）算券**：`lib/passCalculator.ts` 枚举各周游券在不同起始日与有效天数下的省钱窗口（支持成人/儿童半价规则与部分覆盖补差计算），利用二分查找优化的加权区间调度 DP 求解单券乃至多张互不重叠区域券的最优省钱组合。

### 4. 静态部署与 PWA 缓存
- 应用以 Next.js `output: "export"` 导出纯静态站点，通过 `.github/workflows/deploy.yml` 在推送到 `master` 时自动构建并发布至 GitHub Pages。
- `public/sw.js` 对路网 JSON、实拍图片与构建分片采用 Stale-While-Revalidate 缓存策略，提升二次访问速度。

---

## 本地运行与构建

需要 Node.js `>= 20.9.0` 与一个可用的 Mapbox 公开访问令牌（`pk.` 开头）：

```bash
# 1. 安装依赖
npm install

# 2. 配置 Mapbox Token（复制示例文件并填入 NEXT_PUBLIC_MAPBOX_TOKEN）
cp .env.local.example .env.local

# 3. 启动本地开发服务器
npm run dev

# 4. 生成静态导出产物（输出到 out/）
npm run build
```

打开 [http://localhost:3000](http://localhost:3000) 即可预览。
