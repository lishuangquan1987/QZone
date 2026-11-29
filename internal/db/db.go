package db

import (
	"context"
	"database/sql"
	"fmt"
	"log"
	"os"
	"path/filepath"
	"time"

	"entgo.io/ent/dialect/sql/schema"

	entsql "entgo.io/ent/dialect/sql"

	// 三个驱动都注册、按运行期选择。全是纯 Go 实现，静态编译不需要 CGO。
	_ "github.com/go-sql-driver/mysql"
	_ "github.com/jackc/pgx/v5/stdlib"
	_ "modernc.org/sqlite"

	"qzone/ent"
	"qzone/ent/user"
)

// ---------- 多数据库支持 ----------
//
// 业务层（internal/api）与 ent 都不关心底层是哪个库：查询一律走 ent 表达，
// 由 dialect 翻成各自方言。这里只负责三件与库相关的事：
//
//  1. 按配置打开对应驱动与 DSN，并调好各自的连接池；
//  2. 建表迁移（ent schema 自动出对应方言的 DDL）；
//  3. 全文索引——唯一没法用 ent 表达的，因为它在各家都是「库级对象」：
//     SQLite 是虚拟表 + 触发器、MySQL 是 FULTTEXT 索引、Postgres 是
//     tsvector 列 + GIN 索引。ent 只表达表与字段，表达不了这些。
//     所以单独收进 SearchIndex 接口，见 search.go。
//
// 默认仍是 SQLite：单文件、零运维，个人站的写并发极低，够用且最省事。

// Kind 是数据库种类。
type Kind string

const (
	SQLite   Kind = "sqlite"
	MySQL    Kind = "mysql"
	Postgres Kind = "postgres"
)

// Config 是连接配置，从命令行 / 环境变量汇出。
type Config struct {
	Kind Kind
	// Path 仅 SQLite 用：数据库文件路径。
	Path string
	// DSN 是 MySQL / Postgres 的连接串：
	// MySQL    `user:pass@tcp(127.0.0.1:3306)/qzone?parseTime=true&charset=utf8mb4`
	// Postgres `postgres://user:pass@127.0.0.1:5432/qzone?sslmode=disable`
	DSN string
}

func (c Config) resolve() (Kind, error) {
	k := c.Kind
	if k == "" {
		k = SQLite
	}
	switch k {
	case SQLite:
		if c.Path == "" {
			return k, fmt.Errorf("SQLite 需要用 -data 指定数据库文件")
		}
	case MySQL, Postgres:
		if c.DSN == "" {
			return k, fmt.Errorf("%s 需要用 -dsn 指定连接串", k)
		}
	default:
		return k, fmt.Errorf("不支持的数据库种类 %q（可选 sqlite / mysql / postgres）", k)
	}
	return k, nil
}

// Open 按配置打开（必要时创建）数据库，返回 ent 客户端与底层句柄。
func Open(cfg Config) (*ent.Client, *sql.DB, error) {
	kind, err := cfg.resolve()
	if err != nil {
		return nil, nil, err
	}

	dsn := cfg.DSN
	if kind == SQLite {
		if err := os.MkdirAll(filepath.Dir(cfg.Path), 0o755); err != nil {
			return nil, nil, err
		}
		// WAL 模式允许多读 + 单写。个人站的写并发极低（浏览量批量落库、
		// 发文章），读并发才是常态：把池子放开，读请求不再排队在单连接后
		// 串行等待。偶发的写锁冲突由 busy_timeout 兜底（最多等 10 秒）。
		dsn = fmt.Sprintf("file:%s?_pragma=busy_timeout(10000)&_pragma=journal_mode(WAL)&_pragma=foreign_keys(1)&_pragma=synchronous(NORMAL)", filepath.ToSlash(cfg.Path))
	}

	drv, err := sql.Open(string(driverName(kind)), dsn)
	if err != nil {
		return nil, nil, err
	}

	// 连接池按库分开：SQLite 是「单写多读」的文件库，小池子就够；
	// 服务型库每次查询都是一次网络往返，池子太小会让并发请求排长队。
	if kind == SQLite {
		drv.SetMaxOpenConns(8)
		drv.SetMaxIdleConns(8)
	} else {
		drv.SetMaxOpenConns(32)
		drv.SetMaxIdleConns(16)
	}
	drv.SetConnMaxLifetime(time.Hour)

	client := ent.NewClient(ent.Driver(entsql.OpenDB(dialectName(kind), drv)))
	if err := client.Schema.Create(context.Background(),
		schema.WithDropIndex(true),
	); err != nil {
		client.Close()
		return nil, nil, err
	}

	// 全文索引：唯一按方言分支的库级对象
	if err := NewSearchIndex(kind).Ensure(context.Background(), drv); err != nil {
		// 索引建不起来不影响站能跑：搜索会自动回退 LIKE 全表扫。
		// 但大库上那样会很慢，所以要留下明确警告而不是悄悄忽略。
		log.Printf("警告：%s 上的全文索引初始化失败，搜索将回退 LIKE：%v", kind, err)
	}

	return client, drv, nil
}

// driverName 把库种类映射到 database/sql 的驱动注册名。
//
// 注意与 dialectName 分开：驱动名是「哪个 Go 驱动」（sqlite、mysql、pgx），
// 方言名是 ent 认的 SQL 风格（sqlite3、mysql、postgres）。两者不同且
// 不能互替——把 "sqlite" 当方言传，ent 会直接报 unsupported dialect。
func driverName(k Kind) string {
	if k == Postgres {
		return "pgx"
	}
	return string(k)
}

// dialectName 把库种类映射到 ent 认的方言名。
func dialectName(k Kind) string {
	if k == SQLite {
		return "sqlite3"
	}
	return string(k)
}

// Backup 生成一份一致的快照。
//
// 只有 SQLite 在这里实现：VACUUM INTO 能拿到一致快照，直接 cp 正在写入的
// 文件（还有 -wal）可能只拿到半截数据。MySQL / Postgres 的备份各有成熟
// 工具（mysqldump / pg_dump），不在这里重新发明。
func Backup(ctx context.Context, kind Kind, d *sql.DB, dst string) error {
	if kind != SQLite {
		return fmt.Errorf("%s 的备份请用 %s", kind, dumpTool(kind))
	}
	if err := os.MkdirAll(filepath.Dir(dst), 0o755); err != nil {
		return err
	}
	_ = os.Remove(dst) // VACUUM INTO 要求目标文件不存在
	_, err := d.ExecContext(ctx, "VACUUM INTO ?", filepath.ToSlash(dst))
	return err
}

func dumpTool(kind Kind) string {
	switch kind {
	case MySQL:
		return "mysqldump"
	case Postgres:
		return "pg_dump"
	}
	return "（本地文件，无需外部工具）"
}

// Empty 判断库中是否还没有任何账号。
func Empty(ctx context.Context, c *ent.Client) (bool, error) {
	n, err := c.User.Query().Count(ctx)
	if err != nil {
		return false, err
	}
	return n == 0, nil
}

// FindByUIN 按空间号查询用户。
func FindByUIN(ctx context.Context, c *ent.Client, uin string) (*ent.User, error) {
	return c.User.Query().Where(user.Uin(uin)).Only(ctx)
}
