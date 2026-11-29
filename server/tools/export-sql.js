/**
 * 文件名：server/tools/export-sql.js
 * 作用：把当前 SQLite 数据库导出成一份可重建的 .sql 文件（建表 → 索引 → 测试数据）
 * 项目：虎牙直播 PC 网站 · 高级网页设计I 三级项目
 * 作者：蒋瑞龙    学号：24001010210    班级：24002
 * 日期：2026-11-26
 *
 * 用法：node server/tools/export-sql.js [输出文件]
 *   默认输出 docs/24001010210-蒋瑞龙.sql
 *   拿到这个文件后，任何人执行 `sqlite3 huya.db < 24001010210-蒋瑞龙.sql` 就能重建同样的库
 */

'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { getDb } = require('../db');

const ROOT = path.join(__dirname, '..', '..');
const OUT = process.argv[2] || path.join(ROOT, 'docs', '24001010210-蒋瑞龙.sql');

const db = getDb();

/** 按建表顺序导出（sqlite_master 的 rowid 顺序就是创建顺序） */
const objects = db
  .prepare(
    `SELECT type, name, tbl_name, sql FROM sqlite_master
     WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%'
     ORDER BY CASE type WHEN 'table' THEN 1 WHEN 'index' THEN 2 ELSE 3 END, rowid`,
  )
  .all();

const tables = objects.filter((item) => item.type === 'table');
const indexes = objects.filter((item) => item.type === 'index');

const lines = [];
lines.push('-- ============================================================');
lines.push('-- 文件名：24001010210-蒋瑞龙.sql');
lines.push('-- 作用：虎牙直播 PC 网站数据库完整导出（建表 + 索引 + 测试数据）');
lines.push('-- 项目：虎牙直播 PC 网站 · 高级网页设计I 三级项目');
lines.push('-- 作者：蒋瑞龙    学号：24001010210    班级：24002');
lines.push(`-- 导出时间：${new Date().toISOString().slice(0, 19).replace('T', ' ')}`);
lines.push('-- 用法：sqlite3 huya.db < 24001010210-蒋瑞龙.sql');
lines.push('-- ============================================================');
lines.push('');
lines.push('PRAGMA foreign_keys = OFF;');
lines.push('BEGIN TRANSACTION;');
lines.push('');

lines.push('-- ---------- 一、建表 ----------');
tables.forEach((table) => {
  lines.push(`-- 表：${table.name}`);
  lines.push(`${table.sql};`);
  lines.push('');
});

if (indexes.length) {
  lines.push('-- ---------- 二、索引 ----------');
  indexes.forEach((index) => {
    lines.push(`${index.sql};`);
  });
  lines.push('');
}

lines.push('-- ---------- 三、测试数据 ----------');
let totalRows = 0;
tables.forEach((table) => {
  const rows = db.prepare(`SELECT * FROM "${table.name}"`).all();
  totalRows += rows.length;
  lines.push('');
  lines.push(`-- ${table.name}：${rows.length} 行`);
  if (!rows.length) return;

  const columns = Object.keys(rows[0]);
  rows.forEach((row) => {
    const values = columns.map((column) => {
      const value = row[column];
      if (value === null || value === undefined) return 'NULL';
      if (typeof value === 'number') return String(value);
      return `'${String(value).replace(/'/g, "''")}'`;
    });
    lines.push(`INSERT INTO "${table.name}" (${columns.join(', ')}) VALUES (${values.join(', ')});`);
  });
});

lines.push('');
lines.push('COMMIT;');
lines.push('PRAGMA foreign_keys = ON;');
lines.push('');
lines.push(`-- 导出完成：${tables.length} 张表、${indexes.length} 个索引、${totalRows} 行数据`);

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, `${lines.join('\n')}\n`, 'utf8');

console.log(`已导出：${OUT}`);
console.log(`表 ${tables.length} 张（${tables.map((t) => t.name).join('、')}），索引 ${indexes.length} 个，数据 ${totalRows} 行`);
console.log(`文件大小：${(fs.statSync(OUT).size / 1024).toFixed(1)} KB`);
