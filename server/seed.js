/**
 * 文件名：server/seed.js
 * 作用：初始化数据库并写入测试数据（分类、主播、直播间、节目单、弹幕、用户、每日统计）
 * 用法：node server/seed.js --force   等价于 npm run seed（会删掉旧库重建）
 * 项目：虎牙直播 PC 网站 · 高级网页设计I 大作业
 * 作者：蒋瑞龙    学号：24001010210    班级：24002
 * 日期：2026-11-26
 */

'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { getDb, DB_PATH } = require('./db');
const { createSalt, hashPassword } = require('./lib/auth');

const FORCE = process.argv.includes('--force');

/** 统一的时间格式化：SQLite 里存 'YYYY-MM-DD HH:MM:SS'，便于排序与展示 */
function localTime(offsetMinutes = 0) {
  const date = new Date(Date.now() + offsetMinutes * 60 * 1000);
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} `
    + `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

/** 一级分类（虎牙首页顶部的四大板块） */
const LEVEL1 = [
  { name: '网游竞技', slug: 'netgame', sort: 1, description: 'LOL、CS2、无畏契约、三角洲行动等热门竞技项目' },
  { name: '单机热游', slug: 'single', sort: 2, description: '吃鸡、我的世界、Rust 等单机与联机大作' },
  { name: '娱乐天地', slug: 'ent', sort: 3, description: '星秀、户外、一起看，全天候陪伴' },
  { name: '手游休闲', slug: 'mobile', sort: 4, description: '王者荣耀、和平精英、棋牌休闲' },
];

/** 二级分类 */
const LEVEL2 = [
  { name: '英雄联盟', slug: 'lol', parent: 'netgame', sort: 1, description: '召唤师峡谷高分段排位与赛事解说' },
  { name: 'CS2', slug: 'cs2', parent: 'netgame', sort: 2, description: 'Major 赛事、天梯上分、武器皮肤' },
  { name: '无畏契约', slug: 'valorant', parent: 'netgame', sort: 3, description: '特工竞技、上分教学、解说杯' },
  { name: '三角洲行动', slug: 'delta', parent: 'netgame', sort: 4, description: '全装跑刀、撤离战斗、组队开黑' },
  { name: '天天吃鸡', slug: 'pubg', parent: 'single', sort: 1, description: 'PUBG 四排、刚枪集锦、赛事直播' },
  { name: '我的世界', slug: 'mc', parent: 'single', sort: 2, description: '建筑、生存、模组整合包' },
  { name: '失控进化', slug: 'rust', parent: 'single', sort: 3, description: 'Rust 开荒、抄家、团队合作' },
  { name: '星秀', slug: 'star', parent: 'ent', sort: 1, description: '唱歌、舞蹈、颜值主播在线互动' },
  { name: '户外', slug: 'outdoor', parent: 'ent', sort: 2, description: '探店、旅行、露营、生活记录' },
  { name: '一起看', slug: 'watch', parent: 'ent', sort: 3, description: '影视、动漫、赛事一起看' },
  { name: '王者荣耀', slug: 'honor', parent: 'mobile', sort: 1, description: '王者百星、上分教学、巅峰赛' },
  { name: '和平精英', slug: 'peace', parent: 'mobile', sort: 2, description: '海岛刚枪、四排吃鸡、职业赛事' },
  { name: '棋牌休闲', slug: 'chess', parent: 'mobile', sort: 3, description: '斗地主、象棋、麻将休闲局' },
];

/** 主播（示例数据；存在 data/snapshot.json 时会被真实快照覆盖） */
const ANCHORS_DEMO = [
  { name: '悲喜', avatar: 'a01.svg', level: 28, fans: 1860000, intro: 'CS2 前职业选手，Major 赛事解说，擅长狙击位与残局处理。' },
  { name: '沫子', avatar: 'a02.svg', level: 26, fans: 1280000, intro: '吃鸡老玩家，枪法稳、节奏快，直播间氛围轻松。' },
  { name: '韦神', avatar: 'a03.svg', level: 30, fans: 2400000, intro: 'PUBG 世界冠军，战术指挥型选手，四排配合教学。' },
  { name: '卡尔', avatar: 'a04.svg', level: 25, fans: 960000, intro: '云顶之弈高分段玩家，阵容开发与运营思路清晰。' },
  { name: '张大仙', avatar: 'a05.svg', level: 32, fans: 3600000, intro: '王者荣耀人气主播，英雄池深，上分教学细致。' },
  { name: '鲨鱼哟', avatar: 'a06.svg', level: 27, fans: 1520000, intro: '和平精英海岛图专家，刚枪与运营兼顾。' },
  { name: '童锦程', avatar: 'a07.svg', level: 29, fans: 2100000, intro: '户外与三角洲双修，跑刀收益流打法开创者之一。' },
  { name: '语澄一', avatar: 'a08.svg', level: 24, fans: 780000, intro: '星秀歌手，擅长流行与民谣，每晚八点开唱。' },
  { name: '拉风龙', avatar: 'a09.svg', level: 26, fans: 1120000, intro: 'PUBG 爆破模式常驻主播，版本更新第一时间实测。' },
  { name: '小超梦', avatar: 'a10.svg', level: 27, fans: 1340000, intro: '英雄联盟打野教学，节奏型英雄专精。' },
  { name: 'UZI', avatar: 'a11.svg', level: 33, fans: 4200000, intro: '英雄联盟传奇 ADC，峡谷之巅常驻，赛事复盘。' },
  { name: '寒冰', avatar: 'a12.svg', level: 23, fans: 620000, intro: '无畏契约特工专精，段位冲击与枪法训练。' },
];

/** 直播间示例数据（存在 data/snapshot.json 时会被真实快照覆盖） */
const ROOMS_DEMO = [
  {
    roomNo: '660153', title: '【直播】Major 新加坡站 2 点 FAZE 开打', category: 'cs2', anchor: 1,
    viewers: 128600, likes: 3200, tags: 'CS2,赛事,解说', cover: 1,
    description: '2026 PGL 新加坡 Major 淘汰赛第二日，FAZE 对阵 NAVI。全程中文解说，赛前数据分析、赛后战术复盘，欢迎在弹幕里一起聊 BP。',
  },
  {
    roomNo: '520886', title: '三分钟一把 巨爽巨解压', category: 'pubg', anchor: 2,
    viewers: 96200, likes: 2600, tags: '吃鸡,四排,娱乐', cover: 2,
    description: '海岛图四排速刷，平均三分钟一把，落地成盒也要笑着打。想看稳健运营的兄弟可以点个关注，每晚七点准时开播。',
  },
  {
    roomNo: '173920', title: 'PUBG 爆破模式 12 月 2 日即将上线！', category: 'pubg', anchor: 9,
    viewers: 74500, likes: 1980, tags: '吃鸡,新版本,爆破', cover: 3,
    description: '新版本爆破模式实测：地图点位、武器配装、进攻节奏全套讲解。12 月 2 日正式上线前，先把套路练熟。',
  },
  {
    roomNo: '881234', title: '冲击王者百星 上分教学（附铭文推荐）', category: 'honor', anchor: 5,
    viewers: 187300, likes: 5400, tags: '王者荣耀,上分,教学', cover: 4,
    description: '当前版本强势英雄池：打野节奏、对抗路细节、辅助视野。每局结束口播复盘，弹幕提问优先回答。',
  },
  {
    roomNo: '310078', title: '云顶之弈 新赛季阵容一套带走', category: 'lol', anchor: 4,
    viewers: 65300, likes: 1720, tags: '云顶之弈,阵容,运营', cover: 5,
    description: '新赛季 14.23 版本阵容梯度：T0 阵容三套、过渡思路、装备优先级。全程讲解 D 牌与站位。',
  },
  {
    roomNo: '109922', title: '艾欧尼亚大师局 二连击破', category: 'lol', anchor: 10,
    viewers: 142800, likes: 4100, tags: 'LOL,打野,高分段', cover: 6,
    description: '打野节奏教学：前三级路线、入侵时机、控龙节奏。大师局实战，边打边讲思路。',
  },
  {
    roomNo: '666888', title: '老玩家回归 峡谷之巅冲分', category: 'lol', anchor: 11,
    viewers: 356000, likes: 12800, tags: 'LOL,ADC,峡谷之巅', cover: 7,
    description: '回归直播第一局，峡谷之巅排位。ADC 对线细节、团战站位、赛后复盘，老观众都懂。',
  },
  {
    roomNo: '471201', title: '海岛刚枪 四排吃鸡（附带跳点图）', category: 'peace', anchor: 6,
    viewers: 118400, likes: 3300, tags: '和平精英,刚枪,跳点', cover: 8,
    description: '海岛图热门跳点收益分析：P 城、军事基地、G 港。刚枪与运营两种节奏自由切换。',
  },
  {
    roomNo: '903517', title: '三角洲行动 全装跑刀 两小时一千万', category: 'delta', anchor: 7,
    viewers: 89900, likes: 2450, tags: '三角洲,跑刀,收益', cover: 9,
    description: '零成本跑刀路线：出生点选择、撤离点规避、保险箱优先级。两小时目标一千万，达不到就加播。',
  },
  {
    roomNo: '228045', title: '越南生活 18 年的老黄 给媳妇做饭', category: 'outdoor', anchor: 7,
    viewers: 42600, likes: 1180, tags: '户外,美食,生活', cover: 10,
    description: '在越南生活 18 年，带你看看当地的菜市场与家常菜。今天做一道酸汤鱼，弹幕可以点菜。',
  },
  {
    roomNo: '555001', title: '七年相伴 感恩有你｜深夜电台', category: 'star', anchor: 8,
    viewers: 57300, likes: 1620, tags: '星秀,唱歌,电台', cover: 11,
    description: '七年老主播的深夜电台，点歌、聊天、讲故事。适合加班和睡前的背景音。',
  },
  {
    roomNo: '712340', title: '无畏契约 解说杯 半决赛', category: 'valorant', anchor: 12,
    viewers: 96800, likes: 2740, tags: '无畏契约,赛事,解说', cover: 12,
    description: '解说杯半决赛，四支队伍争夺决赛名额。特工 BP 分析、经济局决策、残局处理细节。',
  },
  {
    roomNo: '334455', title: '我的世界 生存第 100 天（建筑向）', category: 'mc', anchor: 3,
    viewers: 38700, likes: 990, tags: '我的世界,生存,建筑', cover: 13,
    description: '生存模式第 100 天，准备建一座海岛城堡。材料清单、红石机关、光影配置都在简介里。',
  },
  {
    roomNo: '990011', title: 'Rust 开荒第一天 抄家预警', category: 'rust', anchor: 9,
    viewers: 31200, likes: 860, tags: 'Rust,开荒,团队', cover: 14,
    description: '新服开荒第一天，从石斧到钢门。团队分工、基地选址、防空投，全程实录。',
  },
  {
    roomNo: '808080', title: '一起看：本周高分电影推荐', category: 'watch', anchor: 8,
    viewers: 26900, likes: 720, tags: '一起看,电影,推荐', cover: 15,
    description: '本周院线与流媒体高分片单，边看边聊。片单与时间轴放在简介，方便回看。',
  },
  {
    roomNo: '121212', title: '斗地主 欢乐局 输了就唱歌', category: 'chess', anchor: 5,
    viewers: 21400, likes: 610, tags: '棋牌,斗地主,娱乐', cover: 16,
    description: '斗地主欢乐局，输了唱歌、赢了抽奖。纯娱乐局，欢迎来玩。',
  },
  {
    roomNo: '454545', title: 'CS2 天梯上分 冲击 2 万分', category: 'cs2', anchor: 1,
    viewers: 63400, likes: 1680, tags: 'CS2,天梯,上分', cover: 17,
    description: '天梯冲分实录，每局结束后讲关键回合。狙击位与残局处理是重点。',
  },
  {
    roomNo: '787878', title: '王者荣耀 巅峰赛 2100 分冲刺', category: 'honor', anchor: 5,
    viewers: 132500, likes: 3820, tags: '王者荣耀,巅峰赛,冲分', cover: 18,
    description: '巅峰赛 2100 分冲刺，边打边讲。英雄池与 BP 思路同步更新在简介。',
  },
];

/* ---------- 真实快照（server/tools/fetch_huya.py 生成），有就用它建库 ---------- */
const SNAPSHOT_PATH = path.join(__dirname, 'data', 'snapshot.json');
let SNAPSHOT = null;
try {
  if (fs.existsSync(SNAPSHOT_PATH)) {
    const parsed = JSON.parse(fs.readFileSync(SNAPSHOT_PATH, 'utf8'));
    if (Array.isArray(parsed.rooms) && parsed.rooms.length > 0) SNAPSHOT = parsed;
  }
} catch (error) {
  console.warn('[seed] snapshot.json 读取失败，改用内置示例数据：', error.message);
}
if (SNAPSHOT) {
  console.log(`[seed] 使用真实快照：${SNAPSHOT.rooms.length} 个直播间 / ${SNAPSHOT.anchors.length} 个主播（抓取于 ${SNAPSHOT.fetchedAt}）`);
}
const ANCHORS = SNAPSHOT ? SNAPSHOT.anchors : ANCHORS_DEMO;
const ROOMS = SNAPSHOT ? SNAPSHOT.rooms : ROOMS_DEMO;

/**
 * 快照里只有标题、分类、人气这些字段，没有简介；
 * 直接拿标题当简介会出现「简介 = 房间标题」的重复，这里按分类与房间信息补一段可读说明。
 */
if (SNAPSHOT) {
  const slugName = new Map([...LEVEL1, ...LEVEL2].map((item) => [item.slug, item.name]));
  const snapshotDay = String(SNAPSHOT.fetchedAt || '').slice(0, 10) || '2026-12-09';
  const viewerText = (value) => (value >= 10000 ? `${(value / 10000).toFixed(1)} 万` : String(value));

  ANCHORS.forEach((item, index) => {
    const room = ROOMS.find((candidate) => candidate.anchor === index + 1) || ROOMS[index];
    const category = room ? slugName.get(room.category) || room.category : '综合';
    item.intro = room
      ? `虎牙「${category}」分区主播，当前在播《${room.title}》，直播间人气 ${viewerText(room.viewers)}。资料取自公开列表接口快照（${snapshotDay}）。`
      : `虎牙「${category}」分区主播，资料取自公开列表接口快照（${snapshotDay}）。`;
  });

  ROOMS.forEach((item) => {
    const anchor = ANCHORS[item.anchor - 1];
    const category = slugName.get(item.category) || item.category;
    item.description = `《${item.title}》正在直播，主播 ${anchor ? anchor.name : '—'}，分类 ${category}，当前人气 ${viewerText(item.viewers)}。`
      + `本页为课程练习作品，房间与主播信息取自虎牙公开直播列表接口的快照（${snapshotDay}），仅作教学演示。`;
  });
}

/** 节目单模板：按直播间生成 */
const SCHEDULE_TEMPLATES = [
  { title: '赛前数据分析', offset: -120, status: 'finished' },
  { title: '正赛直播', offset: 0, status: 'live' },
  { title: '赛后复盘与弹幕问答', offset: 120, status: 'upcoming' },
];

/** 弹幕内容池 */
const DANMAKU_POOL = [
  '主播 666', '这波操作可以', '前方高能', '来了来了', '这枪法绝了',
  '笑死我了', '主播几点下播', '关注了关注了', '这波稳了', '血亏',
  '666666', '太强了吧', '第一滴血', '老板大气', '求带',
  '这地图我熟', 'BP 有问题', '上号上号', '这也太秀了', '换我早死了',
];

/** 弹幕昵称池 */
const NICK_POOL = ['夜风', '小橘', '阿七', '不吃香菜', '半糖', '老张', '橘子汽水', '半夏', '一只猫', '路过的风', '白糖', '十点半'];

/** 每日统计：近 14 天（有真实快照时，基准值按快照总人气放大） */
function buildStats(baseViewers = 98000) {
  const rows = [];
  for (let i = 13; i >= 0; i -= 1) {
    const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    const pad = (value) => String(value).padStart(2, '0');
    const statDate = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    const wave = Math.sin(i / 2.2) * baseViewers * 0.18;
    rows.push({
      statDate,
      viewers: Math.round(baseViewers + (13 - i) * baseViewers * 0.026 + wave),
      revenue: Math.round(baseViewers * 0.43 + (13 - i) * baseViewers * 0.015 + wave * 0.6),
      newUsers: Math.round(320 + (13 - i) * 18 + (i % 3) * 26),
    });
  }
  return rows;
}

function main() {
  if (FORCE) {
    ['', '-wal', '-shm'].forEach((suffix) => {
      const file = DB_PATH + suffix;
      if (fs.existsSync(file)) fs.unlinkSync(file);
    });
    console.log('[seed] 已删除旧数据库，开始重建');
  }

  const db = getDb();
  const count = db.prepare('SELECT COUNT(*) AS total FROM users').get().total;
  if (count > 0 && !FORCE) {
    console.log(`[seed] 数据库已有 ${count} 个用户，跳过。需要重建请执行 npm run seed`);
    return;
  }

  const insertUser = db.prepare(
    'INSERT INTO users (username, password_hash, salt, nickname, avatar, role, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
  );
  const insertCategory = db.prepare(
    'INSERT INTO categories (name, slug, parent_id, icon, description, sort) VALUES (?, ?, ?, ?, ?, ?)',
  );
  const insertAnchor = db.prepare(
    'INSERT INTO anchors (name, avatar, intro, level, fans, created_at) VALUES (?, ?, ?, ?, ?, ?)',
  );
  const insertRoom = db.prepare(
    `INSERT INTO rooms (room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description, started_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const insertSchedule = db.prepare(
    'INSERT INTO schedules (room_id, title, start_time, status) VALUES (?, ?, ?, ?)',
  );
  const insertDanmaku = db.prepare(
    'INSERT INTO danmaku (room_id, user_id, nickname, content, color, created_at) VALUES (?, ?, ?, ?, ?, ?)',
  );
  const insertStats = db.prepare(
    'INSERT INTO stats_daily (stat_date, viewers, revenue, new_users) VALUES (?, ?, ?, ?)',
  );

  // ---------- 用户：管理员 + 两个普通用户（密码统一加盐哈希） ----------
  const users = [
    { username: 'admin', password: 'admin123', nickname: '站点管理员', avatar: 'img/avatar/admin.svg', role: 'admin' },
    { username: 'jiang', password: '123456', nickname: '蒋瑞龙', avatar: 'img/avatar/user.svg', role: 'user' },
    { username: 'guest', password: 'guest123', nickname: '路过的观众', avatar: 'img/avatar/a03.svg', role: 'user' },
  ];
  users.forEach((item) => {
    const salt = createSalt();
    insertUser.run(
      item.username,
      hashPassword(item.password, salt),
      salt,
      item.nickname,
      item.avatar,
      item.role,
      1,
      localTime(-240),
    );
  });

  // ---------- 分类：先一级，再按 slug 找到父 id 插二级 ----------
  const idBySlug = new Map();
  LEVEL1.forEach((item) => {
    const result = insertCategory.run(item.name, item.slug, null, '', item.description, item.sort);
    idBySlug.set(item.slug, Number(result.lastInsertRowid));
  });
  LEVEL2.forEach((item) => {
    const parentId = idBySlug.get(item.parent);
    const result = insertCategory.run(item.name, item.slug, parentId, '', item.description, item.sort);
    idBySlug.set(item.slug, Number(result.lastInsertRowid));
  });

  // ---------- 主播 ----------
  ANCHORS.forEach((item, index) => {
    insertAnchor.run(item.name, `img/avatar/${item.avatar}`, item.intro, item.level, item.fans, localTime(-720 - index * 60));
  });

  // ---------- 直播间 + 节目单 + 弹幕 ----------
  ROOMS.forEach((item, index) => {
    const categoryId = idBySlug.get(item.category);
    const cover = typeof item.cover === 'string'
      ? item.cover
      : `img/cover/cover-${String(item.cover).padStart(2, '0')}.svg`;
    const startedAt = localTime(-(30 + index * 7));
    const result = insertRoom.run(
      item.roomNo,
      item.title,
      cover,
      categoryId,
      item.anchor,
      item.viewers,
      item.likes,
      'live',
      item.tags,
      item.description,
      startedAt,
    );
    const roomId = Number(result.lastInsertRowid);

    SCHEDULE_TEMPLATES.forEach((schedule, scheduleIndex) => {
      insertSchedule.run(roomId, schedule.title, localTime(schedule.offset - index), schedule.status);
    });

    // 每个直播间 6~10 条弹幕
    const total = 6 + (index % 5);
    for (let i = 0; i < total; i += 1) {
      const content = DANMAKU_POOL[(index * 3 + i) % DANMAKU_POOL.length];
      const nickname = NICK_POOL[(index + i * 5) % NICK_POOL.length];
      const color = i % 7 === 0 ? '#ffb020' : '#ffffff';
      insertDanmaku.run(roomId, null, nickname, content, color, localTime(-(total - i) * 2));
    }
  });

  // ---------- 关注关系（演示"我的-关注"与后台统计） ----------
  const followStmt = db.prepare('INSERT INTO follows (user_id, room_id, created_at) VALUES (?, ?, ?)');
  [[2, 1], [2, 4], [2, 7], [3, 2], [3, 5]].forEach(([userId, roomId], index) => {
    followStmt.run(userId, roomId, localTime(-(index + 1) * 90));
  });

  // ---------- 每日统计（仪表盘图表数据源） ----------
  const statsBase = SNAPSHOT
    ? Math.round(SNAPSHOT.rooms.reduce((sum, room) => sum + room.viewers, 0) * 0.55)
    : 98000;
  buildStats(statsBase).forEach((row) => {
    insertStats.run(row.statDate, row.viewers, row.revenue, row.newUsers);
  });

  const summary = {
    users: db.prepare('SELECT COUNT(*) AS c FROM users').get().c,
    categories: db.prepare('SELECT COUNT(*) AS c FROM categories').get().c,
    anchors: db.prepare('SELECT COUNT(*) AS c FROM anchors').get().c,
    rooms: db.prepare('SELECT COUNT(*) AS c FROM rooms').get().c,
    schedules: db.prepare('SELECT COUNT(*) AS c FROM schedules').get().c,
    danmaku: db.prepare('SELECT COUNT(*) AS c FROM danmaku').get().c,
    follows: db.prepare('SELECT COUNT(*) AS c FROM follows').get().c,
    stats: db.prepare('SELECT COUNT(*) AS c FROM stats_daily').get().c,
  };
  console.log('[seed] 数据初始化完成：', summary);
  console.log('[seed] 测试账号 → 管理员 admin / admin123，普通用户 jiang / 123456');
}

main();
