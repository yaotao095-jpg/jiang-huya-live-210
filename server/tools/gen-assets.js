/**
 * 文件名：server/tools/gen-assets.js
 * 作用：一次性生成全部本地素材（SVG 封面 / 头像 / 轮播图 / LOGO），
 *      保证网站里所有图片都是本地资源、没有一张来自网络，也不含任何截图。
 * 用法：node server/tools/gen-assets.js
 * 项目：虎牙直播 PC 网站 · 高级网页设计I 大作业
 * 作者：蒋瑞龙    学号：24001010210    班级：24002
 * 日期：2026-11-26
 */

'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..', '..');
const IMG = path.join(ROOT, 'img');

/** 每个分类一套配色，让封面有区分度 */
const PALETTES = {
  lol: ['#122a5c', '#2f6bff'],
  honor: ['#3d2107', '#ffab1f'],
  pubg: ['#0c2f1e', '#22c55e'],
  cs2: ['#2b1607', '#ff7a00'],
  delta: ['#07282c', '#00c2b2'],
  single: ['#1a1030', '#9b5cff'],
  ent: ['#330e22', '#ff4d8d'],
  star: ['#2b0a2b', '#ff77c8'],
  outdoor: ['#0f2f18', '#8fd14f'],
  watch: ['#2a1408', '#ffb020'],
};

/** 三种图形变体，随机感但不随机（可复现） */
function shapes(variant) {
  if (variant === 0) {
    return `
  <g fill="none" stroke="#ffffff" stroke-opacity="0.16" stroke-width="2">
    <circle cx="110" cy="300" r="105" />
    <circle cx="470" cy="70" r="140" />
    <circle cx="470" cy="70" r="188" stroke-opacity="0.08" />
  </g>
  <path d="M0 360 L200 360 L420 140 L220 140 Z" fill="#000000" opacity="0.12" />`;
  }
  if (variant === 1) {
    return `
  <g fill="#ffffff" opacity="0.07">
    <rect x="380" y="-60" width="150" height="480" transform="rotate(18 455 180)" />
    <rect x="470" y="-60" width="60" height="480" transform="rotate(18 500 180)" />
  </g>
  <g fill="none" stroke="#ffffff" stroke-opacity="0.14" stroke-width="2">
    <rect x="60" y="60" width="150" height="150" rx="24" />
    <rect x="90" y="90" width="150" height="150" rx="24" stroke-opacity="0.08" />
  </g>`;
  }
  return `
  <g fill="none" stroke="#ffffff" stroke-opacity="0.15" stroke-width="2">
    <path d="M-20 280 Q 160 150 320 240 T 680 180" />
    <path d="M-20 310 Q 160 180 320 270 T 680 210" stroke-opacity="0.08" />
  </g>
  <g fill="#ffffff" opacity="0.06">
    <circle cx="520" cy="300" r="120" />
  </g>`;
}

/**
 * 生成一张封面
 * @param {string} file 输出文件名
 * @param {string} paletteKey 配色键
 * @param {number} variant 图形变体 0~2
 */
function writeCover(file, paletteKey, variant) {
  const [from, to] = PALETTES[paletteKey] || PALETTES.lol;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="640" height="360">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${from}" />
      <stop offset="1" stop-color="${to}" />
    </linearGradient>
    <radialGradient id="r" cx="0.72" cy="0.16" r="0.85">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.26" />
      <stop offset="1" stop-color="#ffffff" stop-opacity="0" />
    </radialGradient>
    <pattern id="p" width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(34)">
      <rect width="11" height="26" fill="#ffffff" opacity="0.045" />
    </pattern>
  </defs>
  <rect width="640" height="360" fill="url(#g)" />
  <rect width="640" height="360" fill="url(#p)" />
  <rect width="640" height="360" fill="url(#r)" />${shapes(variant)}
</svg>
`;
  fs.writeFileSync(path.join(IMG, 'cover', file), svg, 'utf8');
}

/**
 * 生成一个头像（渐变圆 + 姓名首字）
 */
function writeAvatar(file, text, from, to) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96">
  <defs>
    <linearGradient id="a" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${from}" />
      <stop offset="1" stop-color="${to}" />
    </linearGradient>
  </defs>
  <circle cx="48" cy="48" r="48" fill="url(#a)" />
  <circle cx="48" cy="48" r="44" fill="none" stroke="#ffffff" stroke-opacity="0.35" stroke-width="2" />
  <text x="48" y="62" text-anchor="middle" font-size="38" font-weight="700"
        font-family="Microsoft YaHei, PingFang SC, sans-serif" fill="#ffffff">${text}</text>
</svg>
`;
  fs.writeFileSync(path.join(IMG, 'avatar', file), svg, 'utf8');
}

/** 首页大轮播图 */
function writeBanner(file, from, to, label) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 420" width="1200" height="420" role="img" aria-label="${label}">
  <defs>
    <linearGradient id="b" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${from}" />
      <stop offset="1" stop-color="${to}" />
    </linearGradient>
    <radialGradient id="br" cx="0.7" cy="0.15" r="0.9">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.22" />
      <stop offset="1" stop-color="#ffffff" stop-opacity="0" />
    </radialGradient>
  </defs>
  <rect width="1200" height="420" fill="url(#b)" />
  <rect width="1200" height="420" fill="url(#br)" />
  <g fill="none" stroke="#ffffff" stroke-opacity="0.14" stroke-width="2">
    <circle cx="980" cy="90" r="190" />
    <circle cx="980" cy="90" r="250" stroke-opacity="0.07" />
    <path d="M-40 400 Q 300 240 640 330 T 1240 300" />
  </g>
  <g fill="#000000" opacity="0.14">
    <path d="M0 420 L260 420 L520 160 L260 160 Z" />
  </g>
</svg>
`;
  fs.writeFileSync(path.join(IMG, 'banner', file), svg, 'utf8');
}

/** 站点 LOGO：橙色圆角方块 + 虎纹 */
function writeLogo() {
  const logo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="48" height="48" role="img" aria-label="虎牙直播 LOGO">
  <defs>
    <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffb020" />
      <stop offset="1" stop-color="#ff6a00" />
    </linearGradient>
  </defs>
  <rect width="48" height="48" rx="12" fill="url(#lg)" />
  <path d="M13 15c3 0 5 2 5 5v10c0 2-1 3-3 3s-3-1-3-3V15z" fill="#ffffff" opacity="0.92" />
  <path d="M24 12c6 0 11 5 11 12s-5 12-11 12c-3 0-5-1-5-3 0-3 4-2 6-4 2-1 3-3 3-5 0-3-2-5-5-5-4 0-6 3-6 6h-4c0-7 4-13 11-13z" fill="#ffffff" opacity="0.92" />
  <circle cx="31" cy="21" r="2" fill="#ff6a00" />
</svg>
`;
  fs.writeFileSync(path.join(IMG, 'logo.svg'), logo, 'utf8');

  const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32">
  <rect width="32" height="32" rx="8" fill="#ff7a00" />
  <path d="M9 10c2 0 3 1 3 3v7c0 1-1 2-2 2s-2-1-2-2V10z" fill="#ffffff" />
  <path d="M16 8c4 0 7 3 7 8s-3 8-7 8c-2 0-3-1-3-2 0-2 3-1 4-2 1-1 2-2 2-3 0-2-1-3-3-3-2 0-4 2-4 4h-2c0-5 2-10 6-10z" fill="#ffffff" />
</svg>
`;
  fs.writeFileSync(path.join(IMG, 'favicon.svg'), favicon, 'utf8');
}

function main() {
  ['cover', 'avatar', 'banner'].forEach((dir) => fs.mkdirSync(path.join(IMG, dir), { recursive: true }));

  const coverKeys = Object.keys(PALETTES);
  for (let i = 0; i < 24; i += 1) {
    writeCover(`cover-${String(i + 1).padStart(2, '0')}.svg`, coverKeys[i % coverKeys.length], i % 3);
  }

  const avatarColors = [
    ['#ff9a3c', '#ff5f00'], ['#4facfe', '#00c2ff'], ['#43e97b', '#22a06b'],
    ['#a18cd1', '#6c5ce7'], ['#ff758c', '#ff4d6d'], ['#ffd166', '#f6a623'],
    ['#00d2ff', '#0072ff'], ['#f093fb', '#c471ed'], ['#84fab0', '#43a047'],
    ['#ffb199', '#ff6a00'], ['#667eea', '#764ba2'], ['#2af598', '#009efd'],
  ];
  const avatarTexts = ['悲', '沫', '韦', '卡', '张', '鲨', '童', '语', '拉', '小', 'U', '寒'];
  avatarTexts.forEach((text, index) => {
    const [from, to] = avatarColors[index % avatarColors.length];
    writeAvatar(`a${String(index + 1).padStart(2, '0')}.svg`, text, from, to);
  });
  writeAvatar('user.svg', '蒋', '#ff9a3c', '#ff5f00');
  writeAvatar('admin.svg', '管', '#4facfe', '#0072ff');

  writeBanner('banner-01.svg', '#1b1440', '#6d3bff', '英雄联盟赛事轮播');
  writeBanner('banner-02.svg', '#3d1a06', '#ff8a00', 'CF 赛事轮播');
  writeBanner('banner-03.svg', '#0b2a1f', '#00b894', '和平精英赛事轮播');
  writeBanner('banner-04.svg', '#2a0a20', '#ff4d8d', '星秀直播轮播');

  writeLogo();

  console.log('[gen-assets] 本地素材生成完成：24 封面 / 14 头像 / 4 轮播 / LOGO / favicon');
}

main();
