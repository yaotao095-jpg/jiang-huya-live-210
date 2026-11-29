# agents.md — 本项目的协作与编码约定

> 这份文件写给"下一个接手这个仓库的人或 AI 助手"：项目怎么跑、代码怎么写、哪些红线不能碰。
> 也写给评阅老师：所有约定都能在代码里对上，不是空话。

- 项目：虎牙直播 PC 网站（模仿虎牙直播官网的信息架构与视觉语言）
- 作者：蒋瑞龙　学号：24001010210　班级：24002
- 课程：高级网页设计 I（课程号 52001CC0DM）三级项目
- 仓库：https://gitee.com/jiang-ruilong/jiang-huya-live-210

---

## 1. 一分钟跑起来

```bash
# 1) 首次安装（无第三方依赖，只为写入 engines 提示）
npm install --no-audit --no-fund   # 可跳过

# 2) 建库 + 灌入演示数据（会删除旧库重建）
node server/seed.js --force

# 3) 启动：API 服务 3000，静态站点 8090
node server/index.js

# 4) 打开
#    前台 http://127.0.0.1:8090/index.html
#    后台 http://127.0.0.1:8090/admin/index.html   （admin / admin123）
```

- 需要 Node ≥ 22.5（用到内置 `node:sqlite` 的 `DatabaseSync`，**不装任何 npm 依赖**）。
- 本机 8080 常被 Java/Tomcat 占用，所以静态服务默认用 **8090**，可用 `WEB_PORT` 覆盖。

---

## 2. 目录约定

```
huya-live-210/
├── index.html  category.html  detail.html  rank.html  anchor.html
├── login.html  register.html  profile.html          ← 前台 8 个页面（首页/列表/详情/排行榜/主播主页/登录/注册/我的）
├── admin/                                            ← 后台 4 个页面（仪表盘 + 3 个实体管理）
│   ├── index.html  rooms.html  anchors.html  users.html
├── css/      base.css home.css list.css detail.css user.css admin.css
├── js/       config.js utils.js api.js layout.js
│             home.js category.js detail.js rank.js auth.js profile.js
│             admin.js admin-dashboard.js admin-rooms.js admin-anchors.js admin-users.js
├── img/      cover/ avatar/ banner/ icon/ iconfont/   ← 全部本地 SVG，无任何 CDN
├── server/   index.js db.js seed.js lib/ routes/ tools/ data/
├── docs/     报告、文档、截图、提示词记录
└── agents.md  README.md
```

红线（指导书写死的）：

- **不许出现中文目录名、中文文件名**；首页必须叫 `index.html`。
- **图片/CSS/JS/字体必须是本地资源**，一个 CDN 链接都不许有（`grep -rn "https\?://" *.html css js` 只应命中接口地址与文档链接）。
- 不用 Bootstrap / jQuery / Vue / React / Tailwind / 任何 UI 组件库与 CSS 框架；不写表格布局。

---

## 3. 命名约定（评分项 3 的一半分在这里）

| 对象 | 规则 | 例子 |
| --- | --- | --- |
| CSS 类 / id | 一律 `jiang_` 开头（姓的拼音） | `jiang_header`、`jiang_room-card`、`jiang_admin-side` |
| JS 全局对象 | 语义化 + 模块名 | `JiangApi`、`JiangUtil`、`JiangAuth`、`JiangLayout`、`JiangAdmin` |
| JS 函数/变量 | 小驼峰、动词开头、不缩写 | `renderRoomCard`、`loadCategoryRooms`、`startDanmaku` |
| 数据库表 | 小写复数、拼音前缀 | `jiang_users`…（见第 5 节，实际用 `users/rooms/...` + `jiang_` 索引前缀） |
| 接口路径 | 复数资源名 + 名词化子资源 | `/api/rooms/:id/danmaku` |
| 提交信息 | `模块：做了什么`，中文一句话说清 | `后台管理：直播间增删改查与搜索分页` |

每个文件头部必须有注释块（文件名 / 作用 / 项目 / 作者 / 学号 / 班级 / 日期）；每个页面 `<title>` 里带 **24001010210 蒋瑞龙**。

---

## 4. 接口约定

统一响应体，HTTP 状态码与业务码分离：

```json
{ "code": 0, "message": "ok", "data": { } }
{ "code": 4010, "message": "未登录或登录已过期，请重新登录", "data": null }
```

- 业务码：`0` 成功；`4001` 参数错误；`4010` 未登录；`4030` 无权限；`4040` 不存在；`4090` 冲突；`5000` 服务器错误。
- 前端只认 `code`：`code !== 0` 一律走 `JiangApi` 的统一错误分支，4010 自动清登录态并跳登录页。
- 只允许 `GET / POST / PUT / DELETE`，路径名词化，**列表接口必须支持 `page` / `size` / `keyword`**。

---

## 5. 数据库约定

- 引擎 SQLite（`node:sqlite`），文件 `server/data/huya.db`；**表结构只改 `server/db.js` 的 `SCHEMA`**，再 `node server/seed.js --force` 重建。
- 8 张表：`users` `categories` `anchors` `rooms` `schedules` `danmaku` `follows` `stats_daily`。
- 外键必须声明：`rooms.category_id → categories.id`、`rooms.anchor_id → anchors.id`、`danmaku.room_id → rooms.id`、`follows.user_id/room_id`；删除父记录时的行为写清楚（`ON DELETE SET NULL` / `CASCADE`）。
- 时间统一存 `TEXT` 的 `YYYY-MM-DD HH:MM:SS`（SQLite 惯例），前端只做展示格式化。
- 密码只存 `scrypt` 派生值 + 随机盐（`server/lib/auth.js`），**任何接口都不返回 password_hash / salt**。

---

## 6. 前端写法

- 原生 HTML + CSS + ES6+，**经典 `<script>` 而非 module**，加载顺序固定：
  `config.js → utils.js → api.js → layout.js → 页面脚本`；后台页再加 `admin.js → admin-xxx.js`。
- 页面统一两个挂载点：`#jiang-header-mount`、`#jiang-footer-mount`，由 `JiangLayout.mount({active})` 注入头部/页脚，新页面照抄即可。
- 所有接口调用集中在 `js/api.js`，**页面脚本里不许直接写 `fetch`**。
- 用户输入必须 `escapeHtml` 后再进模板字符串；列表先渲染骨架屏再替换真实数据。

---

## 7. 提交与发布

- 分支 `master`，提交信息用第 3 节的格式；不提交 `server/data/*.db*`、`node_modules`、任何密钥文件（`.env` / `server.env` 已在 `.gitignore`）。
- 演示用的 DeepSeek Key 走环境变量或 `server.env`（忽略入库），代码里只读 `process.env.DEEPSEEK_API_KEY`。

---

## 8. 给 AI 助手的额外约束

1. 改样式前先 `grep` 对应的类名在 CSS 里是否存在——本项目出现过多次"JS 输出的类名 CSS 里没有"导致的错版。
2. 新增页面必须同时更新：`JiangLayout` 的导航高亮 key、`README.md` 的页面清单、本文件的目录树。
3. 任何"看起来是数据错"的问题，先用 `curl` 打接口看原始 JSON，再判断是前端渲染还是接口问题。
4. 不许为了"好看"引入第三方库或网络字体。
