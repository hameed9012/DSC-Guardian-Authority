import { ChannelType, MessageFlags, type ModalSubmitInteraction } from 'discord.js';
import { SHIPMENT_SPEC, parseShipmentModalId, parseQuantity } from '../lib/shipments.js';
import { formatCallsign } from '../lib/callsign.js';
import { AMBER, denied } from '../lib/embeds.js';
import { EmbedBuilder } from 'discord.js';
import { getMember } from '../db/members.js';
import { createShipment } from '../db/shipments.js';

/** Handles the modal opened by `/log shipment`. */
export async function handleShipmentModal(i: ModalSubmitInteraction): Promise<void> {
  const type = parseShipmentModalId(i.customId);
  if (!type) return;

  await i.deferReply({ flags: MessageFlags.Ephemeral });

  const member = await getMember(i.user.id);
  if (!member || member.status !== 'active') {
    await i.editReply({ embeds: [denied('Only active personnel can file shipments.')] });
    return;
  }

  const quantity = parseQuantity(i.fields.getTextInputValue('quantity'));
  if (quantity === null) {
    await i.editReply({ embeds: [denied('Quantity must be a whole number of at least 1.')] });
    return;
  }

  const origin = i.fields.getTextInputValue('origin').trim();
  const destination = i.fields.getTextInputValue('destination').trim();
  const notes = i.fields.getTextInputValue('notes').trim() || null;

  const shipment = await createShipment({
    type,
    loggedByDiscordId: i.user.id,
    loggedByCallsign: member.callsignNumber,
    origin,
    destination,
    quantity,
    notes,
  });

  const spec = SHIPMENT_SPEC[type];
  const embed = new EmbedBuilder()
    .setColor(AMBER)
    .setTitle(`${spec.emoji} ${spec.label}`)
    .setDescription(`**${quantity.toLocaleString()}** ${spec.cargo}`)
    .addFields(
      { name: 'Origin', value: origin, inline: true },
      { name: 'Destination', value: destination, inline: true },
      { name: 'Logged by', value: `\`${formatCallsign(member.callsignNumber)}\` ${member.rpName}`, inline: true },
    )
    .setFooter({ text: `Run #${shipment.id.slice(0, 8)}` })
    .setTimestamp(new Date(shipment.at));
  if (notes) embed.addFields({ name: 'Notes', value: notes });

  // File it to the type's configured channel.
  const channelId = process.env[spec.channelEnv]?.trim();
  let filed = false;
  if (channelId && i.guild) {
    const channel = await i.guild.channels.fetch(channelId).catch(() => null);
    if (channel && channel.type === ChannelType.GuildText) {
      await channel.send({ embeds: [embed] });
      filed = true;
    }
  }

  await i.editReply({
    embeds: [embed],
    content: filed
      ? `Filed to <#${channelId}>.`
      : `Recorded. (No ${spec.channelEnv} channel configured, so it wasn't posted publicly.)`,
  });
}
