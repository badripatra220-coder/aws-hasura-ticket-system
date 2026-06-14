import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from '../src/lib/password.js';

describe('password hashing', () => {
  it('accepts the correct password and rejects a different password', async () => {
    const encoded = await hashPassword('ProductionPassword!123');
    expect(encoded.startsWith('scrypt$')).toBe(true);
    await expect(verifyPassword('ProductionPassword!123', encoded)).resolves.toBe(true);
    await expect(verifyPassword('WrongPassword!123', encoded)).resolves.toBe(false);
  });

  it('rejects malformed hashes without throwing', async () => {
    await expect(verifyPassword('ProductionPassword!123', 'invalid')).resolves.toBe(false);
  });
});
