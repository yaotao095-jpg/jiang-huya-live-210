/**
 * 文件名：server/index.js
 * 作用：项目后端入口。同时起两个服务：
 *     1) API 服务（默认 3000）：全部 /api/* 接口，统一 {code,message,data} 响应，带 CORS
 *     2) 静态服务（默认 8080）：托管 css/js/img 与所有 html 页面，即"前后端分离"里的前端
 * 项目：虎牙直播 PC 网站 · 高级网页设计I 大作业
 * 作者：蒋瑞龙    学号：24001010210    班级：24002
 * 日期：2026-11-26
 */

'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { URL } = require('node:url');

const ROOT = path.join(__dirname, '..');

/**
 * 极简 .env 读取（不引入 dotenv 依赖）：KEY=VALUE，# 开头忽略
 * 依次尝试三个位置，谁先存在用谁（Windows 资源管理器不方便建以点开头的文件，
 * 所以在项目根建 server.env 也能生效，避免同学为了改名折腾半天）：
 *   1) server/.env
 *   2) 项目根/server.env
 *   3) 项目根/.env
 */
function loadEnv() {
  const candidates = [
    path.join(__dirname, '.env'),
    path.join(ROOT, 'server.env'),
    path.join(ROOT, '.env'),
  ];
  const envFile = candidates.find((file) => fs.existsSync(file));
  if (!envFile) return;
  fs.readFileSync(envFile, 'utf8')
    .split(/\r?\n/)
    .forEach((line) => {
      const text = line.trim();
      if (!text || text.startsWith('#')) return;
      const index = text.indexOf('=');
      if (index === -1) return;
      const key = text.slice(0, index).trim();
      const value = text.slice(index + 1).trim();
      if (key && process.env[key] === undefined) process.env[key] = value;
    });
}

loadEnv();

const { createRouter } = require('./lib/router');
const { fail } = require('./lib/reply');
const API_PORT = Number(process.env.API_PORT || 3000);
// 本机 8080 常被 Java/Tomcat 占用，默认改用 8090
const WEB_PORT = Number(process.env.WEB_PORT || 8090);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.mp4': 'video/mp4',
  '.md': 'text/markdown; charset=utf-8',
};

// ---------------- 路由注册 ----------------
const router = createRouter();
require('./routes/auth').register(router);
require('./routes/categories').register(router);
require('./routes/rooms').register(router);
require('./routes/anchors').register(router);
require('./routes/rank').register(router);
require('./routes/admin').register(router);
require('./routes/ai').register(router);

/** 统一的 CORS 头（前端静态服务在 8080，接口在 3000，属于跨源） */
function setCors(res) {
  // 【答辩·T06】前端 8090 调 3000 的接口，浏览器默认不让
  // 这段做了什么：给每个接口响应加上允许跨域的响应头；浏览器发来的 OPTIONS 预检请求直接回 204，不带内容。
  // 一句话：端口不同就算「不同源」，浏览器会拦——我在接口里统一加了允许跨域的响应头，预检请求直接回 204。
  // 再说：生产环境一般放在同一个域名下用反向代理，作业里用这个最省事。
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  res.setHeader('Access-Control-Max-Age', '86400');
}

// ---------------- API 处理（API 服务与静态服务共用，便于同源部署） ----------------
// 【答辩·T02】接口路由是手写的一张表
// 这段做了什么：handleApi 把请求地址拿去和路由表逐条比对（GET /api/rooms、POST /api/auth/login 这些），匹配到就调对应模块的函数，匹配不到回 404。
// 一句话：没有用框架，就是一张「请求方法 + 地址正则」的数组，按顺序匹配，匹配到就调对应函数。
// 再说：好处是不装依赖、每接口在哪看得清；坏处是接口多了这张表要自己维护。
async function handleApi(req, res) {
  setCors(res);

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }

  let url;
  try {
    url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  } catch {
    return fail(res, 400, 4001, '请求地址不合法');
  }

  if (!url.pathname.startsWith('/api/')) {
    return fail(res, 404, 4040, `接口不存在：${url.pathname}`);
  }

  const match = router.match(req.method, url.pathname);
  if (!match) {
    return fail(res, 404, 4040, `接口不存在：${req.method} ${url.pathname}`);
  }

  try {
    await match.handler(req, res, { url, params: match.params });
  } catch (error) {
    console.error('[api] 处理异常：', error);
    if (!res.headersSent) fail(res, 500, 5000, '服务器内部错误');
  }
}

// ---------------- API 服务（独立 3000 端口） ----------------
// 【答辩·T01】一个进程同时起两个服务
// 这段做了什么：启动时建两个 http 服务：3000 只跑接口，8090 跑页面——8090 里 /api/ 开头的转给接口，其余当静态文件发出去。
// 一句话：3000 端口跑接口，8090 端口跑页面，一个 npm start 全起来。
// 再说：页面和接口分开部署也没问题，换端口只改一处配置。
const apiServer = http.createServer(handleApi);

// ---------------- 静态（前端）服务 ----------------
const webServer = http.createServer((req, res) => {
  const requestUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  let pathname = decodeURIComponent(requestUrl.pathname);

  // 同一个端口也能访问接口：方便用隧道/云主机对外发布时只有一个地址
  if (pathname.startsWith('/api/')) {
    handleApi(req, res);
    return;
  }

  if (pathname === '/') pathname = '/index.html';

  // 目录型地址（如 /admin/）补 index.html
  if (pathname.endsWith('/')) pathname += 'index.html';

  // 【答辩·T06】自己写静态服务要处理三个坑
  // 这段做了什么：静态服务里判断文件在不在、是不是目录、按后缀给 Content-Type、按类型给缓存头，并把 ../ 拼出来的路径拦在站点根目录内，越界回 403。
  // 一句话：文件类型要给对、缓存头要分清（页面不缓存、图片缓存）、路径要校验，不能让人用 ../ 跑到目录外面去。
  // 再说：这些在 nginx 上是一行配置，自己写就得自己补。
  const filePath = path.normalize(path.join(ROOT, pathname));
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end('<h1>403 禁止访问</h1>');
  }

  fs.stat(filePath, (error, stats) => {
    const isFile = !error && stats.isFile();

    // .html 地址不带扩展名时自动补上（/detail -> /detail.html）
    const candidates = isFile
      ? [filePath]
      : [filePath.replace(/\.html$/, '') + '.html', path.join(filePath, 'index.html')];

    const tryNext = (index) => {
      if (index >= candidates.length) {
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        return res.end(
          `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>404 - 蒋瑞龙 24001010210</title></head>
           <body style="font-family:system-ui;padding:60px;text-align:center">
           <h1 style="color:#ff6a00">404</h1><p>页面不存在：${pathname}</p>
           <p><a href="/index.html" style="color:#ff6a00">返回首页</a></p></body></html>`,
        );
      }

      const target = candidates[index];
      fs.readFile(target, (readError, content) => {
        if (readError) return tryNext(index + 1);
        const ext = path.extname(target).toLowerCase();
        res.writeHead(200, {
          'Content-Type': MIME[ext] || 'application/octet-stream',
          'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600',
        });
        return res.end(content);
      });
    };

    tryNext(0);
  });
});

apiServer.on('error', (error) => {
  console.error(`[api] 启动失败：${error.code === 'EADDRINUSE' ? `端口 ${API_PORT} 已被占用，请关闭占用程序或改 API_PORT` : error.message}`);
  process.exit(1);
});

webServer.on('error', (error) => {
  console.error(`[web] 启动失败：${error.code === 'EADDRINUSE' ? `端口 ${WEB_PORT} 已被占用，请改 WEB_PORT 环境变量` : error.message}`);
  process.exit(1);
});

apiServer.listen(API_PORT, () => {
  console.log(`[api] 接口服务已启动：http://127.0.0.1:${API_PORT}/api/rooms`);
});

webServer.listen(WEB_PORT, () => {
  console.log(`[web] 前端页面已启动：http://127.0.0.1:${WEB_PORT}/index.html`);
  console.log('[web] 后台入口：http://127.0.0.1:%d/admin/index.html（账号 admin / admin123）', WEB_PORT);
});
