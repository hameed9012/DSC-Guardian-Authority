import type { Guild, GuildMember } from 'discord.js';
import { formatNickname } from './callsign.js';
import { RANKS, type Rank } from './ranks.js';
import { rankRoleIds } from './config.js';
import { getRosterConfig, listActive, setRosterConfig } from '../db/members.js';
import { renderRoster } from './roster.js';

/**
 * Brings a Discord member in line with their roster record: nickname set to
 * `DS-07 | ES | Name`, exactly one rank role applied.
 *
 * Failures here are reported, not thrown — Discord will refuse to rename or
 * re-role anyone above the bot in the role hierarchy (notably the server
 * owner), and that must not abort the database work that already succeeded.
 */
export async function syncMember(
  gm: GuildMember,
  opts: { callsignNumber: number; rank: Rank; rpName: string },
): Promise<string[]> {
  const problems: string[] = [];
  const roles = rankRoleIds();

  try {
    await gm.setNickname(formatNickname(opts.callsignNumber, opts.rank, opts.rpName));
  } catch {
    problems.push("couldn't set their nickname (they may outrank the bot)");
  }

  const wanted = roles[opts.rank];
  const allRankRoles = RANKS.map((r) => roles[r]).filter((v): v is string => !!v);

  try {
    const remove = allRankRoles.filter((id) => id !== wanted && gm.roles.cache.has(id));
    if (remove.length) await gm.roles.remove(remove);
    if (wanted && !gm.roles.cache.has(wanted)) await gm.roles.add(wanted);
  } catch {
    problems.push("couldn't update their rank roles (check the bot's role position)");
  }

  return problems;
}

/** Redraws the roster message the bot owns, if one has been set up. */
export async function refreshRoster(guild: Guild): Promise<void> {
  const cfg = await getRosterConfig(guild.id);
  if (!cfg?.channel_id) return;

  const channel = await guild.channels.fetch(cfg.channel_id).catch(() => null);
  if (!channel || !channel.isTextBased()) return;

  const embed = renderRoster(await listActive());

  if (cfg.message_id) {
    const existing = await channel.messages.fetch(cfg.message_id).catch(() => null);
    if (existing) {
      await existing.edit({ embeds: [embed] });
      return;
    }
  }

  const sent = await channel.send({ embeds: [embed] });
  await setRosterConfig(guild.id, channel.id, sent.id);
}
