#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""翻页回归：游标改 4 段（含纳秒）后，确认不丢、不重、不少。

重点场景：
1. 同秒批量写入（旧实现会「整组跳过」）
2. 置顶项不重复出现（旧实现每页重复一次）
3. total 不随翻页递减
4. 留言板 / 消息 / 访客三处 afterTimeCursor

借 smoke.py 里的 Client（同一套请求封装），只取那段代码执行。
"""
import http.cookiejar, json, os, sys, time, urllib.error, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
BASE_URL = os.environ.get("APP_URL", "http://127.0.0.1:8100")

# 从 smoke.py 里取出 Client 类的源码来执行，避免重写一份请求封装
_src = open(os.path.join(HERE, "smoke.py"), encoding="utf-8").read()
_start = _src.index("class Client:")
_end = _src.index("def multipart(")
_client_src = _src[_start:_end]

_ns = {
    "http": __import__("http"),
    "json": json,
    "urllib": __import__("urllib"),
    "BASE": BASE_URL,
    "os": os,
    "sys": sys,
}
exec(_client_src.replace("BASE", "\"__BASE__\"").replace("__BASE__", BASE_URL), _ns)
Client = _ns["Client"]

PASS, FAIL = [], []


def ok(name, detail=""):
    PASS.append(name)
    print(f"  \033[32mPASS\033[0m {name} {detail}")


def bad(name, detail=""):
    FAIL.append(name)
    print(f"  \033[31mFAIL\033[0m {name} {detail}")


a = Client()
good, d = a.login("294388344", "qzone123")
if not good:
    print("登录失败", d)
    sys.exit(1)
ok("登录成功")

# ---------- 1) 同秒批量写入 12 篇，全部翻到且不重复 ----------
made = []
for i in range(12):
    st, r = a.json("POST", "/api/posts", {
        "title": f"同秒回归 {i:02d}", "content": "x" * 30, "visibility": "public", "category": "测试",
    })
    if st not in (200, 201):
        bad("建文章", f"{st} {r}")
        break
    made.append(r.get("id"))
time.sleep(0.3)

seen, total_reported, pages = [], None, 0
before = ""
for _ in range(15):
    q = "/api/posts?uin=294388344&pageSize=3" + (f"&before={before}" if before else "")
    st, r = a.json("GET", q)
    if st != 200:
        bad("翻页请求", f"{st} {r}")
        break
    pages += 1
    if total_reported is None:
        total_reported = r.get("total")
    seen += [p["id"] for p in r.get("posts", [])]
    if not r.get("hasMore"):
        break
    before = r.get("nextBefore", "")
    if not before:
        bad("hasMore 为真但 nextBefore 空", "")
        break

dup = len(seen) - len(set(seen))
missing = [i for i in made if i not in seen]
ok(f"文章翻页 {pages} 页取回 {len(seen)} 篇", f"重复 {dup} 漏 {len(missing)}")
if dup:
    bad("翻页重复", f"{dup} 篇")
if missing:
    bad("翻页漏记录", f"缺 {missing}")
if total_reported is not None and total_reported < len(seen):
    bad("total 随翻页递减", f"total={total_reported} 取回={len(seen)}")

# ---------- 2) 置顶项不重复 ----------
st, r = a.json("POST", "/api/posts", {"title": "置顶回归", "content": "置顶正文", "visibility": "public", "pinned": True})
pin_id = r.get("id") if isinstance(r, dict) else None
if pin_id:
    seen2, before2, pages2 = [], "", 0
    for _ in range(15):
        q = "/api/posts?uin=294388344&pageSize=3" + (f"&before={before2}" if before2 else "")
        st, r = a.json("GET", q)
        if st != 200:
            break
        pages2 += 1
        seen2 += [p["id"] for p in r.get("posts", [])]
        if not r.get("hasMore"):
            break
        before2 = r.get("nextBefore", "")
        if not before2:
            break
    cnt = seen2.count(pin_id)
    ok(f"置顶项翻页出现 {cnt} 次", f"共 {pages2} 页")
    if cnt != 1:
        bad("置顶项重复", f"{cnt} 次")
else:
    bad("建置顶文章失败", str(r))

# ---------- 3) 留言板翻页 ----------
for i in range(6):
    a.json("POST", "/api/guestbook", {"owner": "294388344", "content": f"翻页留言 {i}"})
rows3, before3, pages3 = [], "", 0
for _ in range(12):
    q = "/api/guestbook?owner=294388344" + (f"&before={before3}" if before3 else "")
    st, r = a.json("GET", q)
    if st != 200:
        bad("留言翻页", f"{st} {r}")
        break
    pages3 += 1
    rows3 += [e["id"] for e in r.get("entries", [])]
    if not r.get("hasMore"):
        break
    before3 = r.get("nextBefore", "")
    if not before3:
        break
d3 = len(rows3) - len(set(rows3))
ok(f"留言翻页 {pages3} 页取回 {len(rows3)} 条", f"重复 {d3}")
if d3:
    bad("留言翻页重复", f"{d3}")

# ---------- 4) 消息翻页 ----------
rows4, before4, pages4 = [], "", 0
for _ in range(10):
    q = "/api/notifications" + (f"?before={before4}" if before4 else "")
    st, r = a.json("GET", q)
    if st != 200:
        bad("消息翻页", f"{st} {r}")
        break
    pages4 += 1
    rows4 += [n["id"] for n in r.get("notifications", [])]
    if not r.get("hasMore"):
        break
    before4 = r.get("nextBefore", "")
    if not before4:
        break
d4 = len(rows4) - len(set(rows4))
ok(f"消息翻页 {pages4} 页取回 {len(rows4)} 条", f"重复 {d4}")
if d4:
    bad("消息翻页重复", f"{d4}")

# ---------- 5) 访客翻页 ----------
rows5, before5, pages5 = [], "", 0
for _ in range(10):
    q = "/api/users/294388344/visitors" + (f"?before={before5}" if before5 else "")
    st, r = a.json("GET", q)
    if st != 200:
        bad("访客翻页", f"{st} {r}")
        break
    pages5 += 1
    rows5 += [v["author"]["uin"] for v in r.get("visitors", [])]
    if not r.get("hasMore"):
        break
    before5 = r.get("nextBefore", "")
    if not before5:
        break
ok(f"访客翻页 {pages5} 页取回 {len(rows5)} 条")

print()
print(f"汇总：{len(PASS)} 通过 / {len(FAIL)} 失败")
sys.exit(1 if FAIL else 0)
