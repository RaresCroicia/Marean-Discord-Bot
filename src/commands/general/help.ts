import { ChatInputCommandInteraction, SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import { Command } from '../../types/Command';

module.exports = {
  data: new SlashCommandBuilder()
    .setName('help')
    .setDescription('Shows all available commands and how to use them'),

  async execute(interaction: ChatInputCommandInteraction) {
    const embed = new EmbedBuilder()
      .setColor(0x0099FF)
      .setTitle('Bot Commands')
      .setDescription('Here are all the available commands:')
      .addFields(
        {
          name: '📊 General Commands',
          value: '`/ping` - Check the bot latency and response time\n`/help` - Display this help message',
          inline: false
        },
        {
          name: '🎮 League of Legends Commands',
          value: '`/getlastmatch <username> <region>` - Get comprehensive stats from a player\'s last match\n**Example:** `/getlastmatch PlayerName#TAG NA`',
          inline: false
        }
      )
      .setTimestamp()
      .setFooter({ text: 'League of Legends integration powered by Riot Games API' });

    await interaction.reply({ embeds: [embed] });
  }
} as Command;
