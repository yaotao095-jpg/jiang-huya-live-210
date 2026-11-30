/**
 * 文件名：js/config.js
 * 作用：全站配置——接口地址、站点信息、本地存储键名
 * 项目：虎牙直播 PC 网站 · 高级网页设计I 大作业
 * 作者：蒋瑞龙    学号：24001010210    班级：24002
 * 日期：2026-11-26
 */

'use strict';

window.JIANG_CONFIG = (function () {
  // 本机开发：前端静态 8090、接口 3000，属于跨源，按主机名拼 :3000；
  // 对外发布（隧道/云主机）时：静态服务本身也挂了 /api/*，直接同源，避免写死端口
  const host = window.location.hostname || '127.0.0.1';
  const protocol = window.location.protocol === 'file:' ? 'http:' : window.location.protocol;
  const isLocal = ['localhost', '127.0.0.1', '::1', ''].indexOf(host) !== -1;
  const apiBase = isLocal ? `${protocol}//${host}:3000` : '';

  return {
    apiBase,
    siteName: '虎牙直播',
    author: '蒋瑞龙',
    studentNo: '24001010210',
    classNo: '24002',
    tokenKey: 'jiang_token',
    userKey: 'jiang_user',
    pageSize: 8,
    adminPageSize: 10,
  };
})();
