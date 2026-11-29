package api

import (
	"encoding/base64"
	"strconv"
	"strings"
	"time"

	entsql "entgo.io/ent/dialect/sql"
)

// ---------- 键集分页（keyset pagination）----------
//
// 游标记「排序键元组」：时间用纳秒整数，末尾补 id 做 tiebreak。
// 翻页条件就是元组严格小于游标，即 (created_at, id) < (游标时间, 游标 id)。
//
// 演进过程中踩过两个坑：
//
//  1. 时间经 timeStr() 只到秒，而库里是纳秒级——同一秒内的记录会被
//     `created_at < before` 整组跳过，批量导入或脚本连发时必现。
//  2. 文章列表按 `pinned DESC, created_at DESC` 排序，游标却只带
//     created_at，置顶项永远排在游标之前，每一页都重复返回一次。
//
// 中途还用过「让 SQL 取游标行的 created_at 原文做子查询比较」，那是为了
// 绕开 SQLite 把时间存成文本这件事。但实测 ent 扫描回来的就是完整纳秒的
// time.Time（精度不丢），所以游标可以直接携带纳秒、用 ent 的 CompositeLT
// 表达元组比较。它按方言各出各的标准写法（SQLite/MySQL 都是
// `(a,b) < (?,?)`，Postgres 换成 $1/$2），不依赖任何专有语法。
//
// 游标格式由 3 段扩到 4 段。旧格式解析失败时返回 nil、按第一页处理，
// 属于一次性的翻页重置，比保留两套比较逻辑划算。

type cursor struct {
	Pinned int   // 0/1，仅文章用
	Views  int   // 仅「最热」排序用
	Nano   int64 // created_at 的纳秒值
	ID     int
}

func (c cursor) encode() string {
	raw := strconv.Itoa(c.Pinned) + "|" + strconv.Itoa(c.Views) + "|" +
		strconv.FormatInt(c.Nano, 10) + "|" + strconv.Itoa(c.ID)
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
	if len(parts) != 4 {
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
	nano, err := strconv.ParseInt(parts[2], 10, 64)
	if err != nil {
		return nil
	}
	id, err := strconv.Atoi(parts[3])
	if err != nil || id <= 0 {
		return nil
	}
	return &cursor{Pinned: pinned, Views: views, Nano: nano, ID: id}
}

// cursorAt 从一行结果造出游标。取时间列的纳秒值，避免经格式化丢精度。
func cursorAt(createdAt time.Time, id int) cursor {
	return cursor{Nano: createdAt.UnixNano(), ID: id}
}

// afterTimeCursor 生成「按 (created_at DESC, id DESC) 翻页」的条件。
//
// 返回值是裸的 func(*sql.Selector)：调用点的 Where 形参是具名谓词类型
// （predicate.Guestbook 等），但它的底层类型相同、且本类型未具名，
// 按 Go 的可赋值规则可直接传入，不需要显式转换。
func afterTimeCursor(c *cursor) func(*entsql.Selector) {
	at := time.Unix(0, c.Nano)
	return func(s *entsql.Selector) {
		s.Where(entsql.CompositeLT([]string{"created_at", "id"}, at, c.ID))
	}
}
