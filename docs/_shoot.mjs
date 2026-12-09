/**
 * 文件名：docs/_shoot.mjs
 * 作用：用无头 Edge + CDP 给站内页面重新拍图，输出到 docs/screenshots/，
 *       供三级项目报告引用。宽 1440，按内容高度截长图；后台页面先用接口换 token 再注入 localStorage。
 * 项目：虎牙直播 PC 网站 · 高级网页设计I 三级项目
 * 作者：蒋瑞龙    学号：24001010210    班级：24002
 *
 * 前置：先在项目根目录把服务跑起来（node server/index.js），再执行：
 *   node docs/_shoot.mjs
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const BASE = 'http://127.0.0.1:8090';
const API = 'http://127.0.0.1:3000';
const PORT = 9333;
const WIDTH = 1440;
const PROFILE_DIR = path.join(process.env.TEMP || '.', 'huya-shoot-profile');
const OUT = path.join(import.meta.dirname, 'screenshots');

/** 每张图的目标高度上限，跟历史截图保持一致 */
const SHOTS = [
  { file: 'index.png', url: '/index.html', max: 2700, wait: 2600 },
  { file: 'index-top.png', url: '/index.html', max: 1500, wait: 2600 },
  { file: 'category.png', url: '/category.html?category=lol', max: 1500, wait: 1800 },
  { file: 'detail.png', url: '/detail.html?id=1', max: 1420, wait: 2000 },
  { file: 'rank.png', url: '/rank.html', max: 1620, wait: 1800 },
  { file: 'anchor.png', url: '/anchor.html?id=1', max: 1400, wait: 1800 },
  { file: 'login.png', url: '/login.html', max: 1000, wait: 1200 },
  { file: 'register.png', url: '/register.html', max: 1120, wait: 1200 },
  { file: 'profile.png', url: '/profile.html', max: 1320, wait: 1800, auth: 'user' },
  { file: 'admin-index.png', url: '/admin/index.html', max: 1440, wait: 2200, auth: 'admin' },
  { file: 'admin-rooms.png', url: '/admin/rooms.html', max: 1420, wait: 2000, auth: 'admin' },
  { file: 'admin-anchors.png', url: '/admin/anchors.html', max: 1420, wait: 2000, auth: 'admin' },
  { file: 'admin-users.png', url: '/admin/users.html', max: 1100, wait: 1800, auth: 'admin' },
];

/** 佐证页面：docs/_shot 下由 make-pages.mjs 生成的三张「命令 / 接口实况」页 */
const LOCAL_PAGES = [
  { html: 'db.html', file: 'shot-db.png' },
  { html: 'api.html', file: 'shot-api.png' },
  { html: 'tree.html', file: 'shot-tree.png' },
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function login(username, password) {
  const response = await fetch(`${API}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const payload = await response.json();
  if (!payload || payload.code !== 0) throw new Error(`登录失败：${JSON.stringify(payload)}`);
  return payload.data;
}

/** 极简 CDP 客户端：一条 WebSocket，按 id 对回包 */
class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.sessionId = null;
    ws.addEventListener('message', (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
    });
  }

  send(method, params = {}, sessionId = this.sessionId) {
    const id = ++this.id;
    const payload = { id, method, params };
    if (sessionId) payload.sessionId = sessionId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify(payload));
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`CDP 超时：${method}`));
        }
      }, 20000);
    });
  }
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const [admin, user] = await Promise.all([login('admin', 'admin123'), login('jiang', '123456')]);

  const edge = spawn(
    EDGE,
    [
      '--headless=new',
      `--remote-debugging-port=${PORT}`,
      `--user-data-dir=${PROFILE_DIR}`,
      `--window-size=${WIDTH},1000`,
      '--hide-scrollbars',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-gpu',
      'about:blank',
    ],
    { stdio: 'ignore' },
  );

  let version = null;
  for (let i = 0; i < 40 && !version; i += 1) {
    try {
      version = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json();
    } catch {
      await sleep(250);
    }
  }
  if (!version) throw new Error('无头 Edge 没起来');

  const ws = new WebSocket(version.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
  const cdp = new Cdp(ws);

  const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
  const attached = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
  cdp.sessionId = attached.sessionId;

  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: WIDTH,
    height: 1000,
    deviceScaleFactor: 1,
    mobile: false,
  });

  try {
    for (const shot of SHOTS) {
      const account = shot.auth === 'admin' ? admin : shot.auth === 'user' ? user : null;
      // 先落到同源页面，把登录态写进 localStorage，再跳目标页
      await cdp.send('Page.navigate', { url: `${BASE}/login.html` });
      await sleep(600);
      await cdp.send('Runtime.evaluate', {
        expression: account
          ? `localStorage.setItem('jiang_token', ${JSON.stringify(JSON.stringify(account.token))});` +
            `localStorage.setItem('jiang_user', ${JSON.stringify(JSON.stringify(account.user))});`
          : `localStorage.removeItem('jiang_token');localStorage.removeItem('jiang_user');`,
      });

      await cdp.send('Page.navigate', { url: BASE + shot.url });
      await sleep(shot.wait);

      // 先整页滚一遍，触发懒加载区块（分类卡片、图表等），再回到顶部截图
      await cdp.send('Runtime.evaluate', {
        awaitPromise: true,
        expression: `new Promise((resolve) => {
          let y = 0;
          const step = () => {
            y += 500;
            window.scrollTo(0, y);
            if (y < document.body.scrollHeight) setTimeout(step, 120);
            else { window.scrollTo(0, 0); setTimeout(resolve, 900); }
          };
          step();
        })`,
      });

      const metrics = await cdp.send('Page.getLayoutMetrics');
      const contentHeight = Math.ceil(metrics.cssContentSize.height);
      const height = Math.min(shot.max, Math.max(600, contentHeight));

      const result = await cdp.send('Page.captureScreenshot', {
        format: 'png',
        captureBeyondViewport: true,
        clip: { x: 0, y: 0, width: WIDTH, height, scale: 1 },
      });

      const file = path.join(OUT, shot.file);
      fs.writeFileSync(file, Buffer.from(result.data, 'base64'));
      console.log(`  docs/screenshots/${shot.file}  ${WIDTH}×${height}  ${(fs.statSync(file).size / 1024).toFixed(1)} KB`);
    }

    // ---- 佐证页面：db / api / tree（内容由 docs/_shot/make-pages.mjs 用真实输出生成）----
    for (const item of LOCAL_PAGES) {
      const fileUrl = 'file:///' + path.join(import.meta.dirname, '_shot', item.html).replaceAll('\\', '/');
      await cdp.send('Page.navigate', { url: fileUrl });
      await sleep(700);
      const metrics = await cdp.send('Page.getLayoutMetrics');
      const height = Math.min(2600, Math.max(600, Math.ceil(metrics.cssContentSize.height)));
      const result = await cdp.send('Page.captureScreenshot', {
        format: 'png',
        captureBeyondViewport: true,
        clip: { x: 0, y: 0, width: WIDTH, height, scale: 1 },
      });
      const file = path.join(OUT, item.file);
      fs.writeFileSync(file, Buffer.from(result.data, 'base64'));
      console.log(`  docs/screenshots/${item.file}  ${WIDTH}×${height}  ${(fs.statSync(file).size / 1024).toFixed(1)} KB`);
    }
  } finally {
    ws.close();
    edge.kill();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
