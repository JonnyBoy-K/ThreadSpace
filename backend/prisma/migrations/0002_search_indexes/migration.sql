CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS "user_display_name_trgm_idx"
ON "User" USING GIN ("displayName" gin_trgm_ops);

CREATE INDEX IF NOT EXISTS "user_username_trgm_idx"
ON "User" USING GIN ("username" gin_trgm_ops);

CREATE INDEX IF NOT EXISTS "post_title_trgm_idx"
ON "Post" USING GIN ("title" gin_trgm_ops);

CREATE INDEX IF NOT EXISTS "post_body_trgm_idx"
ON "Post" USING GIN ("body" gin_trgm_ops);

CREATE INDEX IF NOT EXISTS "reply_body_trgm_idx"
ON "Reply" USING GIN ("body" gin_trgm_ops);

CREATE INDEX IF NOT EXISTS "vote_target_type_target_id_value_idx"
ON "Vote" ("targetType", "targetId", "value");
