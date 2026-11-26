export interface Credentials {
  email: string;
  password: string;
}

/** Seeded test accounts. In a real project these come from a vault / CI secrets. */
export const users = {
  standard: { email: 'standard@shoplite.test', password: 'Passw0rd!' },
  second: { email: 'second@shoplite.test', password: 'Passw0rd!' },
  locked: { email: 'locked@shoplite.test', password: 'Passw0rd!' },
} satisfies Record<string, Credentials>;
