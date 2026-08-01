import type { ChatInputCommandInteraction, SlashCommandOptionsOnlyBuilder, SlashCommandSubcommandsOnlyBuilder, SlashCommandBuilder } from 'discord.js';
import * as identity from './identity.js';
import * as roster from './roster.js';
import * as admin from './rosterAdmin.js';
import * as log from './log.js';
import * as say from './say.js';
import * as ping from './ping.js';
import * as portal from './portal.js';
import * as ledger from './ledger.js';
import * as order from './order.js';

type AnyBuilder =
  | SlashCommandBuilder
  | SlashCommandOptionsOnlyBuilder
  | SlashCommandSubcommandsOnlyBuilder;

export interface Command {
  data: AnyBuilder;
  execute: (i: ChatInputCommandInteraction) => Promise<void>;
}

export const commands: Command[] = [
  { data: identity.data, execute: identity.execute },
  { data: roster.data, execute: roster.execute },
  { data: admin.promoteData, execute: admin.executePromote },
  { data: admin.demoteData, execute: admin.executeDemote },
  { data: admin.setrankData, execute: admin.executeSetrank },
  { data: admin.dismissData, execute: admin.executeDismiss },
  { data: log.data, execute: log.execute },
  { data: say.data, execute: say.execute },
  { data: ping.data, execute: ping.execute },
  { data: portal.data, execute: portal.execute },
  { data: ledger.data, execute: ledger.execute },
  { data: order.data, execute: order.execute },
];

export const commandMap = new Map(commands.map((c) => [c.data.name, c]));
