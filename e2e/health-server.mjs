import { createServer } from 'node:http';

createServer((req, res) => {
  if (req.url === '/api/auth/get-session?test=1') {
    res.writeHead(200, {
      'Content-Type': 'application/json',
      'Set-Cookie': ['first=one; Path=/; HttpOnly', 'second=two; Path=/; HttpOnly'],
    });
    return res.end(JSON.stringify({ cookie: req.headers.cookie, origin: req.headers.origin }));
  }
  if (req.url === '/api/auth/callback/google') {
    return res
      .writeHead(302, {
        Location: 'https://example.com/complete',
        'Set-Cookie': 'oauth=done; Path=/; HttpOnly',
      })
      .end();
  }
  if (req.url !== '/health') return res.writeHead(404).end();
  res.writeHead(200, { 'X-Nitya-Fixture': 'health-4417', 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ data: { service: 'nitya-server', status: 'ok' } }));
}).listen(4417, '127.0.0.1');
