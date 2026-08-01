import {
  SlashCommandBuilder,
  MessageFlags,
  type ChatInputCommandInteraction,
} from 'discord.js';
import { generateAccessCode, hashAccessCode } from '../lib/accessCode.js';
import { formatCallsign } from '../lib/callsign.js';
import { AMBER, denied, done } from '../lib/embeds.js';
import { EmbedBuilder } from 'discord.js';
import { isHighCommand } from '../lib/permissions.js';
import { getMember, setAccessCodeHash, logRosterEvent } from '../db/members.js';

export const data = new SlashCommandBuilder()
  .setName('portal')
  .setDescription('Personnel portal access.')
  .addSubcommand((s) =>
    s.setName('code').setDescription('Generate (or regenerate) your own portal access code.'),
  )
  .addSubcommand((s) =>
    s
      .setName('reset')
      .setDescription("Issue a new access code to another member (High Command).")
      .addUserOption((o) => o.setName('user').setDescription('Who').setRequired(true)),
  );

function codeCard(callsign: number, code: string): EmbedBuilder {
  return new EmbedBuilder()
    .setColor(AMBER)
    .setTitle('Personnel Portal — access code')
    .setDescription(
      [
        'Sign in at the **Portal** with:',
        `> **Callsign** \`${formatCallsign(callsign)}\``,
        `> **Access code** \`${code}\``,
        '',
        'This code is shown once. Keep it private — anyone with it can sign in as you.',
        'Run `/portal code` again to replace it (the old one stops working).',
      ].join('\n'),
    );
}

export async function execute(i: ChatInputCommandInteraction) {
  await i.deferReply({ flags: MessageFlags.Ephemeral });
  const sub = i.options.getSubcommand();

  if (sub === 'code') {
    const me = await getMember(i.user.id);
    if (!me || me.status !== 'active') {
      await i.editReply({ embeds: [denied('You are not on the active roster.')] });
      return;
    }
    const code = generateAccessCode();
    await setAccessCodeHash(i.user.id, hashAccessCode(code));
    await logRosterEvent({
      actorDiscordId: i.user.id,
      targetDiscordId: i.user.id,
      action: 'portal.code',
      detail: 'self-issued',
    });
    await i.editReply({ embeds: [codeCard(me.callsignNumber, code)] });
    return;
  }

  // reset — High Command issues a code to someone else and DMs it to them.
  const actor = await getMember(i.user.id);
  if (!isHighCommand(actor?.rank)) {
    await i.editReply({ embeds: [denied('High Command only.')] });
    return;
  }
  const target = i.options.getUser('user', true);
  const member = await getMember(target.id);
  if (!member || member.status !== 'active') {
    await i.editReply({ embeds: [denied(`<@${target.id}> is not on the active roster.`)] });
    return;
  }

  const code = generateAccessCode();
  await setAccessCodeHash(target.id, hashAccessCode(code));
  await logRosterEvent({
    actorDiscordId: i.user.id,
    targetDiscordId: target.id,
    action: 'portal.reset',
    detail: 'issued by high command',
  });

  let delivered = false;
  try {
    const dm = await target.createDM();
    await dm.send({ embeds: [codeCard(member.callsignNumber, code)] });
    delivered = true;
  } catch {
    /* their DMs are closed */
  }

  await i.editReply({
    embeds: [
      delivered
        ? done('Code issued.', `A fresh access code was DM'd to <@${target.id}>.`)
        : denied(
            `Generated a code for <@${target.id}>, but their DMs are closed. Ask them to run \`/portal code\` themselves.`,
          ),
    ],
  });
}
