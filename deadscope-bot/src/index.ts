import { Client, GatewayIntentBits, Events, MessageFlags } from 'discord.js';
import { config } from './lib/config.js';
import { commandMap } from './commands/index.js';
import { denied } from './lib/embeds.js';
import { pool } from './db/client.js';
import { handleShipmentModal } from './interactions/shipments.js';

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers],
});

client.once(Events.ClientReady, async (c) => {
  console.log(`DeadScope online as ${c.user.tag}`);
  // Warm the connection pool so the first command isn't slowed by a cold connect.
  try {
    await pool.query('select 1');
    console.log('Database connection ready.');
  } catch (err) {
    console.error('Database warm-up failed:', (err as Error).message);
  }
});

client.on(Events.InteractionCreate, async (interaction) => {
  // Pop-up form submissions (currently: the /log shipment modal).
  if (interaction.isModalSubmit()) {
    try {
      await handleShipmentModal(interaction);
    } catch (err) {
      console.error(`modal ${interaction.customId} failed:`, err);
      const payload = { embeds: [denied('Something went wrong filing that. It has been logged.')] };
      try {
        if (interaction.deferred || interaction.replied) await interaction.editReply(payload);
        else await interaction.reply({ ...payload, flags: MessageFlags.Ephemeral });
      } catch {
        /* token expired */
      }
    }
    return;
  }

  if (!interaction.isChatInputCommand()) return;

  const command = commandMap.get(interaction.commandName);
  if (!command) return;

  try {
    await command.execute(interaction);
  } catch (err) {
    console.error(`/${interaction.commandName} failed:`, err);

    // The interaction may already be deferred or replied to; pick the right escape hatch.
    const payload = { embeds: [denied('Something went wrong on our end. It has been logged.')] };
    try {
      if (interaction.deferred) await interaction.editReply(payload);
      else if (interaction.replied) await interaction.followUp({ ...payload, flags: MessageFlags.Ephemeral });
      else await interaction.reply({ ...payload, flags: MessageFlags.Ephemeral });
    } catch {
      /* the interaction token expired — nothing more we can do */
    }
  }
});

client.login(config.discordToken);
