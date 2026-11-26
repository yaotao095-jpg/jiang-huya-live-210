/**
 * 文件名：server/routes/categories.js
 * 作用：获取分类树（一级板块 + 二级分类 + 各分类在线直播间数量）
 * 项目：虎牙直播 PC 网站 · 高级网页设计I 大作业
 * 作者：蒋瑞龙    学号：24001010210    班级：24002
 * 日期：2026-11-26
 */

'use strict';

const { getDb } = require('../db');
const { ok } = require('../lib/reply');

/**
 * 分类路由
 * @param {ReturnType<import('../lib/router').createRouter>} router
 */
function register(router) {
  const db = getDb();

  // 分类树：首页导航与栏目首页的筛选条都用它
  router.get('/api/categories', (_req, res) => {
    const rows = db.prepare('SELECT id, name, slug, parent_id, description, sort FROM categories ORDER BY sort ASC, id ASC').all();

    const childrenOf = new Map();
    rows.forEach((row) => {
      const key = row.parent_id ?? 0;
      if (!childrenOf.has(key)) childrenOf.set(key, []);
      childrenOf.get(key).push(row);
    });

    const roomCount = new Map(
      db.prepare('SELECT category_id, COUNT(*) AS total FROM rooms WHERE status = \'live\' GROUP BY category_id')
        .all()
        .map((row) => [row.category_id, row.total]),
    );

    const tree = (childrenOf.get(0) || []).map((level1) => {
      const children = (childrenOf.get(level1.id) || []).map((level2) => ({
        id: level2.id,
        name: level2.name,
        slug: level2.slug,
        description: level2.description,
        roomCount: roomCount.get(level2.id) || 0,
      }));

      return {
        id: level1.id,
        name: level1.name,
        slug: level1.slug,
        description: level1.description,
        roomCount: children.reduce((sum, item) => sum + item.roomCount, 0),
        children,
      };
    });

    return ok(res, tree);
  });
}

module.exports = { register };
