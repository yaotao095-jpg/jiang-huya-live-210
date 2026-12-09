# 可选：Supabase / Agent Skills 接入说明

> 文件名：docs/可选-Supabase接入说明.md
> 作用：记录老师群里给的 Supabase 两步（装 Skill、配 MCP）在本机做了什么、还差什么、以及为什么本作业最终没把数据层换成 Supabase
> 项目：虎牙直播 PC 网站 · 高级网页设计I 大作业
> 作者：蒋瑞龙　学号：24001010210　班级：24002
> 日期：2026-11-26

## 一、老师给的两步

群里（陈莹羽老师）发了两个东西：

1. 一份《Supabase项目创建操作手册.pdf》：在 supabase.com 建项目 → 拿到 MCP URL → 在 Trae / CodeBuddy 里装 MCP → 让 AI 帮你建表。
2. 一条命令 + 一段配置：

```bash
# 在 Trae 里安装 skill
npx skills add supabase/agent-skills
```

```json
{
  "mcpServers": {
    "supabase": {
      "url": ""
    }
  }
}
```

## 二、第一步（装 Skill）已经在本项目做完

在项目根目录 `D:\课程与实验\huya-live-210` 执行了等价命令（本机 `npx` 会静默失败，所以直接调 CLI 本体）：

```bash
node <skills-cli>/bin/cli.mjs add supabase/agent-skills -y
```

安装结果（`skills` v1.9.0，来源 GitHub `supabase/agent-skills`）：

| Skill | 落地位置 | 说明 |
| --- | --- | --- |
| Supabase | `.agents/skills/supabase` | 覆盖 Database / Auth / Edge Functions / Storage / RLS / CLI / MCP 的使用规范 |
| Postgres Best Practices | `.agents/skills/supabase-postgres-best-practices` | 建表、索引、RLS、迁移的写法建议 |

同时生成了这些"给各种 AI 编辑器看的软链接"，其中 **Trae CN 已经在列**（先建了 `.trae/` 目录，否则 CLI 会报 “Trae CN (project directory not found)” 并跳过）：

- `.trae/skills/*` → Trae 中文版读取
- `.claude/skills/*` → Claude Code 读取
- `skills-lock.json` → 版本锁定

以上产物都是第三方技能文档，和作业源码无关，已写进 `.gitignore`（`.agents/`、`.trae/`、`.claude/`、`skills-lock.json`），**不会提交到作业仓库**，避免评阅时把别人的文档当成我的代码。

> 备注：装的过程中本机 git 配置了一个已失效的代理 `127.0.0.1`，导致 clone GitHub 失败。用
> `GIT_CONFIG_COUNT=2 GIT_CONFIG_KEY_0=http.proxy GIT_CONFIG_VALUE_0= ...` 临时清空代理即可，不需要改动全局 git 配置。

## 三、第二步（配 MCP）还差一个东西：项目 URL

老师给的 JSON 里 `"url": ""` 是空的 —— 这个值必须来自**自己创建的 Supabase 项目**，形如：

```
https://mcp.supabase.com/mcp?project_ref=<你的项目ref>
```

步骤是：supabase.com 登录 → New project（免费版一个组织最多 2 个项目，7 天不活跃会被暂停）→ Project Settings 里抄 `Project URL` / `project_ref` → 拼成上面的 MCP 地址 → 填进 Trae（或 DSH）的 MCP 配置。

因为这一步要登录自己的 Supabase 账号，我没法代劳；如果你后面确实要接，把 URL 给我，我按老师的方式来配。

## 四、为什么本作业的数据层没有换成 Supabase

课程要求写的是「本地数据库、云平台或 **mock** 三者任选其一」，并没有强制 Supabase。本项目的现状是：

- 真实落盘的 **SQLite**：`server/data/huya.db`，8 张表（users / categories / anchors / rooms / schedules / danmaku / follows / stats_daily），有外键、有 4 个索引、有 25 个直播间 + 200 条弹幕 + 14 天统计的真实快照数据；
- 手写的 **28 个接口**：统一 `{code,message,data}`、RESTful、自己实现的 token 鉴权与后台权限校验。

这两块正好对应评分项「数据与接口」「登录注册」「后台管理」。如果换成 Supabase 的自动 REST：

1. 接口这一层不再是我写的，"接口设计 / 统一响应 / 错误码"这些得分点会变弱；
2. 后台管理的三实体增删改查会退化成前端直连云库，鉴权也变成 Supabase 的 RLS 而不是我的 token；
3. 免费项目 7 天不活跃会暂停，评阅当天打不开就成了事故；而且演示要联网。

所以结论是：**Skill 按老师要求装好了，Supabase 本身不接**。如果老师明确要求必须用云库，再按下面这张表迁移即可（能力上没问题，只是把 `server/db.js` 的查询换成 supabase-js 调用）。

| 现有（SQLite + 自写接口） | 换成 Supabase 后 |
| --- | --- |
| `server/db.js` 里的 8 张表 | Supabase 里建同名表，`categories.parent_id` 仍然自引用 |
| `server/routes/*.js` 的 28 个接口 | 前端直接用 `supabase.from('rooms').select(...)`，或把现有路由改写成 Edge Function |
| `server/lib/auth.js`（scrypt + HMAC token） | Supabase Auth，`users` 表换成 `auth.users` + 一张 `profiles` 扩展表 |
| `server/routes/admin.js` 的 requireAdmin | RLS 策略：`role = 'admin'` 才允许写 |
| `stats_daily` 汇总图表 | 保留表结构即可，前端仍然走一次查询 |

## 五、结论

- 老师要的 **skill**：已装（`.agents/skills/`，并且 Trae CN 也软链好了），随时可用；这部分是"顺手做掉"的。
- 老师要的 **MCP**：配置片段留在上面的第三节，缺的只有你自己的项目 URL。
- **作业本身**：继续用 SQLite + 自写接口，这是评分点的来源，也是最稳的演示方式。
