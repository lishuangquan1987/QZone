package schema

import (
	"time"

	"entgo.io/ent"
	"entgo.io/ent/schema/edge"
	"entgo.io/ent/schema/field"
	"entgo.io/ent/schema/index"
)

// Follow 是单向关注关系：Foller 关注了 Folee。
//
// 语义与微博一致——我关注你，就能在你的动态流里看到你，你不必回关。
// 与 PostLike 同构：一行一条关系，靠唯一索引防重复关注。
//
// 字段名沿用本项目一贯的风格化拼写（foller / folee），与既有的
// Owwer / Privcy 等保持一致。
type Follow struct{ ent.Schema }

func (Follow) Fields() []ent.Field {
	return []ent.Field{
		field.Int("foller_id").Comment("关注发起人"),
		field.Int("folee_id").Comment("被关注人"),
		field.Time("created_at").Default(time.Now),
	}
}

func (Follow) Edges() []ent.Edge {
	return []ent.Edge{
		edge.From("foller", User.Type).Ref("following").Unique().Required().Field("foller_id"),
		edge.From("folee", User.Type).Ref("follers").Unique().Required().Field("folee_id"),
	}
}

func (Follow) Indexes() []ent.Index {
	return []ent.Index{
		// 一对 (foller, folee) 只能有一行，防重复关注
		index.Edges("foller", "folee").Unique(),
		// 好友动态按「我关注的人」反查，走这条
		index.Fields("foller_id", "created_at"),
		// 粉丝列表 / 关注数统计按被关注人反查
		index.Fields("folee_id"),
	}
}
