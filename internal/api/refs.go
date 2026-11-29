package api

import (
	"context"
	"os"
	"path"
	"path/filepath"
	"strconv"
	"strings"

	entsql "entgo.io/ent/dialect/sql"
	sqljson "entgo.io/ent/dialect/sql/sqljson"

	"qzone/ent"
	"qzone/ent/album"
	"qzone/ent/photo"
	"qzone/ent/post"
	"qzone/ent/predicate"
	"qzone/ent/user"
)

// ---------- 媒体文件回收 ----------
//
// 照片 / 相册 / 文章的数据库记录删掉之后，uploads/ 里的原图和 .thumb/ 缓存
// 不会自己消失。回收规则：
//
//  1. 先删数据库记录（调用方已做）；
//  2. 解析出磁盘路径，任何非规范形式（`./`、`//`、`a/../b`）一律拒绝；
//  3. 检查这个 URL 是否还被**任何用户**引用——照片记录、相册封面、
//     文章封面 / 配图、用户头像 / 封面 / BGM；
//  4. 一个引用都没有了，才把磁盘文件与缩略图删掉；
//  5. /media/seed/ 是出厂示例素材，永远不动。
//
// 第 3 步必须是全库检查：只查「删除者自己」的引用时，别人拿这张图当头像
// 或写进文章就会被误删，表现为他人页面破图。

// mediaRel 把 /media/ 下的 URL 解析成相对 uploads 的安全路径。
//
// 之前只靠 `strings.Contains(rel, "..")` 与 `HasPrefix(rel, "seed/")` 两道
// 前缀判断，`/media/./seed/x.svg` 这种「点斜杠」写法两头都绕过去了，
// filepath.Join 规范化后又落回原文件——等于任意登录用户能删任意上传文件。
// 现在先 path.Clean，再要求清洗前后完全一致：只要不是规范形式就直接拒绝。
//
// 这里只管「路径是否规范」，seed/.thumb 的保护由调用方判断，
// 因为文章封面合法地引用 /media/seed/ 素材，读路径不能一并拒掉。
func mediaRel(url string) (string, bool) {
	rel, ok := strings.CutPrefix(url, "/media/")
	if !ok || rel == "" {
		return "", false
	}
	// 反斜杠在 Windows 上是分隔符，规范化判断在它面前不可靠
	if strings.Contains(rel, `\`) {
		return "", false
	}
	// 非规范路径（./ // ../ 结尾斜杠）一律拒绝，不做「宽容归一化」
	if path.Clean("/"+rel) != "/"+rel {
		return "", false
	}
	return rel, true
}

// removableMedia 判断该路径是否允许被回收。
// seed 是出厂素材、.thumb 是缓存，都不归用户所有。
func removableMedia(rel string) bool {
	if strings.HasPrefix(rel, "seed/") || rel == "seed" {
		return false
	}
	return !strings.HasPrefix(rel, ".thumb/")
}

// maybeRemoveMedia 对每个 url 做引用检查，无引用则删除磁盘文件与缩略图。
func (s *Server) maybeRemoveMedia(ctx context.Context, urls []string) {
	for _, url := range urls {
		rel, ok := mediaRel(url)
		if !ok || !removableMedia(rel) {
			continue
		}
		// 解析后的绝对路径必须仍在 uploads 之内，双保险
		full := filepath.Join(s.uploads, filepath.FromSlash(rel))
		if in, err := filepath.Rel(s.uploads, full); err != nil || strings.HasPrefix(in, "..") {
			continue
		}
		if s.stillReferenced(ctx, url) {
			continue
		}
		st, err := os.Stat(full)
		if err != nil || st.IsDir() {
			continue
		}
		_ = os.Remove(full)
		// 缩略图按宽度分目录缓存，一并清理
		for width := range thumbWidths {
			thumbRel := filepath.Join(".thumb", strconv.Itoa(width), strings.TrimSuffix(rel, filepath.Ext(rel))+".jpg")
			_ = os.Remove(filepath.Join(s.uploads, thumbRel))
		}
	}
}

// postMediaReferenced 选出「cover 等于该 url，或 images 数组含该 url」的文章。
//
// images 是 JSON 数组。之前这里手写 `instr(CAST(images AS TEXT), ?)`，
// 那是 SQLite 专有函数：换 MySQL 得改 `INSTR(CAST(... AS CHAR))`、换
// Postgres 又得改 `POSITION`，而且把数组当纯文本匹配，别的列撞上子串还会误判。
// 现在走 ent 的 sqljson.ValueContains——它按方言各出各的写法
// （SQLite JSON_EACH / MySQL JSON_CONTAINS / Postgres @>），语义是
// 「数组里含这个元素」而不是「文本里含这段子串」，不需要引号兜子串撞车。
func postMediaReferenced(url string) predicate.Post {
	return predicate.Post(func(s *entsql.Selector) {
		s.Where(sqljson.ValueContains(post.FieldImages, url))
	})
}

// postsReferencingMedia 是「封面命中 或 配图命中」的并集。
func postsReferencingMedia(url string) predicate.Post {
	return predicate.Post(func(s *entsql.Selector) {
		s.Where(entsql.Or(
			entsql.EQ(post.FieldCover, url),
			sqljson.ValueContains(post.FieldImages, url),
		))
	})
}

// stillReferenced 检查 url 是否还被数据库引用（不含调用者自己）。
// 查询出错时返回 true——宁可多留文件，不冒破图的风险。
func (s *Server) stillReferenced(ctx context.Context, url string) bool {
	// 1) 还在任何相册里
	if n, err := s.db.Photo.Query().Where(photo.URLEQ(url)).Count(ctx); err != nil || n > 0 {
		return err != nil || n > 0
	}
	// 2) 还是某个相册的封面
	if n, err := s.db.Album.Query().Where(album.CoverEQ(url)).Count(ctx); err != nil || n > 0 {
		return err != nil || n > 0
	}
	// 3) 还被任何人的文章引用（封面或配图）
	if n, err := s.db.Post.Query().Where(postsReferencingMedia(url)).Count(ctx); err != nil || n > 0 {
		return err != nil || n > 0
	}
	// 4) 还被任何人用作头像 / 封面 / 背景音乐
	u, err := s.db.User.Query().Where(user.Or(
		user.AvatarEQ(url), user.CoverEQ(url), user.BgmURLEQ(url),
	)).First(ctx)
	if err != nil {
		return !ent.IsNotFound(err)
	}
	return u != nil
}

// postReferencesMedia 判断是否有「当前 viewer 看得到」的文章引用了该 URL。
//
// 文章插图上传后并不强制入相册，如果可见性判定只认相册/资料，作者写进正文
// 的图对访客就永远是 403——文件在、图不显示，和破图没区别。
func (s *Server) postReferencesMedia(ctx context.Context, url string, viewer int) bool {
	// 谓词与 stillReferenced 共用，可见性条件叠上去即可
	q := s.db.Post.Query().Where(postsReferencingMedia(url), post.Or(
		post.VisibilityNEQ("private"), post.AuthorIDEQ(viewer),
	))
	n, err := q.Count(ctx)
	return err == nil && n > 0
}
