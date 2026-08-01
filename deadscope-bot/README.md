# DeadScope Bot

Identity and roster management for DeadScope Corporation. TypeScript · discord.js · Neon Postgres (`pg`).

## Callsign bands

Every callsign resolves to exactly one rank. Bands are contiguous and non-overlapping.

| Rank | Abbr | Callsigns | Slots |
|---|---|---|---|
| Head of Organization | `HB` | DS-01 | 1 |
| Underboss | `UB` | DS-02 – DS-03 | 2 |
| Tenente | `TNT` | DS-04 – DS-05 | 2 |
| Elite Soldier | `ES` | DS-06 – DS-10 | 5 |
| Soldier | `SLD` | DS-11 – DS-20 | 10 |
| Senior Enforcer | `SEN` | DS-21 – DS-30 | 10 |
| Enforcer | `ENF` | DS-31 – DS-40 | 10 |

Discord nicknames render as `DS-07 | ES | Zane Maine`.

## Commands

**Anyone on the roster**
- `/identity view @user` — their packet: callsign, rank, street name, filed date.

**High Command only** (Head of Organization, Underboss, Tenente)
- `/identity create @user name:<rp name> rank:<rank>` — files them and issues the lowest free callsign in that band.
- `/identity nickname @user [nickname]` — sets or clears a street name. **Stored only**, never written to their Discord name.
- `/identity rename @user name:<rp name>` — corrects an RP name and re-syncs their nickname.
- `/promote @user` · `/demote @user` · `/setrank @user rank:<rank>` — moving rank reissues the callsign into the new band.
- `/dismiss @user` — removes them and releases the callsign back into the pool.
- `/roster-setup #channel` — posts the live roster message; it redraws itself on every change.

You can never act on someone at or above your own rank.

**Logging** (any active member)
- `/log shipment type:<animal|weapon|supply>` — opens a form (origin, destination, quantity, notes) and files the run to that type's channel plus the database.

**Voice** (High Command only)
- `/say message:<text> [channel]` — speak as the company.
- `/ping role:<role> message:<text> [channel]` — summon a role with a call-out.

**Portal access**
- `/portal code` — issue/regenerate your own website access code (shown once, privately).
- `/portal reset user:@x` — *High Command.* DM a fresh access code to another member.

  The code pairs with the member's callsign to sign in to the website Personnel Portal. Only a salted scrypt hash is stored; the website verifies with identical logic (`lib/portal/codes.ts`).

**Orders** (any active member)
- `/order new customer: [level] [details]` — open an order; posts a card to `CHANNEL_ORDERS` (or the current channel).
- `/order claim|fulfill|done|cancel|status number:` · `/order list` — drive the pipeline. `done` posts the amount to the white book exactly once.

**The books** (High Command only)
- `/ledger record amount: direction: book: reason:` — file an entry by hand.
- `/ledger summary` — balances and recent entries on both books.

## Setup

1. **Database** — create a free Neon project, then load the schema:
   ```
   psql "$DATABASE_URL" -f db/schema.sql
   ```
   (or paste `db/schema.sql` into the Neon SQL editor).
2. **Environment** — copy `.env.example` to `.env` and fill it in.
   - `DATABASE_URL` is the **pooled** connection string from the Neon dashboard (the host ends in `-pooler`). Server-side only.
   - Create one Discord role per rank and paste each role id.
   - `CHANNEL_SHIP_*` are the channels each `/log` type files to. Optional — if unset, shipments still record to the database, they just aren't posted publicly.
3. **Install and register**
   ```
   npm install
   npm run deploy     # registers slash commands to your guild
   npm run dev        # or: npm run build && npm start
   ```
4. **Bot permissions** — Manage Nicknames, Manage Roles, Send Messages. In **Server Settings → Roles**, drag the bot's role **above** every rank role, or it cannot rename or re-role anyone.

> Discord will never let the bot rename the server **owner**, regardless of role position. That's a platform rule. The database record is still correct; the bot reports it and moves on.

## Seeding

`npx tsx src/seed.ts` loads the members already recorded in Discord. They're written with placeholder ids (`seed:<handle>`) since their Discord ids aren't known — run `/identity create` on the real accounts afterwards, then clear the placeholders:

```sql
delete from members where discord_id like 'seed:%';
```

## Tests

```
npm test          # vitest
npm run typecheck # tsc --noEmit
```

Coverage focuses on the callsign allocator and the permission ladder — the two places a bug would corrupt the roster.
