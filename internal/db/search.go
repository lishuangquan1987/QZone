package db

import (
	"context"
	"database/sql"
	"strings"
	"unicode/utf8"

	entsql "entgo.io/ent/dialect/sql"
)

// ---------- 全文索引抽象 ----------
//
// 全文检索没法走 ent：索引在各家都是「库级对象」——SQLite 是虚拟表 +
// 触发器、MySQL 是 FULLTEXT 索引、Postgres 是 tsvector 列 + GIN 索引，
// ent 只表达表与字段。所以单独抽这一层。
//
// 上层（internal/api 的 searchPredicate）只调 Predicate 拿「命中 id」的
// 查询片段，不碰任何方言语法；短于 minIndexRunes 的词一律回退 LIKE，
// 这条回退逻辑在上层，与用哪个库无关。
type SearchIndex interface {
	// Ensure 建索引与同步机制。幂等，每次启动都调。
	Ensure(ctx context.Context, d *sql.DB) error
	// Predicate 返回「id 命中该词」的查询片段。
	// 第二个返回值为 false 表示本词无法用索引，上层回退 LIKE。
	Predicate(kw string) (*entsql.Predicate, bool)
	// Rebuild 整表重建索引。批量导入后调一次，比逐条触发快得多。
	Rebuild(ctx context.Context, d *sql.DB) error
}

// NewSearchIndex 按数据库种类返回对应的全文索引实现。
func NewSearchIndex(kind Kind) SearchIndex {
	switch kind {
	case MySQL:
		return mysqlFTS{}
	case Postgres:
		return postgresFTS{}
	default:
		return sqliteFTS{}
	}
}

// minIndexRunes 是索引能覆盖的最短关键词长度。
//
// SQLite 的 trigram 按三字组切分，两字以下覆盖不到。MySQL 的 ngram 可以
// 调小，但索引会随之膨胀；Postgres 的 tsvector 按词切分。统一取 3：
// 更短的词回退 LIKE，个人站的文章量下全表扫也就几毫秒，不值得为它把
// 索引撑大。
const minIndexRunes = 3

// supportsIndex 判断该词是否长到能用索引。
func supportsIndex(kw string) bool {
	return utf8.RuneCountInString(kw) >= minIndexRunes
}

// ---------- SQLite：FTS5 虚拟表 + 触发器 ----------
//
// 这部分是从原先 db.go 原样搬过来的，行为保持不变。
type sqliteFTS struct{}

func (sqliteFTS) Ensure(ctx context.Context, d *sql.DB) error {
	stmts := []string{
		`CREATE VIRTUAL TABLE IF NOT EXISTS posts_fts USING fts5(
			title, content, content='posts', content_rowid='id', tokenize='trigram')`,
		`CREATE TRIGGER IF NOT EXISTS posts_fts_insert AFTER INSERT ON posts BEGIN
			INSERT INTO posts_fts(rowid, title, content) VALUES (new.id, new.title, new.content);
		END`,
		`CREATE TRIGGER IF NOT EXISTS posts_fts_delete AFTER DELETE ON posts BEGIN
			INSERT INTO posts_fts(posts_fts, rowid, title, content)
				VALUES ('delete', old.id, old.title, old.content);
		END`,
		// 只监听正文列。之前写成 AFTER UPDATE ON posts（没有列限定），
		// 浏览量落库的 `views = views + n` 也会删一次再插一次全文索引：
		// 6 万字文章的这批 flush 单条要 37ms，纯属白烧。
		`DROP TRIGGER IF EXISTS posts_fts_update`,
		`CREATE TRIGGER posts_fts_update AFTER UPDATE OF title, content ON posts BEGIN
			INSERT INTO posts_fts(posts_fts, rowid, title, content)
				VALUES ('delete', old.id, old.title, old.content);
			INSERT INTO posts_fts(rowid, title, content) VALUES (new.id, new.title, new.content);
		END`,
		// 回填存量：external content 表的 SELECT 直接读 posts，不能用
		// NOT IN(rowid) 判断是否已回填（永远为假，索引会一直空着）。
		// rebuild 是 FTS5 内置命令，从 content 表整表重建索引，幂等且快。
		`INSERT INTO posts_fts(posts_fts) VALUES ('rebuild')`,
	}
	for _, q := range stmts {
		if _, err := d.ExecContext(ctx, q); err != nil {
			return err
		}
	}
	return nil
}

func (sqliteFTS) Predicate(kw string) (*entsql.Predicate, bool) {
	if !supportsIndex(kw) {
		return nil, false
	}
	// MATCH 的词按短语语义匹配子串，内部双引号按 FTS5 规则转义成两个，
	// 防注入由参数化 + 转义兜底。
	phrase := strings.ReplaceAll(kw, `"`, `""`)
	return entsql.ExprP(
		`id IN (SELECT rowid FROM posts_fts WHERE posts_fts MATCH ?)`,
		`"`+phrase+`"`), true
}

func (sqliteFTS) Rebuild(ctx context.Context, d *sql.DB) error {
	_, err := d.ExecContext(ctx, `INSERT INTO posts_fts(posts_fts) VALUES ('rebuild')`)
	return err
}

// ---------- MySQL / Postgres：索引待启用，功能不受影响 ----------
//
// 这两个库上，建表 DDL 与全部读写查询都由 ent 出对应方言，功能是完整的；
// 缺的只是「全文检索的加速索引」。索引不可用时 Predicate 返回 false，
// 上层 searchPredicate 会自动回退 LIKE——**功能正确，只是慢**。
//
// 为什么这里不给出 DDL：
// 全文索引在 MySQL 是表级 FULTTEXT 对象、在 Postgres 是 tsvector 列 +
// GIN 索引 + 同步触发器，语法细节（n-gram 分词器、token 尺寸、
// BOOLEAN MODE 下的算符转义）都得在真库上反复试。本机没有这两个库、
// 也没有 Docker，任何「照手册写一遍就当支持」的实现都只是看着像能用。
// 与其留一个没人验证过的 DDL 在那里误导后来人，不如明确标注待补。
//
// 补全步骤（有真库环境后）：
//  1. 在 ent schema 的 post 上加全文索引注解（用 entsql.IndexTypes 指定
//     mysql = FULTTEXT / postgres = GIN），让 ent 生成这部分 DDL；
//  2. 真库上建好后跑 tools/search_regress.py 校准语义——重点是中文：
//     SQLite 的 trigram 支持任意子串，MySQL n-gram 与 Postgres 的
//     'simple' 词法都是按字/词切分，子串行为需要实测对齐；
//  3. 语义对平后把下面的 Predicate 换成真实现，并同步更新 README。
type mysqlFTS struct{}

// Ensure 目前无事可做：索引 DDL 待补（见上）。返回 nil 而不是报错，
// 因为库本身能正常工作，不该因为「少个加速索引」就拒绝启动。
func (mysqlFTS) Ensure(ctx context.Context, d *sql.DB) error { return nil }

// Predicate 明确返回 false，让上层走 LIKE 回退。
func (mysqlFTS) Predicate(kw string) (*entsql.Predicate, bool) { return nil, false }

func (mysqlFTS) Rebuild(ctx context.Context, d *sql.DB) error { return nil }

type postgresFTS struct{}

func (postgresFTS) Ensure(ctx context.Context, d *sql.DB) error { return nil }

func (postgresFTS) Predicate(kw string) (*entsql.Predicate, bool) { return nil, false }

func (postgresFTS) Rebuild(ctx context.Context, d *sql.DB) error { return nil }
