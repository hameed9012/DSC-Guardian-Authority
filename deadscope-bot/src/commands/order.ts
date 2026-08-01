import {
  SlashCommandBuilder,
  ChannelType,
  MessageFlags,
  type ChatInputCommandInteraction,
} from 'discord.js';
import { denied, done, info } from '../lib/embeds.js';
import { formatMoney } from '../lib/money.js';
import { STATE_LABEL } from '../lib/orders.js';
import { renderOrderCard, refreshOrderCard } from '../lib/orderCard.js';
import { isHighCommand } from '../lib/permissions.js';
import { getMember } from '../db/members.js';
import {
  createOrder,
  getOrderBySeq,
  transitionOrder,
  setOrderMessage,
  setOrderLedgerEntry,
  listRecentOrders,
  type Order,
} from '../db/orders.js';
import { recordEntry } from '../db/ledger.js';

export const data = new SlashCommandBuilder()
  .setName('order')
  .setDescription('The order pipeline.')
  .addSubcommand((s) =>
    s
      .setName('new')
      .setDescription('Open an order from a request.')
      .addStringOption((o) => o.setName('customer').setDescription('Who is buying').setRequired(true).setMaxLength(100))
      .addStringOption((o) =>
        o
          .setName('level')
          .setDescription('Protection level')
          .setRequired(false)
          .addChoices(
            { name: 'Level 1 — suits & pistols', value: 'Level 1' },
            { name: 'Level 2 — uniform & rifles', value: 'Level 2' },
            { name: 'Level 3 — technicians & armor', value: 'Level 3' },
            { name: 'Level 4 — SEU division', value: 'Level 4' },
            { name: 'Level 5 — custom', value: 'Level 5' },
          ),
      )
      .addStringOption((o) => o.setName('details').setDescription('Budget, date, notes').setRequired(false).setMaxLength(500)),
  )
  .addSubcommand((s) =>
    s
      .setName('claim')
      .setDescription('Take ownership of an order.')
      .addIntegerOption((o) => o.setName('number').setDescription('Order number').setRequired(true).setMinValue(1)),
  )
  .addSubcommand((s) =>
    s
      .setName('fulfill')
      .setDescription('Mark work done and set the amount collected.')
      .addIntegerOption((o) => o.setName('number').setDescription('Order number').setRequired(true).setMinValue(1))
      .addIntegerOption((o) => o.setName('amount').setDescription('Whole dollars collected').setRequired(true).setMinValue(1)),
  )
  .addSubcommand((s) =>
    s
      .setName('done')
      .setDescription('Close an order and post its earnings to the ledger.')
      .addIntegerOption((o) => o.setName('number').setDescription('Order number').setRequired(true).setMinValue(1)),
  )
  .addSubcommand((s) =>
    s
      .setName('cancel')
      .setDescription('Cancel an order (claimer or High Command).')
      .addIntegerOption((o) => o.setName('number').setDescription('Order number').setRequired(true).setMinValue(1)),
  )
  .addSubcommand((s) =>
    s
      .setName('status')
      .setDescription('Show an order.')
      .addIntegerOption((o) => o.setName('number').setDescription('Order number').setRequired(true).setMinValue(1)),
  )
  .addSubcommand((s) => s.setName('list').setDescription('Recent orders.'));

export async function execute(i: ChatInputCommandInteraction) {
  await i.deferReply({ flags: MessageFlags.Ephemeral });

  const actor = await getMember(i.user.id);
  if (!actor || actor.status !== 'active') {
    await i.editReply({ embeds: [denied('You are not on the active roster.')] });
    return;
  }

  const sub = i.options.getSubcommand();

  if (sub === 'new') {
    const customer = i.options.getString('customer', true).trim();
    const level = i.options.getString('level');
    const details = i.options.getString('details')?.trim() || null;

    const order = await createOrder({ customer, serviceLevel: level, details, createdBy: i.user.id });

    // Post the card to the orders channel if set, else the current channel.
    const channelId = process.env.CHANNEL_ORDERS?.trim();
    const channel =
      channelId && i.guild
        ? await i.guild.channels.fetch(channelId).catch(() => null)
        : i.channel;
    if (channel && channel.type === ChannelType.GuildText) {
      const msg = await channel.send({ embeds: [renderOrderCard(order)] });
      await setOrderMessage(order.id, channel.id, msg.id);
    }

    await i.editReply({
      embeds: [done('Order opened.', `**#${order.orderSeq}** for **${customer}** — drive it with \`/order claim number:${order.orderSeq}\`.`)],
    });
    return;
  }

  if (sub === 'list') {
    const orders = await listRecentOrders(15);
    if (!orders.length) {
      await i.editReply({ embeds: [info('No orders yet.')] });
      return;
    }
    const lines = orders
      .map((o) => `**#${o.orderSeq}** ${STATE_LABEL[o.status]} — ${o.customer}${o.amount ? ` (${formatMoney(o.amount)})` : ''}`)
      .join('\n');
    await i.editReply({ embeds: [info('Recent orders', lines)] });
    return;
  }

  // All remaining subcommands target an order by number.
  const seq = i.options.getInteger('number', true);
  const order = await getOrderBySeq(seq);
  if (!order) {
    await i.editReply({ embeds: [denied(`No order #${seq}.`)] });
    return;
  }

  if (sub === 'status') {
    await i.editReply({ embeds: [renderOrderCard(order)] });
    return;
  }

  if (sub === 'claim') {
    const updated = await transitionOrder(order.id, 'open', 'claimed', { claimedBy: i.user.id });
    await finish(i, order, updated, `You claimed order #${seq}.`, 'That order is not open.');
    return;
  }

  if (sub === 'fulfill') {
    const amount = i.options.getInteger('amount', true);
    const updated = await transitionOrder(order.id, 'claimed', 'fulfilled', { amount });
    await finish(i, order, updated, `Order #${seq} fulfilled — ${formatMoney(amount)} collected.`, 'That order must be claimed first.');
    return;
  }

  if (sub === 'cancel') {
    const isClaimer = order.claimedBy === i.user.id;
    if (!isClaimer && !isHighCommand(actor.rank)) {
      await i.editReply({ embeds: [denied('Only the handler or High Command can cancel an order.')] });
      return;
    }
    const updated = await transitionOrder(order.id, order.status, 'cancelled');
    await finish(i, order, updated, `Order #${seq} cancelled. No money moved.`, 'That order is already closed.');
    return;
  }

  if (sub === 'done') {
    if (order.amount === null) {
      await i.editReply({ embeds: [denied(`Order #${seq} has no amount yet. Run \`/order fulfill\` first.`)] });
      return;
    }
    // Guarded transition ensures this runs at most once.
    const updated = await transitionOrder(order.id, 'fulfilled', 'done');
    if (!updated) {
      await i.editReply({ embeds: [denied('That order is not fulfilled (or already done).')] });
      return;
    }
    try {
      const entry = await recordEntry({
        book: 'white',
        direction: 'inflow',
        amount: updated.amount!,
        reason: `Order #${updated.orderSeq} — ${updated.customer}${updated.serviceLevel ? ` (${updated.serviceLevel})` : ''}`,
        source: 'order',
        ref: `#${updated.orderSeq}`,
        createdBy: i.user.id,
      });
      await setOrderLedgerEntry(updated.id, entry.id);
    } catch (err) {
      // The ledger write failed — roll the order back so it isn't "done" with no money behind it.
      await transitionOrder(updated.id, 'done', 'fulfilled').catch(() => {});
      throw err;
    }
    const fresh = (await getOrderBySeq(seq))!;
    if (i.guild) await refreshOrderCard(i.guild, fresh);
    await i.editReply({
      embeds: [done('Order closed.', `**#${seq}** paid — ${formatMoney(updated.amount!)} posted to the white book.`)],
    });
    return;
  }
}

/** Shared tail for the simple transitions: refresh the card and reply. */
async function finish(
  i: ChatInputCommandInteraction,
  before: Order,
  updated: Order | null,
  ok: string,
  fail: string,
) {
  if (!updated) {
    await i.editReply({ embeds: [denied(fail)] });
    return;
  }
  if (i.guild) await refreshOrderCard(i.guild, updated);
  await i.editReply({ embeds: [done('Done.', ok)] });
}
