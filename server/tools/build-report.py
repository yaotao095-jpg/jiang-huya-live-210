# -*- coding: utf-8 -*-
"""
文件名：server/tools/build-report.py
作用：用 python-docx 生成《项目报告》Word 文档（docs/24001010210-蒋瑞龙-虎牙直播PC网站-项目报告.docx）
      内容全部取自本项目真实实现、真实数据库数据、真实 Git 提交与真实 DeepSeek 调用记录
项目：虎牙直播 PC 网站 · 高级网页设计I 大作业
作者：蒋瑞龙    学号：24001010210    班级：24002
日期：2026-11-26
用法：python server/tools/build-report.py
"""

import os
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.section import WD_SECTION
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SHOT = os.path.join(ROOT, 'docs', 'screenshots')
OUT = os.path.join(ROOT, 'docs', '24001010210-蒋瑞龙-虎牙直播PC网站-项目报告.docx')

ORANGE = RGBColor(0xFF, 0x6A, 0x00)
DARK = RGBColor(0x22, 0x2A, 0x35)
GREY = RGBColor(0x5A, 0x65, 0x72)

doc = Document()

# ---------- 全局样式 ----------
style = doc.styles['Normal']
style.font.name = '宋体'
style.font.size = Pt(10.5)
style.element.rPr.rFonts.set(qn('w:eastAsia'), '宋体')
style.paragraph_format.line_spacing_rule = WD_LINE_SPACING.ONE_POINT_FIVE
style.paragraph_format.space_after = Pt(4)

for i, size in ((1, 18), (2, 14), (3, 12)):
    st = doc.styles[f'Heading {i}']
    st.font.name = '黑体'
    st.element.rPr.rFonts.set(qn('w:eastAsia'), '黑体')
    st.font.size = Pt(size)
    st.font.bold = True
    st.font.color.rgb = DARK
    st.paragraph_format.space_before = Pt(14 if i == 1 else 10)
    st.paragraph_format.space_after = Pt(6)


def shade(cell, color='F3F4F6'):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement('w:shd')
    shd.set(qn('w:val'), 'clear')
    shd.set(qn('w:color'), 'auto')
    shd.set(qn('w:fill'), color)
    tcPr.append(shd)


def h(text, level=1):
    p = doc.add_heading(text, level=level)
    return p


def para(text, size=10.5, bold=False, color=None, align=None, indent=True, space_after=4):
    p = doc.add_paragraph()
    run = p.add_run(text)
    run.font.size = Pt(size)
    run.bold = bold
    run.font.name = '宋体'
    run._element.rPr.rFonts.set(qn('w:eastAsia'), '宋体')
    if color is not None:
        run.font.color.rgb = color
    if align is not None:
        p.alignment = align
    if indent:
        p.paragraph_format.first_line_indent = Pt(21)
    p.paragraph_format.space_after = Pt(space_after)
    return p


def bullet(text, size=10.5):
    p = doc.add_paragraph(style='List Bullet')
    run = p.add_run(text)
    run.font.size = Pt(size)
    run.font.name = '宋体'
    run._element.rPr.rFonts.set(qn('w:eastAsia'), '宋体')
    p.paragraph_format.space_after = Pt(2)
    return p


def code(text):
    """等宽灰底代码块"""
    for line in text.rstrip('\n').split('\n'):
        p = doc.add_paragraph()
        run = p.add_run(line if line else ' ')
        run.font.name = 'Consolas'
        run._element.rPr.rFonts.set(qn('w:eastAsia'), 'Consolas')
        run.font.size = Pt(8.5)
        run.font.color.rgb = RGBColor(0x1F, 0x29, 0x37)
        pf = p.paragraph_format
        pf.space_after = Pt(0)
        pf.space_before = Pt(0)
        pf.line_spacing = 1.05
        pf.left_indent = Cm(0.6)
        # 底纹
        pPr = p._p.get_or_add_pPr()
        shd = OxmlElement('w:shd')
        shd.set(qn('w:val'), 'clear')
        shd.set(qn('w:color'), 'auto')
        shd.set(qn('w:fill'), 'F6F7F9')
        pPr.append(shd)
    doc.add_paragraph().paragraph_format.space_after = Pt(2)


def table(headers, rows, widths=None, font_size=9):
    t = doc.add_table(rows=1, cols=len(headers))
    t.style = 'Table Grid'
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    hdr = t.rows[0].cells
    for i, text in enumerate(headers):
        hdr[i].text = ''
        p = hdr[i].paragraphs[0]
        run = p.add_run(text)
        run.bold = True
        run.font.size = Pt(font_size)
        run.font.name = '黑体'
        run._element.rPr.rFonts.set(qn('w:eastAsia'), '黑体')
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        shade(hdr[i], 'EDEFF3')
    for row in rows:
        cells = t.add_row().cells
        for i, text in enumerate(row):
            cells[i].text = ''
            p = cells[i].paragraphs[0]
            run = p.add_run(str(text))
            run.font.size = Pt(font_size)
            run.font.name = '宋体'
            run._element.rPr.rFonts.set(qn('w:eastAsia'), '宋体')
            p.paragraph_format.space_after = Pt(0)
            if i == 0:
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    if widths:
        for row in t.rows:
            for i, w in enumerate(widths):
                row.cells[i].width = Cm(w)
    doc.add_paragraph().paragraph_format.space_after = Pt(2)
    return t


def figure(name, caption, width=15.4):
    path = os.path.join(SHOT, name)
    if not os.path.exists(path):
        para(f'［截图缺失：{name}］', color=GREY)
        return
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(2)
    p.add_run().add_picture(path, width=Cm(width))
    cap = doc.add_paragraph()
    cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = cap.add_run(caption)
    run.font.size = Pt(9)
    run.font.name = '宋体'
    run._element.rPr.rFonts.set(qn('w:eastAsia'), '宋体')
    run.font.color.rgb = GREY
    cap.paragraph_format.space_after = Pt(8)


# ---------- 页脚：学号姓名 ----------
footer_p = doc.sections[0].footer.paragraphs[0]
footer_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
fr = footer_p.add_run('24001010210 蒋瑞龙 · 高级网页设计I 大作业 · 虎牙直播 PC 网站')
fr.font.size = Pt(8)
fr.font.name = '宋体'
fr._element.rPr.rFonts.set(qn('w:eastAsia'), '宋体')
fr.font.color.rgb = GREY

# 页脚右侧追加“第 X 页”页码域
def add_page_field(paragraph):
    run = paragraph.add_run('    第 ')
    run.font.size = Pt(8)
    run.font.name = '宋体'
    run._element.rPr.rFonts.set(qn('w:eastAsia'), '宋体')
    run.font.color.rgb = GREY
    fld = OxmlElement('w:fldSimple')
    fld.set(qn('w:instr'), 'PAGE')
    r = OxmlElement('w:r')
    t = OxmlElement('w:t')
    t.text = '1'
    r.append(t)
    fld.append(r)
    paragraph._p.append(fld)
    tail = paragraph.add_run(' 页')
    tail.font.size = Pt(8)
    tail.font.name = '宋体'
    tail._element.rPr.rFonts.set(qn('w:eastAsia'), '宋体')
    tail.font.color.rgb = GREY

add_page_field(footer_p)

# ==================== 封面 ====================
for _ in range(2):
    doc.add_paragraph()
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run('《高级网页设计I》')
r.font.size = Pt(20)
r.bold = True
r.font.name = '黑体'
r._element.rPr.rFonts.set(qn('w:eastAsia'), '黑体')

p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run('虎牙直播 PC 网站 · 项目报告')
r.font.size = Pt(26)
r.bold = True
r.font.color.rgb = ORANGE
r.font.name = '黑体'
r._element.rPr.rFonts.set(qn('w:eastAsia'), '黑体')

p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run('—— 基于原生 HTML/CSS/JS 与 Node.js + SQLite 的游戏直播模仿与设计 ——')
r.font.size = Pt(11)
r.font.color.rgb = GREY

for _ in range(2):
    doc.add_paragraph()

info = doc.add_table(rows=5, cols=2)
info.alignment = WD_TABLE_ALIGNMENT.CENTER
info.style = 'Table Grid'
data = [
    ('学    号', '24001010210'),
    ('姓    名', '蒋瑞龙'),
    ('班    级', '24002'),
    ('项目选题', '虎牙直播（给定选题库第 34 项）· PC 网站'),
    ('完成日期', '2026 年 11 月 26 日'),
]
for i, (k, v) in enumerate(data):
    for j, text in enumerate((k, v)):
        cell = info.rows[i].cells[j]
        cell.text = ''
        pp = cell.paragraphs[0]
        pp.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = pp.add_run(text)
        run.font.size = Pt(11.5)
        run.font.name = '宋体'
        run._element.rPr.rFonts.set(qn('w:eastAsia'), '宋体')
        if j == 1:
            run.bold = True
        else:
            shade(cell, 'F7F8FA')
        pp.paragraph_format.space_after = Pt(6)
        pp.paragraph_format.space_before = Pt(6)
        cell.width = Cm(4.6 if j == 0 else 8.4)

doc.add_paragraph()
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run('项目仓库：https://gitee.com/jiang-ruilong/jiang-huya-live-210')
r.font.size = Pt(10)
r.font.color.rgb = ORANGE

doc.add_page_break()

# ==================== 目录 ====================
h('目  录', 1)
toc = [
    '一、项目概述',
    '二、需求分析与评分点对应',
    '三、网站总体设计',
    '四、技术方案与数据设计',
    '五、关键功能实现',
    '六、测试、运行与发布',
    '七、Git 开发过程记录',
    '八、AI 工具使用说明',
    '九、项目总结',
]
for item in toc:
    p = doc.add_paragraph()
    run = p.add_run(item)
    run.font.size = Pt(11.5)
    run.font.name = '宋体'
    run._element.rPr.rFonts.set(qn('w:eastAsia'), '宋体')
    p.paragraph_format.space_after = Pt(6)
    p.paragraph_format.left_indent = Cm(1.2)

doc.add_page_break()

# ==================== 一、项目概述 ====================
h('一、项目概述', 1)

h('1.1 选题说明', 2)
para('本项目选题为给定选题库中的“虎牙直播”。选择它有两个直接原因：一是题目里就有，属于给定范围，不需要教师额外审核；'
     '二是我在四级项目（网页元素设计、图像解决方案）里已经做过虎牙直播题材的页面与图标方案，按考试要求“选题内容要和之前提交的相关四级项目基本一致”，'
     '继续做虎牙直播在题材、配色（橙色主色 #FF6A00）、分类体系（网游竞技 / 单机热游 / 娱乐天地 / 手游休闲）上都是一条线，'
     '只是把当时零散的几个元素，升级为一个前后端分离、有真实数据库和真实 AI 调用的完整站点。')

h('1.2 项目规模', 2)
para('站点模仿的是虎牙直播 PC 端（桌面浏览器）的浏览与观看主流程，共 11 个页面，覆盖考试要求的五类页面：')
table(
    ['页面层次', '页面文件', '说明'],
    [
        ['一级：网站首页', 'index.html', '轮播 + 广告位 + AI 智能推荐 + 热门分类 + 四大板块 + 双榜单 + 页脚'],
        ['二级：栏目首页', 'category.html', '全部直播 / 按一级分类 / 按二级分类，含排序、分页、关键词搜索'],
        ['三级：内容页面', 'detail.html?id=1', '直播间详情：播放器区 + 飘屏弹幕 + 节目单 + 主播卡 + 聊天面板 + 推荐位'],
        ['其他（榜单）', 'rank.html', '人气榜 / 粉丝榜，前三名领奖台 + 完整榜单表'],
        ['其他（登录）', 'login.html', '账号密码 + Canvas 图形验证码 + 演示账号一键填充'],
        ['其他（注册）', 'register.html', '账号规则校验 + 密码强度条 + 注册后自动登录'],
        ['个人设置（我的）', 'profile.html', '资料卡 + 改昵称改头像 + 我的关注 + 改密码'],
        ['后台：数据概览', 'admin/index.html', '4 张统计卡 + 14 天折线图 + 分类环形图 + 热门柱状图 + 最新弹幕表'],
        ['后台：直播间管理', 'admin/rooms.html', '列表 / 搜索 / 分页 / 新增 / 编辑 / 删除'],
        ['后台：主播管理', 'admin/anchors.html', '列表 / 搜索 / 分页 / 新增 / 编辑 / 删除'],
        ['后台：用户管理', 'admin/users.html', '列表 / 搜索 / 分页 / 新增 / 编辑 / 删除 + 内置管理员保护'],
    ],
    widths=[3.0, 4.0, 8.6],
)

h('1.3 技术栈', 2)
table(
    ['层次', '使用的技术', '说明'],
    [
        ['前端结构', 'HTML5 语义标签', '不使用表格布局，div + 语义标签组织页面'],
        ['前端样式', '原生 CSS3（自定义属性、Grid、Flex、关键帧动画、伪元素）', '无 Bootstrap / Tailwind，无任何 CDN'],
        ['前端脚本', '原生 JavaScript（ES6+，经典 script 引入，无框架、无打包器）', '无 jQuery / Vue / React；fetch 访问接口'],
        ['后端', 'Node.js 24 原生 http 模块（不使用 Express）', '自己实现路由、中间件式的鉴权与统一响应'],
        ['数据库', 'SQLite（Node 内置 node:sqlite 的 DatabaseSync）', '零第三方依赖，真实落盘的 .db 文件'],
        ['鉴权', 'scrypt 加盐哈希 + HMAC-SHA256 签名的 token', '不用 session，前后端分离下按 Bearer token 校验'],
        ['AI', 'DeepSeek Chat Completions 接口（服务端调用）', '浏览器不接触 key，失败自动降级为本地规则推荐'],
        ['图标与图片', 'SVG symbol 雪碧图 + 手绘 SVG 素材', '约 40 个图标、24 张封面、14 个头像、4 张 banner，全部本地'],
    ],
    widths=[2.6, 6.6, 6.4],
)

# ==================== 二、需求分析与评分点对应 ====================
h('二、需求分析与评分点对应', 1)
para('考试要求的 20 个评分项，我逐条做了对应，并在“落实情况”里写明具体做法，方便评阅时逐项核对：')
table(
    ['#', '评分项', '落实情况'],
    [
        ['1', '网站总体设计', '11 页、五类页面齐全；统一白色卡片 + 橙色主色的视觉体系，三档圆角、三档阴影、统一栅格'],
        ['2', '目录结构', 'css / js / img（cover、avatar、banner、icon）/ server / docs 分离，无中文目录名、无中文文件名'],
        ['3', '规范与命名', '布局选择器统一 jiang_ 前缀（姓的拼音），BEM 风格；变量函数命名有意义；每页 title 与文件头注释含学号姓名'],
        ['4', '页面相似度', '按虎牙 PC 端的头部、双列板块 + 四列卡片、右侧竖条悬浮导航还原；图片来源为自绘 SVG（不用带文字截图）'],
        ['5', '风格美观', '统一设计变量（8 档间距、3 档圆角、3 档阴影、4 档文字灰阶），卡片 hover 上浮、封面缓慢放大'],
        ['6', '静态资源与图标', 'SVG symbol 雪碧图约 40 个图标 + 手绘 SVG 封面/头像/banner + logo/favicon，全部本地'],
        ['7', '列表与详情', '列表页支持分类、排序、关键词、分页；详情页必须靠 URL 的 id 参数请求接口，内容远多于列表（节目单、弹幕、主播、推荐）'],
        ['8', 'JS 效果', '13 处：轮播、mega 菜单、骨架屏、数字滚动、滚动渐显、Tab、搜索防抖、飘屏弹幕、聊天轮询、Canvas 验证码、密码强度、Toast、分页'],
        ['9', '动画', '8 类：轮播位移、骨架 shimmer、飘屏弹幕、折线描边生长、柱状缩放、环形淡入、卡片 hover、Toast 进出'],
        ['10', '数据与接口', '8 张表、28 个接口、统一 {code,message,data}、RESTful 风格、fetch 访问；首页/栏目/详情/榜单 4 处以上全部由接口驱动'],
        ['11', '登录注册', '注册（账号规则 + 密码强度 + 图形验证码）、登录（验证码 + token）、退出、改密码、未登录跳转带 redirect'],
        ['12', '后台管理', '3 个实体完整增删改查 + 关键词搜索 + 分页；未登录或非管理员直接换成拦截页；内置 admin 不可删除降权'],
        ['13', '图表', '3 个手写 SVG 图表（折线、环形、柱状），数据全部来自 /api/admin/stats/overview 的真实查询结果'],
        ['14', 'LLM 调用', '服务端真调 DeepSeek（deepseek-chat），返回 JSON 解析后渲染推荐卡；无 key 或调用失败降级本地规则并在徽章上标明'],
        ['15', '开发过程记录', '6 次有意义的提交，docs/devlog.md 记录选题、踩坑与复盘'],
        ['16', '视频与报告', '本报告 + 1~3 分钟演示视频（本人出镜讲解，随作业一并提交）'],
        ['17', '项目发布', 'Gitee 公开仓库 https://gitee.com/jiang-ruilong/jiang-huya-live-210，含完整提交历史'],
        ['18', '扩展', 'AI 智能推荐、四路线图表、骨架屏、滚动渐显、Canvas 验证码、飘屏弹幕、聊天轮询'],
        ['19', '创新', '把“不知道看什么”做成一句大白话的 AI 推荐；后台图表全部手写 SVG 无图表库'],
        ['20', '问答', '报告中说明关键实现与取舍，代码里中文注释解释“为什么这样写”'],
    ],
    widths=[0.9, 3.0, 11.5],
    font_size=8.5,
)

# ==================== 三、网站总体设计 ====================
h('三、网站总体设计', 1)

h('3.1 信息架构', 2)
para('站点按“浏览 → 发现 → 观看 → 管理”的路径组织，五个入口互相连通：')
code('''首页 index.html
 ├── 分类栏（一级/二级）──► 栏目首页 category.html?category=<slug>
 │                              └── 卡片点击 ──► 内容页 detail.html?id=<id>
 ├── AI 智能推荐 ──► 直接跳到 detail.html?id=<id>
 ├── 双榜单 ──► 排行榜 rank.html（榜单行同样可进详情）
 ├── 头部登录/注册 ──► login.html / register.html ──► 个人中心 profile.html
 └── 页脚“后台管理”──► admin/index.html
                          ├── admin/rooms.html    直播间增删改查
                          ├── admin/anchors.html  主播增删改查
                          └── admin/users.html    用户增删改查''')

h('3.2 页面结构与还原思路', 2)
para('首页按虎牙 PC 端自上而下还原：白底粘性头部（左侧 logo、橙底白字的当前项胶囊、分类 mega 下拉、圆角灰搜索框、右侧下载/历史/任务与橙色登录按钮）、'
     '主区大轮播 + 右侧 264px 广告列、AI 智能推荐条、热门分类胶囊条、四个一级板块（每块四列卡片）、双榜单，最后是页脚；'
     '页面右侧固定一条竖排悬浮导航（下载 / 开播 / 合作 / 网游 / 帮助 / 播报 / 客服 / 顶部）。')
figure('index.png', '图 1  首页整体效果（1440 × 2700，由 Edge 无头模式截取）')

h('3.3 目录结构', 2)
code('''jiang-huya-live-210/
├─ index.html category.html detail.html rank.html login.html register.html profile.html
├─ admin/            index.html rooms.html anchors.html users.html
├─ css/              base.css home.css list.css detail.css user.css admin.css
├─ js/               config.js utils.js api.js layout.js
│                    home.js category.js detail.js rank.js auth.js profile.js
│                    admin.js admin-dashboard.js admin-rooms.js admin-anchors.js admin-users.js
├─ img/              logo.svg favicon.svg  icon/sprite.svg icon/empty.svg
│                    cover/*.svg  avatar/*.svg  banner/*.svg
├─ server/           index.js db.js seed.js
│                    lib/（router.js auth.js reply.js） routes/（auth categories rooms rank ai admin）
│                    data/huya.db   tools/（gen-assets.js gen-user-avatars.js build-report.py）
├─ docs/             24001010210-蒋瑞龙-database.md 24001010210-蒋瑞龙-interface.md devlog.md 24001010210-蒋瑞龙-prompt.md
│                    prompts/ai-calls.log  screenshots/*.png  reference/*.png
├─ README.md  package.json  .gitignore  .editorconfig  server.env.example''')
para('约定：首页固定命名为 index.html；图片全部放在 img 下并按用途分子目录；目录名与文件名一律英文小写或小驼峰，不使用中文。', indent=True)

h('3.4 命名规范与规范落地', 2)
bullet('布局选择器：所有页面级布局、组件、状态的 class 与 id 一律以 jiang_ 开头（姓“蒋”的拼音），例如 jiang_header、jiang_room-card、jiang_admin-nav、jiang_player。')
bullet('命名风格：块 + 元素用中划线连接，状态与修饰用 is- 前缀（is-active、is-live、is-self、is-rule），与 BEM 的 block__element--modifier 一致但更适合纯 CSS。')
bullet('设计变量：颜色、圆角、阴影、间距全部收敛到 :root 的自定义属性（--jiang-orange、--jiang-radius-l、--jiang-shadow-1 等），改一处全站生效。')
bullet('学号姓名：每个页面的 <title> 都带“24001010210 蒋瑞龙”，每个文件头部注释写明文件名、作用、作者、学号、班级、日期。')
bullet('JS 命名：模块挂在 window.JiangUtil / JiangApi / JiangAuth / JiangLayout / JiangAdmin 下；函数用动词开头（loadRooms、renderList、bindSearch），常量用大写下划线。')

h('3.5 视觉规范', 2)
table(
    ['项目', '取值', '用途'],
    [
        ['主色', '#FF6A00 橙', '按钮、当前导航项、强调数字、图表主线'],
        ['辅色', '#1F2A37 深灰 / #F5F6F8 浅底', '后台深色侧栏、页面底色'],
        ['文字', '#1B2430 / #5A6572 / #9AA4B2 / #C7CDD6', '四级灰阶，标题到占位符'],
        ['圆角', '6 / 10 / 16 px', '标签、卡片、面板'],
        ['阴影', '0 1px 2px / 0 6px 18px / 0 12px 32px', '卡片常态、hover、模态框'],
        ['栅格', 'max-width 1240px，四列卡片 gap 16px', '全站版心与列表栅格'],
    ],
    widths=[2.4, 5.6, 7.6],
)

# ==================== 四、技术方案与数据设计 ====================
h('四、技术方案与数据设计', 1)

h('4.1 前后端分离的运行方式', 2)
para('项目用一条命令同时起两个进程级服务：API 服务（默认 3000 端口，只提供 /api/* 的 JSON）与静态服务（默认 8090 端口，托管 html/css/js/img）。'
     '前端页面里没有任何写死的数据，全部通过 fetch 调 3000 端口取；两个服务都开了 CORS，所以前端也可以被任意静态服务器托管。'
     '之所以不用 8080，是因为本机 8080 被 Java/Tomcat 课程项目占用，端口冲突时程序会打印友好提示而不是直接崩掉。')
code('''# 安装与运行（不需要 npm install，本项目零第三方依赖）
npm start                 # 等价于 node server/index.js
# → API   http://127.0.0.1:3000/api
# → 前端  http://127.0.0.1:8090/index.html

npm run seed              # 重建数据库并写入演示数据（18 直播间 / 12 主播 / 141 条弹幕 / 14 天统计）''')

h('4.2 数据库设计', 2)
para('数据库为真实落盘的 SQLite 文件 server/data/huya.db，共 8 张表。分类表用 parent_id 自引用实现“一级板块 / 二级品类”两级结构，'
     '这正是首页四大板块、栏目页二级胶囊、后台分类下拉的数据来源。')
table(
    ['表名', '作用', '关键字段'],
    [
        ['users', '用户与管理员', 'username(唯一)、password_hash、salt、nickname、avatar、role(user/admin)、status、created_at'],
        ['categories', '两级分类', 'name、slug(唯一)、parent_id(自引用)、icon、sort'],
        ['anchors', '主播', 'name、avatar、intro、level、fans、created_at'],
        ['rooms', '直播间', 'room_no(唯一)、title、cover、category_id、anchor_id、viewers、likes、status(live/offline)、tags、description、started_at'],
        ['schedules', '节目单', 'room_id、title、start_time、status(live/upcoming/finished)'],
        ['danmaku', '弹幕', 'room_id、user_id、nickname、content、color、created_at'],
        ['follows', '关注关系', 'user_id + room_id 联合唯一、created_at'],
        ['stats_daily', '每日统计', 'stat_date(唯一)、viewers、revenue、new_users'],
    ],
    widths=[2.6, 3.2, 9.6],
    font_size=8.5,
)
para('另外建了 4 个索引（rooms.category_id、rooms.anchor_id、danmaku.room_id、follows.user_id），保证列表与详情页的关联查询在数据量涨上去后仍然走索引。'
     '外键全部开启（PRAGMA foreign_keys = ON），删除主播时若名下还有直播间会被数据库与接口双重拦住。')

h('4.3 接口设计', 2)
para('共 28 个接口，全部 RESTful 风格、统一返回 {code, message, data}：code 为 0 表示成功，非 0 时前端统一弹提示；'
     'HTTP 状态码同时给出语义（200 / 400 / 401 / 403 / 404 / 409 / 500），方便用 curl 直接判断。')
table(
    ['分组', '方法 + 路径', '说明'],
    [
        ['分类', 'GET /api/categories', '返回一级分类树，含 children 与各分类直播间数量'],
        ['直播间', 'GET /api/rooms', '支持 category（一级自动带子类）、keyword、sort=hot|new、page、size'],
        ['直播间', 'GET /api/rooms/:id', '详情：含简介、主播、节目单、最近 20 条弹幕、同分类推荐 4 条、是否已关注'],
        ['直播间', 'GET/POST /api/rooms/:id/danmaku', '读取 / 发送弹幕（发送需登录，内容 1~60 字）'],
        ['直播间', 'POST /api/rooms/:id/follow', '关注与取消关注（幂等切换）'],
        ['关注', 'GET /api/follows', '我的关注列表'],
        ['榜单', 'GET /api/rank?type=viewers|anchors&limit=', '人气榜与主播粉丝榜'],
        ['账号', 'POST /api/auth/register|login', '注册与登录，返回 token 与用户信息'],
        ['账号', 'GET /api/auth/me', '用 token 换当前用户'],
        ['账号', 'PUT /api/auth/profile', '改昵称、改头像'],
        ['账号', 'POST /api/auth/password', '改密码（校验旧密码）'],
        ['AI', 'GET /api/ai/status', '返回模型名与是否已配置 key'],
        ['AI', 'POST /api/ai/recommend', '按一句自然语言描述推荐 3 个在播直播间'],
        ['后台', 'GET /api/admin/stats/overview', '统计卡 + 14 天趋势 + 分类占比 + 热门直播间 + 最新弹幕'],
        ['后台', 'GET/POST/PUT/DELETE /api/admin/rooms', '直播间增删改查（关键词 + 分页）'],
        ['后台', 'GET/POST/PUT/DELETE /api/admin/anchors', '主播增删改查'],
        ['后台', 'GET/POST/PUT/DELETE /api/admin/users', '用户增删改查（内置 admin 受保护）'],
    ],
    widths=[2.0, 6.6, 6.8],
    font_size=8.5,
)
para('错误码约定：4001 参数不合法 / 4010 未登录或过期 / 4030 无权限 / 4040 资源不存在 / 4090 冲突（账号已存在）/ 5000 服务器内部错误。')

h('4.4 鉴权方案', 2)
para('密码用 Node 自带 crypto 的 scrypt 加盐哈希后入库（每个用户独立 salt，校验时用 timingSafeEqual 防时序攻击）；'
     '登录成功签发 token = base64url(载荷) + "." + HMAC-SHA256 签名，载荷里带 userId、role、过期时间（7 天）。'
     '服务端只做签名校验，不存 session，因此前后端彻底分离。前端把 token 存在 localStorage，请求时放在 Authorization: Bearer 头里；'
     '一旦接口返回 4010，前端会清掉本地登录态并派发事件跳登录页，避免死循环。')
code('''// server/lib/auth.js —— 签发与校验
function signToken(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sign = crypto.createHmac('sha256', SECRET).update(body).digest('base64url');
  return `${body}.${sign}`;
}
function parseToken(token) {
  const [body, sign] = String(token || '').split('.');
  if (!body || !sign) return null;
  const expect = crypto.createHmac('sha256', SECRET).update(body).digest('base64url');
  if (!crypto.timingSafeEqual(Buffer.from(sign), Buffer.from(expect))) return null;
  const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  return payload.exp > Date.now() ? payload : null;
}''')

# ==================== 五、关键功能实现 ====================
h('五、关键功能实现', 1)

h('5.1 直播间卡片：一个模板全站复用', 2)
para('首页板块、栏目页列表、AI 推荐、排行榜、详情页推荐位用的是同一张卡片，模板写在工具库里，避免五个地方各写一遍导致样式走样。'
     '卡片的封面用 object-fit: cover 保证不同比例素材都不变形，标题固定两行高度避免卡片高低不齐。')
code('''/* css/base.css —— 卡片骨架 */
.jiang_room-card { display: flex; flex-direction: column; overflow: hidden;
  background: #fff; border-radius: var(--jiang-radius-l); box-shadow: var(--jiang-shadow-1);
  transition: transform .25s ease, box-shadow .25s ease; }
.jiang_room-card:hover { transform: translateY(-4px); box-shadow: var(--jiang-shadow-2); }
.jiang_room-cover { position: relative; aspect-ratio: 16 / 10; overflow: hidden; background: #eef0f4; }
.jiang_room-cover img { width: 100%; height: 100%; object-fit: cover; transition: transform .4s ease; }
.jiang_room-card:hover .jiang_room-cover img { transform: scale(1.04); }
.jiang_room-title { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;
  overflow: hidden; height: 44px; }        /* 两行定高，卡片才对得齐 */''')

h('5.2 列表页：URL 决定一切状态', 2)
para('栏目页把“当前分类、关键词、排序、页码”四个状态全部写进 URL，用 history.replaceState 同步，刷新和分享链接都能还原现场；'
     '请求回来先用骨架屏占位，再渲染卡片，翻页后自动回到列表顶部。')
code('''// js/category.js —— 状态同步与请求
function updateUrl() {
  const params = new URLSearchParams();
  if (state.category) params.set('category', state.category);
  if (state.keyword) params.set('keyword', state.keyword);
  if (state.sort !== 'hot') params.set('sort', state.sort);
  if (state.page > 1) params.set('page', state.page);
  history.replaceState(null, '', params.toString() ? `?${params}` : location.pathname);
}
async function loadList() {
  grid.innerHTML = U.skeletonCards(8);
  const data = await Api.rooms({ category: state.category, keyword: state.keyword,
                                 sort: state.sort, page: state.page, size: 8 });
  grid.innerHTML = data.list.map(U.roomCard).join('') || U.emptyState('这个分类暂时没有在播的直播间');
  pagerHost.innerHTML = U.pager({ page: data.page, totalPages: data.totalPages, total: data.total });
}''')
figure('category.png', '图 2  栏目首页：二级分类胶囊 + 排序 + 四列卡片 + 分页')

h('5.3 详情页：URL 传参 + 飘屏弹幕 + 聊天轮询', 2)
para('详情页只认 URL 上的 id，进页面先按 id 请求 /api/rooms/:id，拿不到就显示空态而不是空白页。'
     '弹幕层用 CSS 关键帧从右往左飘，每条随机纵向位置、随机颜色、随机 6~10 秒时长，动画结束或 12 秒兜底清理节点，'
     '同时在屏条数超过 14 条就暂停生成，防止低配机器掉帧。聊天面板每 10 秒轮询一次新弹幕，页面不可见时跳过请求。')
code('''// js/detail.js —— 生成一条飘屏弹幕
function spawnDanmaku() {
  if (state.danmakuPausedCurrent() ) return;
  const el = document.createElement('div');
  el.className = 'jiang_danmaku-item';
  el.textContent = pick(DANMAKU_POOL);
  el.style.top = `${6 + Math.random() * 72}%`;
  el.style.color = pick(COLORS);
  el.style.animationDuration = `${6 + Math.random() * 4}s`;
  el.addEventListener('animationend', () => el.remove());
  layer.appendChild(el);
  setTimeout(() => el.remove(), 12000);       // 兜底，防止动画被打断后残留
}''')
figure('detail.png', '图 3  内容页：播放器 + 飘屏弹幕 + 节目单 + 主播卡 + 右侧弹幕聊天')

h('5.4 登录注册：Canvas 验证码与密码强度', 2)
para('验证码不是图片而是用 Canvas 现画：4 位随机字符（去掉了 0/O、1/I 这类易混字符）+ 6 条干扰线 + 24 个干扰点，'
     '每个字符随机旋转、随机字号、随机橙色系色相，点“换一张”或点验证码本身即可重绘。'
     '注册页的密码强度条按长度、字母、数字、符号打四档分数，实时变色。登录成功后按 ?redirect= 回跳，管理员默认进后台。')
code('''// js/auth.js —— Canvas 图形验证码
function createCaptcha(canvas, state) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXY3456789';
  state.code = Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#f7f8fa';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  state.code.split('').forEach((ch, i) => {
    ctx.save();
    ctx.translate(28 + i * 30, 30);
    ctx.rotate((Math.random() - 0.5) * 0.5);
    ctx.font = `${22 + Math.random() * 6}px Consolas, monospace`;
    ctx.fillStyle = `hsl(${20 + Math.random() * 20}, 85%, ${45 + Math.random() * 10}%)`;
    ctx.fillText(ch, 0, 0);
    ctx.restore();
  });
  for (let i = 0; i < 6; i++) { /* 6 条干扰线 + 24 个干扰点，略 */ }
}''')
figure('login.png', '图 4  登录页：左右分栏 + Canvas 验证码 + 演示账号一键填充')

h('5.5 个人中心：资料、头像、关注、密码', 2)
para('个人中心四个面板（账号资料 / 我的关注 / 账号安全）用 Tab 切换，数据全部来自 /api/auth/me 与 /api/follows；'
     '头像从 6 个自绘抽象头像里挑，保存时只提交头像相对路径；改密码必须先验旧密码，成功后清掉本地登录态重新登录。')
figure('profile.png', '图 5  个人设置（我的）：资料卡 + 改昵称改头像 + 关注/密码面板')

h('5.6 后台：拦截、三实体 CRUD 与手写 SVG 图表', 2)
para('后台四个页面共用一个 admin.js：进页面先判本地角色，不是管理员就把整页换成拦截页（不渲染任何数据），'
     '同时后端每个 /api/admin/* 接口都再校验一次，前端拦截只是体验，真正的安全在后端。'
     '三个实体页结构一致：搜索框（输入 420ms 防抖自动查）、新增按钮、表格、分页；弹窗表单提交时按钮转“提交中”，'
     '后端返回的错误信息直接写在表单底部。')
code('''// js/admin.js —— 折线图：Catmull-Rom 转贝塞尔，再描边生长
function lineChart(host, data, opts) {
  const pts = data.map((d, i) => ({ x: padLeft + i * stepX, y: baseY - d.viewers / max * innerH }));
  let d = `M${pts[0].x},${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {          // 平滑路径
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    d += ` C${p1.x + (p2.x - p0.x) / 6},${p1.y + (p2.y - p0.y) / 6}` +
         ` ${p2.x - (p3.x - p1.x) / 6},${p2.y - (p3.y - p1.y) / 6} ${p2.x},${p2.y}`;
  }
  // 先量总长度写进 stroke-dasharray，再归零 offset，就得到“从左往右画出来”的动画
  const len = line.getTotalLength();
  line.style.strokeDasharray = len;
  line.style.strokeDashoffset = len;
  requestAnimationFrame(() => { line.style.strokeDashoffset = 0; });
}''')
figure('admin-index.png', '图 6  后台数据概览：4 张统计卡 + 14 天折线 + 分类环形 + 热门柱状 + 最新弹幕')
figure('admin-rooms.png', '图 7  后台直播间管理：搜索 + 分页 + 行内编辑删除 + 状态徽章')

h('5.7 AI 智能推荐：服务端真调 DeepSeek', 2)
para('首页的“AI 帮你想看什么”是真调用：前端把一句大白话发给 /api/ai/recommend，后端先查出 12 个在播直播间作为候选，'
     '拼成中文提示词要求模型只返回 JSON（picks 里写 id 与推荐理由，再加一句整体 summary），再用 response_format=json_object 降低解析失败率。'
     '模型返回后按 id 回填数据库里的封面、人气、分类，前端渲染三张卡并在徽章上标明“DeepSeek 已就绪 · 1318ms”。'
     '没有 key 或调用超时（20 秒）时，自动降级为本地关键词规则打分，并把徽章换成灰色“本地规则推荐”，功能不中断。')
code('''// server/routes/ai.js —— 提示词与调用（节选）
const messages = [
  { role: 'system', content: '你是虎牙直播的推荐助手，只输出 JSON，不要解释。' },
  { role: 'user', content: `用户说：${mood}\\n候选直播间：${list}\\n
请挑选 3 个最合适的，输出 {"picks":[{"id":数字,"reason":"不超过20字"}],"summary":"不超过30字"}` },
];
const response = await fetch('https://api.deepseek.com/chat/completions', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}` },
  body: JSON.stringify({ model, messages, response_format: { type: 'json_object' } }),
  signal: AbortSignal.timeout(20000),
});''')

# ==================== 六、测试与运行 ====================
h('六、测试、运行与发布', 1)

h('6.1 运行步骤', 2)
table(
    ['步骤', '命令', '预期结果'],
    [
        ['1. 准备数据', 'npm run seed', '重建 server/data/huya.db，打印各表条数（18 直播间 / 141 弹幕 / 12 主播）'],
        ['2. 配置 AI（可选）', '在项目根建 server.env 或 server/.env，写 DEEPSEEK_API_KEY=…', '不配置也能跑，AI 区自动用本地规则'],
        ['3. 启动', 'npm start', 'API 3000、前端 8090，控制台打印两个地址'],
        ['4. 打开', 'http://127.0.0.1:8090/index.html', '首页正常渲染，卡片来自接口'],
        ['5. 登录后台', 'admin / admin123', '跳转 admin/index.html，统计卡与三个图表有数'],
    ],
    widths=[2.6, 6.8, 6.0],
    font_size=9,
)

h('6.2 功能与兼容性测试', 2)
table(
    ['测试项', '方法', '结果'],
    [
        ['接口连通与字段', 'curl 逐个请求 28 个接口，核对 code/data 与 camelCase 字段', '全部通过；未带 token 访问后台接口返回 4010'],
        ['登录与鉴权', '错误密码、空验证码、正常登录、token 过期', '分别给出对应提示；过期后自动跳登录页'],
        ['后台拦截', '不登录直接访问 admin/index.html', '整页替换为拦截页，不去请求任何数据接口'],
        ['增删改查', '三个实体各做新建、编辑、删除、搜索、翻页', '通过；删除有直播间的主播被后端拦下并给出原因'],
        ['列表与分页', '分类筛选、关键词搜索、排序、翻页、清空搜索', '通过；URL 与列表状态始终一致'],
        ['图表数据真实性', '把 stats_daily 改一行再刷新后台', '图表与合计随之变化，证明不是写死的'],
        ['AI 调用', '配 key 与不配 key 各问一次', '分别返回 source=llm（1318ms）与 source=rule'],
        ['不同视口', '1440 / 1200 / 980 / 640 四档宽度', '四列→三列→两列→单列，头部与悬浮导航不重叠'],
        ['浏览器', 'Edge 与 Chrome 最新版', '布局、动画、Canvas 验证码一致'],
    ],
    widths=[2.8, 7.0, 5.6],
    font_size=8.5,
)

h('6.3 发布', 2)
para('代码托管在 Gitee 公开仓库：https://gitee.com/jiang-ruilong/jiang-huya-live-210 。仓库为 Public，任何人可直接访问查看完整提交历史与全部源码；'
     '本地跑起来只需 Node 18 以上（本项目用到 node:sqlite，实际要求 22.5 以上），无需安装任何第三方依赖。'
     '因为课程演示环境不便对外开放公网，所以未做线上部署；如果要发布，把 server 目录丢到任意支持 Node 的云主机、执行 npm start 并把 8090 端口映射出去即可。')

# ==================== 七、Git 记录 ====================
h('七、Git 开发过程记录', 1)
para('提交不是一次性 push 完事，而是按真实的开发节奏分成 6 次，每次只做一个层次的功能，message 使用“动词 + 范围 + 内容”的中文描述：')
table(
    ['#', '提交信息', '主要内容'],
    [
        ['1', '工程骨架：目录结构、规范图标素材与数据库设计', '确定 11 页清单、目录约定、命名规范，手写 SVG 素材生成器，打通 SQLite 建表'],
        ['2', '后端与数据库：8 张表、28 个接口、统一响应与鉴权', '原生 http 路由、scrypt + token 鉴权、分类/直播间/榜单/后台接口'],
        ['3', '前端公共层与本地素材：设计变量、工具库、布局与 API 封装', 'base.css 设计体系、utils/api/layout 三个公共脚本、按钮/卡片/骨架屏等组件'],
        ['4', '前台七个页面：首页、栏目页、内容页、榜单、登录注册与个人中心', '轮播、AI 推荐条、分类板块、详情弹幕、验证码、个人资料'],
        ['5', '后台管理与文档：数据概览手写 SVG 图表、三个实体管理页、README 与四份设计文档', '统计卡、折线/环形/柱状图、三实体 CRUD、文档与 11 张页面截图'],
        ['6', '配置读取兼容 server.env：Windows 下不便新建点开头文件也能让 AI key 生效', 'loadEnv 按 server/.env → server.env → .env 顺序探测'],
    ],
    widths=[0.9, 5.8, 8.7],
    font_size=8.5,
)
para('详细的踩坑与取舍记录在 docs/devlog.md，其中包括：80/8080 端口被 Java 占用后改用 8090、'
     '图表与页面 CSS 类名对不齐导致的整页错乱、无头浏览器截图时动画被冻结在中间帧、以及 token 存进 localStorage 时忘记 JSON.stringify 导致的连环 4010。')

# ==================== 八、AI 使用说明 ====================
h('八、AI 工具使用说明', 1)
para('本次开发使用了 AI 工具辅助，具体分两类，都如实记录：')

h('8.1 开发过程使用的 AI（工具属性）', 2)
bullet('用 AI 生成手绘 SVG 素材的生成脚本（24 张封面、14 个头像、4 张 banner、logo 与 favicon），我审过每个 SVG 的结构，保证无文字、无截图。')
bullet('用 AI 帮我梳理虎牙 PC 端的结构与设计变量，但取舍由我定：主色沿用我四级项目里的橙色，分类体系沿用虎牙真实的四大板块。')
bullet('排版与文案校对：报告与 README 的中文表述、错别字与语句顺序。')
bullet('排错：图表整页错乱、动画在截图里冻住、token 存 localStorage 报 4010 这类问题，我把现象与代码贴给 AI 一起定位，最终改法由我确认后落地。')
para('完整的开发类提示词记录在 docs/提示词记录.md（A1–A14，含我让 AI 写素材生成器、解释 stroke-dasharray 动画原理、排查 4010 的原始问法），'
     '共 14 条，超过课程要求的 10 条。')

h('8.2 站点内实现的 AI 功能（产品属性）', 2)
para('首页的“AI 帮你想看什么”是站点自己的 AI 功能：用户输入一句自然语言（例如“想放松一下看会儿吃鸡”），'
     '后端调用 DeepSeek 的 chat completions 接口，让模型从当前在播的直播间里挑 3 个并说明理由，前端渲染成推荐卡。'
     '每次调用的提示词、耗时、token 数与模型原样返回都追加写入 docs/prompts/ai-calls.log，可复查（B1–B4 共 4 组站点提示词与真实返回）。'
     '这样做的好处是：即使评阅时我的 key 失效或断网，站点也会自动降级成本地规则推荐并在页面上标注，不会出现空白或报错。')

# ==================== 九、项目总结 ====================
h('九、项目总结', 1)

h('9.1 实施心得', 2)
para('这次最大的收获不是把页面堆出来，而是把“数据从哪来、怎么流到页面”这件事理顺。前两周我一直在纠结样式，'
     '结果做到详情页时发现：列表页是写死的假数据，详情页根本没法按 id 取内容。于是停下来先把 8 张表和接口定下来，'
     '再回头改列表页，反而后面五个页面都是复制粘贴改字段，速度一下子提上来。教训是——先定数据契约，再写界面。')
para('第二个体会是“一致”比“花哨”值钱。橙色主色、三档圆角、四级灰阶、四列栅格这些一开始定死，后面加页面几乎不用再想配色；'
     '反过来，排行榜页我一开始自己另写了一套领奖台结构，没对齐 CSS 里的类名，结果封面图按原尺寸铺满整页，'
     '排查了半小时才发现是 js 和 css 各说各话。后面就养成习惯：先把类名写进 CSS 再写 JS。')
para('第三个是 AI 的定位。它很擅长写“我大致知道怎么写但懒得敲”的东西（SVG 生成器、贝塞尔平滑、Canvas 干扰线），'
     '也很擅长在我卡住时给排查方向；但它给的东西必须自己跑一遍、按项目规范重写，尤其是命名和数据字段。')

h('9.2 存在的不足', 2)
bullet('播放器是模拟的：没有接真实流媒体（课程环境不便引入第三方播放器），用封面 + 计时条 + 飘屏弹幕还原观看体验，属于“表现层模拟”。')
bullet('弹幕是 10 秒轮询而不是长连接，多人同时发言时延迟明显，更好的做法是 WebSocket 或 SSE。')
bullet('后台的新增/编辑表单是手写 HTML 字符串拼接，字段多了以后可维护性一般，可以抽成字段配置驱动。')
bullet('移动端只做到响应式适配到 640px，没有做独立的移动端页面或手势优化。')

h('9.3 后续可以做的', 2)
bullet('把弹幕改成 WebSocket，加在线人数实时推送，让“直播感”更真实。')
bullet('后台加图片上传（当前封面是选已有素材路径），并给封面加裁剪预览。')
bullet('AI 推荐加上“基于我的关注与观看历史”的个性化输入，而不是只靠一句自然语言。')

doc.add_paragraph()
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
r = p.add_run('蒋瑞龙　24001010210　24002 班')
r.font.size = Pt(10.5)
r.bold = True
r.font.name = '宋体'
r._element.rPr.rFonts.set(qn('w:eastAsia'), '宋体')
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
r = p.add_run('2026 年 11 月 26 日')
r.font.size = Pt(10.5)
r.font.name = '宋体'
r._element.rPr.rFonts.set(qn('w:eastAsia'), '宋体')

os.makedirs(os.path.dirname(OUT), exist_ok=True)
doc.save(OUT)
print('已生成：', OUT)
print('段落数：', len(doc.paragraphs), ' 表格数：', len(doc.tables))
