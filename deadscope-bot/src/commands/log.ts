import {
  SlashCommandBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  type ChatInputCommandInteraction,
} from 'discord.js';
import { SHIPMENT_SPEC, SHIPMENT_TYPES, isShipmentType, shipmentModalId } from '../lib/shipments.js';

export const data = new SlashCommandBuilder()
  .setName('log')
  .setDescription('File a shipment to its channel.')
  .addSubcommand((s) =>
    s
      .setName('shipment')
      .setDescription('Log an animal, weapon, or supply shipment.')
      .addStringOption((o) =>
        o
          .setName('type')
          .setDescription('What kind of shipment')
          .setRequired(true)
          .addChoices(...SHIPMENT_TYPES.map((t) => ({ name: SHIPMENT_SPEC[t].label, value: t }))),
      ),
  );

export async function execute(i: ChatInputCommandInteraction) {
  const type = i.options.getString('type', true);
  if (!isShipmentType(type)) return;

  // A slash command may open a modal directly, as long as nothing is awaited
  // first (showModal must be the initial response). Membership is checked when
  // the modal is submitted, so no database call blocks this within the 3s window.
  const modal = new ModalBuilder()
    .setCustomId(shipmentModalId(type))
    .setTitle(SHIPMENT_SPEC[type].label);

  const field = (id: string, label: string, style: TextInputStyle, required: boolean, placeholder?: string) => {
    const input = new TextInputBuilder()
      .setCustomId(id)
      .setLabel(label)
      .setStyle(style)
      .setRequired(required);
    if (placeholder) input.setPlaceholder(placeholder);
    return new ActionRowBuilder<TextInputBuilder>().addComponents(input);
  };

  modal.addComponents(
    field('origin', 'Origin', TextInputStyle.Short, true, 'Where it came from'),
    field('destination', 'Destination', TextInputStyle.Short, true, 'Where it went'),
    field('quantity', 'Quantity', TextInputStyle.Short, true, 'e.g. 40'),
    field('notes', 'Notes', TextInputStyle.Paragraph, false, 'Anything worth recording'),
  );

  await i.showModal(modal);
}
