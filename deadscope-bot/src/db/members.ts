import { query } from './client.js';
import { nextFreeCallsign } from '../lib/callsign.js';
import type { Rank } from '../lib/ranks.js';

export interface Member {
  discordId: string;
  callsignNumber: number;
  rank: Rank;
  rpName: string;
  nickname: string | null;
  status: 'active' | 'dismissed';
  joinedAt: string;
  updatedAt: string;
}

interface Row {
  discord_id: string;
  callsign_number: number;
  rank: Rank;
  rp_name: string;
  nickname: string | null;
  status: 'active' | 'dismissed';
  joined_at: string | Date;
  updated_at: string | Date;
}

const toMember = (r: Row): Member => ({
  discordId: r.discord_id,
  callsignNumber: r.callsign_number,
  rank: r.rank,
  rpName: r.rp_name,
  nickname: r.nickname,
  status: r.status,
  joinedAt: new Date(r.joined_at).toISOString(),
  updatedAt: new Date(r.updated_at).toISOString(),
});

/** Wraps a query so failures carry a human-readable context. */
async function rows<T = Row>(context: string, text: string, params?: unknown[]): Promise<T[]> {
  try {
    return await query<T>(text, params);
  } catch (err) {
    throw new Error(`${context}: ${(err as Error).message}`);
  }
}

export async function getMember(discordId: string): Promise<Member | null> {
  const r = await rows('Could not read member', 'select * from members where discord_id = $1', [discordId]);
  return r[0] ? toMember(r[0]) : null;
}

export async function listActive(): Promise<Member[]> {
  const r = await rows(
    'Could not list roster',
    "select * from members where status = 'active' order by callsign_number asc",
  );
  return r.map(toMember);
}

/** Callsign numbers currently held by active members. */
export async function takenCallsigns(): Promise<number[]> {
  const r = await rows<{ callsign_number: number }>(
    'Could not read callsigns',
    "select callsign_number from members where status = 'active'",
  );
  return r.map((row) => row.callsign_number);
}

/**
 * Files a new member, allocating the lowest free callsign in their rank's band.
 * Throws BandFullError if the band has no room. If two files race for the same
 * number, the partial unique index rejects the loser (Postgres error 23505).
 */
export async function createMember(input: {
  discordId: string;
  rank: Rank;
  rpName: string;
}): Promise<Member> {
  const number = nextFreeCallsign(input.rank, await takenCallsigns());
  const r = await rows(
    'Could not file member',
    `insert into members (discord_id, callsign_number, rank, rp_name, status, updated_at)
     values ($1, $2, $3, $4, 'active', now())
     on conflict (discord_id) do update set
       callsign_number = excluded.callsign_number,
       rank            = excluded.rank,
       rp_name         = excluded.rp_name,
       status          = 'active',
       updated_at      = now()
     returning *`,
    [input.discordId, number, input.rank, input.rpName],
  );
  return toMember(r[0]);
}

/**
 * Moves a member to a new rank and reissues their callsign into that band.
 * Their own current number is excluded from the "taken" pool first, so a
 * one-slot band (e.g. Head of Organization) can be reclaimed by the same person.
 */
export async function setRank(discordId: string, rank: Rank): Promise<Member> {
  const [taken, current] = await Promise.all([takenCallsigns(), getMember(discordId)]);
  const pool = current ? taken.filter((n) => n !== current.callsignNumber) : taken;
  const number = nextFreeCallsign(rank, pool);

  const r = await rows(
    'Could not change rank',
    `update members set rank = $2, callsign_number = $3, updated_at = now()
     where discord_id = $1 returning *`,
    [discordId, rank, number],
  );
  return toMember(r[0]);
}

export async function setNickname(discordId: string, nickname: string | null): Promise<Member> {
  const r = await rows(
    'Could not set nickname',
    'update members set nickname = $2, updated_at = now() where discord_id = $1 returning *',
    [discordId, nickname],
  );
  return toMember(r[0]);
}

export async function setRpName(discordId: string, rpName: string): Promise<Member> {
  const r = await rows(
    'Could not set name',
    'update members set rp_name = $2, updated_at = now() where discord_id = $1 returning *',
    [discordId, rpName],
  );
  return toMember(r[0]);
}

/** Dismissal releases the callsign back into the pool. */
export async function dismissMember(discordId: string): Promise<Member> {
  const r = await rows(
    'Could not dismiss member',
    "update members set status = 'dismissed', updated_at = now() where discord_id = $1 returning *",
    [discordId],
  );
  return toMember(r[0]);
}

export async function setAccessCodeHash(discordId: string, hash: string): Promise<void> {
  await rows(
    'Could not save access code',
    'update members set access_code_hash = $2, access_code_set_at = now(), updated_at = now() where discord_id = $1',
    [discordId, hash],
  );
}

export async function logRosterEvent(input: {
  actorDiscordId: string;
  targetDiscordId: string;
  action: string;
  detail?: string;
}): Promise<void> {
  await rows(
    'Could not write roster event',
    `insert into roster_events (actor_discord_id, target_discord_id, action, detail)
     values ($1, $2, $3, $4)`,
    [input.actorDiscordId, input.targetDiscordId, input.action, input.detail ?? null],
  );
}

export async function getRosterConfig(
  guildId: string,
): Promise<{ guild_id: string; channel_id: string | null; message_id: string | null } | null> {
  const r = await rows<{ guild_id: string; channel_id: string | null; message_id: string | null }>(
    'Could not read roster config',
    'select * from roster_config where guild_id = $1',
    [guildId],
  );
  return r[0] ?? null;
}

export async function setRosterConfig(
  guildId: string,
  channelId: string,
  messageId: string | null,
): Promise<void> {
  await rows(
    'Could not save roster config',
    `insert into roster_config (guild_id, channel_id, message_id) values ($1, $2, $3)
     on conflict (guild_id) do update set channel_id = excluded.channel_id, message_id = excluded.message_id`,
    [guildId, channelId, messageId],
  );
}
