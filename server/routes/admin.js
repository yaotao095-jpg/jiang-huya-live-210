/**
 * 文件名：server/routes/admin.js
 * 作用：后台管理接口——仪表盘统计 + 直播间 / 主播 / 用户 三个实体的增删改查（含搜索、分页）
 *     所有接口都经过 requireAdmin，未登录或非管理员直接 401/403，满足"未登录访问管理接口被拦截"
 * 项目：虎牙直播 PC 网站 · 高级网页设计I 大作业
 * 作者：蒋瑞龙    学号：24001010210    班级：24002
 * 日期：2026-11-26
 */

'use strict';

const { getDb } = require('../db');
const { ok, fail, readJson, missingFields, requireAdmin } = require('../lib/reply');
const { createSalt, hashPassword } = require('../lib/auth');

/** 分页参数归一化 */
function paging(url) {
  const page = Math.max(1, Number(url.searchParams.get('page') || 1));
  const size = Math.min(50, Math.max(5, Number(url.searchParams.get('size') || 10)));
  const keyword = String(url.searchParams.get('keyword') || '').trim();
  return { page, size, keyword, offset: (page - 1) * size };
}

/**
 * 后台管理路由
 * @param {ReturnType<import('../lib/router').createRouter>} router
 */
function register(router) {
  const db = getDb();

  // ==================== 仪表盘统计 ====================
  router.get('/api/admin/stats/overview', (req, res) => {
    const user = requireAdmin(req, res);
    if (!user) return;

    const totals = {
      rooms: db.prepare('SELECT COUNT(*) AS c FROM rooms').get().c,
      liveRooms: db.prepare("SELECT COUNT(*) AS c FROM rooms WHERE status = 'live'").get().c,
      anchors: db.prepare('SELECT COUNT(*) AS c FROM anchors').get().c,
      users: db.prepare('SELECT COUNT(*) AS c FROM users').get().c,
      danmaku: db.prepare('SELECT COUNT(*) AS c FROM danmaku').get().c,
      viewers: db.prepare('SELECT COALESCE(SUM(viewers), 0) AS c FROM rooms').get().c,
      // 近 7 天新增用户、近 24 小时新增弹幕，用于统计卡片的副标题
      newUsers: db
        .prepare("SELECT COUNT(*) AS c FROM users WHERE created_at >= datetime('now', '-7 day')")
        .get().c,
      newDanmaku: db
        .prepare("SELECT COUNT(*) AS c FROM danmaku WHERE created_at >= datetime('now', '-1 day')")
        .get().c,
    };

    const trend = db
      .prepare('SELECT stat_date AS date, viewers, revenue, new_users AS newUsers FROM stats_daily ORDER BY stat_date ASC')
      .all();

    // 一级板块的直播间占比（环形图数据）
    const categoryShare = db
      .prepare(
        `SELECT p.name AS name, COUNT(r.id) AS value
         FROM categories p
         LEFT JOIN categories c ON c.parent_id = p.id
         LEFT JOIN rooms r ON r.category_id = c.id
         WHERE p.parent_id IS NULL
         GROUP BY p.id
         ORDER BY p.sort ASC`,
      )
      .all();

    const topRooms = db
      .prepare(
        `SELECT r.id, r.title, r.viewers, a.name AS anchorName
         FROM rooms r JOIN anchors a ON a.id = r.anchor_id
         ORDER BY r.viewers DESC LIMIT 5`,
      )
      .all();

    const latestDanmaku = db
      .prepare(
        `SELECT d.id, d.nickname, d.content, d.created_at AS createdAt, r.id AS roomId, r.title AS roomTitle
         FROM danmaku d JOIN rooms r ON r.id = d.room_id
         ORDER BY d.id DESC LIMIT 8`,
      )
      .all();

    return ok(res, { totals, trend, categoryShare, topRooms, latestDanmaku });
  });

  // ==================== 实体一：直播间 ====================
  router.get('/api/admin/rooms', (req, res, { url }) => {
    if (!requireAdmin(req, res)) return;
    const { page, size, keyword, offset } = paging(url);

    const where = ['1 = 1'];
    const params = [];
    if (keyword) {
      where.push('(r.title LIKE ? OR r.room_no LIKE ? OR a.name LIKE ?)');
      const like = `%${keyword}%`;
      params.push(like, like, like);
    }

    const whereSql = where.join(' AND ');
    const total = db
      .prepare(`SELECT COUNT(*) AS c FROM rooms r JOIN anchors a ON a.id = r.anchor_id WHERE ${whereSql}`)
      .get(...params).c;

    const list = db
      .prepare(
        `SELECT r.id, r.room_no AS roomNo, r.title, r.cover, r.viewers, r.likes, r.status, r.tags,
                r.description, r.category_id AS categoryId, r.anchor_id AS anchorId,
                r.started_at AS startedAt, c.name AS categoryName, a.name AS anchorName
         FROM rooms r
         JOIN categories c ON c.id = r.category_id
         JOIN anchors a ON a.id = r.anchor_id
         WHERE ${whereSql}
         ORDER BY r.id DESC
         LIMIT ? OFFSET ?`,
      )
      .all(...params, size, offset);

    return ok(res, { list, total, page, size, totalPages: Math.ceil(total / size) || 0 });
  });

  router.post('/api/admin/rooms', async (req, res) => {
    if (!requireAdmin(req, res)) return;
    const body = await readJson(req);
    const missing = missingFields(body, ['title', 'roomNo', 'categoryId', 'anchorId']);
    if (missing) return fail(res, 400, 4001, missing);

    const category = db.prepare('SELECT id FROM categories WHERE id = ?').get(Number(body.categoryId));
    if (!category) return fail(res, 400, 4001, '分类不存在');
    const anchor = db.prepare('SELECT id FROM anchors WHERE id = ?').get(Number(body.anchorId));
    if (!anchor) return fail(res, 400, 4001, '主播不存在');
    if (db.prepare('SELECT id FROM rooms WHERE room_no = ?').get(String(body.roomNo))) {
      return fail(res, 409, 4090, '房间号已存在');
    }

    const result = db
      .prepare(
        `INSERT INTO rooms (room_no, title, cover, category_id, anchor_id, viewers, likes, status, tags, description)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        String(body.roomNo),
        String(body.title),
        String(body.cover || 'img/cover/huya-01.jpg'),
        Number(body.categoryId),
        Number(body.anchorId),
        Number(body.viewers || 0),
        Number(body.likes || 0),
        body.status === 'offline' ? 'offline' : 'live',
        String(body.tags || ''),
        String(body.description || ''),
      );

    return ok(res, { id: Number(result.lastInsertRowid) }, '直播间已创建');
  });

  router.put('/api/admin/rooms/:id', async (req, res, { params }) => {
    if (!requireAdmin(req, res)) return;
    const id = Number(params.id);
    const exists = db.prepare('SELECT id FROM rooms WHERE id = ?').get(id);
    if (!exists) return fail(res, 404, 4040, '直播间不存在');

    const body = await readJson(req);
    if (body.categoryId && !db.prepare('SELECT id FROM categories WHERE id = ?').get(Number(body.categoryId))) {
      return fail(res, 400, 4001, '分类不存在');
    }
    if (body.anchorId && !db.prepare('SELECT id FROM anchors WHERE id = ?').get(Number(body.anchorId))) {
      return fail(res, 400, 4001, '主播不存在');
    }

    db.prepare(
      `UPDATE rooms SET
         title = COALESCE(NULLIF(?, ''), title),
         cover = COALESCE(NULLIF(?, ''), cover),
         room_no = COALESCE(NULLIF(?, ''), room_no),
         category_id = COALESCE(?, category_id),
         anchor_id = COALESCE(?, anchor_id),
         viewers = COALESCE(?, viewers),
         likes = COALESCE(?, likes),
         status = COALESCE(NULLIF(?, ''), status),
         tags = COALESCE(?, tags),
         description = COALESCE(?, description)
       WHERE id = ?`,
    ).run(
      String(body.title ?? ''),
      String(body.cover ?? ''),
      String(body.roomNo ?? ''),
      body.categoryId ? Number(body.categoryId) : null,
      body.anchorId ? Number(body.anchorId) : null,
      body.viewers === undefined ? null : Number(body.viewers),
      body.likes === undefined ? null : Number(body.likes),
      String(body.status ?? ''),
      body.tags === undefined ? null : String(body.tags),
      body.description === undefined ? null : String(body.description),
      id,
    );

    return ok(res, { id }, '直播间已更新');
  });

  router.delete('/api/admin/rooms/:id', (req, res, { params }) => {
    if (!requireAdmin(req, res)) return;
    const result = db.prepare('DELETE FROM rooms WHERE id = ?').run(Number(params.id));
    if (result.changes === 0) return fail(res, 404, 4040, '直播间不存在');
    return ok(res, { id: Number(params.id) }, '直播间已删除');
  });

  // ==================== 实体二：主播 ====================
  router.get('/api/admin/anchors', (req, res, { url }) => {
    if (!requireAdmin(req, res)) return;
    const { page, size, keyword, offset } = paging(url);

    const where = ['1 = 1'];
    const params = [];
    if (keyword) {
      where.push('(a.name LIKE ? OR a.intro LIKE ?)');
      const like = `%${keyword}%`;
      params.push(like, like);
    }
    const whereSql = where.join(' AND ');

    const total = db.prepare(`SELECT COUNT(*) AS c FROM anchors a WHERE ${whereSql}`).get(...params).c;
    const list = db
      .prepare(
        `SELECT a.id, a.name, a.avatar, a.intro, a.level, a.fans, a.created_at AS createdAt,
                (SELECT COUNT(*) FROM rooms r WHERE r.anchor_id = a.id) AS roomCount
         FROM anchors a WHERE ${whereSql}
         ORDER BY a.id DESC LIMIT ? OFFSET ?`,
      )
      .all(...params, size, offset);

    return ok(res, { list, total, page, size, totalPages: Math.ceil(total / size) || 0 });
  });

  router.post('/api/admin/anchors', async (req, res) => {
    if (!requireAdmin(req, res)) return;
    const body = await readJson(req);
    const missing = missingFields(body, ['name']);
    if (missing) return fail(res, 400, 4001, missing);

    const result = db
      .prepare('INSERT INTO anchors (name, avatar, intro, level, fans) VALUES (?, ?, ?, ?, ?)')
      .run(
        String(body.name).trim(),
        String(body.avatar || 'img/avatar/a01.svg'),
        String(body.intro || ''),
        Number(body.level || 1),
        Number(body.fans || 0),
      );
    return ok(res, { id: Number(result.lastInsertRowid) }, '主播已创建');
  });

  router.put('/api/admin/anchors/:id', async (req, res, { params }) => {
    if (!requireAdmin(req, res)) return;
    const id = Number(params.id);
    if (!db.prepare('SELECT id FROM anchors WHERE id = ?').get(id)) {
      return fail(res, 404, 4040, '主播不存在');
    }
    const body = await readJson(req);

    db.prepare(
      `UPDATE anchors SET
         name = COALESCE(NULLIF(?, ''), name),
         avatar = COALESCE(NULLIF(?, ''), avatar),
         intro = COALESCE(?, intro),
         level = COALESCE(?, level),
         fans = COALESCE(?, fans)
       WHERE id = ?`,
    ).run(
      String(body.name ?? ''),
      String(body.avatar ?? ''),
      body.intro === undefined ? null : String(body.intro),
      body.level === undefined ? null : Number(body.level),
      body.fans === undefined ? null : Number(body.fans),
      id,
    );
    return ok(res, { id }, '主播已更新');
  });

  router.delete('/api/admin/anchors/:id', (req, res, { params }) => {
    if (!requireAdmin(req, res)) return;
    const id = Number(params.id);
    const rooms = db.prepare('SELECT COUNT(*) AS c FROM rooms WHERE anchor_id = ?').get(id).c;
    if (rooms > 0) return fail(res, 409, 4090, `该主播下还有 ${rooms} 个直播间，请先处理直播间`);
    const result = db.prepare('DELETE FROM anchors WHERE id = ?').run(id);
    if (result.changes === 0) return fail(res, 404, 4040, '主播不存在');
    return ok(res, { id }, '主播已删除');
  });

  // ==================== 实体三：用户 ====================
  router.get('/api/admin/users', (req, res, { url }) => {
    if (!requireAdmin(req, res)) return;
    const { page, size, keyword, offset } = paging(url);

    const where = ['1 = 1'];
    const params = [];
    if (keyword) {
      where.push('(u.username LIKE ? OR u.nickname LIKE ?)');
      const like = `%${keyword}%`;
      params.push(like, like);
    }
    const whereSql = where.join(' AND ');

    const total = db.prepare(`SELECT COUNT(*) AS c FROM users u WHERE ${whereSql}`).get(...params).c;
    const list = db
      .prepare(
        `SELECT u.id, u.username, u.nickname, u.avatar, u.role, u.status, u.created_at AS createdAt,
                (SELECT COUNT(*) FROM follows f WHERE f.user_id = u.id) AS followCount
         FROM users u WHERE ${whereSql}
         ORDER BY u.id ASC LIMIT ? OFFSET ?`,
      )
      .all(...params, size, offset);

    return ok(res, { list, total, page, size, totalPages: Math.ceil(total / size) || 0 });
  });

  router.post('/api/admin/users', async (req, res) => {
    if (!requireAdmin(req, res)) return;
    const body = await readJson(req);
    const missing = missingFields(body, ['username', 'password', 'nickname']);
    if (missing) return fail(res, 400, 4001, missing);

    const username = String(body.username).trim();
    if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) return fail(res, 400, 4001, '用户名需为 3~20 位字母、数字或下划线');
    if (String(body.password).length < 6) return fail(res, 400, 4001, '密码至少 6 位');
    if (db.prepare('SELECT id FROM users WHERE username = ?').get(username)) {
      return fail(res, 409, 4090, '用户名已存在');
    }

    const salt = createSalt();
    const result = db
      .prepare('INSERT INTO users (username, password_hash, salt, nickname, avatar, role, status) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(
        username,
        hashPassword(String(body.password), salt),
        salt,
        String(body.nickname).trim(),
        String(body.avatar || 'img/avatar/user.svg'),
        body.role === 'admin' ? 'admin' : 'user',
        body.status === 0 ? 0 : 1,
      );

    return ok(res, { id: Number(result.lastInsertRowid) }, '用户已创建');
  });

  router.put('/api/admin/users/:id', async (req, res, { params }) => {
    if (!requireAdmin(req, res)) return;
    const id = Number(params.id);
    const target = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    if (!target) return fail(res, 404, 4040, '用户不存在');

    const body = await readJson(req);
    const role = body.role === 'admin' ? 'admin' : body.role === 'user' ? 'user' : null;
    if (target.username === 'admin' && role === 'user') {
      return fail(res, 400, 4001, '不能取消内置管理员的权限');
    }

    db.prepare(
      `UPDATE users SET
         nickname = COALESCE(NULLIF(?, ''), nickname),
         avatar = COALESCE(NULLIF(?, ''), avatar),
         role = COALESCE(?, role),
         status = COALESCE(?, status)
       WHERE id = ?`,
    ).run(
      String(body.nickname ?? ''),
      String(body.avatar ?? ''),
      role,
      body.status === undefined ? null : Number(body.status) === 0 ? 0 : 1,
      id,
    );

    if (body.password) {
      if (String(body.password).length < 6) return fail(res, 400, 4001, '密码至少 6 位');
      const salt = createSalt();
      db.prepare('UPDATE users SET password_hash = ?, salt = ? WHERE id = ?')
        .run(hashPassword(String(body.password), salt), salt, id);
    }

    return ok(res, { id }, '用户已更新');
  });

  router.delete('/api/admin/users/:id', (req, res, { params }) => {
    if (!requireAdmin(req, res)) return;
    const id = Number(params.id);
    const target = db.prepare('SELECT username FROM users WHERE id = ?').get(id);
    if (!target) return fail(res, 404, 4040, '用户不存在');
    if (target.username === 'admin') return fail(res, 400, 4001, '内置管理员账号不可删除');

    db.prepare('DELETE FROM users WHERE id = ?').run(id);
    return ok(res, { id }, '用户已删除');
  });
}

module.exports = { register };
