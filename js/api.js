/**
 * 文件名：js/api.js
 * 作用：接口请求封装（fetch + 统一错误处理 + 登录态管理），全站所有请求都走这里
 * 项目：虎牙直播 PC 网站 · 高级网页设计I 大作业
 * 作者：蒋瑞龙    学号：24001010210    班级：24002
 * 日期：2026-11-26
 */

'use strict';

window.JiangAuth = (function () {
  const config = window.JIANG_CONFIG;

  function getToken() {
    return window.JiangUtil.store.get(config.tokenKey, '');
  }

  function getUser() {
    return window.JiangUtil.store.get(config.userKey, null);
  }

  function save(token, user) {
    window.JiangUtil.store.set(config.tokenKey, token);
    window.JiangUtil.store.set(config.userKey, user);
  }

  function saveUser(user) {
    window.JiangUtil.store.set(config.userKey, user);
  }

  function clear() {
    window.JiangUtil.store.remove(config.tokenKey);
    window.JiangUtil.store.remove(config.userKey);
  }

  function isLogin() {
    return Boolean(getToken());
  }

  function isAdmin() {
    const user = getUser();
    return Boolean(user && user.role === 'admin');
  }

  /** 需要登录才能进的页面：未登录直接跳登录页，并把当前地址带过去 */
  function requireLogin() {
    if (isLogin()) return true;
    const back = encodeURIComponent(window.location.pathname.split('/').pop() + window.location.search);
    window.location.href = `login.html?redirect=${back}`;
    return false;
  }

  function requireAdmin() {
    if (!isLogin()) {
      window.location.href = `../login.html?redirect=${encodeURIComponent('admin/index.html')}`;
      return false;
    }
    if (!isAdmin()) {
      window.JiangUtil.toast('当前账号没有后台权限', 'error');
      window.setTimeout(() => {
        window.location.href = '../index.html';
      }, 1200);
      return false;
    }
    return true;
  }

  return { getToken, getUser, save, saveUser, clear, isLogin, isAdmin, requireLogin, requireAdmin };
})();

window.JiangApi = (function () {
  const { apiBase } = window.JIANG_CONFIG;

  /**
   * 统一请求
   * @param {string} path 形如 /api/rooms
   * @param {object} options { method, body, auth }
   */
  // 【答辩·B15】所有接口请求都从这一个函数出去
  // 这段做了什么：封装 request()：拼地址、带 Authorization 票据、解析 JSON、统一看 code；页面里所有取数据的地方都调它，没有一处自己写 fetch。
  // 一句话：页面里只调 Api.request()，它统一带登录票据、统一拆出 {code,message,data}、统一处理过期跳登录。
  // 再说：用 async/await 写成「看起来像同步」的样子，比一层层回调好读。
  // 再说：fetch 只有断网才报错，返回 404/500 也算请求成功，所以要自己看状态码。
  async function request(path, options = {}) {
    const { method = 'GET', body = null, auth = true } = options;

    const headers = {};
    if (body !== null) headers['Content-Type'] = 'application/json';

    const token = window.JiangAuth.getToken();
    if (auth && token) headers.Authorization = `Bearer ${token}`;

    let response;
    try {
      response = await fetch(`${apiBase}${path}`, {
        method,
        headers,
        body: body === null ? undefined : JSON.stringify(body),
      });
    } catch {
      const error = new Error('无法连接服务器，请确认后端已启动（npm start）');
      error.code = -1;
      throw error;
    }

    let payload;
    try {
      payload = await response.json();
    } catch {
      const error = new Error(`服务器返回了非 JSON 内容（${response.status}）`);
      error.code = response.status;
      throw error;
    }

    if (payload.code !== 0) {
      const error = new Error(payload.message || '请求失败');
      error.code = payload.code;
      error.httpStatus = response.status;
      if (payload.code === 4010) {
        window.JiangAuth.clear();
        window.dispatchEvent(new CustomEvent('jiang:unauthorized'));
      }
      throw error;
    }

    return payload.data;
  }

  const get = (path, options = {}) => request(path, { ...options, method: 'GET' });
  const post = (path, body, options = {}) => request(path, { ...options, method: 'POST', body });
  const put = (path, body, options = {}) => request(path, { ...options, method: 'PUT', body });
  const del = (path, options = {}) => request(path, { ...options, method: 'DELETE' });

  /** 常用业务接口，集中在这里，页面里不写裸地址 */
  return {
    request,
    get,
    post,
    put,
    del,

    // 认证
    login: (data) => post('/api/auth/login', data, { auth: false }),
    register: (data) => post('/api/auth/register', data, { auth: false }),
    me: () => get('/api/auth/me'),
    updateProfile: (data) => put('/api/auth/profile', data),
    changePassword: (data) => post('/api/auth/password', data),

    // 内容
    categories: () => get('/api/categories'),
    rooms: (params) => {
      const search = new URLSearchParams();
      Object.keys(params || {}).forEach((key) => {
        if (params[key] !== '' && params[key] !== undefined && params[key] !== null) search.set(key, params[key]);
      });
      return get(`/api/rooms?${search.toString()}`);
    },
    room: (id) => get(`/api/rooms/${id}`),
    danmaku: (id, limit = 20) => get(`/api/rooms/${id}/danmaku?limit=${limit}`),
    sendDanmaku: (id, content) => post(`/api/rooms/${id}/danmaku`, { content }),
    toggleFollow: (id) => post(`/api/rooms/${id}/follow`, {}),
    follows: () => get('/api/follows'),
    rank: (type = 'viewers', limit = 10) => get(`/api/rank?type=${type}&limit=${limit}`),
    anchor: (id) => get(`/api/anchors/${id}`),

    // AI
    aiStatus: () => get('/api/ai/status', { auth: false }),
    aiRecommend: (data) => post('/api/ai/recommend', data, { auth: false }),

    // 后台
    adminStats: () => get('/api/admin/stats/overview'),
    adminList: (entity, params) => {
      const search = new URLSearchParams();
      Object.keys(params || {}).forEach((key) => {
        if (params[key] !== '' && params[key] !== undefined && params[key] !== null) search.set(key, params[key]);
      });
      return get(`/api/admin/${entity}?${search.toString()}`);
    },
    adminCreate: (entity, body) => post(`/api/admin/${entity}`, body),
    adminUpdate: (entity, id, body) => put(`/api/admin/${entity}/${id}`, body),
    adminDelete: (entity, id) => del(`/api/admin/${entity}/${id}`),
  };
})();
