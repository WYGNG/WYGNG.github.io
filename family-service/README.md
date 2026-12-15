# 家庭小筑 · GitHub App 登录服务

GitHub Pages 上的三卷可直接试用，只在页面内存中保留草稿。正式版由一个 Cloudflare Worker 同源提供页面、登录回调和读写接口。GitHub 仅显示登录和授权页，随后回到选择的卷册。

## 首次部署

1. 在 Cloudflare Workers 中为自己的账号启用 workers.dev，确定服务地址，例如 `https://yugang-family.<个人子域>.workers.dev`。不要使用带路径的地址。
2. 在 GitHub 的 Settings → Developer settings → GitHub Apps 新建仅供自己安装的应用。主页填写服务地址，Callback URL 填写服务地址加 `/auth/callback`。关闭 Webhook。只申请 Contents 读写及默认的 Metadata 读取权限。安装时只选择 WYGNG-private。此服务限制本人 GitHub 数字账号 ID，私库协作者也不能用此服务登录。
3. 在本目录执行 `node build.mjs` 和 `node --test worker.test.mjs`。部署工具使用 Wrangler 4，先在自己的终端运行 `npx wrangler@4 login`。配置服务变量 ORIGIN（完整服务地址，无末尾斜杠）及 CLIENT_ID（GitHub App 的 Client ID），可在 wrangler.toml 末尾新增 [vars] 表写入这两个非密钥值。
4. 执行 `npx wrangler@4 deploy`。在 Worker 设置中以 Secret 形式分别写入 CLIENT_SECRET、SESSION_KEY 和 DATA_KEY。前者使用 GitHub App 客户端密钥，后两项各运行一次 `openssl rand -base64 32` 独立生成。不要写入前端、Git 仓库或聊天。将 DATA_KEY 离线备份，丢失将无法解密云端档案。仅启用该正式域名，不向不可信分支注入密钥。
5. 在服务地址打开页面，验证登录、写入测试记录、刷新读取、退出以及无权限访问。确认后把公开网站 family.js 中的 service 设为该 HTTPS 地址，保留 cloud 为 false，更新 family.html 引用版本并发布。Worker 部署时 build.mjs 仅对生成副本开启 cloud 模式。更新站点后重新构建部署 Worker。

## 数据边界

每卷只读写私有仓库 main 分支指定目录中的 archive.enc，不枚举仓库里的任意文件。内容使用 AES-GCM 加密，带有卷名校验。Git 历史保留旧密文。新设备登录后读取同一卷册。每卷序列化上限 6 MB，单张图片上限 2 MB。保存冲突时先复制草稿再刷新，避免覆盖其他设备的记录。

旧版住宅档案通过原站 family-legacy.html 和原档案密码恢复。旧备份、浏览器里的数据、私库中已有的散装图片及 Markdown 都不会自动导入。GitHub 用户令牌只存于服务加密的 HttpOnly 会话 Cookie，30 分钟过期。退出清除本站会话，不退出 GitHub 账号。
