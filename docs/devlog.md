# 开发过程记录

记录整个大作业从想法到上线的过程，包括踩过的坑和当时怎么解决的。日期是实际动手的时间。

## 一、选题与规划（11 月 24 日 – 11 月 25 日）

1. 先把老师发的《高级网页设计 I 大作业》和《考试大纲》读了一遍，把 20 个评分项抄成清单，贴在记事本最上面：页面 ≥8、前后端分离、真实数据库、接口约 5 个、≥6 个 JS 效果、≥3 处动画、≥3 处自定义图标、后台 3 实体增删改查 + 搜索 + 分页 + 未登录拦截、图表要接口真实数据、LLM 要真调、只用本地资源、不许框架。
2. 选题定虎牙直播：一是四级项目 `210_project2` 已经做过虎牙题材，风格能延续；二是直播站天然有列表、详情、排行榜、后台、图表这些元素，评分项好覆盖。
3. 页面规划 11 个：首页、栏目页、内容页、排行榜、登录、注册、我的，加后台的数据概览、直播间、主播、用户。

## 二、搭骨架（11 月 25 日）

1. 装环境：本机 Node 24，自带 `node:sqlite`，直接省掉 `better-sqlite3` 的编译和依赖；`package.json` 里 dependencies 是空的。
2. 先定命名规范：CSS 类名统一 `jiang_` 开头（姓的拼音），页面元素 id 也统一 `jiang` 前缀，防止和别人的作业撞选择器。
3. 目录先建好：`css/ js/ img/ server/ docs/`，避免后面文件名乱飞。

## 三、后端（11 月 25 日 – 11 月 26 日）

1. **数据库**：`server/db.js` 写了 8 张表，全部 `IF NOT EXISTS`，重复执行安全。分类用 `parent_id` 自关联做两级，省掉一张关联表。
2. **路由**：没用 Express，自己写了 30 行的 `server/lib/router.js`，把 `/api/rooms/:id` 编译成正则取参数，实现 `req/res` 的极简封装。目的是"前后端分离 + 自己写接口"这一点能站得住。
3. **统一响应**：`server/lib/reply.js` 定死 `{code,message,data}` 和 6 个错误码，所有接口只调用 `ok()` / `fail()`，前端 `js/api.js` 也按这个格式统一处理。
4. **登录**：`crypto.scryptSync` 加盐哈希，比对用 `timingSafeEqual`；token 自己签（base64url 载荷 + HMAC-SHA256，7 天有效），不引 JWT 库。
5. **种子数据**：`server/seed.js` 建 8 张表，写入 17 个分类、25 个直播间、25 位主播、75 条节目单、200 条弹幕、14 天统计（合计 364 行），`npm run seed --force` 一键重建；有 `server/data/snapshot.json` 时优先用里面的真实快照。

### 踩坑：8080 端口被 Java 占着

`npm start` 直接崩：`Error: listen EADDRINUSE: address already in use :::8080`。
查了一下是本机 `D:\java17\bin\java.exe`（另一个课的 Tomcat）在占 8080，不能杀。
处理：静态服务默认端口改成 **8090**，接口留 3000；两个 server 都加了 `on('error')`，端口被占时打印「改 API_PORT / WEB_PORT」而不是甩一坨堆栈。

## 四、前端（11 月 26 日）

1. **公共层**：`config.js`（接口地址、学号姓名、分页大小）、`utils.js`（格式化、toast、卡片模板、分页、数字滚动、滚动渐显）、`api.js`（fetch 封装 + 登录态 + 4010 统一处理）、`layout.js`（头部、分类 mega 下拉、右侧悬浮条、页脚，一处生成全站复用）。
2. **素材**：第一版没有现成图片，用 `server/tools/gen-assets.js` 生成了 SVG 封面 / 头像 / banner、logo、favicon，`gen-user-avatars.js` 再出 6 个抽象头像给个人中心挑；图标是手写 sprite（40 个 symbol），通过 `<use href="#jiang-i-xxx">` 引用。后来（v0.6）改成 `server/tools/fetch_huya.py` 抓虎牙公开列表接口的真实封面与头像（25 张封面 JPG、25 张头像 JPG、4 张轮播图），SVG 封面与轮播图随之删除，只保留作为可选头像的 SVG。
3. **页面**：7 个前台页 + 4 个后台页，每页 `<head>` 里写完整「学号 + 姓名」，每个文件顶部有中文注释说明作用。
4. **JS 效果凑够 8 个**：轮播、分类 mega 下拉、列表筛选/搜索/排序/分页、Canvas 验证码、数字滚动、骨架屏、滚动渐显、回到顶部。
5. **动画凑够 5 处**：飘屏弹幕横向移动、卡片 hover 上浮、折线描边生长、柱状 scaleY 升起、toast 滑入。
6. **后台图表**：手写 SVG，折线用 Catmull-Rom 转贝塞尔做平滑，环形用 `stroke-dasharray` 拼段，柱状用 `<rect>` + CSS 动画；三张图都吃 `/api/admin/stats/overview` 的真实数据。

### 踩坑 1：CSS 写的类名和 JS 输出的对不上

现象很统一——**图片按原尺寸铺满整页、图表圆心是一坨黑、统计卡没有样式**。
原因：写 CSS 的时候按"想象的结构"命名（`.jiang_stat-card-label`、`.jiang_podium-card`），写 JS 的时候又顺手用了另一套（`.jiang_stat-label`、`.jiang_podium-item`），两边谁也不报错，只是样式不生效。
处理：截图逐个页面比对，把差异的记下来，统一以 **JS 实际输出为准** 补 CSS，并在文件里注释「与 js/xxx.js 的标记对齐」，防止以后再漂。
教训：模板字符串生成 DOM 的时候，类名最好先跟 CSS 定死，或者干脆先写 HTML 结构再写样式。

### 踩坑 2：无头浏览器截图里数字和图表都不对

用 Edge 无头模式截图，发现统计卡显示「6」，实际应该是 18；柱状图只有几像素高；环形图半透明。
原因：`--virtual-time-budget` 把虚拟时间推快了，但 `requestAnimationFrame` 和 CSS 动画只跑到三分之一就冻结，`countUp` 停在中途，`scaleY` 停在 0.1。
处理：① 截图命令加 `--force-prefers-reduced-motion`，样式表里本来就有 `prefers-reduced-motion` 分支会把动画时长压到 0.001ms，直接到终态；② `utils.js` 的 `countUp()` 里加判断，用户开了"减弱动画"就直接写最终值。这既是给截图用的，也是真的无障碍适配。

### 踩坑 3：登录了但后台接口全返回 4010

现象：后台页面外壳在，数据全是空，控制台里每个请求都 `code: 4010`。
原因绕了几圈：为了在无头浏览器里截「已登录」页面，写了个临时调试页直接往 `localStorage` 写 token，写的是裸字符串；而 `utils.js` 的 `store.get` 用 `JSON.parse` 解析，直接抛异常 → 取不到 token → 请求不带 Authorization。
处理：写 token 时 `JSON.stringify`，读的时候再 `JSON.parse`。顺手把「4010 就清登录态并跳登录页」这段逻辑收敛到 `api.js` 一处。

### 踩坑 4：后台顶栏头像破图

后台页面在 `admin/` 子目录，而数据库里存的是站点根相对路径 `img/avatar/admin.svg`，直接在后台页里用就变成 `admin/img/avatar/admin.svg`。
处理：后台公共脚本里统一加一层 `../` 前缀；sprite 的 `mountSprite()` 也传 `../img/icon/sprite.svg`。

## 五、AI 推荐（11 月 26 日）

1. `POST /api/ai/recommend` 先查在播的 12 个直播间当候选，拼成中文清单，要求模型只输出 `{"picks":[{id,reason}],"summary"}`。
2. 模型返回后做容错解析：去掉可能带的 ```json 代码块、校验 id 是否在候选里，任何一步失败就降级到本地规则（关键词命中 × 100000 + 人气）——接口不 500，页面照常能看。
3. 每次调用把提示词、返回、耗时追加到 `docs/prompts/ai-calls.log`，写提示词记录时直接取真实数据。
4. key 通过环境变量 `DEEPSEEK_API_KEY` 传，不入库；配好后页面徽章从「本地规则推荐」变成「DeepSeek 已就绪」，返回 `source: "llm"`。

## 六、验证与发布（11 月 26 日）

1. 接口冒烟：分类、列表（分类/搜索/分页/排序各来一遍）、详情、排行榜、后台统计、三个实体的增删改查、未登录 4010、普通用户访问后台 4030，全部 curl 过一遍。
2. 页面截图：11 个页面用无头浏览器逐个截，人工看一遍间距、换行、破图，改完再截。
3. 文档：README、数据库设计、接口文档、开发过程记录、提示词记录。
4. 发布：GitHub/Gitee 公开仓库，按「骨架 → 后端 → 前台 → 后台 → 文档」分 5 次提交，不是一次性 push。

## 七、如果再有一次

- 先画结构图再写代码，能省掉一半"类名对不上"的返工。
- 截图验证要早点开始，样式问题越晚发现越贵。
- 数据库字段名从一开始就用驼峰别名（`room_no AS roomNo`），前端就不用再转一层。
