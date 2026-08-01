import {
  SlashCommandBuilder,
  ChannelType,
  MessageFlags,
  type ChatInputCommandInteraction,
} from 'discord.js';
import { denied, done } from '../lib/embeds.js';
import { isHighCommand } from '../lib/permissions.js';
import { getMember } from '../db/members.js';

export const data = new SlashCommandBuilder()
  .setName('say')
  .setDescription('Speak as the company in a channel.')
  .addStringOption((o) => o.setName('message').setDescription('What to say').setRequired(true).setMaxLength(2000))
  .addChannelOption((o) =>
    o
      .setName('channel')
      .setDescription('Where (defaults to here)')
      .addChannelTypes(ChannelType.GuildText)
      .setRequired(false),
  );

export async function execute(i: ChatInputCommandInteraction) {
  await i.deferReply({ flags: MessageFlags.Ephemeral });

  const actor = await getMember(i.user.id);
  if (!isHighCommand(actor?.rank)) {
    await i.editReply({ embeds: [denied('High Command only.')] });
    return;
  }

  const message = i.options.getString('message', true);
  const chosen = i.options.getChannel('channel');
  const target = chosen ? await i.guild?.channels.fetch(chosen.id).catch(() => null) : i.channel;
  if (!target || target.type !== ChannelType.GuildText) {
    await i.editReply({ embeds: [denied('Pick a text channel.')] });
    return;
  }

  await target.send({ content: message });
  await i.editReply({ embeds: [done('Sent.', `Posted in <#${target.id}>.`)] });
}
