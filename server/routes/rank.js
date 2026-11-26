/**
 * 文件名：server/routes/rank.js
 * 作用：排行榜接口（直播间人气榜 / 主播粉丝榜）
 * 项目：虎牙直播 PC 网站 · 高级网页设计I 大作业
 * 作者：蒋瑞龙    学号：24001010210    班级：24002
 * 日期：2026-11-26
 */

'use strict';

const { getDb } = require('../db');
const { ok } = require('../lib/reply');

/**
 * 排行榜路由
 * @param {ReturnType<import('../lib/router').createRouter>} router
 */
function register(router) {
  const db = getDb();

  router.get('/api/rank', (req, res, { url }) => {
    const type = String(url.searchParams.get('type') || 'viewers');
    const limit = Math.min(20, Math.max(3, Number(url.searchParams.get('limit') || 10)));

    if (type === 'anchors') {
      const list = db
        .prepare(
          `SELECT a.id, a.name, a.avatar, a.level, a.fans,
                  COUNT(r.id) AS roomCount,
                  COALESCE(SUM(r.viewers), 0) AS totalViewers
           FROM anchors a
           LEFT JOIN rooms r ON r.anchor_id = a.id
           GROUP BY a.id
           ORDER BY a.fans DESC
           LIMIT ?`,
        )
        .all(limit);
      return ok(res, { type, list });
    }

    const list = db
      .prepare(
        `SELECT r.id, r.title, r.cover, r.viewers, r.likes, r.tags,
                c.name AS categoryName, a.name AS anchorName, a.avatar AS anchorAvatar
         FROM rooms r
         JOIN categories c ON c.id = r.category_id
         JOIN anchors a ON a.id = r.anchor_id
         ORDER BY r.viewers DESC
         LIMIT ?`,
      )
      .all(limit)
      .map((row) => ({ ...row, tags: row.tags ? String(row.tags).split(',').filter(Boolean) : [] }));

    return ok(res, { type: 'viewers', list });
  });
}

module.exports = { register };
