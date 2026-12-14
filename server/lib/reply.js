/**
 * 文件名：server/lib/reply.js
 * 作用：统一响应格式（{code, message, data}）、请求体解析、参数校验、登录/管理员拦截
 * 项目：虎牙直播 PC 网站 · 高级网页设计I 大作业
 * 作者：蒋瑞龙    学号：24001010210    班级：24002
 * 日期：2026-11-26
 */

'use strict';

const { parseToken, tokenFromRequest } = require('./auth');

/** 统一响应体最大请求体 1MB */
const BODY_LIMIT = 1024 * 1024;

/**
 * 输出 JSON
 */
function sendJson(res, httpStatus, payload) {
  const text = JSON.stringify(payload);
  res.writeHead(httpStatus, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(text),
    'Cache-Control': 'no-store',
  });
  res.end(text);
}

/**
 * 成功响应：code 恒为 0
 * @param {import('node:http').ServerResponse} res
 * @param {*} data 业务数据
 * @param {string} [message]
 */
// 【答辩·T04】所有接口返回同一个格式
// 这段做了什么：ok() 和 fail() 两个函数，把成功与失败都包成 {code, message, data} 再发回前端，失败时顺带设置对应的 HTTP 状态码。
// 一句话：统一回 {code, message, data}，code 为 0 表示成功，非 0 是业务错误码。
// 再说：HTTP 状态码管「通不通」，code 管「业务成不成」，两层分开，前端一套代码就能处理所有接口。
function ok(res, data = null, message = 'ok') {
  sendJson(res, 200, { code: 0, message, data });
}

/**
 * 失败响应：code 为业务错误码，同时设置对应 HTTP 状态码
 * 4001 参数错误 / 4010 未登录或令牌失效 / 4030 无权限 / 4040 资源不存在 / 4090 冲突 / 5000 服务器错误
 */
function fail(res, httpStatus, code, message) {
  sendJson(res, httpStatus, { code, message, data: null });
}

/**
 * 读取并解析 JSON 请求体
 * @returns {Promise<object>}
 */
function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];

    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > BODY_LIMIT) {
        reject(Object.assign(new Error('请求体过大'), { code: 4001, status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) return resolve({});
      try {
        const parsed = JSON.parse(raw);
        resolve(parsed && typeof parsed === 'object' ? parsed : {});
      } catch {
        reject(Object.assign(new Error('请求体不是合法 JSON'), { code: 4001, status: 400 }));
      }
    });

    req.on('error', reject);
  });
}

/**
 * 必填校验
 * @param {object} body
 * @param {string[]} fields
 * @returns {string|null} 有缺失时返回提示文案
 */
function missingFields(body, fields) {
  const missing = fields.filter((key) => {
    const value = body[key];
    return value === undefined || value === null || String(value).trim() === '';
  });
  return missing.length ? `缺少必填字段：${missing.join('、')}` : null;
}

/**
 * 取当前登录用户（不强制）
 * @returns {{uid:number, role:string, username:string}|null}
 */
function currentUser(req) {
  return parseToken(tokenFromRequest(req));
}

/**
 * 取当前登录用户，未登录直接返回 401
 * @returns {object|null} 已登录返回载荷，否则 null（响应已发出）
 */
// 【答辩·T05】后台接口统一先查票据
// 这段做了什么：requireLogin 从请求头取票据、查出当前用户；没有或已过期就回 401 加业务码 4010，前端据此跳登录页。后台每个接口第一行都调它。
// 一句话：后台每个接口第一行调 requireLogin，没带或带了过期的票据就直接回 401 加业务码 4010。
// 再说：前端看到 401 统一跳登录页，不用每个页面各写一套判断。
function requireLogin(req, res) {
  const user = currentUser(req);
  if (!user) {
    fail(res, 401, 4010, '未登录或登录已过期，请重新登录');
    return null;
  }
  return user;
}

/**
 * 管理员校验：未登录 401，非管理员 403（后台接口的鉴权入口）
 * @returns {object|null}
 */
function requireAdmin(req, res) {
  const user = requireLogin(req, res);
  if (!user) return null;
  if (user.role !== 'admin') {
    fail(res, 403, 4030, '无管理员权限');
    return null;
  }
  return user;
}

module.exports = {
  sendJson,
  ok,
  fail,
  readJson,
  missingFields,
  currentUser,
  requireLogin,
  requireAdmin,
};
