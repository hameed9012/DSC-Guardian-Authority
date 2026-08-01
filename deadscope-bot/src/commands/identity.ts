import {
  SlashCommandBuilder,
  type ChatInputCommandInteraction,
  MessageFlags,
} from 'discord.js';
import { RANKS, RANK_SPEC, isRank, type Rank } from '../lib/ranks.js';
import { formatCallsign, formatNickname, BandFullError } from '../lib/callsign.js';
import { denied, done, info } from '../lib/embeds.js';
import { isHighCommand, outranks } from '../lib/permissions.js';
import { syncMember, refreshRoster } from '../lib/sync.js';
import {
  createMember,
  getMember,
  setNickname,
  setRpName,
  logRosterEvent,
} from '../db/members.js';

const rankChoices = RANKS.map((r) => ({ name: RANK_SPEC[r].label, value: r }));

export const data = new SlashCommandBuilder()
  .setName('identity')
  .setDescription('File, inspect, and maintain personnel identities.')
  .addSubcommand((s) =>
    s
      .setName('create')
      .setDescription('File a new member and issue their callsign.')
      .addUserOption((o) => o.setName('user').setDescription('Who to file').setRequired(true))
      .addStringOption((o) =>
        o.setName('name').setDescription('Their roleplay name').setRequired(true).setMaxLength(64),
      )
      .addStringOption((o) =>
        o.setName('rank').setDescription('Starting rank').setRequired(true).addChoices(...rankChoices),
      ),
  )
  .addSubcommand((s) =>
    s
      .setName('view')
      .setDescription("Pull someone's identity packet.")
      .addUserOption((o) => o.setName('user').setDescription('Who to look up').setRequired(true)),
  )
  .addSubcommand((s) =>
    s
      .setName('nickname')
      .setDescription('Set or clear a street name (stored, not shown in Discord).')
      .addUserOption((o) => o.setName('user').setDescription('Who').setRequired(true))
      .addStringOption((o) =>
        o.setName('nickname').setDescription('Leave empty to clear').setRequired(false).setMaxLength(32),
      ),
  )
  .addSubcommand((s) =>
    s
      .setName('rename')
      .setDescription('Correct a member’s roleplay name.')
      .addUserOption((o) => o.setName('user').setDescription('Who').setRequired(true))
      .addStringOption((o) =>
        o.setName('name').setDescription('New roleplay name').setRequired(true).setMaxLength(64),
      ),
  );

export async function execute(i: ChatInputCommandInteraction) {
  const sub = i.options.getSubcommand();

  // Acknowledge within Discord's 3-second window BEFORE any database work, which
  // on a cold Neon connection can take longer than that. Everything after this
  // responds with editReply. All identity replies are ephemeral; the public
  // record of any change is the roster message, not these confirmations.
  await i.deferReply({ flags: MessageFlags.Ephemeral });

  const actor = await getMember(i.user.id);

  // `view` is the only subcommand anyone on the roster may run.
  if (sub !== 'view' && !isHighCommand(actor?.rank)) {
    await i.editReply({ embeds: [denied('High Command only.')] });
    return;
  }

  const target = i.options.getUser('user', true);

  if (sub === 'create') {
    const rpName = i.options.getString('name', true).trim();
    const rank = i.options.getString('rank', true);
    if (!isRank(rank)) {
      await i.editReply({ embeds: [denied('Unknown rank.')] });
      return;
    }

    const existing = await getMember(target.id);
    if (existing?.status === 'active') {
      await i.editReply({
        embeds: [
          denied(
            `<@${target.id}> is already on the roster as \`${formatCallsign(existing.callsignNumber)}\`. Use \`/setrank\` to move them.`,
          ),
        ],
      });
      return;
    }

    // You cannot file someone at or above your own rank.
    if (actor && !outranks(actor.rank, rank)) {
      await i.editReply({
        embeds: [denied('You cannot file someone at or above your own rank.')],
      });
      return;
    }

    let member;
    try {
      member = await createMember({ discordId: target.id, rank, rpName });
    } catch (err) {
      const msg = err instanceof BandFullError ? err.message : 'Could not file that member.';
      await i.editReply({ embeds: [denied(msg)] });
      return;
    }

    const gm = await i.guild?.members.fetch(target.id).catch(() => null);
    const problems = gm
      ? await syncMember(gm, {
          callsignNumber: member.callsignNumber,
          rank: member.rank,
          rpName: member.rpName,
        })
      : ['they are not in this server'];

    await logRosterEvent({
      actorDiscordId: i.user.id,
      targetDiscordId: target.id,
      action: 'identity.create',
      detail: `${formatCallsign(member.callsignNumber)} ${RANK_SPEC[rank].label} — ${rpName}`,
    });
    if (i.guild) await refreshRoster(i.guild);

    const embed = done(
      'Filed.',
      `<@${target.id}> is on the roster.\n\n**Callsign** \`${formatNickname(member.callsignNumber, member.rank, member.rpName)}\``,
    );
    if (problems.length) embed.addFields({ name: 'Note', value: problems.join('; ') });
    await i.editReply({ embeds: [embed] });
    return;
  }

  const record = await getMember(target.id);
  if (!record) {
    await i.editReply({ embeds: [denied(`<@${target.id}> is not on the roster.`)] });
    return;
  }

  if (sub === 'view') {
    const embed = info(`${formatCallsign(record.callsignNumber)} — ${record.rpName}`)
      .addFields(
        { name: 'Rank', value: RANK_SPEC[record.rank].label, inline: true },
        { name: 'Callsign', value: `\`${formatCallsign(record.callsignNumber)}\``, inline: true },
        { name: 'Status', value: record.status, inline: true },
        { name: 'Street name', value: record.nickname || '_none on file_', inline: true },
        { name: 'Discord', value: `<@${record.discordId}>`, inline: true },
        {
          name: 'Filed',
          value: `<t:${Math.floor(new Date(record.joinedAt).getTime() / 1000)}:D>`,
          inline: true,
        },
      );
    await i.editReply({ embeds: [embed] });
    return;
  }

  if (sub === 'nickname') {
    const nickname = i.options.getString('nickname')?.trim() || null;
    await setNickname(target.id, nickname);
    await logRosterEvent({
      actorDiscordId: i.user.id,
      targetDiscordId: target.id,
      action: 'identity.nickname',
      detail: nickname ?? '(cleared)',
    });
    await i.editReply({
      embeds: [
        done(
          nickname ? 'Street name recorded.' : 'Street name cleared.',
          nickname
            ? `<@${target.id}> is known as **${nickname}**. On file only — their Discord name is unchanged.`
            : `<@${target.id}> no longer has a street name on file.`,
        ),
      ],
    });
    return;
  }

  if (sub === 'rename') {
    const rpName = i.options.getString('name', true).trim();
    const updated = await setRpName(target.id, rpName);
    const gm = await i.guild?.members.fetch(target.id).catch(() => null);
    if (gm) {
      await syncMember(gm, {
        callsignNumber: updated.callsignNumber,
        rank: updated.rank,
        rpName: updated.rpName,
      });
    }
    await logRosterEvent({
      actorDiscordId: i.user.id,
      targetDiscordId: target.id,
      action: 'identity.rename',
      detail: rpName,
    });
    if (i.guild) await refreshRoster(i.guild);
    await i.editReply({
      embeds: [
        done('Name corrected.', `\`${formatNickname(updated.callsignNumber, updated.rank, updated.rpName)}\``),
      ],
    });
  }
}
