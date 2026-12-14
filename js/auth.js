/**
 * 文件名：js/auth.js
 * 作用：登录页与注册页逻辑——Canvas 图形验证码、表单校验、调用登录/注册接口、登录态保存与跳转
 * 项目：虎牙直播 PC 网站 · 高级网页设计I 大作业
 * 作者：蒋瑞龙    学号：24001010210    班级：24002
 * 日期：2026-11-26
 */

'use strict';

(function () {
  const U = window.JiangUtil;
  const Api = window.JiangApi;
  const Auth = window.JiangAuth;

  const CAPTCHA_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXY3456789';

  /** 图形验证码：随机 4 位字符 + 干扰线 + 干扰点，答案存在内存里 */
  // 【答辩·B16】登录框的检查和图形验证码
  // 这段做了什么：登录/注册页的实时提示（没填、格式不对、两次密码不一致）和那张 4 位图形验证码——随机字符加干扰线，点一下换一张。
  // 一句话：前端检查只是提前告诉用户填错了，真正把关在后端——前端代码用户想改就能改。
  // 再说：验证码用 Canvas 画 4 个随机字符加几条干扰线，答案只放在内存里比对，刷新就换，不写进页面。
  function createCaptcha(canvas, state) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;

    let code = '';
    for (let i = 0; i < 4; i += 1) {
      code += CAPTCHA_CHARS[Math.floor(Math.random() * CAPTCHA_CHARS.length)];
    }
    state.code = code;

    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#f6f7f9';
    ctx.fillRect(0, 0, width, height);

    for (let i = 0; i < 6; i += 1) {
      ctx.strokeStyle = `rgba(${120 + Math.random() * 120},${120 + Math.random() * 120},${120 + Math.random() * 120},0.5)`;
      ctx.beginPath();
      ctx.moveTo(Math.random() * width, Math.random() * height);
      ctx.lineTo(Math.random() * width, Math.random() * height);
      ctx.stroke();
    }

    for (let i = 0; i < 4; i += 1) {
      ctx.save();
      ctx.translate(16 + i * 26, height / 2 + 2);
      ctx.rotate((Math.random() - 0.5) * 0.5);
      ctx.font = `bold ${22 + Math.random() * 4}px "Segoe UI", Arial, sans-serif`;
      ctx.fillStyle = `hsl(${Math.random() * 40 + 10}, 80%, ${35 + Math.random() * 15}%)`;
      ctx.fillText(code[i], -8, 8);
      ctx.restore();
    }

    for (let i = 0; i < 24; i += 1) {
      ctx.fillStyle = `rgba(255,106,0,${0.2 + Math.random() * 0.4})`;
      ctx.beginPath();
      ctx.arc(Math.random() * width, Math.random() * height, Math.random() * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function setError(name, message) {
    const node = U.$(`[data-error="${name}"]`);
    if (node) node.textContent = message || '';
  }

  function clearErrors() {
    U.$$('[data-error]').forEach((node) => {
      node.textContent = '';
    });
  }

  // ==================== 登录页 ====================
  function bootLogin() {
    const form = U.$('#jiangLoginForm');
    if (!form) return;

    const captchaState = { code: '' };
    const canvas = U.$('#jiangCaptcha');
    createCaptcha(canvas, captchaState);

    U.$('#jiangCaptchaRefresh')?.addEventListener('click', () => createCaptcha(canvas, captchaState));
    canvas?.addEventListener('click', () => createCaptcha(canvas, captchaState));

    // 一键填入演示账号
    U.$$('[data-demo]').forEach((button) => {
      button.addEventListener('click', () => {
        const [username, password] = button.dataset.demo.split('/');
        U.$('#jiangLoginUsername').value = username;
        U.$('#jiangLoginPassword').value = password;
        createCaptcha(canvas, captchaState);
        U.toast(`已填入演示账号 ${username}`);
      });
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      clearErrors();

      const username = U.$('#jiangLoginUsername').value.trim();
      const password = U.$('#jiangLoginPassword').value;
      const captcha = U.$('#jiangLoginCaptcha').value.trim().toUpperCase();

      if (!username) return setError('username', '请输入账号或手机号');
      if (!password) return setError('password', '请输入密码');
      if (captcha !== captchaState.code) {
        setError('captcha', '验证码不正确');
        createCaptcha(canvas, captchaState);
        return;
      }

      const submit = U.$('#jiangLoginSubmit');
      submit.disabled = true;
      submit.textContent = '登录中…';

      try {
        const data = await Api.login({ username, password });
        Auth.save(data.token, data.user);
        U.toast(`欢迎回来，${data.user.nickname}`);

        const redirect = U.qs('redirect', '');
        const target = redirect && !redirect.includes('login.html')
          ? decodeURIComponent(redirect)
          : data.user.role === 'admin' ? 'admin/index.html' : 'index.html';

        window.setTimeout(() => {
          window.location.href = target;
        }, 500);
      } catch (error) {
        setError('form', error.message || '登录失败');
        createCaptcha(canvas, captchaState);
        submit.disabled = false;
        submit.textContent = '登 录';
      }
    });
  }

  // ==================== 注册页 ====================
  function bootRegister() {
    const form = U.$('#jiangRegisterForm');
    if (!form) return;

    const captchaState = { code: '' };
    const canvas = U.$('#jiangCaptcha');
    createCaptcha(canvas, captchaState);

    U.$('#jiangCaptchaRefresh')?.addEventListener('click', () => createCaptcha(canvas, captchaState));
    canvas?.addEventListener('click', () => createCaptcha(canvas, captchaState));

    // 密码强度提示
    U.$('#jiangRegisterPassword')?.addEventListener('input', (event) => {
      const value = event.target.value;
      const bar = U.$('#jiangPasswordBar');
      if (!bar) return;
      let score = 0;
      if (value.length >= 6) score += 1;
      if (value.length >= 10) score += 1;
      if (/[A-Za-z]/.test(value) && /\d/.test(value)) score += 1;
      if (/[^A-Za-z0-9]/.test(value)) score += 1;
      bar.style.width = `${score * 25}%`;
      bar.dataset.score = String(score);
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      clearErrors();

      const username = U.$('#jiangRegisterUsername').value.trim();
      const nickname = U.$('#jiangRegisterNickname').value.trim();
      const password = U.$('#jiangRegisterPassword').value;
      const confirm = U.$('#jiangRegisterConfirm').value;
      const captcha = U.$('#jiangRegisterCaptcha').value.trim().toUpperCase();

      if (!/^[A-Za-z][A-Za-z0-9_]{2,19}$/.test(username)) {
        return setError('username', '账号需字母开头，3-20 位字母/数字/下划线');
      }
      if (!nickname) return setError('nickname', '请输入昵称');
      if (password.length < 6) return setError('password', '密码至少 6 位');
      if (password !== confirm) return setError('confirm', '两次输入的密码不一致');
      if (captcha !== captchaState.code) {
        setError('captcha', '验证码不正确');
        createCaptcha(canvas, captchaState);
        return;
      }

      const submit = U.$('#jiangRegisterSubmit');
      submit.disabled = true;
      submit.textContent = '注册中…';

      try {
        const data = await Api.register({ username, nickname, password });
        Auth.save(data.token, data.user);
        U.toast('注册成功，正在进入首页');
        window.setTimeout(() => {
          window.location.href = 'index.html';
        }, 600);
      } catch (error) {
        setError('form', error.message || '注册失败');
        createCaptcha(canvas, captchaState);
        submit.disabled = false;
        submit.textContent = '注 册';
      }
    });
  }

  function boot() {
    window.JiangLayout.mount({ active: 'user' });

    // 已登录用户直接回首页
    if (Auth.isLogin()) {
      U.toast('你已登录，正在跳转…');
      window.setTimeout(() => {
        window.location.href = 'index.html';
      }, 700);
      return;
    }

    bootLogin();
    bootRegister();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
