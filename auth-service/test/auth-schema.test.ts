import { describe, expect, it } from 'vitest';
import { loginSchema } from '../src/schemas/auth.js';

describe('login schema', () => {
  it('normalizes valid email addresses', () => {
    const parsed = loginSchema.parse({ email: ' USER@Example.COM ', password: 'ProductionPassword!123' });
    expect(parsed.email).toBe('user@example.com');
  });

  it('rejects weak input', () => {
    expect(loginSchema.safeParse({ email: 'bad', password: 'short' }).success).toBe(false);
  });
});
