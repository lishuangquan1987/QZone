package api

import (
	"testing"

	dbpkg "qzone/internal/db"
)

// 回归：游标必须是可往返的不透明串。
func TestCursorRoundTrip(t *testing.T) {
	cases := []cursor{
		{Pinned: 1, Views: 0, Nano: 0, ID: 1},
		{Pinned: 0, Views: 1234, ID: 999999},
		{Pinned: 0, Views: 0, ID: 42},
	}
	for _, want := range cases {
		got := parsePageCursor(want.encode())
		if got == nil {
			t.Fatalf("游标 %+v 编码后解析失败", want)
		}
		if *got != want {
			t.Fatalf("游标往返不一致: got %+v want %+v", *got, want)
		}
	}
}

// 纳秒必须无损往返：游标经 base64 + 字符串拼接后，时间精度不能丢。
// 这是翻页正确性的根基——精度一断，同一纳秒内的记录会被整组跳过。
func TestCursorPreservesNano(t *testing.T) {
	for _, n := range []int64{
		1795926675775971000, 1, 0, -1, 922337203685477000,
	} {
		c := cursor{Nano: n, ID: 7}
		got := parsePageCursor(c.encode())
		if got == nil {
			t.Fatalf("纳秒 %d 编码后解析失败", n)
		}
		if got.Nano != n {
			t.Fatalf("纳秒往返丢精度: got %d want %d", got.Nano, n)
		}
	}
}

// 旧格式（裸 RFC3339 时间）与新格式不兼容，必须安全回退成第一页，
// 旧格式（3 段游标）与新格式不兼容，必须安全回退成第一页，
// 不能把「格式不认识」当成「翻到了某处」。
func TestCursorRejectsGarbage(t *testing.T) {
	for _, raw := range []string{"", "2026-11-29T07:36:12+08:00", "!!!", "MXwyfDM=", "MHwwfDA="} {
		if c := parsePageCursor(raw); c != nil {
			t.Fatalf("非法游标 %q 应返回 nil，实际 %+v", raw, c)
		}
	}
}

// 回归：`/media/./seed/x.svg` 曾经绕过 seed 与 `..` 两道前缀判断，
// 让任何登录用户都能通过「建文章再删」删掉任意上传文件。
func TestMediaRelRejectsNonCanonical(t *testing.T) {
	bad := []string{
		"/media/./seed/avatar.svg",
		"/media//294388344/a.png",
		"/media/294388344/../seed/a.svg",
		"/media/294388344/../../etc/passwd",
		"/media/294388344/a.png/",
		"/media/294388344\\..\\a.png",
		"/media/",
		"/media",
		"/other/294388344/a.png",
		"/media/294388344/./a.png",
	}
	for _, u := range bad {
		if rel, ok := mediaRel(u); ok {
			t.Fatalf("%q 应被拒绝，却解析成 %q", u, rel)
		}
	}

	good := map[string]string{
		"/media/294388344/202611/abc.png": "294388344/202611/abc.png",
		"/media/seed/p-lake.svg":          "seed/p-lake.svg",
	}
	for u, want := range good {
		rel, ok := mediaRel(u)
		if !ok || rel != want {
			t.Fatalf("%q 应解析为 %q，实际 (%q, %v)", u, want, rel, ok)
		}
	}
}

// seed 与缩略图缓存永远不进回收名单。
func TestRemovableMedia(t *testing.T) {
	if removableMedia("seed/p-lake.svg") {
		t.Fatal("seed 素材不应被回收")
	}
	if removableMedia(".thumb/480/a.jpg") {
		t.Fatal("缩略图缓存不应单独走回收")
	}
	if !removableMedia("294388344/202611/a.png") {
		t.Fatal("普通上传文件应可回收")
	}
}

// 回归：`/media/./x` 这类写法必须在校验入口就被拒，
// 而不是「先收下再归一化」——下游有基于前缀的目录判断。
func TestSafeAssetURLRejectsUncleanMedia(t *testing.T) {
	bad := []string{
		"/media/./seed/a.svg",
		"/media//abc.png",
		"/media/a/../b.png",
		"/media/../data/qzone.db",
	}
	for _, u := range bad {
		if v, ok := safeAssetURL(u, false); ok {
			t.Fatalf("%q 应被拒绝，却放行成 %q", u, v)
		}
	}
	good := []string{
		"/media/294388344/202611/a.png",
		"/media/seed/p-lake.svg",
		"https://example.com/a.png",
		"",
	}
	for _, u := range good {
		if _, ok := safeAssetURL(u, false); !ok {
			t.Fatalf("%q 应被放行", u)
		}
	}
	if _, ok := safeAssetURL("javascript:alert(1)", false); ok {
		t.Fatal("javascript: 协议必须拒绝")
	}
	if _, ok := safeAssetURL("/api/music/stream?mid=x", false); ok {
		t.Fatal("非音乐字段不应放行 music stream")
	}
	if _, ok := safeAssetURL("/api/music/stream?mid=x", true); !ok {
		t.Fatal("音乐字段应放行站内 stream")
	}
}

// 回归：LIKE 通配符不能从关键词透传。
// `summary LIKE '%' || kw || '%'` 直接拼串时，用户输入 "%" 会命中全站。
func TestSearchPredicateEscapesWildcards(t *testing.T) {
	// 只验证谓词能构造出来且不 panic；真正的转义由 ent 的 ContainsFold 负责，
	// 端到端行为在 tools/verify_fixes.py 里覆盖（搜 "%" 应返回 0 条）。
	// 用 SQLite 的实现（默认库）构造谓词。
	srv := &Server{searchIndex: dbpkg.NewSearchIndex(dbpkg.SQLite)}
	for _, kw := range []string{"%", "_", "a_b", "100%", `"`, "记录"} {
		if p := srv.searchPredicate(kw); p == nil {
			t.Fatalf("关键词 %q 应能构造谓词", kw)
		}
	}
}
