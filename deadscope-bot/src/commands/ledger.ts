import {
  SlashCommandBuilder,
  MessageFlags,
  EmbedBuilder,
  type ChatInputCommandInteraction,
} from 'discord.js';
import { AMBER, denied, done } from '../lib/embeds.js';
import { parseAmount, formatMoney } from '../lib/money.js';
import { isHighCommand } from '../lib/permissions.js';
import { getMember } from '../db/members.js';
import { recordEntry, bookSummary, recentEntries, type Book } from '../db/ledger.js';

export const data = new SlashCommandBuilder()
  .setName('ledger')
  .setDescription('The company books.')
  .addSubcommand((s) =>
    s
      .setName('record')
      .setDescription('File a single entry by hand.')
      .addIntegerOption((o) => o.setName('amount').setDescription('Whole dollars').setRequired(true).setMinValue(1))
      .addStringOption((o) =>
        o
          .setName('direction')
          .setDescription('Money in or out')
          .setRequired(true)
          .addChoices({ name: 'Inflow', value: 'inflow' }, { name: 'Outflow', value: 'outflow' }),
      )
      .addStringOption((o) =>
        o
          .setName('book')
          .setDescription('Which book')
          .setRequired(true)
          .addChoices({ name: 'White (on the record)', value: 'white' }, { name: 'Black (off the record)', value: 'black' }),
      )
      .addStringOption((o) => o.setName('reason').setDescription('What for').setRequired(true).setMaxLength(200)),
  )
  .addSubcommand((s) => s.setName('summary').setDescription('Balances on both books.'));

export async function execute(i: ChatInputCommandInteraction) {
  await i.deferReply({ flags: MessageFlags.Ephemeral });

  const actor = await getMember(i.user.id);
  if (!isHighCommand(actor?.rank)) {
    await i.editReply({ embeds: [denied('High Command only.')] });
    return;
  }

  if (i.options.getSubcommand() === 'record') {
    const amount = parseAmount(String(i.options.getInteger('amount', true)));
    if (amount === null) {
      await i.editReply({ embeds: [denied('Amount must be a whole number of at least 1.')] });
      return;
    }
    const direction = i.options.getString('direction', true) as 'inflow' | 'outflow';
    const book = i.options.getString('book', true) as Book;
    const reason = i.options.getString('reason', true).trim();

    await recordEntry({ book, direction, amount, reason, source: 'manual', createdBy: i.user.id });
    await i.editReply({
      embeds: [
        done(
          'Entry filed.',
          `**${direction === 'inflow' ? '+' : '−'}${formatMoney(amount)}** on the **${book}** book\n${reason}`,
        ),
      ],
    });
    return;
  }

  // summary
  const [white, black] = await Promise.all([bookSummary('white'), bookSummary('black')]);
  const [whiteRecent, blackRecent] = await Promise.all([recentEntries('white', 5), recentEntries('black', 5)]);

  const bookField = (label: string, s: typeof white, recent: typeof whiteRecent) => {
    const lines = recent.length
      ? recent
          .map((e) => `${e.direction === 'inflow' ? '+' : '−'}${formatMoney(e.amount)} — ${e.reason}`)
          .join('\n')
      : '_no entries_';
    return {
      name: `${label} book`,
      value:
        `In ${formatMoney(s.inflow)} · Out ${formatMoney(s.outflow)} · **Net ${formatMoney(s.net)}**\n` +
        `\`\`\`\n${lines}\n\`\`\``,
    };
  };

  const embed = new EmbedBuilder()
    .setColor(AMBER)
    .setTitle('The books')
    .setDescription('_The totals do not reconcile. This is by design._')
    .addFields(bookField('White', white, whiteRecent), bookField('Black', black, blackRecent));

  await i.editReply({ embeds: [embed] });
}
