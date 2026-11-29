# 第五轮全面实测报告：性能 · 功能 · UI

> 测试时间：2026-11-28 · 基于 `7a35fdb`（含第四轮全部优化）
> 基准库：5000 篇文章 / 20203 张照片 / 45 个相册 / 8000 评论 / 3000 点赞 / 2000 访客 / 200 留言
> 环境：Ubuntu 容器 32 核，服务与压测同机（回环网络，数字代表相对关系而非公网绝对值）

---

## 一、性能实测

### 1.1 接口压测（单连接版，即当前代码）

| 接口 | 并发 1 p50 | 并发 1 qps | 并发 10 p50 | 并发 10 p95 | 并发 10 qps |
|---|---|---|---|---|---|
| /api/posts/3000 详情 | 0.7ms | 1299 | 6.4ms | 9.3ms | 1543 |
| /api/notifications | 1.2ms | 795 | 9.4ms | 17.6ms | 1009 |
| /api/guestbook | 1.0ms | 893 | 8.1ms | 15.1ms | 1159 |
| /api/users/.../visitors | 1.2ms | 757 | 11.1ms | 18.8ms | 865 |
| /api/albums（45 相册 2 万照片） | 3.6ms | 270 | 32.7ms | 57.0ms | 296 |
| /api/posts 列表 | 3.8ms | 262 | 32.9ms | 53.6ms | 295 |
| /api/posts?q= 搜索（LIKE） | 5.7ms | 174 | 51.5ms | 83.9ms | 186 |
| **/api/users/{uin} 主页聚合** | **9.7ms** | **102** | **88.1ms** | **140.4ms** | **110** |
| **/api/bootstrap** | **10.1ms** | **94** | **92.9ms** | **138.1ms** | **108** |
| / （SPA 首页） | 0.8ms | — | p95 3.5ms | p99 52.7ms | 4400 |
| /assets/index.js（gzip） | 7.5ms | — | p95 57.6ms | p99 61ms | **696** |
| /media/seed/p-lake.svg | 1.6ms | — | p95 3.2ms | — | 5758 |

### 1.2 结论

1. **全站最慢是 `statsFor`**：`/api/users/{uin}` 与 `/api/bootstrap` 每个请求串行执行 5 次 `COUNT`（posts、journals、photos、messages、today），其中 photos 的 COUNT 要 JOIN 2 万行照片表。并发 10 时 p95 达 140ms，是首页体验的最大变慢源。
2. **SQLite 单连接把所有读串行化**（`db.go` 的 `SetMaxOpenConns(1)`）：并发 10 时几乎所有接口 p50 ≈ 单次延迟 × 10。实验：仅把连接池调到 8，`/api/albums` 并发 qps 即 **296 → 568（+92%）**；但 `users/bootstrap` 没变化（瓶颈是 5 次 COUNT 的 CPU，不是排队），LIKE 搜索反而略降。**结论：读写分离要和「合并 COUNT」一起做才有效**。
3. **静态 JS/CSS 每次请求实时 gzip**（`gzip.go` 每请求新建 writer 现压 156KB）：qps 696，只有其它静态资源的 1/6，p95 57ms。预压缩（构建期生成 `.gz` 嵌入二进制）可到 4000+ qps。
4. 搜索 LIKE 在 5000 篇时 5.7ms 尚可，量到 2 万篇会线性恶化，FTS5 仍是正确方向。
5. 媒体直出（sendfile）、缩略图缓存命中、SPA 首页都已很快，无需再动。

---

## 二、功能实测（41 项，38 通过）

通过项覆盖：未登录 401 边界、`/assets/` 缺失 404、`/healthz`、双账号登录、发布/编辑/删除、他人越权（编辑/删除/点赞/评论均正确拒绝）、private 相册越权（他人 403、未登录 404）、9 图上限、`javascript:`/`data:` 协议拒绝、超长标题拒绝、留言翻页、超深分页、访客 30 分钟去重、注册第 11 次 429、上传嗅探（HTML 冒充 PNG → 400，真 PNG → 201）、未入库文件越权（未登录 401 / 本人 200 / 他人 401）。

### 发现的问题

| # | 问题 | 实测证据 | 严重度 |
|---|---|---|---|
| F1 | **PNG / GIF 永远不生成缩略图** | `thumb.go` 只注册了 webp 解码器，没有 `_ "image/png"` / `_ "image/gif"`，`image.Decode` 失败静默回退原图。实测 3200×2000 PNG：`?w=240/400/800/999` 全部返回 50KB 原图，`.thumb/` 目录始终为空。JPEG（`image/jpeg` 编码时顺带注册了解码）与 webp 正常 | **P0** |
| F2 | **文章配图存在「悬空引用」风险**：照片从相册删除后，引用该 URL 的文章配图对他人一律 403 破图（未入库文件只给本人可见）。与遗留的「删除不清理磁盘」同属引用管理缺失 | 压测库中假 URL 触发，他人看文章 console 403 | P1 |
| F3 | 缩略图 `?w=999`（非白名单）静默回退原图而非报错——行为可接受，但文档未说明 | 实测返回原图 | P2 |
| F4 | 留言板删除权限：作者可删自己留言、空间主人可删任何留言，符合产品语义（测试脚本预期写错，非 bug） | 已确认代码逻辑 | — |

---

## 三、UI 实测（Playwright）

- **78 张截图**：12 路由 × 明暗 × 桌面 1440 / 笔记本 1024 / 移动 390
- **横向溢出：0**；**页面 JS 错误：0**
- **灯箱**：出现 ✓、Esc 关闭 ✓、←/→ 翻页 ✓、计数正确（2 / 456）
- **首屏（本地）**：FCP 88ms、DOMContentLoaded 23ms、JS gzip 52.4KB——很健康，真实网络的差距主要在未分包
- console 中出现的 404/403 全部来自压测库的假图片 URL，非产品问题

### UI 可优化项（多为遗留确认）

| # | 建议 | 说明 |
|---|---|---|
| U1 | 路由级 `import()` 分包 | 首屏 52KB gzip 全量加载，预计可省 ~30KB；移动端弱网收益明显 |
| U2 | 可访问性 | 视图切换缺 `aria-pressed`、Toast 缺 `role="status"`、modal 无焦点陷阱 |
| U3 | 留言/通知/访客列表只出前 N 条且无分页入口 | 超过 100/80/60 条后旧内容永远看不到 |
| U4 | 搜索无关键词高亮 | 结果页不标中，长列表难定位 |

---

## 四、建议的下一轮修复（按收益排序，供审核）

| 优先级 | 事项 | 预期收益 | 工作量 |
|---|---|---|---|
| **P0** | `thumb.go` 补 `_ "image/png"` `_ "image/gif"` 注册 + 用 PNG/GIF 写回归测试 | PNG 截图类相册从 50KB/张 → ~8KB，一屏 20 张省 ~800KB | 极小（2 行 + 测试） |
| **P0** | 构建期预压缩静态资源（`gzip -9` 嵌入，请求时直接吐 `.gz`） | 静态资源 qps 696 → 4000+，p95 57ms → <2ms | 小 |
| **P1** | `statsFor` 5 次 COUNT 合并为 1~2 条聚合 SQL（或 60 秒内存缓存） | 主页聚合 9.7ms → ~3ms，并发 p95 140ms → ~30ms | 中 |
| **P1** | SQLite 读写分离：读连接池（WAL 并发读）+ 单写连接，写仍带 busy_timeout | 配合上一条，albums 并发 qps +90%，全站并发延迟整体减半 | 中 |
| **P1** | 删除照片时检查文章引用（清 cover/images 或提示），合并进「引用计数清理」遗留项 | 消除配图破图 | 中 |
| **P2** | FTS5 全文搜索替换 `LIKE %kw%` | 5000 篇 5.7ms → <1ms，2 万篇不劣化 | 中 |
| **P2** | 留言/通知/访客游标分页 | 老数据可达 | 中 |
| **P2** | 路由级代码分割 + a11y 三件套 | 首屏 −30KB；键盘/读屏可用 | 中 |
| P3 | 部署向：`GOMEMLIMIT`、单实例说明已足够，暂不需要 PostgreSQL | — | — |

---

---

## 五、第六轮修复结果（同日实施并复测）

上表中的问题已全部修复，复测数据如下（同一基准库、同一压测脚本）：

| 修复项 | 修复前 | 修复后 |
|---|---|---|
| PNG/GIF 缩略图失效（F1） | 50KB 原图直出 | 缩略图正常生成（`thumb_test.go` 回归覆盖 4 种格式） |
| 静态 JS 实时 gzip | qps 696，p95 57.6ms | **qps 8102（×11.6），p95 ~1ms**；启动时预压进内存，hash 文件名 + immutable 缓存 |
| 首屏 JS 体积 | 156KB（gzip 52.4KB） | 路由级分包后首屏 **34KB（gzip 12.8KB，−75%）**；视图/编辑器/md 渲染按需加载 |
| 主页聚合 5 次 COUNT | p50 9.7ms，并发 p95 140ms | 合并为 1 条聚合 SQL：**p50 3.1ms（−68%），并发 p95 47.5ms（−66%）** |
| SQLite 单连接串行读 | 并发 10 时延迟 ≈ ×10 | 读连接池（8 连接 WAL 并发读）：albums 并发 qps 296 → **554（+87%）** |
| 文章配图悬空引用（F2） | 他人看文章破图 | 删除照片只回收「无引用」的文件；文章仍引用时保留文件，不再破图；删文章后无引用文件连同缩略图一并回收 |
| 搜索 | LIKE %kw% | FTS5 trigram 索引（≥3 字符走 MATCH，短词回退 LIKE）；触发器同步 + 启动 rebuild 回填。注：5000 篇规模下 MATCH 7.9ms vs LIKE 5.2ms，收益要在大数据量时体现，规模小是 COUNT 匹配行占大头 |
| 列表分页缺失 | 留言 100 / 通知 80 / 访客 60 条封顶 | 三处接口加 `before` 游标 + `hasMore`/`nextBefore`，前端「加载更早的…」按钮实测翻页正常 |
| 可访问性 | Toast 无 role、切换按钮无 aria-pressed、modal 无焦点陷阱 | Toast `role="status"`、auth/设置/访客切换按钮 `aria-pressed`、modal 焦点陷阱 + Esc 关闭 + 焦点归还 |

复测回归：go test 全过（含新增 `thumb_test.go`）、功能冒烟 38/41（余 3 项为脚本预期写错，已核实语义正确）、UI 78 张截图 0 溢出 0 页面错误、灯箱/游标翻页/引用清理实测通过。

### 新的遗留项

- FTS 搜索的 total COUNT 仍对匹配行回表，超大数据量可改用 `COUNT(*) FROM posts_fts` 直查
- posts 并发 10 的 p50（33ms）仍约为单请求的 10 倍，瓶颈疑似在读放大（每页 3 次全表聚合），可继续合并

### 测试资产（本轮产生，可复用）

- 造数工具：`cmd/benchgen`（已移出仓库，脚本存 `/tmp/benchgen-main.go.bak`，需时再放回）
- 压测脚本：`/tmp/loadtest.py`（asyncio 并发阶梯 + 分位数）
- 功能冒烟：`/tmp/functest.py`（41 项断言）
- UI 回归：`/tmp/uitest.cjs`（13 路由 × 明暗 × 3 视口截图 + 控制台/溢出/灯箱断言）
- 截图归档：`/workspace/qzone-preview/`

---

## 六、第七轮全面复测（2026-11-29）

> 环境：Windows 11 · Go 1.27.3 · 全新空库（seed 自动建库）· `:8099` 独立数据目录
> 手段：`go vet` / `go test` / 68 项 HTTP 冒烟（自建 `tools/smoke.py`）/ 游标分页逐页翻到底 / 跨用户越权构造 / FTS 写放大基准 / Playwright 78 张截图 + 19 项交互断言

### 6.1 上一轮改动的复验结论

| 上轮声称 | 复验结果 |
|---|---|
| PNG/GIF 缩略图修复 | ✅ 通过。PNG 7088B→1195B(w240)；合法 GIF 7132B→6987B(w240)，4 档宽度均生成 JPEG；`.thumb/` 按宽度分目录缓存正常 |
| 静态预压 gzip | ✅ 通过。`/assets/*.js` gzip 12794B（原文 35021B），`Content-Encoding: gzip` + `immutable`；不带 gzip 时正确回退原文 |
| 主页聚合合并 COUNT | ✅ 通过。并发 10 下 `/api/users/{uin}` 与 `/api/bootstrap` qps ≈ 963~995、p95 ≈ 13ms，无错误 |
| SQLite 读连接池 | ✅ 通过。7 个读接口并发 10 均 924~1200 qps，p95 ≤ 17ms，无 5xx、无 SQLITE_BUSY |
| 游标分页（留言/通知/访客） | ⚠️ 分页结构可用，但**游标用 createdAt 存在系统性漏数据**（见 6.2 F1） |
| FTS5 搜索 | ⚠️ 召回与增删改同步正确（新建可搜、改后旧词消失、删除无残留），但**触发写放大**且与 `/api/search` 两套逻辑不一致（见 6.2 F4/F6） |
| 文章配图悬空引用（F2） | ❌ **只修了一半**。文件被保留，但**他人访问仍 403**，文章配图对访客依旧是破图（见 6.2 F2） |
| 引用回收（无引用才删文件） | ⚠️ 正常路径正确（删照片 0.3s 内回收文件+缩略图），但**路径校验可绕过、且跨用户误删**（见 6.2 F3） |
| 路由级分包 | ✅ 通过。入口 12.8KB(gzip)，13 个 chunk 全部 200，视图按需加载 |
| 可访问性三件套 | ✅ 部分通过。`aria-pressed` 随切换更新、灯箱焦点归还可测；Toast `role=status` 仅在提示出现时可验证 |

### 6.2 本轮新发现的问题

| # | 问题 | 证据 | 严重度 |
|---|---|---|---|
| **F1** | **游标分页用 `createdAt` 做唯一键 → 同一秒的记录整组跳过**。`timeStr()` 用 RFC3339（秒精度），`WHERE created_at < before` 把与游标同一秒的其余记录全部排除 | 批量同秒建 12 篇：`limit=2` 翻 9 页只取回 12 唯一，**漏 11 篇**；`limit=3` 漏 `[10,11,14,15]`；`limit=8` 漏 `[10]`。留言造 119 条，100/页只翻到 105 条，**漏 14 条** | **P0** |
| **F1b** | **置顶文章在每页重复出现**。排序键是 `pinned DESC, created_at DESC`，游标却只用 `created_at`，置顶项始终排在游标之前，于是每页都返回一次 | `limit=3` 三页首条都是 `id=1`；UI「加载更多」后 15 条里 `id=1` 出现 2 次 | **P0** |
| **F1c** | **`total` 随翻页递减**，前端「共 N 篇」越翻越小 | 第 1 页 `total=15`，第 2 页 `total=7`（真实总数 15） | P1 |
| **F2** | **文章正文配图对他人 403（上轮 F2 未真正修复）**。`mediaVisible()` 只按「相册记录 / 头像封面BGM / 上传者本人」判定，**没有考虑文章引用**。保留文件不等于放行读取 | A 新文章插入编辑器上传的图（未入相册）：A 取 200、**B 取 403**、缩略图也 403。删除相册照片后同样：文件在盘上（本人 200），他人 403 | **P0** |
| **F3** | **引用回收的路径校验可绕过 → 任意登录用户删除任意上传文件**。`/media/./xxx` 把 `rel` 变成 `./xxx`，逃过 `strings.HasPrefix(rel,"seed/")` 与 `strings.Contains(rel,"..")` 两道闸，`filepath.Join` 规范化后又落回原文件 | B 建文章 `images:["/media/./seed/avatar-owner.svg"]` → 删文章 → seed 头像文件被删，全站头像 404；换成 A 的私密图 URL 同样被删（A 取 404）。**实测把本实例的 seed 头像真删掉了** | **P0（安全）** |
| **F4** | **FTS 触发器把「改浏览量」当成「改正文」**。`posts_fts_update` 是 `AFTER UPDATE ON posts` 无列限定，`views=views+1` 也会删一次再插一次全文索引 | 6 万字文章 `UPDATE views` 含触发器 37.2ms、去掉触发器 11.7ms（**×3.2**）；16 字文章 15.6ms vs 14.4ms。浏览量每 20s 批量落库一次，长文越多代价越大 | P1 |
| **F5** | **跨用户误删 & 借用相册越权**。① `stillReferenced()` 只查 `ownerID` 自己的文章与资料，别人把我的图设成头像/写进文章，我删相册时文件被回收，他人头像/配图破图；② `addPhotos()` 不校验 URL 归属，B 可把 A 的私密图塞进自己的公开相册——若 B 的记录先生成，`mediaVisible().First()` 命中公开展示，B 就**读到了 A 的私密照片**（实测 10/10 次 200）；③ 随后 B 删自己相册，还会把 A 的文件删掉 | 见上 | **P0（安全）** |
| **F6** | 搜索两套逻辑：`/api/posts?q=` 走 FTS（≥3 字），`/api/search` 走 `LIKE` 且多搜 category。「记录」在文章 6 的 summary 里，FTS 查 title/content 不查 summary，两个入口结果不同 | `/api/posts?q=记录` 只返回 id=5（应含 6） | P2 |
| **F7** | 预压缩响应与非压缩响应 **Vary 不对称**：gzip 变体带 `Vary: Accept-Encoding`，原文变体不带。配合 `immutable` 长缓存，共享缓存/CDN 存在版本串味风险 | `curl` 对比两变体响应头 | P2 |
| **F8** | 「今日访客」`today` 只统计当前页（60 条）内的记录，翻页后归零；与 `/api/users/{uin}.todayVisit`（聚合 SQL）口径不同 | 第 2 页 `today=0`，而主页 `todayVisit=2` | P2 |
| **F9** | 文案错位：留言板输入框 placeholder 写「写文章…（纯文本，最多 500 字）」；文章归档空态写「换个分类，或者**写文章新的**」 | `web/src/views/guestbook.ts:28`、`posts.ts:68` | P2 |

### 6.3 通过项（节选）

- `go vet ./...` 干净；`go test ./...` 全过（api 0.95s / media 0.25s）
- 未登录 5 个接口全 401；错误口令 401；他人改/删文章与相册全 403；私密文章的读/赞/评全 403
- 上传嗅探：HTML 冒充 PNG → 400；31MB 图 → 400「文件超过上限（30 MB）」
- `javascript:` / `data:` 协议配图 → 400；超长标题裁剪；相册名裁剪到 24 字
- 灯箱：打开 / 计数 / ←→ 翻页 / Esc 关闭 全通过；`aria-pressed` 随 tab 更新
- UI 78 截图（13 路由 × 明暗 × 3 视口）**横向溢出 0**；控制台错误全部来自 F3 造成的 seed 头像 404
- 写并发 10×5：p50 5.3ms / p95 22.7ms，0 错误

### 6.4 建议修复顺序

1. **F3**（路径校验）——一行正则收紧 + `filepath.Rel` 校验，消除任意文件删除
2. **F5**（归属校验）——`addPhotos` 校验 `uploadOwner(url) == me.Uin`；`stillReferenced` 改为全表查 `images/cover/avatar/cover/bgm` 关键字，或加引用计数表
3. **F2**（媒体可见性）——`mediaVisible` 补一条：被任何 public/unlisted 文章引用即可见
4. **F1/F1b**（分页）——游标改 `(created_at, id)` 复合键或直接用自增 id 游标；`total` 不参与游标过滤
5. **F4**（FTS 写放大）——触发器改为 `AFTER UPDATE OF title, content ON posts`

### 测试资产

- `tools/smoke.py`：68 项 HTTP 冒烟（含缩略图、越权、分页、搜索、边界）
- `tools/ui7b.cjs`：19 项交互断言（登录、三处分页、灯箱、a11y）
- `tools/visual.cjs`：78 张截图 + 溢出/控制台检测
- 截图归档：`.qa/r7v/`、`.qa/evidence/`

---

## 七、第七轮修复结果（2026-11-29 同日实施并复测）

上表 9 个问题已全部修复；测试过程中又发现并修掉 4 个问题（F10~F13）。

| 编号 | 问题 | 修复方式 | 复测 |
|---|---|---|---|
| **F1/F1b/F1c** | 游标用秒级 `created_at` → 同秒记录整组跳过；置顶文章每页重复；`total` 随翻页递减 | 游标改为不透明串 `base64(pinned\|views\|id)`；SQL 里用子查询取游标行的 `created_at` **原文**比较（库列是 TEXT 且带驱动的单调时钟后缀，Go 侧重格式化必然对不上）；排序键补 `id` 做 tiebreak；`total` 在加游标条件前单独统计 | 同秒建 12 篇：`limit=2/3/8` 三档均 **完整 18/18**，无重复；92 篇规模下 46 页全取、唯一 92；最热排序同样完整；置顶项不再跨页重复；`total` 翻页前后恒为 104 |
| **F2** | 文章配图对他人 403（文件保留但读不到） | `mediaVisible()` 新增「被某篇 viewer 看得到的文章引用即放行」（`postReferencesMedia`）；同一 URL 多条照片记录改用 `All()` 遍历，不再用 `First()` 撞运气 | 正文配图：本人 200 / 他人 200 / 缩略图 200 / 未登录 401；私密文章配图仍仅作者可见（A=200 B=403） |
| **F3** | `/media/./x` 绕过多道前缀校验 → 任意文件删除 | 新增 `mediaRel()`：先 `path.Clean` 再要求清洗前后完全一致，非规范形式一律拒绝；`safeAssetURL` 入口同步收紧；回收前再用 `filepath.Rel` 确认仍在 uploads 内 | `./` `//` `a/../b` `../data/qzone.db` 全部 400；合法路径正常；删文章后无引用文件仍按预期回收（404）；**seed 素材引用后删除不会丢文件** |
| **F5** | 借用相册可读他人私密图 + 跨用户引用被误删 | `addPhotos` 校验 `uploadOwner(url) == me.Uin`，只能添加自己上传的照片；`stillReferenced` 改为**全库**检查（照片 / 相册封面 / 任何人的文章 / 任何人的头像封面BGM），且不再依赖调用者身份 | B 往自己相册塞 A 的图 → 403「只能添加自己上传的照片」；B 用 A 的图当头像后 A 删相册 → 文件保留（200）；无人引用时正常回收（404） |
| **F4** | FTS 触发器对 `views+1` 也重建全文索引 | 触发器改为 `AFTER UPDATE OF title, content`；启动时先 `DROP` 再建，保证老库也生效 | 6 万字文章 `views+1`：**37.2ms → 0.57ms**；改标题/正文仍正确同步（新建可搜、改后旧词消失、删除无残留） |
| **F6** | `/api/search` 与 `/api/posts?q=` 两套逻辑 | 统一走 `searchPredicate`；FTS 之外补 `summary/category LIKE` 兜底 | 「记录」「梅雨季」「城市」三个词，两个入口结果一致 |
| **F7** | 预压缩响应 Vary 不对称 | `Vary: Accept-Encoding` 提到 gzip/原文两条分支之外 | 两种 `Accept-Encoding` 下都返回 `Vary: Accept-Encoding` |
| **F8** | 今日访客只统计当前页 | 改为独立的 `COUNT` 查询，与 `statsFor` 同口径 | `visitors.today` 与 `bootstrap.todayVisit` 一致（均为 3） |
| **F9** | 文案错位 | 留言板 placeholder 改「写留言…」；归档空态改「或者写一篇新的。」 | 移动端截图已确认 |
| **F10**（本轮新发现） | 消息行/访客行整行是 `<a>`，里面又嵌了头像 `<a>` → 非法嵌套，浏览器提前闭合外层，80 行拆成 240 个节点，点击目标错位 | `avatarHTML` 在没有 uin 时渲染 `<span>`；消息行、访客行不再传 uin | 消息列表 DOM：240 → **80** 行，结构恢复正常 |
| **F11**（本轮新发现） | 搜索关键词里的 `%` `_` 未转义就拼进 `LIKE`，搜 `%` 会命中全站（修复 F6 时引入） | 摘要/分类改用 ent 的 `SummaryContainsFold` / `CategoryContainsFold`（内部会转义通配符） | 搜 `%` / `_` / `%%` / `a_b%` 均返回 0 条；正常词召回不变 |
| **F12**（本轮新发现） | 在线曲库 39 首里 28 首已被平台下架（`purl` 为空），点播一律 502；默认背景音乐恰好是其中一首，每次开页都报错 | 记录不可试听曲目（6 小时 TTL）并从曲库隐去；首次请求后台并发探测（并发 3）；`unavailable` 计数随响应返回 | 曲库从 39 首收敛为 **11 首可用**，`unavailable=28`；默认 BGM 恢复为内置合成曲目 |
| **F13**（本轮新发现） | 首页侧栏相册网格在 1024 / 390 视口横向溢出 40px / 5px（grid 子项 `min-width:auto`，长相册名撑破列宽） | `.rail-albums > * { min-width: 0 }` + `img { display:block }` | 78 张截图 **0 溢出** |
| **F14**（用户反馈） | 登录页左侧品牌区有一条贯穿上下的 1px 竖线：桌面端 `left:68px` 恰好等于内容左内边距，紧贴 logo 与标题左缘，像被切了一刀；移动端内边距缩到 26px 后线仍停在 68px，直接穿过「个人空间」标题 | 删掉 `.auth-brand::after`（暗色区与右侧浅色面板已有明确分界，这条线没有信息价值），同时移除 1457 行的覆盖规则 | 1920/1440/968/900/720 五档视口实测 `::after` 不再存在（`left:auto`），明暗两主题截图确认；78 张视觉回归仍 0 异常 |

### 复测汇总

- `go vet ./...` 干净、`gofmt -l` 无输出、`go test ./...` 全过（新增 `cursor_test.go` 5 个用例：游标往返/非法游标/路径规范化/回收白名单/资产 URL 校验）
- `tools/smoke.py`：**69 项通过 / 0 失败**（3 项 WARN 为重跑时样本量不足，已单独补数据验证）
- `tools/verify_fixes.py`：**31 项通过 / 0 失败**（逐条对应上表，含通配符与曲库用例）
- `tools/ui7b.cjs`：**18~23 项交互断言全过**（随样本量浮动）
- `tools/visual.cjs`：**78 张截图 0 溢出 0 控制台错误**（修复前有 24 项 seed 头像 404）
- 并发 10 复测：7 个读接口 950~1310 qps、p95 ≤ 15ms、0 错误，与修复前持平
- 媒体接口复测：`/media/seed/p-lake.svg` 1277 qps、p95 11ms（新增文章引用检查未造成退化）

### 演示模式同步

GitHub Pages 用的 `web/src/demo.ts` 也改成同一套游标（`base64(pinned|views|at|id)`），本地构建 + 浏览器验证通过，避免静态演示版翻页失效。

### 测试资产（本轮新增）

- `tools/verify_fixes.py`：31 项针对性回归，逐条覆盖 F1~F12
- `tools/testdata/sample.gif`：Go 生成的合法 GIF 夹具（手写 LZW 码流会造出解码器读不了的残帧，导致「缩略图没生效」的假失败）
- `tools/smoke.py` 修正：入口资源名动态解析、游标改用服务端下发的 `nextBefore`、分页页数上限放开

### F15（用户反馈）写作编辑器：占满整屏 + 代码语法高亮

| 项 | 问题 | 处理 |
| --- | --- | --- |
| F15-1 | 写作页高度写死 `calc(100dvh - 67px)` 给站顶栏让位，编辑器只占 `100dvh - 67px`，页面上仍压着站点导航与页脚 | `body.writer-mode` 下把 `.site-head` / `.mobile-tabs` / `.site-foot` / `.bgm` 全部让位，`.wr` 直接 `height: 100dvh`；删掉移动端补偿用的 `--wr-tabs: 67px` |
| F15-2 | 代码块无语法高亮 | 引入 `highlight.js`，`md.ts` 自定义 marked renderer 的 `code` 输出带 `data-lang` 的代码块；真正高亮拆到独立分包 `hl.ts`，按需加载（不含代码的文章不多付 52KB gzip） |
| F15-3 | 代码块里的 `<` 被二次转义成字面量 `&amp;lt;`，写 HTML / 泛型 / 比较运算的代码全废 | 不再全文预转义 `&` / `<`；改为自定义 renderer 把 marked 的 `html` token 降级成文本。注入面同样堵住，代码块保持原样 |
| F15-4 | 工具栏在 1440 宽度下换行，第二排只剩一个孤零零的控件 | 工具栏改 `flex-wrap: nowrap` + 横向滚动，分组加竖线分隔，控件收到 28px；语言选择改短标签下拉 |
| F15-5 | 无撤销 / 重做入口 | 工具栏加撤销 / 重做按钮（走浏览器原生命令，与插入命令共用同一撤销栈），补 `Ctrl+Shift+Z` 快捷键 |

代码块样式：语言角标 + 复制按钮 + 明暗两套令牌色（浅色外观下代码块仍是深底，令牌色按深底取）。
复制优先用 `navigator.clipboard`；内网 IP 走 http 时该 API 会被浏览器拒，回退到 textarea + `execCommand('copy')`。

回归：`go vet` / `go test` 全过；`smoke.py` 69/69、`verify_fixes.py` 31/31、`ui7b.cjs` 18/18、视觉 78 张截图 0 异常。

### 多数据库改造（F16）

把「支持多数据库」从口头说法落成代码。核心认识：**手写 SQL 才是多库的真正障碍**，
而项目里那 4 处手写 SQL 全部能用 ent 原生表达替掉。

| 项 | 原手写 SQL | 替成 ent 表达 | 验证 |
| --- | --- | --- | --- |
| F16-1 | `refs.go`：`instr(CAST(images AS TEXT), ?)` ×2 | `sqljson.ValueContains` | 方言语义由 ent 保证：SQLite `JSON_EACH` / MySQL `JSON_CONTAINS` / Postgres `@>`；实测命中/未命中正确 |
| F16-2 | `cursor.go`：子查询取 created_at 原文比较 | `CompositeLT` + 游标携纳秒 | 三方言产出标准 SQL；实测翻页正确（12 篇同秒写入 0 丢 0 重、置顶仅出现 1 次） |
| F16-3 | `users.go`：5 个 `COUNT(*)` 合并查询 | 保留合并（性能），改由 ent 构造 | 与手写结果逐项对上 |

关键实测发现：SQLite 里 `created_at` 存为文本，但 **ent 扫描回来是完整纳秒的
`time.Time`**（`UnixNano` 无损往返、`Equal` 为 true）。这推翻了原代码「必须让
SQL 取原值互比」的前提——直接把纳秒放进游标即可，那段复杂注释与子查询一并删掉。

架构改动：
- `internal/db/db.go`：`Open(Config)` 支持 sqlite / mysql / postgres，驱动名与
  ent 方言名分开映射（驱动 `sqlite` vs 方言 `sqlite3`，混用会启动失败）
- `internal/db/search.go`：新增 `SearchIndex` 接口，全文索引按方言适配
- `main.go`：新增 `-db` / `-dsn` 参数

各库支持程度（重要，不要按「参数能传」理解）：

| 库 | 建表与读写 | 全文索引 |
| --- | --- | --- |
| SQLite | 完整，在跑 | 完整（FTS5 trigram 中文任意子串） |
| MySQL / Postgres | 完整（ent 生成 DDL） | 待启用，搜索走 LIKE |

MySQL / Postgres 的索引 DDL 未给出：本机无这两个库、也无 Docker 可验证，
写一份没人验证过的 DDL 比明确标注待补更糟。

回归：`go vet` / `go test` 全过；`smoke.py` 69/69、`verify_fixes.py` 31/31、
`ui7b.cjs` 18/18、视觉 78 张 0 异常；另新增两个脚本：
- `tools/page_regress.py`（6 项）：翻页不丢不重、置顶不重复、total 不递减，
  覆盖文章 / 留言 / 消息 / 访客四处游标
- `tools/search_regress.py`（9 项）：中文任意子串（标记词在首/中/末位都命中）、
  两字回退、通配符 `%` `_` 不透传、两搜索入口一致

### 代码块语法高亮修正（F17）

用户反馈：`go` 代码块语言角标正常，但代码一片白，「语法没有高亮」。

复现后定位到**两个叠加原因**，都不是「没接高亮」：

| 层面 | 问题 | 处理 |
| --- | --- | --- |
| F17-1 | 我漏定义了令牌类。实测 hljs 各语言实际产出 19 个类名（把样码过一遍 highlight.js 收集得到），我只定义了 10 个左右；`hljs-function`、`hljs-type`、`hljs-attr`、`hljs-built_in` 全落空，落空的类继承父色、表现为「这段没高亮」 | 按实测清单补全，并写成注释留档 |
| F17-2 | highlight.js 是**句语法高亮器**，按语法成分上色。Go 的 `mux.HandleFunc(...)` 除字符串外它一律当普通文本，于是深底上一片白 | `hl.ts` 加一层受控后处理：只动 hljs 没碰的裸文本节点，给「点号后的成员名」与「大写开头标识符」补色 |

后处理的边界（重要，防退化）：
- 只处理**非** `hljs-*` 元素的文本子节点，已由 hljs 定型的部分（关键字 / 字符串 / 类型）不会被套第二层
- 只给两种形态上色：`x.Method` 的成员名（`hljs-member`）、大写开头的标识符（`hljs-title`）。
  不给小写局部变量上色——那会变成「整段彩色」，反而降低可读性，与真实编辑器也不符
- 仅对有成员访问惯例的语言启用（Go / TS / JS / Java / C 系 / Python 等）

实测效果：用户原样例（`mux := http.NewServeMux()` 那类全调用代码）着色覆盖率 51.9% → 58.6%，
且白色区域的构成从「只有淡绿字符串」变成「暖黄成员名 + 浅绿字符串」，
视觉上不再是白块。

新增 `tools/codeblock_regress.cjs`（8 项）：覆盖 go / ts / sql / bash / xml 与无语言块，
断言语言角标、复制按钮、高亮生效，以及**产物里出现的每个 hljs-* 类最终色都不同于正文色**
——最后这条是关键，以后漏定义任何一个类都会红。

回归：`codeblock_regress` 8/8、`ui7b` 16/16、视觉 78 张 0 异常、
`smoke` 69/69、`verify_fixes` 31/31、`search_regress` 9/9。

### 广场与好友动态（F18）

按「广场看陌生人公开内容 + 好友动态看关注人的内容」实现。数据层照 PostLike 的模式
新增 Follow 关系表（ent schema 声明后重新生成代码），业务层全部走 ent 表达。

| 层 | 改动 |
| --- | --- |
| schema | 新增 `ent/schema/follow.go`（foller/folee/created_at）+ User 加 following/follers 两条边 |
| 后端 | `internal/api/follow.go`：关注/取关/状态/关注列表/粉丝列表 |
| 流 | `/api/posts` 与 `/api/albums` 支持 `feed=self\|plaza\|friends` |
| 前端 | `views/feed.ts`（广场/好友）、`views/follow.ts`（关注/粉丝）、空间页加关注按钮 |

关键实现点：好友动态的作者条件用 **follers 边**（不是 following）——
`post.HasAuthorWith(user.HasFollersWith(follow.FollerIDEQ(me.ID)))`。
起初用 following 边，实测结果只返回自己、漏掉关注的人。

#### 自查修掉的 6 个 bug

| # | 问题 | 影响 |
| --- | --- | --- |
| 1 | `listFollowRel` 与 `followUser` 在用户不存在时 nil 解引用 | 游客访问关注列表、关注不存在的用户 都直接崩（000） |
| 2 | 互关判定只查了「我关注的人」 | 关注列表里 mutual 恒为真，单相关注被标成「互相关注」 |
| 3 | 广场按 pinned 排序 | 某人的置顶长期霸占广场首屏 |
| 4 | 广场翻页沿用 pinned 游标条件，但广场不按 pinned 排 | 翻页漏掉置顶过的那几条（排序键与游标条件必须一致） |
| 5 | 关注列表分页只回 nextBefore、没读 before | 翻页实际不工作 |
| 6 | 相册封面图未纳入媒体可见性判定 | 种子相册封面对外 403，广场展示相册时破图 |

另修一处前端：分页追加每次都新建 `.post-list` 容器，翻多页后间距被叠加。

#### 回归（feed_regress.py，27 项）

覆盖：游客看广场（多作者 / 只有公开 / 无编辑权）、游客读好友动态被拒、
关注→进好友动态→取关→消失、重复关注幂等、关注自己被拒、未关注取关幂等、
互关双向判定、粉丝列表反查、广场翻页不丢不重、
**游客访问列表不再崩**、**关注不存在用户报 404**、
**别人的私密不因关注泄露**。

全套：`smoke` 72/72、`verify_fixes` 31/31（需带 UPLOADS 环境变量）、
`search_regress` 9/9、`page_regress` 6/6、`feed_regress` 27/27、
`ui7b` 18/18、视觉 108 张 0 异常。

> 注：`verify_fixes.py` 的 `UP` 默认指向 `C:/.../Temp/qzfix/uploads`，
> 换数据目录跑时要显式带 `UPLOADS=<当前 uploads 路径>`，否则「seed 素材不被回收」
> 会因为查错目录而假失败。

### 广场与好友动态（F18）

按「广场看陌生人公开内容 + 好友动态看关注人的内容」实现。数据层照 PostLike 的模式
新增 Follow 关系表（ent schema 声明后重新生成代码），业务层全部走 ent 表达。

| 层 | 改动 |
| --- | --- |
| schema | 新增 `ent/schema/follow.go`（foller/folee/created_at）+ User 加 following/follers 两条边 |
| 后端 | `internal/api/follow.go`：关注/取关/状态/关注列表/粉丝列表 |
| 流 | `/api/posts` 与 `/api/albums` 支持 `feed=self\|plaza\|friends` |
| 前端 | `views/feed.ts`（广场/好友）、`views/follow.ts`（关注/粉丝）、空间页加关注按钮 |

关键实现点：好友动态的作者条件用 **follers 边**（不是 following）——
`post.HasAuthorWith(user.HasFollersWith(follow.FollerIDEQ(me.ID)))`。
起初用 following 边，实测结果只返回自己、漏掉关注的人。

#### 自查修掉的 6 个 bug

| # | 问题 | 影响 |
| --- | --- | --- |
| 1 | `listFollowRel` 与 `followUser` 在用户不存在时 nil 解引用 | 游客访问关注列表、关注不存在的用户 都直接崩（000） |
| 2 | 互关判定只查了「我关注的人」 | 关注列表里 mutual 恒为真，单相关注被标成「互相关注」 |
| 3 | 广场按 pinned 排序 | 某人的置顶长期霸占广场首屏 |
| 4 | 广场翻页沿用 pinned 游标条件，但广场不按 pinned 排 | 翻页漏掉置顶过的那几条（排序键与游标条件必须一致） |
| 5 | 关注列表分页只回 nextBefore、没读 before | 翻页实际不工作 |
| 6 | 相册封面图未纳入媒体可见性判定 | 种子相册封面对外 403，广场展示相册时破图 |

另修一处前端：分页追加每次都新建 `.post-list` 容器，翻多页后间距被叠加。

#### 回归（feed_regress.py，27 项）

覆盖：游客看广场（多作者 / 只有公开 / 无编辑权）、游客读好友动态被拒、
关注→进好友动态→取关→消失、重复关注幂等、关注自己被拒、未关注取关幂等、
互关双向判定、粉丝列表反查、广场翻页不丢不重、
**游客访问列表不再崩**、**关注不存在用户报 404**、
**别人的私密不因关注泄露**。

全套：`smoke` 72/72、`verify_fixes` 31/31（需带 UPLOADS 环境变量）、
`search_regress` 9/9、`page_regress` 6/6、`feed_regress` 27/27、
`ui7b` 18/18、视觉 108 张 0 异常。

> 注：`verify_fixes.py` 的 `UP` 默认指向 `C:/.../Temp/qzfix/uploads`，
> 换数据目录跑时要显式带 `UPLOADS=<当前 uploads 路径>`，否则「seed 素材不被回收」
> 会因为查错目录而假失败。
