/**
 * 文件名：server/tools/show-db.js
 * 作用：在命令行打印数据库全貌（8 张表的行数、字段、以及每张表的样例数据），
 *       用于报告里"数据库表与测试数据"截图
 * 项目：虎牙直播 PC 网站 · 高级网页设计I 三级项目
 * 作者：蒋瑞龙    学号：24001010210    班级：24002
 * 日期：2026-11-26
 *
 * 用法：node server/tools/show-db.js
 */

'use strict';

const { getDb } = require('../db');

const db = getDb();

const tables = db
  .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY rowid")
  .all();

const line = (char = '=') => char.repeat(96);

console.log(line('='));
console.log('  虎牙直播 PC 网站 · SQLite 数据库实况     作者：蒋瑞龙  学号：24001010210');
console.log(line('='));
console.log(`文件：server/data/huya.db        表数量：${tables.length}`);

// 一、总览
console.log('');
console.log('一、各表行数');
console.log(line('-'));
console.log('表名'.padEnd(16) + '字段数'.padEnd(10) + '行数');
let total = 0;
tables.forEach(({ name }) => {
  const columns = db.prepare(`PRAGMA table_info("${name}")`).all();
  const count = db.prepare(`SELECT COUNT(*) AS c FROM "${name}"`).get().c;
  total += count;
  console.log(name.padEnd(16) + String(columns.length).padEnd(10) + count);
});
console.log(line('-'));
console.log(`合计 ${total} 行`);

// 二、每张表的字段与样例
console.log('');
console.log('二、字段与样例数据（每表最多 3 行）');
tables.forEach(({ name }) => {
  const columns = db.prepare(`PRAGMA table_info("${name}")`).all();
  console.log('');
  console.log(`[${name}]  ` + columns.map((c) => `${c.name}:${c.type || 'TEXT'}`).join('  '));
  console.log(line('-'));
  const rows = db.prepare(`SELECT * FROM "${name}" LIMIT 3`).all();
  rows.forEach((row) => {
    const pairs = Object.entries(row)
      .filter(([key]) => !['content', 'description', 'password_hash', 'salt', 'intro'].includes(key))
      .map(([key, value]) => `${key}=${String(value).length > 26 ? `${String(value).slice(0, 26)}…` : value}`);
    console.log('  ' + pairs.join(' | '));
  });
});

// 三、索引与账号
console.log('');
console.log('三、索引');
console.log(line('-'));
db.prepare("SELECT name, tbl_name FROM sqlite_master WHERE type = 'index' AND name NOT LIKE 'sqlite_%'")
  .all()
  .forEach(({ name, tbl_name }) => console.log(`${name.padEnd(34)} → ${tbl_name}`));

console.log('');
console.log('四、演示账号');
console.log(line('-'));
db.prepare('SELECT id, username, nickname, role, status FROM users ORDER BY id')
  .all()
  .forEach((u) => console.log(`#${u.id}  ${u.username.padEnd(8)} ${u.nickname.padEnd(10)} role=${u.role}  status=${u.status}`));
console.log(line('='));
