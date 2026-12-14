/**
 * 文件名：js/category.js
 * 作用：栏目首页（分类列表页）逻辑——分类头图、二级分类切换、排序、关键词搜索、分页
 * 项目：虎牙直播 PC 网站 · 高级网页设计I 大作业
 * 作者：蒋瑞龙    学号：24001010210    班级：24002
 * 日期：2026-11-26
 */

'use strict';

(function () {
  const U = window.JiangUtil;
  const Api = window.JiangApi;
  const config = window.JIANG_CONFIG;

  const state = {
    category: U.qs('category', 'all'),
    keyword: U.qs('keyword', ''),
    sort: U.qs('sort', 'hot'),
    page: Math.max(1, Number(U.qs('page', '1')) || 1),
    categories: [],
  };

  /** 找到当前分类对象（一级或二级） */
  function findCategory(slug) {
    for (const group of state.categories) {
      if (group.slug === slug) return { ...group, isGroup: true, group };
      const child = group.children.find((item) => item.slug === slug);
      if (child) return { ...child, isGroup: false, group };
    }
    return null;
  }

  function updateUrl(patch = {}) {
    const next = { ...state, ...patch };
    // 【答辩·T08】筛选、排序、翻页都记在地址栏里
    // 这段做了什么：把当前分类、排序、搜索词、页码拼成 category.html?category=lol&sort=hot&page=2 这样的地址栏参数，刷新或发链接都还原成同一个列表。
    // 一句话：点一下就把条件写进 URL，刷新、分享、后退都能回到同一个状态。
    // 再说：页面状态只有一份——先从 URL 读出来，再按它渲染，不在各处各存一份。
    // 再说：用 replaceState 不新增历史记录，免得点几次筛选后「后退」要点好多下。
    const search = new URLSearchParams();
    if (next.category && next.category !== 'all') search.set('category', next.category);
    if (next.keyword) search.set('keyword', next.keyword);
    if (next.sort && next.sort !== 'hot') search.set('sort', next.sort);
    if (next.page > 1) search.set('page', next.page);
    const url = search.toString() ? `category.html?${search.toString()}` : 'category.html';
    window.history.replaceState(null, '', url);
  }

  /** 渲染分类头图与二级分类条 */
  function renderHead() {
    const current = findCategory(state.category);
    const titleHost = U.$('#jiangListTitle');
    const descHost = U.$('#jiangListDesc');
    const statsHost = U.$('#jiangListStats');
    const subHost = U.$('#jiangSubcats');
    if (!titleHost) return;

    const name = current ? current.name : '全部直播';
    titleHost.innerHTML = `${U.escapeHtml(name)}<span class="jiang_tag">${state.keyword ? `搜索：${U.escapeHtml(state.keyword)}` : '实时直播'}</span>`;
    document.title = `${name} - 虎牙直播 | ${config.author} ${config.studentNo}`;

    const heroTitle = U.$('#jiangListHeroTitle');
    if (heroTitle) heroTitle.textContent = state.keyword ? `搜索「${state.keyword}」` : name;

    descHost.textContent = current?.description
      || '汇集虎牙直播全部在播频道，按人气与开播时间排序，点击封面即可进入直播间。';

    const groups = state.categories;
    const totalRooms = groups.reduce((sum, group) => sum + group.roomCount, 0);
    statsHost.innerHTML = `
      <div class="jiang_list-hero-stat"><strong>${totalRooms}</strong><span>在播直播间</span></div>
      <div class="jiang_list-hero-stat"><strong>${groups.length}</strong><span>一级板块</span></div>
      <div class="jiang_list-hero-stat"><strong>${groups.reduce((sum, group) => sum + group.children.length, 0)}</strong><span>细分品类</span></div>`;

    // 二级分类条：当前一级板块下的所有子分类
    const group = current ? current.group : null;
    const chips = [];
    chips.push(`<a class="jiang_subcat${state.category === 'all' ? ' is-active' : ''}" href="category.html">全部</a>`);

    if (group) {
      chips.push(
        `<a class="jiang_subcat${state.category === group.slug ? ' is-active' : ''}" href="category.html?category=${encodeURIComponent(group.slug)}">
           ${U.escapeHtml(group.name)}<em>${group.roomCount}</em>
         </a>`,
      );
      group.children.forEach((child) => {
        chips.push(
          `<a class="jiang_subcat${state.category === child.slug ? ' is-active' : ''}" href="category.html?category=${encodeURIComponent(child.slug)}">
             ${U.escapeHtml(child.name)}<em>${child.roomCount}</em>
           </a>`,
        );
      });
    } else {
      state.categories.forEach((item) => {
        chips.push(
          `<a class="jiang_subcat" href="category.html?category=${encodeURIComponent(item.slug)}">
             ${U.escapeHtml(item.name)}<em>${item.roomCount}</em>
           </a>`,
        );
      });
    }

    if (subHost) subHost.innerHTML = chips.join('');
  }

  /** 渲染筛选条（排序 + 结果数 + 关键词提示） */
  function renderFilter(total) {
    const tabsHost = U.$('#jiangSortTabs');
    const infoHost = U.$('#jiangFilterInfo');
    const hintHost = U.$('#jiangKeywordHint');
    if (!tabsHost) return;

    tabsHost.innerHTML = [
      { key: 'hot', label: '最热' },
      { key: 'new', label: '最新' },
    ]
      .map((tab) => `<button class="jiang_tab${state.sort === tab.key ? ' is-active' : ''}" data-sort="${tab.key}">${tab.label}</button>`)
      .join('');

    U.$$('[data-sort]').forEach((button) => {
      button.addEventListener('click', () => {
        state.sort = button.dataset.sort;
        state.page = 1;
        updateUrl();
        loadList();
      });
    });

    infoHost.innerHTML = `共找到 <strong>${total}</strong> 个直播间`;

    if (hintHost) {
      hintHost.innerHTML = state.keyword
        ? `<span class="jiang_keyword-hint">关键词：${U.escapeHtml(state.keyword)}<button type="button" id="jiangClearKeyword" aria-label="清除关键词">×</button></span>`
        : '';

      U.$('#jiangClearKeyword')?.addEventListener('click', () => {
        state.keyword = '';
        state.page = 1;
        updateUrl();
        renderHead();
        loadList();
      });
    }
  }

  /** 拉列表并渲染 */
  async function loadList() {
    const grid = U.$('#jiangGrid');
    if (!grid) return;

    grid.innerHTML = U.skeletonCards(config.pageSize);
    U.revealOnScroll(grid);

    try {
      const data = await Api.rooms({
        category: state.category,
        keyword: state.keyword,
        sort: state.sort,
        page: state.page,
        size: config.pageSize,
      });

      grid.innerHTML = data.list.length
        ? data.list.map((room) => U.roomCard(room)).join('')
        : U.emptyState('没有找到匹配的直播间，换个关键词试试');

      renderFilter(data.total);

      const pagerHost = U.$('#jiangPager');
      if (pagerHost) {
        pagerHost.innerHTML = U.pager({ page: data.page, totalPages: data.totalPages, total: data.total });
        U.$$('[data-page]', pagerHost).forEach((button) => {
          button.addEventListener('click', () => {
            const page = Number(button.dataset.page);
            if (!page || page < 1 || page > data.totalPages) return;
            state.page = page;
            updateUrl();
            loadList();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          });
        });
      }

      U.revealOnScroll(grid);
    } catch (error) {
      grid.innerHTML = U.emptyState(error.message || '加载失败，请稍后重试');
    }
  }

  async function boot() {
    window.JiangLayout.mount({ active: 'category' });

    try {
      state.categories = await Api.categories();
      renderHead();

      // 搜索框回填关键词
      const input = U.$('#jiangSearchInput');
      if (input && state.keyword) input.value = state.keyword;

      await loadList();
    } catch (error) {
      U.toast(error.message || '分类加载失败', 'error');
      const grid = U.$('#jiangGrid');
      if (grid) grid.innerHTML = U.emptyState('接口连接失败，请确认后端已启动');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
