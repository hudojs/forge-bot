ALTER TABLE suggestions ADD COLUMN message_id TEXT;
ALTER TABLE suggestions ADD COLUMN status_updated_at INTEGER;
ALTER TABLE suggestions ADD COLUMN status_updated_by TEXT;
ALTER TABLE suggestions ADD COLUMN status_note TEXT;
CREATE TABLE IF NOT EXISTS suggestion_status_history (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 suggestion_id INTEGER NOT NULL REFERENCES suggestions(id) ON DELETE CASCADE,
 old_status TEXT NOT NULL,
 new_status TEXT NOT NULL,
 changed_by TEXT NOT NULL,
 note TEXT,
 created_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS suggestions_status_created_idx ON suggestions(status, created_at DESC);
CREATE INDEX IF NOT EXISTS suggestion_history_idx ON suggestion_status_history(suggestion_id, created_at DESC);