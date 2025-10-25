import { Client, GatewayIntentBits, Events, Interaction } from 'discord.js';
import * as dotenv from 'dotenv';
import { loadCommands, registerCommands } from './handlers/commandHandler';
import { Command } from './types/Command';

// Load environment variables
dotenv.config();

const { DISCORD_TOKEN, CLIENT_ID, GUILD_ID } = process.env;

if (!DISCORD_TOKEN || !CLIENT_ID) {
  console.error('Missing DISCORD_TOKEN or CLIENT_ID in .env file');
  process.exit(1);
}

// Create Discord client
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages
  ]
});

// Event: Bot is ready
client.once(Events.ClientReady, async (readyClient) => {
  console.log(`✓ Logged in as ${readyClient.user.tag}`);
  console.log(`✓ Serving ${readyClient.guilds.cache.size} guilds`);

  // Load and register commands
  await loadCommands(client);
  await registerCommands(CLIENT_ID, DISCORD_TOKEN, GUILD_ID);

  console.log('✓ Bot is ready!');
});

// Event: Handle slash command interactions
client.on(Events.InteractionCreate, async (interaction: Interaction) => {
  if (!interaction.isChatInputCommand()) return;

  const command = (client as any).commands?.get(interaction.commandName) as Command | undefined;

  if (!command) {
    console.warn(`No command found for ${interaction.commandName}`);
    return;
  }

  try {
    await command.execute(interaction);
  } catch (error) {
    console.error(`Error executing command ${interaction.commandName}:`, error);

    const errorMessage = 'There was an error executing this command!';

    if (interaction.replied || interaction.deferred) {
      await interaction.followUp({ content: errorMessage, ephemeral: true });
    } else {
      await interaction.reply({ content: errorMessage, ephemeral: true });
    }
  }
});

// Login to Discord
client.login(DISCORD_TOKEN);
