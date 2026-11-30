-- ============================================================
-- 文件名：24001010210-蒋瑞龙.sql
-- 作用：虎牙直播 PC 网站数据库完整导出（建表 + 索引 + 测试数据）
-- 项目：虎牙直播 PC 网站 · 高级网页设计I 三级项目
-- 作者：蒋瑞龙    学号：24001010210    班级：24002
-- 导出时间：2026-11-29 10:24:49
-- 用法：sqlite3 huya.db < 24001010210-蒋瑞龙.sql
-- ============================================================

PRAGMA foreign_keys = OFF;
BEGIN TRANSACTION;

-- ---------- 一、建表 ----------
-- 表：users
CREATE TABLE users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  username      TEXT    NOT NULL UNIQUE,
  password_hash TEXT    NOT NULL,
  salt          TEXT    NOT NULL,
  nickname      TEXT    NOT NULL,
  avatar        TEXT    NOT NULL DEFAULT 'img/avatar/a01.svg',
  role          TEXT    NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  status        INTEGER NOT NULL DEFAULT 1,
  created_at    TEXT    NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- 表：categories
CREATE TABLE categories (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT    NOT NULL,
  slug        TEXT    NOT NULL UNIQUE,
  parent_id   INTEGER REFERENCES categories (id) ON DELETE SET NULL,
  icon        TEXT    NOT NULL DEFAULT '',
  description TEXT    NOT NULL DEFAULT '',
  sort        INTEGER NOT NULL DEFAULT 0
);

-- 表：anchors
CREATE TABLE anchors (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT    NOT NULL,
  avatar     TEXT    NOT NULL DEFAULT 'img/avatar/a01.svg',
  intro      TEXT    NOT NULL DEFAULT '',
  level      INTEGER NOT NULL DEFAULT 1,
  fans       INTEGER NOT NULL DEFAULT 0,
  created_at TEXT    NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- 表：rooms
CREATE TABLE rooms (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  room_no     TEXT    NOT NULL UNIQUE,
  title       TEXT    NOT NULL,
  cover       TEXT    NOT NULL,
  category_id INTEGER NOT NULL REFERENCES categories (id),
  anchor_id   INTEGER NOT NULL REFERENCES anchors (id),
  viewers     INTEGER NOT NULL DEFAULT 0,
  likes       INTEGER NOT NULL DEFAULT 0,
  status      TEXT    NOT NULL DEFAULT 'live' CHECK (status IN ('live', 'offline')),
  tags        TEXT    NOT NULL DEFAULT '',
  description TEXT    NOT NULL DEFAULT '',
  started_at  TEXT    NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- 表：schedules
CREATE TABLE schedules (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  room_id    INTEGER NOT NULL REFERENCES rooms (id) ON DELETE CASCADE,
  title      TEXT    NOT NULL,
  start_time TEXT    NOT NULL,
  status     TEXT    NOT NULL DEFAULT 'upcoming' CHECK (status IN ('live', 'upcoming', 'finished'))
);

-- 表：danmaku
CREATE TABLE danmaku (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  room_id    INTEGER NOT NULL REFERENCES rooms (id) ON DELETE CASCADE,
  user_id    INTEGER REFERENCES users (id) ON DELETE SET NULL,
  nickname   TEXT    NOT NULL,
  content    TEXT    NOT NULL,
  color      TEXT    NOT NULL DEFAULT '#ffffff',
  created_at TEXT    NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- 表：follows
CREATE TABLE follows (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  room_id    INTEGER NOT NULL REFERENCES rooms (id) ON DELETE CASCADE,
  created_at TEXT    NOT NULL DEFAULT (datetime('now', 'localtime')),
  UNIQUE (user_id, room_id)
);

-- 表：stats_daily
CREATE TABLE stats_daily (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  stat_date TEXT    NOT NULL UNIQUE,
  viewers   INTEGER NOT NULL DEFAULT 0,
  revenue   INTEGER NOT NULL DEFAULT 0,
  new_users INTEGER NOT NULL DEFAULT 0
);

-- ---------- 二、索引 ----------
CREATE INDEX idx_rooms_category ON rooms (category_id);
CREATE INDEX idx_rooms_viewers  ON rooms (viewers DESC);
CREATE INDEX idx_danmaku_room   ON danmaku (room_id);
CREATE INDEX idx_follows_user   ON follows (user_id);

-- ---------- 三、测试数据 ----------

-- users：3 行
INSERT INTO "users" (id, username, password_hash, salt, nickname, avatar, role, status, created_at) VALUES (1, 'admin', '5847037fff6d1e29bdcf923f4a557e0d8c1f4cec82e9ad72c166354631a6ceb93828faca47a6e79ac4392d5ef052d463b6001826c9626428537c752c63b77095', 'f0ff1c103377d782da579303aa9af363', '站点管理员', 'img/avatar/admin.svg', 'admin', 1, '2026-11-26 09:03:59');
INSERT INTO "users" (id, username, password_hash, salt, nickname, avatar, role, status, created_at) VALUES (2, 'jiang', '165630626ae9e3d50b01552aaf831b79b8b87c2c963f32c3459b2e8424f3267a1144358b9fd1840a05a702fcf6a80a477a593d7cfa7c8dd80a82229a28d7a7c5', 'a6706f07efe824ea33d0ea94565e7d80', '蒋瑞龙', 'img/avatar/user.svg', 'user', 1, '2026-11-26 09:03:59');
INSERT INTO "users" (id, username, password_hash, salt, nickname, avatar, role, status, created_at) VALUES (3, 'guest', '4c4478bd937b5cd6ba60fa52d8df4c309f2df1e0f251dd0bd122654c67575242fd17f69e7e365f4e1838a4e0e83bb8a9fd509fef5c51a3cb82fff1cf21b45510', '05b7164cea6c1bbdb8eea773fcf968ec', '路过的观众', 'img/avatar/a03.svg', 'user', 1, '2026-11-26 09:03:59');

-- categories：17 行
INSERT INTO "categories" (id, name, slug, parent_id, icon, description, sort) VALUES (1, '网游竞技', 'netgame', NULL, '', 'LOL、CS2、无畏契约、三角洲行动等热门竞技项目', 1);
INSERT INTO "categories" (id, name, slug, parent_id, icon, description, sort) VALUES (2, '单机热游', 'single', NULL, '', '吃鸡、我的世界、Rust 等单机与联机大作', 2);
INSERT INTO "categories" (id, name, slug, parent_id, icon, description, sort) VALUES (3, '娱乐天地', 'ent', NULL, '', '星秀、户外、一起看，全天候陪伴', 3);
INSERT INTO "categories" (id, name, slug, parent_id, icon, description, sort) VALUES (4, '手游休闲', 'mobile', NULL, '', '王者荣耀、和平精英、棋牌休闲', 4);
INSERT INTO "categories" (id, name, slug, parent_id, icon, description, sort) VALUES (5, '英雄联盟', 'lol', 1, '', '召唤师峡谷高分段排位与赛事解说', 1);
INSERT INTO "categories" (id, name, slug, parent_id, icon, description, sort) VALUES (6, 'CS2', 'cs2', 1, '', 'Major 赛事、天梯上分、武器皮肤', 2);
INSERT INTO "categories" (id, name, slug, parent_id, icon, description, sort) VALUES (7, '无畏契约', 'valorant', 1, '', '特工竞技、上分教学、解说杯', 3);
INSERT INTO "categories" (id, name, slug, parent_id, icon, description, sort) VALUES (8, '三角洲行动', 'delta', 1, '', '全装跑刀、撤离战斗、组队开黑', 4);
INSERT INTO "categories" (id, name, slug, parent_id, icon, description, sort) VALUES (9, '天天吃鸡', 'pubg', 2, '', 'PUBG 四排、刚枪集锦、赛事直播', 1);
INSERT INTO "categories" (id, name, slug, parent_id, icon, description, sort) VALUES (10, '我的世界', 'mc', 2, '', '建筑、生存、模组整合包', 2);
INSERT INTO "categories" (id, name, slug, parent_id, icon, description, sort) VALUES (11, '失控进化', 'rust', 2, '', 'Rust 开荒、抄家、团队合作', 3);
INSERT INTO "categories" (id, name, slug, parent_id, icon, description, sort) VALUES (12, '星秀', 'star', 3, '', '唱歌、舞蹈、颜值主播在线互动', 1);
INSERT INTO "categories" (id, name, slug, parent_id, icon, description, sort) VALUES (13, '户外', 'outdoor', 3, '', '探店、旅行、露营、生活记录', 2);
INSERT INTO "categories" (id, name, slug, parent_id, icon, description, sort) VALUES (14, '一起看', 'watch', 3, '', '影视、动漫、赛事一起看', 3);
INSERT INTO "categories" (id, name, slug, parent_id, icon, description, sort) VALUES (15, '王者荣耀', 'honor', 4, '', '王者百星、上分教学、巅峰赛', 1);
INSERT INTO "categories" (id, name, slug, parent_id, icon, description, sort) VALUES (16, '和平精英', 'peace', 4, '', '海岛刚枪、四排吃鸡、职业赛事', 2);
INSERT INTO "categories" (id, name, slug, parent_id, icon, description, sort) VALUES (17, '棋牌休闲', 'chess', 4, '', '斗地主、象棋、麻将休闲局', 3);

-- anchors：12 行
INSERT INTO "anchors" (id, name, avatar, intro, level, fans, created_at) VALUES (1, '悲喜', 'img/avatar/a01.svg', 'CS2 前职业选手，Major 赛事解说，擅长狙击位与残局处理。', 28, 1860000, '2026-11-26 01:03:59');
INSERT INTO "anchors" (id, name, avatar, intro, level, fans, created_at) VALUES (2, '沫子', 'img/avatar/a02.svg', '吃鸡老玩家，枪法稳、节奏快，直播间氛围轻松。', 26, 1280000, '2026-11-26 00:03:59');
INSERT INTO "anchors" (id, name, avatar, intro, level, fans, created_at) VALUES (3, '韦神', 'img/avatar/a03.svg', 'PUBG 世界冠军，战术指挥型选手，四排配合教学。', 30, 2400000, '2026-11-25 23:03:59');
INSERT INTO "anchors" (id, name, avatar, intro, level, fans, created_at) VALUES (4, '卡尔', 'img/avatar/a04.svg', '云顶之弈高分段玩家，阵容开发与运营思路清晰。', 25, 960000, '2026-11-25 22:03:59');
INSERT INTO "anchors" (id, name, avatar, intro, level, fans, created_at) VALUES (5, '张大仙', 'img/avatar/a05.svg', '王者荣耀人气主播，英雄池深，上分教学细致。', 32, 3600000, '2026-11-25 21:03:59');
INSERT INTO "anchors" (id, name, avatar, intro, level, fans, created_at) VALUES (6, '鲨鱼哟', 'img/avatar/a06.svg', '和平精英海岛图专家，刚枪与运营兼顾。', 27, 1520000, '2026-11-25 20:03:59');
INSERT INTO "anchors" (id, name, avatar, intro, level, fans, created_at) VALUES (7, '童锦程', 'img/avatar/a07.svg', '户外与三角洲双修，跑刀收益流打法开创者之一。', 29, 2100000, '2026-11-25 19:03:59');
INSERT INTO "anchors" (id, name, avatar, intro, level, fans, created_at) VALUES (8, '语澄一', 'img/avatar/a08.svg', '星秀歌手，擅长流行与民谣，每晚八点开唱。', 24, 780000, '2026-11-25 18:03:59');
INSERT INTO "anchors" (id, name, avatar, intro, level, fans, created_at) VALUES (9, '拉风龙', 'img/avatar/a09.svg', 'PUBG 爆破模式常驻主播，版本更新第一时间实测。', 26, 1120000, '2026-11-25 17:03:59');
INSERT INTO "anchors" (id, name, avatar, intro, level, fans, created_at) VALUES (10, '小超梦', 'img/avatar/a10.svg', '英雄联盟打野教学，节奏型英雄专精。', 27, 1340000, '2026-11-25 16:03:59');
INSERT INTO "anchors" (id, name, avatar, intro, level, fans, created_at) VALUES (11, 'UZI', 'img/avatar/a11.svg', '英雄联盟传奇 ADC，峡谷之巅常驻，赛事复盘。', 33, 4200000, '2026-11-25 15:03:59');
INSERT INTO "anchors" (id, name, avatar, intro, level, fans, created_at) VALUES (12, '寒冰', 'img/avatar/a12.svg', '无畏契约特工专精，段位冲击与枪法训练。', 23, 620000, '2026-11-25 14:03:59');

-- rooms：18 行
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (1, '660153', '【直播】Major 新加坡站 2 点 FAZE 开打', 'img/cover/cover-01.svg', 6, 1, 128600, 3200, 'live', 'CS2,赛事,解说', '2026 PGL 新加坡 Major 淘汰赛第二日，FAZE 对阵 NAVI。全程中文解说，赛前数据分析、赛后战术复盘，欢迎在弹幕里一起聊 BP。', '2026-11-26 12:33:59');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (2, '520886', '三分钟一把 巨爽巨解压', 'img/cover/cover-02.svg', 9, 2, 96200, 2600, 'live', '吃鸡,四排,娱乐', '海岛图四排速刷，平均三分钟一把，落地成盒也要笑着打。想看稳健运营的兄弟可以点个关注，每晚七点准时开播。', '2026-11-26 12:26:59');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (3, '173920', 'PUBG 爆破模式 12 月 2 日即将上线！', 'img/cover/cover-03.svg', 9, 9, 74500, 1980, 'live', '吃鸡,新版本,爆破', '新版本爆破模式实测：地图点位、武器配装、进攻节奏全套讲解。12 月 2 日正式上线前，先把套路练熟。', '2026-11-26 12:19:59');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (4, '881234', '冲击王者百星 上分教学（附铭文推荐）', 'img/cover/cover-04.svg', 15, 5, 187300, 5400, 'live', '王者荣耀,上分,教学', '当前版本强势英雄池：打野节奏、对抗路细节、辅助视野。每局结束口播复盘，弹幕提问优先回答。', '2026-11-26 12:12:59');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (5, '310078', '云顶之弈 新赛季阵容一套带走', 'img/cover/cover-05.svg', 5, 4, 65300, 1720, 'live', '云顶之弈,阵容,运营', '新赛季 14.23 版本阵容梯度：T0 阵容三套、过渡思路、装备优先级。全程讲解 D 牌与站位。', '2026-11-26 12:05:59');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (6, '109922', '艾欧尼亚大师局 二连击破', 'img/cover/cover-06.svg', 5, 10, 142800, 4100, 'live', 'LOL,打野,高分段', '打野节奏教学：前三级路线、入侵时机、控龙节奏。大师局实战，边打边讲思路。', '2026-11-26 11:58:59');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (7, '666888', '老玩家回归 峡谷之巅冲分', 'img/cover/cover-07.svg', 5, 11, 356000, 12800, 'live', 'LOL,ADC,峡谷之巅', '回归直播第一局，峡谷之巅排位。ADC 对线细节、团战站位、赛后复盘，老观众都懂。', '2026-11-26 11:51:59');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (8, '471201', '海岛刚枪 四排吃鸡（附带跳点图）', 'img/cover/cover-08.svg', 16, 6, 118400, 3300, 'live', '和平精英,刚枪,跳点', '海岛图热门跳点收益分析：P 城、军事基地、G 港。刚枪与运营两种节奏自由切换。', '2026-11-26 11:44:59');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (9, '903517', '三角洲行动 全装跑刀 两小时一千万', 'img/cover/cover-09.svg', 8, 7, 89900, 2450, 'live', '三角洲,跑刀,收益', '零成本跑刀路线：出生点选择、撤离点规避、保险箱优先级。两小时目标一千万，达不到就加播。', '2026-11-26 11:37:59');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (10, '228045', '越南生活 18 年的老黄 给媳妇做饭', 'img/cover/cover-10.svg', 13, 7, 42600, 1180, 'live', '户外,美食,生活', '在越南生活 18 年，带你看看当地的菜市场与家常菜。今天做一道酸汤鱼，弹幕可以点菜。', '2026-11-26 11:30:59');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (11, '555001', '七年相伴 感恩有你｜深夜电台', 'img/cover/cover-11.svg', 12, 8, 57300, 1620, 'live', '星秀,唱歌,电台', '七年老主播的深夜电台，点歌、聊天、讲故事。适合加班和睡前的背景音。', '2026-11-26 11:23:59');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (12, '712340', '无畏契约 解说杯 半决赛', 'img/cover/cover-12.svg', 7, 12, 96800, 2740, 'live', '无畏契约,赛事,解说', '解说杯半决赛，四支队伍争夺决赛名额。特工 BP 分析、经济局决策、残局处理细节。', '2026-11-26 11:16:59');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (13, '334455', '我的世界 生存第 100 天（建筑向）', 'img/cover/cover-13.svg', 10, 3, 38700, 990, 'live', '我的世界,生存,建筑', '生存模式第 100 天，准备建一座海岛城堡。材料清单、红石机关、光影配置都在简介里。', '2026-11-26 11:09:59');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (14, '990011', 'Rust 开荒第一天 抄家预警', 'img/cover/cover-14.svg', 11, 9, 31200, 860, 'live', 'Rust,开荒,团队', '新服开荒第一天，从石斧到钢门。团队分工、基地选址、防空投，全程实录。', '2026-11-26 11:02:59');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (15, '808080', '一起看：本周高分电影推荐', 'img/cover/cover-15.svg', 14, 8, 26900, 720, 'live', '一起看,电影,推荐', '本周院线与流媒体高分片单，边看边聊。片单与时间轴放在简介，方便回看。', '2026-11-26 10:55:59');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (16, '121212', '斗地主 欢乐局 输了就唱歌', 'img/cover/cover-16.svg', 17, 5, 21400, 610, 'live', '棋牌,斗地主,娱乐', '斗地主欢乐局，输了唱歌、赢了抽奖。纯娱乐局，欢迎来玩。', '2026-11-26 10:48:59');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (17, '454545', 'CS2 天梯上分 冲击 2 万分', 'img/cover/cover-17.svg', 6, 1, 63400, 1680, 'live', 'CS2,天梯,上分', '天梯冲分实录，每局结束后讲关键回合。狙击位与残局处理是重点。', '2026-11-26 10:41:59');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (18, '787878', '王者荣耀 巅峰赛 2100 分冲刺', 'img/cover/cover-18.svg', 15, 5, 132500, 3820, 'live', '王者荣耀,巅峰赛,冲分', '巅峰赛 2100 分冲刺，边打边讲。英雄池与 BP 思路同步更新在简介。', '2026-11-26 10:34:59');

-- schedules：54 行
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (1, 1, '赛前数据分析', '2026-11-26 11:03:59', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (2, 1, '正赛直播', '2026-11-26 13:03:59', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (3, 1, '赛后复盘与弹幕问答', '2026-11-26 15:03:59', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (4, 2, '赛前数据分析', '2026-11-26 11:02:59', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (5, 2, '正赛直播', '2026-11-26 13:02:59', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (6, 2, '赛后复盘与弹幕问答', '2026-11-26 15:02:59', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (7, 3, '赛前数据分析', '2026-11-26 11:01:59', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (8, 3, '正赛直播', '2026-11-26 13:01:59', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (9, 3, '赛后复盘与弹幕问答', '2026-11-26 15:01:59', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (10, 4, '赛前数据分析', '2026-11-26 11:00:59', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (11, 4, '正赛直播', '2026-11-26 13:00:59', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (12, 4, '赛后复盘与弹幕问答', '2026-11-26 15:00:59', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (13, 5, '赛前数据分析', '2026-11-26 10:59:59', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (14, 5, '正赛直播', '2026-11-26 12:59:59', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (15, 5, '赛后复盘与弹幕问答', '2026-11-26 14:59:59', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (16, 6, '赛前数据分析', '2026-11-26 10:58:59', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (17, 6, '正赛直播', '2026-11-26 12:58:59', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (18, 6, '赛后复盘与弹幕问答', '2026-11-26 14:58:59', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (19, 7, '赛前数据分析', '2026-11-26 10:57:59', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (20, 7, '正赛直播', '2026-11-26 12:57:59', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (21, 7, '赛后复盘与弹幕问答', '2026-11-26 14:57:59', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (22, 8, '赛前数据分析', '2026-11-26 10:56:59', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (23, 8, '正赛直播', '2026-11-26 12:56:59', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (24, 8, '赛后复盘与弹幕问答', '2026-11-26 14:56:59', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (25, 9, '赛前数据分析', '2026-11-26 10:55:59', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (26, 9, '正赛直播', '2026-11-26 12:55:59', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (27, 9, '赛后复盘与弹幕问答', '2026-11-26 14:55:59', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (28, 10, '赛前数据分析', '2026-11-26 10:54:59', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (29, 10, '正赛直播', '2026-11-26 12:54:59', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (30, 10, '赛后复盘与弹幕问答', '2026-11-26 14:54:59', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (31, 11, '赛前数据分析', '2026-11-26 10:53:59', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (32, 11, '正赛直播', '2026-11-26 12:53:59', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (33, 11, '赛后复盘与弹幕问答', '2026-11-26 14:53:59', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (34, 12, '赛前数据分析', '2026-11-26 10:52:59', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (35, 12, '正赛直播', '2026-11-26 12:52:59', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (36, 12, '赛后复盘与弹幕问答', '2026-11-26 14:52:59', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (37, 13, '赛前数据分析', '2026-11-26 10:51:59', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (38, 13, '正赛直播', '2026-11-26 12:51:59', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (39, 13, '赛后复盘与弹幕问答', '2026-11-26 14:51:59', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (40, 14, '赛前数据分析', '2026-11-26 10:50:59', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (41, 14, '正赛直播', '2026-11-26 12:50:59', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (42, 14, '赛后复盘与弹幕问答', '2026-11-26 14:50:59', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (43, 15, '赛前数据分析', '2026-11-26 10:49:59', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (44, 15, '正赛直播', '2026-11-26 12:49:59', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (45, 15, '赛后复盘与弹幕问答', '2026-11-26 14:49:59', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (46, 16, '赛前数据分析', '2026-11-26 10:48:59', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (47, 16, '正赛直播', '2026-11-26 12:48:59', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (48, 16, '赛后复盘与弹幕问答', '2026-11-26 14:48:59', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (49, 17, '赛前数据分析', '2026-11-26 10:47:59', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (50, 17, '正赛直播', '2026-11-26 12:47:59', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (51, 17, '赛后复盘与弹幕问答', '2026-11-26 14:47:59', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (52, 18, '赛前数据分析', '2026-11-26 10:46:59', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (53, 18, '正赛直播', '2026-11-26 12:46:59', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (54, 18, '赛后复盘与弹幕问答', '2026-11-26 14:46:59', 'upcoming');

-- danmaku：141 行
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (1, 1, NULL, '夜风', '主播 666', '#ffb020', '2026-11-26 12:51:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (2, 1, NULL, '老张', '这波操作可以', '#ffffff', '2026-11-26 12:53:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (3, 1, NULL, '白糖', '前方高能', '#ffffff', '2026-11-26 12:55:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (4, 1, NULL, '不吃香菜', '来了来了', '#ffffff', '2026-11-26 12:57:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (5, 1, NULL, '一只猫', '这枪法绝了', '#ffffff', '2026-11-26 12:59:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (6, 1, NULL, '小橘', '笑死我了', '#ffffff', '2026-11-26 13:01:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (7, 2, NULL, '小橘', '来了来了', '#ffb020', '2026-11-26 12:49:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (8, 2, NULL, '橘子汽水', '这枪法绝了', '#ffffff', '2026-11-26 12:51:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (9, 2, NULL, '十点半', '笑死我了', '#ffffff', '2026-11-26 12:53:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (10, 2, NULL, '半糖', '主播几点下播', '#ffffff', '2026-11-26 12:55:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (11, 2, NULL, '路过的风', '关注了关注了', '#ffffff', '2026-11-26 12:57:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (12, 2, NULL, '阿七', '这波稳了', '#ffffff', '2026-11-26 12:59:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (13, 2, NULL, '半夏', '血亏', '#ffffff', '2026-11-26 13:01:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (14, 3, NULL, '阿七', '主播几点下播', '#ffb020', '2026-11-26 12:47:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (15, 3, NULL, '半夏', '关注了关注了', '#ffffff', '2026-11-26 12:49:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (16, 3, NULL, '夜风', '这波稳了', '#ffffff', '2026-11-26 12:51:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (17, 3, NULL, '老张', '血亏', '#ffffff', '2026-11-26 12:53:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (18, 3, NULL, '白糖', '666666', '#ffffff', '2026-11-26 12:55:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (19, 3, NULL, '不吃香菜', '太强了吧', '#ffffff', '2026-11-26 12:57:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (20, 3, NULL, '一只猫', '第一滴血', '#ffffff', '2026-11-26 12:59:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (21, 3, NULL, '小橘', '老板大气', '#ffb020', '2026-11-26 13:01:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (22, 4, NULL, '不吃香菜', '血亏', '#ffb020', '2026-11-26 12:45:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (23, 4, NULL, '一只猫', '666666', '#ffffff', '2026-11-26 12:47:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (24, 4, NULL, '小橘', '太强了吧', '#ffffff', '2026-11-26 12:49:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (25, 4, NULL, '橘子汽水', '第一滴血', '#ffffff', '2026-11-26 12:51:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (26, 4, NULL, '十点半', '老板大气', '#ffffff', '2026-11-26 12:53:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (27, 4, NULL, '半糖', '求带', '#ffffff', '2026-11-26 12:55:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (28, 4, NULL, '路过的风', '这地图我熟', '#ffffff', '2026-11-26 12:57:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (29, 4, NULL, '阿七', 'BP 有问题', '#ffb020', '2026-11-26 12:59:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (30, 4, NULL, '半夏', '上号上号', '#ffffff', '2026-11-26 13:01:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (31, 5, NULL, '半糖', '第一滴血', '#ffb020', '2026-11-26 12:43:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (32, 5, NULL, '路过的风', '老板大气', '#ffffff', '2026-11-26 12:45:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (33, 5, NULL, '阿七', '求带', '#ffffff', '2026-11-26 12:47:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (34, 5, NULL, '半夏', '这地图我熟', '#ffffff', '2026-11-26 12:49:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (35, 5, NULL, '夜风', 'BP 有问题', '#ffffff', '2026-11-26 12:51:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (36, 5, NULL, '老张', '上号上号', '#ffffff', '2026-11-26 12:53:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (37, 5, NULL, '白糖', '这也太秀了', '#ffffff', '2026-11-26 12:55:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (38, 5, NULL, '不吃香菜', '换我早死了', '#ffb020', '2026-11-26 12:57:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (39, 5, NULL, '一只猫', '主播 666', '#ffffff', '2026-11-26 12:59:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (40, 5, NULL, '小橘', '这波操作可以', '#ffffff', '2026-11-26 13:01:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (41, 6, NULL, '老张', '这地图我熟', '#ffb020', '2026-11-26 12:51:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (42, 6, NULL, '白糖', 'BP 有问题', '#ffffff', '2026-11-26 12:53:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (43, 6, NULL, '不吃香菜', '上号上号', '#ffffff', '2026-11-26 12:55:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (44, 6, NULL, '一只猫', '这也太秀了', '#ffffff', '2026-11-26 12:57:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (45, 6, NULL, '小橘', '换我早死了', '#ffffff', '2026-11-26 12:59:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (46, 6, NULL, '橘子汽水', '主播 666', '#ffffff', '2026-11-26 13:01:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (47, 7, NULL, '橘子汽水', '这也太秀了', '#ffb020', '2026-11-26 12:49:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (48, 7, NULL, '十点半', '换我早死了', '#ffffff', '2026-11-26 12:51:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (49, 7, NULL, '半糖', '主播 666', '#ffffff', '2026-11-26 12:53:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (50, 7, NULL, '路过的风', '这波操作可以', '#ffffff', '2026-11-26 12:55:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (51, 7, NULL, '阿七', '前方高能', '#ffffff', '2026-11-26 12:57:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (52, 7, NULL, '半夏', '来了来了', '#ffffff', '2026-11-26 12:59:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (53, 7, NULL, '夜风', '这枪法绝了', '#ffffff', '2026-11-26 13:01:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (54, 8, NULL, '半夏', '这波操作可以', '#ffb020', '2026-11-26 12:47:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (55, 8, NULL, '夜风', '前方高能', '#ffffff', '2026-11-26 12:49:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (56, 8, NULL, '老张', '来了来了', '#ffffff', '2026-11-26 12:51:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (57, 8, NULL, '白糖', '这枪法绝了', '#ffffff', '2026-11-26 12:53:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (58, 8, NULL, '不吃香菜', '笑死我了', '#ffffff', '2026-11-26 12:55:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (59, 8, NULL, '一只猫', '主播几点下播', '#ffffff', '2026-11-26 12:57:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (60, 8, NULL, '小橘', '关注了关注了', '#ffffff', '2026-11-26 12:59:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (61, 8, NULL, '橘子汽水', '这波稳了', '#ffb020', '2026-11-26 13:01:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (62, 9, NULL, '一只猫', '这枪法绝了', '#ffb020', '2026-11-26 12:45:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (63, 9, NULL, '小橘', '笑死我了', '#ffffff', '2026-11-26 12:47:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (64, 9, NULL, '橘子汽水', '主播几点下播', '#ffffff', '2026-11-26 12:49:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (65, 9, NULL, '十点半', '关注了关注了', '#ffffff', '2026-11-26 12:51:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (66, 9, NULL, '半糖', '这波稳了', '#ffffff', '2026-11-26 12:53:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (67, 9, NULL, '路过的风', '血亏', '#ffffff', '2026-11-26 12:55:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (68, 9, NULL, '阿七', '666666', '#ffffff', '2026-11-26 12:57:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (69, 9, NULL, '半夏', '太强了吧', '#ffb020', '2026-11-26 12:59:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (70, 9, NULL, '夜风', '第一滴血', '#ffffff', '2026-11-26 13:01:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (71, 10, NULL, '路过的风', '关注了关注了', '#ffb020', '2026-11-26 12:43:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (72, 10, NULL, '阿七', '这波稳了', '#ffffff', '2026-11-26 12:45:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (73, 10, NULL, '半夏', '血亏', '#ffffff', '2026-11-26 12:47:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (74, 10, NULL, '夜风', '666666', '#ffffff', '2026-11-26 12:49:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (75, 10, NULL, '老张', '太强了吧', '#ffffff', '2026-11-26 12:51:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (76, 10, NULL, '白糖', '第一滴血', '#ffffff', '2026-11-26 12:53:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (77, 10, NULL, '不吃香菜', '老板大气', '#ffffff', '2026-11-26 12:55:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (78, 10, NULL, '一只猫', '求带', '#ffb020', '2026-11-26 12:57:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (79, 10, NULL, '小橘', '这地图我熟', '#ffffff', '2026-11-26 12:59:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (80, 10, NULL, '橘子汽水', 'BP 有问题', '#ffffff', '2026-11-26 13:01:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (81, 11, NULL, '白糖', '666666', '#ffb020', '2026-11-26 12:51:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (82, 11, NULL, '不吃香菜', '太强了吧', '#ffffff', '2026-11-26 12:53:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (83, 11, NULL, '一只猫', '第一滴血', '#ffffff', '2026-11-26 12:55:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (84, 11, NULL, '小橘', '老板大气', '#ffffff', '2026-11-26 12:57:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (85, 11, NULL, '橘子汽水', '求带', '#ffffff', '2026-11-26 12:59:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (86, 11, NULL, '十点半', '这地图我熟', '#ffffff', '2026-11-26 13:01:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (87, 12, NULL, '十点半', '老板大气', '#ffb020', '2026-11-26 12:49:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (88, 12, NULL, '半糖', '求带', '#ffffff', '2026-11-26 12:51:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (89, 12, NULL, '路过的风', '这地图我熟', '#ffffff', '2026-11-26 12:53:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (90, 12, NULL, '阿七', 'BP 有问题', '#ffffff', '2026-11-26 12:55:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (91, 12, NULL, '半夏', '上号上号', '#ffffff', '2026-11-26 12:57:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (92, 12, NULL, '夜风', '这也太秀了', '#ffffff', '2026-11-26 12:59:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (93, 12, NULL, '老张', '换我早死了', '#ffffff', '2026-11-26 13:01:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (94, 13, NULL, '夜风', 'BP 有问题', '#ffb020', '2026-11-26 12:47:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (95, 13, NULL, '老张', '上号上号', '#ffffff', '2026-11-26 12:49:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (96, 13, NULL, '白糖', '这也太秀了', '#ffffff', '2026-11-26 12:51:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (97, 13, NULL, '不吃香菜', '换我早死了', '#ffffff', '2026-11-26 12:53:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (98, 13, NULL, '一只猫', '主播 666', '#ffffff', '2026-11-26 12:55:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (99, 13, NULL, '小橘', '这波操作可以', '#ffffff', '2026-11-26 12:57:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (100, 13, NULL, '橘子汽水', '前方高能', '#ffffff', '2026-11-26 12:59:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (101, 13, NULL, '十点半', '来了来了', '#ffb020', '2026-11-26 13:01:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (102, 14, NULL, '小橘', '换我早死了', '#ffb020', '2026-11-26 12:45:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (103, 14, NULL, '橘子汽水', '主播 666', '#ffffff', '2026-11-26 12:47:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (104, 14, NULL, '十点半', '这波操作可以', '#ffffff', '2026-11-26 12:49:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (105, 14, NULL, '半糖', '前方高能', '#ffffff', '2026-11-26 12:51:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (106, 14, NULL, '路过的风', '来了来了', '#ffffff', '2026-11-26 12:53:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (107, 14, NULL, '阿七', '这枪法绝了', '#ffffff', '2026-11-26 12:55:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (108, 14, NULL, '半夏', '笑死我了', '#ffffff', '2026-11-26 12:57:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (109, 14, NULL, '夜风', '主播几点下播', '#ffb020', '2026-11-26 12:59:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (110, 14, NULL, '老张', '关注了关注了', '#ffffff', '2026-11-26 13:01:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (111, 15, NULL, '阿七', '前方高能', '#ffb020', '2026-11-26 12:43:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (112, 15, NULL, '半夏', '来了来了', '#ffffff', '2026-11-26 12:45:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (113, 15, NULL, '夜风', '这枪法绝了', '#ffffff', '2026-11-26 12:47:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (114, 15, NULL, '老张', '笑死我了', '#ffffff', '2026-11-26 12:49:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (115, 15, NULL, '白糖', '主播几点下播', '#ffffff', '2026-11-26 12:51:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (116, 15, NULL, '不吃香菜', '关注了关注了', '#ffffff', '2026-11-26 12:53:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (117, 15, NULL, '一只猫', '这波稳了', '#ffffff', '2026-11-26 12:55:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (118, 15, NULL, '小橘', '血亏', '#ffb020', '2026-11-26 12:57:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (119, 15, NULL, '橘子汽水', '666666', '#ffffff', '2026-11-26 12:59:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (120, 15, NULL, '十点半', '太强了吧', '#ffffff', '2026-11-26 13:01:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (121, 16, NULL, '不吃香菜', '笑死我了', '#ffb020', '2026-11-26 12:51:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (122, 16, NULL, '一只猫', '主播几点下播', '#ffffff', '2026-11-26 12:53:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (123, 16, NULL, '小橘', '关注了关注了', '#ffffff', '2026-11-26 12:55:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (124, 16, NULL, '橘子汽水', '这波稳了', '#ffffff', '2026-11-26 12:57:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (125, 16, NULL, '十点半', '血亏', '#ffffff', '2026-11-26 12:59:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (126, 16, NULL, '半糖', '666666', '#ffffff', '2026-11-26 13:01:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (127, 17, NULL, '半糖', '这波稳了', '#ffb020', '2026-11-26 12:49:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (128, 17, NULL, '路过的风', '血亏', '#ffffff', '2026-11-26 12:51:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (129, 17, NULL, '阿七', '666666', '#ffffff', '2026-11-26 12:53:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (130, 17, NULL, '半夏', '太强了吧', '#ffffff', '2026-11-26 12:55:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (131, 17, NULL, '夜风', '第一滴血', '#ffffff', '2026-11-26 12:57:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (132, 17, NULL, '老张', '老板大气', '#ffffff', '2026-11-26 12:59:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (133, 17, NULL, '白糖', '求带', '#ffffff', '2026-11-26 13:01:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (134, 18, NULL, '老张', '太强了吧', '#ffb020', '2026-11-26 12:47:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (135, 18, NULL, '白糖', '第一滴血', '#ffffff', '2026-11-26 12:49:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (136, 18, NULL, '不吃香菜', '老板大气', '#ffffff', '2026-11-26 12:51:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (137, 18, NULL, '一只猫', '求带', '#ffffff', '2026-11-26 12:53:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (138, 18, NULL, '小橘', '这地图我熟', '#ffffff', '2026-11-26 12:55:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (139, 18, NULL, '橘子汽水', 'BP 有问题', '#ffffff', '2026-11-26 12:57:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (140, 18, NULL, '十点半', '上号上号', '#ffffff', '2026-11-26 12:59:59');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (141, 18, NULL, '半糖', '这也太秀了', '#ffb020', '2026-11-26 13:01:59');

-- follows：5 行
INSERT INTO "follows" (id, user_id, room_id, created_at) VALUES (1, 2, 1, '2026-11-26 11:33:59');
INSERT INTO "follows" (id, user_id, room_id, created_at) VALUES (2, 2, 4, '2026-11-26 10:03:59');
INSERT INTO "follows" (id, user_id, room_id, created_at) VALUES (3, 2, 7, '2026-11-26 08:33:59');
INSERT INTO "follows" (id, user_id, room_id, created_at) VALUES (4, 3, 2, '2026-11-26 07:03:59');
INSERT INTO "follows" (id, user_id, room_id, created_at) VALUES (5, 3, 5, '2026-11-26 05:33:59');

-- stats_daily：14 行
INSERT INTO "stats_daily" (id, stat_date, viewers, revenue, new_users) VALUES (1, '2026-11-13', 91422, 38053, 346);
INSERT INTO "stats_daily" (id, stat_date, viewers, revenue, new_users) VALUES (2, '2026-11-14', 87334, 35540, 338);
INSERT INTO "stats_daily" (id, stat_date, viewers, revenue, new_users) VALUES (3, '2026-11-15', 85939, 34644, 408);
INSERT INTO "stats_daily" (id, stat_date, viewers, revenue, new_users) VALUES (4, '2026-11-16', 88050, 35850, 400);
INSERT INTO "stats_daily" (id, stat_date, viewers, revenue, new_users) VALUES (5, '2026-11-17', 93766, 39219, 392);
INSERT INTO "stats_daily" (id, stat_date, viewers, revenue, new_users) VALUES (6, '2026-11-18', 102453, 44372, 462);
INSERT INTO "stats_daily" (id, stat_date, viewers, revenue, new_users) VALUES (7, '2026-11-19', 112876, 50566, 454);
INSERT INTO "stats_daily" (id, stat_date, viewers, revenue, new_users) VALUES (8, '2026-11-20', 123446, 56848, 446);
INSERT INTO "stats_daily" (id, stat_date, viewers, revenue, new_users) VALUES (9, '2026-11-21', 132545, 62247, 516);
INSERT INTO "stats_daily" (id, stat_date, viewers, revenue, new_users) VALUES (10, '2026-11-22', 138852, 65971, 508);
INSERT INTO "stats_daily" (id, stat_date, viewers, revenue, new_users) VALUES (11, '2026-11-23', 141615, 67569, 500);
INSERT INTO "stats_daily" (id, stat_date, viewers, revenue, new_users) VALUES (12, '2026-11-24', 140801, 67021, 570);
INSERT INTO "stats_daily" (id, stat_date, viewers, revenue, new_users) VALUES (13, '2026-11-25', 137103, 64742, 562);
INSERT INTO "stats_daily" (id, stat_date, viewers, revenue, new_users) VALUES (14, '2026-11-26', 131800, 61500, 554);

COMMIT;
PRAGMA foreign_keys = ON;

-- 导出完成：8 张表、4 个索引、264 行数据
