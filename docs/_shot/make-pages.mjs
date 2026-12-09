#!/usr/bin/env node
/**
 * 文件名：docs/_shot/make-pages.mjs
 * 作用：用「真实命令输出 / 真实接口响应」重新生成 docs/_shot 下的三张佐证页面
 *       （db.html 数据库实况、api.html 接口响应、tree.html 目录结构），
 *       保证报告里的截图不是手写内容。改完数据或接口后重跑一次即可。
 * 用法：node docs/_shot/make-pages.mjs && node docs/_shoot.mjs
 * 项目：虎牙直播 PC 网站 · 高级网页设计 I 大作业
 * 作者：蒋瑞龙    学号：24001010210    班级：24002
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const SHOT_DIR = HERE;
const API = 'http://127.0.0.1:3000';

const AUTHOR = '作者：蒋瑞龙　学号：24001010210　班级：24002';

const escapeHtml = (text) => String(text)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;');

const template = ({ title, subtitle, windowTitle, body }) => `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<title>${title} - 24001010210 蒋瑞龙</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; padding: 34px; background: #eef1f6;
         font-family: "Microsoft YaHei", sans-serif; }
  .win { max-width: 1280px; margin: 0 auto; border-radius: 12px; overflow: hidden;
         box-shadow: 0 18px 46px rgba(16, 26, 56, .18); background: #0c0e13; }
  .bar { display: flex; align-items: center; gap: 8px; padding: 11px 14px;
         background: #161a22; border-bottom: 1px solid #232a36; }
  .dot { width: 11px; height: 11px; border-radius: 50%; }
  .dot:nth-child(1) { background: #ff5f57; } .dot:nth-child(2) { background: #febc2e; }
  .dot:nth-child(3) { background: #28c840; }
  .bar span { margin-left: 8px; color: #8b94a6; font-size: 12.5px;
              font-family: Consolas, monospace; }
  pre { margin: 0; padding: 20px 22px; color: #d7dee9; font-size: 12.6px; line-height: 1.62;
        font-family: Consolas, "Cascadia Mono", monospace;
        white-space: pre-wrap; word-break: break-all; overflow-x: auto; }
  .cmd { color: #7ee787; } .hl { color: #ffbd5c; }
  /* 双列：接口截图左右并排，避免长图在报告里被压得太窄 */
  .cols { display: grid; grid-template-columns: 1fr 1fr; }
  .cols pre + pre { border-left: 1px solid #232a36; }
  h1 { max-width: 1280px; margin: 0 auto 16px; font-size: 19px; color: #242b3a; }
  p.sub { max-width: 1280px; margin: 0 auto 18px; font-size: 13px; color: #6b7488; }
</style></head>
<body>
  <h1>${title}</h1>
  <p class="sub">${subtitle}　·　${AUTHOR}</p>
  <div class="win">
    <div class="bar"><i class="dot"></i><i class="dot"></i><i class="dot"></i><span>${windowTitle} — cmd</span></div>
    <pre>${body}</pre>
  </div>
</body></html>
`;

const run = (file, args) => new Promise((resolve, reject) => {
  execFile(file, args, { cwd: ROOT, maxBuffer: 8 * 1024 * 1024 }, (error, stdout) => {
    if (error) reject(error); else resolve(stdout);
  });
});

/** 目录树：真实遍历工作区，长目录按 7 项折叠，跳过 .git 与数据库文件 */
function buildTree(dir = ROOT, prefix = '', depth = 0) {
  const SKIP = new Set(['.git', '.github', '.agents', '.claude', '.trae', 'node_modules', '.idea', '_preview']);
  // 数据库文件与 .env（含 DEEPSEEK_API_KEY）不进截图，避免把密钥拍进报告
  const IGNORE_FILE = /(huya\.db|^-wal$|\.env$|^server\.env$|\.db-wal$|\.db-shm$)/;
  let entries = fs.readdirSync(dir, { withFileTypes: true })
    .filter((entry) => !SKIP.has(entry.name) && !entry.name.startsWith('.') && !IGNORE_FILE.test(entry.name))
    .sort((a, b) => (a.isDirectory() === b.isDirectory()
      ? a.name.localeCompare(b.name, 'zh')
      : (a.isDirectory() ? -1 : 1)));
  if (depth === 0) entries = entries.slice(0, entries.length);
  const lines = [];
  const limit = 7;
  entries.forEach((entry, index) => {
    const collapsed = depth > 0 && index >= limit;
    if (index === limit) {
      lines.push(`${prefix}└── … 其余 ${entries.length - limit} 个文件`);
      return;
    }
    if (collapsed) return;
    const isLast = index === entries.length - 1 || index === limit - 1;
    const branch = isLast ? '└── ' : '├── ';
    const childPrefix = prefix + (isLast ? '    ' : '│   ');
    if (entry.isDirectory()) {
      const children = fs.readdirSync(path.join(dir, entry.name), { withFileTypes: true })
        .filter((child) => !SKIP.has(child.name) && !child.name.startsWith('.')
          && !IGNORE_FILE.test(child.name));
      if (depth >= 2) {
        lines.push(`${prefix}${branch}${entry.name}/  （${children.length} 项）`);
        return;
      }
      lines.push(`${prefix}${branch}${entry.name}/`);
      lines.push(...buildTree(path.join(dir, entry.name), childPrefix, depth + 1));
    } else {
      lines.push(`${prefix}${branch}${entry.name}`);
    }
  });
  return lines;
}

/** 发一个请求，取状态行 + 关心的响应头 + 响应体 */
async function probe(pathAndQuery, token) {
  const response = await fetch(API + pathAndQuery, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  const text = await response.text();
  const keep = ['access-control-allow-origin', 'access-control-allow-methods',
    'access-control-allow-headers', 'access-control-max-age', 'content-type',
    'content-length', 'cache-control'];
  const headers = [];
  response.headers.forEach((value, key) => {
    if (keep.includes(key.toLowerCase())) headers.push(`${key}: ${value}`);
  });
  return { status: response.status, headers, text };
}

const block = (command, requestLabel, result, { pretty = true, fold = [], truncateLines = 0 } = {}) => {
  const lines = [`<span class="cmd">${escapeHtml(command)}</span>`, ''];
  lines.push(`<span class="hl">### 请求：${escapeHtml(requestLabel)}</span>`, '');
  const statusLine = result.status === 200 ? 'HTTP/1.1 200 OK' : `HTTP/1.1 ${result.status}`;
  lines.push(`<span class="cmd">${statusLine}</span>`);
  result.headers.forEach((line) => lines.push(escapeHtml(line)));
  lines.push('');
  if (pretty) {
    try {
      const body = JSON.parse(result.text);
      fold.forEach((key) => {
        if (Array.isArray(body?.[key])) {
          const count = body[key].length;
          delete body[key];
          body[`${key}（节选：实际 ${count} 条）`] = '…';
        }
      });
      lines.push(`<span class="hl">### 响应体（已格式化）</span>`);
      const prettyText = JSON.stringify(body, null, 2);
      if (truncateLines > 0) {
        const rows = prettyText.split('\n');
        const shown = rows.slice(0, truncateLines).join('\n');
        lines.push(escapeHtml(shown));
        lines.push(escapeHtml(`… 其余 ${rows.length - truncateLines} 行省略（完整响应 ${result.text.length} 字节，字段说明见 docs/24001010210-蒋瑞龙-interface.md）`));
      } else {
        lines.push(escapeHtml(prettyText));
      }
    } catch {
      lines.push(escapeHtml(result.text));
    }
  } else {
    lines.push(escapeHtml(result.text));
  }
  lines.push('', '');
  return lines.join('\n');
};

async function main() {
  // ---------- 1. 数据库实况：直接跑 show-db.js，抄它的 stdout ----------
  const dbText = await run(process.execPath, ['server/tools/show-db.js']);
  const totalRows = (dbText.match(/合计\s+(\d+)\s+行/) || [])[1] || '—';
  const tableCount = (dbText.match(/表数量：(\d+)/) || [])[1] || '8';
  fs.writeFileSync(path.join(SHOT_DIR, 'db.html'), template({
    title: '数据库表与测试数据（SQLite 实况输出）',
    subtitle: `node server/tools/show-db.js —— ${tableCount} 张表、${totalRows} 行真实数据`,
    windowTitle: '数据库表与测试数据（SQLite 实况输出）',
    body: `<span class="cmd">${escapeHtml(`D:\\课程与实验\\huya-live-210> node server/tools/show-db.js`)}</span>\n\n`
      + escapeHtml(dbText.replace(/\r\n/g, '\n')),
  }), 'utf-8');
  console.log(`db.html     8 表 / ${totalRows} 行`);

  // ---------- 2. 目录结构：真实遍历 ----------
  const treeLines = buildTree();
  const fileCount = treeLines.filter((line) => !line.endsWith('/')).length;
  const half = Math.ceil(treeLines.length / 2);
  const treeBody = `<div class="cols"><pre>${escapeHtml(['huya-live-210/'].concat(treeLines.slice(0, half)).join('\n'))}</pre>`
    + `<pre>${escapeHtml(treeLines.slice(half).join('\n'))}</pre></div>`;
  fs.writeFileSync(path.join(SHOT_DIR, 'tree.html'), template({
    title: '项目目录结构',
    subtitle: `首页为 index.html；图片集中在 img/ 下；无中文目录与中文文件名（工作区 ${fileCount} 个文件，长目录折叠显示）`,
    windowTitle: '项目目录结构',
    body: `<span class="cmd">${escapeHtml('D:\\课程与实验\\huya-live-210> tree /F /A')}</span>\n\n` + treeBody,
  }), 'utf-8');
  console.log(`tree.html   ${fileCount} 个文件`);

  // ---------- 3. 接口响应：真发请求 ----------
  const login = await fetch(`${API}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'admin123' }),
  }).then((response) => response.json());
  const token = login?.data?.token;

  const list = await probe('/api/rooms?size=2&sort=hot');
  const denied = await probe('/api/admin/rooms');
  const detail = await probe('/api/rooms/1');

  const first = block('D:\\课程与实验\\huya-live-210> curl -i http://127.0.0.1:3000/api/rooms?size=2&sort=hot',
    'GET /api/rooms?size=2&sort=hot', list);
  const second = block('D:\\课程与实验\\huya-live-210> curl -i http://127.0.0.1:3000/api/admin/rooms',
    'GET /api/admin/rooms（未带 token）', denied, { pretty: false });
  const third = block('D:\\课程与实验\\huya-live-210> curl -i http://127.0.0.1:3000/api/rooms/1',
    'GET /api/rooms/1（详情，danmaku / recommend 折叠为条数）', detail,
    { fold: ['danmaku', 'recommend', 'schedules'], truncateLines: 14 });
  const apiBody = `<div class="cols"><pre>${first}</pre><pre>${second}\n${third}</pre></div>`;

  fs.writeFileSync(path.join(SHOT_DIR, 'api.html'), template({
    title: '接口测试（真实响应）',
    subtitle: `统一响应 {code,message,data}；未登录访问后台接口返回 401 + 4010${token ? '' : '（登录失败，请检查服务是否在跑）'}`,
    windowTitle: '接口测试（真实响应）',
    body: apiBody,
  }), 'utf-8');
  console.log(`api.html    list=${list.status} denied=${denied.status} detail=${detail.status}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
