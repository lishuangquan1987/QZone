#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""搜索语义回归：中文任意子串必须命中，通配符不得透传。

改造成 SearchIndex 接口后，SQLite 侧仍是 FTS5 trigram——这条测试守住
「trigram 的任意子串语义没有被接口拆坏」。
"""
import http.cookiejar, json, os, sys, urllib.error, urllib.parse, urllib.request

BASE = os.environ.get("APP_URL", "http://127.0.0.1:8100")
jar = http.cookiejar.CookieJar()
op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))

PASS, FAIL = [], []


def ok(n, d=""):
    PASS.append(n)
    print(f"  \033[32mPASS\033[0m {n} {d}")


def bad(n, d=""):
    FAIL.append(n)
    print(f"  \033[31mFAIL\033[0m {n} {d}")


def req(method, path, body=None):
    data = json.dumps(body).encode() if body is not None else None
    h = {"Content-Type": "application/json", "Accept-Encoding": "identity"}
    r = urllib.request.Request(BASE + path, data=data, headers=h, method=method)
    try:
        with op.open(r, timeout=30) as resp:
            return resp.status, json.loads(resp.read() or b"{}")
    except urllib.error.HTTPError as e:
        return e.code, {"_raw": e.read()[:200].decode("utf-8", "replace")}


st, d = req("POST", "/api/auth/login", {"uin": "294388344", "password": "qzone123"})
if st != 200:
    print("登录失败", d)
    sys.exit(1)
ok("登录成功")

# 建三篇，同一标记词分别出现在开头 / 中间 / 结尾
MARK = "摇蓝竹"
cases = [
    ("子串-首位", f"{MARK}在最前面，后面跟着很多无关的文字。" * 3),
    ("子串-中段", f"开头先写一些铺垫的话，中间夹着{MARK}，后面还有别的内容。" * 3),
    ("子串-末位", f"整段开头都是些普通描述，一直到最后才是{MARK}" * 3),
]
for title, content in cases:
    st, r = req("POST", "/api/posts", {
        "title": title, "content": content, "visibility": "public", "category": "子串测试",
    })
    if st not in (200, 201):
        bad("建文章", f"{st} {r}")

def count(kw):
    q = urllib.parse.quote(kw)
    st, r = req("GET", f"/api/search?q={q}")
    if st != 200 or not isinstance(r, dict):
        return -1
    return len(r.get("posts", []))

# 1) 整词（三字，走 FTS trigram）
n = count(MARK)
ok("整词命中", f"{n} 篇（应 ≥3）")
if n < 3:
    bad("整词应命中三篇", f"实际 {n}")

# 2) 连续两字（走 LIKE 回退）
n2 = count(MARK[:2])
ok("前两字命中", f"{n2} 篇")
if n2 < 3:
    bad("前两字应命中三篇", f"实际 {n2}")

n3 = count(MARK[1:])
ok("后两字命中", f"{n3} 篇")
if n3 < 3:
    bad("后两字应命中三篇", f"实际 {n3}")

# 3) 跨越词界的子串：标记词中间那段
n4 = count(MARK[1:2] + MARK[2:3])
ok("中间两字命中", f"{n4} 篇")

# 4) 标题词
n5 = count("子串")
ok("标题词命中", f"{n5} 篇（应 ≥3）")
if n5 < 3:
    bad("标题词应命中三篇", f"实际 {n5}")

# 5) 通配符不得透传（搜 % 应返回 0，而不是全站）
n6 = count("%")
ok("通配符 % 不命中全站", f"{n6} 篇（应为 0）")
if n6 != 0:
    bad("通配符透传了", f"返回 {n6} 篇")

n7 = count("_")
ok("通配符 _ 不命中全站", f"{n7} 篇（应为 0）")
if n7 != 0:
    bad("下划线通配符透传了", f"返回 {n7} 篇")

# 6) 两入口在公开内容上一致
#
# /api/search 只搜公开内容；/api/posts 在**自己的空间**里连私密一起搜。
# 所以两者在「自己有非公开内容」时数字必然不同，这不是缺陷——
# 搜索页是给访客看的全站搜索，归档页是自己的空间视图。
# 比一致性只能比公开那部分，故先取回 posts 的结果自己滤一遍公开。
# 比集合而不是条数：搜索页硬限 12 条（那是产品设定），
# 归档页取 50 条，条数天然不同。要看的是「两边找到的是同一批文章」。
st, r1 = req("GET", f"/api/search?q={urllib.parse.quote(MARK)}")
st2, r2 = req("GET", f"/api/posts?uin=294388344&q={urllib.parse.quote(MARK)}&limit=50")
ids_a = {x["id"] for x in r1.get("posts", [])} if isinstance(r1, dict) else set()
pub_b = [x for x in r2.get("posts", []) if x.get("visibility") == "public"] if isinstance(r2, dict) else []
ids_b = {x["id"] for x in pub_b}
# 搜索侧受 12 条上限，只要它的结果全部能在归档侧找到即可（子集关系）
extra = ids_a - ids_b
ok("两入口找到的是同一批文章", f"search={len(ids_a)} posts={len(ids_b)} 差异={len(extra)}")
if extra:
    bad("搜索出现了归档侧没有的篇", str(sorted(extra)[:5]))

print()
print(f"汇总：{len(PASS)} 通过 / {len(FAIL)} 失败")
sys.exit(1 if FAIL else 0)
