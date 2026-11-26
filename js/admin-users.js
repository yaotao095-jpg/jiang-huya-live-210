/**
 * 文件名：js/admin-users.js
 * 作用：后台用户管理——列表（搜索/分页）、新增、编辑（含重置密码与角色）、删除
 * 项目：虎牙直播 PC 网站 · 高级网页设计I 大作业
 * 作者：蒋瑞龙    学号：24001010210    班级：24002
 * 日期：2026-11-26
 */

'use strict';

(function () {
  const U = window.JiangUtil;
  const Api = window.JiangApi;
  const Admin = window.JiangAdmin;
  const config = window.JIANG_CONFIG;

  const state = { keyword: '', page: 1, size: config.adminPageSize };

  function roleBadge(role) {
    return role === 'admin'
      ? '<span class="jiang_badge jiang_badge--admin">管理员</span>'
      : '<span class="jiang_badge">普通用户</span>';
  }

  function statusBadge(status) {
    return Number(status) === 1
      ? '<span class="jiang_badge jiang_badge--live">正常</span>'
      : '<span class="jiang_badge">已禁用</span>';
  }

  function renderTable(data) {
    const host = U.$('#jiangUserTable');
    if (!host) return;

    if (!data.list.length) {
      host.innerHTML = U.emptyState('没有找到符合条件的用户');
      return;
    }

    host.innerHTML = `
      <div class="jiang_table-wrap">
        <table class="jiang_table jiang_table--admin">
          <thead>
            <tr>
              <th>用户</th>
              <th style="width:140px">账号</th>
              <th style="width:110px">角色</th>
              <th style="width:100px">状态</th>
              <th style="width:100px">关注数</th>
              <th style="width:150px">注册时间</th>
              <th style="width:150px">操作</th>
            </tr>
          </thead>
          <tbody>
            ${data.list
              .map(
                (user) => `<tr>
                  <td>
                    <div class="jiang_cell-room">
                      <img class="is-round" src="../${U.escapeHtml(user.avatar)}" alt="${U.escapeHtml(user.nickname)}" loading="lazy">
                      <div><strong>${U.escapeHtml(user.nickname)}</strong><em>ID ${user.id}</em></div>
                    </div>
                  </td>
                  <td class="jiang_cell-muted">${U.escapeHtml(user.username)}</td>
                  <td>${roleBadge(user.role)}</td>
                  <td>${statusBadge(user.status)}</td>
                  <td>${user.followCount}</td>
                  <td class="jiang_cell-muted">${U.formatTime(user.createdAt)}</td>
                  <td>
                    <button class="jiang_link-btn" data-edit="${user.id}" type="button">${U.icon('edit')} 编辑</button>
                    <button class="jiang_link-btn is-danger" data-delete="${user.id}" type="button">${U.icon('trash')} 删除</button>
                  </td>
                </tr>`,
              )
              .join('')}
          </tbody>
        </table>
      </div>`;

    U.$$('[data-edit]', host).forEach((button) => {
      button.addEventListener('click', () => openForm(data.list.find((item) => item.id === Number(button.dataset.edit))));
    });
    U.$$('[data-delete]', host).forEach((button) => {
      button.addEventListener('click', () => removeUser(Number(button.dataset.delete)));
    });
  }

  function renderPager(data) {
    const host = U.$('#jiangUserPager');
    if (!host) return;

    host.innerHTML = U.pager({ page: data.page, totalPages: data.totalPages, total: data.total });
    U.$$('[data-page]', host).forEach((button) => {
      button.addEventListener('click', () => {
        state.page = Number(button.dataset.page);
        load();
      });
    });

    const info = U.$('#jiangUserTotal');
    if (info) info.textContent = `共 ${data.total} 个用户`;
  }

  async function load() {
    const host = U.$('#jiangUserTable');
    if (host) host.innerHTML = '<div class="jiang_admin-loading">数据加载中…</div>';

    try {
      const data = await Api.adminList('users', { keyword: state.keyword, page: state.page, size: state.size });
      renderTable(data);
      renderPager(data);
    } catch (error) {
      if (host) host.innerHTML = U.emptyState(error.message || '加载失败');
    }
  }

  function openForm(user) {
    const isEdit = Boolean(user);
    const builtin = user?.username === 'admin';

    Admin.openModal({
      title: isEdit ? `编辑用户：${user.username}` : '新增用户',
      width: 620,
      body: `
        <div class="jiang_form-grid">
          <label class="jiang_field">
            <span>账号 <i>*</i></span>
            <input class="jiang_input" name="username" value="${U.escapeHtml(user?.username || '')}" ${isEdit ? 'disabled' : 'required'} placeholder="3-20 位字母数字下划线">
          </label>
          <label class="jiang_field">
            <span>昵称 <i>*</i></span>
            <input class="jiang_input" name="nickname" value="${U.escapeHtml(user?.nickname || '')}" required>
          </label>
          <label class="jiang_field">
            <span>${isEdit ? '重置密码（留空不改）' : '密码'} ${isEdit ? '' : '<i>*</i>'}</span>
            <input class="jiang_input" name="password" type="password" ${isEdit ? '' : 'required'} minlength="6" placeholder="至少 6 位">
          </label>
          <label class="jiang_field">
            <span>角色</span>
            <select class="jiang_select" name="role" ${builtin ? 'disabled' : ''}>
              <option value="user" ${user?.role === 'user' || !user ? 'selected' : ''}>普通用户</option>
              <option value="admin" ${user?.role === 'admin' ? 'selected' : ''}>管理员</option>
            </select>
          </label>
          <label class="jiang_field">
            <span>账号状态</span>
            <select class="jiang_select" name="status" ${builtin ? 'disabled' : ''}>
              <option value="1" ${Number(user?.status ?? 1) === 1 ? 'selected' : ''}>正常</option>
              <option value="0" ${Number(user?.status) === 0 ? 'selected' : ''}>禁用</option>
            </select>
          </label>
        </div>
        ${builtin ? '<p class="jiang_admin-tip">内置管理员账号的角色与状态不允许修改。</p>' : ''}
        <p class="jiang_error-text" data-form-error></p>`,
      submitText: isEdit ? '保存修改' : '创建用户',
      onSubmit: async (values) => {
        if (isEdit) {
          const payload = {
            nickname: values.nickname.trim(),
            role: builtin ? user.role : values.role,
            status: builtin ? Number(user.status) : Number(values.status),
          };
          if (values.password) payload.password = values.password;
          await Api.adminUpdate('users', user.id, payload);
          U.toast('用户信息已更新');
        } else {
          if (!/^[A-Za-z0-9_]{3,20}$/.test(values.username.trim())) throw new Error('账号需为 3-20 位字母、数字或下划线');
          if (String(values.password).length < 6) throw new Error('密码至少 6 位');
          await Api.adminCreate('users', {
            username: values.username.trim(),
            nickname: values.nickname.trim(),
            password: values.password,
            role: values.role,
            status: Number(values.status),
          });
          U.toast('用户已创建');
        }
        load();
        return true;
      },
    });
  }

  async function removeUser(id) {
    const confirmed = await Admin.confirmDialog('删除用户', '删除后该用户的关注与弹幕记录会一并清除，确定继续吗？');
    if (!confirmed) return;

    try {
      await Api.adminDelete('users', id);
      U.toast('用户已删除');
      if (state.page > 1) state.page -= 1;
      load();
    } catch (error) {
      U.toast(error.message || '删除失败', 'error');
    }
  }

  function bindSearch() {
    const form = U.$('#jiangUserSearch');
    const input = U.$('#jiangUserKeyword');
    if (!form || !input) return;

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      state.keyword = input.value.trim();
      state.page = 1;
      load();
    });

    input.addEventListener(
      'input',
      U.debounce(() => {
        if (!input.value.trim()) {
          state.keyword = '';
          state.page = 1;
          load();
        }
      }, 420),
    );
  }

  function boot() {
    if (!Admin.mount('users')) return;
    bindSearch();
    U.$('#jiangUserAdd')?.addEventListener('click', () => openForm(null));
    load();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
