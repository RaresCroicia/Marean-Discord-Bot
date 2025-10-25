import { ChatInputCommandInteraction, SlashCommandBuilder, EmbedBuilder, AttachmentBuilder } from 'discord.js';
import { Command } from '../../types/Command';
import RiotApiService from '../../services/riotApi';
import dataDragon from '../../services/dataDragon';
import imageComposer from '../../services/imageComposer';
import { VALID_REGIONS } from '../../utils/regions';

const QUEUE_TYPES: Record<number, string> = {
  400: 'Normal Draft',
  420: 'Ranked Solo/Duo',
  430: 'Normal Blind',
  440: 'Ranked Flex',
  450: 'ARAM',
  700: 'Clash',
  900: 'URF',
  1020: 'One For All',
  1300: 'Nexus Blitz',
  1400: 'Ultimate Spellbook',
};

function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${minutes}m ${secs}s`;
}

function formatKDA(kills: number, deaths: number, assists: number): string {
  const kda = deaths === 0 ? kills + assists : ((kills + assists) / deaths).toFixed(2);
  return `${kills}/${deaths}/${assists} (${kda} KDA)`;
}

function getMultikillText(participant: any): string {
  const multikills = [];
  if (participant.pentaKills > 0) multikills.push(`${participant.pentaKills} Penta`);
  if (participant.quadraKills > 0) multikills.push(`${participant.quadraKills} Quadra`);
  if (participant.tripleKills > 0) multikills.push(`${participant.tripleKills} Triple`);
  if (participant.doubleKills > 0) multikills.push(`${participant.doubleKills} Double`);
  return multikills.length > 0 ? multikills.join(', ') : 'None';
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('getlastmatch')
    .setDescription('Get detailed stats from a player\'s last League of Legends match')
    .addStringOption(option =>
      option
        .setName('username')
        .setDescription('Player Riot ID (e.g., PlayerName#TAG)')
        .setRequired(true)
    )
    .addStringOption(option =>
      option
        .setName('region')
        .setDescription('Server region')
        .setRequired(true)
        .addChoices(
          ...VALID_REGIONS.map(region => ({ name: region, value: region }))
        )
    ),

  async execute(interaction: ChatInputCommandInteraction) {
    // Defer reply since API calls might take time
    await interaction.deferReply();

    const riotApiKey = process.env.RIOT_API_KEY;
    if (!riotApiKey) {
      await interaction.editReply('❌ Riot API key is not configured. Please add RIOT_API_KEY to your .env file.');
      return;
    }

    const username = interaction.options.getString('username', true);
    const region = interaction.options.getString('region', true);

    // Parse Riot ID (name#tag)
    const riotIdMatch = username.match(/^(.+)#(.+)$/);
    if (!riotIdMatch) {
      await interaction.editReply('❌ Invalid Riot ID format. Please use: `PlayerName#TAG`');
      return;
    }

    const [, gameName, tagLine] = riotIdMatch;

    try {
      const riotApi = new RiotApiService(riotApiKey);
      const { match, participant } = await riotApi.getLastMatch(gameName, tagLine, region);

      // Calculate CS
      const totalCS = participant.totalMinionsKilled + participant.neutralMinionsKilled;
      const csPerMin = (totalCS / (match.info.gameDuration / 60)).toFixed(1);

      // Build items array
      const itemIds = [
        participant.item0,
        participant.item1,
        participant.item2,
        participant.item3,
        participant.item4,
        participant.item5,
        participant.item6 // Trinket
      ].filter(item => item !== 0);

      // Get item names
      const itemNames = await dataDragon.getItemNames(itemIds);

      // Get rune information
      const primaryStyle = participant.perks.styles[0];
      const secondaryStyle = participant.perks.styles[1];

      const primaryTreeInfo = await dataDragon.getRuneTreeInfo(primaryStyle.style);
      const secondaryTreeInfo = await dataDragon.getRuneTreeInfo(secondaryStyle.style);

      // Get primary runes (keystone + 3 others)
      const primaryRunes = await Promise.all(
        primaryStyle.selections.map(s => dataDragon.getRuneInfo(s.perk))
      );

      // Get secondary runes (2 runes)
      const secondaryRunes = await Promise.all(
        secondaryStyle.selections.map(s => dataDragon.getRuneInfo(s.perk))
      );

      // Format runes for display with icons
      const primaryRuneText = `**${primaryTreeInfo?.name || 'Unknown'}**\n${primaryRunes.map((r, i) => {
        if (!r) return '• Unknown';
        const iconUrl = dataDragon.getRuneIconUrl(r.icon);
        return `• [${r.name}](${iconUrl})`;
      }).join('\n')}`;

      const secondaryRuneText = `**${secondaryTreeInfo?.name || 'Unknown'}**\n${secondaryRunes.map((r, i) => {
        if (!r) return '• Unknown';
        const iconUrl = dataDragon.getRuneIconUrl(r.icon);
        return `• [${r.name}](${iconUrl})`;
      }).join('\n')}`;

      // Format items with icons
      const itemsText = itemNames.length > 0
        ? itemIds.map((id, i) => {
            const iconUrl = dataDragon.getItemIconUrl(id);
            return `[${itemNames[i]}](${iconUrl})`;
          }).join(' • ')
        : 'No items';

      // Determine win/loss
      const result = participant.win ? '✅ Victory' : '❌ Defeat';
      const embedColor = participant.win ? 0x00ff00 : 0xff0000;

      // Get queue type
      const queueType = QUEUE_TYPES[match.info.queueId] || `Queue ${match.info.queueId}`;

      // Get champion icon
      const championIconUrl = dataDragon.getChampionIconUrl(participant.championName);

      // Generate composite image of runes and items
      const compositeImage = await imageComposer.createRunesAndItemsImage(
        primaryRunes,
        secondaryRunes,
        itemIds,
        'https://ddragon.leagueoflegends.com'
      );

      const attachment = new AttachmentBuilder(compositeImage, { name: 'runes-items.png' });

      // Create embed
      const embed = new EmbedBuilder()
        .setColor(embedColor)
        .setTitle(`${participant.championName} - ${result}`)
        .setDescription(`**${gameName}#${tagLine}** - ${region.toUpperCase()}`)
        .setThumbnail(championIconUrl)
        .addFields(
          {
            name: '📊 Match Info',
            value: `**Queue:** ${queueType}\n**Duration:** ${formatDuration(match.info.gameDuration)}\n**Level:** ${participant.champLevel}`,
            inline: false
          },
          {
            name: '⚔️ KDA',
            value: `${formatKDA(participant.kills, participant.deaths, participant.assists)}\n**Multikills:** ${getMultikillText(participant)}`,
            inline: true
          },
          {
            name: '💥 Damage & Combat',
            value: `**Damage:** ${participant.totalDamageDealtToChampions.toLocaleString()}\n**Taken:** ${participant.totalDamageTaken.toLocaleString()}\n**Healing:** ${participant.totalHeal.toLocaleString()}\n**CC Time:** ${participant.timeCCingOthers.toFixed(1)}s`,
            inline: true
          },
          {
            name: '💰 Economy',
            value: `**Gold:** ${participant.goldEarned.toLocaleString()}\n**CS:** ${totalCS} (${csPerMin}/min)`,
            inline: true
          },
          {
            name: '👁️ Vision',
            value: `**Score:** ${participant.visionScore}\n**Placed:** ${participant.wardsPlaced}\n**Destroyed:** ${participant.wardsKilled}`,
            inline: true
          },
          {
            name: '🔮 Primary Runes',
            value: primaryRuneText,
            inline: true
          },
          {
            name: '✨ Secondary Runes',
            value: secondaryRuneText,
            inline: true
          },
          {
            name: '🎒 Items',
            value: itemsText,
            inline: false
          }
        )
        .setImage('attachment://runes-items.png')
        .setTimestamp(match.info.gameCreation)
        .setFooter({ text: `Match ID: ${match.metadata.matchId}` });

      await interaction.editReply({ embeds: [embed], files: [attachment] });

    } catch (error: any) {
      console.error('Error fetching match data:', error);

      let errorMessage = '❌ An error occurred while fetching match data.';

      if (error.response?.status === 404) {
        errorMessage = `❌ Player **${gameName}#${tagLine}** not found in region **${region.toUpperCase()}**.`;
      } else if (error.response?.status === 403) {
        errorMessage = '❌ Invalid or expired Riot API key. Please check your configuration.';
      } else if (error.response?.status === 429) {
        errorMessage = '❌ Rate limit exceeded. Please try again later.';
      } else if (error.response?.status === 502 || error.response?.status === 503) {
        errorMessage = '⚠️ Riot API servers are temporarily unavailable. Please try again in a few minutes.';
      } else if (error.response?.status === 500) {
        errorMessage = '⚠️ Riot API encountered an internal error. Please try again later.';
      } else if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
        errorMessage = '⏱️ Request timed out. The Riot API might be slow. Please try again.';
      } else if (error.message) {
        errorMessage = `❌ ${error.message}`;
      }

      await interaction.editReply(errorMessage);
    }
  }
} as Command;
