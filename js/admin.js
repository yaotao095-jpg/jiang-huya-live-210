/**
 * 文件名：js/admin.js
 * 作用：后台公共逻辑——后台框架布局、登录与权限拦截、手写 SVG 图表（折线/环形/柱状）、通用表格与弹窗
 * 项目：虎牙直播 PC 网站 · 高级网页设计I 大作业
 * 作者：蒋瑞龙    学号：24001010210    班级：24002
 * 日期：2026-11-26
 */

'use strict';

(function () {
  const U = window.JiangUtil;
  const Auth = window.JiangAuth;
  const config = window.JIANG_CONFIG;

  const NAV = [
    { key: 'dashboard', label: '数据概览', href: 'index.html', icon: 'dashboard' },
    { key: 'rooms', label: '直播间管理', href: 'rooms.html', icon: 'tv' },
    { key: 'anchors', label: '主播管理', href: 'anchors.html', icon: 'users' },
    { key: 'users', label: '用户管理', href: 'users.html', icon: 'user' },
    { key: 'back', label: '返回前台', href: '../index.html', icon: 'arrow-left' },
  ];

  // ==================== 1. 后台框架 ====================
  function mount(active) {
    // 后台页面在 admin/ 子目录下，图标雪碧图路径要上跳一级
    U.mountSprite('../img/icon/sprite.svg');

    const side = U.$('#jiangAdminSide');
    if (side) {
      side.innerHTML = `
        <a class="jiang_admin-logo" href="../index.html">
          <img src="../img/logo.svg" alt="虎牙直播">
          <span>虎牙后台</span>
        </a>
        <nav class="jiang_admin-nav">
          ${NAV.map(
            (item) => `<a class="jiang_admin-nav-item${item.key === active ? ' is-active' : ''}" href="${item.href}">
              ${U.icon(item.icon)}<span>${item.label}</span>
            </a>`,
          ).join('')}
        </nav>
        <div class="jiang_admin-side-foot">
          <p>${config.author} · ${config.studentNo}</p>
          <p>高级网页设计I 大作业</p>
        </div>`;
    }

    const top = U.$('#jiangAdminTop');
    const user = Auth.getUser();
    if (top) {
      top.innerHTML = `
        <div class="jiang_admin-top-left">
          <h1 class="jiang_admin-title">${document.title.split('-')[0].trim()}</h1>
          <span class="jiang_admin-top-crumb">后台管理 / ${NAV.find((item) => item.key === active)?.label || ''}</span>
        </div>
        <div class="jiang_admin-top-right">
          <button class="jiang_admin-top-btn" id="jiangAdminRefresh" type="button" title="刷新数据">${U.icon('refresh')}</button>
          <div class="jiang_admin-user">
            <img src="${U.escapeHtml(user?.avatar ? `../${user.avatar}` : '../img/avatar/admin.svg')}" alt="管理员头像">
            <div>
              <strong>${U.escapeHtml(user?.nickname || '管理员')}</strong>
              <em>${U.escapeHtml(user?.username || '')}</em>
            </div>
          </div>
          <button class="jiang_btn jiang_btn--sm" id="jiangAdminLogout" type="button">${U.icon('logout')} 退出</button>
        </div>`;
    }

    U.$('#jiangAdminLogout')?.addEventListener('click', () => {
      Auth.clear();
      window.location.href = '../login.html';
    });

    U.$('#jiangAdminRefresh')?.addEventListener('click', () => window.location.reload());

    // 后台导航的未登录/非管理员拦截
    if (!Auth.isAdmin()) {
      document.body.innerHTML = `
        <div class="jiang_admin-blocked">
          <h2>无法访问后台</h2>
          <p>${Auth.isLogin() ? '当前账号不是管理员，请联系老师或使用 admin 账号登录。' : '请先使用管理员账号登录后再进入后台管理。'}</p>
          <div class="jiang_admin-blocked-actions">
            <a class="jiang_btn jiang_btn--primary" href="../login.html?redirect=${encodeURIComponent(window.location.pathname)}">去登录</a>
            <a class="jiang_btn" href="../index.html">返回首页</a>
          </div>
        </div>`;
      return false;
    }

    return true;
  }

  // ==================== 2. 数值/坐标工具 ====================
  function niceMax(value) {
    if (value <= 10) return 10;
    const power = Math.pow(10, String(Math.ceil(value)).length - 1);
    return Math.ceil(value / power) * power;
  }

  // ==================== 3. 折线图（手写 SVG） ====================
  // 【答辩·T08】后台那几张图表，是我用代码画的，没引图表库
  // 这段做了什么：后台仪表盘那几张图的画法：lineChart 按数值算坐标画折线，donutChart 画圆环，barChart 画柱状，都是直接生成 SVG，没有引任何图表库。
  // 一句话：坐标自己算——先按数值算出每个点，再用平滑曲线连成一条 path。
  // 再说：面积图就是这条线再补两条边到坐标轴、中间填色。
  // 再说：圆环用一圈描边加「虚线长度」控制每段占多少，柱状图就是画长方形。
  function lineChart(host, data, options) {
    if (!host || !data.length) return;
    const opt = Object.assign({ height: 240, padLeft: 46, padRight: 16, padTop: 18, padBottom: 28 }, options);
    const width = host.clientWidth || 640;
    const height = opt.height;
    const innerW = width - opt.padLeft - opt.padRight;
    const innerH = height - opt.padTop - opt.padBottom;

    const values = data.map((item) => item.value);
    const max = niceMax(Math.max(...values) * 1.15);
    const stepX = data.length > 1 ? innerW / (data.length - 1) : innerW;

    const points = data.map((item, index) => {
      const x = opt.padLeft + stepX * index;
      const y = opt.padTop + innerH - (item.value / max) * innerH;
      return { x, y, item };
    });

    // 用 Catmull-Rom 转贝塞尔，让折线更顺滑
    let path = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i += 1) {
      const p0 = points[i - 1] || points[i];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[i + 2] || p2;
      const c1x = p1.x + (p2.x - p0.x) / 6;
      const c1y = p1.y + (p2.y - p0.y) / 6;
      const c2x = p2.x - (p3.x - p1.x) / 6;
      const c2y = p2.y - (p3.y - p1.y) / 6;
      path += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`;
    }

    const area = `${path} L ${points[points.length - 1].x} ${opt.padTop + innerH} L ${points[0].x} ${opt.padTop + innerH} Z`;

    const gridLines = [0, 0.25, 0.5, 0.75, 1]
      .map((ratio) => {
        const y = opt.padTop + innerH * ratio;
        const value = Math.round(max * (1 - ratio));
        return `<line x1="${opt.padLeft}" y1="${y}" x2="${width - opt.padRight}" y2="${y}" class="jiang_chart-grid-line"/>
                <text x="${opt.padLeft - 10}" y="${y + 4}" class="jiang_chart-axis" text-anchor="end">${U.formatCount(value)}</text>`;
      })
      .join('');

    const xLabels = points
      .filter((_, index) => index % Math.ceil(points.length / 7) === 0 || index === points.length - 1)
      .map((point) => `<text x="${point.x}" y="${height - 8}" class="jiang_chart-axis" text-anchor="middle">${U.escapeHtml(point.item.label)}</text>`)
      .join('');

    const dots = points
      .map(
        (point) => `<g class="jiang_chart-dot" data-tip="${U.escapeHtml(point.item.label)}：${U.formatCount(point.item.value)}">
          <circle cx="${point.x}" cy="${point.y}" r="10" fill="transparent"/>
          <circle cx="${point.x}" cy="${point.y}" r="4"/>
        </g>`,
      )
      .join('');

    host.innerHTML = `
      <svg class="jiang_chart jiang_chart--line" viewBox="0 0 ${width} ${height}" role="img" aria-label="趋势折线图">
        <defs>
          <linearGradient id="jiangLineFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#ff6a00" stop-opacity="0.28"/>
            <stop offset="100%" stop-color="#ff6a00" stop-opacity="0"/>
          </linearGradient>
        </defs>
        ${gridLines}
        <path class="jiang_chart-area" d="${area}" fill="url(#jiangLineFill)"/>
        <path class="jiang_chart-line" d="${path}"/>
        ${dots}
        ${xLabels}
      </svg>
      <div class="jiang_chart-tip" hidden></div>`;

    // 描边生长动画：按路径长度设置 dash
    const line = host.querySelector('.jiang_chart-line');
    if (line) {
      const length = line.getTotalLength();
      line.style.strokeDasharray = String(length);
      line.style.strokeDashoffset = String(length);
      window.setTimeout(() => {
        line.style.strokeDashoffset = '0';
      }, 60);
    }

    // 悬停提示
    const tip = host.querySelector('.jiang_chart-tip');
    host.querySelectorAll('.jiang_chart-dot').forEach((dot) => {
      dot.addEventListener('mouseenter', () => {
        if (!tip) return;
        tip.hidden = false;
        tip.textContent = dot.dataset.tip;
      });
      dot.addEventListener('mousemove', (event) => {
        if (!tip) return;
        const rect = host.getBoundingClientRect();
        tip.style.left = `${event.clientX - rect.left + 10}px`;
        tip.style.top = `${event.clientY - rect.top - 28}px`;
      });
      dot.addEventListener('mouseleave', () => {
        if (tip) tip.hidden = true;
      });
    });
  }

  // ==================== 4. 环形图（手写 SVG） ====================
  function donutChart(host, data) {
    if (!host || !data.length) return;

    const total = data.reduce((sum, item) => sum + item.value, 0) || 1;
    const size = 220;
    const radius = 78;
    const stroke = 24;
    const center = size / 2;
    const circumference = 2 * Math.PI * radius;

    let offset = 0;
    const segments = data
      .map((item) => {
        const ratio = item.value / total;
        const length = circumference * ratio;
        const segment = `<circle class="jiang_chart-donut-seg"
          cx="${center}" cy="${center}" r="${radius}"
          stroke="${item.color}" stroke-width="${stroke}"
          stroke-dasharray="${length} ${circumference - length}"
          stroke-dashoffset="${-offset}"
          data-tip="${U.escapeHtml(item.label)}：${item.value} 个（${(ratio * 100).toFixed(1)}%）"
          transform="rotate(-90 ${center} ${center})"/>`;
        offset += length;
        return segment;
      })
      .join('');

    host.innerHTML = `
      <div class="jiang_chart-donut-box">
        <svg class="jiang_chart jiang_chart--donut" viewBox="0 0 ${size} ${size}" role="img" aria-label="分类占比环形图">
          <circle cx="${center}" cy="${center}" r="${radius}" fill="none" stroke="#f1f2f5" stroke-width="${stroke}"/>
          ${segments}
        </svg>
        <div class="jiang_chart-donut-center">
          <strong>${total}</strong><span>直播间</span>
        </div>
      </div>
      <ul class="jiang_chart-legend">
        ${data
          .map(
            (item) => `<li><i style="background:${item.color}"></i><span>${U.escapeHtml(item.label)}</span><em>${item.value}</em></li>`,
          )
          .join('')}
      </ul>`;

    host.querySelectorAll('.jiang_chart-donut-seg').forEach((seg, index) => {
      seg.style.opacity = '0';
      window.setTimeout(() => {
        seg.style.transition = 'opacity .4s ease';
        seg.style.opacity = '1';
      }, 80 + index * 90);
    });
  }

  // ==================== 5. 柱状图（手写 SVG） ====================
  function barChart(host, data) {
    if (!host || !data.length) return;

    const width = host.clientWidth || 520;
    const height = 240;
    const padLeft = 16;
    const padRight = 16;
    const padTop = 20;
    const padBottom = 46;
    const innerW = width - padLeft - padRight;
    const innerH = height - padTop - padBottom;

    const max = niceMax(Math.max(...data.map((item) => item.value)) * 1.1);
    const slot = innerW / data.length;
    const barW = Math.min(38, slot * 0.52);

    const bars = data
      .map((item, index) => {
        const barH = Math.max(3, (item.value / max) * innerH);
        const x = padLeft + slot * index + (slot - barW) / 2;
        const y = padTop + innerH - barH;
        return `<g class="jiang_chart-bar" data-tip="${U.escapeHtml(item.label)}：${U.formatCount(item.value)}">
          <rect x="${x}" y="${padTop}" width="${barW}" height="${innerH}" fill="#f6f7f9" rx="6"/>
          <rect class="jiang_chart-bar-fill" x="${x}" y="${y}" width="${barW}" height="${barH}" rx="6" style="animation-delay:${index * 90}ms"/>
          <text x="${x + barW / 2}" y="${height - 26}" class="jiang_chart-axis" text-anchor="middle">${U.escapeHtml(item.label)}</text>
          <text x="${x + barW / 2}" y="${y - 8}" class="jiang_chart-axis jiang_chart-axis--strong" text-anchor="middle">${U.formatCount(item.value)}</text>
        </g>`;
      })
      .join('');

    host.innerHTML = `
      <svg class="jiang_chart jiang_chart--bar" viewBox="0 0 ${width} ${height}" role="img" aria-label="热门直播间柱状图">
        ${bars}
      </svg>
      <div class="jiang_chart-tip" hidden></div>`;

    const tip = host.querySelector('.jiang_chart-tip');
    host.querySelectorAll('.jiang_chart-bar').forEach((bar) => {
      bar.addEventListener('mouseenter', () => {
        if (!tip) return;
        tip.hidden = false;
        tip.textContent = bar.dataset.tip;
      });
      bar.addEventListener('mousemove', (event) => {
        if (!tip) return;
        const rect = host.getBoundingClientRect();
        tip.style.left = `${event.clientX - rect.left + 10}px`;
        tip.style.top = `${event.clientY - rect.top - 28}px`;
      });
      bar.addEventListener('mouseleave', () => {
        if (tip) tip.hidden = true;
      });
    });
  }

  // ==================== 6. 通用弹窗 ====================
  function openModal({ title, body, onSubmit, submitText = '保存', width = 520 }) {
    const mask = document.createElement('div');
    mask.className = 'jiang_modal';
    mask.innerHTML = `
      <div class="jiang_modal-card" style="max-width:${width}px" role="dialog" aria-modal="true">
        <div class="jiang_modal-head">
          <h3>${U.escapeHtml(title)}</h3>
          <button class="jiang_modal-close" type="button" aria-label="关闭">${U.icon('close')}</button>
        </div>
        <form class="jiang_modal-body" novalidate>${body}</form>
        <div class="jiang_modal-foot">
          <button class="jiang_btn" type="button" data-cancel>取消</button>
          <button class="jiang_btn jiang_btn--primary" type="submit" form="" data-submit>${U.escapeHtml(submitText)}</button>
        </div>
      </div>`;

    document.body.appendChild(mask);
    document.body.classList.add('is-modal-open');

    const form = mask.querySelector('form');
    const close = () => {
      mask.classList.add('is-leaving');
      window.setTimeout(() => {
        mask.remove();
        document.body.classList.remove('is-modal-open');
      }, 160);
    };

    mask.querySelector('.jiang_modal-close').addEventListener('click', close);
    mask.querySelector('[data-cancel]').addEventListener('click', close);
    mask.addEventListener('click', (event) => {
      if (event.target === mask) close();
    });
    document.addEventListener('keydown', function onEsc(event) {
      if (event.key === 'Escape') {
        close();
        document.removeEventListener('keydown', onEsc);
      }
    });

    const submit = mask.querySelector('[data-submit]');
    submit.addEventListener('click', () => form.requestSubmit());

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(form).entries());
      submit.disabled = true;
      submit.textContent = '提交中…';
      try {
        const done = await onSubmit(data, form);
        if (done !== false) close();
      } catch (error) {
        const errorNode = form.querySelector('[data-form-error]');
        if (errorNode) {
          errorNode.textContent = error.message || '提交失败';
        } else {
          U.toast(error.message || '提交失败', 'error');
        }
      } finally {
        submit.disabled = false;
        submit.textContent = submitText;
      }
    });

    const firstInput = form.querySelector('input, select, textarea');
    if (firstInput) window.setTimeout(() => firstInput.focus(), 80);

    return { close, form, mask };
  }

  /** 二次确认弹窗，返回 Promise<boolean> */
  function confirmDialog(title, text) {
    return new Promise((resolve) => {
      const mask = document.createElement('div');
      mask.className = 'jiang_modal';
      mask.innerHTML = `
        <div class="jiang_modal-card" style="max-width:420px" role="dialog" aria-modal="true">
          <div class="jiang_modal-head">
            <h3>${U.escapeHtml(title)}</h3>
            <button class="jiang_modal-close" type="button" aria-label="关闭">${U.icon('close')}</button>
          </div>
          <div class="jiang_modal-body"><p class="jiang_confirm-text">${U.escapeHtml(text)}</p></div>
          <div class="jiang_modal-foot">
            <button class="jiang_btn" type="button" data-cancel>再想想</button>
            <button class="jiang_btn jiang_btn--danger" type="button" data-ok>确认删除</button>
          </div>
        </div>`;

      document.body.appendChild(mask);
      const finish = (value) => {
        mask.remove();
        resolve(value);
      };

      mask.querySelector('.jiang_modal-close').addEventListener('click', () => finish(false));
      mask.querySelector('[data-cancel]').addEventListener('click', () => finish(false));
      mask.querySelector('[data-ok]').addEventListener('click', () => finish(true));
      mask.addEventListener('click', (event) => {
        if (event.target === mask) finish(false);
      });
    });
  }

  window.JiangAdmin = {
    mount,
    lineChart,
    donutChart,
    barChart,
    openModal,
    confirmDialog,
    NAV,
  };
})();
