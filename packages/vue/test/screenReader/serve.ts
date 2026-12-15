import vue from '@vitejs/plugin-vue';
import { createServer } from 'vite';

export async function serve() {
  const server = await createServer({
    root: import.meta.dirname,
    plugins: [vue()],
    server: { host: '127.0.0.1', port: 0 },
  });
  await server.listen();
  return server;
}
