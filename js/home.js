/**
 * 文件名：js/home.js
 * 作用：首页逻辑——大轮播（自动播放/箭头/圆点）、分类快捷条、分类块直播网格、排行榜、AI 智能推荐
 * 项目：虎牙直播 PC 网站 · 高级网页设计I 大作业
 * 作者：蒋瑞龙    学号：24001010210    班级：24002
 * 日期：2026-11-26
 */

'use strict';

// 【答辩·B08】整个文件的代码包在一个大函数里
// 这段做了什么：首页所有逻辑——大轮播、分类快捷条、四个分类块、两处榜单、AI 推荐——都装在这一个函数里，共用里面的变量。
// 一句话：用 (function(){ ... })() 包起来，里面的变量和定时器就关在函数内部，不会跑到全局跟别的页面撞名字。
// 再说：只把别的页面要用的东西挂到 window.JiangUtil、window.JiangApi 上，等于「对外公开的接口」。
// 术语：这叫闭包——函数执行完了，里面的变量还被内部函数用着，所以不会被回收。
// 【答辩·B09】声明变量统一用 const，真要改才用 let
// 这段做了什么：整个 home.js 的变量声明：轮播状态、DOM 引用一律 const，只有真正要改的值才用 let。
// 一句话：先写 const，需要重新赋值的（比如当前页码）才写 let。
// 再说：不用 var——var 会提前声明成 undefined，容易在作用域上出问题。
(function () {
  const U = window.JiangUtil;
  const Api = window.JiangApi;

  // ==================== 1. 大轮播 ====================
  const bannerState = { index: 0, timer: null, paused: false };

  function buildBanner(rooms) {
    const track = U.$('#jiangBannerTrack');
    const dots = U.$('#jiangBannerDots');
    if (!track || !dots || rooms.length === 0) return;

    // 轮播文案跟真实直播间一致：分类做标签，标题用直播间名，副标题放主播和人气
    const banners = rooms.slice(0, 4).map((room) => ({
      tag: room.categoryName || '直播',
      title: room.title,
      desc: `${room.anchorName} · ${U.formatCount(room.viewers)} 人在看`,
      href: `detail.html?id=${room.id}`,
      anchor: room.anchorName,
    }));

    track.innerHTML = banners
      .map(
        (item, index) => `
        <a class="jiang_banner-item${index === 0 ? ' is-active' : ''}" href="${item.href}">
          <img src="img/banner/banner-0${index + 1}.jpg" alt="${U.escapeHtml(item.title)}">
          <div class="jiang_banner-mask">
            <span class="jiang_banner-tag">${U.escapeHtml(item.tag)}</span>
            <h2 class="jiang_banner-title">${U.escapeHtml(item.title)}</h2>
            <p class="jiang_banner-desc">${U.escapeHtml(item.desc)}</p>
            <div class="jiang_banner-actions">
              <span class="jiang_btn jiang_btn--primary">立即观看</span>
              ${rooms[index] ? `<span class="jiang_btn">${U.escapeHtml(rooms[index].anchorName)} 正在直播</span>` : ''}
            </div>
          </div>
        </a>`,
      )
      .join('');

    dots.innerHTML = banners
      .map((_, index) => `<button class="jiang_banner-dot${index === 0 ? ' is-active' : ''}" data-index="${index}" aria-label="第 ${index + 1} 张"></button>`)
      .join('');

    bindBanner(banners.length);
  }

  function goBanner(index, total) {
    const track = U.$('#jiangBannerTrack');
    const items = U.$$('.jiang_banner-item');
    const dots = U.$$('.jiang_banner-dot');
    if (!track) return;

    bannerState.index = (index + total) % total;
    track.style.transform = `translateX(-${bannerState.index * 100}%)`;
    items.forEach((item, i) => item.classList.toggle('is-active', i === bannerState.index));
    dots.forEach((dot, i) => dot.classList.toggle('is-active', i === bannerState.index));
  }

  function bindBanner(total) {
    const banner = U.$('#jiangBanner');
    if (!banner) return;

    goBanner(0, total);

    const start = () => {
      stop();
      bannerState.timer = window.setInterval(() => {
        if (!bannerState.paused) goBanner(bannerState.index + 1, total);
      }, 4200);
    };
    const stop = () => {
      if (bannerState.timer) window.clearInterval(bannerState.timer);
      bannerState.timer = null;
    };

    start();
    // 【答辩·B10】卡片本身就是链接，所以不用事件委托
    // 这段做了什么：轮播的交互：鼠标移上去暂停、移开继续，左右箭头和圆点点击切图；卡片本身是 <a> 链接，点了直接进详情页。
    // 一句话：卡片渲染出来就是 <a href="detail.html?id=..">，点它浏览器自己会跳，不需要 JS 拦。
    // 再说：只有需要 JS 的地方（轮播的箭头、圆点）才单独绑事件。
    // 再说：鼠标移入移出用 mouseenter/mouseleave，不用 mouseover/mouseout，后者进子元素也会触发，会闪。
    banner.addEventListener('mouseenter', () => {
      bannerState.paused = true;
    });
    banner.addEventListener('mouseleave', () => {
      bannerState.paused = false;
    });

    U.$('#jiangBannerPrev')?.addEventListener('click', () => {
      goBanner(bannerState.index - 1, total);
      start();
    });
    U.$('#jiangBannerNext')?.addEventListener('click', () => {
      goBanner(bannerState.index + 1, total);
      start();
    });

    U.$$('.jiang_banner-dot').forEach((dot) => {
      dot.addEventListener('click', () => {
        goBanner(Number(dot.dataset.index), total);
        start();
      });
    });

    // 支持触摸滑动
    let startX = 0;
    banner.addEventListener('touchstart', (event) => {
      startX = event.touches[0].clientX;
      bannerState.paused = true;
    }, { passive: true });

    banner.addEventListener('touchend', (event) => {
      const delta = event.changedTouches[0].clientX - startX;
      if (Math.abs(delta) > 40) goBanner(bannerState.index + (delta < 0 ? 1 : -1), total);
      bannerState.paused = false;
      start();
    }, { passive: true });
  }

  // ==================== 2. 分类快捷条 ====================
  function renderQuick(categories) {
    const host = U.$('#jiangQuickList');
    if (!host) return;

    const items = categories
      .flatMap((group) => group.children.map((child) => ({ ...child, group: group.name })))
      .slice(0, 14);

    host.innerHTML = [
      `<a class="jiang_quick-item is-active" href="category.html?category=all">全部</a>`,
      ...items.map(
        (item) =>
          `<a class="jiang_quick-item" href="category.html?category=${encodeURIComponent(item.slug)}">
             ${U.escapeHtml(item.name)}<span class="jiang_quick-count">${item.roomCount}</span>
           </a>`,
      ),
    ].join('');
  }

  // ==================== 3. 分类区块（每块 4 张卡片） ====================
  async function renderBlocks(categories) {
    const host = U.$('#jiangBlocks');
    if (!host) return;

    host.innerHTML = categories
      .map(
        (group) => `
        <section class="jiang_block">
          <div class="jiang_block-head">
            <h2 class="jiang_block-title">${U.icon(group.slug === 'netgame' ? 'gamepad' : group.slug === 'single' ? 'tv' : group.slug === 'ent' ? 'star' : 'flame')}${U.escapeHtml(group.name)}</h2>
            <div class="jiang_block-links">
              ${group.children
                .slice(0, 5)
                .map(
                  (child) =>
                    `<a href="category.html?category=${encodeURIComponent(child.slug)}">${U.escapeHtml(child.name)}</a>`,
                )
                .join('')}
            </div>
            <a class="jiang_block-more" href="category.html?category=${encodeURIComponent(group.slug)}">查看更多 ›</a>
          </div>
          <div class="jiang_block-grid" data-block="${U.escapeHtml(group.slug)}">
            ${U.skeletonCards(4)}
          </div>
        </section>`,
      )
      .join('');

    U.revealOnScroll(host);

    // 每个板块单独拉取，互不阻塞
    categories.forEach((group) => {
      Api.rooms({ category: group.slug, size: 4, sort: 'hot' })
        .then((data) => {
          const grid = U.$(`[data-block="${group.slug}"]`);
          if (!grid) return;
          grid.innerHTML = data.list.length
            ? data.list.map((room) => U.roomCard(room)).join('')
            : U.emptyState('该分类暂时没有在播直播间');
          U.revealOnScroll(grid);
        })
        .catch(() => {
          const grid = U.$(`[data-block="${group.slug}"]`);
          if (grid) grid.innerHTML = U.emptyState('加载失败，请刷新重试');
        });
    });
  }

  // ==================== 4. 排行榜 ====================
  async function renderRank() {
    const roomsHost = U.$('#jiangRankRooms');
    const anchorsHost = U.$('#jiangRankAnchors');
    if (!roomsHost || !anchorsHost) return;

    try {
      const [roomRank, anchorRank] = await Promise.all([Api.rank('viewers', 6), Api.rank('anchors', 6)]);

      roomsHost.innerHTML = roomRank.list
        .map(
          (room, index) => `
          <a class="jiang_rank-item" href="detail.html?id=${room.id}">
            <span class="jiang_rank-no">${index + 1}</span>
            <span class="jiang_rank-cover"><img src="${U.escapeHtml(room.cover)}" alt="${U.escapeHtml(room.title)}" loading="lazy"></span>
            <span class="jiang_rank-body">
              <span class="jiang_rank-title">${U.escapeHtml(room.title)}</span>
              <span class="jiang_rank-meta">${U.escapeHtml(room.anchorName)} · ${U.escapeHtml(room.categoryName)}</span>
            </span>
            <span class="jiang_rank-viewers">${U.formatCount(room.viewers)}</span>
          </a>`,
        )
        .join('');

      anchorsHost.innerHTML = anchorRank.list
        .map(
          (anchor, index) => `
          <div class="jiang_rank-item">
            <span class="jiang_rank-no">${index + 1}</span>
            <span class="jiang_rank-cover" style="width:34px;height:34px;border-radius:50%">
              <img src="${U.escapeHtml(anchor.avatar)}" alt="${U.escapeHtml(anchor.name)}" loading="lazy">
            </span>
            <span class="jiang_rank-body">
              <span class="jiang_rank-title">${U.escapeHtml(anchor.name)}</span>
              <span class="jiang_rank-meta">Lv.${anchor.level} · ${anchor.roomCount} 个直播间</span>
            </span>
            <span class="jiang_rank-viewers">${U.formatCount(anchor.fans)}</span>
          </div>`,
        )
        .join('');
    } catch (error) {
      roomsHost.innerHTML = U.emptyState('排行榜加载失败');
      anchorsHost.innerHTML = U.emptyState('排行榜加载失败');
    }
  }

  // ==================== 5. AI 智能推荐 ====================
  function bindAi() {
    const form = U.$('#jiangAiForm');
    const input = U.$('#jiangAiInput');
    const result = U.$('#jiangAiResult');
    const summary = U.$('#jiangAiSummary');
    const loading = U.$('#jiangAiLoading');
    const sourceBadge = U.$('#jiangAiSource');
    if (!form || !input || !result) return;

    let lastMood = '';

    U.$$('.jiang_ai-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        U.$$('.jiang_ai-chip').forEach((item) => item.classList.remove('is-active'));
        chip.classList.add('is-active');
        input.value = chip.dataset.mood || chip.textContent.trim();
        ask();
      });
    });

    async function ask() {
      const mood = input.value.trim();
      if (!mood) {
        U.toast('先说说你想看什么吧～');
        input.focus();
        return;
      }

      lastMood = mood;
      loading?.classList.add('is-show');
      result.innerHTML = '';
      if (summary) summary.textContent = '';

      try {
        const data = await Api.aiRecommend({ mood, keyword: mood });
        result.innerHTML = data.rooms
          .map(
            (room, index) => `
            <a class="jiang_ai-card" href="detail.html?id=${room.id}" style="animation-delay:${index * 90}ms">
              <span class="jiang_ai-card-cover"><img src="${U.escapeHtml(room.cover)}" alt="${U.escapeHtml(room.title)}" loading="lazy"></span>
              <span class="jiang_ai-card-body">
                <span class="jiang_ai-card-title">${U.escapeHtml(room.title)}</span>
                <span class="jiang_ai-card-reason">AI：${U.escapeHtml(room.reason || '为你推荐')}</span>
                <span class="jiang_ai-card-meta">${U.escapeHtml(room.anchorName)} · ${U.formatCount(room.viewers)} 人在看</span>
              </span>
            </a>`,
          )
          .join('');

        if (summary) {
          summary.textContent = `${data.summary || 'AI 已为你挑好'}${data.costMs ? `（耗时 ${data.costMs} ms）` : ''}`;
        }

        if (sourceBadge) {
          sourceBadge.classList.toggle('is-rule', data.source !== 'llm');
          sourceBadge.querySelector('span').textContent = data.source === 'llm' ? 'DeepSeek 实时推荐' : '本地规则推荐';
        }

        if (data.source !== 'llm' && data.error) {
          U.toast('大模型调用失败，已使用本地规则推荐', 'error');
        }
      } catch (error) {
        result.innerHTML = U.emptyState(error.message || '推荐失败，请稍后重试');
      } finally {
        loading?.classList.remove('is-show');
      }
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      ask();
    });

    // 默认展示一次推荐，让页面首屏就有内容
    input.value = '想看操作秀一点的英雄联盟';
    ask();

    // 状态灯：有没有配置 DeepSeek Key
    Api.aiStatus()
      .then((status) => {
        if (sourceBadge && !lastMood) {
          sourceBadge.classList.toggle('is-rule', !status.enabled);
          sourceBadge.querySelector('span').textContent = status.enabled ? 'DeepSeek 已就绪' : '本地规则推荐';
          sourceBadge.title = status.hint;
        }
      })
      .catch(() => {});
  }

  // ==================== 6. 启动 ====================
  async function boot() {
    window.JiangLayout.mount({ active: 'home' });

    try {
      const [topRooms, categories] = await Promise.all([Api.rooms({ size: 4, sort: 'hot' }), Api.categories()]);

      buildBanner(topRooms.list);
      renderQuick(categories);
      renderBlocks(categories);
      renderRank();
      bindAi();

      window.dispatchEvent(new CustomEvent('jiang:home-ready'));
    } catch (error) {
      U.toast(error.message || '首页数据加载失败', 'error');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
