-- ============================================================
-- 文件名：24001010210-蒋瑞龙.sql
-- 作用：虎牙直播 PC 网站数据库完整导出（建表 + 索引 + 测试数据）
-- 项目：虎牙直播 PC 网站 · 高级网页设计I 三级项目
-- 作者：蒋瑞龙    学号：24001010210    班级：24002
-- 导出时间：2026-12-09 14:08:24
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
INSERT INTO "users" (id, username, password_hash, salt, nickname, avatar, role, status, created_at) VALUES (1, 'admin', 'ab955e34e04e5457ad6eb85bd0d978b30c292ae267215d4f254bcac21854886756d17d9f4db5a416e092751282c8aab42ffd5557b32967d69d67f21f1efbc652', '6d8232664c4a05ba11374f269bac7846', '站点管理员', 'img/avatar/admin.svg', 'admin', 1, '2026-12-09 17:59:35');
INSERT INTO "users" (id, username, password_hash, salt, nickname, avatar, role, status, created_at) VALUES (2, 'jiang', '4e0e7ec322f71d79987b44a811bc2e7571d49b257a2a6821636f8b52ef517cc340e26614bad1c459bef16faf9f1d6204e55284e5e19740c36492622c3cf6a71b', 'f1b0492a9523a25747c82c9b93e8db08', '蒋瑞龙', 'img/avatar/user.svg', 'user', 1, '2026-12-09 17:59:35');
INSERT INTO "users" (id, username, password_hash, salt, nickname, avatar, role, status, created_at) VALUES (3, 'guest', '46143e1222f8606ccbc7bef2506a099273a337f7b6e193c0f6971a319230f3ac20d1ba6adbbd95e77a74914d772c31df32da149ae1f01147a605466d24389511', '49214f24bdf489acce8491daab0dc442', '路过的观众', 'img/avatar/a03.svg', 'user', 1, '2026-12-09 17:59:35');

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

-- anchors：25 行
INSERT INTO "anchors" (id, name, avatar, intro, level, fans, created_at) VALUES (1, 'Letme严君泽', 'img/avatar/huya-a01.jpg', '虎牙「英雄联盟」分区主播，当前在播《解说杯正赛》，直播间人气 242.4 万。资料取自公开列表接口快照（2026-12-09）。', 31, 10193224, '2026-12-09 09:59:35');
INSERT INTO "anchors" (id, name, avatar, intro, level, fans, created_at) VALUES (2, '微竞-芜湖神【0172】', 'img/avatar/huya-a02.jpg', '虎牙「英雄联盟」分区主播，当前在播《大逃杀！最后的视觉盛宴狂欢！》，直播间人气 233.4 万。资料取自公开列表接口快照（2026-12-09）。', 33, 9814938, '2026-12-09 08:59:35');
INSERT INTO "anchors" (id, name, avatar, intro, level, fans, created_at) VALUES (3, 'AmazingJ', 'img/avatar/huya-a03.jpg', '虎牙「英雄联盟」分区主播，当前在播《明天 天津面试》，直播间人气 231.1 万。资料取自公开列表接口快照（2026-12-09）。', 24, 9719195, '2026-12-09 07:59:35');
INSERT INTO "anchors" (id, name, avatar, intro, level, fans, created_at) VALUES (4, 'AG绝迹', 'img/avatar/huya-a04.jpg', '虎牙「CS2」分区主播，当前在播《超粉4倍亲密度啦》，直播间人气 187.5 万。资料取自公开列表接口快照（2026-12-09）。', 20, 7888499, '2026-12-09 06:59:35');
INSERT INTO "anchors" (id, name, avatar, intro, level, fans, created_at) VALUES (5, 'AG宠儿', 'img/avatar/huya-a05.jpg', '虎牙「CS2」分区主播，当前在播《跟大家聊聊天》，直播间人气 134.5 万。资料取自公开列表接口快照（2026-12-09）。', 28, 5662890, '2026-12-09 05:59:35');
INSERT INTO "anchors" (id, name, avatar, intro, level, fans, created_at) VALUES (6, 'Karsamzing苏弟', 'img/avatar/huya-a06.jpg', '虎牙「无畏契约」分区主播，当前在播《厦门逛逛》，直播间人气 303.1 万。资料取自公开列表接口快照（2026-12-09）。', 30, 12743497, '2026-12-09 04:59:35');
INSERT INTO "anchors" (id, name, avatar, intro, level, fans, created_at) VALUES (7, 'cxy0714', 'img/avatar/huya-a07.jpg', '虎牙「无畏契约」分区主播，当前在播《亚服冲分》，直播间人气 256.9 万。资料取自公开列表接口快照（2026-12-09）。', 21, 10801699, '2026-12-09 03:59:35');
INSERT INTO "anchors" (id, name, avatar, intro, level, fans, created_at) VALUES (8, '杨齐家丶', 'img/avatar/huya-a08.jpg', '虎牙「三角洲行动」分区主播，当前在播《双人扶贫》，直播间人气 479.7 万。资料取自公开列表接口快照（2026-12-09）。', 28, 20159559, '2026-12-09 02:59:35');
INSERT INTO "anchors" (id, name, avatar, intro, level, fans, created_at) VALUES (9, '77天赋少女', 'img/avatar/huya-a09.jpg', '虎牙「三角洲行动」分区主播，当前在播《做哥哥的妲己/HW俱乐部》，直播间人气 50.5 万。资料取自公开列表接口快照（2026-12-09）。', 34, 2135070, '2026-12-09 01:59:35');
INSERT INTO "anchors" (id, name, avatar, intro, level, fans, created_at) VALUES (10, 'RASH悲喜', 'img/avatar/huya-a10.jpg', '虎牙「天天吃鸡」分区主播，当前在播《60进30最后一天》，直播间人气 350.4 万。资料取自公开列表接口快照（2026-12-09）。', 32, 14729782, '2026-12-09 00:59:35');
INSERT INTO "anchors" (id, name, avatar, intro, level, fans, created_at) VALUES (11, '4AM小海xx', 'img/avatar/huya-a11.jpg', '虎牙「天天吃鸡」分区主播，当前在播《晚上7点-9点璞玉计划！》，直播间人气 254.9 万。资料取自公开列表接口快照（2026-12-09）。', 32, 10715754, '2026-12-08 23:59:35');
INSERT INTO "anchors" (id, name, avatar, intro, level, fans, created_at) VALUES (12, '微竞-我是桶子哥', 'img/avatar/huya-a12.jpg', '虎牙「我的世界」分区主播，当前在播《大家一定会在背后顶我的》，直播间人气 41.7 万。资料取自公开列表接口快照（2026-12-09）。', 24, 1761493, '2026-12-08 22:59:35');
INSERT INTO "anchors" (id, name, avatar, intro, level, fans, created_at) VALUES (13, '老鬼-MG', 'img/avatar/huya-a13.jpg', '虎牙「失控进化」分区主播，当前在播《【5倍亲密】马上全收集》，直播间人气 60.9 万。资料取自公开列表接口快照（2026-12-09）。', 28, 2568939, '2026-12-08 21:59:35');
INSERT INTO "anchors" (id, name, avatar, intro, level, fans, created_at) VALUES (14, '仙女-好运FM', 'img/avatar/huya-a14.jpg', '虎牙「星秀」分区主播，当前在播《珍惜每一次不期而遇~【FM】》，直播间人气 266.6 万。资料取自公开列表接口快照（2026-12-09）。', 23, 11208771, '2026-12-08 20:59:35');
INSERT INTO "anchors" (id, name, avatar, intro, level, fans, created_at) VALUES (15, '仙女-初恋Fm', 'img/avatar/huya-a15.jpg', '虎牙「星秀」分区主播，当前在播《三分钟一把 巨爽巨解压》，直播间人气 261.4 万。资料取自公开列表接口快照（2026-12-09）。', 27, 10989947, '2026-12-08 19:59:35');
INSERT INTO "anchors" (id, name, avatar, intro, level, fans, created_at) VALUES (16, '彡彡九户外', 'img/avatar/huya-a16.jpg', '虎牙「户外」分区主播，当前在播《徒步3号线起点到终点》，直播间人气 340.4 万。资料取自公开列表接口快照（2026-12-09）。', 29, 14310097, '2026-12-08 18:59:35');
INSERT INTO "anchors" (id, name, avatar, intro, level, fans, created_at) VALUES (17, '天九-798', 'img/avatar/huya-a17.jpg', '虎牙「户外」分区主播，当前在播《创造营第三季天九》，直播间人气 200.2 万。资料取自公开列表接口快照（2026-12-09）。', 31, 8420185, '2026-12-08 17:59:35');
INSERT INTO "anchors" (id, name, avatar, intro, level, fans, created_at) VALUES (18, '周星星', 'img/avatar/huya-a18.jpg', '虎牙「一起看」分区主播，当前在播《【周星星】星爷经典不间断》，直播间人气 35.7 万。资料取自公开列表接口快照（2026-12-09）。', 24, 1511836, '2026-12-08 16:59:35');
INSERT INTO "anchors" (id, name, avatar, intro, level, fans, created_at) VALUES (19, '武林萌主唐小姐', 'img/avatar/huya-a19.jpg', '虎牙「一起看」分区主播，当前在播《大家好 我曾小咸又回来啦》，直播间人气 34.3 万。资料取自公开列表接口快照（2026-12-09）。', 29, 1451596, '2026-12-08 15:59:35');
INSERT INTO "anchors" (id, name, avatar, intro, level, fans, created_at) VALUES (20, '广州TTG鹤辞', 'img/avatar/huya-a20.jpg', '虎牙「王者荣耀」分区主播，当前在播《播一会儿》，直播间人气 140.1 万。资料取自公开列表接口快照（2026-12-09）。', 31, 5896099, '2026-12-08 14:59:35');
INSERT INTO "anchors" (id, name, avatar, intro, level, fans, created_at) VALUES (21, 'Y0白【CC】', 'img/avatar/huya-a21.jpg', '虎牙「王者荣耀」分区主播，当前在播《🐖第一骚麦麦永远不死》，直播间人气 91.2 万。资料取自公开列表接口快照（2026-12-09）。', 26, 3842836, '2026-12-08 13:59:35');
INSERT INTO "anchors" (id, name, avatar, intro, level, fans, created_at) VALUES (22, '小小痕y', 'img/avatar/huya-a22.jpg', '虎牙「王者荣耀」分区主播，当前在播《国1老虎有位秒上》，直播间人气 90.4 万。资料取自公开列表接口快照（2026-12-09）。', 20, 3807804, '2026-12-08 12:59:35');
INSERT INTO "anchors" (id, name, avatar, intro, level, fans, created_at) VALUES (23, 'Suk', 'img/avatar/huya-a23.jpg', '虎牙「和平精英」分区主播，当前在播《今天下几分~》，直播间人气 369.2 万。资料取自公开列表接口快照（2026-12-09）。', 20, 15517455, '2026-12-08 11:59:35');
INSERT INTO "anchors" (id, name, avatar, intro, level, fans, created_at) VALUES (24, '和平精英地铁逃生赛事', 'img/avatar/huya-a24.jpg', '虎牙「和平精英」分区主播，当前在播《和平精英地铁逃生摸金杯S7》，直播间人气 67.9 万。资料取自公开列表接口快照（2026-12-09）。', 34, 2865799, '2026-12-08 10:59:35');
INSERT INTO "anchors" (id, name, avatar, intro, level, fans, created_at) VALUES (25, '渝乐', 'img/avatar/huya-a25.jpg', '虎牙「棋牌休闲」分区主播，当前在播《5亿，毒号来袭》，直播间人气 52.1 万。资料取自公开列表接口快照（2026-12-09）。', 28, 2198226, '2026-12-08 09:59:35');

-- rooms：25 行
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (1, '518518', '解说杯正赛', 'img/cover/huya-01.jpg', 5, 1, 2424101, 77571, 'live', '英雄联盟,白金精选', '《解说杯正赛》正在直播，主播 Letme严君泽，分类 英雄联盟，当前人气 242.4 万。本页为课程练习作品，房间与主播信息取自虎牙公开直播列表接口的快照（2026-12-09），仅作教学演示。', '2026-12-09 21:29:35');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (2, '353322', '大逃杀！最后的视觉盛宴狂欢！', 'img/cover/huya-02.jpg', 5, 2, 2334033, 74689, 'live', '英雄联盟,魅力新星', '《大逃杀！最后的视觉盛宴狂欢！》正在直播，主播 微竞-芜湖神【0172】，分类 英雄联盟，当前人气 233.4 万。本页为课程练习作品，房间与主播信息取自虎牙公开直播列表接口的快照（2026-12-09），仅作教学演示。', '2026-12-09 21:22:35');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (3, '707', '明天 天津面试', 'img/cover/huya-03.jpg', 5, 3, 2311237, 73959, 'live', '英雄联盟,白金精选', '《明天 天津面试》正在直播，主播 AmazingJ，分类 英雄联盟，当前人气 231.1 万。本页为课程练习作品，房间与主播信息取自虎牙公开直播列表接口的快照（2026-12-09），仅作教学演示。', '2026-12-09 21:15:35');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (4, '115959', '超粉4倍亲密度啦', 'img/cover/huya-04.jpg', 6, 4, 1875357, 60011, 'live', '穿越火线,超级明星', '《超粉4倍亲密度啦》正在直播，主播 AG绝迹，分类 CS2，当前人气 187.5 万。本页为课程练习作品，房间与主播信息取自虎牙公开直播列表接口的快照（2026-12-09），仅作教学演示。', '2026-12-09 21:08:35');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (5, '11424', '跟大家聊聊天', 'img/cover/huya-05.jpg', 6, 5, 1345450, 43054, 'live', '穿越火线,职业选手', '《跟大家聊聊天》正在直播，主播 AG宠儿，分类 CS2，当前人气 134.5 万。本页为课程练习作品，房间与主播信息取自虎牙公开直播列表接口的快照（2026-12-09），仅作教学演示。', '2026-12-09 21:01:35');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (6, '116864', '厦门逛逛', 'img/cover/huya-06.jpg', 7, 6, 3031309, 97001, 'live', '无畏契约,白金精选', '《厦门逛逛》正在直播，主播 Karsamzing苏弟，分类 无畏契约，当前人气 303.1 万。本页为课程练习作品，房间与主播信息取自虎牙公开直播列表接口的快照（2026-12-09），仅作教学演示。', '2026-12-09 20:54:35');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (7, '770714', '亚服冲分', 'img/cover/huya-07.jpg', 7, 7, 2568976, 82207, 'live', '无畏契约,超级明星', '《亚服冲分》正在直播，主播 cxy0714，分类 无畏契约，当前人气 256.9 万。本页为课程练习作品，房间与主播信息取自虎牙公开直播列表接口的快照（2026-12-09），仅作教学演示。', '2026-12-09 20:47:35');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (8, '60066', '双人扶贫', 'img/cover/huya-08.jpg', 8, 8, 4797038, 153505, 'live', '三角洲行动,超级明星', '《双人扶贫》正在直播，主播 杨齐家丶，分类 三角洲行动，当前人气 479.7 万。本页为课程练习作品，房间与主播信息取自虎牙公开直播列表接口的快照（2026-12-09），仅作教学演示。', '2026-12-09 20:40:35');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (9, '61127', '做哥哥的妲己/HW俱乐部', 'img/cover/huya-09.jpg', 8, 9, 505493, 16175, 'live', '三角洲行动,飞哥冠名', '《做哥哥的妲己/HW俱乐部》正在直播，主播 77天赋少女，分类 三角洲行动，当前人气 50.5 万。本页为课程练习作品，房间与主播信息取自虎牙公开直播列表接口的快照（2026-12-09），仅作教学演示。', '2026-12-09 20:33:35');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (10, '988', '60进30最后一天', 'img/cover/huya-10.jpg', 9, 10, 3504234, 112135, 'live', '天天吃鸡,大神精选', '《60进30最后一天》正在直播，主播 RASH悲喜，分类 天天吃鸡，当前人气 350.4 万。本页为课程练习作品，房间与主播信息取自虎牙公开直播列表接口的快照（2026-12-09），仅作教学演示。', '2026-12-09 20:26:35');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (11, '791185', '晚上7点-9点璞玉计划！', 'img/cover/huya-11.jpg', 9, 11, 2548513, 81552, 'live', '天天吃鸡,大神精选', '《晚上7点-9点璞玉计划！》正在直播，主播 4AM小海xx，分类 天天吃鸡，当前人气 254.9 万。本页为课程练习作品，房间与主播信息取自虎牙公开直播列表接口的快照（2026-12-09），仅作教学演示。', '2026-12-09 20:19:35');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (12, '122294', '大家一定会在背后顶我的', 'img/cover/huya-12.jpg', 10, 12, 416546, 13329, 'live', '我的世界,魅力新星', '《大家一定会在背后顶我的》正在直播，主播 微竞-我是桶子哥，分类 我的世界，当前人气 41.7 万。本页为课程练习作品，房间与主播信息取自虎牙公开直播列表接口的快照（2026-12-09），仅作教学演示。', '2026-12-09 20:12:35');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (13, '705112', '【5倍亲密】马上全收集', 'img/cover/huya-13.jpg', 11, 13, 608795, 19481, 'live', '主机游戏,头号玩家', '《【5倍亲密】马上全收集》正在直播，主播 老鬼-MG，分类 失控进化，当前人气 60.9 万。本页为课程练习作品，房间与主播信息取自虎牙公开直播列表接口的快照（2026-12-09），仅作教学演示。', '2026-12-09 20:05:35');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (14, '378', '珍惜每一次不期而遇~【FM】', 'img/cover/huya-14.jpg', 12, 14, 2665898, 85308, 'live', '交友,交友之星', '《珍惜每一次不期而遇~【FM】》正在直播，主播 仙女-好运FM，分类 星秀，当前人气 266.6 万。本页为课程练习作品，房间与主播信息取自虎牙公开直播列表接口的快照（2026-12-09），仅作教学演示。', '2026-12-09 19:58:35');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (15, '723', '三分钟一把 巨爽巨解压', 'img/cover/huya-15.jpg', 12, 15, 2613797, 83641, 'live', '交友,交友之星', '《三分钟一把 巨爽巨解压》正在直播，主播 仙女-初恋Fm，分类 星秀，当前人气 261.4 万。本页为课程练习作品，房间与主播信息取自虎牙公开直播列表接口的快照（2026-12-09），仅作教学演示。', '2026-12-09 19:51:35');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (16, '485503', '徒步3号线起点到终点', 'img/cover/huya-16.jpg', 13, 16, 3404309, 108937, 'live', '户外,魅力新星', '《徒步3号线起点到终点》正在直播，主播 彡彡九户外，分类 户外，当前人气 340.4 万。本页为课程练习作品，房间与主播信息取自虎牙公开直播列表接口的快照（2026-12-09），仅作教学演示。', '2026-12-09 19:44:35');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (17, '99798', '创造营第三季天九', 'img/cover/huya-17.jpg', 13, 17, 2001949, 64062, 'live', '户外,魅力新星', '《创造营第三季天九》正在直播，主播 天九-798，分类 户外，当前人气 200.2 万。本页为课程练习作品，房间与主播信息取自虎牙公开直播列表接口的快照（2026-12-09），仅作教学演示。', '2026-12-09 19:37:35');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (18, '11342412', '【周星星】星爷经典不间断', 'img/cover/huya-18.jpg', 14, 18, 357104, 11427, 'live', '一起看,爽片安利', '《【周星星】星爷经典不间断》正在直播，主播 周星星，分类 一起看，当前人气 35.7 万。本页为课程练习作品，房间与主播信息取自虎牙公开直播列表接口的快照（2026-12-09），仅作教学演示。', '2026-12-09 19:30:35');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (19, '11336726', '大家好 我曾小咸又回来啦', 'img/cover/huya-19.jpg', 14, 19, 342761, 10968, 'live', '一起看', '《大家好 我曾小咸又回来啦》正在直播，主播 武林萌主唐小姐，分类 一起看，当前人气 34.3 万。本页为课程练习作品，房间与主播信息取自虎牙公开直播列表接口的快照（2026-12-09），仅作教学演示。', '2026-12-09 19:23:35');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (20, '152753', '播一会儿', 'img/cover/huya-20.jpg', 15, 20, 1400976, 44831, 'live', '王者荣耀,职业选手', '《播一会儿》正在直播，主播 广州TTG鹤辞，分类 王者荣耀，当前人气 140.1 万。本页为课程练习作品，房间与主播信息取自虎牙公开直播列表接口的快照（2026-12-09），仅作教学演示。', '2026-12-09 19:16:35');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (21, '30846379', '🐖第一骚麦麦永远不死', 'img/cover/huya-21.jpg', 15, 21, 912104, 29187, 'live', '王者荣耀', '《🐖第一骚麦麦永远不死》正在直播，主播 Y0白【CC】，分类 王者荣耀，当前人气 91.2 万。本页为课程练习作品，房间与主播信息取自虎牙公开直播列表接口的快照（2026-12-09），仅作教学演示。', '2026-12-09 19:09:35');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (22, '31440683', '国1老虎有位秒上', 'img/cover/huya-22.jpg', 15, 22, 903763, 28920, 'live', '王者荣耀', '《国1老虎有位秒上》正在直播，主播 小小痕y，分类 王者荣耀，当前人气 90.4 万。本页为课程练习作品，房间与主播信息取自虎牙公开直播列表接口的快照（2026-12-09），仅作教学演示。', '2026-12-09 19:02:35');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (23, '791120', '今天下几分~', 'img/cover/huya-23.jpg', 16, 23, 3691775, 118136, 'live', '和平精英,魅力新星', '《今天下几分~》正在直播，主播 Suk，分类 和平精英，当前人气 369.2 万。本页为课程练习作品，房间与主播信息取自虎牙公开直播列表接口的快照（2026-12-09），仅作教学演示。', '2026-12-09 18:55:35');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (24, '660007', '和平精英地铁逃生摸金杯S7', 'img/cover/huya-24.jpg', 16, 24, 679476, 21743, 'live', '和平精英', '《和平精英地铁逃生摸金杯S7》正在直播，主播 和平精英地铁逃生赛事，分类 和平精英，当前人气 67.9 万。本页为课程练习作品，房间与主播信息取自虎牙公开直播列表接口的快照（2026-12-09），仅作教学演示。', '2026-12-09 18:48:35');
INSERT INTO "rooms" (id, room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at) VALUES (25, '652539', '5亿，毒号来袭', 'img/cover/huya-25.jpg', 17, 25, 520530, 16656, 'live', '欢乐斗地主', '《5亿，毒号来袭》正在直播，主播 渝乐，分类 棋牌休闲，当前人气 52.1 万。本页为课程练习作品，房间与主播信息取自虎牙公开直播列表接口的快照（2026-12-09），仅作教学演示。', '2026-12-09 18:41:35');

-- schedules：75 行
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (1, 1, '赛前数据分析', '2026-12-09 19:59:35', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (2, 1, '正赛直播', '2026-12-09 21:59:35', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (3, 1, '赛后复盘与弹幕问答', '2026-12-09 23:59:35', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (4, 2, '赛前数据分析', '2026-12-09 19:58:35', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (5, 2, '正赛直播', '2026-12-09 21:58:35', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (6, 2, '赛后复盘与弹幕问答', '2026-12-09 23:58:35', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (7, 3, '赛前数据分析', '2026-12-09 19:57:35', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (8, 3, '正赛直播', '2026-12-09 21:57:35', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (9, 3, '赛后复盘与弹幕问答', '2026-12-09 23:57:35', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (10, 4, '赛前数据分析', '2026-12-09 19:56:35', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (11, 4, '正赛直播', '2026-12-09 21:56:35', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (12, 4, '赛后复盘与弹幕问答', '2026-12-09 23:56:35', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (13, 5, '赛前数据分析', '2026-12-09 19:55:35', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (14, 5, '正赛直播', '2026-12-09 21:55:35', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (15, 5, '赛后复盘与弹幕问答', '2026-12-09 23:55:35', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (16, 6, '赛前数据分析', '2026-12-09 19:54:35', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (17, 6, '正赛直播', '2026-12-09 21:54:35', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (18, 6, '赛后复盘与弹幕问答', '2026-12-09 23:54:35', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (19, 7, '赛前数据分析', '2026-12-09 19:53:35', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (20, 7, '正赛直播', '2026-12-09 21:53:35', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (21, 7, '赛后复盘与弹幕问答', '2026-12-09 23:53:35', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (22, 8, '赛前数据分析', '2026-12-09 19:52:35', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (23, 8, '正赛直播', '2026-12-09 21:52:35', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (24, 8, '赛后复盘与弹幕问答', '2026-12-09 23:52:35', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (25, 9, '赛前数据分析', '2026-12-09 19:51:35', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (26, 9, '正赛直播', '2026-12-09 21:51:35', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (27, 9, '赛后复盘与弹幕问答', '2026-12-09 23:51:35', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (28, 10, '赛前数据分析', '2026-12-09 19:50:35', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (29, 10, '正赛直播', '2026-12-09 21:50:35', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (30, 10, '赛后复盘与弹幕问答', '2026-12-09 23:50:35', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (31, 11, '赛前数据分析', '2026-12-09 19:49:35', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (32, 11, '正赛直播', '2026-12-09 21:49:35', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (33, 11, '赛后复盘与弹幕问答', '2026-12-09 23:49:35', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (34, 12, '赛前数据分析', '2026-12-09 19:48:35', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (35, 12, '正赛直播', '2026-12-09 21:48:35', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (36, 12, '赛后复盘与弹幕问答', '2026-12-09 23:48:35', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (37, 13, '赛前数据分析', '2026-12-09 19:47:35', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (38, 13, '正赛直播', '2026-12-09 21:47:35', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (39, 13, '赛后复盘与弹幕问答', '2026-12-09 23:47:35', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (40, 14, '赛前数据分析', '2026-12-09 19:46:35', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (41, 14, '正赛直播', '2026-12-09 21:46:35', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (42, 14, '赛后复盘与弹幕问答', '2026-12-09 23:46:35', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (43, 15, '赛前数据分析', '2026-12-09 19:45:35', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (44, 15, '正赛直播', '2026-12-09 21:45:35', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (45, 15, '赛后复盘与弹幕问答', '2026-12-09 23:45:35', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (46, 16, '赛前数据分析', '2026-12-09 19:44:35', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (47, 16, '正赛直播', '2026-12-09 21:44:35', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (48, 16, '赛后复盘与弹幕问答', '2026-12-09 23:44:35', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (49, 17, '赛前数据分析', '2026-12-09 19:43:35', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (50, 17, '正赛直播', '2026-12-09 21:43:35', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (51, 17, '赛后复盘与弹幕问答', '2026-12-09 23:43:35', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (52, 18, '赛前数据分析', '2026-12-09 19:42:35', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (53, 18, '正赛直播', '2026-12-09 21:42:35', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (54, 18, '赛后复盘与弹幕问答', '2026-12-09 23:42:35', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (55, 19, '赛前数据分析', '2026-12-09 19:41:35', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (56, 19, '正赛直播', '2026-12-09 21:41:35', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (57, 19, '赛后复盘与弹幕问答', '2026-12-09 23:41:35', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (58, 20, '赛前数据分析', '2026-12-09 19:40:35', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (59, 20, '正赛直播', '2026-12-09 21:40:35', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (60, 20, '赛后复盘与弹幕问答', '2026-12-09 23:40:35', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (61, 21, '赛前数据分析', '2026-12-09 19:39:35', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (62, 21, '正赛直播', '2026-12-09 21:39:35', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (63, 21, '赛后复盘与弹幕问答', '2026-12-09 23:39:35', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (64, 22, '赛前数据分析', '2026-12-09 19:38:35', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (65, 22, '正赛直播', '2026-12-09 21:38:35', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (66, 22, '赛后复盘与弹幕问答', '2026-12-09 23:38:35', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (67, 23, '赛前数据分析', '2026-12-09 19:37:35', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (68, 23, '正赛直播', '2026-12-09 21:37:35', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (69, 23, '赛后复盘与弹幕问答', '2026-12-09 23:37:35', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (70, 24, '赛前数据分析', '2026-12-09 19:36:35', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (71, 24, '正赛直播', '2026-12-09 21:36:35', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (72, 24, '赛后复盘与弹幕问答', '2026-12-09 23:36:35', 'upcoming');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (73, 25, '赛前数据分析', '2026-12-09 19:35:35', 'finished');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (74, 25, '正赛直播', '2026-12-09 21:35:35', 'live');
INSERT INTO "schedules" (id, room_id, title, start_time, status) VALUES (75, 25, '赛后复盘与弹幕问答', '2026-12-09 23:35:35', 'upcoming');

-- danmaku：200 行
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (1, 1, NULL, '夜风', '主播 666', '#ffb020', '2026-12-09 21:47:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (2, 1, NULL, '老张', '这波操作可以', '#ffffff', '2026-12-09 21:49:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (3, 1, NULL, '白糖', '前方高能', '#ffffff', '2026-12-09 21:51:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (4, 1, NULL, '不吃香菜', '来了来了', '#ffffff', '2026-12-09 21:53:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (5, 1, NULL, '一只猫', '这枪法绝了', '#ffffff', '2026-12-09 21:55:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (6, 1, NULL, '小橘', '笑死我了', '#ffffff', '2026-12-09 21:57:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (7, 2, NULL, '小橘', '来了来了', '#ffb020', '2026-12-09 21:45:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (8, 2, NULL, '橘子汽水', '这枪法绝了', '#ffffff', '2026-12-09 21:47:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (9, 2, NULL, '十点半', '笑死我了', '#ffffff', '2026-12-09 21:49:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (10, 2, NULL, '半糖', '主播几点下播', '#ffffff', '2026-12-09 21:51:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (11, 2, NULL, '路过的风', '关注了关注了', '#ffffff', '2026-12-09 21:53:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (12, 2, NULL, '阿七', '这波稳了', '#ffffff', '2026-12-09 21:55:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (13, 2, NULL, '半夏', '血亏', '#ffffff', '2026-12-09 21:57:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (14, 3, NULL, '阿七', '主播几点下播', '#ffb020', '2026-12-09 21:43:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (15, 3, NULL, '半夏', '关注了关注了', '#ffffff', '2026-12-09 21:45:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (16, 3, NULL, '夜风', '这波稳了', '#ffffff', '2026-12-09 21:47:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (17, 3, NULL, '老张', '血亏', '#ffffff', '2026-12-09 21:49:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (18, 3, NULL, '白糖', '666666', '#ffffff', '2026-12-09 21:51:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (19, 3, NULL, '不吃香菜', '太强了吧', '#ffffff', '2026-12-09 21:53:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (20, 3, NULL, '一只猫', '第一滴血', '#ffffff', '2026-12-09 21:55:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (21, 3, NULL, '小橘', '老板大气', '#ffb020', '2026-12-09 21:57:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (22, 4, NULL, '不吃香菜', '血亏', '#ffb020', '2026-12-09 21:41:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (23, 4, NULL, '一只猫', '666666', '#ffffff', '2026-12-09 21:43:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (24, 4, NULL, '小橘', '太强了吧', '#ffffff', '2026-12-09 21:45:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (25, 4, NULL, '橘子汽水', '第一滴血', '#ffffff', '2026-12-09 21:47:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (26, 4, NULL, '十点半', '老板大气', '#ffffff', '2026-12-09 21:49:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (27, 4, NULL, '半糖', '求带', '#ffffff', '2026-12-09 21:51:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (28, 4, NULL, '路过的风', '这地图我熟', '#ffffff', '2026-12-09 21:53:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (29, 4, NULL, '阿七', 'BP 有问题', '#ffb020', '2026-12-09 21:55:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (30, 4, NULL, '半夏', '上号上号', '#ffffff', '2026-12-09 21:57:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (31, 5, NULL, '半糖', '第一滴血', '#ffb020', '2026-12-09 21:39:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (32, 5, NULL, '路过的风', '老板大气', '#ffffff', '2026-12-09 21:41:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (33, 5, NULL, '阿七', '求带', '#ffffff', '2026-12-09 21:43:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (34, 5, NULL, '半夏', '这地图我熟', '#ffffff', '2026-12-09 21:45:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (35, 5, NULL, '夜风', 'BP 有问题', '#ffffff', '2026-12-09 21:47:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (36, 5, NULL, '老张', '上号上号', '#ffffff', '2026-12-09 21:49:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (37, 5, NULL, '白糖', '这也太秀了', '#ffffff', '2026-12-09 21:51:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (38, 5, NULL, '不吃香菜', '换我早死了', '#ffb020', '2026-12-09 21:53:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (39, 5, NULL, '一只猫', '主播 666', '#ffffff', '2026-12-09 21:55:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (40, 5, NULL, '小橘', '这波操作可以', '#ffffff', '2026-12-09 21:57:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (41, 6, NULL, '老张', '这地图我熟', '#ffb020', '2026-12-09 21:47:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (42, 6, NULL, '白糖', 'BP 有问题', '#ffffff', '2026-12-09 21:49:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (43, 6, NULL, '不吃香菜', '上号上号', '#ffffff', '2026-12-09 21:51:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (44, 6, NULL, '一只猫', '这也太秀了', '#ffffff', '2026-12-09 21:53:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (45, 6, NULL, '小橘', '换我早死了', '#ffffff', '2026-12-09 21:55:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (46, 6, NULL, '橘子汽水', '主播 666', '#ffffff', '2026-12-09 21:57:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (47, 7, NULL, '橘子汽水', '这也太秀了', '#ffb020', '2026-12-09 21:45:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (48, 7, NULL, '十点半', '换我早死了', '#ffffff', '2026-12-09 21:47:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (49, 7, NULL, '半糖', '主播 666', '#ffffff', '2026-12-09 21:49:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (50, 7, NULL, '路过的风', '这波操作可以', '#ffffff', '2026-12-09 21:51:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (51, 7, NULL, '阿七', '前方高能', '#ffffff', '2026-12-09 21:53:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (52, 7, NULL, '半夏', '来了来了', '#ffffff', '2026-12-09 21:55:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (53, 7, NULL, '夜风', '这枪法绝了', '#ffffff', '2026-12-09 21:57:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (54, 8, NULL, '半夏', '这波操作可以', '#ffb020', '2026-12-09 21:43:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (55, 8, NULL, '夜风', '前方高能', '#ffffff', '2026-12-09 21:45:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (56, 8, NULL, '老张', '来了来了', '#ffffff', '2026-12-09 21:47:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (57, 8, NULL, '白糖', '这枪法绝了', '#ffffff', '2026-12-09 21:49:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (58, 8, NULL, '不吃香菜', '笑死我了', '#ffffff', '2026-12-09 21:51:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (59, 8, NULL, '一只猫', '主播几点下播', '#ffffff', '2026-12-09 21:53:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (60, 8, NULL, '小橘', '关注了关注了', '#ffffff', '2026-12-09 21:55:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (61, 8, NULL, '橘子汽水', '这波稳了', '#ffb020', '2026-12-09 21:57:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (62, 9, NULL, '一只猫', '这枪法绝了', '#ffb020', '2026-12-09 21:41:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (63, 9, NULL, '小橘', '笑死我了', '#ffffff', '2026-12-09 21:43:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (64, 9, NULL, '橘子汽水', '主播几点下播', '#ffffff', '2026-12-09 21:45:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (65, 9, NULL, '十点半', '关注了关注了', '#ffffff', '2026-12-09 21:47:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (66, 9, NULL, '半糖', '这波稳了', '#ffffff', '2026-12-09 21:49:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (67, 9, NULL, '路过的风', '血亏', '#ffffff', '2026-12-09 21:51:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (68, 9, NULL, '阿七', '666666', '#ffffff', '2026-12-09 21:53:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (69, 9, NULL, '半夏', '太强了吧', '#ffb020', '2026-12-09 21:55:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (70, 9, NULL, '夜风', '第一滴血', '#ffffff', '2026-12-09 21:57:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (71, 10, NULL, '路过的风', '关注了关注了', '#ffb020', '2026-12-09 21:39:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (72, 10, NULL, '阿七', '这波稳了', '#ffffff', '2026-12-09 21:41:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (73, 10, NULL, '半夏', '血亏', '#ffffff', '2026-12-09 21:43:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (74, 10, NULL, '夜风', '666666', '#ffffff', '2026-12-09 21:45:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (75, 10, NULL, '老张', '太强了吧', '#ffffff', '2026-12-09 21:47:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (76, 10, NULL, '白糖', '第一滴血', '#ffffff', '2026-12-09 21:49:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (77, 10, NULL, '不吃香菜', '老板大气', '#ffffff', '2026-12-09 21:51:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (78, 10, NULL, '一只猫', '求带', '#ffb020', '2026-12-09 21:53:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (79, 10, NULL, '小橘', '这地图我熟', '#ffffff', '2026-12-09 21:55:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (80, 10, NULL, '橘子汽水', 'BP 有问题', '#ffffff', '2026-12-09 21:57:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (81, 11, NULL, '白糖', '666666', '#ffb020', '2026-12-09 21:47:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (82, 11, NULL, '不吃香菜', '太强了吧', '#ffffff', '2026-12-09 21:49:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (83, 11, NULL, '一只猫', '第一滴血', '#ffffff', '2026-12-09 21:51:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (84, 11, NULL, '小橘', '老板大气', '#ffffff', '2026-12-09 21:53:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (85, 11, NULL, '橘子汽水', '求带', '#ffffff', '2026-12-09 21:55:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (86, 11, NULL, '十点半', '这地图我熟', '#ffffff', '2026-12-09 21:57:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (87, 12, NULL, '十点半', '老板大气', '#ffb020', '2026-12-09 21:45:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (88, 12, NULL, '半糖', '求带', '#ffffff', '2026-12-09 21:47:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (89, 12, NULL, '路过的风', '这地图我熟', '#ffffff', '2026-12-09 21:49:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (90, 12, NULL, '阿七', 'BP 有问题', '#ffffff', '2026-12-09 21:51:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (91, 12, NULL, '半夏', '上号上号', '#ffffff', '2026-12-09 21:53:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (92, 12, NULL, '夜风', '这也太秀了', '#ffffff', '2026-12-09 21:55:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (93, 12, NULL, '老张', '换我早死了', '#ffffff', '2026-12-09 21:57:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (94, 13, NULL, '夜风', 'BP 有问题', '#ffb020', '2026-12-09 21:43:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (95, 13, NULL, '老张', '上号上号', '#ffffff', '2026-12-09 21:45:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (96, 13, NULL, '白糖', '这也太秀了', '#ffffff', '2026-12-09 21:47:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (97, 13, NULL, '不吃香菜', '换我早死了', '#ffffff', '2026-12-09 21:49:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (98, 13, NULL, '一只猫', '主播 666', '#ffffff', '2026-12-09 21:51:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (99, 13, NULL, '小橘', '这波操作可以', '#ffffff', '2026-12-09 21:53:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (100, 13, NULL, '橘子汽水', '前方高能', '#ffffff', '2026-12-09 21:55:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (101, 13, NULL, '十点半', '来了来了', '#ffb020', '2026-12-09 21:57:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (102, 14, NULL, '小橘', '换我早死了', '#ffb020', '2026-12-09 21:41:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (103, 14, NULL, '橘子汽水', '主播 666', '#ffffff', '2026-12-09 21:43:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (104, 14, NULL, '十点半', '这波操作可以', '#ffffff', '2026-12-09 21:45:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (105, 14, NULL, '半糖', '前方高能', '#ffffff', '2026-12-09 21:47:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (106, 14, NULL, '路过的风', '来了来了', '#ffffff', '2026-12-09 21:49:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (107, 14, NULL, '阿七', '这枪法绝了', '#ffffff', '2026-12-09 21:51:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (108, 14, NULL, '半夏', '笑死我了', '#ffffff', '2026-12-09 21:53:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (109, 14, NULL, '夜风', '主播几点下播', '#ffb020', '2026-12-09 21:55:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (110, 14, NULL, '老张', '关注了关注了', '#ffffff', '2026-12-09 21:57:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (111, 15, NULL, '阿七', '前方高能', '#ffb020', '2026-12-09 21:39:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (112, 15, NULL, '半夏', '来了来了', '#ffffff', '2026-12-09 21:41:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (113, 15, NULL, '夜风', '这枪法绝了', '#ffffff', '2026-12-09 21:43:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (114, 15, NULL, '老张', '笑死我了', '#ffffff', '2026-12-09 21:45:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (115, 15, NULL, '白糖', '主播几点下播', '#ffffff', '2026-12-09 21:47:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (116, 15, NULL, '不吃香菜', '关注了关注了', '#ffffff', '2026-12-09 21:49:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (117, 15, NULL, '一只猫', '这波稳了', '#ffffff', '2026-12-09 21:51:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (118, 15, NULL, '小橘', '血亏', '#ffb020', '2026-12-09 21:53:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (119, 15, NULL, '橘子汽水', '666666', '#ffffff', '2026-12-09 21:55:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (120, 15, NULL, '十点半', '太强了吧', '#ffffff', '2026-12-09 21:57:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (121, 16, NULL, '不吃香菜', '笑死我了', '#ffb020', '2026-12-09 21:47:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (122, 16, NULL, '一只猫', '主播几点下播', '#ffffff', '2026-12-09 21:49:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (123, 16, NULL, '小橘', '关注了关注了', '#ffffff', '2026-12-09 21:51:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (124, 16, NULL, '橘子汽水', '这波稳了', '#ffffff', '2026-12-09 21:53:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (125, 16, NULL, '十点半', '血亏', '#ffffff', '2026-12-09 21:55:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (126, 16, NULL, '半糖', '666666', '#ffffff', '2026-12-09 21:57:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (127, 17, NULL, '半糖', '这波稳了', '#ffb020', '2026-12-09 21:45:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (128, 17, NULL, '路过的风', '血亏', '#ffffff', '2026-12-09 21:47:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (129, 17, NULL, '阿七', '666666', '#ffffff', '2026-12-09 21:49:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (130, 17, NULL, '半夏', '太强了吧', '#ffffff', '2026-12-09 21:51:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (131, 17, NULL, '夜风', '第一滴血', '#ffffff', '2026-12-09 21:53:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (132, 17, NULL, '老张', '老板大气', '#ffffff', '2026-12-09 21:55:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (133, 17, NULL, '白糖', '求带', '#ffffff', '2026-12-09 21:57:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (134, 18, NULL, '老张', '太强了吧', '#ffb020', '2026-12-09 21:43:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (135, 18, NULL, '白糖', '第一滴血', '#ffffff', '2026-12-09 21:45:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (136, 18, NULL, '不吃香菜', '老板大气', '#ffffff', '2026-12-09 21:47:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (137, 18, NULL, '一只猫', '求带', '#ffffff', '2026-12-09 21:49:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (138, 18, NULL, '小橘', '这地图我熟', '#ffffff', '2026-12-09 21:51:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (139, 18, NULL, '橘子汽水', 'BP 有问题', '#ffffff', '2026-12-09 21:53:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (140, 18, NULL, '十点半', '上号上号', '#ffffff', '2026-12-09 21:55:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (141, 18, NULL, '半糖', '这也太秀了', '#ffb020', '2026-12-09 21:57:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (142, 19, NULL, '橘子汽水', '求带', '#ffb020', '2026-12-09 21:41:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (143, 19, NULL, '十点半', '这地图我熟', '#ffffff', '2026-12-09 21:43:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (144, 19, NULL, '半糖', 'BP 有问题', '#ffffff', '2026-12-09 21:45:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (145, 19, NULL, '路过的风', '上号上号', '#ffffff', '2026-12-09 21:47:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (146, 19, NULL, '阿七', '这也太秀了', '#ffffff', '2026-12-09 21:49:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (147, 19, NULL, '半夏', '换我早死了', '#ffffff', '2026-12-09 21:51:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (148, 19, NULL, '夜风', '主播 666', '#ffffff', '2026-12-09 21:53:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (149, 19, NULL, '老张', '这波操作可以', '#ffb020', '2026-12-09 21:55:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (150, 19, NULL, '白糖', '前方高能', '#ffffff', '2026-12-09 21:57:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (151, 20, NULL, '半夏', '上号上号', '#ffb020', '2026-12-09 21:39:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (152, 20, NULL, '夜风', '这也太秀了', '#ffffff', '2026-12-09 21:41:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (153, 20, NULL, '老张', '换我早死了', '#ffffff', '2026-12-09 21:43:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (154, 20, NULL, '白糖', '主播 666', '#ffffff', '2026-12-09 21:45:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (155, 20, NULL, '不吃香菜', '这波操作可以', '#ffffff', '2026-12-09 21:47:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (156, 20, NULL, '一只猫', '前方高能', '#ffffff', '2026-12-09 21:49:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (157, 20, NULL, '小橘', '来了来了', '#ffffff', '2026-12-09 21:51:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (158, 20, NULL, '橘子汽水', '这枪法绝了', '#ffb020', '2026-12-09 21:53:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (159, 20, NULL, '十点半', '笑死我了', '#ffffff', '2026-12-09 21:55:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (160, 20, NULL, '半糖', '主播几点下播', '#ffffff', '2026-12-09 21:57:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (161, 21, NULL, '一只猫', '主播 666', '#ffb020', '2026-12-09 21:47:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (162, 21, NULL, '小橘', '这波操作可以', '#ffffff', '2026-12-09 21:49:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (163, 21, NULL, '橘子汽水', '前方高能', '#ffffff', '2026-12-09 21:51:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (164, 21, NULL, '十点半', '来了来了', '#ffffff', '2026-12-09 21:53:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (165, 21, NULL, '半糖', '这枪法绝了', '#ffffff', '2026-12-09 21:55:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (166, 21, NULL, '路过的风', '笑死我了', '#ffffff', '2026-12-09 21:57:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (167, 22, NULL, '路过的风', '来了来了', '#ffb020', '2026-12-09 21:45:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (168, 22, NULL, '阿七', '这枪法绝了', '#ffffff', '2026-12-09 21:47:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (169, 22, NULL, '半夏', '笑死我了', '#ffffff', '2026-12-09 21:49:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (170, 22, NULL, '夜风', '主播几点下播', '#ffffff', '2026-12-09 21:51:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (171, 22, NULL, '老张', '关注了关注了', '#ffffff', '2026-12-09 21:53:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (172, 22, NULL, '白糖', '这波稳了', '#ffffff', '2026-12-09 21:55:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (173, 22, NULL, '不吃香菜', '血亏', '#ffffff', '2026-12-09 21:57:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (174, 23, NULL, '白糖', '主播几点下播', '#ffb020', '2026-12-09 21:43:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (175, 23, NULL, '不吃香菜', '关注了关注了', '#ffffff', '2026-12-09 21:45:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (176, 23, NULL, '一只猫', '这波稳了', '#ffffff', '2026-12-09 21:47:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (177, 23, NULL, '小橘', '血亏', '#ffffff', '2026-12-09 21:49:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (178, 23, NULL, '橘子汽水', '666666', '#ffffff', '2026-12-09 21:51:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (179, 23, NULL, '十点半', '太强了吧', '#ffffff', '2026-12-09 21:53:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (180, 23, NULL, '半糖', '第一滴血', '#ffffff', '2026-12-09 21:55:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (181, 23, NULL, '路过的风', '老板大气', '#ffb020', '2026-12-09 21:57:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (182, 24, NULL, '十点半', '血亏', '#ffb020', '2026-12-09 21:41:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (183, 24, NULL, '半糖', '666666', '#ffffff', '2026-12-09 21:43:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (184, 24, NULL, '路过的风', '太强了吧', '#ffffff', '2026-12-09 21:45:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (185, 24, NULL, '阿七', '第一滴血', '#ffffff', '2026-12-09 21:47:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (186, 24, NULL, '半夏', '老板大气', '#ffffff', '2026-12-09 21:49:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (187, 24, NULL, '夜风', '求带', '#ffffff', '2026-12-09 21:51:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (188, 24, NULL, '老张', '这地图我熟', '#ffffff', '2026-12-09 21:53:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (189, 24, NULL, '白糖', 'BP 有问题', '#ffb020', '2026-12-09 21:55:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (190, 24, NULL, '不吃香菜', '上号上号', '#ffffff', '2026-12-09 21:57:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (191, 25, NULL, '夜风', '第一滴血', '#ffb020', '2026-12-09 21:39:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (192, 25, NULL, '老张', '老板大气', '#ffffff', '2026-12-09 21:41:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (193, 25, NULL, '白糖', '求带', '#ffffff', '2026-12-09 21:43:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (194, 25, NULL, '不吃香菜', '这地图我熟', '#ffffff', '2026-12-09 21:45:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (195, 25, NULL, '一只猫', 'BP 有问题', '#ffffff', '2026-12-09 21:47:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (196, 25, NULL, '小橘', '上号上号', '#ffffff', '2026-12-09 21:49:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (197, 25, NULL, '橘子汽水', '这也太秀了', '#ffffff', '2026-12-09 21:51:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (198, 25, NULL, '十点半', '换我早死了', '#ffb020', '2026-12-09 21:53:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (199, 25, NULL, '半糖', '主播 666', '#ffffff', '2026-12-09 21:55:35');
INSERT INTO "danmaku" (id, room_id, user_id, nickname, content, color, created_at) VALUES (200, 25, NULL, '路过的风', '这波操作可以', '#ffffff', '2026-12-09 21:57:35');

-- follows：5 行
INSERT INTO "follows" (id, user_id, room_id, created_at) VALUES (1, 2, 1, '2026-12-09 20:29:35');
INSERT INTO "follows" (id, user_id, room_id, created_at) VALUES (2, 2, 4, '2026-12-09 18:59:35');
INSERT INTO "follows" (id, user_id, room_id, created_at) VALUES (3, 2, 7, '2026-12-09 17:29:35');
INSERT INTO "follows" (id, user_id, room_id, created_at) VALUES (4, 3, 2, '2026-12-09 15:59:35');
INSERT INTO "follows" (id, user_id, room_id, created_at) VALUES (5, 3, 5, '2026-12-09 14:29:35');

-- stats_daily：14 行
INSERT INTO "stats_daily" (id, stat_date, viewers, revenue, new_users) VALUES (1, '2026-11-26', 24542999, 10259723, 346);
INSERT INTO "stats_daily" (id, stat_date, viewers, revenue, new_users) VALUES (2, '2026-11-27', 23468909, 9599506, 338);
INSERT INTO "stats_daily" (id, stat_date, viewers, revenue, new_users) VALUES (3, '2026-11-28', 23102583, 9363948, 408);
INSERT INTO "stats_daily" (id, stat_date, viewers, revenue, new_users) VALUES (4, '2026-11-29', 23657128, 9680913, 400);
INSERT INTO "stats_daily" (id, stat_date, viewers, revenue, new_users) VALUES (5, '2026-11-30', 25158639, 10566056, 392);
INSERT INTO "stats_daily" (id, stat_date, viewers, revenue, new_users) VALUES (6, '2026-12-01', 27440903, 11919652, 462);
INSERT INTO "stats_daily" (id, stat_date, viewers, revenue, new_users) VALUES (7, '2026-12-02', 30179153, 13546840, 454);
INSERT INTO "stats_daily" (id, stat_date, viewers, revenue, new_users) VALUES (8, '2026-12-03', 32956023, 15197199, 446);
INSERT INTO "stats_daily" (id, stat_date, viewers, revenue, new_users) VALUES (9, '2026-12-04', 35346300, 16615603, 516);
INSERT INTO "stats_daily" (id, stat_date, viewers, revenue, new_users) VALUES (10, '2026-12-05', 37003284, 17594031, 508);
INSERT INTO "stats_daily" (id, stat_date, viewers, revenue, new_users) VALUES (11, '2026-12-06', 37729189, 18013810, 500);
INSERT INTO "stats_daily" (id, stat_date, viewers, revenue, new_users) VALUES (12, '2026-12-07', 37515310, 17869721, 570);
INSERT INTO "stats_daily" (id, stat_date, viewers, revenue, new_users) VALUES (13, '2026-12-08', 36543794, 17271049, 562);
INSERT INTO "stats_daily" (id, stat_date, viewers, revenue, new_users) VALUES (14, '2026-12-09', 35150649, 16419399, 554);

COMMIT;
PRAGMA foreign_keys = ON;

-- 导出完成：8 张表、4 个索引、364 行数据
