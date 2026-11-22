# 四季の旅 · TrainJapan.me — Japan Rail & Season Interactive Map

An interactive web map for Japan railway travel planning, live seasonal weather/phenology visualization, station-to-station routing, and JR Pass cost optimization — built with Next.js 16, Mapbox GL JS, MLIT N02-24 rail geometry, and live JMA AMeDAS data.

**Live Demo:** [https://trainjapan.me](https://trainjapan.me) · **Language:** [English Overview](#english-overview) | [中文详细说明](#中文详细说明) · **License:** [MIT](./LICENSE)

[![四季の旅 · TrainJapan.me Nationwide Sakura Front & Railway Network](.github/assets/preview-hero.jpg)](https://trainjapan.me)

<table>
  <tr>
    <td width="50%">
      <img src=".github/assets/preview-route.jpg" alt="Tokaido Shinkansen route drawer, scenic seat advice, and sakura overlay" />
      <p align="center"><sub>Route Detail Drawer · Tokaido Shinkansen, Scenic Seat Guide &amp; Live Sakura Front</sub></p>
    </td>
    <td width="50%">
      <img src=".github/assets/preview-attraction.jpg" alt="Mount Fuji attraction drawer with seasonal calendar and nearby rail lines" />
      <p align="center"><sub>Attraction Detail · Mount Fuji Calendar, Phenology &amp; Nearby Rail Access</sub></p>
    </td>
  </tr>
</table>

---

## English Overview

### What It Does
**TrainJapan.me (四季の旅)** combines Japan's nationwide rail network, seasonal climate/bloom forecasts, reachability analysis, and JR Pass fare math into a single static web app:

- **Nationwide Rail Atlas & Scenic Windows**: 66 major routes (Shinkansen, sightseeing limited expresses, sleeper trains, and key private railways, split into 99 lane-aware GeoJSON features) with stops, service tiers, reference fares, 263 curated train photos, and 19 scenic window corridors with left/right seat guidance.
- **Four Seasons & Live Weather Overlays**: Spring sakura front, summer temperature, autumn foliage front, and winter snowpack — powered by live **JMA AMeDAS** weather observations (temperature, 1h rainfall, snow depth) and live sakura/koyo forecasts, paired with 51 seasonal landmarks and 153 photos.
- **A→B Rail Pathfinder, Reachability & Live Timetable Simulation**: State-space Dijkstra routing across 327 stations, 1h–4h travel-time reachability from 12 regional gateway cities, and timetable-driven train animation (1× / 60× / 300×).
- **Multi-Day Trip Planner & JR Pass Optimizer**: 6 built-in itinerary templates, 18 nationwide/regional JR Passes & area passes, 67 common fare segments with partial-coverage surcharges, `.ics` calendar export, shareable URLs, and a regional stamp passport.

### Data Sources & Core Methods
- **Data**: Japan MLIT National Land Numerical Information **N02-24** railway & station vectors (`327` stations, `66` routes / `99` features); **JMA** 1991–2020 phenology normals (`jma_phenology_normals.json`) and 47-prefecture polygons (`public/climate-zones.json`); client-side **JMA AMeDAS** live observations (`www.jma.go.jp/bosai/amedas`) and live phenology API (`seasons.kooexperience.com/api`); curated JR/private fare & pass tables.
- **Offline Rail Geometry Pipeline**: Degree-2 topology node contraction (20,621 vertices → 2,767 anchors) with time-cost shortest-path extraction, corridor bundle **min-conflicts** integer lane offset solver + corridor-only segment splitting (`overlapOffset` / `laneSegmentOf`) to eliminate parallel track occlusion, plus build-time iterative Douglas-Peucker LOD (`routes.low.json`).
- **Client Algorithms & Rendering**: Runtime Mapbox `outdoors-v12` paper-theme layer recoloring (`lib/basemapThemes.ts`); Web Mercator land-mask rasterization with K=8 KNN-IDW spatial interpolation (`lib/seasonField.ts`); state-space Dijkstra with a 14-minute transfer penalty (`lib/railPathfinder.ts`); and binary-search **Weighted Interval Scheduling DP** (`lib/passCalculator.ts`) to find optimal single- or multi-pass savings combinations.

---

## 中文详细说明

### 网站做什么

本项目将**日本全国铁道路网**、**四季气候与花期实况**、**车站可达性与换乘寻路**以及**JR Pass 回本测算**整合在同一张交互地图上，帮助旅行者一站完成日本铁道自由行的前期规划：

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

### 使用的数据来源

| 数据类别 | 来源与说明 | 仓库对应位置 |
| :--- | :--- | :--- |
| **铁道轨道与车站地理数据** | 日本国土交通省 国土数値情報 **MLIT N02-24** 铁路矢量数据（327 座车站、66 条线路 / 99 条线路特征） | `data/routes.json`, `data/rail_stations.json` |
| **生物季节平年值与气候区划** | 日本气象厅（JMA）**生物季節観測累年値 平年値（1991–2020）** 及 47 都道府县物候与简化气候多边形 | `data/jma_phenology_normals.json`, `public/climate-zones.json` |
| **实时气象观测（前端直连）** | 日本气象厅 **JMA AMeDAS** 公开防灾实况接口（`www.jma.go.jp/bosai/amedas`） | `lib/amedas.ts` |
| **花期实况前线（前端直连）** | 樱花与红叶实况前线公开 API（`seasons.kooexperience.com/api`） | `lib/liveSeasons.ts` |
| **票价、周游券与时刻数据** | 整理自各 JR / 私铁官网及 Yahoo! 乗換案内参考运价（18 种周游券、67 条常见区间、典型时刻与季节运行规则、19 段观景走廊与车站便当） | `data/jr_passes.ts`, `data/fare_legs.ts`, `data/chronotrains.ts`, `data/live_timetable.ts`, `data/rail_calendar.ts`, `data/scenic_corridors.ts`, `data/station_ekiben.ts` |
| **实拍图库** | 预压缩本地静态摄影资源（263 张列车实拍图 + 153 张景点实拍图） | `public/photo/`, `public/images/attractions/` |
| **矢量底图** | Mapbox `outdoors-v12` 样式 | `components/Map.tsx`, `lib/basemapThemes.ts` |

---

### 核心方法与工程实现

1. **离线铁道几何提取与多线共轨防重叠管线**
   - **拓扑节点收缩与时间量纲寻路**：对 MLIT N02 原始轨网执行度数=2 链节收缩（20,621 顶点 → 2,767 锚点，保留换乘节点），结合精确线路名/运营商/走廊过滤、显式断口桥接罚权、带 `cos(lat)` 纬度修正的转向惩罚以及端点正交投影吸附生成贴轨线形。
   - **共用走廊车道求解（Min-Conflicts）与分段贴轨**：识别共用铁道走廊束，采用多起点最小冲突局部搜索求解整数车道偏移（`overlapOffset`），并按是否在共用走廊切分为极大连续段（`laneSegmentOf`），实现共线区并排分道、独行区偏移归零贴轨。
   - **多级细节（LOD）构建**：构建前由 `scripts/sync_public_data.mjs` 以迭代式 Douglas-Peucker 算法生成轻量化 `public/routes.low.json`，按需缩放分级加载完整 `public/routes.json`。

2. **前端地图可视化与空间插值**
   - **运行时底图重着色**：`lib/basemapThemes.ts` 通过 Mapbox GL `setPaintProperty` 动态重设 `outdoors-v12` 图层色彩（和纸 / 生成 / 墨绘主题），提升前景线路与物候色带可读性。
   - **Web Mercator 陆地掩膜与 KNN-IDW 空间插值**：`lib/seasonField.ts` 将 47 都道府县简化多边形光栅化为 Web Mercator 陆地掩膜，对日本陆地像素执行 K=8 近邻反距离加权插值（IDW）绘制 Canvas 气象与物候场。

3. **客户端寻路与周游券组合优化算法**
   - **状态空间 Dijkstra 双站寻路**：`lib/railPathfinder.ts` 在 `(stationId, routeId)` 状态空间中运行 Dijkstra 最短路，引入 14 分钟换乘惩罚抑制无意义换乘并合并同线路连续区间。
   - **加权区间调度动态规划（Weighted Interval Scheduling DP）算券**：`lib/passCalculator.ts` 枚举各周游券连续有效期省钱窗口（支持成人/儿童半价与部分覆盖补差），通过二分优化的加权区间调度 DP 求解单券与多张互不重叠区域券的最优省钱组合。

4. **静态导出与性能/缓存优化**
   - Next.js 16 `output: "export"` 纯静态导出 + GitHub Actions 自动发布至 GitHub Pages（`https://trainjapan.me`）；次级抽屉与寻路模块按需动态拆分，[public/sw.js](public/sw.js) 对哈希静态资源采用 `CacheFirst`、对地图数据与图片采用 Stale-While-Revalidate。

---

### 本地运行与构建 / Local Development

Requires Node.js `>= 20.9.0` and a Mapbox public access token (`pk.*`):

```bash
# 1. Install dependencies / 安装依赖
npm install

# 2. Configure Mapbox Token / 配置 Mapbox 令牌
cp .env.local.example .env.local

# 3. Start local dev server / 启动本地开发服务器
npm run dev

# 4. Build static export into out/ / 构建静态产物
npm run build
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

### License

Distributed under the [MIT License](./LICENSE).
