/**
 * 文件名：js/admin-rooms.js
 * 作用：后台直播间管理——列表（搜索/分页）、新增、编辑、删除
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

  const state = { keyword: '', page: 1, size: config.adminPageSize, options: { categories: [], anchors: [] } };

  async function loadOptions() {
    const [categories, anchors] = await Promise.all([
      Api.categories(),
      Api.adminList('anchors', { page: 1, size: 100 }),
    ]);

    // 直播间只能挂到二级分类上
    state.options.categories = categories.flatMap((group) =>
      group.children.map((child) => ({ id: child.id, name: `${group.name} / ${child.name}` })),
    );
    state.options.anchors = anchors.list;
  }

  function statusTag(status) {
    return status === 'live'
      ? '<span class="jiang_badge jiang_badge--live">直播中</span>'
      : '<span class="jiang_badge">已下播</span>';
  }

  function renderTable(data) {
    const host = U.$('#jiangRoomTable');
    if (!host) return;

    if (!data.list.length) {
      host.innerHTML = U.emptyState('没有找到符合条件的直播间');
      return;
    }

    host.innerHTML = `
      <div class="jiang_table-wrap">
        <table class="jiang_table jiang_table--admin">
          <thead>
            <tr>
              <th>直播间</th>
              <th style="width:110px">房间号</th>
              <th style="width:130px">分类</th>
              <th style="width:110px">主播</th>
              <th style="width:100px">人气</th>
              <th style="width:100px">状态</th>
              <th style="width:150px">操作</th>
            </tr>
          </thead>
          <tbody>
            ${data.list
              .map(
                (room) => `<tr>
                  <td>
                    <div class="jiang_cell-room">
                      <img src="../${U.escapeHtml(room.cover)}" alt="${U.escapeHtml(room.title)}" loading="lazy">
                      <div>
                        <strong>${U.escapeHtml(room.title)}</strong>
                        <em>${U.formatTime(room.startedAt)} 开播</em>
                      </div>
                    </div>
                  </td>
                  <td class="jiang_cell-muted">${U.escapeHtml(room.roomNo)}</td>
                  <td><span class="jiang_tag jiang_tag--ghost">${U.escapeHtml(room.categoryName)}</span></td>
                  <td>${U.escapeHtml(room.anchorName)}</td>
                  <td class="jiang_cell-strong">${U.formatCount(room.viewers)}</td>
                  <td>${statusTag(room.status)}</td>
                  <td>
                    <button class="jiang_link-btn" data-edit="${room.id}" type="button">${U.icon('edit')} 编辑</button>
                    <button class="jiang_link-btn is-danger" data-delete="${room.id}" type="button">${U.icon('trash')} 删除</button>
                  </td>
                </tr>`,
              )
              .join('')}
          </tbody>
        </table>
      </div>`;

    U.$$('[data-edit]', host).forEach((button) => {
      button.addEventListener('click', () => {
        const room = data.list.find((item) => item.id === Number(button.dataset.edit));
        openForm(room);
      });
    });

    U.$$('[data-delete]', host).forEach((button) => {
      button.addEventListener('click', () => removeRoom(Number(button.dataset.delete)));
    });
  }

  function renderPager(data) {
    const host = U.$('#jiangRoomPager');
    if (!host) return;

    host.innerHTML = U.pager({ page: data.page, totalPages: data.totalPages, total: data.total });
    U.$$('[data-page]', host).forEach((button) => {
      button.addEventListener('click', () => {
        state.page = Number(button.dataset.page);
        load();
      });
    });

    const info = U.$('#jiangRoomTotal');
    if (info) info.textContent = `共 ${data.total} 个直播间`;
  }

  async function load() {
    const host = U.$('#jiangRoomTable');
    if (host) host.innerHTML = '<div class="jiang_admin-loading">数据加载中…</div>';

    try {
      const data = await Api.adminList('rooms', { keyword: state.keyword, page: state.page, size: state.size });
      renderTable(data);
      renderPager(data);
    } catch (error) {
      if (host) host.innerHTML = U.emptyState(error.message || '加载失败');
    }
  }

  function formHtml(room) {
    return `
      <div class="jiang_form-grid">
        <label class="jiang_field">
          <span>直播间标题 <i>*</i></span>
          <input class="jiang_input" name="title" value="${U.escapeHtml(room?.title || '')}" placeholder="例如：【悲喜】S 赛精彩赛事解说" required>
        </label>
        <label class="jiang_field">
          <span>房间号 <i>*</i></span>
          <input class="jiang_input" name="roomNo" value="${U.escapeHtml(room?.roomNo || '')}" placeholder="6 位数字" ${room ? '' : 'required'}>
        </label>
        <label class="jiang_field">
          <span>所属分类 <i>*</i></span>
          <select class="jiang_select" name="categoryId" required>
            ${state.options.categories
              .map(
                (item) =>
                  `<option value="${item.id}" ${room?.categoryId === item.id ? 'selected' : ''}>${U.escapeHtml(item.name)}</option>`,
              )
              .join('')}
          </select>
        </label>
        <label class="jiang_field">
          <span>主播 <i>*</i></span>
          <select class="jiang_select" name="anchorId" required>
            ${state.options.anchors
              .map(
                (item) =>
                  `<option value="${item.id}" ${room?.anchorId === item.id ? 'selected' : ''}>${U.escapeHtml(item.name)}</option>`,
              )
              .join('')}
          </select>
        </label>
        <label class="jiang_field">
          <span>封面图路径</span>
          <input class="jiang_input" name="cover" value="${U.escapeHtml(room?.cover || 'img/cover/cover-05.svg')}" placeholder="img/cover/cover-05.svg">
        </label>
        <label class="jiang_field">
          <span>直播状态</span>
          <select class="jiang_select" name="status">
            <option value="live" ${room?.status !== 'offline' ? 'selected' : ''}>直播中</option>
            <option value="offline" ${room?.status === 'offline' ? 'selected' : ''}>已下播</option>
          </select>
        </label>
        <label class="jiang_field">
          <span>当前人气</span>
          <input class="jiang_input" name="viewers" type="number" min="0" value="${room?.viewers ?? 0}">
        </label>
        <label class="jiang_field">
          <span>点赞数</span>
          <input class="jiang_input" name="likes" type="number" min="0" value="${room?.likes ?? 0}">
        </label>
      </div>
      <label class="jiang_field">
        <span>标签（英文逗号分隔）</span>
        <input class="jiang_input" name="tags" value="${U.escapeHtml(Array.isArray(room?.tags) ? room.tags.join(',') : room?.tags || '')}" placeholder="赛事,解说,英雄联盟">
      </label>
      <label class="jiang_field">
        <span>直播间简介</span>
        <textarea class="jiang_textarea" name="description" rows="3" placeholder="简单描述直播内容">${U.escapeHtml(room?.description || '')}</textarea>
      </label>
      <p class="jiang_error-text" data-form-error></p>`;
  }

  function openForm(room) {
    const isEdit = Boolean(room);

    Admin.openModal({
      title: isEdit ? `编辑直播间 #${room.roomNo}` : '新增直播间',
      width: 720,
      body: formHtml(room),
      submitText: isEdit ? '保存修改' : '创建直播间',
      onSubmit: async (values) => {
        const payload = {
          title: values.title.trim(),
          roomNo: values.roomNo.trim(),
          categoryId: Number(values.categoryId),
          anchorId: Number(values.anchorId),
          cover: values.cover.trim(),
          status: values.status,
          viewers: Number(values.viewers || 0),
          likes: Number(values.likes || 0),
          tags: values.tags.trim(),
          description: values.description.trim(),
        };

        if (!payload.title) throw new Error('请填写直播间标题');
        if (!isEdit && !/^\d{4,8}$/.test(payload.roomNo)) throw new Error('房间号需为 4-8 位数字');

        if (isEdit) {
          await Api.adminUpdate('rooms', room.id, payload);
          U.toast('直播间已更新');
        } else {
          await Api.adminCreate('rooms', payload);
          U.toast('直播间已创建');
        }
        load();
        return true;
      },
    });
  }

  async function removeRoom(id) {
    const confirmed = await Admin.confirmDialog('删除直播间', '删除后该直播间的节目单、弹幕与关注记录会一并清除，确定继续吗？');
    if (!confirmed) return;

    try {
      await Api.adminDelete('rooms', id);
      U.toast('直播间已删除');
      if (state.page > 1) state.page -= 1;
      load();
    } catch (error) {
      U.toast(error.message || '删除失败', 'error');
    }
  }

  function bindSearch() {
    const form = U.$('#jiangRoomSearch');
    const input = U.$('#jiangRoomKeyword');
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

  async function boot() {
    if (!Admin.mount('rooms')) return;

    bindSearch();

    U.$('#jiangRoomAdd')?.addEventListener('click', () => openForm(null));

    try {
      await loadOptions();
    } catch (error) {
      U.toast('分类或主播数据加载失败', 'error');
    }

    await load();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
