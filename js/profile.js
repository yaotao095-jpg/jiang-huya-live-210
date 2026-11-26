/**
 * 文件名：js/profile.js
 * 作用：个人中心（我的）逻辑——资料卡、关注列表、资料修改、密码修改，未登录自动拦截
 * 项目：虎牙直播 PC 网站 · 高级网页设计I 大作业
 * 作者：蒋瑞龙    学号：24001010210    班级：24002
 * 日期：2026-11-26
 */

'use strict';

(function () {
  const U = window.JiangUtil;
  const Api = window.JiangApi;
  const Auth = window.JiangAuth;

  const AVATARS = Array.from({ length: 6 }, (_, index) => `img/avatar/u0${index + 1}.svg`);

  const state = { user: null, follows: [], tab: 'profile' };

  function renderCard(user, follows) {
    const host = U.$('#jiangProfileCard');
    if (!host) return;

    host.innerHTML = `
      <img class="jiang_profile-avatar" src="${U.escapeHtml(user.avatar)}" alt="${U.escapeHtml(user.nickname)}">
      <h2 class="jiang_profile-name">${U.escapeHtml(user.nickname)}</h2>
      <p class="jiang_profile-account">@${U.escapeHtml(user.username)}</p>
      <p class="jiang_profile-role">${user.role === 'admin' ? '管理员账号' : '普通用户'}</p>
      <div class="jiang_profile-stats">
        <div><strong>${follows.length}</strong><span>关注</span></div>
        <div><strong>${user.danmakuCount ?? 0}</strong><span>弹幕</span></div>
        <div><strong>${U.formatTime(user.createdAt, false, true)}</strong><span>加入</span></div>
      </div>
      ${user.role === 'admin' ? '<a class="jiang_btn jiang_btn--primary" href="admin/index.html">进入后台管理</a>' : ''}`;
  }

  function renderFollows(follows) {
    const host = U.$('#jiangFollowList');
    if (!host) return;

    if (!follows.length) {
      host.innerHTML = U.emptyState('还没有关注任何直播间，去首页逛逛吧');
      return;
    }

    host.innerHTML = follows
      .map(
        (room) => `
        <div class="jiang_follow-item" data-room="${room.id}">
          <a class="jiang_follow-cover" href="detail.html?id=${room.id}">
            <img src="${U.escapeHtml(room.cover)}" alt="${U.escapeHtml(room.title)}" loading="lazy">
          </a>
          <div class="jiang_follow-body">
            <a class="jiang_follow-title" href="detail.html?id=${room.id}">${U.escapeHtml(room.title)}</a>
            <p class="jiang_follow-meta">${U.escapeHtml(room.anchorName || '')} · ${U.escapeHtml(room.categoryName || '')}</p>
            <p class="jiang_follow-time">关注于 ${U.formatTime(room.followedAt)}</p>
          </div>
          <button class="jiang_btn jiang_btn--sm" type="button" data-unfollow="${room.id}">取消关注</button>
        </div>`,
      )
      .join('');

    U.$$('[data-unfollow]', host).forEach((button) => {
      button.addEventListener('click', async () => {
        try {
          await Api.toggleFollow(Number(button.dataset.unfollow));
          U.toast('已取消关注');
          await loadFollows(true);
        } catch (error) {
          U.toast(error.message || '操作失败', 'error');
        }
      });
    });
  }

  async function loadFollows(silent) {
    try {
      const list = await Api.follows();
      state.follows = list;
      renderCard(state.user, list);
      renderFollows(list);
      const badge = U.$('#jiangFollowCount');
      if (badge) badge.textContent = String(list.length);
    } catch (error) {
      if (!silent) U.toast(error.message || '关注列表加载失败', 'error');
    }
  }

  function switchTab(tab) {
    state.tab = tab;
    U.$$('[data-tab]').forEach((button) => button.classList.toggle('is-active', button.dataset.tab === tab));
    U.$$('[data-panel]').forEach((panel) => {
      const isActive = panel.dataset.panel === tab;
      panel.hidden = !isActive;
      panel.classList.toggle('is-active', isActive);
    });

    const titles = { profile: '账号资料', follows: '我的关注', security: '账号安全' };
    const title = U.$('#jiangPanelTitle');
    if (title) title.textContent = titles[tab] || '';
  }

  function bindTabs() {
    U.$$('[data-tab]').forEach((button) => {
      button.addEventListener('click', () => switchTab(button.dataset.tab));
    });
  }

  function bindProfileForm() {
    const form = U.$('#jiangProfileForm');
    if (!form || !state.user) return;

    U.$('#jiangProfileNickname').value = state.user.nickname || '';

    // 头像选择器
    const picker = U.$('#jiangAvatarPicker');
    if (picker) {
      picker.innerHTML = AVATARS.map(
        (src, index) => `
        <button type="button" class="jiang_avatar-option${state.user.avatar === src ? ' is-active' : ''}" data-avatar="${src}" aria-label="头像 ${index + 1}">
          <img src="${src}" alt="头像 ${index + 1}">
        </button>`,
      ).join('');

      U.$$('[data-avatar]', picker).forEach((button) => {
        button.addEventListener('click', () => {
          U.$$('[data-avatar]', picker).forEach((item) => item.classList.remove('is-active'));
          button.classList.add('is-active');
        });
      });
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault();

      const nickname = U.$('#jiangProfileNickname').value.trim();
      const avatar = U.$('.jiang_avatar-option.is-active')?.dataset.avatar || state.user.avatar;

      if (!nickname) {
        U.toast('昵称不能为空', 'error');
        return;
      }

      try {
        const updated = await Api.updateProfile({ nickname, avatar });
        state.user = { ...state.user, ...updated };
        Auth.saveUser(state.user);
        renderCard(state.user, state.follows);
        U.toast('资料已更新');
        window.JiangLayout.refreshUser?.();
      } catch (error) {
        U.toast(error.message || '保存失败', 'error');
      }
    });
  }

  function bindPasswordForm() {
    const form = U.$('#jiangPasswordForm');
    if (!form) return;

    form.addEventListener('submit', async (event) => {
      event.preventDefault();

      const oldPassword = U.$('#jiangOldPassword').value;
      const newPassword = U.$('#jiangNewPassword').value;
      const confirm = U.$('#jiangConfirmPassword').value;

      if (!oldPassword) return U.toast('请输入原密码', 'error');
      if (newPassword.length < 6) return U.toast('新密码至少 6 位', 'error');
      if (newPassword !== confirm) return U.toast('两次输入的新密码不一致', 'error');

      try {
        await Api.changePassword({ oldPassword, newPassword });
        form.reset();
        U.toast('密码修改成功，请重新登录');
        window.setTimeout(() => {
          Auth.clear();
          window.location.href = 'login.html';
        }, 900);
      } catch (error) {
        U.toast(error.message || '修改失败', 'error');
      }
    });

    U.$('#jiangLogoutBtn')?.addEventListener('click', () => {
      Auth.clear();
      U.toast('已退出登录');
      window.setTimeout(() => {
        window.location.href = 'index.html';
      }, 500);
    });
  }

  async function boot() {
    window.JiangLayout.mount({ active: 'user' });

    if (!Auth.isLogin()) {
      U.toast('请先登录后查看个人中心', 'error');
      window.setTimeout(() => Auth.requireLogin(), 900);
      return;
    }

    bindTabs();
    bindPasswordForm();

    // 用接口校验 token 是否仍然有效，并拿到最新用户信息
    try {
      state.user = await Api.me();
      Auth.saveUser(state.user);
    } catch (error) {
      Auth.clear();
      U.toast('登录状态已失效，请重新登录', 'error');
      window.setTimeout(() => Auth.requireLogin(), 900);
      return;
    }

    renderCard(state.user, []);
    bindProfileForm();
    await loadFollows(false);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
