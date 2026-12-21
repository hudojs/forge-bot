CREATE TABLE IF NOT EXISTS guilds (
 guild_id TEXT PRIMARY KEY, setup_complete INTEGER NOT NULL DEFAULT 0,
 updates_channel_id TEXT, moderation_log_channel_id TEXT, suspended INTEGER NOT NULL DEFAULT 0,
 created_at INTEGER NOT NULL DEFAULT (unixepoch()), updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE TABLE IF NOT EXISTS guild_features(guild_id TEXT NOT NULL REFERENCES guilds(guild_id) ON DELETE CASCADE,feature_key TEXT NOT NULL,enabled INTEGER NOT NULL DEFAULT 1,config TEXT NOT NULL DEFAULT '{}',updated_at INTEGER NOT NULL DEFAULT (unixepoch()),PRIMARY KEY(guild_id,feature_key));
CREATE TABLE IF NOT EXISTS premium_entitlements(guild_id TEXT PRIMARY KEY REFERENCES guilds(guild_id) ON DELETE CASCADE,tier TEXT NOT NULL DEFAULT 'premium',starts_at INTEGER NOT NULL,expires_at INTEGER,granted_by TEXT NOT NULL,reason TEXT);
CREATE TABLE IF NOT EXISTS global_settings(key TEXT PRIMARY KEY,value TEXT NOT NULL,updated_at INTEGER NOT NULL DEFAULT (unixepoch()));
INSERT OR IGNORE INTO global_settings(key,value) VALUES('premium_free_mode','false'),('maintenance_mode','false');
CREATE TABLE IF NOT EXISTS announcements(id TEXT PRIMARY KEY,title TEXT NOT NULL,body TEXT NOT NULL,kind TEXT NOT NULL DEFAULT 'general',status TEXT NOT NULL DEFAULT 'draft',created_by TEXT NOT NULL,created_at INTEGER NOT NULL DEFAULT (unixepoch()));
CREATE TABLE IF NOT EXISTS announcement_deliveries(announcement_id TEXT NOT NULL REFERENCES announcements(id) ON DELETE CASCADE,guild_id TEXT NOT NULL REFERENCES guilds(guild_id) ON DELETE CASCADE,status TEXT NOT NULL DEFAULT 'queued',error_code TEXT,delivered_at INTEGER,PRIMARY KEY(announcement_id,guild_id));
CREATE TABLE IF NOT EXISTS audit_events(id INTEGER PRIMARY KEY AUTOINCREMENT,guild_id TEXT,actor_id TEXT,action TEXT NOT NULL,details TEXT NOT NULL DEFAULT '{}',created_at INTEGER NOT NULL DEFAULT (unixepoch()));
CREATE INDEX IF NOT EXISTS audit_created_idx ON audit_events(created_at DESC);