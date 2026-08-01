import { EmbedBuilder } from 'discord.js';
import { AMBER } from './embeds.js';
import { formatCallsign } from './callsign.js';
import { RANK_ORDER, RANK_SPEC, bandCapacity } from './ranks.js';
import type { Member } from '../db/members.js';

/**
 * Renders the single self-updating roster message, grouped by rank,
 * most senior first. Empty ranks are shown so vacancies are visible.
 */
export function renderRoster(members: Member[]): EmbedBuilder {
  const active = members.filter((m) => m.status === 'active');
  const byRank = new Map<string, Member[]>();
  for (const m of active) {
    const list = byRank.get(m.rank) ?? [];
    list.push(m);
    byRank.set(m.rank, list);
  }

  const embed = new EmbedBuilder()
    .setColor(AMBER)
    .setTitle('DeadScope Corporation — Roster')
    .setFooter({ text: `${active.length} active personnel · updated` })
    .setTimestamp(new Date());

  for (const rank of RANK_ORDER) {
    const spec = RANK_SPEC[rank];
    const list = (byRank.get(rank) ?? []).sort((a, b) => a.callsignNumber - b.callsignNumber);
    const heading = `${spec.label} (${list.length}/${bandCapacity(rank)})`;

    const body = list.length
      ? list.map((m) => `\`${formatCallsign(m.callsignNumber)}\` ${m.rpName}`).join('\n')
      : '_vacant_';

    embed.addFields({ name: heading, value: body, inline: false });
  }

  return embed;
}
