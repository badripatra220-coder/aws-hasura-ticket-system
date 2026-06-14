import { describe, expect, it } from 'vitest';
import { loginFormSchema, ticketFormSchema } from '../src/schemas/forms';

describe('form validation', () => {
  it('accepts a valid ticket', () => {
    expect(ticketFormSchema.safeParse({ title: 'VPN connection fails', description: 'The VPN connection times out after authentication.', category: 'Network', priority: 'High' }).success).toBe(true);
  });

  it('rejects incomplete ticket and login input', () => {
    expect(ticketFormSchema.safeParse({ title: 'x', description: 'short', category: 'Bad', priority: 'High' }).success).toBe(false);
    expect(loginFormSchema.safeParse({ email: 'invalid', password: 'short' }).success).toBe(false);
  });
});
