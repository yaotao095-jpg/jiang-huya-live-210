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
  // 【答辩·B13】接口来的文字，拼进页面前先「洗一遍」
  // 这段做了什么：页面上所有由接口数据拼出来的地方——卡片标题、主播名、标签、分类名——都先过它再上屏。
  // 一句话：标题、主播名是从接口拿的，拼进 HTML 之前先转义，防止里面藏着网页代码被执行。
  // 再说：卡片是用 innerHTML 拼字符串画出来的，快；代价是拼进去的文字会被当成代码，
  //       万一混进 <script> 就会执行——这就是 XSS（网页里被塞进别人写的脚本）。
  // 再说：escapeHtml 把 & < > " ' 这五个符号换成安全写法；纯文字用 textContent 写，本来就不当代码，不用洗。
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
  // 【答辩·补充·B11】输入框别每敲一个字就查一次——防抖与节流
  // 这段做了什么：下面两个函数。debounce（防抖）给搜索框用——用户停手 300 毫秒才真正发一次请求；throttle（节流）给滚动加载这类连续高频的事件用——不管触发多快，每 300 毫秒最多执行一次。
  // 一句话：防抖是「你停手了我才动」，节流是「不管你多快，我每 300 毫秒只动一次」。
  // 再说：为什么需要它们。input 事件每敲一个字符就触发一次，用中文输入法打一个词还会连打好几下；scroll 事件滚一下能触发上百次。不拦的话，搜一个词能发出七八个请求，滚动一屏能把几百次请求打向后端，页面也会卡。
  // 再说：防抖是怎么做的。每次事件进来，先把上一次的定时器 clearTimeout 掉，再重新 setTimeout(delay)。只要用户还在打字，定时器就一直被重置，永远到不了「到点执行」；手一停，300 毫秒内没有新事件，最后那个定时器才到点执行一次。所以它保证的是「最后一次」。
  // 再说：节流是怎么做的。记一个 last 时间戳，事件来了先算 now - last：小于 delay 直接 return 把这次丢掉；够了才执行，并把 last 更新成 now。所以它保证的是「频率上限」，中间那些触发会被丢掉，不会累积。
  // 再说：区别就记一句。防抖：连续 N 次事件，只执行最后 1 次，执行次数由「什么时候停手」决定；节流：连续 N 次事件，每过 delay 毫秒执行 1 次，执行次数由「持续了多久」决定。所以搜索框要的是「打完再查」→ 防抖；滚动加载要的是「边滚边加载、别太密」→ 节流。
  // 再说：为什么是 300 毫秒。短于 150 毫秒基本等于没拦（人还在连续敲）；长于 500 毫秒用户会觉得「卡住了」。搜索框常用 200~300，这里防抖给 300、节流给 200。
  // 再说：闭包在这里干什么用。两个函数都返回一个新函数，timer / last 这两个变量被关在闭包里，所以每调用一次 debounce(fn) 就有一份独立的计时器，两个搜索框、搜索框和滚动之间互不干扰；如果写成外面一个全局 timer，就会互相把对方重置掉。
  // 再说：现场怎么演示。在搜索框连敲五个字，打开浏览器 Network，能看到只发出最后一个请求；如果把它换成 throttle 版，就会看到每 300 毫秒最多 1 个请求、手一直不停也会持续发。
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
        // 【答辩·B14】登录票据存在浏览器本地
        // 这段做了什么：读写 localStorage 的小封装（get/set/remove），登录 token、记住的账号、AI 提问历史都存这里，值统一用 JSON 序列化。
        // 一句话：登录成功后把后端发的 token 存进 localStorage，之后每次请求自动带上。
        // 再说：localStorage 关掉浏览器也还在，比 Cookie 省事；缺点是页面脚本能读到，所以前面那步转义必须做。
        // 再说：更严格的做法是放 HttpOnly Cookie，这里前后端分离练习，选了简单的一边。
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
