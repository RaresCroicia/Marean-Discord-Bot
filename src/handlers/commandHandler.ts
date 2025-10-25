import { Client, Collection, REST, Routes } from 'discord.js';
import { Command } from '../types/Command';
import * as fs from 'fs';
import * as path from 'path';

export async function loadCommands(client: Client): Promise<void> {
  const commands = new Collection<string, Command>();
  const commandsPath = path.join(__dirname, '../commands');

  // Get all category folders (general, league, etc.)
  const categoryFolders = fs.readdirSync(commandsPath);

  for (const category of categoryFolders) {
    const categoryPath = path.join(commandsPath, category);

    // Skip if not a directory
    if (!fs.statSync(categoryPath).isDirectory()) {
      continue;
    }

    // Get all command files in this category
    const commandFiles = fs.readdirSync(categoryPath).filter(file =>
      file.endsWith('.ts') || file.endsWith('.js')
    );

    for (const file of commandFiles) {
      const filePath = path.join(categoryPath, file);
      const command = require(filePath);

      // Ensure the command has the required properties
      if ('data' in command && 'execute' in command) {
        commands.set(command.data.name, command);
        console.log(`✓ Loaded command: ${command.data.name} (${category})`);
      } else {
        console.warn(`⚠ Warning: Command at ${filePath} is missing required "data" or "execute" property.`);
      }
    }
  }

  // Store commands in the client for easy access
  (client as any).commands = commands;
}

export async function registerCommands(clientId: string, token: string, guildId?: string): Promise<void> {
  const commands = [];
  const commandsPath = path.join(__dirname, '../commands');

  // Get all category folders
  const categoryFolders = fs.readdirSync(commandsPath);

  for (const category of categoryFolders) {
    const categoryPath = path.join(commandsPath, category);

    // Skip if not a directory
    if (!fs.statSync(categoryPath).isDirectory()) {
      continue;
    }

    // Get all command files in this category
    const commandFiles = fs.readdirSync(categoryPath).filter(file =>
      file.endsWith('.ts') || file.endsWith('.js')
    );

    for (const file of commandFiles) {
      const filePath = path.join(categoryPath, file);
      const command = require(filePath);

      if ('data' in command) {
        commands.push(command.data.toJSON());
      }
    }
  }

  // Register commands with Discord
  const rest = new REST().setToken(token);

  try {
    console.log(`Started refreshing ${commands.length} application (/) commands.`);

    if (guildId) {
      // Register to specific guild (INSTANT updates - recommended for development)
      await rest.put(
        Routes.applicationGuildCommands(clientId, guildId),
        { body: commands }
      );
      console.log(`✓ Successfully registered ${commands.length} guild commands (INSTANT).`);
    } else {
      // Register globally (can take up to an hour to propagate)
      await rest.put(
        Routes.applicationCommands(clientId),
        { body: commands }
      );
      console.log(`✓ Successfully registered ${commands.length} global commands (may take up to 1 hour).`);
    }
  } catch (error) {
    console.error('Error registering commands:', error);
  }
}
