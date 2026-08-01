import {
  SlashCommandBuilder,
  type ChatInputCommandInteraction,
  MessageFlags,
} from 'discord.js';
import {
  RANKS,
  RANK_SPEC,
  isRank,
  nextRankUp,
  nextRankDown,
  type Rank,
} from '../lib/ranks.js';
import { formatCallsign, formatNickname, BandFullError } from '../lib/callsign.js';
import { denied, done } from '../lib/embeds.js';
import { isHighCommand, outranks } from '../lib/permissions.js';
import { refreshRoster, syncMember } from '../lib/sync.js';
import { dismissMember, getMember, logRosterEvent, setRank } from '../db/members.js';

const rankChoices = RANKS.map((r) => ({ name: RANK_SPEC[r].label, value: r }));

export const promoteData = new SlashCommandBuilder()
  .setName('promote')
  .setDescription('Move a member up one rank.')
  .addUserOption((o) => o.setName('user').setDescription('Who').setRequired(true));

export const demoteData = new SlashCommandBuilder()
  .setName('demote')
  .setDescription('Move a member down one rank.')
  .addUserOption((o) => o.setName('user').setDescription('Who').setRequired(true));

export const setrankData = new SlashCommandBuilder()
  .setName('setrank')
  .setDescription('Set a member to a specific rank.')
  .addUserOption((o) => o.setName('user').setDescription('Who').setRequired(true))
  .addStringOption((o) =>
    o.setName('rank').setDescription('New rank').setRequired(true).addChoices(...rankChoices),
  );

export const dismissData = new SlashCommandBuilder()
  .setName('dismiss')
  .setDescription('Remove a member from the roster and release their callsign.')
  .addUserOption((o) => o.setName('user').setDescription('Who').setRequired(true));

/**
 * Shared guard: caller must be High Command and outrank the target.
 * Assumes the interaction has already been deferred (ephemeral).
 */
async function guard(i: ChatInputCommandInteraction) {
  const actor = await getMember(i.user.id);
  if (!isHighCommand(actor?.rank)) {
    await i.editReply({ embeds: [denied('High Command only.')] });
    return null;
  }
  const target = i.options.getUser('user', true);
  const record = await getMember(target.id);
  if (!record || record.status !== 'active') {
    await i.editReply({ embeds: [denied(`<@${target.id}> is not on the active roster.`)] });
    return null;
  }
  if (actor && !outranks(actor.rank, record.rank)) {
    await i.editReply({ embeds: [denied('You cannot act on someone at or above your own rank.')] });
    return null;
  }
  return { actor, record, target };
}

async function applyRank(i: ChatInputCommandInteraction, targetId: string, rank: Rank, action: string) {
  let updated;
  try {
    updated = await setRank(targetId, rank);
  } catch (err) {
    const msg = err instanceof BandFullError ? err.message : 'Could not change that rank.';
    await i.editReply({ embeds: [denied(msg)] });
    return;
  }

  const gm = await i.guild?.members.fetch(targetId).catch(() => null);
  const problems = gm
    ? await syncMember(gm, {
        callsignNumber: updated.callsignNumber,
        rank: updated.rank,
        rpName: updated.rpName,
      })
    : [];

  await logRosterEvent({
    actorDiscordId: i.user.id,
    targetDiscordId: targetId,
    action,
    detail: `${RANK_SPEC[rank].label} — ${formatCallsign(updated.callsignNumber)}`,
  });
  if (i.guild) await refreshRoster(i.guild);

  const embed = done(
    'Roster updated.',
    `<@${targetId}> is now **${RANK_SPEC[rank].label}**.\n\n\`${formatNickname(updated.callsignNumber, updated.rank, updated.rpName)}\``,
  );
  if (problems.length) embed.addFields({ name: 'Note', value: problems.join('; ') });
  await i.editReply({ embeds: [embed] });
}

export async function executePromote(i: ChatInputCommandInteraction) {
  await i.deferReply({ flags: MessageFlags.Ephemeral });
  const g = await guard(i);
  if (!g) return;
  const up = nextRankUp(g.record.rank);
  if (!up) {
    await i.editReply({ embeds: [denied(`${RANK_SPEC[g.record.rank].label} is the top of the chain.`)] });
    return;
  }
  // Promoting someone INTO your own rank (or above) is still off limits.
  if (g.actor && !outranks(g.actor.rank, up)) {
    await i.editReply({ embeds: [denied('That promotion would place them at or above your own rank.')] });
    return;
  }
  await applyRank(i, g.target.id, up, 'roster.promote');
}

export async function executeDemote(i: ChatInputCommandInteraction) {
  await i.deferReply({ flags: MessageFlags.Ephemeral });
  const g = await guard(i);
  if (!g) return;
  const down = nextRankDown(g.record.rank);
  if (!down) {
    await i.editReply({ embeds: [denied(`${RANK_SPEC[g.record.rank].label} is the bottom of the chain.`)] });
    return;
  }
  await applyRank(i, g.target.id, down, 'roster.demote');
}

export async function executeSetrank(i: ChatInputCommandInteraction) {
  await i.deferReply({ flags: MessageFlags.Ephemeral });
  const g = await guard(i);
  if (!g) return;
  const rank = i.options.getString('rank', true);
  if (!isRank(rank)) {
    await i.editReply({ embeds: [denied('Unknown rank.')] });
    return;
  }
  if (g.actor && !outranks(g.actor.rank, rank)) {
    await i.editReply({ embeds: [denied('You cannot set someone to your own rank or above.')] });
    return;
  }
  await applyRank(i, g.target.id, rank, 'roster.setrank');
}

export async function executeDismiss(i: ChatInputCommandInteraction) {
  await i.deferReply({ flags: MessageFlags.Ephemeral });
  const g = await guard(i);
  if (!g) return;
  const removed = await dismissMember(g.target.id);

  await logRosterEvent({
    actorDiscordId: i.user.id,
    targetDiscordId: g.target.id,
    action: 'roster.dismiss',
    detail: `released ${formatCallsign(removed.callsignNumber)}`,
  });
  if (i.guild) await refreshRoster(i.guild);

  await i.editReply({
    embeds: [
      done(
        'Dismissed.',
        `<@${g.target.id}> is off the roster. Callsign \`${formatCallsign(removed.callsignNumber)}\` is back in the pool.`,
      ),
    ],
  });
}
