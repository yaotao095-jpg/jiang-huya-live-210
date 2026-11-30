import sys, io

# 把旧的提交信息按「旧主题关键词 → 新信息」映射成带 feat/fix/docs 前缀的规范信息
MAP = [
    ('工程骨架', 'feat: 工程骨架——目录结构、零依赖 package.json、本地素材生成脚本'),
    ('后端与数据库', 'feat: 后端与数据库——SQLite 八表、原生 http 路由、统一响应、登录注册、后台三实体接口、DeepSeek 推荐'),
    ('前端公共层与本地素材', 'feat: 前端公共层与本地素材——40 个 SVG 图标 sprite、24 张封面、头像与 banner、基础样式、接口封装、全站布局'),
    ('前台七个页面', 'feat: 前台七个页面——首页轮播与板块、栏目筛选分页、详情页弹幕聊天、排行榜、登录注册、个人中心'),
    ('后台管理与文档', 'feat: 后台管理与文档——数据概览手写 SVG 图表、三个实体管理页、README 与四份设计文档、页面截图'),
    ('项目报告', 'docs: 项目报告——按课程要求整理九章 Word 报告，附 7 张页面截图与可复现的生成脚本'),
    ('配置读取兼容 server.env', 'fix: 配置读取兼容 server.env，Windows 下不便新建点开头文件也能让 AI key 生效'),
    ('Supabase Skill', 'docs: 记录老师给的 Supabase Skill 安装结果与 MCP 待办，技能目录不入库'),
    ('主播主页', 'feat: 前台新增主播主页 anchor.html，补齐第 8 个前台页面，新增 GET /api/anchors/:id 接口'),
    ('附录 B', 'docs: 按附录 B 重命名文档、导出建库 SQL、补佐证截图并生成三级项目报告'),
    ('报告定稿', 'fix: 减弱动效下卡片延迟显隐，并随报告定稿重排截图与版心、导出 PDF'),
]

msg = sys.stdin.read()
first_line = msg.split('\n', 1)[0]
for key, new in MAP:
    if key in first_line:
        rest = msg.split('\n', 1)[1] if '\n' in msg else ''
        sys.stdout.write(new + ('\n' + rest if rest else ''))
        break
else:
    sys.stdout.write(msg)
