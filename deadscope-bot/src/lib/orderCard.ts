import { EmbedBuilder, type Guild } from 'discord.js';
import { STATE_COLOR, STATE_LABEL } from './orders.js';
import { formatMoney } from './money.js';
import type { Order } from '../db/orders.js';

export function renderOrderCard(order: Order): EmbedBuilder {
  const embed = new EmbedBuilder()
    .setColor(STATE_COLOR[order.status])
    .setTitle(`Order #${order.orderSeq} — ${order.customer}`)
    .addFields(
      { name: 'Status', value: STATE_LABEL[order.status], inline: true },
      { name: 'Service', value: order.serviceLevel || '—', inline: true },
      { name: 'Amount', value: order.amount !== null ? formatMoney(order.amount) : '—', inline: true },
    )
    .setTimestamp(new Date(order.createdAt));

  if (order.details) embed.addFields({ name: 'Details', value: order.details });
  if (order.claimedBy) embed.addFields({ name: 'Handler', value: `<@${order.claimedBy}>`, inline: true });

  return embed;
}

/** Edits the order's posted card in place, if it still exists. */
export async function refreshOrderCard(guild: Guild, order: Order): Promise<void> {
  if (!order.channelId || !order.messageId) return;
  const channel = await guild.channels.fetch(order.channelId).catch(() => null);
  if (!channel || !channel.isTextBased()) return;
  const message = await channel.messages.fetch(order.messageId).catch(() => null);
  if (message) await message.edit({ embeds: [renderOrderCard(order)] });
}
