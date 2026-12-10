/**
 * 文件名：server/lib/auth.js
 * 作用：密码加盐哈希（scrypt）、登录令牌（HMAC-SHA256 签名）、鉴权中间件
 * 项目：虎牙直播 PC 网站 · 高级网页设计I 大作业
 * 作者：蒋瑞龙    学号：24001010210    班级：24002
 * 日期：2026-11-26
 */

'use strict';

const crypto = require('node:crypto');

/** 签名密钥：优先读环境变量，保证换机器也能跑 */
const SECRET = process.env.APP_SECRET || 'jiang-huya-live-210-2a7f1c';
/** 令牌有效期 7 天（毫秒） */
const TOKEN_TTL = 7 * 24 * 60 * 60 * 1000;

/**
 * 生成加密盐
 * @returns {string} 16 字节随机盐的十六进制串
 */
function createSalt() {
  return crypto.randomBytes(16).toString('hex');
}

/**
 * scrypt 加盐哈希（比直接 sha256 更抗彩虹表，属于"密码加密存储"高阶功能）
 * @param {string} password 明文密码
 * @param {string} salt 盐
 * @returns {string} 64 字节哈希的十六进制串
 */
function hashPassword(password, salt) {
// 【答辩·T05】密码存法：scrypt 加盐，绝不存明文
// 每个用户单独随机 salt，scryptSync 迭代计算 64 字节再转 hex；scrypt 故意慢，暴力破解成本高。
// 比对用 crypto.timingSafeEqual 而不是 ===：=== 在第一个不同字节就返回，响应时间能被用来逐字节猜内容（时序攻击）。
  return crypto.scryptSync(String(password), salt, 64).toString('hex');
}

/**
 * 校验密码
 */
function verifyPassword(password, salt, expectedHash) {
  const actual = hashPassword(password, salt);
  const a = Buffer.from(actual, 'hex');
  const b = Buffer.from(expectedHash, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function base64url(input) {
  return Buffer.from(input).toString('base64url');
}

/**
 * 签发令牌：主题.过期时间.签名
 * @param {{id:number, role:string, username:string}} user
 */
function signToken(user) {
  const payload = { uid: user.id, role: user.role, username: user.username, exp: Date.now() + TOKEN_TTL };
  const body = base64url(JSON.stringify(payload));
// 【答辩·T05】token：载荷 + HMAC 签名，不是简单 base64
// 结构是 base64url(载荷).签名，签名用服务端 SECRET 做 HMAC-SHA256；
// 好处是后端无状态：验签通过即信任，改一个字节就对不上，验签失败直接当未登录，7 天过期。
// 注意这不是加密：载荷可读、只是不可篡改——所以载荷里绝不放密码之类的东西。
  const sign = crypto.createHmac('sha256', SECRET).update(body).digest('base64url');
  return `${body}.${sign}`;
}

/**
 * 解析并校验令牌
 * @returns {object|null} 有效时返回载荷，失效返回 null
 */
function parseToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;

  const [body, sign] = token.split('.');
  const expect = crypto.createHmac('sha256', SECRET).update(body).digest('base64url');
  if (sign !== expect) return null;

  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!payload || typeof payload.exp !== 'number' || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

/**
 * 从请求头取令牌
 * @param {import('node:http').IncomingMessage} req
 */
function tokenFromRequest(req) {
  const raw = req.headers.authorization || '';
  return raw.startsWith('Bearer ') ? raw.slice(7).trim() : '';
}

module.exports = {
  createSalt,
  hashPassword,
  verifyPassword,
  signToken,
  parseToken,
  tokenFromRequest,
  TOKEN_TTL,
};
