import { createServer } from 'node:http';

createServer((req, res) => {
  if (req.url !== '/health') return res.writeHead(404).end();
  res.writeHead(200, { 'X-Nitya-Fixture': 'health-4417', 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ data: { service: 'nitya-server', status: 'ok' } }));
}).listen(4417, '127.0.0.1');
