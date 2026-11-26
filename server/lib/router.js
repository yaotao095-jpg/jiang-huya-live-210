/**
 * 文件名：server/lib/router.js
 * 作用：极简路由（把 /api/rooms/:id 这样的路径编译成正则，取出参数）
 * 项目：虎牙直播 PC 网站 · 高级网页设计I 大作业
 * 作者：蒋瑞龙    学号：24001010210    班级：24002
 * 日期：2026-11-26
 */

'use strict';

/**
 * 把路由模板编译成正则，并记录参数名
 * @param {string} pattern 例如 '/api/rooms/:id/danmaku'
 */
function compile(pattern) {
  const keys = [];
  const source = pattern.replace(/\/:([A-Za-z_]\w*)/g, (_match, key) => {
    keys.push(key);
    return '/([^/]+)';
  });
  return { regex: new RegExp(`^${source}/?$`), keys };
}

/**
 * 创建路由表
 */
function createRouter() {
  /** @type {{method:string, regex:RegExp, keys:string[], handler:Function}[]} */
  const routes = [];

  const api = {
    add(method, pattern, handler) {
      const { regex, keys } = compile(pattern);
      routes.push({ method: method.toUpperCase(), regex, keys, handler });
      return api;
    },
    get(pattern, handler) { return api.add('GET', pattern, handler); },
    post(pattern, handler) { return api.add('POST', pattern, handler); },
    put(pattern, handler) { return api.add('PUT', pattern, handler); },
    delete(pattern, handler) { return api.add('DELETE', pattern, handler); },

    /**
     * 匹配请求
     * @returns {{handler:Function, params:Object}|null}
     */
    match(method, pathname) {
      const upper = method.toUpperCase();
      for (const route of routes) {
        const isReadable = route.method === 'GET' && (upper === 'GET' || upper === 'HEAD');
        if (route.method !== upper && !isReadable) continue;

        const matched = pathname.match(route.regex);
        if (!matched) continue;

        const params = {};
        route.keys.forEach((key, index) => {
          params[key] = decodeURIComponent(matched[index + 1]);
        });
        return { handler: route.handler, params };
      }
      return null;
    },
  };

  return api;
}

module.exports = { createRouter };
