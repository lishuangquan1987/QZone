#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""第七轮问题的回归验证（修复后）。"""
import json, os, time, io, struct, zlib, urllib.parse, urllib.error, urllib.request, http.cookiejar

BASE = os.environ.get("APP_URL", "http://127.0.0.1:8100")
UP = os.environ.get("UPLOADS", "C:/Users/李双全/AppData/Local/Temp/qzfix/uploads")
P, F = [], []


def ok(n, d=""):
    P.append(n); print(f"  PASS {n} {d}")


def bad(n, d=""):
    F.append(n); print(f"  FAIL {n} {d}")


class C:
    def __init__(self):
        jar = http.cookiejar.CookieJar()
        self.op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))

    def req(self, m, p, body=None, raw=None, ctype=None, headers=None):
        h = {"Accept-Encoding": "identity"}
        data = None
        if raw is not None:
            data, h["Content-Type"] = raw, ctype or "application/octet-stream"
        elif body is not None:
            data = json.dumps(body).encode(); h["Content-Type"] = "application/json"
        if headers: h.update(headers)
        r = urllib.request.Request(BASE + p, data=data, headers=h, method=m)
        try:
            with self.op.open(r, timeout=30) as resp:
                return resp.status, {k.lower(): v for k, v in resp.headers.items()}, resp.read()
        except urllib.error.HTTPError as e:
            return e.code, {k.lower(): v for k, v in e.headers.items()}, e.read()

    def j(self, m, p, b=None):
        st, h, raw = self.req(m, p, b)
        try:
            return st, json.loads(raw or b"{}")
        except Exception:
            return st, {"_raw": raw[:200].decode("utf-8", "replace")}


def png(w, h, rgb):
    raw = b"".join(b"\x00" + bytes(rgb) * w for _ in range(h))
    def ck(t, d):
        c = t + d
        return struct.pack(">I", len(d)) + c + struct.pack(">I", zlib.crc32(c) & 0xFFFFFFFF)
    return (b"\x89PNG\r\n\x1a\n" + ck(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0))
            + ck(b"IDAT", zlib.compress(raw, 6)) + ck(b"IEND", b""))


def mp(content):
    b = "----b" + str(time.time_ns())
    o = io.BytesIO()
    o.write(f'--{b}\r\nContent-Disposition: form-data; name="file"; filename="x.png"\r\nContent-Type: image/png\r\n\r\n'.encode())
    o.write(content); o.write(f"\r\n--{b}--\r\n".encode())
    return o.getvalue(), f"multipart/form-data; boundary={b}"


A = C(); A.j("POST", "/api/auth/login", {"uin": "294388344", "password": "qzone123"})
B = C(); B.j("POST", "/api/auth/login", {"uin": "linwan", "password": "qzone123"})

print("=" * 66)
print("F1 / F1b / F1c  游标分页")
print("=" * 66)

# 造 12 篇同一秒的文章
created = []
for i in range(12):
    st, p = A.j("POST", "/api/posts", {"title": f"同秒 {i:02d}", "content": "x" * 40, "visibility": "public"})
    if st == 201:
        created.append(p["id"])

for limit in (2, 3, 8):
    seen, cur, pages = [], None, 0
    while pages < 400:
        q = f"/api/posts?limit={limit}" + (f"&before={urllib.parse.quote(cur)}" if cur else "")
        st, r = A.j("GET", q)
        ps = r.get("posts", [])
        if not ps:
            break
        seen += [p["id"] for p in ps]
        cur = r.get("nextBefore")
        pages += 1
        if not r.get("hasMore"):
            break
    st, full = A.j("GET", "/api/posts?limit=50")
    allids = {p["id"] for p in full["posts"]}
    total = full["total"]
    # /api/posts 单页最多 50 条，超过时用 total 判断覆盖数
    if total > len(allids):
        allids = None
    uniq = set(seen)
    dup = len(seen) - len(uniq)
    miss = (allids - uniq) if allids else set()
    if dup == 0 and len(uniq) == total:
        ok(f"limit={limit} 翻页完整", f"{len(uniq)}/{total}，{pages} 页，无重复")
    else:
        bad(f"limit={limit} 翻页", f"唯一 {len(uniq)}/{total}，重复 {dup}，漏 {sorted(miss)[:8]}")

# total 不随翻页变化
st, p1 = A.j("GET", "/api/posts?limit=3")
st, p2 = A.j("GET", f"/api/posts?limit=3&before={urllib.parse.quote(p1['nextBefore'])}")
ok("total 不随翻页递减", f"{p1['total']} → {p2['total']}") if p1["total"] == p2["total"] else bad(
    "total 递减", f"{p1['total']} → {p2['total']}")

# 最热排序
for limit in (2, 5):
    seen, cur, pages = [], None, 0
    while pages < 400:
        q = f"/api/posts?limit={limit}&sort=popular" + (f"&before={urllib.parse.quote(cur)}" if cur else "")
        st, r = A.j("GET", q)
        ps = r.get("posts", [])
        if not ps:
            break
        seen += [p["id"] for p in ps]
        cur = r.get("nextBefore")
        pages += 1
        if not r.get("hasMore"):
            break
    st, tot = A.j("GET", "/api/posts?limit=1")
    if len(set(seen)) == tot["total"] and len(seen) == len(set(seen)):
        ok(f"最热排序 limit={limit} 翻页完整", f"{len(set(seen))}/{tot['total']}")
    else:
        bad(f"最热 limit={limit}", f"{len(set(seen))}/{tot['total']}，重复 {len(seen)-len(set(seen))}")

# 置顶文章不重复
st, p = A.j("GET", "/api/posts?limit=3")
ids = [x["id"] for x in p["posts"]]
pinned_id = next((x["id"] for x in p["posts"] if x["pinned"]), None)
st, p2 = A.j("GET", f"/api/posts?limit=3&before={urllib.parse.quote(p['nextBefore'])}")
ids2 = [x["id"] for x in p2["posts"]]
if pinned_id and pinned_id in ids2:
    bad("置顶文章跨页重复", f"id={pinned_id} 同时出现在第 1、2 页")
else:
    ok("置顶文章不跨页重复", f"pinned={pinned_id}")

print()
print("=" * 66)
print("F2  文章配图对他人可见")
print("=" * 66)
body, ct = mp(png(700, 460, (60, 130, 90)))
st, _, raw = A.req("POST", "/api/upload", raw=body, ctype=ct)
u = json.loads(raw)["url"]
st, post = A.j("POST", "/api/posts", {"title": "正文配图", "content": f"![]({u})",
                                     "images": [u], "cover": u, "visibility": "public"})
print(f"  文章 {post.get('id')} 配图 {u}")
for who, cli in (("本人", A), ("他人", B)):
    st, hd, raw = cli.req("GET", u)
    (ok if st == 200 else bad)(f"{who}读配图", f"{st} {len(raw)}B")
    st2, hd2, r2 = cli.req("GET", u + "?w=240")
    (ok if st2 == 200 else bad)(f"{who}读缩略图", str(st2))
# 匿名仍应 401
st, _, _ = C().req("GET", u)
ok("未登录读配图 401", str(st)) if st == 401 else bad("未登录读配图", str(st))
# 私密文章插图只作者可见
body, ct = mp(png(300, 200, (30, 30, 30)))
st, _, raw = A.req("POST", "/api/upload", raw=body, ctype=ct)
u2 = json.loads(raw)["url"]
st, priv = A.j("POST", "/api/posts", {"title": "私密配图", "content": "x", "images": [u2], "visibility": "private"})
st_b = B.req("GET", u2)[0]
st_a = A.req("GET", u2)[0]
ok("私密文章配图仅作者可见", f"A={st_a} B={st_b}") if (st_a == 200 and st_b == 403) else bad(
    "私密配图可见性", f"A={st_a} B={st_b}")

print()
print("=" * 66)
print("F3  路径校验（任意文件删除）")
print("=" * 66)
# /media/seed/... 本身是合法的出厂素材（种子文章封面就用它），
# 不能拒绝；要保证的是它不会被回收——见本段末尾的删除验证。
for bad_url in ["/media/./seed/avatar-owner.svg", "/media//seed/cover-owner.svg",
                "/media/a/../seed/avatar-linwan.svg",
                "/media/../data/qzone.db"]:
    st, r = A.j("POST", "/api/posts", {"title": "t", "content": "x", "images": [bad_url]})
    (ok if st == 400 else bad)(f"拒绝 {bad_url}", str(st))

# 本人上传的图仍可正常使用
body, ct = mp(png(200, 160, (200, 90, 20)))
st, _, raw = A.req("POST", "/api/upload", raw=body, ctype=ct)
mine = json.loads(raw)["url"]
st, p = A.j("POST", "/api/posts", {"title": "正常图", "content": "x", "images": [mine], "visibility": "private"})
ok("合法 /media 路径仍可用", str(st)) if st == 201 else bad("合法路径", str(st))
st, _ = A.j("DELETE", f"/api/posts/{p['id']}")
time.sleep(1.2)
print(f"  删除文章后文件: {A.req('GET', mine)[0]}（应 404，说明回收仍工作）")

# seed 素材可以被引用，但永远不能被回收
seed_path = os.path.join(UP, "seed", "avatar-owner.svg")
st, sp = A.j("POST", "/api/posts", {"title": "seed", "content": "x",
                                   "images": ["/media/seed/avatar-owner.svg"], "visibility": "private"})
A.j("DELETE", f"/api/posts/{sp['id']}")
time.sleep(1.3)
(ok if os.path.exists(seed_path) else bad)("seed 素材不被回收", "文件仍在")

print()
print("=" * 66)
print("F5  借用相册 / 跨用户引用")
print("=" * 66)
body, ct = mp(png(240, 180, (30, 30, 210)))
st, _, raw = A.req("POST", "/api/upload", raw=body, ctype=ct)
secret = json.loads(raw)["url"]
st, alb = A.j("POST", "/api/albums", {"name": "A私密", "privacy": "private"})
A.j("POST", f"/api/albums/{alb['id']}/photos", {"urls": [secret], "caption": ""})
print(f"  A 私密图 {secret}  B 直取: {B.req('GET', secret)[0]}")
st, balb = B.j("POST", "/api/albums", {"name": "B借用", "privacy": "public"})
st, r = B.j("POST", f"/api/albums/{balb['id']}/photos", {"urls": [secret], "caption": ""})
(ok if st in (400, 403) else bad)("B 无法借用 A 的图", f"{st} {r.get('error', '')}")
if st in (200, 201):
    print(f"    B 取: {B.req('GET', secret)[0]}  ← 200 即越权")

# 跨用户引用：B 用 A 的图当头像，A 删相册不应删文件
body, ct = mp(png(260, 200, (120, 200, 40)))
st, _, raw = A.req("POST", "/api/upload", raw=body, ctype=ct)
shared = json.loads(raw)["url"]
st, alb2 = A.j("POST", "/api/albums", {"name": "共享", "privacy": "public"})
A.j("POST", f"/api/albums/{alb2['id']}/photos", {"urls": [shared], "caption": ""})
st, up = B.j("PATCH", "/api/users/me", {"avatar": shared})
time.sleep(0.2)
A.j("DELETE", f"/api/albums/{alb2['id']}")
time.sleep(1.5)
st_a = A.req("GET", shared)[0]
(ok if st_a == 200 else bad)("他人引用时文件保留", f"A={st_a}")
B.j("PATCH", "/api/users/me", {"avatar": "/media/seed/avatar-linwan.svg"})

# 删除后无人引用 → 回收
A2 = C(); A2.j("POST", "/api/auth/login", {"uin": "294388344", "password": "qzone123"})
body, ct = mp(png(180, 140, (10, 180, 180)))
st, _, raw = A2.req("POST", "/api/upload", raw=body, ctype=ct)
tmp = json.loads(raw)["url"]
st, alb3 = A2.j("POST", "/api/albums", {"name": "回收", "privacy": "public"})
A2.j("POST", f"/api/albums/{alb3['id']}/photos", {"urls": [tmp], "caption": ""})
A2.j("DELETE", f"/api/albums/{alb3['id']}")
time.sleep(1.5)
(ok if A2.req("GET", tmp)[0] == 404 else bad)("无引用文件被回收", str(A2.req("GET", tmp)[0]))

print()
print("=" * 66)
print("F8 / F6 / F7 / 其他")
print("=" * 66)
st, v = A.j("GET", "/api/users/294388344/visitors?mode=in")
st, boot = A.j("GET", "/api/bootstrap")
ok("今日访客口径一致", f"visitors.today={v['today']} bootstrap.todayVisit={boot['me']['todayVisit']}") \
    if v["today"] == boot["me"]["todayVisit"] else bad("today 口径", f"{v['today']} vs {boot['me']['todayVisit']}")

# LIKE 通配符不能透传：直接拼 %kw% 会让 % / _ 变成通配符，搜 "%" 命中全站
for wild in ["%", "_", "%%", "a_b%"]:
    st, r = A.j("GET", f"/api/posts?q={urllib.parse.quote(wild)}&limit=50")
    (ok if r.get("total", 0) < 5 else bad)(f"通配符 {wild!r} 不作为模式", f"total={r.get('total')}")

for kw in ["记录", "梅雨季", "城市"]:
    st, s1 = A.j("GET", f"/api/posts?q={urllib.parse.quote(kw)}&limit=50")
    st, s2 = A.j("GET", f"/api/search?q={urllib.parse.quote(kw)}")
    n1 = {p["id"] for p in s1.get("posts", [])}
    n2 = {p["id"] for p in s2.get("posts", [])}
    (ok if n2 <= n1 else bad)(f"搜索两入口一致 {kw!r}", f"posts={len(n1)} search={len(n2)}")

st, _, page_html = A.req("GET", "/")
import re as _re
_m = _re.search(rb'src="(/assets/index-[\w-]+\.js)"', page_html)
ENTRY = _m.group(1).decode() if _m else "/assets/index.js"
st, hd, _ = A.req("GET", ENTRY, headers={"Accept-Encoding": "gzip"})
v1 = hd.get("vary", "")
st, hd2, _ = A.req("GET", ENTRY, headers={"Accept-Encoding": ""})
v2 = hd2.get("vary", "")
(ok if "Accept-Encoding" in v1 and "Accept-Encoding" in v2 else bad)("Vary 对称", f"gzip={v1!r} plain={v2!r}")

print()
print("=" * 66)
print(f"汇总：{len(P)} 通过 / {len(F)} 失败")
print("=" * 66)
for n in F:
    print("  FAIL", n)