import { beforeAll, describe, expect, it } from 'vitest';

beforeAll(() => {
  process.env.DB_HOST = 'localhost';
  process.env.DB_USER = 'test';
  process.env.DB_PASSWORD = 'TestDatabasePassword!123';
  process.env.JWT_SECRET = 'TestJwtSecretThatIsLongerThanThirtyTwoCharacters!';
  process.env.REFRESH_TOKEN_PEPPER = 'TestRefreshPepperLongerThanThirtyTwoCharacters!';
  process.env.PUBLIC_ORIGIN = 'http://localhost:3000';
});

describe('JWT access tokens', () => {
  it('round-trips Hasura identity claims', async () => {
    const { createAccessToken, verifyAccessToken } = await import('../src/lib/tokens.js');
    const token = await createAccessToken({
      userId: 101,
      fullName: 'John Employee',
      email: 'employee@demo.com',
      role: 'employee',
      department: 'Finance',
    });
    await expect(verifyAccessToken(token)).resolves.toEqual({
      userId: 101,
      email: 'employee@demo.com',
      role: 'employee',
    });
  });
});
