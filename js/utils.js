/**
 * 文件名：js/utils.js
 * 作用：通用工具函数——DOM 选择、转义、数字/时间格式化、轻提示、防抖、骨架屏、卡片模板、分页条
 * 项目：虎牙直播 PC 网站 · 高级网页设计I 大作业
 * 作者：蒋瑞龙    学号：24001010210    班级：24002
 * 日期：2026-11-26
 */

'use strict';

window.JiangUtil = (function () {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  /** HTML 转义，所有接口内容进 DOM 前都走这里，防止 XSS */
// 【答辩·B13】XSS 防线：所有来自接口的文本都过这里
// 渲染用 innerHTML 拼模板（少写一堆 createElement），代价是接口数据里若有 <script> 会被当代码执行；
// 所以标题、主播名、标签统一走 escapeHtml，转义 & < > " ' 五个字符。
// 注意只转义「拼进 HTML 的文本」；纯文本用 textContent 赋值本来就不解析标签，不需要转。
  function escapeHtml(value) {
    return String(value === null || value === undefined ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /** 人数格式化：128600 -> 12.9万 */
  function formatCount(value) {
    const number = Number(value) || 0;
    if (number >= 100000000) return `${(number / 100000000).toFixed(1)}亿`;
    if (number >= 10000) return `${(number / 10000).toFixed(1)}万`;
    return String(number);
  }

  /** 时间：2026-11-26 12:30:00 -> 11-26 12:30 */
  function formatTime(value) {
    if (!value) return '';
    const text = String(value).replace('T', ' ');
    return text.length >= 16 ? text.slice(5, 16) : text;
  }

  /** 剩余时间提示 */
  function timeLeft(value) {
    const target = new Date(String(value).replace(' ', 'T')).getTime();
    if (Number.isNaN(target)) return '';
    const diff = target - Date.now();
    if (diff <= 0) return '已开始';
    const hours = Math.floor(diff / 3600000);
    const minutes = Math.floor((diff % 3600000) / 60000);
    return hours > 0 ? `${hours} 小时后` : `${minutes} 分钟后`;
  }

  /** 轻提示：顶部胶囊，自动消失 */
  function toast(message, type = 'info', duration = 2400) {
    let wrap = $('.jiang_toast-wrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.className = 'jiang_toast-wrap';
      document.body.appendChild(wrap);
    }

    const item = document.createElement('div');
    item.className = `jiang_toast${type === 'success' ? ' is-success' : type === 'error' ? ' is-error' : ''}`;
    item.textContent = message;
    wrap.appendChild(item);

    window.setTimeout(() => {
      item.style.transition = 'opacity .25s ease, transform .25s ease';
      item.style.opacity = '0';
      item.style.transform = 'translateY(-8px)';
      window.setTimeout(() => item.remove(), 260);
    }, duration);
  }

  /** 防抖 */
// 【答辩·补充·B11】防抖与节流：都是「少执行几次」，目的不同
// 防抖 debounce：事件停下来之后才执行一次（输入框一路打字只查最后一次）；
// 节流 throttle：固定间隔最多执行一次（滚动、resize 这类高频事件，避免每帧都算一遍布局）。
// 实现只差一句：防抖每次 clearTimeout，节流判断距离上次执行够不够间隔。对应 210_23 的定时器。
  function debounce(fn, delay = 300) {
    let timer = null;
    return function debounced(...args) {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => fn.apply(this, args), delay);
    };
  }

  /** 节流 */
  function throttle(fn, delay = 200) {
    let last = 0;
    return function throttled(...args) {
      const now = Date.now();
      if (now - last < delay) return;
      last = now;
      fn.apply(this, args);
    };
  }

  /** 取地址栏参数 */
  function qs(name, fallback = '') {
    const params = new URLSearchParams(window.location.search);
    const value = params.get(name);
    return value === null ? fallback : value;
  }

  /** 拼接带参数的地址 */
  function withQuery(path, params) {
    const safePath = path || 'category.html';
    const search = new URLSearchParams();
    Object.keys(params || {}).forEach((key) => {
      const value = params[key];
      if (value !== '' && value !== null && value !== undefined) search.set(key, value);
    });
    const text = search.toString();
    return text ? `${safePath}?${text}` : safePath;
  }

  /** 图标（引用内联 sprite） */
  function icon(name, className = '') {
    return `<svg class="jiang_icon ${className}" aria-hidden="true"><use href="#jiang-i-${name}"></use></svg>`;
  }

  /** 本地存储读写（JSON） */
  const store = {
    get(key, fallback = null) {
      try {
// 【答辩·B14】存储选型：token 放 localStorage
// 作业是前后端分离（前端 8090、接口 3000），跨端口拿不到同域 Cookie，所以 token 存 localStorage，请求时手动塞 Authorization 头。
// 代价：JS 读得到，一旦有 XSS 就能被偷；生产更推荐 httpOnly Cookie（JS 读不到），但要再处理 CSRF。
// 顺带复习：localStorage 约 5MB、不随请求发送、永不过期；sessionStorage 关标签页就没；Cookie 4KB 且会自动带到请求头。
        const raw = window.localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      try {
        window.localStorage.setItem(key, JSON.stringify(value));
      } catch {
        /* 忽略隐私模式下的写入失败 */
      }
    },
    remove(key) {
      try {
        window.localStorage.removeItem(key);
      } catch {
        /* 忽略 */
      }
    },
  };

  /** 骨架屏卡片 */
  function skeletonCards(count = 8) {
    return new Array(count)
      .fill(0)
      .map(
        () => `
        <div class="jiang_skeleton-card">
          <div class="jiang_skeleton"></div>
          <div class="jiang_skeleton-lines">
            <div class="jiang_skeleton jiang_skeleton-line"></div>
            <div class="jiang_skeleton jiang_skeleton-line"></div>
          </div>
        </div>`,
      )
      .join('');
  }

  /** 直播间卡片（列表、首页、推荐位共用） */
  function roomCard(room) {
    const tags = (room.tags || [])
      .slice(0, 2)
      .map((tag) => `<span class="jiang_tag">${escapeHtml(tag)}</span>`)
      .join('');

    return `
      <a class="jiang_room-card jiang_reveal" href="detail.html?id=${Number(room.id)}">
        <div class="jiang_room-cover">
          <img src="${escapeHtml(room.cover)}" alt="${escapeHtml(room.title)}" loading="lazy">
          ${room.status === 'live' ? '<span class="jiang_live">直播中</span>' : '<span class="jiang_offline">已下播</span>'}
          <span class="jiang_room-viewers">${icon('eye')}${formatCount(room.viewers)}</span>
        </div>
        <div class="jiang_room-body">
          <div class="jiang_room-title">${escapeHtml(room.title)}</div>
          <div class="jiang_room-meta">
            <span class="jiang_anchor">
              <img src="${escapeHtml(room.anchorAvatar || 'img/avatar/a01.svg')}" alt="${escapeHtml(room.anchorName)}">
              <span class="jiang_anchor-name">${escapeHtml(room.anchorName)}</span>
            </span>
            <span class="jiang_room-cat">${escapeHtml(room.categoryName)}</span>
          </div>
          <div class="jiang_room-tags">${tags}</div>
        </div>
      </a>`;
  }

  /** 空状态 */
  function emptyState(text = '暂时没有内容', image = 'img/icon/empty.svg') {
    return `<div class="jiang_empty"><img src="${image}" alt="空状态"><p>${escapeHtml(text)}</p></div>`;
  }

  /** 分页条 HTML */
  function pager({ page = 1, totalPages = 1, total = 0 }) {
    if (totalPages <= 1) {
      return total > 0 ? `<div class="jiang_pagination"><span class="jiang_page-info">共 ${total} 条</span></div>` : '';
    }

    const buttons = [];
    buttons.push(`<button class="jiang_page-btn" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''}>上一页</button>`);

    const pages = new Set([1, totalPages, page, page - 1, page + 1]);
    const sorted = Array.from(pages).filter((item) => item >= 1 && item <= totalPages).sort((a, b) => a - b);

    let previous = 0;
    sorted.forEach((item) => {
      if (item - previous > 1) buttons.push('<span class="jiang_page-info">…</span>');
      buttons.push(
        `<button class="jiang_page-btn${item === page ? ' is-active' : ''}" data-page="${item}">${item}</button>`,
      );
      previous = item;
    });

    buttons.push(`<button class="jiang_page-btn" data-page="${page + 1}" ${page >= totalPages ? 'disabled' : ''}>下一页</button>`);
    buttons.push(`<span class="jiang_page-info">共 ${total} 条 / ${totalPages} 页</span>`);

    return `<div class="jiang_pagination">${buttons.join('')}</div>`;
  }

  /** 滚动进入视口时渐显（配合 css 的 .jiang_reveal） */
  let observer = null;
  function revealOnScroll(root = document) {
    const targets = $$('.jiang_reveal:not(.is-in)', root);
    if (!targets.length) return;

    if (!('IntersectionObserver' in window)) {
      targets.forEach((item) => item.classList.add('is-in'));
      return;
    }

    if (!observer) {
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-in');
              observer.unobserve(entry.target);
            }
          });
        },
        { rootMargin: '0px 0px -40px 0px', threshold: 0.05 },
      );
    }

    targets.forEach((item, index) => {
      item.style.transitionDelay = `${Math.min(index * 40, 240)}ms`;
      observer.observe(item);
    });
  }

  /** 数字滚动动画（仪表盘统计卡用） */
  function countUp(element, target, duration = 900) {
    if (!element) return;
    const end = Number(target) || 0;

    // 用户开启了“减弱动画”时直接显示最终值，避免数字停在中间
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      element.textContent = formatCount(end);
      return;
    }

    const startedAt = performance.now();

    function tick(now) {
      const progress = Math.min((now - startedAt) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      element.textContent = formatCount(Math.round(end * eased));
      if (progress < 1) window.requestAnimationFrame(tick);
    }

    window.requestAnimationFrame(tick);
  }

  /** 把 sprite 内联到页面，让 <use href="#..."> 生效 */
  function mountSprite(url = 'img/icon/sprite.svg') {
    if ($('#jiang-sprite-host')) return Promise.resolve();
    return fetch(url)
      .then((response) => response.text())
      .then((text) => {
        const host = document.createElement('div');
        host.id = 'jiang-sprite-host';
        host.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
        host.innerHTML = text;
        document.body.insertBefore(host, document.body.firstChild);
      })
      .catch(() => {
        /* 图标加载失败不影响主体内容 */
      });
  }

  return {
    $,
    $$,
    escapeHtml,
    formatCount,
    formatTime,
    timeLeft,
    toast,
    debounce,
    throttle,
    qs,
    withQuery,
    icon,
    store,
    skeletonCards,
    roomCard,
    emptyState,
    pager,
    revealOnScroll,
    countUp,
    mountSprite,
  };
})();
