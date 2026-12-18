# 家庭空间 · GitHub App 登录服务

主页的「家庭空间」直接进入正式登录流程，已有有效会话时直接打开书架。旧书签 family.html 保留试用功能，草稿只在当前页面内存中保留。正式版由一个 Cloudflare Worker 同源提供页面、登录回调和读写接口。GitHub 仅显示登录和授权页，随后回到选择的卷册。
端点已按 yugang.workers.dev 预填。使用 Node.js 24，在解压后的 family-service 目录中，Windows 双击 start.cmd，macOS 或 Linux 在终端执行 `node start.mjs`。按提示完成授权、安装和备份。若已有加密数据，务必先恢复原配置。仅检查本机构建可执行 `node start.mjs --check`。下方手动流程供其他子域名使用。


## 浏览器部署（推荐）

1. 在 Cloudflare Workers & Pages 创建 Worker，选择导入现有 GitHub 仓库。仅向 Cloudflare 授权 WYGNG.github.io，选择 master，项目名 yugang-family，根目录使用仓库根目录。保持默认部署命令 `npx wrangler deploy`，无需额外构建命令。关闭非生产分支构建。根目录 wrangler.toml 会构建页面并绑定 SQLite Durable Object。
2. 部署后打开 https://yugang-family.yugang.workers.dev/ ，用 WYGNG 账号确认创建 GitHub App。在返回页安装时仅授权 WYGNG-private。若安装中断，访问 /setup 继续。GitHub App 与 Cloudflare 构建集成的授权范围不同。
3. 登录、保存测试条目、刷新读取并退出。验证后再接入公开站入口。仅向可信维护者开放 master 写入权限，发布到此 Worker 的代码能够访问配置。

浏览器版在首次注册时验证 GitHub 返回的应用所有者数字 ID。只在 Cloudflare Durable Object 持久保存应用凭据和两把独立生成的随机密钥。没有本地密钥副本，删除对象或丢失密钥会导致旧档案无法解密。请勿删除或重建该绑定，勿与本机部署方式混用。未建立独立备份前建议只存测试数据。

## 本机部署（另选其一）

在自己的电脑上安装 Node.js 24 和 Git。先[注册 Cloudflare](https://dash.cloudflare.com/sign-up)，在 Workers & Pages 开通免费的 workers.dev 子域名。无需购买域名。下文以 `example.workers.dev` 为例，实际操作时将 `example` 换成自己的前缀。

在终端运行以下命令。已有本地仓库时可直接进入最新 master 下的 family-service 目录。

```sh
git clone https://github.com/WYGNG/WYGNG.github.io.git
cd WYGNG.github.io/family-service
npx --yes wrangler@4.173.1 login
node setup.mjs example
```

1. 在同一台电脑上打开终端显示的临时链接，十分钟内用 WYGNG 账号确认创建私人 GitHub App。向导自动填写回调地址，仅申请 Contents 读写和默认的 Metadata 读取权限。
2. 在返回页点「安装到指定私库」，选择 Only select repositories，仅勾选 WYGNG-private。可在 GitHub 应用设置里删除自动生成且未使用的应用私钥，本服务仅用客户端密钥。
3. 将用户主目录中的 `.yugang-family/secrets.json` 放进加密离线备份。它包含客户端密钥和两个独立的随机密钥。不要发送到聊天、上传到仓库或放在网站目录。丢失 DATA_KEY 将无法解密已有档案。已有服务时请恢复原配置，切勿从另一台电脑重新生成密钥覆盖原服务。
4. 核实 Wrangler 当前账号和子域名一致，首次部署前确认该账号没有其他同名 yugang-family Worker。运行以下命令，部署时会自动构建网站并将配置写为 Worker Secrets。

```sh
node --test setup.test.mjs worker.test.mjs
node setup.mjs --deploy
```

在 `https://yugang-family.example.workers.dev` 验证登录、保存测试记录、刷新读取和退出。确认后将公开站 family.js 的 service 设为实际 HTTPS 地址，不加末尾斜杠，保留 cloud 为 false，更新 family.html 脚本引用版本并发布。只向正式服务提供密钥。后续更新在原电脑拉取最新代码后重复测试和部署命令即可。

GitHub 登录限本人数字账号 ID，私库协作者也不能登录。登录满 30 分钟自动锁定，提前两分钟提醒保存。锁定会清除页面里的未保存内容。

## 数据边界

「两心记」仅在正式服务登录后显示。纪念日、生日和图片与日记一起保存在加密卷册中，按北京时间的公历日期计算天数。初次导入复用现有接收公钥，传输密文按卷名认证。首次保存日记后转为常规加密卷册。

「两心记」的鼠兔小剧场在卷册解密后加载，默认播放「月下求婚」，可切换至「鼠兔过招」。动画素材和通用台词随网站发布，求婚时的称呼仅在浏览器里读取右侧生日卡的标题，不写入静态文件或链接。修改分镜和台词时编辑 `couple-proposal.js`，共用的画笔和服饰在 `couple-art.js`。

普通卷册只读写私有仓库 main 分支指定目录中的 archive.enc，不枚举仓库里的任意文件。内容使用 AES-GCM 加密，带有卷名校验。Git 历史保留旧密文。新设备登录后读取同一卷册。每卷序列化上限 6 MB，单张图片上限 2 MB。保存冲突时先复制草稿再刷新，避免覆盖其他设备的记录。

旧版住宅档案通过原站 family-legacy.html 和原档案密码恢复。旧备份、浏览器里的数据、私库中已有的散装图片及 Markdown 都不会自动导入。GitHub 用户令牌只存于服务加密的 HttpOnly 会话 Cookie，30 分钟过期。退出清除本站会话，不退出 GitHub 账号。

## 互动住宅

仅登录后的家庭服务从 `/api/rooms` 读取私库 `home/rooms.enc`。该文件与原始图纸档案分开加密，初次导入复用接收公钥，以 `rooms` 作为认证信息。公开代码只包含通用的 SVG 绘制逻辑。不要把真实户型、图纸截图或任何解密材料加入公开仓库。

保存时只发送选中区域的编号、原始版本 SHA、布置说明、尺寸、两项金额与进度。金额用分存储，空值与零分开处理。服务端只更新这五项，保留原始几何和其他区域的数据。版本冲突时不覆盖，浏览器保留本次草稿。退出或会话到期后清除互动图和编辑器。

## 流年相簿

「人生如梦」与长卷都通过 GitHub 登录进入家庭空间，选择「流年相簿」可按公开十卷的年份框定范围。登录后在 `family.html#albums` 按年份、分类、专题、关键词或有无照片查找。离开相簿、退出或登录到期会清除页面中的内容，草稿不会保存在浏览器存储里。

`/api/albums` 读写独立的加密目录。导入时沿用家庭服务公钥和 `albums` 附加认证数据。后续修改按文件 SHA 校验版本，只允许更新标题、日期、分类、标签和回忆。支持年、年月或完整日期。改名保留原文件夹名，主题引用和照片通过稳定编号关联。请勿将导入原件、实际目录或真实预览图提交至公开仓库。

打开单册后才请求 `/api/albums/{id}/photos`。照片按册独立加密，附加认证数据包含该册编号。选取 JPEG、PNG 或 WebP 后，浏览器将其绘制为长边不超过 1600 像素的 JPEG 副本，点击「保存照片」才上传。单册最多 12 张，编码后请求体上限为 6 MiB。另行保留原图。移除照片只修改当前版本，私库 Git 历史会保留旧密文。

## 家庭提醒

登录后从书架或 `family.html#reminders` 进入。只读接口 `/api/reminders` 读取私库加密的 `reminders/archive.enc` 和 `couple/archive.enc`，只返回家人称谓、姓名、日期、历法和事件类型。家人生辰记录使用 `kind: "birthday"`、`relation`、`title`、`calendar` 和 `day`。农历日期按原始农历年月日保存，格式为 `YYYY-MM-DD`。只在登录后的页面内提醒，不发送推送，不写入公开的万年历或浏览器存储。

两心记与家庭提醒共用 `family-calendar.js`。旧版固定记录中，左侧生日和两个纪念日按公历，右侧生日按农历。按北京时间换日，农历生日过非闰月，三十遇小月取最后一日。公历二月二十九日遇平年取二月末。母亲节为五月第二个星期日，父亲节为六月第三个星期日，七夕为农历七月初七。

`lunar-years.js` 使用 [lunar-javascript 1.7.9](https://github.com/6tail/lunar-javascript) 计算 1900 至 2100 农历年各月长度。基准日是公历 1900 年 1 月 31 日。按 `LunarYear.fromYear(y).getMonthsInYear()` 的顺序记录，29 天为 S，30 天为 L，闰月改用小写。网站运行时无需访问第三方历法服务。在仓库根目录运行 `node --test tests/*.test.mjs family-service/*.test.mjs` 检查日期逻辑和登录权限。

## 回家

登录后点击书架上的「回家」，或从 `/auth/login?book=homecoming` 进入。`GET /api/homecoming` 校验登录会话和私库状态，从私有仓库读取 `home/journey.enc`。兼容导入公钥加密的初始档案和后续保存的密文，均使用独立的 `homecoming` 附加认证数据。退出、会话到期或离开该页时清空地点和预览。

可选的高德分享短链单独保存在私库的 `home/route-shares.enc`，通过导入公钥加密，附加认证数据为 `route-shares`。登录后打开「回家」时，服务端只为尚未保存坐标的地点解析分享链接。请求仅发往指定的高德域名，不附带地址、门牌或登录凭据。若分享过期或解析失败，仍可按原有地名查询。

只有点击「加密保存」才会调用 `PUT /api/homecoming/points`。服务端验证会话、私库状态和文件 SHA，仅允许更新指定地点的 GCJ-02 经纬度或用 `null` 清除坐标，保留原有地名和室号。更新后用 AES-GCM 加密写回私库，版本冲突时返回 409。

保密页不加载第三方脚本。点击地图时，仅向独立来源的 `route-preview.html` 发送所选路段的城市、地名和已有坐标，或铁路站码。`unit` 只作页内展示。预览页和保密页相互校验消息来源，地址不进入预览页网址。高德和铁路链接在新窗口打开。

### 高德驾车授权

内嵌地图从 `wygng.github.io` 加载。高德 JS API 驾车查询不可用时，已定位的行程仍能查看地图、缩放到各地和播放行程示意。展开「为什么显示行程示意？」可查看原因。网页导航独立可用。

可选的服务端驾车查询使用高德开放平台的「Web 服务」Key。在 Cloudflare 的 `yugang-family` Worker 的「设置 → 变量和机密」里添加类型为 Secret 的 `AMAP_WEB_SERVICE_KEY` 即可。不要把值写进仓库或发到聊天中。此配置与浏览器的 JS API Key 和配套安全密钥分别管理。

配置后，登录并点击「高德路线」时，家庭页通过同源 `POST /api/homecoming/drive` 提交两端坐标。服务端检查登录、来源和仓库私有状态，只向高德发送坐标和规划参数，不转发地名、室号或登录凭据。只返回路线几何、里程、用时和指引，或有限的错误类别。地图脚本拿不到服务端 Key。请求失败时继续尝试 JS API 驾车规划。

## OneDrive 个人相册

云端相册沿用家庭服务的 GitHub 本人会话和私库检查，依赖根目录 wrangler.toml 中的 FamilyVault。单独部署 worker.mjs 没有该存储绑定时，原有相册仍能使用，云端功能会提示不可用。

### 首次接入

先由有权注册应用的 Microsoft Entra 目录账号在可信的管理环境中完成 Azure CLI 登录。个人 OneDrive 登录与注册应用是两次不同的授权。拥有个人网盘并不保证有可用的 Entra 目录。无需为此创建付费资源。

在公开网站仓库根目录执行以下命令，参数为已有私库的本地路径。

```sh
node family-service/prepare-onedrive.mjs ../WYGNG-private
```

脚本新建一个仅接受个人 Microsoft 账号的 Web 应用，回调固定为 `https://yugang-family.yugang.workers.dev/auth/onedrive/callback`。它只申请 Microsoft Graph 委托权限 Files.Read。应用密码只在进程内用于加密，转交使用私库现有的 home/import.pub 和独立的 onedrive-app-v1 认证数据。核对私库仍为 private 后，仅将生成的 albums/onedrive.enc 提交到该私库 main 分支。不要将配置文件放进公开仓库。管理操作完成后退出 Azure CLI。应用密码按两年配置，过期前可在原命令末尾追加原应用对象 ID 生成新的加密配置，验证后再移除微软端旧凭据。

在「家庭空间 → 流年相簿」通过 GitHub 登录，点「连接 OneDrive」。网站请求 Files.Read 和 offline_access 以只读访问和续期。微软的授权范围覆盖个人网盘，家庭服务在选择目录前仅向网页返回目录项，绑定后只允许从该目录逐层访问，不跟随共享快捷方式。请在授权后打开相册总目录并选「使用此目录」。

### 查看与断开

进入相簿先展示首层目录，按年份或路径关键词搜索，每页 12 个。自动关联要求唯一同名，或完整日期和去除日期前缀后的标题均一致。仅日期相同、日期缺失或同名有歧义时，可在单册中临时选择目录。清点和手动关联不写入网盘、私库或浏览器存储。

「清点全部」按需遍历下级目录。服务按扩展名统计，每次最多合并八页 Graph 元数据，仅返回子目录、数量和加密翻页凭证。支持按是否有视频、照片筛选。打开相册后每页最多显示 24 项，仅在接近视口时读取缩略图，最多同时读取四张。预览照片使用同源 POST 和临时对象网址。视频点开才按浏览器请求分段读取。网页不执行后台批量下载或定时同步。能否直接播放视频、解码原图取决于浏览器和文件格式。旧的加密照片仍可独立保存。

访问令牌、续期令牌和绑定目录只以密文保存在家庭服务的 Durable Object。临时媒体引用与 GitHub 会话和本次绑定关联，照片、视频经同源服务按需读取，不把微软下载链接传给网页。切到后台时遮住相簿并暂停视频，回到前台时验证会话。离开相簿会撤销预览对象网址。退出本站时清空本页，支持 BroadcastChannel 的同源标签页一并锁定。家庭服务与微软都会处理请求和媒体数据，不提供端到端加密。选择「管理 → 断开连接」会清除服务端的授权和目录。可另行在微软账号中撤销应用许可。

## 家庭空间与个人记录

「我的人生天数」进入家庭空间。仅登录本人可请求 `GET /api/days`，从加密纪念日读取本人的公历生日，仅返回已过天数与距下次北京时间零点的毫秒数。公开天数计算器独立运行。

在「个人记录」点击「连接飞书」。首次使用，按飞书提示确认创建个人应用，然后返回本站确认只读授权。无需把飞书凭据写进网页或复制现有 CLI 的登录信息。每次打开、进入子目录或刷新都会从飞书读取当前层标题，点标题去飞书阅读。更改原文无需重新发布网站。

- `POST /api/feishu` 复用本人 GitHub 登录、私库可见性和同源校验。应用登记和设备授权流程参照 [飞书官方 CLI](https://github.com/larksuite/cli/tree/main/internal/auth)，申请 `wiki:space:retrieve`、`wiki:node:retrieve` 和 `offline_access`，没有内容读取和写入接口。
- 飞书授权可列出可见知识库。服务仅在首次绑定时查找唯一的 Life 知识库，固定其空间编号，此后只在该空间分页列出目录。子目录必须使用服务签发的加密引用。跳过外部快捷方式。更名不影响已绑定的编号。
- FamilyVault 中的应用配置、授权和绑定编号单独加密。服务不保存标题、原文网址、正文、表格或图片。授权过期时按需续期，飞书要求重新授权时在界面重新连接。断开会清除本站的配置与令牌，彻底撤销授权请同时在飞书中移除相应应用权限。
- 相簿使用 `life-stages.js` 提供的年份区间。交接年允许同时出现在两卷中，同日多册原样保留。照片仍按原有 OneDrive 目录匹配或加密分册读取，不将飞书日程与照片自动合并。
