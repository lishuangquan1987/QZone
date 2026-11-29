package api

import (
	"context"

	entsql "entgo.io/ent/dialect/sql"
	"net/http"
	"strconv"
	"strings"
	"time"

	"qzone/ent"
	"qzone/ent/follow"
	"qzone/ent/post"
	"qzone/ent/predicate"
	"qzone/ent/user"
)

// ---------- 关注关系 ----------
//
// 语义与微博一致：单向。我关注你就能在好友动态里看到你，你不必回关。
//
// 存储就是 Follow 表一行（foller 关注 folee）。两条查询路径各走一条边：
//   - following 边：我关注了哪些人（Follow 表 foller_id = 我）
//   - follers   边：谁关注了我  （Follow 表 folee_id = 我）
//
// 「好友动态的作者属于我关注的人」用 follers 边表达：
//
//	post.HasAuthorWith(user.HasFollersWith(follow.FollerIDEQ(me.ID)))
//
// 读法：对文章作者 u，存在 u 的 follers 边（关注 u 的那些行）里
// foller_id = 我 的一条。实测确认结果正是「我 + 我关注的人」，
// 且未被关注的第三人不会出现。

// followView 是关注 / 粉丝列表里的一行。
type followView struct {
	User   brief  `json:"user"`
	At     string `json:"at"`
	Mutual bool   `json:"mutual"` // 互相关注
}

// followUser 关注某人。已关注时幂等返回成功。
func (s *Server) followUser(w http.ResponseWriter, r *http.Request, me *ent.User) {
	ctx := r.Context()
	uin := strings.TrimSpace(r.PathValue("uin"))

	folee, err := s.db.User.Query().Where(user.Uin(uin)).Only(ctx)
	if err != nil {
		writeErr(w, err)
		return
	}
	// 用户不存在（或 Only 返回 nil）要挡住，不能往下解引用
	if folee == nil {
		writeJSON(w, http.StatusNotFound, map[string]any{"error": "没有这个用户"})
		return
	}
	if folee.ID == me.ID {
		writeJSON(w, http.StatusOK, map[string]any{"ok": false, "error": "不能关注自己"})
		return
	}

	// 已关注就幂等成功：重复点击不该报错
	n, err := s.db.Follow.Query().
		Where(follow.FollerIDEQ(me.ID), follow.FoleeIDEQ(folee.ID)).Count(ctx)
	if err != nil {
		writeErr(w, err)
		return
	}
	if n == 0 {
		if _, err := s.db.Follow.Create().
			SetFollerID(me.ID).SetFoleeID(folee.ID).Save(ctx); err != nil {
			writeErr(w, err)
			return
		}
		_, _ = s.db.Notification.Create().
			SetTo(folee).
			SetFrom(me).SetKind("follow").
			SetText("关注了你").
			SetTarget("user:" + strconv.Itoa(me.ID) + "·" + "following").Save(ctx)
	}
	s.writeFollowState(w, ctx, me.ID, folee.ID)
}

// unfollowUser 取关。未关注时幂等返回成功。
func (s *Server) unfollowUser(w http.ResponseWriter, r *http.Request, me *ent.User) {
	ctx := r.Context()
	uin := strings.TrimSpace(r.PathValue("uin"))

	folee, err := s.db.User.Query().Where(user.Uin(uin)).Only(ctx)
	if err != nil {
		writeErr(w, err)
		return
	}
	if folee == nil {
		writeJSON(w, http.StatusNotFound, map[string]any{"error": "没有这个用户"})
		return
	}
	if _, err := s.db.Follow.Delete().
		Where(follow.FollerIDEQ(me.ID), follow.FoleeIDEQ(folee.ID)).Exec(ctx); err != nil {
		writeErr(w, err)
		return
	}
	s.writeFollowState(w, ctx, me.ID, folee.ID)
}

// writeFollowState 回「我关注他吗 / 他关注我吗 / 他自己与我自己各多少关注」。
//
// 计数全部带明确主语，不要写成 countFollowing / countFollers——
// 那种名字读的人无法判断是谁的数，前端很容易贴错位置（实测踩过：
// 主页把「他关注数」当「我的关注数」显示）。
func (s *Server) writeFollowState(w http.ResponseWriter, ctx context.Context, viewerID, targetID int) {
	following, err := s.db.Follow.Query().
		Where(follow.FollerIDEQ(viewerID), follow.FoleeIDEQ(targetID)).Count(ctx)
	if err != nil {
		writeErr(w, err)
		return
	}
	folledBy, err := s.db.Follow.Query().
		Where(follow.FollerIDEQ(targetID), follow.FoleeIDEQ(viewerID)).Count(ctx)
	if err != nil {
		writeErr(w, err)
		return
	}
	// 被看的那个人（主页主人）的两个数
	tFollowing, tFollers, err := s.followCounts(ctx, targetID)
	if err != nil {
		writeErr(w, err)
		return
	}
	// 我自己（浏览者）的两个数。游客为 0，不必查库。
	var vFollowing, vFollers int
	if viewerID > 0 {
		vFollowing, vFollers, err = s.followCounts(ctx, viewerID)
		if err != nil {
			writeErr(w, err)
			return
		}
	}
	writeJSON(w, http.StatusOK, map[string]any{
		// 关系态（站在 viewer 视角）
		"following": following > 0, // 我关注了他
		"folledBy":  folledBy > 0,  // 他关注了我
		"mutual":    following > 0 && folledBy > 0,
		// 主页主人自己的两个数
		"targetFollowing": tFollowing,
		"targetFollers":   tFollers,
		// 浏览者自己的两个数（顶栏或侧栏可能要显示）
		"viewerFollowing": vFollowing,
		"viewerFollers":   vFollers,
	})
}

// followCounts 一次取回某人关注数与被关注数。
//
// 两个数从同一口径出：分开算时若中间有人关注/取关，页面会出现自相矛盾
// 的显示（关注数比粉丝列表实际条数少一条这种）。
func (s *Server) followCounts(ctx context.Context, uid int) (following, follers int, err error) {
	self, e := s.db.Follow.Query().
		Where(follow.FollerIDEQ(uid), follow.FoleeIDEQ(uid)).Count(ctx)
	if e != nil {
		return 0, 0, e
	}
	following, err = s.db.Follow.Query().Where(follow.FollerIDEQ(uid)).Count(ctx)
	if err != nil {
		return
	}
	follers, err = s.db.Follow.Query().Where(follow.FoleeIDEQ(uid)).Count(ctx)
	if err != nil {
		return
	}
	// 自相关注正常流程写不进（followUser 挡了），这里防御历史数据
	following -= self
	follers -= self
	return
}

// listFollowing 列出我关注的人。带 whose 时列他关注的人。
func (s *Server) listFollowing(w http.ResponseWriter, r *http.Request, me *ent.User) {
	s.listFollowRel(w, r, me, true)
}

// listFollers 列出关注我的人。带 whose 时列关注他的人。
func (s *Server) listFollers(w http.ResponseWriter, r *http.Request, me *ent.User) {
	s.listFollowRel(w, r, me, false)
}

// listFollowRel 是关注 / 粉丝列表的共同实现。
//
// direction: true = 我关注谁（走 foller_id），false = 谁关注我（走 folee_id）。
//
// me 可能为 nil（authOptional）：游客看别人的关注/粉丝列表是允许的，
// 此时 viewerID 取 0——「我是否关注了他」自然全为假，列表本身照常出。
func (s *Server) listFollowRel(w http.ResponseWriter, r *http.Request, me *ent.User, direction bool) {
	ctx := r.Context()
	q := r.URL.Query()

	viewerID := 0
	viewerUin := ""
	if me != nil {
		viewerID = me.ID
		viewerUin = me.Uin
	}

	whose := me
	if uin := strings.TrimSpace(q.Get("whose")); uin != "" && uin != viewerUin {
		u, err := s.db.User.Query().Where(user.Uin(uin)).Only(ctx)
		if err != nil {
			writeErr(w, err)
			return
		}
		whose = u
	}
	// 游客不带 whose 时没有「某人」可看，返回空集而不是崩
	if whose == nil {
		writeJSON(w, http.StatusOK, map[string]any{"users": []followView{}, "hasMore": false})
		return
	}

	limit, _ := strconv.Atoi(q.Get("limit"))
	if limit <= 0 || limit > 50 {
		limit = 20
	}

	var rows []*ent.Follow
	var err error
	// 游标：按 (created_at, id) 倒序翻页，与其它列表同一套语义
	if cur := parsePageCursor(q.Get("before")); cur != nil {
		if direction {
			rows, err = s.db.Follow.Query().
				Where(follow.FollerIDEQ(whose.ID), followAfterCursor(cur)).
				Order(ent.Desc(follow.FieldCreatedAt), ent.Desc(follow.FieldID)).
				Limit(limit + 1).All(ctx)
		} else {
			rows, err = s.db.Follow.Query().
				Where(follow.FoleeIDEQ(whose.ID), followAfterCursor(cur)).
				Order(ent.Desc(follow.FieldCreatedAt), ent.Desc(follow.FieldID)).
				Limit(limit + 1).All(ctx)
		}
	} else if direction {
		rows, err = s.db.Follow.Query().
			Where(follow.FollerIDEQ(whose.ID)).
			Order(ent.Desc(follow.FieldCreatedAt), ent.Desc(follow.FieldID)).
			Limit(limit + 1).All(ctx)
	} else {
		rows, err = s.db.Follow.Query().
			Where(follow.FoleeIDEQ(whose.ID)).
			Order(ent.Desc(follow.FieldCreatedAt), ent.Desc(follow.FieldID)).
			Limit(limit + 1).All(ctx)
	}
	if err != nil {
		writeErr(w, err)
		return
	}
	hasMore := len(rows) > limit
	if hasMore {
		rows = rows[:limit]
	}

	// 两个方向取的是不同列：关注谁取 folee，谁关注我取 foller
	ids := make([]int, 0, len(rows))
	for _, f := range rows {
		if direction {
			ids = append(ids, f.FoleeID)
		} else {
			ids = append(ids, f.FollerID)
		}
	}
	us := make(map[int]*ent.User, len(ids))
	if len(ids) > 0 {
		list, err := s.db.User.Query().Where(user.IDIn(ids...)).All(ctx)
		if err != nil {
			writeErr(w, err)
			return
		}
		for _, u := range list {
			us[u.ID] = u
		}
	}

	// 互相关注要两边都成立：我关注了他 **且** 他关注了我。
	//
	// 之前只判了「我关注了这些人里的哪些」，在「我关注谁」这个列表里
	// 所有人当然都是我关注的，于是 mutal 恒为真——实测踩到：
	// 关注一个没回关的人，关注列表里却标着「互相关注」。
	// 所以要同时取「谁关注了我」，两边求交。
	var mine, follers []struct {
		FoleeID  int `json:"folee_id"`
		FollerID int `json:"foller_id"`
	}
	if len(ids) > 0 && viewerID > 0 {
		// 我关注了谁（关注列表里必然全中，但粉丝列表里只有部分）
		if err := s.db.Follow.Query().
			Where(follow.FollerIDEQ(viewerID), follow.FoleeIDIn(ids...)).
			Select(follow.FieldFoleeID).
			Scan(ctx, &mine); err != nil {
			writeErr(w, err)
			return
		}
		if err := s.db.Follow.Query().
			Where(follow.FoleeIDEQ(viewerID), follow.FollerIDIn(ids...)).
			Select(follow.FieldFollerID).
			Scan(ctx, &follers); err != nil {
			writeErr(w, err)
			return
		}
	}
	iFollow := make(map[int]bool, len(mine))
	for _, m := range mine {
		iFollow[m.FoleeID] = true
	}
	followsMe := make(map[int]bool, len(follers))
	for _, f := range follers {
		followsMe[f.FollerID] = true
	}

	out := make([]followView, 0, len(rows))
	for _, f := range rows {
		uid := f.FoleeID
		if !direction {
			uid = f.FollerID
		}
		u := us[uid]
		if u == nil {
			continue
		}
		// 互关 = 我关注他 且 他关注我。自相关注不算互关。游客全为 false。
		mutual := iFollow[uid] && followsMe[uid] && uid != viewerID
		out = append(out, followView{
			User: toBrief(u), At: timeStr(f.CreatedAt), Mutual: mutual,
		})
	}

	resp := map[string]any{"users": out, "hasMore": hasMore}
	if hasMore && len(rows) > 0 {
		last := rows[len(rows)-1]
		resp["nextBefore"] = cursorAt(last.CreatedAt, last.ID).encode()
	}
	writeJSON(w, http.StatusOK, resp)
}

// followState 查询「我对他 / 他对我」的关注状态与两侧计数。
// 游客可调：viewerID 取 0，各布尔值自然全为假，计数仍能正确显示。
func (s *Server) followState(w http.ResponseWriter, r *http.Request, me *ent.User) {
	ctx := r.Context()
	uin := strings.TrimSpace(r.PathValue("uin"))

	target, err := s.db.User.Query().Where(user.Uin(uin)).Only(ctx)
	if err != nil {
		writeErr(w, err)
		return
	}
	viewerID := 0
	if me != nil {
		viewerID = me.ID
	}
	s.writeFollowState(w, ctx, viewerID, target.ID)
}

// followAfterCursor 生成关注表按 (created_at DESC, id DESC) 翻页的条件。
// 与文章列表同一套：游标携纳秒，用 ent 的元组比较表达。
func followAfterCursor(c *cursor) predicate.Follow {
	return func(s *entsql.Selector) {
		s.Where(entsql.CompositeLT([]string{"created_at", "id"}, time.Unix(0, c.Nano), c.ID))
	}
}

// friendFeedPredicate 生成好友动态的作者条件：我自己 + 我关注的人。
//
// 用 follers 边（不是 following）：对文章作者 u，找「关注 u 的人里有我」。
func friendFeedPredicate(meID int) predicate.Post {
	return post.Or(
		post.AuthorIDEQ(meID),
		post.HasAuthorWith(user.HasFollersWith(follow.FollerIDEQ(meID))),
	)
}
