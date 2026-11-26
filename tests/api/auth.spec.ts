import { test, expect } from '../../src/fixtures';
import { users } from '../../src/data/users';
import { contractErrors, errorSchema } from '../../src/schemas';

test.describe('Auth API', () => {
  test('valid credentials return a session token @smoke', async ({ api }) => {
    const res = await api.login(users.standard);
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.token).toMatch(/^[a-f0-9]{48}$/);
    expect(body.user).toEqual({ id: 'u1', email: users.standard.email, name: 'Standard User' });
    expect(body.user).not.toHaveProperty('password');
  });

  test('email is case-insensitive', async ({ api }) => {
    const res = await api.login({ ...users.standard, email: users.standard.email.toUpperCase() });
    expect(res.status()).toBe(200);
  });

  const negative = [
    { name: 'wrong password', creds: { ...users.standard, password: 'nope' }, status: 401, code: 'INVALID_CREDENTIALS' },
    { name: 'unknown user', creds: { email: 'ghost@shoplite.test', password: 'Passw0rd!' }, status: 401, code: 'INVALID_CREDENTIALS' },
    { name: 'locked account', creds: users.locked, status: 423, code: 'ACCOUNT_LOCKED' },
    { name: 'missing password', creds: { email: users.standard.email }, status: 400, code: 'VALIDATION_ERROR' },
    { name: 'empty body', creds: {}, status: 400, code: 'VALIDATION_ERROR' },
  ];

  for (const c of negative) {
    test(`rejects ${c.name} with ${c.status} ${c.code}`, async ({ api }) => {
      const res = await api.login(c.creds);
      expect(res.status()).toBe(c.status);
      const body = await res.json();
      expect(contractErrors(errorSchema, body)).toEqual([]);
      expect(body.error.code).toBe(c.code);
    });
  }

  test('does not leak which part of the credentials was wrong (no user enumeration)', async ({ api }) => {
    const wrongPassword = await (await api.login({ ...users.standard, password: 'nope' })).json();
    const unknownUser = await (await api.login({ email: 'ghost@shoplite.test', password: 'nope' })).json();
    expect(wrongPassword).toEqual(unknownUser);
  });

  test('protected endpoints reject missing and forged tokens', async ({ api }) => {
    const items = [{ productId: 'p-100', qty: 1 }];
    expect((await api.quote({ items })).status()).toBe(401);
    expect((await api.withToken('forged-token').quote({ items })).status()).toBe(401);
  });
});
