# 家庭小筑 · GitHub App 登录服务

主页的「家庭小筑」直接进入正式登录流程，已有有效会话时直接打开书架。旧书签 family.html 保留试用功能，草稿只在当前页面内存中保留。正式版由一个 Cloudflare Worker 同源提供页面、登录回调和读写接口。GitHub 仅显示登录和授权页，随后回到选择的卷册。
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

每卷只读写私有仓库 main 分支指定目录中的 archive.enc，不枚举仓库里的任意文件。内容使用 AES-GCM 加密，带有卷名校验。Git 历史保留旧密文。新设备登录后读取同一卷册。每卷序列化上限 6 MB，单张图片上限 2 MB。保存冲突时先复制草稿再刷新，避免覆盖其他设备的记录。

旧版住宅档案通过原站 family-legacy.html 和原档案密码恢复。旧备份、浏览器里的数据、私库中已有的散装图片及 Markdown 都不会自动导入。GitHub 用户令牌只存于服务加密的 HttpOnly 会话 Cookie，30 分钟过期。退出清除本站会话，不退出 GitHub 账号。
