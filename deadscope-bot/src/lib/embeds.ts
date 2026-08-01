import { EmbedBuilder } from 'discord.js';

/** Scope Amber — the same accent the website runs on. */
export const AMBER = 0xf59e0b;
export const DENIED = 0x991b1b;
export const DONE = 0x3f6212;
export const WARN = 0xb45309;

const base = (color: number, title: string, description?: string) => {
  const e = new EmbedBuilder().setColor(color).setTitle(title);
  if (description) e.setDescription(description);
  return e;
};

export const info = (title: string, description?: string) => base(AMBER, title, description);
export const denied = (description: string) => base(DENIED, 'Denied', description);
export const done = (title: string, description?: string) => base(DONE, title, description);
export const warn = (title: string, description?: string) => base(WARN, title, description);
