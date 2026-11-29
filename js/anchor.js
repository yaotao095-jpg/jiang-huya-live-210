/**
 * 文件名：js/anchor.js
 * 作用：主播主页逻辑——读 URL 的 id，拉 /api/anchors/:id 渲染资料卡与名下直播间
 * 项目：虎牙直播 PC 网站 · 高级网页设计I 大作业
 * 作者：蒋瑞龙    学号：24001010210    班级：24002
 * 日期：2026-11-26
 */

(function () {
  'use strict';

  const U = window.JiangUtil;
  const Api = window.JiangApi;

  const state = { id: 0, data: null };

  const heroHost = U.$('#jiangAnchorHero');
  const roomsHost = U.$('#jiangAnchorRooms');
  const roomInfo = U.$('#jiangAnchorRoomInfo');

  function renderSkeleton() {
    if (heroHost) heroHost.innerHTML = '<div class="jiang_skeleton" style="height:180px"></div>';
    if (roomsHost) roomsHost.innerHTML = U.skeletonCards(3);
  }

  function renderEmpty(title, text) {
    if (heroHost) heroHost.innerHTML = `<div class="jiang_empty">${U.icon('user')}<b>${title}</b><span>${text}</span><a class="jiang_btn" href="index.html">回首页</a></div>`;
    if (roomsHost) roomsHost.innerHTML = '';
  }

  function renderHero(data) {
    const { anchor, stats } = data;
    document.title = `${anchor.name} 的主播主页 - 虎牙直播 | 蒋瑞龙 24001010210`;

    if (heroHost) {
      heroHost.innerHTML = `
        <div class="jiang_anchor-hero-card">
          <img class="jiang_anchor-hero-avatar" src="${U.escapeHtml(anchor.avatar)}" alt="${U.escapeHtml(anchor.name)}">
          <div class="jiang_anchor-hero-body">
            <h1>${U.escapeHtml(anchor.name)}<span class="jiang_badge jiang_badge--lv">Lv.${anchor.level}</span></h1>
            <p class="jiang_anchor-hero-intro">${U.escapeHtml(anchor.intro || '这位主播还没有填写简介')}</p>
            <div class="jiang_anchor-hero-stats">
              <span><b>${U.formatCount(anchor.fans)}</b>粉丝</span>
              <span><b>${stats.roomCount}</b>个直播间</span>
              <span><b>${stats.liveCount}</b>个在播</span>
              <span><b>${U.formatCount(stats.viewers)}</b>总人气</span>
              <span><b>第 ${stats.rank} 名</b>粉丝榜</span>
            </div>
            <div class="jiang_anchor-hero-actions">
              <a class="jiang_btn jiang_btn--primary" href="rank.html?type=anchors">看主播榜</a>
              <a class="jiang_btn" href="category.html">去逛全部直播</a>
            </div>
          </div>
        </div>`;
    }

    if (roomInfo) {
      roomInfo.textContent = `共 ${stats.roomCount} 个直播间，其中 ${stats.liveCount} 个正在开播`;
    }
  }

  function renderRooms(rooms) {
    if (!roomsHost) return;
    if (!rooms.length) {
      roomsHost.innerHTML = U.emptyState('这位主播暂时没有直播间');
      return;
    }
    roomsHost.innerHTML = rooms.map((room) => U.roomCard(room)).join('');
    U.revealOnScroll(roomsHost);
  }

  function load() {
    state.id = Number(U.qs('id')) || 0;
    if (!state.id) {
      renderEmpty('没有指定主播', '请从详情页的主播卡片或主播榜进入');
      return;
    }

    renderSkeleton();
    Api.anchor(state.id)
      .then((data) => {
        state.data = data;
        renderHero(data);
        renderRooms(data.rooms || []);
      })
      .catch((error) => {
        renderEmpty('没读到这位主播', error.message || '主播可能不存在，或者编号不对');
      });
  }

  window.JiangLayout.mount({ active: 'rank' });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', load);
  } else {
    load();
  }
})();
