# Forge

Forge is a public, multi-server Discord multipurpose bot. Each Discord server (guild) has isolated settings, feature toggles, permissions, and premium entitlements. The owner control plane is private and is not part of the public bot experience.

## Architecture

- Node.js 22+ and discord.js 14 (persistent Discord Gateway connection)
- PostgreSQL for guild settings, premium entitlements, audit records, and feature configuration
- Lavalink-compatible music adapter planned for voice playback
- Private owner dashboard/API protected by Discord OAuth2 plus an explicit owner-ID allowlist
- Public guild-facing slash commands; owner-only operations must never be authorized by a hidden URL alone

## Local setup

1. Install Node.js 22+ and PostgreSQL.
2. Copy `.env.example` to `.env` and fill in the values.
3. Create a database and run the schema in `db/schema.sql`.
4. Run `npm install` and `npm start`.

## Security model

- `OWNER_USER_IDS` is the only source of owner-console authorization; a secret path is not authentication.
- Never commit `.env`, bot tokens, OAuth secrets, database passwords, or Lavalink credentials.
- Premium is stored per guild with an expiry timestamp; `NULL` expiry represents lifetime access.
- Guild data must always be scoped by guild ID.

## Feature delivery

Forge is being built in modules. The planned catalogue includes moderation, automod, tickets, modmail, music, onboarding, community tools, utility commands, logging, leveling, economy, integrations, and owner operations. A feature is not considered shipped until its command, persistence, permissions, and failure paths are implemented and tested.
