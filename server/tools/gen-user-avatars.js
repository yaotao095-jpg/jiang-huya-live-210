/**
 * 文件名：gen-user-avatars.js
 * 作用：生成个人中心可选用的 6 个抽象头像（纯 SVG，无文字），避免用户挑到主播头像
 * 项目：虎牙直播 PC 网站 · 高级网页设计 I 大作业
 * 作者：蒋瑞龙  学号：24001010210  班级：24002
 * 日期：2026-11-26
 */

const fs = require('node:fs');
const path = require('node:path');

const OUT_DIR = path.join(__dirname, '..', '..', 'img', 'avatar');

// 6 套抽象图形：每套是「背景渐变 + 主图形 + 装饰点」
const THEMES = [
  { from: '#ff8a3c', to: '#ff4d6d', shape: 'circle', dot: '#ffe0b2' },
  { from: '#4f8cff', to: '#7c5cff', shape: 'wave', dot: '#cfe0ff' },
  { from: '#22c55e', to: '#0ea5a5', shape: 'triangle', dot: '#c8f5d8' },
  { from: '#f59e0b', to: '#f97316', shape: 'square', dot: '#ffe9b8' },
  { from: '#ec4899', to: '#8b5cf6', shape: 'ring', dot: '#fbd5ea' },
  { from: '#0ea5e9', to: '#2563eb', shape: 'leaf', dot: '#cbe8ff' },
];

function shapeMark(theme) {
  switch (theme.shape) {
    case 'circle':
      return `<circle cx="60" cy="60" r="22" fill="#fff" fill-opacity="0.9" />`;
    case 'wave':
      return `<path d="M34 66c8-12 18-12 26-4s18 8 26-4v10c-8 12-18 12-26 4s-18-8-26 4z" fill="#fff" fill-opacity="0.9" />`;
    case 'triangle':
      return `<path d="M60 34l24 42H36z" fill="#fff" fill-opacity="0.9" />`;
    case 'square':
      return `<rect x="40" y="40" width="40" height="40" rx="10" fill="#fff" fill-opacity="0.9" />`;
    case 'ring':
      return `<circle cx="60" cy="60" r="24" fill="none" stroke="#fff" stroke-opacity="0.92" stroke-width="9" />`;
    default:
      return `<path d="M60 32c16 0 28 12 28 28 0 20-28 36-28 36S32 80 32 60c0-16 12-28 28-28z" fill="#fff" fill-opacity="0.9" />`;
  }
}

function buildSvg(theme, index) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120" role="img" aria-label="可选头像 ${index}">
  <defs>
    <linearGradient id="bg${index}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${theme.from}" />
      <stop offset="100%" stop-color="${theme.to}" />
    </linearGradient>
  </defs>
  <rect width="120" height="120" rx="60" fill="url(#bg${index})" />
  ${shapeMark(theme)}
  <circle cx="96" cy="26" r="5" fill="${theme.dot}" fill-opacity="0.9" />
  <circle cx="24" cy="94" r="3.5" fill="${theme.dot}" fill-opacity="0.75" />
</svg>
`;
}

fs.mkdirSync(OUT_DIR, { recursive: true });
const created = [];
THEMES.forEach((theme, i) => {
  const no = String(i + 1).padStart(2, '0');
  const file = path.join(OUT_DIR, `u${no}.svg`);
  fs.writeFileSync(file, buildSvg(theme, no), 'utf8');
  created.push(`img/avatar/u${no}.svg`);
});

console.log(`已生成 ${created.length} 个可选头像：`);
console.log(created.join('\n'));
