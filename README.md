# FORGE

**One server. Every tool.**

Forge is a public multi-server Discord bot. Its founder dashboard is protected by Cloudflare Access.

## Architecture

- `apps/bot`: Cloudflare Worker for signed Discord HTTP interactions and announcement queue delivery.
- `apps/dashboard`: founder-only Cloudflare Worker dashboard.
- Cloudflare D1: persistent server configuration, moderation cases, tickets, polls, suggestions, reminders, entitlements and audit events.
- Cloudflare Queues: global announcement delivery.

## Current commands

- Setup and information: `/setup`, `/status`, `/premium`, `/ping`, `/about`, `/help`.
- Moderation: `/warn`, `/warnings`, `/clearwarnings`, `/timeout`, `/kick`, `/ban`, `/purge`.
- Channel controls: `/lock`, `/unlock`, `/slowmode`.
- Community: `/suggest`, `/poll`.
- Support: `/ticket`, `/close`.
- Utilities: `/userinfo`, `/serverinfo`, `/avatar`, `/remind`.

All server features require an administrator to complete `/setup`. Setup saves the official Forge updates channel and optional moderation log channel.

## Founder dashboard

The dashboard at `https://forge-dashboard.thestormsmp.com` is protected by Cloudflare Access and independently verifies the Access JWT and founder email. It currently supports:
- Global premium-free mode.
- Premium grants for 30, 90, 365 days or lifetime.
- Global developer announcements to configured server update channels.
- Server counts and recent audit activity.

## Deployment

Bot Worker endpoint: `https://forge-bot.playcali.workers.dev/interactions`.

Apply migrations to D1:
```bash
npx wrangler d1 migrations apply forge --remote --directory apps/bot/migrations
```

Register slash commands after updating the bot:
```bash
DISCORD_BOT_TOKEN="YOUR_BOT_TOKEN" DISCORD_APPLICATION_ID="YOUR_APPLICATION_ID" node scripts/register-commands.mjs
```
Never paste or commit the bot token.

## Important capability limits

This Worker is based on Discord HTTP interactions. It does not currently run a Discord Gateway session, so message-event automod, welcome/leave events, reaction-role event listeners and live presence features are not implemented. Reminder records are stored, but scheduled delivery needs a Cron Trigger before reminders are live. Voice-channel music playback requires a separate voice/audio service; it is not provided by a standard Cloudflare HTTP Worker.

The command set above is a working first implementation batch, not a claim that every item in the long-term 100–500 feature roadmap is complete.
