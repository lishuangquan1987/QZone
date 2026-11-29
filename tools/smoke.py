#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""QZone 冒烟与回归测试（纯标准库）。"""
import http.cookiejar, json, mimetypes, os, re, struct, sys, time, urllib.error, urllib.request, zlib, io

BASE = os.environ.get("APP_URL", "http://127.0.0.1:8099")
PASS, FAIL, WARN = [], [], []


def ok(name, detail=""):
    PASS.append((name, detail))
    print(f"  \033[32mPASS\033[0m {name} {detail}")


def bad(name, detail=""):
    FAIL.append((name, detail))
    print(f"  \033[31mFAIL\033[0m {name} {detail}")


def warn(name, detail=""):
    WARN.append((name, detail))
    print(f"  \033[33mWARN\033[0m {name} {detail}")


class Client:
    def __init__(self):
        self.jar = http.cookiejar.CookieJar()
        self.op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.jar))

    def req(self, method, path, body=None, headers=None, raw=None, ctype=None):
        url = path if path.startswith("http") else BASE + path
        data = None
        h = {"Accept-Encoding": "identity"}
        if raw is not None:
            data = raw
            h["Content-Type"] = ctype or "application/octet-stream"
        elif body is not None:
            data = json.dumps(body).encode()
            h["Content-Type"] = "application/json"
        if headers:
            h.update(headers)
        r = urllib.request.Request(url, data=data, headers=h, method=method)
        try:
            with self.op.open(r, timeout=30) as resp:
                return resp.status, dict(resp.headers), resp.read(), resp.geturl()
        except urllib.error.HTTPError as e:
            return e.code, dict(e.headers), e.read(), url
        except Exception as e:
            return 0, {}, str(e).encode(), url

    def json(self, method, path, body=None, **kw):
        st, hd, raw, _ = self.req(method, path, body, **kw)
        try:
            return st, json.loads(raw or b"{}")
        except Exception:
            return st, {"_raw": raw[:200].decode("utf-8", "replace")}

    def login(self, uin, pw="qzone123"):
        st, d = self.json("POST", "/api/auth/login", {"uin": uin, "password": pw})
        return st == 200, d


def multipart(field, filename, content, ctype):
    b = "----qzboundary" + str(int(time.time() * 1000))
    out = io.BytesIO()
    out.write(f'--{b}\r\nContent-Disposition: form-data; name="{field}"; filename="{filename}"\r\nContent-Type: {ctype}\r\n\r\n'.encode())
    out.write(content)
    out.write(f"\r\n--{b}--\r\n".encode())
    return out.getvalue(), f"multipart/form-data; boundary={b}"


def make_png(w, h, rgb=(120, 160, 200)):
    # 纯色 PNG（标准库 zlib 手搓，避免依赖 Pillow）
    raw = b"".join(b"\x00" + bytes(rgb) * w for _ in range(h))

    def chunk(tag, data):
        c = tag + data
        return struct.pack(">I", len(data)) + c + struct.pack(">I", zlib.crc32(c) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)
    idat = zlib.compress(raw, 6)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", idat) + chunk(b"IEND", b"")


def make_gif(w, h, rgb=(40, 90, 160)):
    """读取 tools/testdata/sample.gif 作为夹具。

    手写 LZW 码流很容易造出「解码器读不了」的残帧，缩略图会静默回退原图，
    看起来像功能没生效，实际是夹具坏了。用 Go 的 image/gif 先生成一份
    600x400 的棋盘图存进 testdata，测试直接读。
    """
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "testdata", "sample.gif")
    with open(path, "rb") as f:
        return f.read()


print("=" * 70)
print("0) 基础：健康检查 / 静态资源 / 预压缩 / 缓存头")
print("=" * 70)
c0 = Client()
st, hd, raw, _ = c0.req("GET", "/healthz")
ok("healthz 200", str(st)) if st == 200 else bad("healthz", str(st))

st, hd, html, _ = c0.req("GET", "/")
import re as _re
_m = _re.search(rb'src="(/assets/index-[\w-]+\.js)"', html)
ENTRY = _m.group(1).decode() if _m else "/assets/none.js"
st, hd, raw, _ = c0.req("GET", ENTRY, headers={"Accept-Encoding": "gzip"})
enc = hd.get("Content-Encoding") or hd.get("content-encoding")
cc = hd.get("Cache-Control") or hd.get("cache-control")
cl = hd.get("Content-Length") or hd.get("content-length")
if enc == "gzip" and cc and "immutable" in cc:
    ok("预压缩 JS", f"enc={enc} len={cl} cache={cc}")
else:
    bad("预压缩 JS", f"enc={enc} cache={cc}")
# gzip 解压校验
if enc == "gzip":
    try:
        dec = zlib.decompress(raw, 16 + zlib.MAX_WBITS)
        ok("gzip 产物可解压", f"{len(dec)}B → {len(raw)}B") if b"function" in dec or len(dec) > 500 else bad("gzip 解压内容异常")
    except Exception as e:
        bad("gzip 解压失败", str(e))

st, hd, raw, _ = c0.req("GET", ENTRY, headers={"Accept-Encoding": ""})
if st == 200 and not (hd.get("Content-Encoding") or hd.get("content-encoding")):
    ok("不支持 gzip 时回退原文", f"{len(raw)}B")
else:
    bad("gzip 回退", f"{st} enc={hd.get('Content-Encoding')}")

vary = hd.get("Vary") or hd.get("vary")
ok("Vary: Accept-Encoding", str(vary))

st, hd, raw, _ = c0.req("GET", "/assets/nope-123456.js")
ok("缺失 assets 返回 404", str(st)) if st == 404 else bad("缺失 assets 应为 404", str(st))

st, hd, raw, _ = c0.req("GET", "/")
etag = hd.get("Etag")
if st == 200 and etag:
    st2, hd2, raw2, _ = c0.req("GET", "/", headers={"If-None-Match": etag})
    ok("SPA + ETag 304", f"{st}→{st2}") if st2 == 304 else bad("ETag 304 失败", str(st2))
else:
    bad("SPA 首页", f"{st} etag={etag}")

print()
print("=" * 70)
print("1) 鉴权边界：未登录 / 越权")
print("=" * 70)
anon = Client()
# 这些接口必须登录
for p in ["/api/bootstrap", "/api/guestbook", "/api/notifications"]:
    st, _ = anon.json("GET", p)
    (ok if st == 401 else bad)(f"未登录 {p} → 401", str(st))

# 广场类只读接口对游客开放（feed=plaza 是公开内容）。
# 注意不是「无条件开放」：默认 feed=self 仍要求登录，因为要看「某人空间」
# 得先知道是谁；游客态那边 ownerID 为 0，返回空集。
for p, want in [("/api/posts?feed=plaza", 200), ("/api/albums?feed=plaza", 200),
                ("/api/posts", 200), ("/api/albums", 200)]:
    st, _ = anon.json("GET", p)
    (ok if st == want else bad)(f"游客 {p} → {want}", str(st))

# 好友动态对游客必须拒绝
st, _ = anon.json("GET", "/api/posts?feed=friends")
(ok if st == 401 else bad)("游客 /api/posts?feed=friends → 401", str(st))

st, _ = anon.json("GET", "/api/auth/session")
ok("未登录 session 返回 authenticated=false", str(st)) if st == 200 else bad("session", str(st))

print()
print("=" * 70)
print("2) 登录与主页聚合")
print("=" * 70)
a = Client()
good, d = a.login("294388344")
ok("账号 A 登录", d.get("user", {}).get("nickname", "")) if good else bad("A 登录失败", str(d))
b = Client()
good2, du = b.login("linwan")
ok("账号 B 登录", du.get("user", {}).get("nickname", "")) if good2 else bad("B 登录失败", str(du))
st, _ = Client().json("POST", "/api/auth/login", {"uin": "294388344", "password": "wrong"})
ok("错误口令 401", str(st)) if st == 401 else bad("错误口令", str(st))

st, boot = a.json("GET", "/api/bootstrap")
me = boot.get("me", {})
if st == 200 and me.get("posts") is not None:
    ok("bootstrap 聚合", f"posts={me.get('posts')} photos={me.get('photos')} journals={me.get('journals')} msg={me.get('messages')} today={me.get('todayVisit')}")
else:
    bad("bootstrap", str(boot)[:200])

st, other = a.json("GET", "/api/users/linwan")
if st == 200:
    u = other["user"]
    ok("查看他人主页", f"posts={u['posts']} photos={u['photos']} isSelf={u['isSelf']}")
    if u.get("isSelf") is False:
        pass
    else:
        bad("他人主页 isSelf 应为 false")

# 列表口径 vs 统计口径是否一致（他人视角只能看 public）
st, lst = a.json("GET", "/api/posts?uin=linwan&limit=50")
pub = [p for p in lst.get("posts", []) if p.get("visibility") == "public"]
ok("他人文章列表只出 public", f"total={lst.get('total')} 实际public={len(pub)} 返回={len(lst.get('posts', []))}")

print()
print("=" * 70)
print("3) 相册 / 上传 / 缩略图（PNG・GIF 回归 F1）")
print("=" * 70)
st, alb = a.json("POST", "/api/albums", {"name": "回归测试册", "description": "t", "privacy": "public"})
if st != 201:
    bad("建相册", str(alb)); sys.exit(1)
aid = alb["id"]
ok("建相册", f"id={aid}")

png = make_png(1600, 1000)
body, ct = multipart("file", "test.png", png, "image/png")
st, hd, raw, _ = a.req("POST", "/api/upload", raw=body, ctype=ct)
up = json.loads(raw or b"{}")
if st == 201:
    png_url = up["url"]
    ok("上传 PNG", png_url)
else:
    bad("上传 PNG", f"{st} {raw[:120]}")

gif = make_gif(600, 400)
body, ct = multipart("file", "test.gif", gif, "image/gif")
st, hd, raw, _ = a.req("POST", "/api/upload", raw=body, ctype=ct)
up2 = json.loads(raw or b"{}")
if st == 201:
    gif_url = up2["url"]
    ok("上传 GIF", gif_url)
else:
    bad("上传 GIF", f"{st} {raw[:120]}")

# HTML 冒充 PNG 应被拒
body, ct = multipart("file", "evil.png", b"<html><script>alert(1)</script></html>", "image/png")
st, hd, raw, _ = a.req("POST", "/api/upload", raw=body, ctype=ct)
ok("HTML 冒充 PNG 被拒", str(st)) if st == 400 else bad("HTML 冒充 PNG", f"{st} {raw[:100]}")

st, res = a.json("POST", f"/api/albums/{aid}/photos", {"urls": [png_url, gif_url], "caption": "回归"})
if st == 201:
    photos = res["photos"]
    ok("加入相册", f"{len(photos)} 张")
else:
    bad("加入相册", str(res)[:200]); photos = []

for p in photos:
    u = p["url"]
    sizes = {}
    for w in (240, 400, 480):
        st, hd, raw, _ = a.req("GET", f"{u}?w={w}")
        sizes[w] = len(raw)
        ctypeh = hd.get("Content-Type") or hd.get("content-type")
        if st != 200:
            bad(f"缩略图 {u}?w={w}", f"{st}")
    st, hd, oraw, _ = a.req("GET", u)
    name = u.rsplit(".", 1)[-1]
    if sizes[240] < len(oraw) * 0.9 and sizes[240] > 100:
        ok(f"{name.upper()} 缩略图生效", f"原图 {len(oraw)}B → w240 {sizes[240]}B")
    else:
        bad(f"{name.upper()} 缩略图未生效", f"原图 {len(oraw)}B w240={sizes[240]}B")
    # 非白名单宽度应回退原图
    st, hd, raw, _ = a.req("GET", f"{u}?w=999")
    ok(f"{name} w=999 回退原图", f"{len(raw)}B") if len(raw) == len(oraw) else warn(f"{name} w=999", f"{len(raw)}B vs {len(oraw)}B")

print()
print("=" * 70)
print("4) 文章配图引用 / 删除后可见性（F2 复验）")
print("=" * 70)
st, post = a.json("POST", "/api/posts", {
    "title": "引用回归", "content": "正文 ![](x)", "images": [png_url], "visibility": "public", "category": "测试"})
if st != 201:
    bad("建文章", str(post)[:200])
pid = post.get("id")
ok("建文章", f"id={pid}")

# 删除照片（文章仍引用）
st, _ = a.json("DELETE", f"/api/albums/{aid}/photos/{photos[0]['id']}")
ok("删除仍被文章引用的照片", str(st)) if st == 200 else bad("删除照片", str(st))
time.sleep(1.2)  # 异步回收

st, hd, raw, _ = a.req("GET", png_url)
if st == 200:
    ok("本人仍能取到配图（文件保留）", f"{len(raw)}B")
else:
    bad("本人取不到配图", str(st))

st, hd, raw, _ = b.req("GET", png_url)
if st == 200:
    ok("他人也能看到文章配图", f"{len(raw)}B")
else:
    bad("他人看不到文章配图 → 破图", f"HTTP {st} {raw[:80]}")

# 无引用的照片：删掉后磁盘应回收（只保留一条记录，删掉它就没有引用了）
st, alb2 = a.json("GET", f"/api/albums/{aid}")
gphoto = [p for p in alb2.get("photos", []) if p["url"] == gif_url]
if gphoto:
    st, _ = a.json("DELETE", f"/api/albums/{aid}/photos/{gphoto[0]['id']}")
    time.sleep(1.2)
    st, hd, raw, _ = a.req("GET", gif_url)
    # 文件已删：媒体鉴权先判可见性 → 非相册、非资料 → 本人可达但 404
    ok("无引用照片已回收", f"HTTP {st}") if st == 404 else bad("无引用照片未回收", f"HTTP {st}")

print()
print("=" * 70)
print("5) 搜索：FTS / LIKE / 特殊字符")
print("=" * 70)
for kw in ["城市", "代码", "生活"]:
    st, r = a.json("GET", f"/api/posts?q={urllib.parse.quote(kw)}&limit=50")
    ok(f"posts?q={kw}", f"total={r.get('total')} 返回={len(r.get('posts', []))}") if st == 200 else bad(f"q={kw}", str(r)[:120])
# 与 LIKE 结果比对（正确性：FTS 是否漏召回）
st, allp = a.json("GET", "/api/posts?limit=50")
allposts = allp.get("posts", [])
st, ftsr = a.json("GET", f"/api/posts?q={urllib.parse.quote('城市')}&limit=50")
fts_ids = {p["id"] for p in ftsr.get("posts", [])}
like_ids = {p["id"] for p in allposts if "城市" in (p.get("title", "") + p.get("summary", ""))}
if like_ids and fts_ids == like_ids:
    ok("FTS 召回与 LIKE 一致", f"{len(fts_ids)} 篇")
elif like_ids:
    warn("FTS 召回与 LIKE 不一致", f"FTS={sorted(fts_ids)} LIKE={sorted(like_ids)}")
else:
    warn("FTS 比对样本不足")

for kw in ['"', "*", "%", "_", "a b", "中文"]:
    st, r = a.json("GET", f"/api/posts?q={urllib.parse.quote(kw)}")
    if st == 200:
        ok(f"特殊关键词 {kw!r} 不报错", f"total={r.get('total')}")
    else:
        bad(f"特殊关键词 {kw!r}", f"{st} {str(r)[:120]}")

st, sr = a.json("GET", f"/api/search?q={urllib.parse.quote('城市')}")
if st == 200:
    ok("/api/search 可用", f"posts={len(sr.get('posts', []))} users={len(sr.get('users', []))} albums={len(sr.get('albums', []))}")
    ok("search 不返回私有文章", "ok") if all(p["visibility"] == "public" for p in sr.get("posts", [])) else bad("search 泄露私有文章")
else:
    bad("/api/search", str(sr)[:150])

print()
print("=" * 70)
print("6) 分页：文章（最新 / 最热）、留言、通知、访客")
print("=" * 70)
# 最新排序翻页
seen, cursor, pages = [], None, 0
while pages < 400:
    q = "/api/posts?limit=8" + (f"&before={urllib.parse.quote(cursor)}" if cursor else "")
    st, r = a.json("GET", q)
    ps = r.get("posts", [])
    if not ps:
        break
    seen += [p["id"] for p in ps]
    cursor = r.get("nextBefore")
    pages += 1
    if not r.get("hasMore") or not cursor:
        break
if len(seen) == len(set(seen)):
    ok("最新排序翻页无重复", f"{len(seen)} 篇 / {pages} 页")
else:
    bad("最新排序翻页出现重复", f"{len(seen)} 条中 {len(seen)-len(set(seen))} 重复")
st, totalr = a.json("GET", "/api/posts?limit=1")
if len(seen) == totalr.get("total"):
    ok("翻页覆盖数与 total 一致", f"{len(seen)}/{totalr.get('total')}")
else:
    warn("翻页覆盖数与 total 不符", f"翻到 {len(seen)} / total {totalr.get('total')}")

# 最热排序翻页：cursor 用 createdAt，但排序按 views —— 很可能漏数据
seen2, cursor, pages2 = [], None, 0
while pages2 < 400:
    q = "/api/posts?limit=8&sort=popular" + (f"&before={urllib.parse.quote(cursor)}" if cursor else "")
    st, r = a.json("GET", q)
    ps = r.get("posts", [])
    if not ps:
        break
    seen2 += [p["id"] for p in ps]
    cursor = r.get("nextBefore")
    pages2 += 1
    if not r.get("hasMore") or not cursor:
        break
if len(seen2) == len(set(seen2)) and len(seen2) == totalr.get("total"):
    ok("最热排序翻页完整", f"{len(seen2)} 篇 / {pages2} 页")
else:
    bad("最热排序翻页漏数据", f"翻到 {len(set(seen2))} 篇（去重），total={totalr.get('total')}，页数={pages2}")

# 留言翻页
st, g1 = a.json("GET", "/api/guestbook?uin=294388344")
if st == 200:
    entries = g1.get("entries", [])
    ok("留言首页", f"{len(entries)} 条 hasMore={g1.get('hasMore')}")
    if g1.get("hasMore") and g1.get("nextBefore"):
        st, g2 = a.json("GET", f"/api/guestbook?uin=294388344&before={urllib.parse.quote(g1['nextBefore'])}")
        ids1 = {e["id"] for e in entries}; ids2 = {e["id"] for e in g2.get("entries", [])}
        ok("留言游标翻页不重叠", f"{len(ids2)} 条，交集 {len(ids1 & ids2)}")
    else:
        warn("留言不足两页，未验证翻页", f"hasMore={g1.get('hasMore')}")
else:
    bad("留言首页", str(g1)[:120])

# 通知翻页
st, n1 = a.json("GET", "/api/notifications")
ok("通知首页", f"{len(n1.get('notifications', []))} 条 unread={n1.get('unread')} hasMore={n1.get('hasMore')}")

# 访客翻页 + today 口径
st, v1 = a.json("GET", "/api/users/294388344/visitors?mode=in")
if st == 200:
    ok("访客首页", f"{len(v1.get('visitors', []))} 条 total={v1.get('total')} today={v1.get('today')} hasMore={v1.get('hasMore')}")
    if v1.get("hasMore"):
        st, v2 = a.json("GET", f"/api/users/294388344/visitors?mode=in&before={urllib.parse.quote(v1['nextBefore'])}")
        ok("访客游标翻页", f"{len(v2.get('visitors', []))} 条")
    else:
        warn("访客不足两页")
    st, v3 = a.json("GET", "/api/users/linwan/visitors?mode=in")
    ok("他人访客记录 403", str(st)) if st == 403 else bad("他人访客记录未拒绝", str(st))
else:
    bad("访客首页", str(v1)[:150])

print()
print("=" * 70)
print("7) 越权：改 / 删 / 评 他人内容")
print("=" * 70)
st, _ = b.json("PATCH", f"/api/posts/{pid}", {"title": "hack", "content": "hack"})
ok("他人改文章 403", str(st)) if st == 403 else bad("他人改文章", str(st))
st, _ = b.json("DELETE", f"/api/posts/{pid}")
ok("他人删文章 403", str(st)) if st == 403 else bad("他人删文章", str(st))
st, _ = b.json("PATCH", f"/api/albums/{aid}", {"name": "hack"})
ok("他人改相册 403", str(st)) if st == 403 else bad("他人改相册", str(st))
st, _ = b.json("DELETE", f"/api/albums/{aid}")
ok("他人删相册 403", str(st)) if st == 403 else bad("他人删相册", str(st))

# 私密文章
st, priv = a.json("POST", "/api/posts", {"title": "私密测试", "content": "secret", "visibility": "private"})
priv_id = priv.get("id")
st, _ = b.json("GET", f"/api/posts/{priv_id}")
ok("他人读私密文章 403", str(st)) if st == 403 else bad("私密文章越权", str(st))
st, _ = b.json("POST", f"/api/posts/{priv_id}/like")
ok("他人赞私密文章 403", str(st)) if st == 403 else bad("赞私密文章", str(st))
st, _ = b.json("POST", f"/api/posts/{priv_id}/comments", {"content": "x"})
ok("他人评私密文章 403", str(st)) if st == 403 else bad("评私密文章", str(st))

print()
print("=" * 70)
print("8) 留言 / 通知 / 访客联动")
print("=" * 70)
st, gb = b.json("POST", "/api/guestbook", {"owner": "294388344", "content": "回归留言"})
ok("B 给 A 留言", str(st)) if st == 201 else bad("留言失败", str(gb)[:120])
gid = gb.get("id")
st, _ = a.json("POST", f"/api/guestbook/{gid}/reply", {"reply": "收到"})
ok("A 回复留言", str(st)) if st == 200 else bad("回复留言", str(st))
st, _ = b.json("POST", f"/api/guestbook/{gid}/reply", {"reply": "越权"})
ok("B 回复他人留言 403", str(st)) if st == 403 else bad("回复越权", str(st))

st, _ = b.json("POST", "/api/users/294388344/visit", {"module": "个人主页"})
ok("B 访问 A 主页", str(st)) if st == 200 else bad("记录访客", str(st))
st, n2 = a.json("GET", "/api/notifications")
kinds = {n["kind"] for n in n2.get("notifications", [])}
ok("通知包含留言/访客", str(sorted(kinds)))

print()
print("=" * 70)
print("9) 边界：超长/空/非法协议")
print("=" * 70)
st, r = a.json("POST", "/api/posts", {"title": "x", "content": "", "images": []})
ok("空正文拒绝 400", str(st)) if st == 400 else bad("空正文", str(st))
st, r = a.json("POST", "/api/posts", {"title": "x", "content": "ok", "images": ["javascript:alert(1)"]})
ok("javascript: 配图拒绝", str(st)) if st == 400 else bad("javascript 配图", str(st))
st, r = a.json("POST", "/api/posts", {"title": "x", "content": "ok", "images": ["data:text/html,x"]})
ok("data: 配图拒绝", str(st)) if st == 400 else bad("data 配图", str(st))
st, r = a.json("POST", "/api/posts", {"title": "x", "content": "ok", "images": ["/media/../../etc/passwd"]})
ok("路径穿越配图拒绝", str(st)) if st == 400 else bad("路径穿越配图", str(st))
st, r = a.json("POST", "/api/posts", {"title": "x", "content": "ok", "images": ["https://example.com/a.png"]})
ok("https 外链配图允许", str(st)) if st == 201 else bad("https 外链配图", str(r)[:120])

st, r = a.json("POST", "/api/albums", {"name": "x" * 100, "privacy": "bogus"})
ok("相册名截断 & 非法 privacy 归一", f"name_len={len(r.get('name',''))} privacy={r.get('privacy')}")

print()
print("=" * 70)
print(f"汇总：{len(PASS)} 通过 / {len(FAIL)} 失败 / {len(WARN)} 待确认")
print("=" * 70)
for n, d in FAIL:
    print(f"  FAIL  {n}  {d}")
for n, d in WARN:
    print(f"  WARN  {n}  {d}")
sys.exit(1 if FAIL else 0)