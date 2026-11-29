/**
 * 文件名：server/routes/anchors.js
 * 作用：主播相关接口。GET /api/anchors/:id 返回主播资料 + 名下直播间 + 粉丝排名
 * 项目：虎牙直播 PC 网站 · 高级网页设计I 三级项目
 * 作者：蒋瑞龙    学号：24001010210    班级：24002
 * 日期：2026-11-26
 */

'use strict';

const { getDb } = require('../db');
const { ok, fail } = require('../lib/reply');

function register(router) {
  /**
   * GET /api/anchors/:id
   * 响应 data = { anchor, stats:{ roomCount, liveCount, viewers, likes, rank }, rooms[] }
   * rank = 该主播在粉丝榜里的名次（粉丝数比它多的主播数 + 1）
   */
  router.get('/api/anchors/:id', (req, res, { params }) => {
    const db = getDb();
    const id = Number(params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return fail(res, 400, 4001, '主播编号不合法');
    }

    const anchor = db
      .prepare(
        `SELECT id, name, avatar, intro, level, fans, created_at AS createdAt
         FROM anchors WHERE id = ?`,
      )
      .get(id);
    if (!anchor) {
      return fail(res, 404, 4040, '主播不存在');
    }

    const stats = db
      .prepare(
        `SELECT COUNT(*) AS roomCount,
                COALESCE(SUM(viewers), 0) AS viewers,
                COALESCE(SUM(likes), 0) AS likes
         FROM rooms WHERE anchor_id = ?`,
      )
      .get(id);

    const liveCount = db
      .prepare("SELECT COUNT(*) AS c FROM rooms WHERE anchor_id = ? AND status = 'live'")
      .get(id).c;

    const rank =
      db.prepare('SELECT COUNT(*) AS c FROM anchors WHERE fans > ?').get(anchor.fans).c + 1;

    const rooms = db
      .prepare(
        `SELECT r.id, r.room_no AS roomNo, r.title, r.cover, r.viewers, r.likes, r.status, r.tags,
                c.name AS categoryName, c.slug AS categorySlug
         FROM rooms r JOIN categories c ON c.id = r.category_id
         WHERE r.anchor_id = ?
         ORDER BY r.viewers DESC`,
      )
      .all(id)
      .map((room) => ({ ...room, tags: room.tags ? String(room.tags).split(',').filter(Boolean) : [] }));

    return ok(res, {
      anchor,
      stats: {
        ...stats,
        liveCount,
        rank,
        fansTotal: db.prepare('SELECT COALESCE(SUM(fans), 0) AS c FROM anchors').get().c,
      },
      rooms,
    });
  });
}

module.exports = { register };
