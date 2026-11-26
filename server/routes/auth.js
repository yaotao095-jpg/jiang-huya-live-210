/**
 * 文件名：server/routes/auth.js
 * 作用：注册 / 登录 / 当前用户 / 修改资料 / 修改密码
 * 项目：虎牙直播 PC 网站 · 高级网页设计I 大作业
 * 作者：蒋瑞龙    学号：24001010210    班级：24002
 * 日期：2026-11-26
 */

'use strict';

const { getDb } = require('../db');
const { ok, fail, readJson, missingFields, requireLogin } = require('../lib/reply');
const { createSalt, hashPassword, verifyPassword, signToken } = require('../lib/auth');

/** 对外输出的用户字段（绝不返回 password_hash / salt） */
function publicUser(row) {
  return {
    id: row.id,
    username: row.username,
    nickname: row.nickname,
    avatar: row.avatar,
    role: row.role,
    createdAt: row.created_at,
  };
}

/**
 * 注册路由
 * @param {ReturnType<import('../lib/router').createRouter>} router
 */
function register(router) {
  const db = getDb();

  // 注册：用户名 3~20 位字母数字下划线，密码至少 6 位
  router.post('/api/auth/register', async (req, res) => {
    const body = await readJson(req);
    const missing = missingFields(body, ['username', 'password']);
    if (missing) return fail(res, 400, 4001, missing);

    const username = String(body.username).trim();
    const password = String(body.password);
    const nickname = String(body.nickname || username).trim().slice(0, 20);

    if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) {
      return fail(res, 400, 4001, '用户名需为 3~20 位字母、数字或下划线');
    }
    if (password.length < 6) {
      return fail(res, 400, 4001, '密码至少 6 位');
    }

    const exists = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
    if (exists) return fail(res, 409, 4090, '该用户名已被注册');

    const salt = createSalt();
    const result = db
      .prepare('INSERT INTO users (username, password_hash, salt, nickname, avatar, role, status) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(username, hashPassword(password, salt), salt, nickname, 'img/avatar/user.svg', 'user', 1);

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(Number(result.lastInsertRowid));
    return ok(res, { token: signToken(user), user: publicUser(user) }, '注册成功');
  });

  // 登录
  router.post('/api/auth/login', async (req, res) => {
    const body = await readJson(req);
    const missing = missingFields(body, ['username', 'password']);
    if (missing) return fail(res, 400, 4001, missing);

    const username = String(body.username).trim();
    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
    if (!user) return fail(res, 401, 4010, '用户名或密码错误');
    if (user.status !== 1) return fail(res, 403, 4030, '该账号已被禁用');

    const passed = verifyPassword(String(body.password), user.salt, user.password_hash);
    if (!passed) return fail(res, 401, 4010, '用户名或密码错误');

    return ok(res, { token: signToken(user), user: publicUser(user) }, '登录成功');
  });

  // 当前登录用户（刷新页面时恢复登录态）
  router.get('/api/auth/me', (req, res) => {
    const payload = requireLogin(req, res);
    if (!payload) return;

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(payload.uid);
    if (!user) return fail(res, 404, 4040, '用户不存在');
    return ok(res, publicUser(user));
  });

  // 修改昵称 / 头像
  router.put('/api/auth/profile', async (req, res) => {
    const payload = requireLogin(req, res);
    if (!payload) return;

    const body = await readJson(req);
    const nickname = String(body.nickname ?? '').trim();
    const avatar = String(body.avatar ?? '').trim();

    if (nickname && (nickname.length < 2 || nickname.length > 20)) {
      return fail(res, 400, 4001, '昵称长度需为 2~20 个字符');
    }
    if (avatar && !/^img\/avatar\/[A-Za-z0-9_-]+\.svg$/.test(avatar)) {
      return fail(res, 400, 4001, '头像路径不合法');
    }

    db.prepare('UPDATE users SET nickname = COALESCE(NULLIF(?, \'\'), nickname), avatar = COALESCE(NULLIF(?, \'\'), avatar) WHERE id = ?')
      .run(nickname, avatar, payload.uid);

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(payload.uid);
    return ok(res, publicUser(user), '资料已更新');
  });

  // 修改密码（校验原密码）
  router.post('/api/auth/password', async (req, res) => {
    const payload = requireLogin(req, res);
    if (!payload) return;

    const body = await readJson(req);
    const missing = missingFields(body, ['oldPassword', 'newPassword']);
    if (missing) return fail(res, 400, 4001, missing);
    if (String(body.newPassword).length < 6) return fail(res, 400, 4001, '新密码至少 6 位');

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(payload.uid);
    if (!verifyPassword(String(body.oldPassword), user.salt, user.password_hash)) {
      return fail(res, 400, 4001, '原密码不正确');
    }

    const salt = createSalt();
    db.prepare('UPDATE users SET password_hash = ?, salt = ? WHERE id = ?')
      .run(hashPassword(String(body.newPassword), salt), salt, payload.uid);

    return ok(res, null, '密码已修改');
  });
}

module.exports = { register, publicUser };
