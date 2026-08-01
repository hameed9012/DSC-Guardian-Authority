/**
 * Seeds the roster from the names already recorded in Discord.
 *
 * Discord IDs are unknown here, so each entry is keyed by their Roblox/Discord
 * handle and written with a placeholder id of `seed:<handle>`. Run
 * `/identity create` on the real user afterwards — it upserts by discord_id, so
 * the placeholder row stays behind. Clear them out with:
 *
 *   delete from members where discord_id like 'seed:%';
 *
 * Usage: npx tsx src/seed.ts
 */
import { pool, query } from './db/client.js';
import { nextFreeCallsign } from './lib/callsign.js';
import type { Rank } from './lib/ranks.js';

interface Seed {
  handle: string;
  rpName: string;
  nickname?: string;
  rank: Rank;
}

const SEEDS: Seed[] = [
  { handle: 'GrayWars', rpName: 'Christian Yamada', nickname: 'Axe', rank: 'head-of-organization' },
  { handle: 'WelcometoOhio', rpName: 'Will Rylie', nickname: 'Ghost', rank: 'tenente' },
  { handle: 'ex_tero', rpName: 'Zane Maine', rank: 'elite-soldier' },
  { handle: 'flyey', rpName: 'Harley Quinn', nickname: 'Clown Princess', rank: 'elite-soldier' },
  { handle: 'Zyaire_Cross', rpName: 'Austin Carlos', nickname: 'Cupcake', rank: 'soldier' },
  { handle: 'SideWinder', rpName: 'Joshua Woods', nickname: 'Josh', rank: 'soldier' },
  { handle: 'KingRJ', rpName: "Drac S'curry", nickname: 'Draco', rank: 'soldier' },
  { handle: 'Monster', rpName: 'Dave Bauer', nickname: 'Boatboy', rank: 'soldier' },
  { handle: 'Noob', rpName: 'Susan Hyland', rank: 'enforcer' },
];

async function main() {
  const existing = await query<{ callsign_number: number }>(
    "select callsign_number from members where status = 'active'",
  );
  const taken = existing.map((r) => r.callsign_number);

  for (const s of SEEDS) {
    const number = nextFreeCallsign(s.rank, taken);
    taken.push(number);

    await query(
      `insert into members (discord_id, callsign_number, rank, rp_name, nickname, status)
       values ($1, $2, $3, $4, $5, 'active')
       on conflict (discord_id) do update set
         callsign_number = excluded.callsign_number,
         rank            = excluded.rank,
         rp_name         = excluded.rp_name,
         nickname        = excluded.nickname,
         status          = 'active'`,
      [`seed:${s.handle}`, number, s.rank, s.rpName, s.nickname ?? null],
    );

    console.log(`DS-${String(number).padStart(2, '0')}  ${s.rank.padEnd(22)} ${s.rpName}`);
  }

  console.log(`\nSeeded ${SEEDS.length} members.`);
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
