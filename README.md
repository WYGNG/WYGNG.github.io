# 鱼缸屋 · 山河入梦

正式背景位于 assets/，四季 spring/summer/autumn/winter.webp 与编年史 chronicle.webp。替换同名文件即可升级画质。旧站保留于 backup/legacy。人生记录仅保存在当前浏览器，外部资源尚未自动同步。

## 首页赏景

按 `C` 看上海黄浦江，`J` 看九华山天台峰，`S` 看未来海滨，`W` 看南阳卧龙岗。也可点选四季旁的场景按钮。浏览器会记住选中的风景，点「返回四季」恢复原有轮播或天气联动。搜索、输入法组字和栏目打开时，场景快捷键暂停响应。

`assets/` 下的 `shanghai.webp`、`jiuhua.webp`、`seaside.webp` 和 `wolonggang.webp` 均为 AI 原创风景画面（1672 × 941），并非现场摄影。`vistas.js` 按画面坐标绘制动效，换图时请同步调整动画位置和 `app.js` 中的竖屏取景中心。动画尊重系统的减少动态效果偏好，也可以在首页手动开关。

## 山河足迹

[山河足迹](https://wygng.github.io/#travel) 读取 `assets/travel-records.json` 中已确认公开的城市级记录。

- 在 `visits` 中按实际到访顺序填写 `date` 和 `cities`。日期可精确到年、月或日，例如 `"2019"`、`"2019-09"` 或 `"2019-12-16"`。只知道假期时在年份旁加 `"season": "暑假"`，也可用 `note` 标注月份待定。相同完整日期自动合并展示，保留重复到访。
- 常驻单独写入 `residences`，每条填写 `date` 和 `city`。旅行每到访一城计一次，常驻只计入城市覆盖。首次到访、年度新增与累计数取自最早的实际记录。高德汇总数保存在 `amap`，独立于时间轴。
- 省市轮廓存放在 `assets/province-shapes.json` 和 `assets/city-shapes.json`，根据 [DataV.GeoAtlas 行政区数据存档](https://github.com/codemyhappy/geojson-of-china-full) 投影、简化绘制。省份完成率以该省地级行政区总数为分母，直辖市各计一城。

手动添加或导入的地点和备注仅保存在当前浏览器。请勿向公开仓库提交私人档案、精确行程、个人原图或分享码。

运行 `node --test tests/travel.test.mjs` 核对年份、城市、常驻与复访统计。新增公开记录后，同步更新测试里的预期值。

## 曲水流觞

华语精选只保存歌曲名与平台标识。选择歌曲后加载网易云音乐或 Apple Music 官方播放器，另有平台单曲页入口。站内不托管商业录音。原创合成音乐和本地文件仍用浏览器自带播放器。

曲目标识参考 [网易云音乐曲目索引](https://github.com/LindiaC/music163-mining/blob/master/song.csv) 和 [Xingyuan Charts（星愿榜单）](https://xingyuan.beer) 的[公开快照](https://github.com/gezhongjian/xingyuan-charts-data)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)）。仅选取部分歌曲并整理链接，快照时间为 2026-11-13T09:40:03+08:00、2026-11-17T09:40:06+08:00、2026-11-29T09:40:06+08:00、2026-12-15T11:35:06+08:00。
