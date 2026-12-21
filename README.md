# FORGE

**One server. Every tool.**

Forge is a public multi-server Discord bot. Its control dashboard is exclusively for the founder and must be protected by Cloudflare Access.

## Architecture

- `apps/bot`: Cloudflare Worker that receives signed Discord HTTP interactions and consumes announcement queue messages.
- `apps/dashboard`: founder-only Cloudflare Worker dashboard and control API.
- Cloudflare D1: shared persistent data.
- Cloudflare Queues: global announcement delivery.
- Two independent Worker deployments, both connected to this repository.

The bot uses Discord HTTP interactions, not a permanently running discord.js Gateway process. Gateway-dependent features and voice playback require additional infrastructure and are not claimed as implemented.

## Required Cloudflare resources

1. Create one D1 database named `forge`.
2. Create a Queue named `forge-announcements`.
3. Bind the same D1 database to both Workers using binding `DB`.
4. Bind the queue producer to the dashboard as `ANNOUNCEMENTS`.
5. Configure the queue consumer on the bot Worker.
6. Replace `REPLACE_WITH_D1_DATABASE_ID` in both Worker configurations with the real D1 database ID.

Apply the initial migration once:
```bash
cd apps/bot
npx wrangler d1 migrations apply forge --remote --directory migrations
```

## Bot Worker secrets

Set these in the bot Worker:
- `DISCORD_PUBLIC_KEY`: Discord application public key.
- `DISCORD_BOT_TOKEN`: bot token, used for announcement messages.

The Worker interaction URL is `https://forge-bot.playcali.workers.dev/interactions`. Set this as the Discord application's Interactions Endpoint URL.

## Founder dashboard — Cloudflare Access is mandatory

The dashboard is not a public dashboard and is not intended for server owners. It is only for the Forge founder/controller.

1. The founder-only Cloudflare Access **self-hosted application** is configured for `https://forge-dashboard.thestormsmp.com`.
2. Create an allow policy for the founder's exact identity only. Do not use an everyone policy.
3. Set these dashboard Worker variables:
   - `ACCESS_TEAM_DOMAIN`: `the-storm-smp.cloudflareaccess.com`.
   - `ACCESS_AUD`: the configured Access application's AUD tag.
   - `OWNER_EMAIL`: the founder's exact Cloudflare identity email.
4. The dashboard Worker independently validates the Access JWT signature, issuer, audience, expiry, and founder email. Requests without a valid assertion are denied.

Protect the whole hostname using Access, not just the home page.

## Discord slash command registration

Register the slash commands using a trusted local terminal. Do not commit the token:
```bash
DISCORD_BOT_TOKEN="YOUR_BOT_TOKEN" DISCORD_APPLICATION_ID="YOUR_APPLICATION_ID" node scripts/register-commands.mjs
```

Invite Forge with the bot and applications.commands scopes. Grant it permission to view and send messages in the selected updates channel. Server administrators run `/setup` and select an official Forge Updates Channel. Setup is required before server features are enabled.

## Deploy from GitHub

Create two separate Cloudflare Workers Builds projects connected to this repository:
- Bot root directory: `apps/bot`; build command: `npm install`; deploy command: `npx wrangler deploy`.
- Dashboard root directory: `apps/dashboard`; build command: `npm install`; deploy command: `npx wrangler deploy`.

Set the correct Worker secrets and bindings in each project before deployment.

## Implemented foundation

- Signed Discord HTTP interaction verification.
- `/ping`, `/about`, `/help`, `/setup`, `/premium`, and `/status`.
- Administrator-only setup with a required official update channel.
- Per-server setup and channel persistence.
- Founder dashboard protected by Cloudflare Access JWT validation and an exact founder email check.
- Global premium-free switch.
- Founder premium grants for 30 days, 90 days, one year, or lifetime.
- Global announcement composer and queue delivery to configured Forge Updates Channels.
- Audit event records.

## Not yet implemented

Full moderation, automod, ticketing, modmail, music playback, community modules, server-admin configuration pages, extensive analytics, and other planned modules are not shipped yet. Music voice playback needs a separate audio backend. The two Workers, D1 schema, Queue consumer, custom dashboard hostname, and founder-only Access application have now been provisioned in Cloudflare. The bot still needs its Discord public key and bot token before Discord interactions and announcement delivery can work.

## Local checks

Run:
```bash
npm install
npm run check
```
