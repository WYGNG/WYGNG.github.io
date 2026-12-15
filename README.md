# 鱼缸屋 · 山河入梦

正式背景位于 assets/，四季 spring/summer/autumn/winter.webp 与编年史 chronicle.webp。替换同名文件即可升级画质。旧站保留于 backup/legacy。人生记录仅保存在当前浏览器，外部资源尚未自动同步。

## 首页赏景

按 `C` 看上海黄浦江，`J` 看九华山天台峰，`S` 看未来海滨，`W` 看南阳卧龙岗。也可点选四季旁的场景按钮。浏览器会记住选中的风景，点「返回四季」恢复原有轮播或天气联动。搜索、输入法组字和栏目打开时，场景快捷键暂停响应。

`assets/` 下的 `shanghai.webp`、`jiuhua.webp`、`seaside.webp` 和 `wolonggang.webp` 均为 AI 原创风景画面（1672 × 941），并非现场摄影。`vistas.js` 按画面坐标绘制动效，换图时请同步调整动画位置和 `app.js` 中的竖屏取景中心。动画尊重系统的减少动态效果偏好，也可以在首页手动开关。

## 人生长卷

[展开人生长卷](https://wygng.github.io/#lifescroll)，也可从「人生如梦」进入。上下滚动、左右方向键或点选卷次都能切换阶段。「自动行走」按时间顺序展卷。长卷沿用 `app.js` 中的十卷与原有封面，`life-scroll.js` 提供题记、取景和人物步态。两幅背景 `scroll-origin.webp`、`scroll-away.webp` 为 AI 创作，画面与题记是艺术化表达。公开页面不读取私库，私人档案、两心记和住宅链接均经家庭服务验证身份。

## 回家

从首页底部或「山河足迹」进入[回家](https://wygng.github.io/#homecoming)。可切换九华山和卧龙岗，选择自驾或高铁。点击沿途站点或拖动进度条可定位到某一段。长卷采用 AI 原创山水画，车辆、飞鸟和水光由 SVG 绘制。画中路线、停靠顺序与动画进度仅作示意。

- `home-routes.js` 只使用张江高科地铁站、公开车站和景区游客服务中心。自驾及高铁两端的公路接驳使用高德驾车规划，可在站内预览或打开高德导航。高德 JS 服务不可用时保留按名称导航和搜索终点的入口。
- 高铁段按北京时间和所选乘车日生成铁路 12306 查询链接。上海虹桥、九华山、南阳东的车站代码与[铁路站名表存档](https://github.com/pomerun/china-railway-station)交叉核对。参考站点与车站坐标取自 [Rail Time Atlas](https://github.com/sleepanda/rail-time-atlas) 所用的[中国铁路 GTFS](https://github.com/wensimehrp/chinese-railway-gtfs/releases/tag/gtfs-20261121-092339)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，车站位置源自 [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)，本页转换为 GCJ-02）。发车信息、停靠站与余票以铁路 12306 当日查询为准。

「车窗视角」和「山水长卷」共用进度。自驾与两段接驳的「看地图」使用高德返回的道路点列，按路段长度插值回放，可选择镜头跟随。高铁「看站序」使用上述快照中的两趟参考车次，站间虚线只表示次序。进度动画不采集设备定位。

运行 `node --test tests/homecoming.test.mjs tests/route-map.test.mjs` 验证站点衔接、导航参数、日期、换乘时机和路线回放。

## 山河足迹

[山河足迹](https://wygng.github.io/#travel) 读取 `assets/travel-records.json` 中已确认公开的城市级记录。

- 在 `visits` 中按实际到访顺序填写 `date` 和 `cities`。日期可精确到年、月或日，例如 `"2019"`、`"2019-09"` 或 `"2019-12-16"`。只知道假期时在年份旁加 `"season": "暑假"`，也可用 `note` 标注月份待定。相同完整日期自动合并展示，保留重复到访。
- 常驻单独写入 `residences`，每条填写 `date` 和 `city`。旅行每到访一城计一次，常驻只计入城市覆盖。首次到访、年度新增与累计数取自最早的实际记录。高德汇总数保存在 `amap`，独立于时间轴。
- 省市轮廓存放在 `assets/province-shapes.json` 和 `assets/city-shapes.json`，根据 [DataV.GeoAtlas 行政区数据存档](https://github.com/codemyhappy/geojson-of-china-full) 投影、简化绘制。省份完成率以该省地级行政区总数为分母，直辖市各计一城。

手动添加或导入的地点和备注仅保存在当前浏览器。请勿向公开仓库提交私人档案、精确行程、个人原图或分享码。

运行 `node --test tests/travel.test.mjs` 核对年份、城市、常驻与复访统计。新增公开记录后，同步更新测试里的预期值。

## 曲水流觞

[曲水流觞](https://wygng.github.io/#music) 与首页共用一个播放器，只播放 `assets/music/` 中随站发布的 MP3。自动播放受浏览器策略控制。新增曲目时，在 `music-library.js` 中填写文件名、曲名、配器、四舍五入后的秒数和背景图名称。请先确认音频可公开分发。

六首站内主题曲沿用本站旋律，另有《送别》（John P. Ordway，Dreaming of Home and Mother）和《D大调卡农》（Johann Pachelbel）的器乐改编。所有录音均为这次重新编配、合成和混音的版本。钢琴使用 Alexander Holm 的 [Salamander Grand Piano](https://github.com/Tonejs/audio/tree/master/salamander)（[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)），采样经过移调、滤波、混音与混响处理。曲目内嵌署名。

运行 `node --test tests/music.test.mjs` 检查本地曲库、封面文件和播放顺序。
