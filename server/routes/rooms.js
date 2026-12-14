/**
 * 文件名：server/routes/rooms.js
 * 作用：直播间列表（分页 / 分类 / 搜索 / 排序）、详情（URL 传参按 id 取）、弹幕、关注
 * 项目：虎牙直播 PC 网站 · 高级网页设计I 大作业
 * 作者：蒋瑞龙    学号：24001010210    班级：24002
 * 日期：2026-11-26
 */

'use strict';

const { getDb } = require('../db');
const { ok, fail, readJson, missingFields, requireLogin, currentUser } = require('../lib/reply');

/** 列表项统一字段（列表页与详情页共用，保证两处数据同源） */
// 【答辩·T03】列表和详情查的字段只写一次
// 这段做了什么：把列表页和详情页都要的那串字段（房间号、标题、封面、人气、分类、主播）写成一个常量，两处 SQL 共用；查询条件全部用 ? 占位符传。
// 一句话：字段清单抽成一个常量，列表页和详情页共用，加字段只改一处，两边不会对不上。
// 再说：条件值全部用占位符传、不拼字符串，防止被注入。
const LIST_COLUMNS = `
  r.id, r.room_no AS roomNo, r.title, r.cover, r.viewers, r.likes, r.status,
  r.tags, r.started_at AS startedAt,
  c.id AS categoryId, c.name AS categoryName, c.slug AS categorySlug,
  a.id AS anchorId, a.name AS anchorName, a.avatar AS anchorAvatar, a.level AS anchorLevel
`;

/**
 * 把数据库行转成前端要的结构（tags 是逗号分隔字符串）
 */
function toRoom(row) {
  return {
    ...row,
    tags: row.tags ? String(row.tags).split(',').filter(Boolean) : [],
  };
}

/**
 * 分类 slug → 该分类及其子分类的 id 列表（点一级分类能带出下属全部直播间）
 */
function resolveCategoryIds(db, slug) {
  if (!slug || slug === 'all') return null;

  const category = db.prepare('SELECT id FROM categories WHERE slug = ?').get(slug);
  if (!category) return [];

  const children = db.prepare('SELECT id FROM categories WHERE parent_id = ?').all(category.id);
  return [category.id, ...children.map((row) => row.id)];
}

/**
 * 直播间路由
 * @param {ReturnType<import('../lib/router').createRouter>} router
 */
function register(router) {
  const db = getDb();

  // ---------- 列表：GET /api/rooms?category=lol&keyword=xxx&sort=hot&page=1&size=8 ----------
  router.get('/api/rooms', (req, res, { url }) => {
    const page = Math.max(1, Number(url.searchParams.get('page') || 1));
    const size = Math.min(24, Math.max(1, Number(url.searchParams.get('size') || 8)));
    const keyword = String(url.searchParams.get('keyword') || '').trim();
    const category = String(url.searchParams.get('category') || 'all').trim();
    const sort = String(url.searchParams.get('sort') || 'hot');

    const where = ['1 = 1'];
    const params = [];

    const categoryIds = resolveCategoryIds(db, category);
    if (categoryIds) {
      if (categoryIds.length === 0) {
        return ok(res, { list: [], total: 0, page, size, totalPages: 0 });
      }
      where.push(`r.category_id IN (${categoryIds.map(() => '?').join(',')})`);
      params.push(...categoryIds);
    }

    if (keyword) {
      where.push('(r.title LIKE ? OR r.tags LIKE ? OR a.name LIKE ? OR r.room_no LIKE ?)');
      const like = `%${keyword}%`;
      params.push(like, like, like, like);
    }

    const orderBy = sort === 'new'
      ? 'r.started_at DESC, r.id DESC'
      : 'r.viewers DESC, r.id ASC';

    const whereSql = where.join(' AND ');
    const total = db
      .prepare(`SELECT COUNT(*) AS total FROM rooms r JOIN anchors a ON a.id = r.anchor_id WHERE ${whereSql}`)
      .get(...params).total;

    const rows = db
      .prepare(
        `SELECT ${LIST_COLUMNS}
         FROM rooms r
         JOIN categories c ON c.id = r.category_id
         JOIN anchors a ON a.id = r.anchor_id
         WHERE ${whereSql}
         ORDER BY ${orderBy}
         LIMIT ? OFFSET ?`,
      )
      .all(...params, size, (page - 1) * size);

    return ok(res, {
      list: rows.map(toRoom),
      total,
      page,
      size,
      totalPages: Math.ceil(total / size) || 0,
    });
  });

  // ---------- 详情：GET /api/rooms/:id（详情页通过 URL 的 ?id= 传参再请求这里） ----------
  router.get('/api/rooms/:id', (req, res, { params }) => {
    const id = Number(params.id);
    if (!Number.isInteger(id) || id <= 0) return fail(res, 400, 4001, '直播间 id 不合法');

    const row = db
      .prepare(
        `SELECT ${LIST_COLUMNS}, r.description, a.intro AS anchorIntro, a.fans AS anchorFans
         FROM rooms r
         JOIN categories c ON c.id = r.category_id
         JOIN anchors a ON a.id = r.anchor_id
         WHERE r.id = ?`,
      )
      .get(id);

    if (!row) return fail(res, 404, 4040, '直播间不存在或已下架');

    // 详情内容必须多于列表：主播简介、节目单、弹幕、推荐位
    const schedules = db
      .prepare('SELECT id, title, start_time AS startTime, status FROM schedules WHERE room_id = ? ORDER BY start_time ASC')
      .all(id);

    const danmaku = db
      .prepare('SELECT id, nickname, content, color, created_at AS createdAt FROM danmaku WHERE room_id = ? ORDER BY id DESC LIMIT 20')
      .all(id)
      .reverse();

    const recommend = db
      .prepare(
        `SELECT ${LIST_COLUMNS}
         FROM rooms r
         JOIN categories c ON c.id = r.category_id
         JOIN anchors a ON a.id = r.anchor_id
         WHERE r.category_id = ? AND r.id <> ?
         ORDER BY r.viewers DESC LIMIT 4`,
      )
      .all(row.categoryId, id)
      .map(toRoom);

    const user = currentUser(req);
    const followed = user
      ? Boolean(db.prepare('SELECT id FROM follows WHERE user_id = ? AND room_id = ?').get(user.uid, id))
      : false;

    return ok(res, {
      ...toRoom(row),
      description: row.description,
      anchor: {
        id: row.anchorId,
        name: row.anchorName,
        avatar: row.anchorAvatar,
        level: row.anchorLevel,
        fans: row.anchorFans,
        intro: row.anchorIntro,
      },
      schedules,
      danmaku,
      recommend,
      followed,
    });
  });

  // ---------- 弹幕：GET 拉取 / POST 发送 ----------
  router.get('/api/rooms/:id/danmaku', (req, res, { params }) => {
    const limit = Math.min(50, Math.max(1, Number(new URL(req.url, 'http://localhost').searchParams.get('limit') || 20)));
    const rows = db
      .prepare('SELECT id, nickname, content, color, created_at AS createdAt FROM danmaku WHERE room_id = ? ORDER BY id DESC LIMIT ?')
      .all(Number(params.id), limit)
      .reverse();
    return ok(res, rows);
  });

  router.post('/api/rooms/:id/danmaku', async (req, res, { params }) => {
    const user = requireLogin(req, res);
    if (!user) return;

    const body = await readJson(req);
    const missing = missingFields(body, ['content']);
    if (missing) return fail(res, 400, 4001, missing);

    const content = String(body.content).trim();
    if (content.length > 50) return fail(res, 400, 4001, '弹幕最多 50 个字');

    const room = db.prepare('SELECT id FROM rooms WHERE id = ?').get(Number(params.id));
    if (!room) return fail(res, 404, 4040, '直播间不存在');

    const nickname = db.prepare('SELECT nickname FROM users WHERE id = ?').get(user.uid).nickname;
    const result = db
      .prepare('INSERT INTO danmaku (room_id, user_id, nickname, content, color) VALUES (?, ?, ?, ?, ?)')
      .run(room.id, user.uid, nickname, content, '#ffb020');

    return ok(res, { id: Number(result.lastInsertRowid), nickname, content, color: '#ffb020' }, '弹幕已发送');
  });

  // ---------- 关注 / 取消关注 ----------
  router.post('/api/rooms/:id/follow', (req, res, { params }) => {
    const user = requireLogin(req, res);
    if (!user) return;

    const roomId = Number(params.id);
    const exists = db.prepare('SELECT id FROM follows WHERE user_id = ? AND room_id = ?').get(user.uid, roomId);

    if (exists) {
      db.prepare('DELETE FROM follows WHERE id = ?').run(exists.id);
      return ok(res, { followed: false }, '已取消关注');
    }

    const room = db.prepare('SELECT id FROM rooms WHERE id = ?').get(roomId);
    if (!room) return fail(res, 404, 4040, '直播间不存在');

    db.prepare('INSERT INTO follows (user_id, room_id) VALUES (?, ?)').run(user.uid, roomId);
    return ok(res, { followed: true }, '关注成功');
  });

  // ---------- 我的关注（"我的"页面用） ----------
  router.get('/api/follows', (req, res) => {
    const user = requireLogin(req, res);
    if (!user) return;

    const rows = db
      .prepare(
        `SELECT ${LIST_COLUMNS}, f.created_at AS followedAt
         FROM follows f
         JOIN rooms r ON r.id = f.room_id
         JOIN categories c ON c.id = r.category_id
         JOIN anchors a ON a.id = r.anchor_id
         WHERE f.user_id = ?
         ORDER BY f.id DESC`,
      )
      .all(user.uid)
      .map(toRoom);

    return ok(res, rows);
  });
}

module.exports = { register };
