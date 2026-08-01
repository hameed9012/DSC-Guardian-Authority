import 'dotenv/config';
import { RANKS, roleEnvKey, type Rank } from './ranks.js';

function required(name: string): string {
  const v = process.env[name];
  if (!v || !v.trim()) throw new Error(`Missing required environment variable: ${name}`);
  return v.trim();
}

export const config = {
  discordToken: required('DISCORD_TOKEN'),
  clientId: required('DISCORD_CLIENT_ID'),
  guildId: required('DISCORD_GUILD_ID'),
};

/** Rank -> Discord role id. Ranks with no configured role are simply skipped. */
export function rankRoleIds(): Partial<Record<Rank, string>> {
  const out: Partial<Record<Rank, string>> = {};
  for (const r of RANKS) {
    const v = process.env[roleEnvKey(r)];
    if (v && v.trim()) out[r] = v.trim();
  }
  return out;
}
