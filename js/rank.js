/**
 * 文件名：js/rank.js
 * 作用：排行榜页逻辑——人气榜 / 主播粉丝榜切换、前三名领奖台、完整榜单表
 * 项目：虎牙直播 PC 网站 · 高级网页设计I 大作业
 * 作者：蒋瑞龙    学号：24001010210    班级：24002
 * 日期：2026-11-26
 */

'use strict';

(function () {
  const U = window.JiangUtil;
  const Api = window.JiangApi;

  const state = {
    type: U.qs('type', 'viewers') === 'anchors' ? 'anchors' : 'viewers',
    list: [],
  };

  const TABS = [
    { key: 'viewers', label: '人气榜', desc: '按当前在线人数排序' },
    { key: 'anchors', label: '粉丝榜', desc: '按主播粉丝数排序' },
  ];

  function renderTabs() {
    const host = U.$('#jiangRankTabs');
    if (!host) return;

    host.innerHTML = TABS.map(
      (tab) => `<button class="jiang_tab${state.type === tab.key ? ' is-active' : ''}" data-type="${tab.key}">${tab.label}</button>`,
    ).join('');

    U.$$('[data-type]', host).forEach((button) => {
      button.addEventListener('click', () => {
        if (state.type === button.dataset.type) return;
        state.type = button.dataset.type;
        window.history.replaceState(null, '', `rank.html?type=${state.type}`);
        renderTabs();
        loadRank();
      });
    });

    const current = TABS.find((tab) => tab.key === state.type);
    const desc = U.$('#jiangRankDesc');
    if (desc && current) desc.textContent = current.desc;
  }

  /** 前三名领奖台（第 2、1、3 名排列） */
  function renderPodium(list) {
    const host = U.$('#jiangPodium');
    if (!host) return;

    if (list.length < 3) {
      host.innerHTML = '';
      return;
    }

    const order = [1, 0, 2];
    host.innerHTML = order
      .map((index) => {
        const item = list[index];
        const rank = index + 1;
        const name = item.name || item.title;
        const link = state.type === 'anchors' ? `category.html?category=all` : `detail.html?id=${item.id}`;
        const value = state.type === 'anchors' ? `${U.formatCount(item.fans)} 粉丝` : `${U.formatCount(item.viewers)} 人气`;
        return `
          <a class="jiang_podium-item jiang_podium-item--${rank}" href="${link}">
            <span class="jiang_podium-crown">${rank === 1 ? U.icon('trophy') : ''}${rank}</span>
            <span class="jiang_podium-avatar"><img src="${U.escapeHtml(item.avatar || item.cover)}" alt="${U.escapeHtml(name)}" loading="lazy"></span>
            <span class="jiang_podium-name">${U.escapeHtml(name)}</span>
            <span class="jiang_podium-value">${value}</span>
            <span class="jiang_podium-bar"></span>
          </a>`;
      })
      .join('');
  }

  function renderTable(list) {
    const host = U.$('#jiangRankTable');
    if (!host) return;

    if (!list.length) {
      host.innerHTML = U.emptyState('榜单数据为空');
      return;
    }

    const rows = list
      .map((item, index) => {
        const rank = index + 1;
        const name = item.name || item.title;
        const link = state.type === 'anchors' ? 'category.html?category=all' : `detail.html?id=${item.id}`;
        const sub = state.type === 'anchors'
          ? `Lv.${item.level} · ${item.roomCount} 个直播间`
          : `${item.anchorName} · ${item.categoryName}`;
        const value = state.type === 'anchors' ? U.formatCount(item.fans) : U.formatCount(item.viewers);
        return `
          <tr>
            <td><span class="jiang_rank-no${rank <= 3 ? ` is-top-${rank}` : ''}">${rank}</span></td>
            <td>
              <a class="jiang_table-room" href="${link}">
                <img src="${U.escapeHtml(item.avatar || item.cover)}" alt="${U.escapeHtml(name)}" loading="lazy">
                <span>
                  <strong>${U.escapeHtml(name)}</strong>
                  <em>${U.escapeHtml(sub)}</em>
                </span>
              </a>
            </td>
            <td>${value}</td>
            <td>${item.likes !== undefined ? U.formatCount(item.likes) : item.roomCount}</td>
          </tr>`;
      })
      .join('');

    host.innerHTML = `
      <div class="jiang_table-wrap">
        <table class="jiang_table">
          <thead>
            <tr>
              <th style="width:70px">排名</th>
              <th>${state.type === 'anchors' ? '主播' : '直播间'}</th>
              <th style="width:120px">${state.type === 'anchors' ? '粉丝数' : '人气'}</th>
              <th style="width:120px">${state.type === 'anchors' ? '直播间数' : '点赞数'}</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>`;
  }

  async function loadRank() {
    const host = U.$('#jiangRankTable');
    if (host) host.innerHTML = U.emptyState('榜单加载中…');

    try {
      const data = await Api.rank(state.type, 20);
      state.list = data.list;
      renderPodium(state.list);
      renderTable(state.list);
      U.revealOnScroll(document.body);
    } catch (error) {
      if (host) host.innerHTML = U.emptyState(error.message || '榜单加载失败');
    }
  }

  function boot() {
    window.JiangLayout.mount({ active: 'rank' });
    renderTabs();
    loadRank();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
