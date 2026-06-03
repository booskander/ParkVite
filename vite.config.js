import { defineConfig } from 'vite';

export default defineConfig({
  root: '.',
  server: {
    port: 5173,
    open: true,
    // Allow ngrok / loca.lt tunnels (leading dot = subdomain wildcard)
    allowedHosts: ['.ngrok-free.app', '.ngrok.io', '.ngrok.app', '.loca.lt'],
  },
  test: {
    environment: 'jsdom',
  },
});
