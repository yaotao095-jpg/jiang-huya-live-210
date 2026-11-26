/**
 * 文件名：js/admin-dashboard.js
 * 作用：后台数据概览页——统计卡片、人气趋势折线图、分类占比环形图、热门直播柱状图、最新弹幕
 * 项目：虎牙直播 PC 网站 · 高级网页设计I 大作业
 * 作者：蒋瑞龙    学号：24001010210    班级：24002
 * 日期：2026-11-26
 */

'use strict';

(function () {
  const U = window.JiangUtil;
  const Api = window.JiangApi;
  const Admin = window.JiangAdmin;

  const PALETTE = ['#ff6a00', '#3d7eff', '#12b886', '#845ef7', '#f59f00', '#e8590c'];

  function statCard({ icon, label, value, hint }) {
    return `
      <div class="jiang_stat-card">
        <span class="jiang_stat-icon">${U.icon(icon)}</span>
        <div class="jiang_stat-body">
          <span class="jiang_stat-label">${label}</span>
          <strong class="jiang_stat-value" data-count="${value}">0</strong>
          ${hint ? `<em class="jiang_stat-suffix">${hint}</em>` : ''}
        </div>
      </div>`;
  }

  function renderStats(data) {
    const host = U.$('#jiangStatGrid');
    if (!host) return;

    const totals = data.totals || {};
    const last = (data.trend || []).at(-1) || {};
    const prev = (data.trend || []).at(-2) || {};

    host.innerHTML = [
      statCard({
        icon: 'tv',
        label: '直播间总数',
        value: totals.rooms ?? 0,
        hint: `在播 ${totals.liveRooms ?? 0} 间`,
      }),
      statCard({
        icon: 'eye',
        label: '实时人气总和',
        value: totals.viewers ?? 0,
        hint: prev.viewers ? `较昨日 ${percent(totals.viewers, prev.viewers)}` : '按当前在播统计',
      }),
      statCard({
        icon: 'users',
        label: '注册用户',
        value: totals.users ?? 0,
        hint: `近 7 天新增 ${totals.newUsers ?? 0}`,
      }),
      statCard({
        icon: 'send',
        label: '弹幕总量',
        value: totals.danmaku ?? 0,
        hint: last.newUsers !== undefined ? `今日新增用户 ${last.newUsers}` : '全站累计',
      }),
    ].join('');

    U.$$('[data-count]', host).forEach((node) => U.countUp(node, Number(node.dataset.count)));
  }

  function percent(current, previous) {
    if (!previous) return '—';
    const diff = ((current - previous) / previous) * 100;
    const sign = diff >= 0 ? '+' : '';
    return `${sign}${diff.toFixed(1)}%`;
  }

  function renderTrend(rows) {
    const host = U.$('#jiangTrendChart');
    if (!host || !rows.length) return;

    const data = rows.map((row) => ({
      label: String(row.date).slice(5),
      value: row.viewers,
    }));

    Admin.lineChart(host, data);

    const total = rows.reduce((sum, row) => sum + row.viewers, 0);
    const peak = rows.reduce((max, row) => (row.viewers > max.viewers ? row : max), rows[0]);
    const summary = U.$('#jiangTrendSummary');
    if (summary) {
      summary.innerHTML = `
        <span>14 天人氣合计 <strong>${U.formatCount(total)}</strong></span>
        <span>峰值 <strong>${U.formatCount(peak.viewers)}</strong>（${String(peak.date).slice(5)}）</span>`;
    }
  }

  function renderDonut(rows) {
    const host = U.$('#jiangDonutChart');
    if (!host || !rows.length) return;

    const data = rows.map((row, index) => ({
      label: row.name,
      value: row.value,
      color: PALETTE[index % PALETTE.length],
    }));

    Admin.donutChart(host, data);
  }

  function renderBar(rows) {
    const host = U.$('#jiangBarChart');
    if (!host || !rows.length) return;

    const data = rows.map((row) => ({
      label: row.anchorName || row.title.slice(0, 4),
      value: row.viewers,
    }));

    Admin.barChart(host, data);
  }

  function renderDanmaku(rows) {
    const host = U.$('#jiangLatestDanmaku');
    if (!host) return;

    if (!rows.length) {
      host.innerHTML = U.emptyState('暂无弹幕记录');
      return;
    }

    host.innerHTML = `
      <table class="jiang_table jiang_table--admin">
        <thead><tr><th style="width:130px">用户</th><th>内容</th><th style="width:180px">直播间</th><th style="width:150px">时间</th></tr></thead>
        <tbody>
          ${rows
            .map(
              (row) => `<tr>
                <td><span class="jiang_table-user">${U.escapeHtml(row.nickname)}</span></td>
                <td class="jiang_cell-ellipsis" title="${U.escapeHtml(row.content)}">${U.escapeHtml(row.content)}</td>
                <td><a class="jiang_link-btn" href="../detail.html?id=${row.roomId}" target="_blank">${U.escapeHtml(row.roomTitle)}</a></td>
                <td class="jiang_cell-muted">${U.formatTime(row.createdAt)}</td>
              </tr>`,
            )
            .join('')}
        </tbody>
      </table>`;
  }

  async function load() {
    try {
      const data = await Api.adminStats();
      renderStats(data);
      renderTrend(data.trend || []);
      renderDonut(data.categoryShare || []);
      renderBar(data.topRooms || []);
      renderDanmaku(data.latestDanmaku || []);
    } catch (error) {
      U.toast(error.message || '统计数据加载失败', 'error');
    }
  }

  function boot() {
    if (!Admin.mount('dashboard')) return;
    load();

    // 窗口尺寸变化时重绘图表，保持坐标轴比例正常
    let timer = null;
    window.addEventListener('resize', () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(load, 260);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
