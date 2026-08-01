import { describe, it, expect } from 'vitest';
import { isHighCommand, outranks } from './permissions.js';

describe('isHighCommand', () => {
  it('accepts the top three ranks', () => {
    expect(isHighCommand('head-of-organization')).toBe(true);
    expect(isHighCommand('underboss')).toBe(true);
    expect(isHighCommand('tenente')).toBe(true);
  });

  it('rejects the rest', () => {
    expect(isHighCommand('elite-soldier')).toBe(false);
    expect(isHighCommand('soldier')).toBe(false);
    expect(isHighCommand('senior-enforcer')).toBe(false);
    expect(isHighCommand('enforcer')).toBe(false);
  });

  it('rejects unfiled members', () => {
    expect(isHighCommand(null)).toBe(false);
    expect(isHighCommand(undefined)).toBe(false);
  });
});

describe('outranks', () => {
  it('lets seniors act on juniors', () => {
    expect(outranks('head-of-organization', 'underboss')).toBe(true);
    expect(outranks('underboss', 'enforcer')).toBe(true);
  });

  it('blocks juniors acting on seniors', () => {
    expect(outranks('tenente', 'head-of-organization')).toBe(false);
    expect(outranks('enforcer', 'soldier')).toBe(false);
  });

  it('blocks acting on your own rank', () => {
    expect(outranks('underboss', 'underboss')).toBe(false);
    expect(outranks('head-of-organization', 'head-of-organization')).toBe(false);
  });
});
