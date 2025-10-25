# Discord Bot - League of Legends Integration

A Discord bot built with TypeScript and Discord.js, featuring an easy-to-extend command system organized by categories.

## Features

- **Slash Commands**: Modern Discord UI with `/` commands
- **Auto-loading**: Commands are automatically loaded from category folders
- **Type-safe**: Built with TypeScript for better code quality
- **Easy to extend**: Just drop a new file in a category folder to add a command

## Project Structure

```
discord_bot/
├── src/
│   ├── commands/
│   │   ├── general/        # General commands (ping, help)
│   │   └── league/         # League of Legends commands (future)
│   ├── handlers/
│   │   └── commandHandler.ts   # Auto-loads commands
│   ├── types/
│   │   └── Command.ts      # Command interface
│   └── index.ts            # Main bot entry point
├── .env                    # Environment variables (create this!)
├── .env.example            # Example environment file
└── package.json
```

## Setup

1. **Install dependencies** (already done):
   ```bash
   npm install
   ```

2. **Create a Discord Bot**:
   - Go to [Discord Developer Portal](https://discord.com/developers/applications)
   - Click "New Application" and give it a name
   - Go to the "Bot" tab and click "Add Bot"
   - Copy the bot token
   - Go to "OAuth2" > "General" and copy the Client ID

3. **Configure environment variables**:
   ```bash
   cp .env.example .env
   ```
   Then edit `.env` and add your bot token and client ID:
   ```
   DISCORD_TOKEN=your_bot_token_here
   CLIENT_ID=your_client_id_here
   ```

4. **Invite the bot to your server**:
   - Go to "OAuth2" > "URL Generator"
   - Select scopes: `bot` and `applications.commands`
   - Select bot permissions: `Send Messages`, `Use Slash Commands`
   - Copy the generated URL and open it in your browser

## Running the Bot

**Development mode** (with hot reload):
```bash
npm run dev
```

**Production mode**:
```bash
npm run build
npm start
```

## Adding New Commands

Adding a new command is super easy! Just create a new file in the appropriate category folder.

### Example: Creating a new command

1. Create a new file in `src/commands/general/` (or any other category)
2. Use this template:

```typescript
import { ChatInputCommandInteraction, SlashCommandBuilder } from 'discord.js';
import { Command } from '../../types/Command';

module.exports = {
  data: new SlashCommandBuilder()
    .setName('mycommand')
    .setDescription('Description of my command'),

  async execute(interaction: ChatInputCommandInteraction) {
    await interaction.reply('Hello from my command!');
  }
} as Command;
```

3. Restart the bot - that's it! The command is automatically loaded and registered.

### Creating a New Category

Want to add a new category like `admin` or `fun`?

1. Create a new folder: `src/commands/admin/`
2. Add your commands to that folder
3. Done! The handler automatically scans all category folders

## Available Commands

- `/ping` - Check bot latency and response time
- `/help` - Display all available commands

## Next Steps

- Add League of Legends commands in `src/commands/league/`
- Integrate with the Riot Games API
- Add more general utility commands

## Tech Stack

- **Node.js** - JavaScript runtime
- **TypeScript** - Type safety
- **Discord.js v14** - Discord API wrapper
- **dotenv** - Environment variable management
