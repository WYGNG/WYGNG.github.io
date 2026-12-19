# 鱼缸屋 · 山河入梦

正式背景位于 assets/，四季 spring/summer/autumn/winter.webp 与编年史 chronicle.webp。替换同名文件即可升级画质。旧站保留于 backup/legacy。人生记录仅保存在当前浏览器，外部资源尚未自动同步。

## 首页赏景

按 `C` 看上海黄浦江，`J` 看九华山天台峰，`S` 看未来海滨，`W` 看南阳卧龙岗。也可点选四季旁的场景按钮。浏览器会记住选中的风景，点「返回四季」恢复原有轮播或天气联动。搜索、输入法组字和栏目打开时，场景快捷键暂停响应。

`assets/` 下的 `shanghai.webp`、`jiuhua.webp`、`seaside.webp` 和 `wolonggang.webp` 均为 AI 原创风景画面（1672 × 941），并非现场摄影。`vistas.js` 按画面坐标绘制动效，换图时请同步调整动画位置和 `app.js` 中的竖屏取景中心。动画尊重系统的减少动态效果偏好，也可以在首页手动开关。

## 首页长卷

滚动首页或点「向下探索」，依次进入「浮生长卷」和「山河拾光」。右侧导航可在三处之间跳转。页面使用浏览器原生滚动，手机可直接上下滑动。滚动时右下角唱片沿用首屏播放器，返回顶部后继续播放。首页的「关闭动效」和系统的「减少动态效果」都可以关闭长卷视差与入场动画。

「浮生长卷」沿用人生十卷的封面和题记。选择年份后点「展卷」可直达该卷。人生年轮按当前年份与首卷起始年份之差展示。访客的天数计算器只在本页运行。「家人的人生天数」登录后直达「岁时有约」的生日页，展示家人从出生至今已过的天数，按北京时间换日。地图与「山河足迹」共用公开城市数据。旅行回顾优先列出往年同日的旅行，没有时显示「往年此月」，排除常驻记录和未精确到日的行程。

「山河拾光」中，四季画廊可将选中的画作设为首页风景，今日一曲来自站内 MP3 歌单。技术手记收录了 `backup/legacy` 分支中 2019 年的三篇旧文，正文和代码保存在 `assets/selection/articles.json`。

「光影选」使用 [scikit-image v0.23.2 的公开摄影作品](https://github.com/scikit-image/scikit-image/tree/v0.23.2/skimage/data)，[来源和使用说明](https://github.com/scikit-image/scikit-image/blob/v0.23.2/skimage/data/_fetchers.py)随上游图库提供。图片保存在 `assets/selection/`，与私人相册独立。

- `coffee.png` 由 Rachel Michetti 拍摄，Pikolo Espresso Bar 提供，CC0。
- `rocket.jpg` 为 SpaceX 发布的[猎鹰九号发射 DSCOVR 照片](https://www.flickr.com/photos/spacexphotos/16511594820/)，公有领域。
- `hubble_deep_field.jpg` 为哈勃极深场，公有领域。图像署名为 NASA、ESA、G. Illingworth、D. Magee、P. Oesch（加州大学圣克鲁兹分校）、R. Bouwens（莱顿大学）和 HUDF09 团队。

## 万象书签与学习资源

从首页「万象书签」直接输入关键词，可在常用网站、百宝锦囊、人工智能、技术藏经阁、硬件问道和软件修研中搜索。多个关键词用空格分隔，支持名称、主题和域名。选中栏目或主题后，搜索范围随之缩小。点「全部」可以重新搜索全部网址。星标仅保存在当前浏览器，站点不会上传星标或搜索词。

「格物探微」下的技术藏经阁与软硬件章节的延伸阅读共用链接。人工智能专栏也会引用百宝锦囊的 AI 助手和软件修研的大模型资料。跨栏目搜索按网址去重。

公开资源统一维护在 `resource-catalog.js`。只录入公开名称和干净的 HTTPS 地址，避开登录回调、内部地址、个人文档及带凭据的链接。学习进度沿用原来的章节序号，修改时保持现有顺序。可运行 `node --test tests/directory.test.mjs` 检查分类、网址、检索与星标。

## 人生长卷

[展开人生长卷](https://wygng.github.io/#lifescroll)，也可从「人生如梦」进入。上下滚动、左右方向键或点选卷次都能切换阶段。「自动行走」按时间顺序展卷。长卷沿用 `life-stages.js` 中的十卷与原有封面，`life-scroll.js` 提供题记、取景和人物步态。两幅背景 `scroll-origin.webp`、`scroll-away.webp` 为 AI 创作，画面与题记是艺术化表达。公开页面不读取私库，私人档案、两心记和住宅链接均经家庭服务验证身份。

[人生如梦](https://wygng.github.io/#life) 保留公开十卷。点击「灯火可亲」后，家庭服务通过 GitHub 验证本人身份。「流年相簿」可按相同的十卷年份筛选，交接年份在相邻两卷均可查看。相册名称、检索结果、回忆和照片只在通过验证后显示。

## 日常通勤

「灯火可亲」的八个入口需本人登录才能展开。「朝暮行」可切换通勤人、上班或下班、交通方式，播放进度仅为示意。地址簿的完整门牌默认收起，支持单独复制或合并复制。复制的文字会留在系统剪贴板。原人生档案在「灯下小记」内仍可使用。

## 回家

在「灯火可亲」登录后进入「故里归途」。可切换自驾与高铁、交换起点和终点。点击沿途站点或拖动进度条可定位到某一段。长卷采用 AI 原创山水画，车辆、飞鸟和水光由 SVG 绘制。画中路线、停靠顺序与动画进度仅作示意。

- 常用地点登录后从私库加载。点击「高德路线」后，独立页面按所在城市分别定位起终点，再请求驾车指引。只要两端坐标齐全，就能打开高德网页版或手机导航，无需等待站内规划成功。楼栋和房号不参与查询。
- 优先使用已保存的坐标，再尝试读取私库中的高德分享位置。缺少坐标时，自动按地名和地址查询。往返自驾和车站接驳共用地点。需要校准时，展开「调整位置（可选）」填写高德坐标或含坐标的地点链接，也可在定位失败时用底图选点。点击「加密保存」后应用修改，清空并保存可撤销手动定位。
- 高铁段按北京时间和所选乘车日生成铁路 12306 查询链接。上海虹桥、九华山、南阳东的车站代码与[铁路站名表存档](https://github.com/pomerun/china-railway-station)交叉核对。参考站点与车站坐标取自 [Rail Time Atlas](https://github.com/sleepanda/rail-time-atlas) 所用的[中国铁路 GTFS](https://github.com/wensimehrp/chinese-railway-gtfs/releases/tag/gtfs-20261121-092339)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，车站位置源自 [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)，本页转换为 GCJ-02）。发车信息、停靠站与余票以铁路 12306 当日查询为准。

「车窗视角」和「山水长卷」共用进度。自驾与两段接驳取得高德道路数据后，地图按路段长度插值回放，可选择镜头跟随。高德未返回道路时，已有坐标的行程保留地图，标明起终点并用虚线示意地点顺序。点击「全程」或各地点可切换视角，图中城市只作示意。实际道路、用时和路况可在高德网页版查看。高铁「看站序」使用上述快照中的两趟参考车次，站间虚线只表示次序。进度动画不采集设备定位。

运行 `node --test tests/homecoming.test.mjs tests/route-map.test.mjs tests/amap-driving.test.mjs` 验证站点衔接、导航参数、地点查询、驾车接口异常、日期、换乘时机和路线回放。

## 山河足迹

[山河足迹](https://wygng.github.io/#travel) 读取 `assets/travel-records.json` 中已确认公开的城市级记录。

- 在 `visits` 中按实际到访顺序填写 `date` 和 `cities`。日期可精确到年、月或日，例如 `"2019"`、`"2019-09"` 或 `"2019-12-16"`。只知道假期时在年份旁加 `"season": "暑假"`，也可用 `note` 标注月份待定。相同完整日期自动合并展示，保留重复到访。
- 常驻单独写入 `residences`，每条填写 `date` 和 `city`。旅行每到访一城计一次，常驻只计入城市覆盖。首次到访、年度新增与累计数取自最早的实际记录。高德汇总数保存在 `amap`，独立于时间轴。
- 省市轮廓存放在 `assets/province-shapes.json` 和 `assets/city-shapes.json`，根据 [DataV.GeoAtlas 行政区数据存档](https://github.com/codemyhappy/geojson-of-china-full) 投影、简化绘制。省份完成率以该省地级行政区总数为分母，直辖市各计一城。

手动添加或导入的地点和备注仅保存在当前浏览器。请勿向公开仓库提交私人档案、精确行程、个人原图或分享码。

运行 `node --test tests/travel.test.mjs` 核对年份、城市、常驻与复访统计。新增公开记录后，同步更新测试里的预期值。

## 曲水流觞

[曲水流觞](https://wygng.github.io/#music) 与首页共用一个播放器，只播放 `assets/music/` 中随站发布的 MP3。自动播放受浏览器策略控制。新增曲目时，在 `music-library.js` 中填写文件名、曲名、歌单分类、风格或配器、四舍五入后的秒数和背景图名称。请先确认音频可公开分发。

歌单可按华语、英文、人声及器乐风格筛选，可按曲名、歌手、曲风搜索。搜索只筛选当前歌单显示的曲目，不改变播放队列。支持在曲目中用 `lyrics` 记录按时间递增的 `[秒数, 歌词]`，空行表示间奏。标注虚拟演唱和 AI 生成的曲目请参见[音源、署名与逐曲许可](assets/music/CREDITS.md)。

六首站内主题曲沿用本站旋律，另有《送别》（John P. Ordway，Dreaming of Home and Mother）和《D大调卡农》（Johann Pachelbel）的器乐改编。这八首为本站编配、合成和混音的器乐版本。钢琴使用 Alexander Holm 的 [Salamander Grand Piano](https://github.com/Tonejs/audio/tree/master/salamander)（[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)），采样经过移调、滤波、混音与混响处理。曲目内嵌署名。

下表录音只做响度调整和 MP3 重新编码，保留原有署名。录音来源为 [Free Music Archive 曲目镜像](https://github.com/ianloic/music-for-testing) 和 [FreePD 曲库镜像](https://github.com/0lhi/FreePD)，授权按各首原录音的内嵌声明核对。

| 曲名 | 录音作者 | 许可或作者声明 |
| --- | --- | --- |
| [Crazy Glue](https://freemusicarchive.org/music/Josh_Woodward/The_Wake_1790/JoshWoodward-TheWake-04-CrazyGlue_1790) | Josh Woodward | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| [It's Your Birthday!](https://freemusicarchive.org/music/The_Blank_Tapes/The_New_Birthday_Song_Contest/Its_Your_Birthday_1582) | The Blank Tapes | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| [Exotica](https://freemusicarchive.org/music/Juanitos/Exotica/juanitos_-_06_-_exotica) | Juanitos | [CC BY 2.0 France](https://creativecommons.org/licenses/by/2.0/fr/) |
| Funkeriffic | Kevin MacLeod | 2016 年 12 月献入公有领域 |
| Inventing Flight、Isolation Waltz、Soundtrack From the Starcourt Mall、Downtown Boogie | Bryan Teoh | 2020 年献入公有领域 |

运行 `node --test tests/music.test.mjs` 检查本地曲库、封面文件和播放顺序。

### 光影选 · 历史影集

以下历史照片来自 OpenStax 的 U.S. History、World History Volume 2 和 American Government，保留出版物中的图像文件。照片选自早期公共领域作品与美国联邦机构影像。各图上游来源如下，教材署名及许可见各链接所在版本的 LICENSE 与图注。本站中文解说另撰。

- [《月球上的足迹》](https://github.com/openstax/osbooks-american-government/blob/a2677245241954039c7ebc996e82a8f3b0b4376f/media/OSC_AmGov_15_03_NASAMoon.jpg)　1969 · NASA · 阿波罗 11 号
- [《两洋铁路会师》](https://github.com/openstax/osbooks-us-history/blob/c05b860a035ff59a2ca1fd44339ef86694e09b57/media/CNX_History_17_01_Railroad.jpg)　1869 · 安德鲁·拉塞尔
- [《长城之行》](https://github.com/openstax/osbooks-us-history/blob/c05b860a035ff59a2ca1fd44339ef86694e09b57/media/CNX_History_30_02_NixonWall.jpg)　1972 · 美国白宫摄影办公室
- [《另一半人怎样生活》](https://github.com/openstax/osbooks-us-history/blob/c05b860a035ff59a2ca1fd44339ef86694e09b57/media/CNX_History_21_01_Riis.jpg)　雅各布·里斯 · 纽约
- [《在优胜美地》](https://github.com/openstax/osbooks-us-history/blob/c05b860a035ff59a2ca1fd44339ef86694e09b57/media/CNX_History_21_04_Muir.jpg)　1903 · 安德伍德兄弟
- [《爱迪生与实验室》](https://github.com/openstax/osbooks-us-history/blob/c05b860a035ff59a2ca1fd44339ef86694e09b57/media/CNX_History_18_01_Edison.jpg)　托马斯·爱迪生 · 发明史
- [《汽车装配线》](https://github.com/openstax/osbooks-us-history/blob/c05b860a035ff59a2ca1fd44339ef86694e09b57/media/CNX_History_24_01_Assembly.jpg)　20 世纪初 · 福特汽车
- [《巴黎和会》](https://github.com/openstax/osbooks-us-history/blob/c05b860a035ff59a2ca1fd44339ef86694e09b57/media/CNX_History_23_04_BigFour.jpg)　1919 · 巴黎
- [《飞越大西洋》](https://github.com/openstax/osbooks-us-history/blob/c05b860a035ff59a2ca1fd44339ef86694e09b57/media/CNX_History_24_01_Lindbergh.jpg)　1927 · 查尔斯·林德伯格
- [《黑色风暴》](https://github.com/openstax/osbooks-us-history/blob/c05b860a035ff59a2ca1fd44339ef86694e09b57/media/CNX_History_25_03_DustBowl.jpg)　1935 · 美国大平原
- [《驶向诺曼底》](https://github.com/openstax/osbooks-us-history/blob/c05b860a035ff59a2ca1fd44339ef86694e09b57/media/CNX_History_27_03_DDay.jpg)　1944 · 盟军登陆行动
- [《雅尔塔会议》](https://github.com/openstax/osbooks-world-history/blob/c0dd82697bc2c7cd355c942e778f215762768c43/media/OSX_WorldHist_B13_05_Yalta.jpg)　1945 · 克里米亚
- [《柏林空运》](https://github.com/openstax/osbooks-world-history/blob/c0dd82697bc2c7cd355c942e778f215762768c43/media/OSX_WorldHist_B14_01_Airlift.jpg)　1948—1949 · 柏林
- [《白宫里的发射直播》](https://github.com/openstax/osbooks-us-history/blob/c05b860a035ff59a2ca1fd44339ef86694e09b57/media/CNX_History_29_01_Shepard.jpg)　1961 · 美国白宫

### 曲水流觞 · 新增录音

下面两首用于本站非商业欣赏，保留原始 MP3 文件及署名，不作剪辑和改编。下载来源同上方 FMA 镜像。

- [Rooftop](https://freemusicarchive.org/music/The_New_Valleys/Middle_of_Nowhere/04_Rooftop)，The New Valleys，[CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/)。
- [Whatever Comes My Way](https://freemusicarchive.org/music/Vienna_Ditto/Liar_Liar/Vienna_Ditto_-_Liar_Liar_-_03_Whatever_Comes_My_Way)，Vienna Ditto，[CC BY-NC-SA 3.0 US](https://creativecommons.org/licenses/by-nc-sa/3.0/us/)。

以下录音来自上方 FreePD 镜像，依据录音内嵌公有领域声明，统一响度并转码为 160 kbps MP3。

- Bryan Teoh，Lucky Break（萨克斯 Nicklas Waroff）、Gotta Keep On Movin’、And Just Like That、From Page to Practice，2020 年。
- Kevin MacLeod，Connecting Rainbows，2015 年。

## 山河足印

全站计数从新版首次访问日开始，未导入旧第三方计数。首页发送一个是否首次计数的标志，不携带账号凭据、日记、查询词或访客编号。独立的计数实例只保存开始日期、总访问量、浏览器估计数。清除浏览器数据或更换设备可能重复计入，禁用本地存储会影响估算。启用 GPC 或 DNT 时仅展示总数。本机访问和日录仍在浏览器本地计算。
