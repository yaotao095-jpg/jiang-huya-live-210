/**
 * 文件名：js/layout.js
 * 作用：公共布局——头部导航（含分类下拉、搜索、登录态）、右侧悬浮导航、页脚；各页面统一调用 mount()
 * 项目：虎牙直播 PC 网站 · 高级网页设计I 大作业
 * 作者：蒋瑞龙    学号：24001010210    班级：24002
 * 日期：2026-11-26
 */

'use strict';

window.JiangLayout = (function () {
  const U = window.JiangUtil;
  const config = window.JIANG_CONFIG;

  /** 主导航配置：key 与页面 data-page 对应 */
  const NAV = [
    { key: 'home', label: '首页', href: 'index.html' },
    { key: 'category', label: '分类', href: 'category.html', mega: true },
    { key: 'rank', label: '排行榜', href: 'rank.html' },
    { key: 'live', label: '直播', href: 'category.html?sort=hot' },
    { key: 'video', label: '视频', href: 'category.html?keyword=集锦' },
    { key: 'game', label: '游戏', href: 'category.html?category=netgame' },
  ];

  function userAreaHtml() {
    const user = window.JiangAuth.getUser();

    if (!user) {
      return `<a class="jiang_login-btn" href="login.html">登录</a>`;
    }

    return `
      <div class="jiang_user" id="jiangUser">
        <button class="jiang_user-trigger" type="button" id="jiangUserTrigger" aria-haspopup="true">
          <img class="jiang_user-avatar" src="${U.escapeHtml(user.avatar || 'img/avatar/user.svg')}" alt="${U.escapeHtml(user.nickname)}">
          <span class="jiang_user-name">${U.escapeHtml(user.nickname)}</span>
        </button>
        <div class="jiang_user-menu" role="menu">
          <a href="profile.html">${U.icon('user')}<span>我的主页</span></a>
          <a href="profile.html#follows">${U.icon('heart')}<span>我的关注</span></a>
          ${user.role === 'admin' ? `<a href="admin/index.html">${U.icon('dashboard')}<span>后台管理</span></a>` : ''}
          <button type="button" id="jiangLogout">${U.icon('logout')}<span>退出登录</span></button>
        </div>
      </div>`;
  }

  function headerHtml(active) {
    return `
      <header class="jiang_header">
        <div class="jiang_container jiang_header-inner">
          <a class="jiang_logo" href="index.html" aria-label="虎牙直播首页">
            <img src="img/logo.svg" alt="虎牙直播 LOGO">
            <span class="jiang_logo-text">虎牙直播</span>
          </a>

          <nav class="jiang_nav" id="jiangNav">
            ${NAV.map(
              (item) => `
              <a class="jiang_nav-item${item.key === active ? ' is-active' : ''}${item.mega ? ' has-arrow' : ''}"
                 href="${item.href}" data-nav="${item.key}">${item.label}</a>`,
            ).join('')}
          </nav>

          <form class="jiang_search" id="jiangSearchForm" role="search">
            <input type="search" id="jiangSearchInput" placeholder="主播、频道" aria-label="搜索直播间或主播" autocomplete="off">
            <button class="jiang_search-btn" type="submit" aria-label="搜索">${U.icon('search')}</button>
          </form>

          <div class="jiang_tools">
            <a class="jiang_tool" href="docs/README.md" target="_blank" rel="noopener">
              ${U.icon('download')}<span>下载</span>
            </a>
            <a class="jiang_tool" href="profile.html">
              ${U.icon('history')}<span>历史</span>
            </a>
            <a class="jiang_tool" href="profile.html">
              ${U.icon('task')}<span>任务</span>
            </a>
          </div>

          <div id="jiangUserHost">${userAreaHtml()}</div>
        </div>

        <div class="jiang_mega" id="jiangMega" hidden>
          <div class="jiang_container">
            <div class="jiang_mega-inner" id="jiangMegaInner">
              <p class="jiang_mega-loading">正在加载分类…</p>
            </div>
          </div>
        </div>
      </header>`;
  }

  function floatNavHtml() {
    const items = [
      { icon: 'download', label: '下载', href: 'docs/README.md' },
      { icon: 'broadcast', label: '开播', href: 'profile.html' },
      { icon: 'coop', label: '合作', href: 'docs/README.md' },
      { icon: 'gamepad', label: '网游', href: 'category.html?category=netgame' },
      { icon: 'help', label: '帮助', href: 'docs/README.md' },
      { icon: 'report', label: '播报', href: 'rank.html' },
      { icon: 'service', label: '客服', href: 'docs/README.md' },
    ];

    return `
      <aside class="jiang_float-nav" aria-label="快捷功能">
        ${items
          .map((item) => `<a href="${item.href}">${U.icon(item.icon)}<span>${item.label}</span></a>`)
          .join('')}
        <button type="button" id="jiangBackTop" aria-label="回到顶部">${U.icon('arrow-left')}<span>顶部</span></button>
      </aside>`;
  }

  function footerHtml() {
    return `
      <footer class="jiang_footer">
        <div class="jiang_container">
          <div class="jiang_footer-links">
            <a href="index.html">首页</a>
            <a href="category.html">全部直播</a>
            <a href="rank.html">人气排行榜</a>
            <a href="profile.html">我的</a>
            <a href="admin/index.html">后台管理</a>
            <a href="docs/README.md" target="_blank" rel="noopener">项目说明</a>
          </div>
          <div class="jiang_footer-bottom">
            <span>虎牙直播 PC 网站 · 高级网页设计 I 大作业</span>
            <span>作者：<strong>${config.author}</strong></span>
            <span>学号：<strong>${config.studentNo}</strong></span>
            <span>班级：<strong>${config.classNo}</strong></span>
            <span>本站为课程练习作品，直播间标题、主播、人气与封面抓取自虎牙公开列表接口（快照时间见 README），仅作教学演示</span>
          </div>
        </div>
      </footer>`;
  }

  /** 分类下拉（hover「分类」时展开，数据来自接口） */
  function bindMega(categories) {
    const trigger = U.$('[data-nav="category"]');
    const mega = U.$('#jiangMega');
    const inner = U.$('#jiangMegaInner');
    if (!trigger || !mega || !inner) return;

    inner.innerHTML = categories
      .map(
        (group) => `
        <div class="jiang_mega-col">
          <div class="jiang_mega-title">${U.icon('grid')}<span>${U.escapeHtml(group.name)}</span></div>
          <div class="jiang_mega-links">
            ${group.children
              .map(
                (child) =>
                  `<a href="category.html?category=${encodeURIComponent(child.slug)}">${U.escapeHtml(child.name)}<em>${child.roomCount}</em></a>`,
              )
              .join('')}
          </div>
        </div>`,
      )
      .join('');

    let timer = null;
    const open = () => {
      window.clearTimeout(timer);
      mega.hidden = false;
    };
    const close = () => {
      timer = window.setTimeout(() => {
        mega.hidden = true;
      }, 160);
    };

    [trigger, mega].forEach((element) => {
      element.addEventListener('mouseenter', open);
      element.addEventListener('mouseleave', close);
    });

    trigger.addEventListener('click', (event) => {
      if (window.innerWidth > 980) {
        event.preventDefault();
        mega.hidden = !mega.hidden;
      }
    });
  }

  /** 绑定：搜索、用户菜单、退出、回顶、未授权事件 */
  function bind() {
    const form = U.$('#jiangSearchForm');
    const input = U.$('#jiangSearchInput');
    if (form && input) {
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const keyword = input.value.trim();
        window.location.href = U.withQuery('category.html', { keyword });
      });
    }

    const trigger = U.$('#jiangUserTrigger');
    const host = U.$('#jiangUserHost');
    if (trigger && host) {
      trigger.addEventListener('click', (event) => {
        event.stopPropagation();
        host.querySelector('.jiang_user').classList.toggle('is-open');
      });
      document.addEventListener('click', () => {
        const box = host.querySelector('.jiang_user');
        if (box) box.classList.remove('is-open');
      });
    }

    const logout = U.$('#jiangLogout');
    if (logout) {
      logout.addEventListener('click', () => {
        window.JiangAuth.clear();
        U.toast('已退出登录', 'success');
        window.setTimeout(() => window.location.reload(), 600);
      });
    }

    const backTop = U.$('#jiangBackTop');
    if (backTop) {
      backTop.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    window.addEventListener('scroll', () => {
      const header = U.$('.jiang_header');
      if (header) header.style.boxShadow = window.scrollY > 8 ? '0 4px 14px rgba(20,30,50,.08)' : 'none';
    });

    window.addEventListener('jiang:unauthorized', () => {
      U.toast('登录状态已失效，请重新登录', 'error');
      window.setTimeout(() => {
        window.location.href = 'login.html';
      }, 1200);
    });
  }

  /**
   * 挂载公共布局
   * @param {{active?: string, admin?: boolean}} options
   */
  function mount(options = {}) {
    const { active = 'home', admin = false } = options;

    if (!admin) {
      const headerMount = U.$('#jiang-header-mount');
      if (headerMount) headerMount.innerHTML = headerHtml(active);
      else document.body.insertAdjacentHTML('afterbegin', headerHtml(active));

      document.body.insertAdjacentHTML('beforeend', floatNavHtml());

      const footerMount = U.$('#jiang-footer-mount');
      if (footerMount) footerMount.innerHTML = footerHtml();
      else document.body.insertAdjacentHTML('beforeend', footerHtml());

      bind();

      window.JiangApi.categories()
        .then((list) => {
          bindMega(list);
          window.dispatchEvent(new CustomEvent('jiang:categories', { detail: list }));
        })
        .catch(() => {
          const mega = U.$('#jiangMega');
          if (mega) mega.hidden = true;
        });

      // 后台校验一次登录态，保证头像/昵称/角色是最新的
      if (window.JiangAuth.isLogin()) {
        window.JiangApi.me()
          .then((user) => {
            window.JiangAuth.saveUser(user);
            const host = U.$('#jiangUserHost');
            if (host) host.innerHTML = userAreaHtml();
            bind();
          })
          .catch(() => {
            /* 401 已在 api.js 里统一处理 */
          });
      }
    }

    U.mountSprite().then(() => U.revealOnScroll());
  }

  return { mount, userAreaHtml };
})();
