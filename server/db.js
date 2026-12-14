/**
 * 文件名：server/db.js
 * 作用：SQLite 数据库连接与建表脚本（真实本地数据库，可用本文档重建）
 * 项目：虎牙直播 PC 网站 · 高级网页设计I 大作业
 * 作者：蒋瑞龙    学号：24001010210    班级：24002
 * 日期：2026-11-26
 */

'use strict';

const fs = require('node:fs');
const path = require('node:path');
// 【答辩·T03】数据存在一个 SQLite 文件里，不用另外装数据库
// 这段做了什么：打开 server/data/huya.db，跑一遍建表语句（用户、分类、主播、直播间、节目单、弹幕、关注、每日统计共 8 张表）和索引，导出后面查询要用的 db 对象。
// 一句话：用 Node 22 自带的 node:sqlite，一个 huya.db 文件就是整个库，跑起来不依赖 MySQL。
// 再说：建表、建索引、写种子数据都在启动时执行，删掉文件重跑一遍就恢复。
const { DatabaseSync } = require('node:sqlite');

/** 数据库文件位置：server/data/huya.db（已在 .gitignore 中忽略，可用 npm run seed 重建） */
const DB_PATH = path.join(__dirname, 'data', 'huya.db');

/**
 * 建表语句。全部使用 IF NOT EXISTS，重复执行安全。
 * 共 7 张表：users / categories / anchors / rooms / schedules / danmaku / follows
 * 另加 1 张统计表 stats_daily 用于后台仪表盘图表。
 */
const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  username      TEXT    NOT NULL UNIQUE,
  password_hash TEXT    NOT NULL,
  salt          TEXT    NOT NULL,
  nickname      TEXT    NOT NULL,
  avatar        TEXT    NOT NULL DEFAULT 'img/avatar/a01.svg',
  role          TEXT    NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  status        INTEGER NOT NULL DEFAULT 1,
  created_at    TEXT    NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS categories (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT    NOT NULL,
  slug        TEXT    NOT NULL UNIQUE,
  parent_id   INTEGER REFERENCES categories (id) ON DELETE SET NULL,
  icon        TEXT    NOT NULL DEFAULT '',
  description TEXT    NOT NULL DEFAULT '',
  sort        INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS anchors (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT    NOT NULL,
  avatar     TEXT    NOT NULL DEFAULT 'img/avatar/a01.svg',
  intro      TEXT    NOT NULL DEFAULT '',
  level      INTEGER NOT NULL DEFAULT 1,
  fans       INTEGER NOT NULL DEFAULT 0,
  created_at TEXT    NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS rooms (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  room_no     TEXT    NOT NULL UNIQUE,
  title       TEXT    NOT NULL,
  cover       TEXT    NOT NULL,
  category_id INTEGER NOT NULL REFERENCES categories (id),
  anchor_id   INTEGER NOT NULL REFERENCES anchors (id),
  viewers     INTEGER NOT NULL DEFAULT 0,
  likes       INTEGER NOT NULL DEFAULT 0,
  status      TEXT    NOT NULL DEFAULT 'live' CHECK (status IN ('live', 'offline')),
  tags        TEXT    NOT NULL DEFAULT '',
  description TEXT    NOT NULL DEFAULT '',
  started_at  TEXT    NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS schedules (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  room_id    INTEGER NOT NULL REFERENCES rooms (id) ON DELETE CASCADE,
  title      TEXT    NOT NULL,
  start_time TEXT    NOT NULL,
  status     TEXT    NOT NULL DEFAULT 'upcoming' CHECK (status IN ('live', 'upcoming', 'finished'))
);

CREATE TABLE IF NOT EXISTS danmaku (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  room_id    INTEGER NOT NULL REFERENCES rooms (id) ON DELETE CASCADE,
  user_id    INTEGER REFERENCES users (id) ON DELETE SET NULL,
  nickname   TEXT    NOT NULL,
  content    TEXT    NOT NULL,
  color      TEXT    NOT NULL DEFAULT '#ffffff',
  created_at TEXT    NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS follows (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  room_id    INTEGER NOT NULL REFERENCES rooms (id) ON DELETE CASCADE,
  created_at TEXT    NOT NULL DEFAULT (datetime('now', 'localtime')),
  UNIQUE (user_id, room_id)
);

CREATE TABLE IF NOT EXISTS stats_daily (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  stat_date TEXT    NOT NULL UNIQUE,
  viewers   INTEGER NOT NULL DEFAULT 0,
  revenue   INTEGER NOT NULL DEFAULT 0,
  new_users INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_rooms_category ON rooms (category_id);
CREATE INDEX IF NOT EXISTS idx_rooms_viewers  ON rooms (viewers DESC);
CREATE INDEX IF NOT EXISTS idx_danmaku_room   ON danmaku (room_id);
CREATE INDEX IF NOT EXISTS idx_follows_user   ON follows (user_id);
`;

/** 单例连接 */
let instance = null;

/**
 * 取数据库连接（首次调用时建表）
 * @returns {import('node:sqlite').DatabaseSync}
 */
function getDb() {
  if (instance) return instance;

  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  instance = new DatabaseSync(DB_PATH);
  instance.exec('PRAGMA journal_mode = WAL;');
  instance.exec('PRAGMA foreign_keys = ON;');
  instance.exec(SCHEMA);
  return instance;
}

module.exports = { getDb, DB_PATH, SCHEMA };
