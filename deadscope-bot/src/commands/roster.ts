import {
  SlashCommandBuilder,
  ChannelType,
  PermissionFlagsBits,
  type ChatInputCommandInteraction,
  MessageFlags,
} from 'discord.js';
import { denied, done } from '../lib/embeds.js';
import { isHighCommand } from '../lib/permissions.js';
import { getMember, setRosterConfig } from '../db/members.js';
import { refreshRoster } from '../lib/sync.js';

export const data = new SlashCommandBuilder()
  .setName('roster-setup')
  .setDescription('Post the live roster message in a channel.')
  .addChannelOption((o) =>
    o
      .setName('channel')
      .setDescription('Where the roster lives')
      .addChannelTypes(ChannelType.GuildText)
      .setRequired(true),
  )
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild);

export async function execute(i: ChatInputCommandInteraction) {
  await i.deferReply({ flags: MessageFlags.Ephemeral });

  const actor = await getMember(i.user.id);
  if (!isHighCommand(actor?.rank)) {
    await i.editReply({ embeds: [denied('High Command only.')] });
    return;
  }
  if (!i.guild) {
    await i.editReply({ embeds: [denied('Run this in the server.')] });
    return;
  }

  const channel = i.options.getChannel('channel', true);

  // Clear any previous message id so refreshRoster posts a fresh one here.
  await setRosterConfig(i.guild.id, channel.id, null);
  await refreshRoster(i.guild);

  await i.editReply({
    embeds: [done('Roster posted.', `It lives in <#${channel.id}> and redraws itself on every change.`)],
  });
}
