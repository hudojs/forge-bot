import 'dotenv/config';
import { Client, GatewayIntentBits, Events, REST, Routes, SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import pg from 'pg';

const { Pool } = pg;
const required = ['DISCORD_TOKEN', 'DISCORD_CLIENT_ID', 'DATABASE_URL'];
const missing = required.filter((key) => !process.env[key]);
if (missing.length) throw new Error(`Missing environment variables: ${missing.join(', ')}`);

const ownerIds = new Set((process.env.OWNER_USER_IDS ?? '').split(',').map((v) => v.trim()).filter(Boolean));
const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: process.env.PGSSL === 'true' ? { rejectUnauthorized: true } : undefined });
const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent, GatewayIntentBits.GuildVoiceStates] });

const commands = [
  new SlashCommandBuilder().setName('ping').setDescription('Check Forge response time.'),
  new SlashCommandBuilder().setName('help').setDescription('Browse Forge command categories.'),
  new SlashCommandBuilder().setName('about').setDescription('Learn about Forge.'),
  new SlashCommandBuilder().setName('setup').setDescription('Create this server’s Forge settings.').setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  new SlashCommandBuilder().setName('premium').setDescription('View this server’s Forge premium status.'),
].map((command) => command.toJSON());

async function ensureGuild(guildId) {
  await pool.query('INSERT INTO guild_settings (guild_id) VALUES ($1) ON CONFLICT (guild_id) DO NOTHING', [guildId]);
}

async function premiumStatus(guildId) {
  const { rows } = await pool.query('SELECT tier, starts_at, expires_at FROM guild_premium WHERE guild_id = $1 AND (expires_at IS NULL OR expires_at > NOW())', [guildId]);
  return rows[0] ?? null;
}

client.once(Events.ClientReady, async (ready) => {
  console.log(`Forge online as ${ready.user.tag}`);
  const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);
  const route = process.env.DEV_GUILD_ID
    ? Routes.applicationGuildCommands(process.env.DISCORD_CLIENT_ID, process.env.DEV_GUILD_ID)
    : Routes.applicationCommands(process.env.DISCORD_CLIENT_ID);
  await rest.put(route, { body: commands });
  console.log(`Registered ${commands.length} starter commands`);
});

client.on(Events.GuildCreate, async (guild) => {
  try { await ensureGuild(guild.id); } catch (error) { console.error('guild_create_failed', error); }
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) return;
  try {
    if (!interaction.guildId) return interaction.reply({ content: 'Forge commands are available inside servers.', ephemeral: true });
    await ensureGuild(interaction.guildId);
    if (interaction.commandName === 'ping') {
      return interaction.reply({ content: `Pong! Gateway: ${Math.round(client.ws.ping)}ms · API: ${Date.now() - interaction.createdTimestamp}ms`, ephemeral: true });
    }
    if (interaction.commandName === 'about') {
      return interaction.reply({ content: '**Forge** — a modular multipurpose Discord bot built for communities. Run `/help` to explore available commands.', ephemeral: true });
    }
    if (interaction.commandName === 'help') {
      return interaction.reply({ content: '**Forge command centre**\n• Getting started: `/setup`, `/about`\n• Status: `/ping`, `/premium`\nMore modules are being added in staged releases.', ephemeral: true });
    }
    if (interaction.commandName === 'setup') {
      if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) return interaction.reply({ content: 'You need Manage Server to configure Forge.', ephemeral: true });
      return interaction.reply({ content: 'Forge settings have been initialized for this server. Module configuration is coming online in the next releases.', ephemeral: true });
    }
    if (interaction.commandName === 'premium') {
      const premium = await premiumStatus(interaction.guildId);
      if (!premium) return interaction.reply({ content: 'This server is currently on the free plan.', ephemeral: true });
      const expiry = premium.expires_at ? `<t:${Math.floor(new Date(premium.expires_at).getTime() / 1000)}:F>` : 'Lifetime';
      return interaction.reply({ content: `**Forge ${premium.tier}**\nExpires: ${expiry}`, ephemeral: true });
    }
  } catch (error) {
    console.error('interaction_failed', { command: interaction.commandName, guildId: interaction.guildId, error });
    const payload = { content: 'Forge hit an error while running that command. Please try again later.', ephemeral: true };
    if (interaction.deferred || interaction.replied) await interaction.followUp(payload).catch(() => null);
    else await interaction.reply(payload).catch(() => null);
  }
});

client.on(Events.Error, (error) => console.error('discord_client_error', error));
process.on('SIGTERM', async () => { await client.destroy(); await pool.end(); process.exit(0); });
process.on('SIGINT', async () => { await client.destroy(); await pool.end(); process.exit(0); });

await pool.query('SELECT 1');
await client.login(process.env.DISCORD_TOKEN);
