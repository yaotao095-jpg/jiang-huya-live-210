/**
 * 文件名：js/detail.js
 * 作用：直播间详情页逻辑——按 URL 中 id 加载数据、播放器与飘屏弹幕、节目单、关注、弹幕区、推荐位
 * 项目：虎牙直播 PC 网站 · 高级网页设计I 大作业
 * 作者：蒋瑞龙    学号：24001010210    班级：24002
 * 日期：2026-11-26
 */

'use strict';

(function () {
  const U = window.JiangUtil;
  const Api = window.JiangApi;
  const Auth = window.JiangAuth;
  const config = window.JIANG_CONFIG;

  const state = {
    id: Number(U.qs('id', '0')) || 0,
    room: null,
    playing: true,
    danmakuTimer: null,
    pollTimer: null,
  };

  /** 弹幕文字池：没有真实视频时用来营造直播间氛围 */
  const DANMAKU_POOL = [
    '主播这波操作太秀了',
    '666666',
    '蹲一个连招教学',
    '前面的兄弟让让',
    '刚进来，主播在打什么局',
    '这波不该上吧',
    '虎牙的弹幕速度就是快',
    '已关注，明天还来',
    '声音有点小，能调大吗',
    '这波赢了请客',
    '哈哈哈哈笑死',
    '主播心态真好',
  ];

  const COLORS = ['#ffffff', '#ffd166', '#7ee787', '#ff9ecd', '#8ab4ff'];

  // ==================== 1. 加载数据 ====================
  async function loadRoom() {
    const host = U.$('#jiangDetail');
    if (!host) return;

    if (!state.id) {
      host.innerHTML = U.emptyState('缺少直播间 id，请从首页或列表页进入');
      return;
    }

    try {
      const room = await Api.room(state.id);
      state.room = room;
      renderAll(room);
      startPolling();
    } catch (error) {
      host.innerHTML = U.emptyState(error.message || '直播间不存在或已下播');
      const pager = U.$('#jiangRecommend');
      if (pager) pager.innerHTML = '';
    }
  }

  function renderAll(room) {
    document.title = `${room.title} - 虎牙直播 | ${config.author} ${config.studentNo}`;

    // 面包屑
    const crumb = U.$('#jiangCrumb');
    if (crumb) {
      crumb.innerHTML = `
        <a href="index.html">首页</a><span>/</span>
        <a href="category.html?category=${encodeURIComponent(room.categorySlug || 'all')}">${U.escapeHtml(room.categoryName || '全部直播')}</a><span>/</span>
        <em>${U.escapeHtml(room.title)}</em>`;
    }

    renderPlayer(room);
    renderInfo(room);
    renderAnchor(room);
    renderSchedule(room);
    renderDanmaku(room.danmaku || []);
    renderRecommend(room.recommend || []);
  }

  // ==================== 2. 播放器 + 飘屏弹幕 ====================
  function renderPlayer(room) {
    const player = U.$('#jiangPlayer');
    if (!player) return;

    player.innerHTML = `
      <img class="jiang_player-poster" src="${U.escapeHtml(room.cover)}" alt="${U.escapeHtml(room.title)}">
      <div class="jiang_player-overlay">
        <span class="jiang_player-status">${room.status === 'live' ? '● 直播中' : '○ 已下播'}</span>
        <span class="jiang_player-viewers">${U.formatCount(room.viewers)} 人在看</span>
      </div>
      <div class="jiang_danmaku-layer" id="jiangDanmakuLayer"></div>
      <button class="jiang_player-play" id="jiangPlayBtn" type="button" aria-label="播放/暂停">
        ${U.icon('pause')}
      </button>
      <div class="jiang_player-bar">
        <button class="jiang_player-time" id="jiangPlayTime" type="button">00:00 / 直播中</button>
        <div class="jiang_progress"><span class="jiang_progress-inner" id="jiangProgress"></span></div>
        <button class="jiang_player-time" id="jiangFullBtn" type="button">${U.icon('tv')} 全屏</button>
      </div>`;

    const playBtn = U.$('#jiangPlayBtn');
    const progress = U.$('#jiangProgress');
    const timeLabel = U.$('#jiangPlayTime');

    let seconds = 0;
    window.setInterval(() => {
      if (!state.playing) return;
      seconds += 1;
      const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
      const ss = String(seconds % 60).padStart(2, '0');
      if (timeLabel) timeLabel.textContent = `${mm}:${ss} / 直播中`;
      if (progress) progress.style.width = `${Math.min(100, (seconds / 600) * 100)}%`;
    }, 1000);

    playBtn?.addEventListener('click', () => {
      state.playing = !state.playing;
      playBtn.innerHTML = U.icon(state.playing ? 'pause' : 'play');
      player.classList.toggle('is-paused', !state.playing);
      U.toast(state.playing ? '已继续播放' : '已暂停（弹幕同步暂停）');
    });

    U.$('#jiangFullBtn')?.addEventListener('click', () => {
      if (player.requestFullscreen) {
        player.requestFullscreen().catch(() => U.toast('当前浏览器不允许全屏', 'error'));
      } else {
        U.toast('当前浏览器不支持全屏播放', 'error');
      }
    });

    startDanmaku();
  }

  /** 飘屏弹幕：定时从弹幕池随机取文字，从右往左飘过播放器 */
  function startDanmaku() {
    const layer = U.$('#jiangDanmakuLayer');
    if (!layer) return;
    if (state.danmakuTimer) window.clearInterval(state.danmakuTimer);

    // 【答辩·T07】弹幕用「每 10 秒问一次」，没用 WebSocket
    // 这段做了什么：直播间详情页的弹幕效果：每 10 秒生成一条新弹幕，随机高度飘过画面，最多同时 14 条，离开页面就停。
    // 一句话：详情页每 10 秒拉一次最新弹幕，追加到底部，页面上也标了「每 10 秒自动刷新」。
    // 再说：代价是最多晚 10 秒看到；换来不用管握手、心跳、断线重连，一个人的作业这样更划算。
    // 再说：离开页面要停掉定时器，不然它会一直跑。
    state.danmakuTimer = window.setInterval(() => {
      if (!state.playing) return;
      if (layer.childElementCount > 14) return;

      const item = document.createElement('span');
      item.className = 'jiang_danmaku-item';
      item.textContent = DANMAKU_POOL[Math.floor(Math.random() * DANMAKU_POOL.length)];
      item.style.top = `${6 + Math.random() * 72}%`;
      item.style.color = COLORS[Math.floor(Math.random() * COLORS.length)];
      item.style.animationDuration = `${6 + Math.random() * 4}s`;
      layer.appendChild(item);
      item.addEventListener('animationend', () => item.remove());

      // 兜底：动画事件不触发时也要清理，避免节点堆积
      window.setTimeout(() => item.remove(), 12000);
    }, 1100);
  }

  // ==================== 3. 房间信息 ====================
  function renderInfo(room) {
    const info = U.$('#jiangRoomInfo');
    if (!info) return;

    const tags = (room.tags || []).map((tag) => `<span class="jiang_tag">${U.escapeHtml(tag)}</span>`).join('');

    info.innerHTML = `
      <div class="jiang_room-info-head">
        <h1 class="jiang_room-info-title">${U.escapeHtml(room.title)}</h1>
        <span class="jiang_room-no">房间号 ${U.escapeHtml(room.roomNo)}</span>
      </div>
      <div class="jiang_room-info-tags">
        <span class="jiang_live${room.status === 'live' ? '' : ' is-offline'}">${room.status === 'live' ? '直播中' : '已下播'}</span>
        <span class="jiang_tag jiang_tag--ghost">${U.escapeHtml(room.categoryName || '')}</span>
        ${tags}
      </div>
      <div class="jiang_room-info-actions">
        <button class="jiang_btn ${room.followed ? 'jiang_btn--ghost' : 'jiang_btn--primary'}" id="jiangFollowBtn" type="button">
          ${U.icon('heart')}${room.followed ? '已关注' : '关注主播'}
        </button>
        <button class="jiang_btn" id="jiangShareBtn" type="button">${U.icon('send')} 分享</button>
        <span class="jiang_room-info-hint">关注后可在此页顶部快速进入</span>
      </div>
      <div class="jiang_room-info-stats">
        <div class="jiang_room-info-stat"><strong data-count="${room.viewers}">${U.formatCount(room.viewers)}</strong><span>当前人气</span></div>
        <div class="jiang_room-info-stat"><strong data-count="${room.likes}">${U.formatCount(room.likes)}</strong><span>点赞数</span></div>
        <div class="jiang_room-info-stat"><strong>${U.formatTime(room.startedAt)}</strong><span>开播时间</span></div>
      </div>
      <p class="jiang_room-info-desc">${U.escapeHtml(room.description || '主播还没有填写直播间简介。')}</p>`;

    U.$$('[data-count]', info).forEach((node) => U.countUp(node, Number(node.dataset.count)));

    U.$('#jiangFollowBtn')?.addEventListener('click', async () => {
      if (!Auth.isLogin()) {
        U.toast('请先登录后再关注主播', 'error');
        window.setTimeout(() => Auth.requireLogin(), 800);
        return;
      }
      try {
        const data = await Api.toggleFollow(room.id);
        const button = U.$('#jiangFollowBtn');
        button.classList.toggle('jiang_btn--primary', !data.followed);
        button.classList.toggle('jiang_btn--ghost', data.followed);
        button.innerHTML = `${U.icon('heart')}${data.followed ? '已关注' : '关注主播'}`;
        U.toast(data.followed ? '关注成功，开播会提醒你' : '已取消关注');
      } catch (error) {
        U.toast(error.message || '操作失败', 'error');
      }
    });

    U.$('#jiangShareBtn')?.addEventListener('click', async () => {
      const url = window.location.href;
      try {
        await navigator.clipboard.writeText(url);
        U.toast('直播间地址已复制到剪贴板');
      } catch (error) {
        U.toast(url, 'error');
      }
    });
  }

  // ==================== 4. 主播卡 ====================
  function renderAnchor(room) {
    const host = U.$('#jiangAnchorCard');
    const anchor = room.anchor;
    if (!host || !anchor) return;

    host.innerHTML = `
      <img class="jiang_anchor-avatar" src="${U.escapeHtml(anchor.avatar)}" alt="${U.escapeHtml(anchor.name)}">
      <div class="jiang_anchor-body">
        <h3 class="jiang_anchor-name">${U.escapeHtml(anchor.name)}<span class="jiang_badge">Lv.${anchor.level}</span></h3>
        <p class="jiang_anchor-intro">${U.escapeHtml(anchor.intro || '这位主播很神秘，什么也没留下。')}</p>
        <div class="jiang_anchor-stats">
          <span>${U.formatCount(anchor.fans)} 粉丝</span>
          <span>${U.formatCount(room.viewers)} 人气</span>
          <a class="jiang_anchor-more" href="anchor.html?id=${anchor.id}">进主播主页 ›</a>
        </div>
      </div>`;
  }

  // ==================== 5. 节目单 ====================
  function renderSchedule(room) {
    const host = U.$('#jiangSchedule');
    if (!host) return;

    const list = room.schedules || [];
    if (!list.length) {
      host.innerHTML = U.emptyState('主播暂未安排节目单');
      return;
    }

    host.innerHTML = list
      .map(
        (item) => `
        <li class="jiang_schedule-item${item.status === 'live' ? ' is-live' : ''}">
          <span class="jiang_schedule-time">${U.formatTime(item.startTime, true)}</span>
          <span class="jiang_schedule-title">${U.escapeHtml(item.title)}</span>
          <span class="jiang_schedule-status">${item.status === 'live' ? '进行中' : item.status === 'finished' ? '已结束' : '预告'}</span>
        </li>`,
      )
      .join('');
  }

  // ==================== 6. 弹幕 / 聊天面板 ====================
  function renderDanmaku(list) {
    const host = U.$('#jiangChatList');
    if (!host) return;

    if (!list.length) {
      host.innerHTML = '<p class="jiang_chat-empty">还没有人说话，来抢个沙发～</p>';
      return;
    }

    const atBottom = host.scrollTop + host.clientHeight >= host.scrollHeight - 30;

    host.innerHTML = list
      .map(
        (item) => `
        <div class="jiang_chat-msg">
          <span class="jiang_chat-name" style="color:${item.color || '#ff6a00'}">${U.escapeHtml(item.nickname)}</span>
          <span class="jiang_chat-text">${U.escapeHtml(item.content)}</span>
          <span class="jiang_chat-time">${U.formatTime(item.createdAt, true)}</span>
        </div>`,
      )
      .join('');

    if (atBottom) host.scrollTop = host.scrollHeight;
  }

  function bindChat() {
    const form = U.$('#jiangChatForm');
    const input = U.$('#jiangChatInput');
    if (!form || !input) return;

    form.addEventListener('submit', async (event) => {
      event.preventDefault();

      if (!Auth.isLogin()) {
        U.toast('登录后才能发送弹幕', 'error');
        window.setTimeout(() => Auth.requireLogin(), 800);
        return;
      }

      const content = input.value.trim();
      if (!content) {
        U.toast('弹幕内容不能为空');
        input.focus();
        return;
      }
      if (content.length > 60) {
        U.toast('弹幕最多 60 个字', 'error');
        return;
      }

      try {
        const item = await Api.sendDanmaku(state.id, content);
        input.value = '';
        const host = U.$('#jiangChatList');
        if (host) {
          host.insertAdjacentHTML(
            'beforeend',
            `<div class="jiang_chat-msg is-self">
              <span class="jiang_chat-name" style="color:${item.color || '#ff6a00'}">${U.escapeHtml(item.nickname)}</span>
              <span class="jiang_chat-text">${U.escapeHtml(item.content)}</span>
              <span class="jiang_chat-time">刚刚</span>
            </div>`,
          );
          host.scrollTop = host.scrollHeight;
        }
        U.toast('弹幕已发送');
      } catch (error) {
        U.toast(error.message || '发送失败', 'error');
      }
    });
  }

  /** 轮询最新弹幕，模拟直播间的实时滚动 */
  function startPolling() {
    if (state.pollTimer) window.clearInterval(state.pollTimer);
    state.pollTimer = window.setInterval(async () => {
      if (document.hidden || !state.id) return;
      try {
        const list = await Api.danmaku(state.id);
        renderDanmaku(list);
      } catch (error) {
        // 轮询失败静默处理，不打扰用户
      }
    }, 10000);
  }

  // ==================== 7. 推荐位 ====================
  function renderRecommend(list) {
    const host = U.$('#jiangRecommend');
    if (!host) return;

    host.innerHTML = list.length
      ? `<div class="jiang_recommend-grid">${list.map((room) => U.roomCard(room)).join('')}</div>`
      : U.emptyState('暂时没有同类推荐');

    U.revealOnScroll(host);
  }

  // ==================== 8. 启动 ====================
  function boot() {
    window.JiangLayout.mount({ active: 'category' });
    bindChat();
    loadRoom();

    window.addEventListener('beforeunload', () => {
      if (state.danmakuTimer) window.clearInterval(state.danmakuTimer);
      if (state.pollTimer) window.clearInterval(state.pollTimer);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
