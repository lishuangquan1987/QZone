package api

import (
	"testing"
)

// 回归：相册封面不能因为「被设为封面」就泄露。
//
// mediaVisible 原先只认 Photo 记录 / 文章引用 / 用户头像封面，
// 漏了「相册封面」这一类——种子相册只 SetCover、不建 Photo 记录，
// 于是封面图对外永远 403（广场展示相册时直接破图）。
// 补上封面分支后，必须保证它仍然按相册隐私判定，不能变成无条件放行。
func TestAlbumCoverRespectsPrivacy(t *testing.T) {
	cases := []struct {
		privacy  string
		ownerID  int
		viewerID int
		want     bool
	}{
		{"public", 1, 2, true},   // 公开相册的封面谁都能看
		{"unlisted", 1, 2, true}, // 不公开列出 = 拿到链接能看
		{"private", 1, 2, false}, // 私密相册的封面外人不该看到
		{"private", 1, 1, true},  // 本人可以看
	}
	for _, c := range cases {
		got := visible(c.privacy, c.ownerID, c.viewerID)
		if got != c.want {
			t.Errorf("visible(%s, owner=%d, viewer=%d) = %v，期望 %v",
				c.privacy, c.ownerID, c.viewerID, got, c.want)
		}
	}
}
