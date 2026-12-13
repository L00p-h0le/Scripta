import type { FullConfig } from '@playwright/test';
import { createServer } from 'vite';

export default async function startVite(config: FullConfig) {
  const baseURL = config.projects[0]?.use.baseURL;
  if (!baseURL) throw new Error('Set a baseURL for the Scripta browser tests.');
  const url = new URL(baseURL);
  const server = await createServer({
    server: { host: url.hostname, port: Number(url.port), strictPort: true, hmr: false },
  });
  await server.listen();
  return () => server.close();
}
