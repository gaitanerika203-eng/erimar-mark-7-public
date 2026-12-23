'use strict';
const http = require('node:http');
const health = require('./api/health.js');
const plan = require('./api/plan.js');

const server = http.createServer(async (req, res) => {
  try {
    const path = new URL(req.url || '/', 'http://127.0.0.1').pathname;
    if (path === '/api/health') return health(req, res);
    if (path === '/api/plan') return await plan(req, res);
    res.statusCode = 404;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify({ error: 'not_found' }));
  } catch {
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
    }
    res.end(JSON.stringify({ error: 'internal_error' }));
  }
});

const port = Number(process.env.PORT || 3000);
server.listen(port, '0.0.0.0', () => {
  process.stdout.write('ERIMAR MARK 7 Dify gateway listening on ' + port + '\n');
});
