# -*- coding: utf-8 -*-
"""
文件名：server/tools/fetch_huya.py
作用：从虎牙公开直播列表接口抓一份真实快照（房间标题、主播名、分类、人气、封面、头像），
      图片下载并压缩到本地 img/ 目录，数据写入 server/data/snapshot.json。
      seed.js 检测到 snapshot.json 时会优先用它建库，实现"真实界面 + 真实数据"。
用法：python server/tools/fetch_huya.py
项目：虎牙直播 PC 网站 · 高级网页设计 I 大作业
作者：蒋瑞龙    学号：24001010210    班级：24002
"""

import gzip
import io
import json
import os
import ssl
import sys
import time
import urllib.request

from PIL import Image, ImageStat

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SERVER_DIR = os.path.join(ROOT, 'server')
IMG_COVER = os.path.join(ROOT, 'img', 'cover')
IMG_AVATAR = os.path.join(ROOT, 'img', 'avatar')
IMG_BANNER = os.path.join(ROOT, 'img', 'banner')
SNAPSHOT = os.path.join(SERVER_DIR, 'data', 'snapshot.json')

UA = ('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 '
      '(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36')

# 接口里的 gameFullName → 项目二级分类 slug，按顺序匹配（先具体后笼统）
CATEGORY_RULES = [
    ('英雄联盟', 'lol'), ('lol云顶之弈', 'lol'), ('云顶之弈', 'lol'),
    ('CS2', 'cs2'), ('CS:GO', 'cs2'), ('穿越火线', 'cs2'),
    ('无畏契约', 'valorant'),
    ('三角洲行动', 'delta'),
    ('天天吃鸡', 'pubg'), ('绝地求生', 'pubg'),
    ('我的世界', 'mc'),
    ('失控进化', 'rust'), ('方舟', 'rust'), ('Rust', 'rust'),
    ('星秀', 'star'), ('交友', 'star'),
    ('户外', 'outdoor'),
    ('一起看', 'watch'),
    ('王者荣耀', 'honor'),
    ('和平精英', 'peace'),
    ('欢乐斗地主', 'chess'), ('棋牌', 'chess'), ('三国杀', 'chess'),
]

# 每个分类要几个房间
TARGETS = [
    ('lol', 3), ('cs2', 2), ('valorant', 2), ('delta', 2), ('pubg', 2),
    ('mc', 1), ('rust', 1), ('star', 2), ('outdoor', 2), ('watch', 2),
    ('honor', 3), ('peace', 2), ('chess', 1),
]

# 抓不到时的备选：用这些 gameFullName 的房间顶上
FALLBACK = {
    'rust': ['主机游戏'],
    'mc': ['主机游戏'],
    'chess': ['交友'],
    'watch': ['星秀'],
    'valorant': ['CS2'],
    'delta': ['天天吃鸡'],
}

CATEGORY_NAME = {
    'lol': '英雄联盟', 'cs2': 'CS2', 'valorant': '无畏契约', 'delta': '三角洲行动',
    'pubg': '天天吃鸡', 'mc': '我的世界', 'rust': '失控进化', 'star': '星秀',
    'outdoor': '户外', 'watch': '一起看', 'honor': '王者荣耀', 'peace': '和平精英',
    'chess': '棋牌休闲',
}

CTX = ssl.create_default_context()
CTX.check_hostname = False
CTX.verify_mode = ssl.CERT_NONE


def fetch(url, tries=3):
    for attempt in range(tries):
        try:
            req = urllib.request.Request(url, headers={
                'User-Agent': UA,
                'Referer': 'https://www.huya.com/',
                'Accept': '*/*',
            })
            with urllib.request.urlopen(req, timeout=15, context=CTX) as resp:
                data = resp.read()
                if resp.headers.get('Content-Encoding') == 'gzip':
                    data = gzip.decompress(data)
                return data
        except Exception as exc:  # noqa: BLE001
            if attempt == tries - 1:
                raise
            print('    重试 %s: %s' % (url[:70], exc))
            time.sleep(1.2)
    return b''


def classify(room):
    game = room.get('gameFullName') or ''
    for key, slug in CATEGORY_RULES:
        if key in game:
            return slug
    return None


def viewers_of(room):
    try:
        return int(float(room.get('totalCount') or 0))
    except (TypeError, ValueError):
        return 0


def collect_rooms(pages=8):
    rooms, seen = [], set()
    for page in range(1, pages + 1):
        url = ('https://www.huya.com/cache.php?m=LiveList&do=getLiveListByPage'
               '&tagAll=0&page=%d' % page)
        try:
            payload = json.loads(fetch(url).decode('utf-8', 'ignore'))
        except Exception as exc:  # noqa: BLE001
            print('  第 %d 页失败：%s' % (page, exc))
            continue
        data = payload.get('data') or {}
        batch = data.get('datas') or []
        print('  第 %d 页拿到 %d 个房间' % (page, len(batch)))
        for room in batch:
            uid = str(room.get('uid') or '')
            shot = (room.get('screenshot') or '').strip()
            if not uid or not shot or uid in seen:
                continue
            seen.add(uid)
            rooms.append(room)
        if not batch:
            break
    return rooms


def pick_candidates(rooms, extra=5):
    """每个分类给出 need+extra 个候选（按人气降序），下载封面时再逐个筛掉画质差的。"""
    by_cat = {}
    for room in rooms:
        slug = classify(room)
        if not slug:
            continue
        by_cat.setdefault(slug, []).append(room)
    for slug in by_cat:
        by_cat[slug].sort(key=viewers_of, reverse=True)

    picked, used_uid = [], set()
    for slug, need in TARGETS:
        pool = list(by_cat.get(slug, []))
        for alt in FALLBACK.get(slug, []):
            for room in rooms:
                if alt in (room.get('gameFullName') or ''):
                    pool.append(room)
        got = 0
        for room in pool:
            uid = str(room.get('uid') or '')
            if uid in used_uid:
                continue
            used_uid.add(uid)
            item = dict(room)
            item['_slug'] = slug
            picked.append(item)
            got += 1
            if got >= need + extra:
                break
    return picked


def cover_quality(path):
    """封面画质粗筛：太暗或太糊（对比度极低）的直接换下一个候选。"""
    img = Image.open(path).convert('L').resize((160, 90))
    stat = ImageStat.Stat(img)
    mean, std = stat.mean[0], stat.stddev[0]
    return mean >= 34 and std >= 26, mean, std


def save_cover(raw, path):
    img = Image.open(io.BytesIO(raw)).convert('RGB')
    w, h = img.size
    target = 16 / 9
    if w / h > target:
        new_w = int(h * target)
        img = img.crop(((w - new_w) // 2, 0, (w + new_w) // 2, h))
    elif w / h < target:
        new_h = int(w / target)
        img = img.crop((0, (h - new_h) // 2, w, (h + new_h) // 2))
    img = img.resize((1280, 720), Image.LANCZOS)
    img.save(path, 'JPEG', quality=82, optimize=True, progressive=True)


def save_banner(raw, path):
    img = Image.open(io.BytesIO(raw)).convert('RGB')
    w, h = img.size
    target = 1200 / 520
    if w / h > target:
        new_w = int(h * target)
        img = img.crop(((w - new_w) // 2, 0, (w + new_w) // 2, h))
    else:
        new_h = int(w / target)
        img = img.crop((0, (h - new_h) // 2, w, (h + new_h) // 2))
    img = img.resize((1200, 520), Image.LANCZOS)
    img.save(path, 'JPEG', quality=84, optimize=True, progressive=True)


def save_avatar(raw, path):
    img = Image.open(io.BytesIO(raw)).convert('RGB')
    w, h = img.size
    side = min(w, h)
    img = img.crop(((w - side) // 2, (h - side) // 2, (w + side) // 2, (h + side) // 2))
    img = img.resize((180, 180), Image.LANCZOS)
    img.save(path, 'JPEG', quality=86, optimize=True, progressive=True)


def main():
    os.makedirs(os.path.join(SERVER_DIR, 'data'), exist_ok=True)
    for folder in (IMG_COVER, IMG_AVATAR, IMG_BANNER):
        os.makedirs(folder, exist_ok=True)

    print('[1/4] 抓取虎牙直播列表…')
    rooms = collect_rooms()
    print('    共 %d 个不重复房间' % len(rooms))

    print('[2/4] 按分类挑选…')
    candidates = pick_candidates(rooms)
    need_by = dict(TARGETS)
    picked = []  # 真正采用的房间，顺序即封面编号

    anchors, anchor_index = [], {}
    snapshot_rooms = []

    print('[3/4] 下载封面 / 头像（画质差的自动换下一个候选）…')
    tmp_cover = os.path.join(IMG_COVER, '_tmp.jpg')
    for room in candidates:
        slug = room['_slug']
        if len([r for r in picked if r['_slug'] == slug]) >= need_by[slug]:
            continue
        uid = str(room.get('uid'))
        nick = (room.get('nick') or '').strip() or ('主播%s' % uid)
        intro = (room.get('introduction') or '').strip()
        game = (room.get('gameFullName') or '').strip()
        title = (room.get('roomName') or '').strip() or intro or ('%s 的直播' % nick)
        viewers = viewers_of(room)
        index = len(picked) + 1
        cover_name = 'huya-%02d.jpg' % index

        try:
            save_cover(fetch(room['screenshot']), tmp_cover)
        except Exception as exc:  # noqa: BLE001
            print('    ✗ 下载失败 %s(%s): %s' % (nick, slug, exc))
            continue

        good, mean, std = cover_quality(tmp_cover)
        if not good:
            print('    · 跳过画质差的封面 %s(%s) 亮度%.0f 对比%.0f' % (nick, slug, mean, std))
            os.remove(tmp_cover)
            continue
        os.replace(tmp_cover, os.path.join(IMG_COVER, cover_name))

        if nick not in anchor_index:
            anchor_no = len(anchors) + 1
            avatar_name = 'huya-a%02d.jpg' % anchor_no
            ok = True
            avatar_url = (room.get('avatar180') or '').strip()
            if avatar_url:
                try:
                    save_avatar(fetch(avatar_url), os.path.join(IMG_AVATAR, avatar_name))
                except Exception as exc:  # noqa: BLE001
                    print('    ✗ 头像失败 %s: %s' % (avatar_name, exc))
                    ok = False
            else:
                ok = False
            if not ok:
                # 没有头像就用封面裁一张，保证页面不出现破图
                save_avatar(open(os.path.join(IMG_COVER, cover_name), 'rb').read(),
                            os.path.join(IMG_AVATAR, avatar_name))
            level = 20 + (int(uid[-2:]) % 15 if uid[-2:].isdigit() else anchor_no)
            anchors.append({
                'name': nick,
                'avatar': avatar_name,
                'level': level,
                'fans': int(viewers * 4.2) + 12000,
                'intro': intro or ('%s，正在直播%s。' % (nick, game or '热门内容')),
            })
            anchor_index[nick] = anchor_no

        snapshot_rooms.append({
            'roomNo': str(room.get('profileRoom') or uid),
            'title': title if len(title) <= 40 else title[:38] + '…',
            'category': room['_slug'],
            'anchor': anchor_index[nick],
            'viewers': viewers,
            'likes': max(120, int(viewers * 0.032)),
            'tags': ','.join([t for t in [game, (room.get('recommendTagName') or '').strip()] if t]) or '直播',
            'description': (intro or ('%s 正在直播 %s，房间号 %s。' % (nick, game, uid)))
                           + ' 数据抓取自虎牙公开列表接口，仅作课程演示。',
            'cover': 'img/cover/%s' % cover_name,
        })
        picked.append(room)

    print('[4/4] 生成轮播大图…')
    for slug, need in TARGETS:
        got = len([r for r in picked if r['_slug'] == slug])
        if got < need:
            print('  ⚠ %s 只凑到 %d/%d' % (slug, got, need))
    top = sorted(picked, key=viewers_of, reverse=True)[:4]
    for index, room in enumerate(top, start=1):
        try:
            save_banner(fetch(room['screenshot']),
                        os.path.join(IMG_BANNER, 'banner-%02d.jpg' % index))
        except Exception as exc:  # noqa: BLE001
            print('    ✗ banner-0%d 失败：%s' % (index, exc))

    snapshot = {
        'source': 'https://www.huya.com/cache.php?m=LiveList&do=getLiveListByPage',
        'fetchedAt': time.strftime('%Y-%m-%d %H:%M:%S'),
        'note': '虎牙公开列表接口的真实快照：房间标题、主播名、分类、人气、封面、头像均为抓取结果；'
                '粉丝数与点赞数按人气推算，仅用于课程演示。',
        'anchors': anchors,
        'rooms': snapshot_rooms,
    }
    with open(SNAPSHOT, 'w', encoding='utf-8') as handle:
        json.dump(snapshot, handle, ensure_ascii=False, indent=2)

    print('完成：%d 个主播 / %d 个直播间 → %s' % (len(anchors), len(snapshot_rooms), SNAPSHOT))
    print('分类分布：', ', '.join('%s=%d' % (k, sum(1 for r in snapshot_rooms if r['category'] == k))
                                 for k, _ in TARGETS))


if __name__ == '__main__':
    sys.exit(main())
