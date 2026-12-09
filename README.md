# 虎牙直播 PC 网站（jiang-huya-live-210）

高级网页设计 I 期末大作业。用原生 HTML / CSS / JavaScript 还原虎牙直播 PC 端的主要页面，后端用 Node.js 原生 `http` 模块 + `node:sqlite` 自己写接口，不依赖任何前端框架和 CDN 资源。

- 作者：蒋瑞龙
- 学号：24001010210
- 班级：24002
- 完成时间：2026-11

## 一、怎么跑起来

需要 Node.js 22.5 以上（项目用了内置的 `node:sqlite`，不用装任何 npm 依赖）。

```bash
# 1. 写入数据（会重建 server/data/huya.db；优先读 server/data/snapshot.json 里的虎牙真实快照）
npm run seed

# 2. 启动（同时起接口 3000 和静态服务 8090）
npm start
```

- 前台：http://127.0.0.1:8090/index.html
- 后台：http://127.0.0.1:8090/admin/index.html
- 接口：http://127.0.0.1:3000/api/rooms

演示账号：

| 角色 | 账号 | 密码 |
| --- | --- | --- |
| 管理员 | admin | admin123 |
| 普通用户 | jiang | 123456 |
| 普通用户 | guest | guest123 |

端口被占用时改 `server/.env` 里的 `API_PORT` / `WEB_PORT`（也可以直接用环境变量覆盖）。

### 关于 AI 推荐的 key

首页「AI 帮你想看什么」调的是 DeepSeek 的对话接口。key 不写进仓库，用环境变量传：

```bash
export DEEPSEEK_API_KEY=你的key      # Windows CMD: set DEEPSEEK_API_KEY=...
npm start
```

也可以复制 `server/.env.example` 为 `server/.env` 再填 key。Windows 资源管理器不方便新建以点开头的文件，改叫 **项目根目录下的 `server.env`** 一样生效（后端会依次尝试 `server/.env` → `server.env` → `.env`）。这三种文件名都已在 `.gitignore` 里忽略，不会把 key 提交上去。没有 key 时接口不会报错，会自动退回本地规则推荐，页面上的徽章会显示「本地规则推荐」；配好 key 后显示「DeepSeek 已就绪」，返回 `source: "llm"`。

## 二、技术栈

| 层 | 用了什么 | 说明 |
| --- | --- | --- |
| 页面 | 原生 HTML5 | 12 个页面（前台 8 + 后台 4），每页 `<head>` 里都写了完整学号姓名 |
| 样式 | 原生 CSS3 | 变量 + Grid + Flex，类名统一 `jiang_` 前缀（姓的拼音） |
| 脚本 | 原生 ES6+ | 经典 `<script>`，不用 module、不用构建工具 |
| 接口 | Node 原生 `http` | 自己写的路由 + 统一响应体 |
| 数据库 | `node:sqlite`（SQLite） | 8 张表，真实读写，不是假数据 |
| 图标 | 手写 SVG sprite | 40 个 symbol，另有 logo / 空状态插图 / 可选头像；封面与主播头像为虎牙真实快照（JPG） |
| 字体 | 系统字体栈 | 不引用任何外部字体 |

第三方运行时依赖：**0 个**。`package.json` 里没有 dependencies。

## 三、页面清单

| 文件 | 说明 | 主要功能 |
| --- | --- | --- |
| `index.html` | 首页 | 轮播、分类快捷条、4 个板块各 4 张直播卡、人气/粉丝双榜单、AI 推荐区 |
| `category.html` | 栏目首页 | 一级/二级分类切换、关键词搜索、最热/最新排序、分页 |
| `detail.html` | 内容页 | 按 URL 的 `?id=` 加载、播放器占位 + 飘屏弹幕、关注、节目单、聊天室（10 秒轮询）、同分类推荐 |
| `rank.html` | 排行榜 | 人气榜 / 粉丝榜切换，前三名领奖台 + 完整榜单表，`?type=` 同步 URL |
| `anchor.html` | 主播主页 | 按 `?id=` 加载主播资料、粉丝榜名次、名下全部直播间 |
| `login.html` | 登录 | Canvas 图形验证码、演示账号一键填充、`?redirect=` 回跳 |
| `register.html` | 注册 | 账号/密码校验、密码强度条、注册后自动登录 |
| `profile.html` | 我的 | 资料卡、改昵称与头像、我的关注、修改密码 |
| `admin/index.html` | 后台数据概览 | 4 张统计卡、14 天人气折线、分类占比环形、热门直播间柱状、最新弹幕表 |
| `admin/rooms.html` | 直播间管理 | 搜索 + 分页 + 新增/编辑/删除 |
| `admin/anchors.html` | 主播管理 | 搜索 + 分页 + 增删改，删除前校验名下直播间 |
| `admin/users.html` | 用户管理 | 搜索 + 分页 + 增删改，内置 admin 受保护 |

## 四、目录结构

```
huya-live-210/
├── index.html  category.html  detail.html  rank.html
├── login.html  register.html  profile.html
├── admin/                     后台四个页面
├── css/                       6 个样式文件：base / home / list / detail / user / admin
├── js/                        15 个脚本：config / utils / api / layout / 各页面脚本
├── img/
│   ├── cover/                 25 张直播间封面（JPG，抓自虎牙公开列表接口）
│   ├── avatar/                25 张主播头像（JPG）+ 可选头像 / 占位头像（SVG）
│   ├── banner/                4 张轮播图（JPG，取自对应直播间画面）
│   ├── icon/                  sprite.svg（40 个图标）+ empty.svg
│   ├── logo.svg  favicon.svg
├── server/
│   ├── index.js               入口：API 3000 + 静态 8090
│   ├── db.js                  建库建表
│   ├── seed.js                数据装载（优先读 snapshot.json 真实快照）
│   ├── lib/                   router / auth / reply
│   ├── routes/                auth / categories / rooms / rank / admin / ai
│   ├── tools/                 抓取 / 生成 / 导出脚本（fetch_huya.py、build-report-three.py 等）
│   └── data/huya.db           数据库文件（git 忽略）
└── docs/                      设计文档、开发记录、提示词记录、截图
```

## 五、接口一览

统一响应格式，HTTP 200 时业务码在 `code` 里：

```json
{ "code": 0, "message": "ok", "data": {} }
```

错误码：`4001` 参数错误、`4010` 未登录、`4030` 无权限、`4040` 不存在、`4090` 冲突、`5000` 服务器错误。

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/categories` | 分类树（一级 + children + 直播间数） |
| GET | `/api/rooms` | 直播间列表，支持 `category` / `keyword` / `sort` / `page` / `size` |
| GET | `/api/rooms/:id` | 直播间详情（含主播、节目单、弹幕、推荐、是否关注） |
| GET | `/api/rooms/:id/danmaku` | 弹幕列表（轮询用） |
| POST | `/api/rooms/:id/danmaku` | 发弹幕（需登录） |
| POST | `/api/rooms/:id/follow` | 关注 / 取消关注（切换） |
| GET | `/api/follows` | 我的关注（需登录） |
| GET | `/api/rank` | 排行，`type=viewers` 或 `anchors` |
| POST | `/api/auth/register` | 注册 |
| POST | `/api/auth/login` | 登录，返回 token |
| GET | `/api/auth/me` | 当前用户（需登录） |
| PUT | `/api/auth/profile` | 改昵称 / 头像 |
| POST | `/api/auth/password` | 改密码 |
| GET | `/api/ai/status` | AI 是否就绪 |
| POST | `/api/ai/recommend` | 让 AI 挑 3 个直播间 |
| GET | `/api/admin/stats/overview` | 后台统计与图表数据 |
| GET/POST/PUT/DELETE | `/api/admin/rooms[/:id]` | 直播间增删改查（管理员） |
| GET/POST/PUT/DELETE | `/api/admin/anchors[/:id]` | 主播增删改查（管理员） |
| GET/POST/PUT/DELETE | `/api/admin/users[/:id]` | 用户增删改查（管理员） |

详细参数和返回示例见 [`docs/接口文档.md`](docs/接口文档.md)。

## 六、数据库

8 张表：`users`、`categories`（自关联两级）、`anchors`、`rooms`、`schedules`、`danmaku`、`follows`、`stats_daily`。

种子数据：17 个分类、25 位主播、25 个直播间、75 条节目单、200 条弹幕、5 条关注、14 天统计，合计 364 行。

数据与素材来源：房间标题、主播名、分类、人气、封面、头像都由 `server/tools/fetch_huya.py` 从虎牙公开直播列表接口抓一份快照（2026-12-09），
存到 `server/data/snapshot.json` 与 `img/`，`npm run seed` 再按快照建库，所以页面上的列表、详情、榜单、后台表格都是同一批真实数据。
弹幕文本为本地预置（昵称与房间来自快照），统计表 `stats_daily` 由脚本按各房间人气生成 14 天趋势。

表结构说明见 [`docs/数据库设计.md`](docs/数据库设计.md)。

## 七、评分项自查

| 评分项 | 对应实现 |
| --- | --- |
| 网站总体设计 | 还原虎牙 PC 端：白底头部 + 橙色主色 + 两列板块布局 |
| 目录结构 | 页面在根、样式 css/、脚本 js/、素材 img/、后端 server/、文档 docs/ |
| 规范与命名 | 类名 `jiang_` 前缀（姓的拼音），文件全小写短横线或下划线，无中文文件名 |
| 页面相似度 | 头部、页脚、右侧悬浮条、卡片结构全站统一，由 `js/layout.js` 一处生成 |
| 风格美观 | 统一设计变量（主色 #ff6a00）、圆角与阴影规范、hover 与过渡一致 |
| 静态资源与图标 | 全部资源本地化：40 个 sprite 图标 + logo + favicon + 空状态图（SVG）；封面 / 主播头像 / 轮播图用抓取到的 JPG，无一个 CDN 外链 |
| 列表与详情 | `category.html` 列表（筛选/搜索/排序/分页）→ `detail.html?id=` 详情，详情内容多于列表 |
| JS 效果 | 轮播、mega 下拉、骨架屏、搜索排序分页、Canvas 验证码、数字滚动、滚动渐显、回到顶部 |
| 动画 | 飘屏弹幕移动、卡片 hover 上浮、图表描边生长 / 柱状升起、toast 滑入、骨架屏微光 |
| 数据与接口 | SQLite 真库、29 个接口、RESTful、统一 `{code,message,data}` |
| 登录注册 | scrypt 加盐存储、HMAC token、图形验证码、注册后自动登录 |
| 后台管理 | 3 个实体增删改查 + 搜索 + 分页，未登录整页拦截 |
| 图表 | 手写 SVG 折线 / 环形 / 柱状，数据全部来自 `/api/admin/stats/overview` |
| LLM 调用 | 真调 DeepSeek，返回 JSON 推荐理由，失败自动降级到本地规则 |
| 开发过程记录 | [`docs/devlog.md`](docs/devlog.md) |
| 提示词记录 | [`docs/24001010210-蒋瑞龙-prompt.md`](docs/24001010210-蒋瑞龙-prompt.md)（18 条：14 条开发 + 4 条站点内调用）+ `docs/prompts/ai-calls.log` |
| 项目发布 | Gitee 公开仓库：https://gitee.com/jiang-ruilong/jiang-huya-live-210（主）<br>GitHub 镜像：https://github.com/yaotao095-jpg/jiang-huya-live-210 |

## 八、已知限制

- 播放器是占位图 + 伪进度条，没有真实视频流（没有直播源，也不允许外链）。
- 直播内容为快照：房间与主播信息是 2026-12-09 的快照，不是实时刷新；播放器没有视频流。
- 弹幕文本为本地预置（昵称、房间来自快照），聊天区每 10 秒轮询一次数据库。
- 截图目录 `docs/screenshots/` 里的图片用于文档和报告，不参与页面渲染。

## 九、版本记录

- v0.1 目录与素材生成脚本
- v0.2 数据库与接口
- v0.3 前台页面与交互
- v0.4 后台管理与图表
- v0.5 文档、截图与发布
- v0.6 数据与素材换成虎牙公开接口的真实快照（25 直播间 / 25 主播 / 364 行）
