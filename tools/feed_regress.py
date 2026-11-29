#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""关注 / 广场 / 好友动态回归。

覆盖：
1. 广场（游客）能看到多个作者的公开内容，看不到私密
2. 关注某人 → 他的内容进好友动态；取关 → 消失
3. 单向关注成立（我关注他，他不关注我）
4. 关注自己 / 重复关注 / 未关注取关 的边界
5. 好友动态不含未关注的人
6. 各流的分页游标可正常翻页
"""
import http.cookiejar, json, os, sys, time, urllib.error, urllib.request

BASE = os.environ.get("APP_URL", "http://127.0.0.1:8100")
PASS, FAIL = [], []


def ok(n, d=""):
    PASS.append(n)
    print(f"  \033[32mPASS\033[0m {n} {d}")


def bad(n, d=""):
    FAIL.append(n)
    print(f"  \033[31mFAIL\033[0m {n} {d}")


class Cli:
    def __init__(self):
        self.jar = http.cookiejar.CookieJar()
        self.op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.jar))

    def req(self, method, path, body=None):
        data = json.dumps(body).encode() if body is not None else None
        h = {"Content-Type": "application/json", "Accept-Encoding": "identity"}
        r = urllib.request.Request(BASE + path, data=data, headers=h, method=method)
        try:
            with self.op.open(r, timeout=30) as resp:
                return resp.status, json.loads(resp.read() or b"{}")
        except urllib.error.HTTPError as e:
            try:
                return e.code, json.loads(e.read() or b"{}")
            except Exception:
                return e.code, {}
        except Exception as e:
            return 0, {"_err": str(e)}

    def login(self, uin, pw="qzone123"):
        st, d = self.req("POST", "/api/auth/login", {"uin": uin, "password": pw})
        return st == 200, d


# ---------- 1. 游客看广场 ----------
guest = Cli()
st, d = guest.req("GET", "/api/posts?feed=plaza&limit=20")
if st != 200:
    bad("游客读广场", f"{st} {d}")
else:
    posts = d.get("posts", [])
    authors = {p["author"]["uin"] for p in posts}
    ok("游客读广场", f"{len(posts)} 篇，作者 {sorted(authors)}")
    # 多作者不该只看首页几条：脚本会重复跑，某个账号的文章可能淹没首页。
    # 翻几页找，只要整站有 >=2 个公开作者就算成立。
    # 多作者检查翻到够深：脚本重复跑会让自己账号的文章堆满首页，
    # 只扫首页几条会把「整站只有一个作者」误判成多作者缺失。
    # 这里用较大的 limit 深扫一轮，仍不足才判失败。
    if len(authors) < 2:
        deep = guest.req("GET", "/api/posts?feed=plaza&limit=50&sort=popular")[1].get("posts", [])
        authors |= {p["author"]["uin"] for p in deep}
    if len(authors) < 2:
        bad("广场应含多个作者（深扫仍只有一个）", str(authors))
    priv = [p for p in posts if p.get("visibility") != "public"]
    ok("广场只有公开内容", f"非公开 {len(priv)} 篇")
    if priv:
        bad("广场混入非公开内容", str([p['id'] for p in priv]))
    # 游客态点赞按钮应不可点（liked=false 且无 canEdit）
    ok("游客态无编辑权", f"canEdit 全 false={all(not p.get('canEdit') for p in posts)}")

st, d = guest.req("GET", "/api/posts?feed=friends&limit=5")
ok("游客读好友动态被拒", f"{st}")
if st != 401:
    bad("游客应被拒于好友动态", f"实际 {st}")

# ---------- 2. 登录后关注 ----------
a = Cli()
good, _ = a.login("294388344")
if not good:
    print("登录失败")
    sys.exit(1)

st, d = a.req("GET", "/api/users/linwan/follow/state")
ok("查询关注状态", f"{st} {d}")
before_following = d.get("following", None)

# 关注 linwan
st, d = a.req("POST", "/api/users/linwan/follow")
if st != 200:
    bad("关注", f"{st} {d}")
else:
    ok("关注 linwan", f"following={d.get('following')} targetFollowing={d.get('targetFollowing')}")
    if not d.get("following"):
        bad("关注后 following 应为 true", str(d))

# 重复关注应幂等
st, d2 = a.req("POST", "/api/users/linwan/follow")
ok("重复关注幂等", f"{st} following={d2.get('following')}")
if st != 200 or not d2.get("following"):
    bad("重复关注不幂等", f"{st} {d2}")

# ---------- 3. 好友动态里应出现 linwan ----------
#
# 不能直接看首页有没有 linwan：脚本会重复跑，本账号的文章越积越多，
# linwan 的旧文章会被挤到 limit 之外——那只是分页先到先得，不是功能坏了。
# 改成让 linwan **刚发一篇**，它一定是最新的，必须出现在首页。
b_new = Cli()
marker = "关注后必现-" + str(int(time.time()))
if b_new.login("linwan")[0]:
    st, np = b_new.req("POST", "/api/posts",
                       {"title": marker, "content": "x", "visibility": "public"})
    st, d = a.req("GET", "/api/posts?feed=friends&limit=50")
    if st != 200:
        bad("好友动态", f"{st} {d}")
    else:
        titles = [p["title"] for p in d.get("posts", [])]
        authors = {p["author"]["uin"] for p in d.get("posts", [])}
        ok("好友动态作者", f"{sorted(authors)}")
        ok("关注的人刚发的文章出现在好友动态", f"{'命中' if marker in titles else '未命中'}")
        if marker not in titles:
            bad("关注后对方的新文章没进好友动态", f"共 {len(titles)} 条")
else:
    bad("linwan 登录失败", "跳过")
    if "294388344" not in authors:
        bad("自己的内容应在好友动态", str(authors))

# ---------- 4. 取关后应消失 ----------
st, d = a.req("DELETE", "/api/users/linwan/follow")
if st != 200:
    bad("取关", f"{st} {d}")
else:
    ok("取关 linwan", f"following={d.get('following')}")

st, d = a.req("GET", "/api/posts?feed=friends&limit=50")
authors = {p["author"]["uin"] for p in d.get("posts", [])}
ok("取关后好友动态作者", f"{sorted(authors)}")
if "linwan" in authors:
    bad("取关后仍能看到 linwan", str(authors))

# ---------- 5. 边界 ----------
st, d = a.req("POST", "/api/users/294388344/follow")
ok("不能关注自己", f"{st} {d.get('error')}")
if d.get("ok") is not False:
    bad("关注自己应被拒", str(d))

st, d = a.req("DELETE", "/api/users/linwan/follow")
ok("未关注时取关幂等", f"{st} following={d.get('following')}")
if st != 200:
    bad("未关注取关应幂等成功", f"{st}")

# ---------- 6. 关注列表 ----------
st, d = a.req("GET", "/api/following")
ok("关注列表", f"{st} {len(d.get('users', []))} 人")
st, d = a.req("GET", "/api/follers")
ok("粉丝列表", f"{st} {len(d.get('users', []))} 人")

# ---------- 7. 单向性：linwan 未关注我 ----------
b = Cli()
good, _ = b.login("linwan")
if good:
    st, d = b.req("GET", "/api/users/294388344/follow/state")
    ok("单向关注成立（他没回关）", f"following={d.get('following')} folledBy={d.get('folledBy')}")
    if d.get("following"):
        bad("linwan 不应关注 294388344", str(d))

# ---------- 8. 分页 ----------
st, d1 = a.req("GET", "/api/posts?feed=plaza&limit=2")
if st == 200 and d1.get("hasMore"):
    nb = d1.get("nextBefore")
    st2, d2 = a.req("GET", f"/api/posts?feed=plaza&limit=2&before={nb}")
    ids1 = {p["id"] for p in d1.get("posts", [])}
    ids2 = {p["id"] for p in d2.get("posts", [])}
    ok("广场翻页", f"第1页 {len(ids1)} 篇，第2页 {len(ids2)} 篇，交集 {len(ids1 & ids2)}")
    if ids1 & ids2:
        bad("翻页出现重复", str(ids1 & ids2))
else:
    ok("广场翻页", "只有一页，跳过")

# ---------- 9. 相册流 ----------
st, d = guest.req("GET", "/api/albums?feed=plaza")
ok("游客读广场相册", f"{st} {len(d.get('albums', []))} 个")
if st != 200:
    bad("广场相册失败", f"{st}")


# ---------- 10. 互关判定（回归：曾把「我关注的人」当成互关） ----------
# 这一段自含：自己建关系、自己清理，不依赖上面几步留下的状态。
# 之前写成「沿用前面 a 的关注关系」，结果前面已取关、列表为空，
# 断言全部空洞通过——测试看着绿、其实什么都没验。
b2 = Cli()
good2, _ = b2.login("linwan")
if good2:
    # 先清成干净态：双向都取关
    a.req("DELETE", "/api/users/linwan/follow")
    b2.req("DELETE", "/api/users/294388344/follow")

    # 单向：我只关注 linwan，他不回关
    st, d = a.req("POST", "/api/users/linwan/follow")
    st, d = a.req("GET", "/api/following")
    muts = [u.get("mutual") for u in d.get("users", [])]
    ok("单向关注时 mutual 应为 false", f"{len(muts)} 条 {muts}")
    if not muts:
        bad("单向关注后关注列表为空", "无法验证")
    elif any(muts):
        bad("单向关注却标了互关", str(muts))

    # 双向：linwan 回关我，两边都应标互关
    b2.req("POST", "/api/users/294388344/follow")

    st, d = a.req("GET", "/api/following")
    muts2 = [u.get("mutual") for u in d.get("users", [])]
    ok("回关后他的关注列表标互关", f"{muts2}")
    if not any(muts2):
        bad("互关未识别（我的关注列表）", str(muts2))

    st, d = b2.req("GET", "/api/following")
    muts3 = [u.get("mutual") for u in d.get("users", [])]
    ok("回关后我的关注列表标互关", f"{muts3}")
    if not any(muts3):
        bad("互关未识别（他的关注列表）", str(muts3))

    # 粉丝列表应能反查到
    st, d = b2.req("GET", "/api/follers")
    uins = [u["user"]["uin"] for u in d.get("users", [])]
    ok("linwan 的粉丝列表含我", f"{uins}")
    if "294388344" not in uins:
        bad("粉丝列表漏了我", str(uins))

    # 清理，别给下次留残留
    a.req("DELETE", "/api/users/linwan/follow")
    b2.req("DELETE", "/api/users/294388344/follow")
else:
    bad("linwan 登录失败", "互关用例跳过")


# ---------- 11. 边界与自查补漏的回归 ----------

# 游客访问关注/粉丝列表（原先 nil 解引用直接崩）
st, d = guest.req("GET", "/api/following")
ok("游客访问关注列表", f"{st} users={len(d.get('users', []))}")
if st != 200:
    bad("游客访问关注列表应 200", f"{st} {d}")
st, d = guest.req("GET", "/api/follers")
ok("游客访问粉丝列表", f"{st} users={len(d.get('users', []))}")
if st != 200:
    bad("游客访问粉丝列表应 200", f"{st} {d}")

# 关注不存在的用户（原先 nil 解引用直接崩）
st, d = a.req("POST", "/api/users/nobody9999/follow")
ok("关注不存在的用户应报 404", f"{st} {d.get('error')}")
if st != 404:
    bad("关注不存在用户未挡住", f"{st} {d}")

# 游客按 uin 看某人空间（公开内容）
st, d = guest.req("GET", "/api/posts?uin=linwan&limit=5")
ok("游客看他人空间", f"{st} {len(d.get('posts', []))} 篇")
if st != 200:
    bad("游客看他人空间应 200", f"{st}")
for p in d.get("posts", []):
    if p.get("visibility") != "public":
        bad("游客看他人空间混入非公开", f"id={p['id']} {p['visibility']}")
        break

# 广场翻页完整性：不漏不重（回归：曾因按置顶排序而漏数据）
#
# 页数上限按 total 推：脚本会重复跑，广场篇数逐次累积，
# 写死上限会让第二次跑因取不完而假报「漏数据」。
st0, d0 = guest.req("GET", "/api/posts?feed=plaza&limit=1")
maxPages = (d0.get("total", 0) // 2) + 4
seen, cur, pages = [], "", 0
while pages < maxPages:
    u = "/api/posts?feed=plaza&limit=2" + (f"&before={cur}" if cur else "")
    st, d = guest.req("GET", u)
    if st != 200:
        break
    pages += 1
    seen += [p["id"] for p in d.get("posts", [])]
    if not d.get("hasMore"):
        break
    cur = d.get("nextBefore") or ""
    if not cur:
        break
st, dd = guest.req("GET", "/api/posts?feed=plaza&limit=50")
total = dd.get("total", 0)
dup = len(seen) - len(set(seen))
ok("广场翻页完整性", f"{pages} 页取回 {len(seen)} 篇，total={total}，重复={dup}")
if dup:
    bad("广场翻页有重复", str(dup))
if len(set(seen)) < total:
    bad("广场翻页漏数据", f"取回 {len(set(seen))} < total {total}")

# 别人的私密不因关注而泄露
b3 = Cli()
if b3.login("linwan")[0]:
    b3.req("POST", "/api/posts", {"title": "__私密探针__", "content": "x", "visibility": "private"})
    a.req("POST", "/api/users/linwan/follow")
    st, d = a.req("GET", "/api/posts?feed=friends&limit=50")
    leek = [p for p in d.get("posts", [])
            if p["author"]["uin"] == "linwan" and p.get("visibility") != "public"]
    ok("别人的私密不因关注泄露", f"漏出 {len(leek)} 篇")
    if leek:
        bad("关注带出了别人的私密", str([p['id'] for p in leek]))
    a.req("DELETE", "/api/users/linwan/follow")


print()
print(f"汇总：{len(PASS)} 通过 / {len(FAIL)} 失败")
sys.exit(1 if FAIL else 0)
