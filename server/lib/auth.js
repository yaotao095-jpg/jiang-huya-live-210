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
  // 【答辩·T05】密码不存明文，加盐再算一遍
  // 这段做了什么：注册时用随机盐 + scrypt 算哈希存库；登录时用同样的盐再算一遍，和库里的哈希做固定耗时比较，对得上才算密码正确。
  // 一句话：每个用户随机一段盐，和密码一起算出哈希存进库；登录时再算一次比对，原密码谁也不知道。
  // 再说：比对用固定的耗时比较，防止别人靠「响应快慢」猜密码。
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
  // 【答辩·T05】登录后发一张「签名票据」，后端不记状态
  // 这段做了什么：登录成功签一张「载荷.签名」的票据发回前端；之后每次请求解析它——签名对、没过期才认为登录有效。
  // 一句话：把用户 id 和过期时间拼起来，用服务端密钥算一个签名，一起发给前端。
  // 再说：下次请求带上它，后端重新算签名比对，被改过就拒掉，服务器不用存登录状态。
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
