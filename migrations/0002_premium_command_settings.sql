CREATE TABLE IF NOT EXISTS premium_command_settings (
  command_name TEXT PRIMARY KEY,
  requires_premium INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);

INSERT OR IGNORE INTO premium_command_settings (command_name, requires_premium)
VALUES ('suggest', 1);
