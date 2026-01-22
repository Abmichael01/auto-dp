import { createServer } from 'http';
import { parse } from 'url';
import next from 'next';
import { initWebSocketServer } from './lib/websocket.js';

const dev = process.env.NODE_ENV !== 'production';
const hostname = '0.0.0.0';
const port = parseInt(process.env.PORT || '3002', 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const server = createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url || '/', true);

      // Redirect root to auto-dp-admin
      if (parsedUrl.pathname === '/') {
        res.writeHead(307, { Location: '/auto-dp-admin' });
        res.end();
        return;
      }

      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error('Error occurred handling request:', err);
      res.statusCode = 500;
      res.end('Internal server error');
    }
  });

  // Initialize WebSocket server
  const wss = initWebSocketServer(server);

  // Handle WebSocket upgrade manually (only for /api/ws)
  server.on('upgrade', (request, socket, head) => {
    const pathname = parse(request.url || '', true).pathname;

    if (pathname === '/auto-dp-admin/api/ws') {
      wss?.handleUpgrade(request, socket, head, (ws) => {
        wss?.emit('connection', ws, request);
      });
    } else {
      // Let Next.js handle other WebSocket connections (like HMR)
      socket.destroy();
    }
  });

  console.log('✅ WebSocket server initialized');

  server.listen(port, () => {
    console.log(`> Ready on http://${hostname}:${port}`);
    console.log(`> WebSocket available at ws://${hostname}:${port}/api/ws`);
  });
});
