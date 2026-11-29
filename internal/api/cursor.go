package api

import (
	"encoding/base64"
	"strconv"
	"strings"

	entsql "entgo.io/ent/dialect/sql"
)

// ---------- 键集分页（keyset pagination）----------
//
// 之前用「上一页最后一条的 created_at」当游标，有两个硬伤：
//
//  1. timeStr() 只到秒，而库里存的是纳秒级时间文本。同一秒内的记录
//     会被 `created_at < before` 整组跳过——批量导入、脚本连发时必现。
//  2. 文章列表按 `pinned DESC, created_at DESC` 排序，游标却只带
//     created_at，置顶项永远排在游标之前，于是每一页都会重复返回一次。
//
// 现在游标只记 (pinned, views, id) 三个整数，时间不做序列化：
// SQL 里用子查询 `(SELECT created_at FROM ... WHERE id = ?)` 取回游标行
// 的**原始存储值**再比较。库列是 TEXT、还带驱动写入的单调时钟后缀
// （形如 `...+0800 CST m=+321.5`），Go 侧重新格式化一次必然对不上；
// 让 SQLite 拿两列原值互比才可靠。
//
// 排序键统一补 id 作为最后一级 tiebreak，翻页条件即「排序键元组严格小于游标」。

type cursor struct {
	Pinned int // 0/1，仅文章用
	Views  int // 仅「最热」排序用
	ID     int
}

func (c cursor) encode() string {
	raw := strconv.Itoa(c.Pinned) + "|" + strconv.Itoa(c.Views) + "|" + strconv.Itoa(c.ID)
	return base64.RawURLEncoding.EncodeToString([]byte(raw))
}

// parsePageCursor 解析游标；格式不对返回 nil（当作第一页，不报错）。
func parsePageCursor(raw string) *cursor {
	if raw == "" {
		return nil
	}
	dec, err := base64.RawURLEncoding.DecodeString(raw)
	if err != nil {
		return nil
	}
	parts := strings.Split(string(dec), "|")
	if len(parts) != 3 {
		return nil
	}
	pinned, err := strconv.Atoi(parts[0])
	if err != nil {
		return nil
	}
	views, err := strconv.Atoi(parts[1])
	if err != nil {
		return nil
	}
	id, err := strconv.Atoi(parts[2])
	if err != nil || id <= 0 {
		return nil
	}
	return &cursor{Pinned: pinned, Views: views, ID: id}
}

// afterTimeCursor 生成「按 (created_at DESC, id DESC) 翻页」的条件。
//
// 时间同样不回 Go 侧格式化：子查询取游标行的 created_at 原文做比较，
// 避免纳秒精度被 timeStr() 截断后把同一秒的记录整组跳过。
// table 只来自本包内的常量，不接受外部输入。
func afterTimeCursor(table string, c *cursor) func(*entsql.Selector) {
	return func(s *entsql.Selector) {
		s.Where(entsql.ExprP(
			`(created_at < (SELECT created_at FROM `+table+` WHERE id = ?)
			  OR (created_at = (SELECT created_at FROM `+table+` WHERE id = ?) AND id < ?))`,
			c.ID, c.ID, c.ID))
	}
}
