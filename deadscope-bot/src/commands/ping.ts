import {
  SlashCommandBuilder,
  ChannelType,
  MessageFlags,
  roleMention,
  type ChatInputCommandInteraction,
} from 'discord.js';
import { AMBER, denied } from '../lib/embeds.js';
import { EmbedBuilder } from 'discord.js';
import { isHighCommand } from '../lib/permissions.js';
import { getMember } from '../db/members.js';

export const data = new SlashCommandBuilder()
  .setName('ping')
  .setDescription('Ping a role with a call-out.')
  .addRoleOption((o) => o.setName('role').setDescription('Who to summon').setRequired(true))
  .addStringOption((o) => o.setName('message').setDescription('The call-out').setRequired(true).setMaxLength(1500))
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

  const role = i.options.getRole('role', true);
  const message = i.options.getString('message', true);
  const chosen = i.options.getChannel('channel');
  const target = chosen ? await i.guild?.channels.fetch(chosen.id).catch(() => null) : i.channel;
  if (!target || target.type !== ChannelType.GuildText) {
    await i.editReply({ embeds: [denied('Pick a text channel.')] });
    return;
  }

  const embed = new EmbedBuilder()
    .setColor(AMBER)
    .setTitle('Call-out')
    .setDescription(message)
    .setFooter({ text: `Sent by ${actor ? actor.rpName : i.user.username}` })
    .setTimestamp(new Date());

  await target.send({
    content: roleMention(role.id),
    embeds: [embed],
    allowedMentions: { roles: [role.id] },
  });
  await i.editReply({ content: `Pinged ${roleMention(role.id)} in <#${target.id}>.`, allowedMentions: {} });
}
