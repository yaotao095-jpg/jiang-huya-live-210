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
// 【答辩·T06】跨域：前端 8090 调接口 3000 属于跨域
// 浏览器同源策略 = 协议 + 域名 + 端口三者完全相同，端口不同就算跨域，响应会被拦。
// 统一回 CORS 头；OPTIONS 预检直接 204 结束，不让它进业务逻辑。
// 生产应把 * 换成来源白名单（带 credentials 时还不能用 *），这里为了演示放开。
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  res.setHeader('Access-Control-Max-Age', '86400');
}

// ---------------- API 处理（API 服务与静态服务共用，便于同源部署） ----------------
// 【答辩·T02】手写路由表：没有框架，用「方法 + 正则」的数组逐条匹配
// /api/rooms/:id 这类路径转成正则（带命名分组），命中就把 params 交给对应 handler；顺序即优先级。
// 没命中返回 404，路径对但方法不对返回 405。
// 这套是 Express 内部做的事的最小实现，写一遍就明白框架在帮我们干什么。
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
// 【答辩·T01】整体架构：一个进程起两个服务
// 3000 = 接口服务（/api/*，统一 {code,message,data}，带 CORS），8090 = 静态服务（html/css/js/img）。
// 这就是「前后端分离」：前端只是一堆静态文件，任何静态服务器都能托管；接口换端口、换实现，前端不用改。
// 常见追问「为什么不用一个端口」：分开后前端能单独部署，接口能单独扩缩容和压测。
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

// 【答辩·T06】静态服务必须自己处理的三个坑
// 1) 路径穿越：normalize 之后必须仍在站点根目录里，否则 ../../ 能读到整块磁盘（真实漏洞，不是理论问题）；
// 2) MIME：.js 要给 text/javascript，给错浏览器会以 MIME 不符拒载模块脚本；.css/.svg/.woff 同理；
// 3) 缓存：HTML 给 no-cache（改完立刻生效），静态资源 max-age=3600，靠 HTML 里的 ?v= 版本号破缓存。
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
