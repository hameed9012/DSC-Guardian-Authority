import { REST, Routes } from 'discord.js';
import { config } from './lib/config.js';
import { commands } from './commands/index.js';

/**
 * Registers slash commands to the one guild. Guild commands update instantly,
 * unlike global commands which can take an hour to propagate.
 */
async function main() {
  const rest = new REST({ version: '10' }).setToken(config.discordToken);
  const body = commands.map((c) => c.data.toJSON());

  await rest.put(Routes.applicationGuildCommands(config.clientId, config.guildId), { body });
  console.log(`Registered ${body.length} commands: ${body.map((c) => `/${c.name}`).join(', ')}`);
}

main().catch((err) => {
  console.error('Command deploy failed:', err);
  process.exit(1);
});
