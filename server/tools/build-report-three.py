"""
文件名：server/tools/build-report-three.py
作用：按课程模板《高级网页设计I 三级项目报告2026.doc》原结构生成 Word 报告
     ——  一、二、三 三章、2.1.1–2.1.6 / 2.2.1–2.2.7 小节标题与模板一字不差，只填空与贴图
项目：虎牙直播 PC 网站 · 高级网页设计I 三级项目
作者：蒋瑞龙    学号：24001010210    班级：24002
日期：2026-11-29

用法：
  python server/tools/build-report-three.py
产物：
  docs/24001010210-蒋瑞龙-三级项目报告.docx
"""

import os
import datetime

from PIL import Image
from docx import Document
from docx.shared import Cm, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SHOTS = os.path.join(ROOT, "docs", "screenshots")
REF = os.path.join(ROOT, "docs", "reference")
OUT = os.path.join(ROOT, "docs", "24001010210-蒋瑞龙-三级项目报告.docx")

STUDENT_NO = "24001010210"
NAME = "蒋瑞龙"
CLASS_NO = "24002"
GITEE = "https://gitee.com/jiang-ruilong/jiang-huya-live-210"

CONTENT_WIDTH_CM = 15.6   # 版心宽度：A4 21cm − 左右各 2.7cm


# ---------------------------------------------------------------- 基础排版
def set_cn_font(run, cn="宋体", en="Times New Roman", size=10.5, bold=False, color=None):
    run.font.name = en
    run.font.size = Pt(size)
    run.font.bold = bold
    run._element.rPr.rFonts.set(qn("w:eastAsia"), cn)
    if color:
        run.font.color.rgb = RGBColor(*color)


def body(doc, text="", size=10.5, cn="宋体", bold=False, align=None,
         space_before=0, space_after=6, indent=True, color=None, line=1.5):
    p = doc.add_paragraph()
    if align is not None:
        p.alignment = align
    pf = p.paragraph_format
    pf.space_before = Pt(space_before)
    pf.space_after = Pt(space_after)
    pf.line_spacing = line
    if indent:
        pf.first_line_indent = Pt(size * 2)
    run = p.add_run(text)
    set_cn_font(run, cn=cn, size=size, bold=bold, color=color)
    return p


def heading(doc, text, level=1):
    """一、/2.1/2.1.1 三级标题，不用 Word 内置样式，避免模板里出现自动编号"""
    sizes = {1: 15, 2: 13, 3: 11.5}
    p = doc.add_paragraph()
    pf = p.paragraph_format
    pf.space_before = Pt(16 if level == 1 else 12)
    pf.space_after = Pt(8)
    pf.line_spacing = 1.4
    pf.keep_with_next = True
    run = p.add_run(text)
    set_cn_font(run, cn="黑体", en="黑体", size=sizes[level], bold=True)
    # 写入大纲级别（不改内置样式，避免自动编号），让 Word 导航窗格/目录能识别层级
    pPr = p._p.get_or_add_pPr()
    lvl = OxmlElement("w:outlineLvl")
    lvl.set(qn("w:val"), str(level - 1))
    pPr.append(lvl)
    return p


def shade(cell, hex_color):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), hex_color)
    tc_pr.append(shd)


MAX_IMAGE_HEIGHT_CM = 16.8   # 版心净高约 25cm，留出上方标签与下方图注的空间


def put_image(doc, filename, width_cm=CONTENT_WIDTH_CM, folder=None):
    """按宽度插图；若算出的高度超过版心，则反过来按高度缩放，避免整页溢出"""
    path = os.path.join(folder or SHOTS, filename)
    if not os.path.exists(path):
        raise FileNotFoundError(path)
    with Image.open(path) as probe:
        img_w, img_h = probe.size
    height_cm = width_cm * img_h / img_w
    if height_cm > MAX_IMAGE_HEIGHT_CM:
        width_cm = MAX_IMAGE_HEIGHT_CM * img_w / img_h
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(4)
    p.paragraph_format.space_after = Pt(4)
    p.add_run().add_picture(path, width=Cm(width_cm))
    return p



def add_table(doc, headers, rows, widths, header_fill="F5F6F8"):
    """多列表格：首行表头加底色加粗，单元格 9.5pt，行高紧凑，宽度按 Cm 分配"""
    table = doc.add_table(rows=len(rows) + 1, cols=len(headers))
    table.style = "Table Grid"
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    for c, w in enumerate(widths):
        table.columns[c].width = Cm(w)
    # 表头跨页重复
    trPr = table.rows[0]._tr.get_or_add_trPr()
    tblHeader = OxmlElement("w:tblHeader")
    tblHeader.set(qn("w:val"), "true")
    trPr.append(tblHeader)
    for c, text in enumerate(headers):
        cell = table.rows[0].cells[c]
        cell.width = Cm(widths[c])
        shade(cell, header_fill)
        p = cell.paragraphs[0]
        p.paragraph_format.space_before = Pt(2)
        p.paragraph_format.space_after = Pt(2)
        r = p.add_run(text)
        set_cn_font(r, cn="黑体", en="黑体", size=9.5, bold=True)
    for i, row in enumerate(rows, start=1):
        for c, text in enumerate(row):
            cell = table.rows[i].cells[c]
            cell.width = Cm(widths[c])
            p = cell.paragraphs[0]
            p.paragraph_format.space_before = Pt(2)
            p.paragraph_format.space_after = Pt(2)
            p.paragraph_format.line_spacing = 1.25
            r = p.add_run(str(text))
            set_cn_font(r, size=9.5)
    note_after = doc.add_paragraph()
    note_after.paragraph_format.space_before = Pt(2)
    note_after.paragraph_format.space_after = Pt(2)
    return table


def label(doc, text):
    """模板里的占位标签，例如「首页原图」「接口测试截图」"""
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(10)
    p.paragraph_format.space_after = Pt(2)
    p.paragraph_format.keep_with_next = True
    run = p.add_run(text)
    set_cn_font(run, cn="黑体", en="黑体", size=10.5, bold=True, color=(0x33, 0x33, 0x33))
    return p


def caption(doc, text):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(2)
    p.paragraph_format.space_after = Pt(10)
    run = p.add_run(text)
    set_cn_font(run, size=9, color=(0x77, 0x7F, 0x8C))
    return p


def note(doc, text):
    """每张实现图下的一句话说明（对应小节标题里的「与说明」）"""
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(8)
    p.paragraph_format.line_spacing = 1.4
    run = p.add_run(text)
    set_cn_font(run, size=9.5, color=(0x55, 0x5F, 0x70))
    return p


# ---------------------------------------------------------------- 页面设置
doc = Document()

sec = doc.sections[0]
sec.page_width = Cm(21)
sec.page_height = Cm(29.7)
sec.left_margin = Cm(2.7)
sec.right_margin = Cm(2.7)
sec.top_margin = Cm(2.4)
sec.bottom_margin = Cm(2.2)

normal = doc.styles["Normal"]
normal.font.name = "Times New Roman"
normal.font.size = Pt(10.5)
normal._element.rPr.rFonts.set(qn("w:eastAsia"), "宋体")
normal.paragraph_format.line_spacing = 1.5

# 页脚：左边署名，右边页码
footer_p = sec.footer.paragraphs[0]
footer_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
fr = footer_p.add_run(f"{STUDENT_NO} {NAME} · 高级网页设计I 三级项目 · 虎牙直播 PC 网站　—　第 ")
set_cn_font(fr, size=8.5, color=(0x88, 0x8F, 0x9C))
fld = OxmlElement("w:fldSimple")
fld.set(qn("w:instr"), "PAGE")
footer_p._p.append(fld)
fr2 = footer_p.add_run(" 页")
set_cn_font(fr2, size=8.5, color=(0x88, 0x8F, 0x9C))


# ---------------------------------------------------------------- 封面
for _ in range(3):
    doc.add_paragraph()

p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run("《高级网页设计I》")
set_cn_font(r, cn="黑体", en="黑体", size=26, bold=True)

p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
p.paragraph_format.space_before = Pt(18)
r = p.add_run("三级项目 项目报告")
set_cn_font(r, cn="黑体", en="黑体", size=20, bold=True)

for _ in range(3):
    doc.add_paragraph()

info = doc.add_table(rows=2, cols=2)
info.alignment = WD_TABLE_ALIGNMENT.CENTER
info.autofit = False
for row, (k, v) in enumerate([("学号", STUDENT_NO), ("姓名", NAME)]):
    info.columns[0].width = Cm(3.2)
    info.columns[1].width = Cm(7.4)
    c0, c1 = info.rows[row].cells
    c0.width = Cm(3.2)
    c1.width = Cm(7.4)
    p0 = c0.paragraphs[0]
    p0.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    r0 = p0.add_run(f"{k}：")
    set_cn_font(r0, cn="黑体", en="黑体", size=14, bold=True)
    p1 = c1.paragraphs[0]
    r1 = p1.add_run(f"　{v}")
    set_cn_font(r1, size=14)

p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
p.paragraph_format.space_before = Pt(120)
r = p.add_run(f"班级：{CLASS_NO}　　　2026 年 11 月")
set_cn_font(r, size=12, color=(0x44, 0x4C, 0x5A))

doc.add_page_break()


# ---------------------------------------------------------------- 一、项目需求和实现
heading(doc, "一、项目需求和实现", 1)

ROWS = [
    ("项目名称", "虎牙直播的模仿与制作"),
    ("选题来源", "☑ 给定题目　　□ 自拟题目"),
    ("所选端", "☑ PC 端　　□ 移动端"),
    ("后端路径", "☑ 全栈（Node 原生 http + SQLite 真库）　　□ Baas　　□ mock"),
    ("AI 编程工具", "DeepSeek Harness（DSH）桌面端，模型 DeepSeek-V4.1-Flash"),
    ("使用大模型", "DeepSeek-chat：站点首页「AI 帮你想看什么」真实调用，不是前端写死的假数据"),
    ("发布地址", GITEE + "（Public，多次提交全部带 feat/fix/docs 前缀）"),
    ("前台页面数量", "8 个（首页、栏目/列表、内容/详情、排行榜、主播主页、登录、注册、个人中心）"),
    ("JavaScript效果数量和名称", "8 个，包括：① 首页大图轮播 ② 分类下拉面板 ③ 列表筛选/排序/分页 ④ 骨架屏加载 "
                              "⑤ 详情页飘屏弹幕 ⑥ 聊天室 10 秒轮询 ⑦ Canvas 图形验证码 ⑧ 数字滚动与滚动渐显"),
    ("动画数量", "5 处：直播中徽标脉冲、骨架屏 shimmer、弹幕横向位移、卡片 hover 过渡、后台图表描边生长"),
    ("前端使用接口数量", "29 个（前台 16 个 + 后台 13 个，均为 fetch 调用后端真实接口）"),
    ("后台管理实体数量", "3 个实体（直播间 / 主播 / 用户）+ 数据概览仪表盘"),
    ("扩展功能或技术", "手写 SVG 图表（折线/环形/柱状，非 ECharts）、40 个 SVG sprite 图标、Canvas 验证码、"
                  "scrypt 加盐哈希 + HMAC 签名 token、DeepSeek LLM 推荐、骨架屏与图片懒加载"),
    ("开发起止时间", "2026 年 11 月 26 日　至　　2026 年 11 月 30 日"),
]

table = doc.add_table(rows=len(ROWS), cols=2)
table.style = "Table Grid"
table.alignment = WD_TABLE_ALIGNMENT.CENTER
table.autofit = False
for index, (key, value) in enumerate(ROWS):
    cells = table.rows[index].cells
    cells[0].width = Cm(4.2)
    cells[1].width = Cm(11.4)
    pk = cells[0].paragraphs[0]
    pk.paragraph_format.space_before = Pt(3)
    pk.paragraph_format.space_after = Pt(3)
    rk = pk.add_run(key)
    set_cn_font(rk, cn="黑体", en="黑体", size=10, bold=True)
    shade(cells[0], "F5F6F8")

    pv = cells[1].paragraphs[0]
    pv.paragraph_format.space_before = Pt(3)
    pv.paragraph_format.space_after = Pt(3)
    pv.paragraph_format.line_spacing = 1.3
    rv = pv.add_run(value)
    set_cn_font(rv, size=10)

note(doc, "说明：选题取自课程给定题目库中的「虎牙直播」，与本人四级项目《虎牙直播网页元素设计》题材保持一致；"
          "整站为还原虎牙直播官网信息架构与视觉语言而做，未使用任何原型工具生成的页面代码。")


# ---------------------------------------------------------------- 二、项目实现与发布
heading(doc, "二、项目实现与发布", 1)
heading(doc, "2.1　页面截图与说明（一个页面有原图)", 2)

# 2.1.1 首页
heading(doc, "2.1.1　首页", 3)
label(doc, "首页原图")
put_image(doc, "huya-home-01.png", folder=REF)
caption(doc, "图 2-1-1　虎牙直播官网首页（参考原图，2026-11-26 截取）")
doc.add_page_break()
label(doc, "首页实现图")
put_image(doc, "index-top.png")
caption(doc, "图 2-1-2　本项目的 index.html 首页（首屏）")
note(doc, "实现要点：白底吸顶头部（当前栏目为橙色胶囊）、圆角搜索框、右侧竖排悬浮导航；"
          "主区轮播 + 左右广告位；「AI 帮你想看什么」实时调用 DeepSeek 接口给出推荐理由；"
          "四个一级板块各 4 张直播卡；底部人气飙升榜与主播粉丝榜，数据均来自后端接口。")

# 2.1.2 栏目 / 列表页
heading(doc, "2.1.2　栏目 / 列表页", 3)
label(doc, "栏目 / 列表页实现图")
put_image(doc, "category.png", width_cm=15.0)
caption(doc, "图 2-1-3　category.html 栏目首页（一级/二级分类 + 关键词 + 排序 + 分页）")
note(doc, "实现要点：标题与统计数字直接来自 /api/categories 与 /api/rooms，"
          "切换一级分类会连带其二级分类；搜索词、排序方式、页码全部同步到地址栏，刷新后状态不丢。")

# 2.1.3 内容 / 详情页
heading(doc, "2.1.3　内容 / 详情页", 3)
label(doc, "内容 / 详情页实现图")
put_image(doc, "detail.png", width_cm=15.0)
caption(doc, "图 2-1-4　detail.html 直播间详情（按 URL 的 ?id= 加载）")
note(doc, "实现要点：地址栏是 detail.html?id=7 这种形式，页面读取 id 再请求 /api/rooms/:id；"
          "内容比列表页多出播放器、飘屏弹幕、节目单、主播资料、聊天室（10 秒轮询）与同分类推荐。")

# 2.1.4 个人中心（我的）
heading(doc, "2.1.4　个人中心（我的）", 3)
label(doc, "个人中心（我的）实现图")
put_image(doc, "profile.png", width_cm=14.6)
caption(doc, "图 2-1-5　profile.html 个人中心（账号资料 / 我的关注 / 账号安全）")
note(doc, "实现要点：未登录访问会先拦截并跳登录页；三个 tab 都是真实数据——资料来自 /api/auth/me，"
          "关注列表来自 /api/follows，改昵称头像走 /api/auth/profile，改密码走 /api/auth/password。")

# 2.1.5 登录 / 注册页
heading(doc, "2.1.5　登录 / 注册页", 3)
label(doc, "登录 / 注册页实现图")
put_image(doc, "login.png", width_cm=14.6)
caption(doc, "图 2-1-6　login.html 登录页（Canvas 图形验证码 + 演示账号一键填充）")
put_image(doc, "register.png", width_cm=14.6)
caption(doc, "图 2-1-7　register.html 注册页（账号规则校验 + 密码强度条）")
note(doc, "实现要点：登录密码不做明文比对，后端用 scrypt 加盐哈希校验，并通过 HMAC-SHA256 签发 7 天有效期的 token；"
          "验证码用 Canvas 现场绘制（随机字符 + 干扰线 + 干扰点），两项高阶能力都做了。")

# 2.1.6 其他页面
heading(doc, "2.1.6　其他页面", 3)
label(doc, "其他页面实现图（如LLM调用）")
put_image(doc, "shot-llm.png")
caption(doc, "图 2-1-8　首页「AI 帮你想看什么」——真实调用 DeepSeek 接口并回显 source=llm")
put_image(doc, "rank.png", width_cm=14.6)
caption(doc, "图 2-1-9　rank.html 排行榜（人气榜 / 粉丝榜，前三名领奖台 + 完整榜单）")
put_image(doc, "anchor.png", width_cm=14.6)
caption(doc, "图 2-1-10　anchor.html 主播主页（按 ?id= 加载主播资料与名下直播间）")
note(doc, "实现要点：AI 区把用户的一句话需求拼进提示词发给 DeepSeek，要求只返回 JSON，"
          "前端把模型挑选的直播间和理由渲染成卡片；模型不可用时自动降级为本地规则推荐，并在徽标上标明来源。")


# ---------------------------------------------------------------- 2.2 其他佐证截图
heading(doc, "2.2　其他佐证截图", 2)

heading(doc, "2.2.1　项目目录结构", 3)
label(doc, "项目目录结构截图")
put_image(doc, "shot-tree.png", width_cm=14.6)
caption(doc, "图 2-2-1　tree /F 实况（长目录折叠）：无中文目录、无中文文件名，首页为 index.html")

heading(doc, "2.2.2　提示词记录文件", 3)
label(doc, "提示词记录文件截图")
put_image(doc, "shot-prompt.png", width_cm=14.6)
caption(doc, "图 2-2-2　docs/24001010210-蒋瑞龙-prompt.md（14 条开发提示词 + 4 条站点内模型调用）")

heading(doc, "2.2.3　数据库记录 / 数据文件", 3)
label(doc, "数据库表与测试数据截图")
put_image(doc, "shot-db.png", width_cm=14.6)
caption(doc, "图 2-2-3　SQLite 实况：8 张表、364 行数据（node server/tools/show-db.js 输出）")
note(doc, "可重建：执行 sqlite3 huya.db < docs/24001010210-蒋瑞龙.sql 即可得到同样的库，"
          "字段说明见 docs/24001010210-蒋瑞龙-database.md。")

heading(doc, "2.2.4　接口测试", 3)
label(doc, "接口测试截图")
put_image(doc, "shot-api.png", width_cm=14.6)
caption(doc, "图 2-2-4　curl 实测：列表/详情正常返回，未带 token 访问后台接口返回 401 + code 4010")

heading(doc, "2.2.5　后台管理与仪表盘", 3)
label(doc, "后台管理 / 仪表盘截图")
put_image(doc, "admin-index.png", width_cm=14.6)
caption(doc, "图 2-2-5　admin/index.html 数据概览（折线/环形/柱状三张图表都由接口数据驱动）")
put_image(doc, "admin-rooms.png", width_cm=14.6)
caption(doc, "图 2-2-6　admin/rooms.html 直播间管理（搜索 + 分页 + 增删改）")

heading(doc, "2.2.6　项目发布(二选一）", 3)
label(doc, "Git 提交记录截图")
put_image(doc, "shot-git.png", width_cm=14.6)
caption(doc, "图 2-2-7　git log：按「骨架 → 后端 → 前端公共层 → 前台页面 → 后台与文档」分阶段提交，每条都带 feat/fix/docs 前缀")
label(doc, "发布网址在线访问截图")
put_image(doc, "publish-gitee.png", width_cm=14.6)
caption(doc, f"图 2-2-8　{GITEE}（Public 仓库，未登录即可访问）")

heading(doc, "2.2.7　AI 工具使用过程", 3)
label(doc, "AI 工具使用截图")
put_image(doc, "shot-ai-tool.png", width_cm=14.6)
caption(doc, "图 2-2-9　使用 DeepSeek Harness 进行需求拆解、代码生成与截图验收的过程")


# ---------------------------------------------------------------- 三、AI 使用说明与项目总结
doc.add_page_break()
heading(doc, "三、AI 使用说明与项目总结", 1)

heading(doc, "（一）AI 使用说明", 2)
body(doc, "本项目全程使用 DeepSeek Harness（DSH）桌面端配合 DeepSeek-V4.1-Flash 模型辅助开发，"
          "AI 承担的角色是「结对程序员 + 验收员」，而不是整站生成器：需求拆解、目录与命名约定、"
          "接口设计、样式排错、截图比对都由对话驱动，代码最终由我审阅后提交。")
body(doc, "具体分工上，AI 主要做了四类事：一是把课程要求拆成可执行的清单（20 个评分项逐条对应到功能点）；"
          "二是生成重复度高的骨架代码，例如 8 张表的建表语句、统一响应封装、四十个 SVG 图标的 sprite；"
          "三是排查视觉问题，例如截图里「数字滚动停在中间」「图表柱状只有几个像素」，"
          "最终定位到无头浏览器虚拟时间冻结动画，改为开启减弱动画后复核；"
          "四是整理文档，把提交记录、接口清单、提示词流水整理成报告素材。")
body(doc, "有两类事情坚持自己做：一是所有与「我这个人」绑定的内容——选题理由、项目总结、答辩口径；"
          "二是所有涉及数据正确性的判断，例如主播删除前的直播间校验、后台账号不可被降权，"
          "都由我先想清楚规则再让 AI 落代码。完整提示词记录见 docs/24001010210-蒋瑞龙-prompt.md，"
          "共 14 条开发类提示词，每条都写了「提示词原文 → 我让它做了什么 → 结果」。")
body(doc, "站点内还接了真实的 LLM 能力：首页「AI 帮你想看什么」把用户的一句话需求拼进提示词发给 DeepSeek，"
          "要求模型从在播直播间里挑 3 个并给出推荐理由，返回 JSON 后前端渲染；"
          "没有配置 Key 时自动降级为本地关键词打分，并在徽标上明确标注来源，避免「假装调用」。")

doc.add_page_break()
heading(doc, "（二）JavaScript 效果与动画清单", 2)
body(doc, "评分项要求 JS 效果写清用途与触发方式、动画标注触发与时长缓动，这里逐条列出，便于对照源码。")

add_table(
    doc,
    ["#", "JS 效果", "用途", "触发方式", "代码位置"],
    [
        ["1", "首页大轮播", "活动/赛事主视觉轮播", "进页自动播放，箭头/圆点点击，鼠标悬停暂停", "js/home.js"],
        ["2", "分类下拉面板", "一次看到全部一级与二级分类", "鼠标移入「分类」160ms 展开，移出收起", "js/layout.js"],
        ["3", "列表筛选与分页", "按一级/二级分类、关键词、排序翻页", "点击胶囊、输入搜索、点页码，状态同步到地址栏", "js/category.js"],
        ["4", "骨架屏加载", "接口返回前占位，避免白屏跳动", "fetch 发起即渲染骨架，数据回来替换", "js/utils.js"],
        ["5", "详情页飘屏弹幕", "模拟真实直播间的弹幕氛围", "进页定时生成，可暂停/恢复，节点上限自动回收", "js/detail.js"],
        ["6", "弹幕聊天 10 秒轮询", "保持聊天区与数据库同步", "setInterval 10s，页面隐藏时跳过", "js/detail.js"],
        ["7", "Canvas 验证码", "登录/注册的人机校验", "进页绘制，点击图片或「换一张」重绘", "js/auth.js"],
        ["8", "数字滚动 + 滚动渐显", "统计数字与卡片入场", "IntersectionObserver 进入视口", "js/utils.js"],
    ],
    widths=[0.8, 2.9, 4.3, 4.8, 2.4],
    header_fill="F6F7F9",
)

add_table(
    doc,
    ["#", "动画", "触发时机", "时长", "缓动"],
    [
        ["1", "直播中徽标红点脉冲", "常驻循环", "1.6s 循环", "ease-in-out"],
        ["2", "骨架屏 shimmer 扫光", "加载态常驻", "1.4s 循环", "linear"],
        ["3", "飘屏弹幕横向位移", "每条弹幕生成时", "6–10s 随机", "linear"],
        ["4", "卡片 hover 上浮", "鼠标移入卡片", "0.28s", "cubic-bezier(.2,.7,.3,1)"],
        ["5", "后台图表描边生长 / 柱状升起", "仪表盘数据渲染后", "0.9s / 0.7s（含 90ms 递延）", "ease-out"],
    ],
    widths=[0.8, 4.2, 3.8, 3.2, 3.2],
    header_fill="F6F7F9",
)

heading(doc, "（三）项目总结", 2)
body(doc, "完成情况：按课程要求做到 8 个前台页面 + 4 个后台页面，前后端彻底分离（前端 8090 静态、后端 3000 接口），"
          "数据库为真实 SQLite 八表 364 行数据（房间、主播、弹幕等由虎牙公开接口的快照建库），接口 29 个且统一 {code,message,data} 响应；"
          "四类数据全部由接口驱动（首页板块、列表筛选、详情与推荐、后台仪表盘），没有一处写死图表；"
          "JS 效果 8 个、动画 5 处、自定义 SVG 图标 40 个，全部资源本地化，无一个 CDN 链接。")
body(doc, "踩过的坑主要有三个。第一是端口：本机 8080 被课程用的 Tomcat 占着，"
          "服务一启动就 EADDRINUSE，最后把静态服务固定到 8090 并给了友好的占用提示。"
          "第二是「类名对不上」：多轮改版后，JS 输出的类名（例如 .jiang_chat-name）与 CSS 里写好的（.nick）不一致，"
          "页面看起来「没样式」，后来形成习惯——改样式前先 grep 一遍类名是否存在。"
          "第三是截图验收：无头浏览器的虚拟时间会把 CSS 动画与 rAF 冻结在三分之一处，"
          "统计卡显示 6 而不是 18，一度误判为接口数据错误；最后用「减弱动画 + 读接口原始 JSON」两步定位。")
body(doc, "收获：真正理解了前后端分离的边界（前端只管渲染与状态，业务规则一律落在接口里）；"
          "也体会到「可复现」的价值——数据库导出成 .sql、报告里的每张截图都能用一条命令重新生成，"
          "答辩时任何一处都能当场跑给人看。后续如果继续做，会补上开播预约的定时提醒、"
          "把弹幕改成 WebSocket 长连接，并把站点部署到公网服务器。")

p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(24)
p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
r = p.add_run(f"作者：{NAME}（{STUDENT_NO}）　　2026 年 11 月 30 日")
set_cn_font(r, size=11)

doc.save(OUT)

size_kb = os.path.getsize(OUT) / 1024
print(f"已生成：{OUT}")
print(f"文件大小：{size_kb:.1f} KB")
print(f"段落数：{len(doc.paragraphs)}　表格：{len(doc.tables)}　图片：{len(doc.inline_shapes)}")
