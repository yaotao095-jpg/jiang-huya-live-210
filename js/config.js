/**
 * 文件名：js/config.js
 * 作用：全站配置——接口地址、站点信息、本地存储键名
 * 项目：虎牙直播 PC 网站 · 高级网页设计I 大作业
 * 作者：蒋瑞龙    学号：24001010210    班级：24002
 * 日期：2026-11-26
 */

'use strict';

window.JIANG_CONFIG = (function () {
  // 前端静态资源在 8090，接口服务在 3000，属于跨源；这里按当前访问的主机名拼接口地址
  const host = window.location.hostname || '127.0.0.1';
  const protocol = window.location.protocol === 'file:' ? 'http:' : window.location.protocol;

  return {
    apiBase: `${protocol}//${host}:3000`,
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
