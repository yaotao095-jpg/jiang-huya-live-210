#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
文件名：server/tools/build-defense-qa.py
作用：生成《答辩准备 · 问题清单与参考回答》Word 文档
项目：虎牙直播 PC 网站 · 高级网页设计I 三级项目
作者：蒋瑞龙    学号：24001010210    班级：24002

用法：python server/tools/build-defense-qa.py
输出：docs/24001010210-蒋瑞龙-答辩问答准备.docx
"""

import os
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'docs', '24001010210-蒋瑞龙-答辩问答准备.docx')

SONG = '宋体'
HEI = '黑体'
GRAY = RGBColor(0x7a, 0x82, 0x90)
ORANGE = RGBColor(0xd4, 0x4a, 0x00)


# ---------------------------------------------------------------- 基础排版

def set_font(run, name=SONG, size=10.5, bold=False, color=None):
    run.font.name = name
    run.font.size = Pt(size)
    run.font.bold = bold
    if color is not None:
        run.font.color.rgb = color
    run._element.rPr.rFonts.set(qn('w:eastAsia'), name)


def para(doc, text='', size=10.5, bold=False, name=SONG, color=None,
         align=WD_ALIGN_PARAGRAPH.JUSTIFY, indent=True, space_after=4,
         line=1.5, left=0):
    p = doc.add_paragraph()
    p.alignment = align
    pf = p.paragraph_format
    pf.space_after = Pt(space_after)
    pf.space_before = Pt(0)
    pf.line_spacing = line
    if left:
        pf.left_indent = Cm(left)
    if indent:
        pf.first_line_indent = Pt(size * 2)
    if text:
        run = p.add_run(text)
        set_font(run, name=name, size=size, bold=bold, color=color)
    return p


def heading(doc, text, level=1):
    p = doc.add_paragraph()
    pf = p.paragraph_format
    pf.space_before = Pt(14 if level == 1 else 10)
    pf.space_after = Pt(6 if level == 1 else 4)
    pf.line_spacing = 1.3
    pf.keep_with_next = True
    run = p.add_run(text)
    if level == 1:
        set_font(run, name=HEI, size=15, bold=True)
    elif level == 2:
        set_font(run, name=HEI, size=12, bold=True)
    else:
        set_font(run, name=HEI, size=10.5, bold=True)
    return p


def qa(doc, index, question, answer, files=None):
    """一问一答：问题加粗编号，回答正文，末尾小字标注可打开的文件"""
    p = doc.add_paragraph()
    pf = p.paragraph_format
    pf.space_before = Pt(7)
    pf.space_after = Pt(2)
    pf.line_spacing = 1.4
    pf.keep_with_next = True
    run = p.add_run(f'Q{index}　{question}')
    set_font(run, name=HEI, size=11, bold=True)

    for chunk in answer if isinstance(answer, list) else [answer]:
        para(doc, chunk, size=10.5, indent=False, left=0.4, space_after=2)

    if files:
        p = doc.add_paragraph()
        pf = p.paragraph_format
        pf.space_after = Pt(2)
        pf.line_spacing = 1.2
        pf.left_indent = Cm(0.4)
        run = p.add_run('可打开：' + files)
        set_font(run, name=SONG, size=9, color=GRAY)


def bullet(doc, text, size=10.5):
    p = doc.add_paragraph()
    pf = p.paragraph_format
    pf.space_after = Pt(2)
    pf.line_spacing = 1.45
    pf.left_indent = Cm(0.75)
    pf.first_line_indent = Cm(-0.35)
    run = p.add_run('· ' + text)
    set_font(run, size=size)
    return p


def kv_table(doc, rows, widths=(4.4, 11.2)):
    table = doc.add_table(rows=0, cols=2)
    table.style = 'Table Grid'
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    for key, value in rows:
        cells = table.add_row().cells
        for cell, text, width, bold in ((cells[0], key, widths[0], True), (cells[1], value, widths[1], False)):
            cell.width = Cm(width)
            p = cell.paragraphs[0]
            p.paragraph_format.space_after = Pt(1)
            p.paragraph_format.line_spacing = 1.3
            run = p.add_run(text)
            set_font(run, size=9.5, bold=bold, name=HEI if bold else SONG)
    return table


def add_page_footer(doc):
    footer = doc.sections[0].footer
    p = footer.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run('24001010210 蒋瑞龙 · 高级网页设计Ⅰ 三级项目 · 答辩准备　—　')
    set_font(run, size=9, color=GRAY)
    run = p.add_run()
    set_font(run, size=9, color=GRAY)
    fld = OxmlElement('w:fldSimple')
    fld.set(qn('w:instr'), 'PAGE')
    run._element.addnext(fld)


# ---------------------------------------------------------------- 内容

SPEED = [
    ('项目是什么', '虎牙直播 PC 端网站，12 个页面：前台 8 个（首页、分类、直播间详情、主播主页、排行榜、个人中心、登录、注册）+ 后台 4 个'),
    ('技术栈', '原生 HTML5 + CSS3 + JavaScript（无框架无构建）／Node 22 原生 http 模块／SQLite（node:sqlite）'),
    ('数据量', '8 张表、364 行：25 个直播间、25 位主播、17 个分类、75 条节目单、200 条弹幕、5 条关注、14 天统计'),
    ('数据来源', '虎牙公开列表接口真实抓取（server/tools/fetch_huya.py），快照落在 server/data/snapshot.json，封面头像全部本地化'),
    ('启动', 'npm run seed（建库灌数据）→ npm start；前端 http://127.0.0.1:8090 ，接口 http://127.0.0.1:3000'),
    ('演示账号', '管理员 admin / admin123　普通用户 jiang / 123456'),
    ('亮点', 'AI 实时推荐（DeepSeek + 失败降级）、手写 SVG 图表、无第三方库的分页/轮播/弹幕轮询、后台增删改查'),
    ('报告配套', '22 页 Word 报告 + 19 张真实截图，截图脚本与报告生成脚本都在仓库里，可复现'),
]

TALK = [
    ('开场（约 20 秒）',
     '各位老师好，我是 24002 班的蒋瑞龙，学号 24001010210，我的三级项目做的是虎牙直播 PC 网站。'
     '整个站一共 12 个页面，用原生 HTML、CSS、JavaScript 写前端，Node 原生 http 模块写后端，数据存在本地的 SQLite 里，'
     '没有用任何前端框架、UI 库和图表库。'),
    ('需求与结构（约 50 秒）',
     '我先按真实虎牙的结构拆了两部分：前台是观众看的，首页有大轮播、分类区块、人气飙升榜和主播粉丝榜；'
     '进到分类页可以按板块筛选，进到直播间详情页有播放器、弹幕互动区、节目单和推荐位；'
     '后面是后台管理，包括数据概览、直播间管理、主播管理和用户管理，走的是管理员登录鉴权。'
     '数据建模上我拆了 8 张表，直播间和主播、分类是外键关联，弹幕和节目单单独成表，另外留了一张按天的统计表给后台图表用。'),
    ('技术选择（约 60 秒）',
     '为什么不用框架？因为这门课要考的是 HTML、CSS、JavaScript 本身的基本功，'
     '用原生写出来，布局怎么排、事件怎么绑、请求怎么发都是我自己控制的，答辩也能讲清楚每一行的来路。'
     '布局上首页主体用 CSS Grid 划分左右栏，卡片列表用 Flex 换行，配色和间距统一走 :root 里的 CSS 变量，'
     '响应式做了 1200、980、640 三个断点。交互上所有列表都是 fetch 拿数据后用模板字符串渲染，'
     '渲染前统一 escapeHtml 转义，避免 XSS；搜索框用防抖，列表点击用事件委托，减少监听器数量。'),
    ('两个我自己比较满意的点（约 60 秒）',
     '第一个是首页的 AI 智能推荐。前端把用户一句话转成提示词发给后端，后端带上候选直播间去请求 DeepSeek，'
     '要求模型只返回 JSON，包含挑哪几个房间和一段推荐理由；如果没配 Key 或者请求超时，就自动降级成本地规则推荐，'
     '界面上会标出这次是模型选的还是规则选的，不会卡住页面。'
     '第二个是后台的数据概览。折线图、环形图、柱状图全是手写 SVG：折线用 Catmull-Rom 转贝塞尔把线做平滑，'
     '环形图用 stroke-dasharray 算占比，没有引 ECharts，一份文件不到 300 行。'),
    ('收尾（约 20 秒）',
     '数据这块我没有编造：25 个直播间、主播、人气、弹幕量都是从虎牙公开接口抓下来的快照，'
     '封面和头像是真图，存在本地；报告里的截图是脚本用无头浏览器跑真实页面拍的。'
     '整个工程在 Gitee 上，README 里写了启动步骤、账号和已知限制。以上是我的自述，请老师提问。'),
]

PROJECT_QA = [
    ('为什么不用 Vue 或 React？',
     ['这门课考的是网页设计基本功，框架会把 DOM 操作、状态更新、渲染过程都封装掉，答辩时很难讲清"这行是谁写的"。'
      '我这套是原生 JS：fetch 拿数据、模板字符串拼 HTML、innerHTML 渲染，路由用 URL 参数，状态存在模块内的对象里。'
      '好处是每一处都能解释；代价是要自己处理转义、分页、加载态，这些我都写了公共方法放在 js/utils.js。'],
     'js/utils.js、js/api.js、js/home.js'),

    ('后端为什么也不用 Express？',
     ['课程要求是"理解请求怎么进来、响应怎么回去"，所以我直接用 node:http 起两个服务：8090 出静态页面，3000 出 JSON 接口。'
      '自己写的好处是路由匹配、MIME、缓存头、跨域头、错误页都看得见。'
      '代价是要自己处理静态文件路径穿越、404、405 这些边界，代码里对 URL 做了 decodeURIComponent 和 path.normalize 校验。'],
     'server/index.js:57（MIME 表）、server/index.js:132-176（静态服务与缓存头）'),

    ('数据是真实的还是编的？',
     ['真实抓取。server/tools/fetch_huya.py 调虎牙公开的直播列表接口，把当时的房间标题、主播、分区、人气、封面地址写进 snapshot.json，'
      '同时把封面和头像下载压缩成 JPG 存到 img/cover 和 img/avatar，所以整站没有一个外链图片。'
      'seed.js 优先读这份快照建库，所以现在库里 25 个房间的标题是"解说杯正赛""双人扶贫"这种真名，不是我编的。'
      '需要说明的是这是某一天的快照，直播间内容会过期，README 的已知限制里写了这一点。'],
     'server/tools/fetch_huya.py、server/data/snapshot.json、server/seed.js'),

    ('数据库为什么要拆 8 张表？',
     ['按实体拆：users 用户、categories 分类、anchors 主播、rooms 直播间、schedules 节目单、danmaku 弹幕、follows 关注、stats_daily 日统计。'
      '拆的依据是"一对多"关系：一个主播有多个房间、一个房间有多条弹幕和多条节目单，如果都塞进 rooms 表就会重复存储、更新异常。'
      '关联靠外键字段（rooms.category_id、rooms.anchor_id、danmaku.room_id），并给常用查询建了索引，比如 rooms 的 category 和 viewers。'],
     'server/db.js（建表 SQL）、docs/24001010210-蒋瑞龙-database.md'),

    ('列表分页是怎么做的？',
     ['接口用 query 参数 page 和 size，SQL 用 LIMIT ? OFFSET ?；同时再查一次 COUNT(*) 得到总数，返回里带 total 和 totalPages = ceil(total/size)。'
      '前端只认这两个值来画页码，翻页就是重新请求，不用一次性把 25 条全塞进 DOM。'
      '分类页和后台四个列表都是同一套分页组件，只是数据源不同。'],
     'server/lib/router.js（分页工具）、js/category.js、js/admin-rooms.js'),

    ('登录态怎么保存的？为什么不用 Cookie？',
     ['服务端登录成功后用 HMAC-SHA256 签一个 token（内容里带 uid、role、过期时间），前端存到 localStorage，'
      '之后每个请求带 Authorization: Bearer。用 localStorage 是因为这是前后端分离的练习，不涉及同域 Cookie 的跨站问题，写起来也更直观。'
      'token 有效期 7 天，过期后接口返回 401，前端捕获后清掉本地登录态并跳登录页。'],
     'server/lib/auth.js（signToken/verifyToken）、js/api.js（请求头与 401 处理）'),

    ('密码是怎么存的？',
     ['不存明文，也不存一次 MD5。每个用户注册时生成 16 字节随机盐，用 crypto.scryptSync 加盐哈希 64 字节，库里存 hash 和 salt 两列。'
      '校验时用同样方式算一遍再比对，比对用 crypto.timingSafeEqual，避免按字节比较带来的时序泄漏。'],
     'server/lib/auth.js（createSalt / hashPassword / verifyPassword）'),

    ('未登录访问后台接口会怎样？',
     ['统一返回 HTTP 401 加业务码 {code: 4010, message: "未登录或登录已过期"}；权限不够（普通用户访问管理员接口）返回 403。'
      '所有接口都套同一层响应格式 {code, message, data}，前端只判断 code，不用每个接口写一套错误处理。'],
     'server/lib/auth.js（requireAuth/requireAdmin）、docs/24001010210-蒋瑞龙-interface.md'),

    ('前端怎么防止 XSS？',
     ['所有来自接口的字符串在拼进 HTML 前都过 escapeHtml，把 & < > " \' 转成实体；属性值也走同一套。'
      '因为我是用 innerHTML 渲染模板字符串的，这一步不能省——如果直接把房间标题拼进去，标题里带 <script> 就会执行。'
      '另外富文本类的字段（比如弹幕内容）只做纯文本输出，不解析 HTML。'],
     'js/utils.js（escapeHtml）、js/home.js 里的 roomCard 模板'),

    ('事件绑定为什么要用事件委托？',
     ['列表是动态渲染的，每次翻页 innerHTML 都会重建，如果给每个卡片单独 addEventListener，旧节点的监听器要手动清理，很容易漏。'
      '所以我把监听器挂在父容器上，用 e.target.closest(选择器) 找到具体点的是哪个卡片，再读它的 data-id。'
      '这样监听器只有一个，翻页也不会有内存泄漏。'],
     'js/home.js、js/category.js、js/admin-rooms.js'),

    ('首页轮播是怎么实现的？',
     ['HTML 里一次渲染 4 张 banner，靠 .is-active 类切换显示，用 opacity 过渡；圆点按钮和左右箭头都改同一个 index。'
      '自动播放用 setInterval，鼠标移入暂停、移出恢复，点击圆点会重置计时，避免"刚点完就被自动切走"。'
      '无缝循环的做法是 index 到末尾就回到 0，因为只有 4 张、每张 2 秒多，视觉上不突兀。'],
     'js/home.js（bannerState 与 renderBannerDots）、css/home.css（.jiang_banner-item.is-active）'),

    ('AI 推荐是怎么接进去的？',
     ['前端把用户输入（"想看操作秀一点的英雄联盟"）发给 /api/ai/recommend；后端先按关键词筛出一批候选房间，'
      '再把候选清单和一段系统提示词发给 DeepSeek 的 chat/completions，要求只返回 JSON（挑了哪几间的 id + 每间的推荐理由）；'
      '模型回什么我就渲染什么，同时把这次调用的耗时、token 用量写进 docs/prompts/ai-calls.log 便于自查。'
      '兜底有三层：没配 DEEPSEEK_API_KEY、请求超过 20 秒、返回的 JSON 解析失败，都会自动降级成本地规则推荐，并在界面上标明来源。'],
     'server/routes/ai.js:17-19、68-90（请求与超时）、160-220（降级与日志）、js/home.js（推荐卡片）'),

    ('弹幕为什么用轮询而不是 WebSocket？',
     ['课程作业演示用，轮询已经够：详情页每 10 秒请求一次最新弹幕，追加到列表尾部，同时把发弹幕的 POST 结果直接插入，'
      '体验上接近实时，实现只有二十来行。WebSocket 要处理握手、心跳、断线重连，对一个单人作业性价比不高。'
      '页面上我标了"每 10 秒自动刷新"，不假装是实时推送。'],
     'js/detail.js:144、341-373'),

    ('播放器为什么不是真视频？',
     ['直播间内容是实时的、有版权和防盗链，作业里没法接真实流。我这里给的是 <video> 元素 + 真实封面图占位，'
      '配合"正在直播"的角标和全屏按钮，形态按真实播放器做，但没有视频源。'
      '这一点我在 README 的已知限制和报告里都写明了，不冒充能播。'],
     'detail.html、js/detail.js、README.md「已知限制」'),

    ('后台四个页面是怎么复用的？',
     ['共用一个框架：admin/index.html 和 js/admin.js 负责侧边栏、顶栏、鉴权拦截、统一请求；'
      '四个页面各自只关心自己的表格和表单，公共的图表、分页、弹窗、确认框都在 js/admin.js 里导出。'
      '所以四页加起来逻辑不重复，改一个按钮的样式四处一起变。'],
     'js/admin.js（lineChart/donutChart/barChart、分页、弹窗）、admin/*.html'),

    ('图表真是自己画的吗？',
     ['是。折线图把数据点算成坐标后，用 Catmull-Rom 公式换成贝塞尔曲线，path 的 d 属性一段段拼出来；'
      '面积图就是在折线基础上补两条线到 X 轴闭合再填渐变；环形图用圆的 stroke-dasharray 和 stroke-dashoffset 算每段占比；'
      '柱状图直接画 rect。坐标轴刻度和网格线也是算出来的。'],
     'js/admin.js:102（lineChart）、207（donutChart）、262（barChart）'),

    ('静态服务有哪些坑要处理？',
     ['四件事：一是 MIME 表，.js 给 text/javascript 否则模块加载会被拦；二是缓存头，HTML 给 no-cache、静态资源给 1 小时，'
      '所以改前端要给 html 里的资源加 ?v= 版本号；三是目录穿越，路径必须 normalize 并确认还在站点根目录里；'
      '四是 404 和 405，接口收到不支持的 method 要明确拒绝。'],
     'server/index.js:57、132-180'),

    ('响应式是怎么做的？',
     ['三个断点：1200 以下侧栏收窄，980 以下首页主体从左右分栏变单列、区块从两列变一列，640 以下导航简化、卡片变小。'
      '同时配了 prefers-reduced-motion，系统开了"减少动态效果"就关掉过渡动画。'
      '另外网格用了 minmax(0, 1fr) 而不是 1fr，避免长标题把栅格撑破。'],
     'css/base.css:1166-1213、css/home.css:775-800'),

    ('报告里的截图怎么保证不是拼的？',
     ['截图是脚本跑的：docs/_shoot.mjs 用无头 Edge 打开本地站点，先登录拿 token 注入 localStorage，再整页滚动触发懒加载，'
      '然后逐页截图，宽 1440。数据库、接口、目录树那三张更直接：docs/_shot/make-pages.mjs 现场执行 show-db.js、'
      '真实 curl 请求、遍历目录，把真实输出渲染成页面再截，所以上面的 364 行、401 这些数字和实际一致。'],
     'docs/_shoot.mjs、docs/_shot/make-pages.mjs、server/tools/build-report-three.py'),
]

COURSE_QA = [
    ('HTML5 语义化标签你用了哪些？',
     ['header 放站点头部，nav 放主导航，main 包主体，section 分区块（轮播区、AI 区、分类区块），article 用在直播卡片，'
      'aside 用在侧边工具条，footer 放版权。'
      '语义化的意义是让结构和含义一致：搜索引擎、读屏软件、以及后面维护的人都能看懂，不用满屏 div。'],
     'index.html、detail.html'),

    ('盒模型是什么？box-sizing 为什么要设 border-box？',
     ['盒模型是 content + padding + border + margin 四层。默认 content-box 下写 width: 300px 再加 padding，实际宽度会变 300+内边距+边框，'
      '栅格里很难对齐。所以我全局设了 border-box，width 就是最终宽度，算栅格、算卡片间距都简单。'],
     'css/base.css（全局 reset 段）'),

    ('BFC 是什么？你哪里用到了？',
     ['BFC 是块级格式化上下文，可以理解成一块独立的布局环境，内部元素的浮动不会影响到外面，外边距也不会和外面合并。'
      '触发方式常见的有 overflow 不为 visible、display: flow-root、float、position: absolute/fixed、flex/grid 子项。'
      '我这里主要靠 overflow: hidden 让卡片裁圆角、防止浮动溢出，用 flex/grid 容器天然形成独立格式化上下文。'],
     'css/base.css、css/home.css'),

    ('CSS 优先级怎么算？',
     ['从高到低：!important > 行内 style > id 选择器 > 类/属性/伪类 > 标签/伪元素，同权重看谁写在后面。'
      '所以我整套样式用 .jiang_ 前缀的类选择器，尽量不用 id 和 !important，避免后面改样式要靠加权重来覆盖。'],
     'css/*.css'),

    ('层叠上下文和 z-index 有什么坑？',
     ['z-index 只在同一个层叠上下文里比较，父元素一旦 transform、opacity 小于 1、position 加 z-index 就会生成新的上下文，'
      '子元素再大的 z-index 也压不过外层的兄弟。'
      '我这里固定导航和侧边工具条的层级是分层的：导航 100、下拉 200、弹窗 300、toast 400，统一在一个地方定义。'],
     'css/base.css'),

    ('position 的五个值分别用在哪？',
     ['static 默认；relative 用作定位参照、微调位置；absolute 用在角标、下拉面板、图片上的价格标签；'
      'fixed 用在右侧悬浮工具条和"回到顶部"；sticky 用在分类页的筛选栏，滚动时吸顶。'],
     'css/base.css、css/detail.css'),

    ('Flex 和 Grid 的区别？你分别用在哪？',
     ['Flex 是一维布局，管一行或一列的排布和对齐；Grid 是二维，能同时定义行和列。'
      '首页主体那种"左边大轮播、右边两列广告"我用 Grid 的 grid-template-columns 划区；'
      '卡片列表、导航项、按钮组这种沿一个方向排的用 Flex；区块内 4 张卡片是 Grid 的 repeat(4, minmax(0,1fr))。'],
     'css/home.css'),

    ('CSS 变量怎么用的？有什么好处？',
     [':root 里定义 --jiang-orange、--jiang-text 这些变量，组件里用 var() 引用。'
      '好处是改主题色只改一处；后台和前台共享一套变量，视觉统一；配合媒体查询还能整体换尺寸。'],
     'css/base.css:12-40'),

    ('为什么要用媒体查询，断点怎么定的？',
     ['按内容断而不是按设备断：我先看布局在哪个宽度开始挤，1200 是头部导航要收窄，980 是首页左右分栏撑不住，640 是手机单列。'
      '断点写在每个组件样式的末尾，保持"先写桌面、再降级"的顺序。'],
     'css/base.css:1166-1213'),

    ('移动端适配你做了什么？',
     ['HTML 里加了 viewport meta，尺寸用 px 打底、间距用 clamp 做弹性，栅格用 minmax(0,1fr) 自适应，'
      '小屏下把侧栏工具条隐藏、导航简化。没有用 rem 方案，因为这个站是 PC 站为主，移动端只保证能用不难看。'],
     '所有 html 的 head、css/base.css'),

    ('过渡和动画你怎么控制？',
     ['hover 效果用 transition 指定属性，写 all 会有性能问题，所以我写成 transition: background-color .18s, color .18s 这种具体属性。'
      '动画优先用 transform 和 opacity，不动 width/left，避免触发重排。'
      '同时用 @media (prefers-reduced-motion: reduce) 把动画时长归零，照顾对动效敏感的用户。'],
     'css/base.css:1202-1213'),

    ('图标是怎么做的？为什么不用 iconfont？',
     ['用 SVG sprite：img/icon/sprite.svg 里定义一堆 40 个 symbol，页面里用 <svg><use href="#icon-xxx"></use></svg> 引用。'
      '好处是矢量任意缩放不糊、可以用 currentColor 跟随文字颜色、不需要额外字体文件，也不会像 iconfont 那样先闪一个方块。'],
     'img/icon/sprite.svg、js/layout.js'),

    ('图片格式怎么选？',
     ['封面和头像这类照片用 JPG，压缩率高；图标和 logo 用 SVG，矢量无锯齿；需要透明的用 PNG；'
      '这次抓下来的图我都转成了 JPG 控制在几十 KB，列表里的图加 loading="lazy"，避免一次请求 25 张大图。'],
     'img/cover、img/avatar、js/home.js'),

    ('无障碍（可访问性）你做了哪些？',
     ['图片都写了 alt；按钮和图标链接加 aria-label（比如轮播圆点写"第 3 张"）；弹窗有 role 和焦点管理，Esc 能关；'
      '颜色对比度按正文 4.5:1 调过；键盘 Tab 能走完导航和列表。'],
     'index.html、js/utils.js（弹窗组件）'),

    ('说说 DOM 事件流。',
     ['捕获（从 window 往目标传）→ 目标阶段 → 冒泡（从目标往 window 传）。addEventListener 第三个参数默认 false 是冒泡阶段监听；'
      '事件委托就是利用冒泡，把监听器放在祖先上。stopPropagation 阻止继续传播，preventDefault 阻止默认行为（比如表单提交刷新页面），两者不是一回事。'],
     'js/home.js、js/auth.js'),

    ('闭包是什么？你代码里哪儿用到了？',
     ['闭包是函数记住了它定义时的词法作用域，外层变量在函数返回后还能被访问。'
      '我写的 debounce 就是典型：外层保存 timer，返回的函数每次清掉上一个定时器再重设，这个 timer 就是靠闭包活下来的。'
      '节流同理，靠闭包记录上一次执行时间。'],
     'js/utils.js:74-90'),

    ('let、const、var 的区别？',
     ['var 是函数作用域、会变量提升到 undefined、允许重复声明；let/const 是块级作用域、有暂时性死区、不能重复声明。'
      'const 只保证绑定不变，对象内容还能改。我代码里一律 const，需要重新赋值的用 let，没有用 var。'],
     'js/*.js'),

    ('Promise、async/await、fetch 的关系？',
     ['fetch 返回 Promise；async/await 是 Promise 的语法糖，让异步代码写得像同步。'
      '我封装了一层 request()，统一加请求头、统一解析 {code,message,data}、统一处理 401 和网络错误，'
      '所有页面调用都只关心 data，不重复写 try/catch 里那一套。'],
     'js/api.js:79 起'),

    ('localStorage、sessionStorage、Cookie 的区别？',
     ['localStorage 持久、约 5MB、不随请求发送；sessionStorage 关标签页就没；Cookie 4KB 左右、会随请求自动带上、可以设 HttpOnly 和 Secure。'
      '登录业务如果是同域服务端渲染，用 HttpOnly Cookie 更安全（JS 读不到，防 XSS 偷 token）；我这里是前后端分离练习，用的是 localStorage。'],
     'js/api.js、js/utils.js（store）'),

    ('同源策略和跨域是什么？你怎么处理的？',
     ['同源是协议+域名+端口三者相同。前端 8090、后端 3000 端口不同，属于跨域，浏览器会拦。'
      '我在接口服务里统一加了 Access-Control-Allow-Origin、Allow-Headers、Allow-Methods，并对 OPTIONS 预检直接返回 204。'
      '生产环境应该把前端也放同源或者用反向代理，作业里为了简单用了 CORS。'],
     'server/index.js（CORS 头）'),

    ('HTTP 状态码和你们的业务 code 有什么区别？',
     ['状态码是传输层的结论：200 成功、401 没登录、403 没权限、404 找不到、405 方法不允许、500 服务器错；'
      '业务 code 是给前端做分支用的，比如 0 表示正常、4010 表示登录过期、4001 表示参数不合法。'
      '两层分开，前端先看 HTTP 通不通，再看 code 决定提示什么。'],
     'docs/24001010210-蒋瑞龙-interface.md'),

    ('GET 和 POST 的区别？',
     ['GET 取数据、参数在 URL、可缓存、可收藏；POST 提交数据、放在请求体、默认不缓存。'
      '语义上 GET 应该是幂等的，POST 不保证；但安全性不能靠方法区分，都要做鉴权和参数校验。'],
     'server/routes/*.js'),

    ('表单校验你是怎么做的？',
     ['两层：一层是 HTML 原生属性（required、type、maxlength、pattern），浏览器先挡一遍；'
      '另一层是 JS 校验（验证码比对、两次密码一致、用户名格式），给字段加错误提示和红框；'
      '最后一层是后端再校验一遍，因为前端校验可以被绕过，接口必须自己防。'],
     'js/auth.js、server/routes/auth.js'),

    ('你做了哪些性能优化？',
     ['图片：本地 JPG + loading="lazy"，不请求外链；脚本：defer 加载，按页面拆文件，首页不加载后台的代码；'
      '渲染：列表分页，一次只画一页，翻页重建而不是无限追加；交互：搜索防抖 300ms，滚动监听节流；'
      '请求：静态资源 1 小时缓存，HTML no-cache。'],
     'server/index.js、js/utils.js、各页面 html'),

    ('如果数据量变成 10 万条，你现在这套哪里会先崩？',
     ['先崩的是"一次查全表 + 前端分页"，得改成服务端分页并给排序字段建索引（我已经在 rooms 的 category、viewers 上建了）；'
      '然后是弹幕轮询全量拉取，要改成按 last_id 增量拉；'
      '再往后 SQLite 写并发会成为瓶颈，需要换 PostgreSQL 并加连接池。这些问题现在规模下不明显，但我知道边界在哪。'],
     'server/db.js（索引）、docs/24001010210-蒋瑞龙-database.md'),
]

DEMO = [
    ('1. 启动（提前 5 分钟做完）', 'npm run seed 初始化数据 → npm start；看到 [web] 8090 和 [api] 3000 两行就算成功。浏览器准备好 index.html。'),
    ('2. 首页（30 秒）', '讲轮播、右侧广告位、AI 推荐区；点"帮我推荐"，等 1 秒左右出 3 张卡，念一句推荐理由。'),
    ('3. 分类与详情（40 秒）', '点导航"分类"→ 切板块 → 点一张卡片进详情 → 看播放器、弹幕每 10 秒刷新、节目单。'),
    ('4. 排行榜 / 主播主页（20 秒）', '证明榜单是按真实人气排序的，主播主页能看到 TA 的直播间。'),
    ('5. 登录（20 秒）', '登录页点演示账号自动填入 → 图形验证码 → 登录后右上角变成昵称。'),
    ('6. 后台（60 秒）', 'admin/admin123 进后台：数据概览看三张自绘图表 → 直播间管理改一个标题保存 → 回前台看变化。'),
    ('7. 收尾（20 秒）', '打开报告 PDF 翻到截图页，说明截图和数据都由脚本生成，代码在 Gitee。'),
]

FALLBACK = [
    ('没启动起来 / 端口占用', '先看控制台报错；8090 被占用就改 WEB_PORT 环境变量；实在来不及，直接打开 docs 里的报告 PDF 和截图讲。'),
    ('网络断了（AI 推荐失效）', '正常现象，会自动降级成本地规则推荐，界面上会显示"本地规则"，正好可以讲降级设计。'),
    ('数据库被删了', 'npm run seed 一句话重建，25 个房间几分钟内回来。'),
    ('被问到不会的', '老实说"这块我还没做到，我知道它属于什么范畴、大致怎么补"，然后把你会的相邻知识讲清楚，不要硬编。'),
    ('被追问细节答不上来', '直接说"我打开代码给您看"，切到对应的文件和行，比背答案更可信。'),
]

DIFFICULT = [
    '这个项目最大的不足是什么？——诚实但有结构：数据是快照会过期、播放器没有真流、权限只有两级、没有单元测试。说完补一句"如果还有一个学期，我会先补增量拉取和测试"。',
    '哪一部分是你独立写的？——按模块说清楚：数据库与接口、后台四页、截图与报告脚本；参考过虎牙真实站点的信息结构，但代码是自己写的。',
    'AI 部分是不是抄的？——讲清链路：候选筛选在本地、提示词自己写、JSON 约定自己定、失败降级自己加，日志文件里有每次调用的耗时和 token。',
    '为什么报告里有"AI 使用说明"那一节？——课程允许用 AI 辅助，要求写清楚用了什么、用在哪、自己改了什么，我按附录 B 的要求列了调用记录。',
]


def build():
    doc = Document()
    section = doc.sections[0]
    section.page_width = Cm(21)
    section.page_height = Cm(29.7)
    section.left_margin = Cm(2.6)
    section.right_margin = Cm(2.4)
    section.top_margin = Cm(2.4)
    section.bottom_margin = Cm(2.2)

    style = doc.styles['Normal']
    style.font.name = SONG
    style.font.size = Pt(10.5)
    style.element.rPr.rFonts.set(qn('w:eastAsia'), SONG)

    # 标题区
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(2)
    set_font(p.add_run('高级网页设计Ⅰ · 三级项目 答辩准备'), name=HEI, size=19, bold=True)

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(10)
    set_font(p.add_run('虎牙直播 PC 网站　问题清单与参考回答'), name=HEI, size=11.5, color=GRAY)

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(14)
    set_font(p.add_run('蒋瑞龙　24001010210　24002 班　2026 年 12 月'), size=10.5, color=GRAY)

    para(doc, '用法：第一部分是数字速记，答辩前 5 分钟扫一眼；第二部分是 5 分钟自述稿，可以照着念；'
              '第三、四部分是按"项目实现"和"课程知识"分开的问答，答案是参考说法，不是背诵稿——'
              '每条后面的灰色小字是可以现场打开的文件，被追问时直接翻代码比背更可信。',
         size=10, indent=True)

    # 一、速记
    heading(doc, '一、答辩前速记（关键数字）', 1)
    kv_table(doc, SPEED)

    # 二、自述
    heading(doc, '二、5 分钟项目自述稿', 1)
    para(doc, '按下面五段念大约 4 分半，语速正常时留 30 秒给老师翻报告。括号里是时间提示，不用念出来。',
         size=10, indent=True)
    for title, text in TALK:
        heading(doc, title, 3)
        para(doc, text, size=10.5, indent=True, space_after=6)

    # 三、项目问答
    heading(doc, '三、项目实现问答（最可能被问的 20 个）', 1)
    for index, (question, answer, files) in enumerate(PROJECT_QA, start=1):
        qa(doc, index, question, answer, files)

    # 四、课程知识
    heading(doc, '四、高级网页设计知识问答（HTML / CSS / JS / HTTP）', 1)
    para(doc, '这一节是老师最容易延伸到课程本身的问题。回答时先给定义，再补一句"我项目里是这样的"，把话题拉回自己的代码。',
         size=10, indent=True)
    for index, (question, answer, files) in enumerate(COURSE_QA, start=1):
        qa(doc, index, question, answer, files)

    # 五、演示
    heading(doc, '五、现场演示流程（约 3 分钟）', 1)
    kv_table(doc, DEMO)

    heading(doc, '现场可能出的岔子与预案', 2)
    for title, text in FALLBACK:
        bullet(doc, f'{title}：{text}')

    # 六、难题
    heading(doc, '六、几个不好答的问题，怎么接', 1)
    for text in DIFFICULT:
        bullet(doc, text, size=10.5)

    # 结尾
    heading(doc, '七、最后提醒', 1)
    for text in [
        '提前 10 分钟把服务跑起来，浏览器标签按演示顺序排好：首页、分类、详情、后台、报告 PDF。',
        '报告 PDF 和 docx 都拷在 U 盘里，另外在 Gitee 上有一份，网络断了也能讲。',
        '回答问题先给结论，再给一到两个细节，最后落到"可以打开代码给您看"，不要一句拖三句。',
        '被问到不会的，承认比编造安全；老师更在意你知不知道自己项目的边界。',
        '数据是快照、播放器没真流、权限两级——这三条自己先说出来，主动权就在你手里。',
    ]:
        bullet(doc, text, size=10.5)

    add_page_footer(doc)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    doc.save(OUT)
    print('已生成：', OUT)
    print('问题数：项目 %d 条 + 课程 %d 条' % (len(PROJECT_QA), len(COURSE_QA)))


if __name__ == '__main__':
    build()
