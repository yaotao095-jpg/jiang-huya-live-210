/**
 * 文件名：server/routes/ai.js
 * 作用：AI 智能推荐接口——真实调用 DeepSeek 大模型，让它从候选直播间里挑 3 个并给出理由；
 *     没有配置 API Key 或调用失败时，退回本地规则打分（保证页面永远有内容，但会标明 source）
 * 项目：虎牙直播 PC 网站 · 高级网页设计I 大作业
 * 作者：蒋瑞龙    学号：24001010210    班级：24002
 * 日期：2026-11-26
 */

'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { getDb } = require('../db');
const { ok, fail, readJson } = require('../lib/reply');

const DEEPSEEK_URL = 'https://api.deepseek.com/chat/completions';
const API_KEY = process.env.DEEPSEEK_API_KEY || '';
const LOG_FILE = path.join(__dirname, '..', '..', 'docs', 'prompts', 'ai-calls.log');

/** 候选直播间（只取在播的，最多 12 个，控制提示词长度） */
function loadCandidates(db, categorySlug) {
  const rows = db
    .prepare(
      `SELECT r.id, r.room_no AS roomNo, r.title, r.cover, r.tags, r.viewers, r.likes,
              r.status, c.name AS categoryName, c.slug AS categorySlug, a.name AS anchorName
       FROM rooms r
       JOIN categories c ON c.id = r.category_id
       JOIN anchors a ON a.id = r.anchor_id
       WHERE r.status = 'live'
       ORDER BY r.viewers DESC
       LIMIT 12`,
    )
    .all();

  const list = rows.map((row) => ({
    ...row,
    tags: row.tags ? String(row.tags).split(',').filter(Boolean) : [],
  }));

  if (!categorySlug || categorySlug === 'all') return list;
  const picked = list.filter((row) => row.categoryName && row.categorySlug === categorySlug);
  return picked.length ? [...picked, ...list.filter((row) => !picked.includes(row))].slice(0, 12) : list;
}

/** 组装给模型的消息（这条提示词也会原样返回给前端展示，方便写进提示词记录） */
function buildPrompt(candidates, { mood, keyword }) {
  const catalog = candidates
    .map((row) => `- id=${row.id}｜${row.title}｜分类：${row.categoryName}｜主播：${row.anchorName}｜标签：${row.tags.join('/')}｜人气：${row.viewers}`)
    .join('\n');

  const userPrompt = [
    mood ? `我现在的心情/需求：${mood}` : '我想随便看看直播',
    keyword ? `我关注的关键词：${keyword}` : '',
    '下面是当前在播的直播间清单：',
    catalog,
    '请从清单里挑 3 个最适合我的直播间，并用一句中文说明每个的理由（不超过 20 字）。',
    '只输出 JSON，格式：{"picks":[{"id":数字,"reason":"理由"}],"summary":"一句话总结"}',
  ].filter(Boolean).join('\n');

  return {
    system: '你是虎牙直播的推荐助手，熟悉游戏与娱乐直播内容，回答必须是严格 JSON，不要 Markdown 代码块。',
    user: userPrompt,
  };
}

/** 真实调用 DeepSeek（OpenAI 兼容接口），返回解析后的 JSON 文本 */
// 【答辩·T07】调外部大模型必须设超时和兜底
// 这段做了什么：把用户那句话拼成提示词发给 DeepSeek，最多等 20 秒拿回 JSON；超时、报错或没配 key 就改用本地规则挑直播间，并在响应里标明来源。
// 一句话：最多等 20 秒，超时或报错就自动换成「按分类热度挑几个」的本地规则，页面上写明来源。
// 再说：不然模型一慢，首页那块一直转圈，整页都像卡住了。
async function callDeepSeek(prompt, timeoutMs = 20000) {
  const response = await fetch(DEEPSEEK_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${API_KEY}`,
    },
    body: JSON.stringify({
      model: process.env.DEEPSEEK_MODEL || 'deepseek-chat',
      messages: [
        { role: 'system', content: prompt.system },
        { role: 'user', content: prompt.user },
      ],
      temperature: 0.8,
      max_tokens: 600,
      response_format: { type: 'json_object' },
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(`DeepSeek 返回 ${response.status}：${text.slice(0, 200)}`);
  }

  const payload = await response.json();
  return {
    content: payload.choices?.[0]?.message?.content || '',
    usage: payload.usage || null,
  };
}

/** 解析模型输出里的 JSON（容错：摘掉可能的 ``` 包裹） */
function parsePicks(content) {
  const cleaned = String(content).replace(/```json|```/g, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('模型输出不是 JSON');
  const data = JSON.parse(cleaned.slice(start, end + 1));
  if (!Array.isArray(data.picks) || data.picks.length === 0) throw new Error('模型输出缺少 picks');
  return data;
}

/** 规则兜底：按关键词/标签命中 + 人气打分 */
function rulePick(candidates, { mood, keyword }) {
  const words = String(`${mood || ''} ${keyword || ''}`)
    .split(/[\s,，、/]+/)
    .filter((word) => word.length >= 2);

  const scored = candidates
    .map((row) => {
      const haystack = `${row.title} ${row.categoryName} ${row.anchorName} ${row.tags.join(' ')}`;
      const hits = words.filter((word) => haystack.includes(word)).length;
      return { ...row, score: hits * 100000 + row.viewers };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  return {
    picks: scored.map((row) => ({ id: row.id, reason: `人气 ${row.viewers} · ${row.categoryName}` })),
    summary: words.length ? `按你提到的「${words.join('、')}」挑了 3 个在播间` : '按当前人气挑了 3 个热门直播间',
  };
}

/** 追加一行调用日志，便于写开发过程记录 */
function appendLog(entry) {
  try {
    fs.mkdirSync(path.dirname(LOG_FILE), { recursive: true });
    fs.appendFileSync(LOG_FILE, `${JSON.stringify(entry)}\n`, 'utf8');
  } catch (error) {
    console.warn('[ai] 写日志失败：', error.message);
  }
}

/**
 * AI 路由
 * @param {ReturnType<import('../lib/router').createRouter>} router
 */
function register(router) {
  const db = getDb();

  router.get('/api/ai/status', (_req, res) => {
    return ok(res, {
      model: process.env.DEEPSEEK_MODEL || 'deepseek-chat',
      enabled: Boolean(API_KEY),
      hint: API_KEY ? 'DeepSeek 已就绪' : '未配置 DEEPSEEK_API_KEY，当前使用本地规则推荐',
    });
  });

  router.post('/api/ai/recommend', async (req, res) => {
    const body = await readJson(req);
    const mood = String(body.mood || '').slice(0, 60);
    const keyword = String(body.keyword || '').slice(0, 30);
    const categorySlug = String(body.category || 'all');

    const candidates = loadCandidates(db, categorySlug);
    if (candidates.length === 0) return fail(res, 404, 4040, '暂无在播直播间');

    const prompt = buildPrompt(candidates, { mood, keyword });
    const startedAt = Date.now();
    let source = 'rule';
    let picked;
    let usage = null;
    let error = null;

    if (API_KEY) {
      try {
        const { content, usage: tokens } = await callDeepSeek(prompt);
        picked = parsePicks(content);
        usage = tokens;
        source = 'llm';
      } catch (err) {
        error = err.message;
      }
    }

    if (!picked) picked = rulePick(candidates, { mood, keyword });

    const byId = new Map(candidates.map((row) => [row.id, row]));
    const rooms = picked.picks
      .map((item) => {
        const room = byId.get(Number(item.id));
        if (!room) return null;
        return { ...room, reason: String(item.reason || '').slice(0, 40) };
      })
      .filter(Boolean);

    // 模型可能挑出不在候选里的 id，只要有一个可用就返回；一个都没有则退回规则结果
    const finalRooms = rooms.length
      ? rooms
      : rulePick(candidates, { mood, keyword }).picks
        .map((item) => ({ ...byId.get(item.id), reason: item.reason }))
        .filter(Boolean);

    appendLog({
      time: new Date().toISOString(),
      source,
      mood,
      keyword,
      costMs: Date.now() - startedAt,
      usage,
      error,
      picks: finalRooms.map((room) => room.id),
    });

    return ok(res, {
      source,
      model: process.env.DEEPSEEK_MODEL || 'deepseek-chat',
      summary: picked.summary || '',
      rooms: finalRooms,
      prompt: prompt.user,
      costMs: Date.now() - startedAt,
      error,
    });
  });
}

module.exports = { register };
