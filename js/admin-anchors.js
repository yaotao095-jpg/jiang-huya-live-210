/**
 * 文件名：js/admin-anchors.js
 * 作用：后台主播管理——列表（搜索/分页）、新增、编辑、删除（名下有直播间时禁止删除）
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

  const AVATARS = Array.from({ length: 12 }, (_, index) => `img/avatar/a${String(index + 1).padStart(2, '0')}.svg`);

  const state = { keyword: '', page: 1, size: config.adminPageSize };

  function renderTable(data) {
    const host = U.$('#jiangAnchorTable');
    if (!host) return;

    if (!data.list.length) {
      host.innerHTML = U.emptyState('没有找到符合条件的主播');
      return;
    }

    host.innerHTML = `
      <div class="jiang_table-wrap">
        <table class="jiang_table jiang_table--admin">
          <thead>
            <tr>
              <th>主播</th>
              <th style="width:90px">等级</th>
              <th style="width:110px">粉丝数</th>
              <th style="width:110px">直播间</th>
              <th>简介</th>
              <th style="width:150px">操作</th>
            </tr>
          </thead>
          <tbody>
            ${data.list
              .map(
                (anchor) => `<tr>
                  <td>
                    <div class="jiang_cell-room">
                      <img class="is-round" src="../${U.escapeHtml(anchor.avatar)}" alt="${U.escapeHtml(anchor.name)}" loading="lazy">
                      <div>
                        <strong>${U.escapeHtml(anchor.name)}</strong>
                        <em>${U.formatTime(anchor.createdAt, false, true)} 入驻</em>
                      </div>
                    </div>
                  </td>
                  <td><span class="jiang_badge">Lv.${anchor.level}</span></td>
                  <td class="jiang_cell-strong">${U.formatCount(anchor.fans)}</td>
                  <td>${anchor.roomCount} 间</td>
                  <td class="jiang_cell-ellipsis" title="${U.escapeHtml(anchor.intro || '')}">${U.escapeHtml(anchor.intro || '—')}</td>
                  <td>
                    <button class="jiang_link-btn" data-edit="${anchor.id}" type="button">${U.icon('edit')} 编辑</button>
                    <button class="jiang_link-btn is-danger" data-delete="${anchor.id}" type="button">${U.icon('trash')} 删除</button>
                  </td>
                </tr>`,
              )
              .join('')}
          </tbody>
        </table>
      </div>`;

    U.$$('[data-edit]', host).forEach((button) => {
      button.addEventListener('click', () => {
        openForm(data.list.find((item) => item.id === Number(button.dataset.edit)));
      });
    });
    U.$$('[data-delete]', host).forEach((button) => {
      button.addEventListener('click', () => removeAnchor(Number(button.dataset.delete)));
    });
  }

  function renderPager(data) {
    const host = U.$('#jiangAnchorPager');
    if (!host) return;

    host.innerHTML = U.pager({ page: data.page, totalPages: data.totalPages, total: data.total });
    U.$$('[data-page]', host).forEach((button) => {
      button.addEventListener('click', () => {
        state.page = Number(button.dataset.page);
        load();
      });
    });

    const info = U.$('#jiangAnchorTotal');
    if (info) info.textContent = `共 ${data.total} 位主播`;
  }

  async function load() {
    const host = U.$('#jiangAnchorTable');
    if (host) host.innerHTML = '<div class="jiang_admin-loading">数据加载中…</div>';

    try {
      const data = await Api.adminList('anchors', { keyword: state.keyword, page: state.page, size: state.size });
      renderTable(data);
      renderPager(data);
    } catch (error) {
      if (host) host.innerHTML = U.emptyState(error.message || '加载失败');
    }
  }

  function openForm(anchor) {
    const isEdit = Boolean(anchor);

    Admin.openModal({
      title: isEdit ? `编辑主播：${anchor.name}` : '新增主播',
      width: 640,
      body: `
        <div class="jiang_form-grid">
          <label class="jiang_field">
            <span>主播昵称 <i>*</i></span>
            <input class="jiang_input" name="name" value="${U.escapeHtml(anchor?.name || '')}" placeholder="例如：悲喜" required>
          </label>
          <label class="jiang_field">
            <span>主播等级</span>
            <input class="jiang_input" name="level" type="number" min="1" max="99" value="${anchor?.level ?? 10}">
          </label>
          <label class="jiang_field">
            <span>粉丝数</span>
            <input class="jiang_input" name="fans" type="number" min="0" value="${anchor?.fans ?? 0}">
          </label>
          <label class="jiang_field">
            <span>头像</span>
            <select class="jiang_select" name="avatar">
              ${AVATARS.map(
                (src) => `<option value="${src}" ${anchor?.avatar === src ? 'selected' : ''}>${src}</option>`,
              ).join('')}
            </select>
          </label>
        </div>
        <label class="jiang_field">
          <span>主播简介</span>
          <textarea class="jiang_textarea" name="intro" rows="3" placeholder="擅长什么、直播时间等">${U.escapeHtml(anchor?.intro || '')}</textarea>
        </label>
        <p class="jiang_error-text" data-form-error></p>`,
      submitText: isEdit ? '保存修改' : '创建主播',
      onSubmit: async (values) => {
        const payload = {
          name: values.name.trim(),
          level: Number(values.level || 1),
          fans: Number(values.fans || 0),
          avatar: values.avatar,
          intro: values.intro.trim(),
        };
        if (!payload.name) throw new Error('请填写主播昵称');

        if (isEdit) {
          await Api.adminUpdate('anchors', anchor.id, payload);
          U.toast('主播信息已更新');
        } else {
          await Api.adminCreate('anchors', payload);
          U.toast('主播已创建');
        }
        load();
        return true;
      },
    });
  }

  async function removeAnchor(id) {
    const confirmed = await Admin.confirmDialog('删除主播', '若该主播名下还有直播间，系统会先提示你处理直播间，确定继续吗？');
    if (!confirmed) return;

    try {
      await Api.adminDelete('anchors', id);
      U.toast('主播已删除');
      if (state.page > 1) state.page -= 1;
      load();
    } catch (error) {
      U.toast(error.message || '删除失败', 'error');
    }
  }

  function bindSearch() {
    const form = U.$('#jiangAnchorSearch');
    const input = U.$('#jiangAnchorKeyword');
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
    if (!Admin.mount('anchors')) return;
    bindSearch();
    U.$('#jiangAnchorAdd')?.addEventListener('click', () => openForm(null));
    load();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
