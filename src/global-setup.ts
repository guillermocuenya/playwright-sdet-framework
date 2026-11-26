import { request, type FullConfig } from '@playwright/test';

/** Puts the system under test in a known state before the run. */
export default async function globalSetup(config: FullConfig): Promise<void> {
  const baseURL = config.projects[0]?.use?.baseURL ?? 'http://localhost:3000';
  const ctx = await request.newContext({ baseURL });
  const res = await ctx.post('/api/test/reset');
  if (res.status() !== 204) {
    throw new Error(`Could not reset the system under test (HTTP ${res.status()}). Is NODE_ENV=test?`);
  }
  await ctx.dispose();
}
