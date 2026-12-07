import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, sep, extname } from 'node:path';
import { randomUUID } from 'node:crypto';
import { createGame, advance, preview, coach, DEFAULT_DECISION, SUPPLIERS, EVENTS, inventoryValue, quantity } from './engine.js';
const root = resolve(fileURLToPath(new URL('../public/', import.meta.url)));
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml' };
const IDLE_MS = 4 * 60 * 60 * 1000;
const view = s => ({ ...s, inventoryValue: inventoryValue(s), rawStock: quantity(s.raw), finishedStock: quantity(s.finished),
  complete: s.round === s.maxRounds, event: EVENTS[s.round] || null, coach: coach(s) });
async function body(req) {
  let text = '';
  for await (const chunk of req) { text += chunk; if (Buffer.byteLength(text) > 16384) throw new Error('请求内容过长'); }
  try { return JSON.parse(text || '{}'); } catch { throw new Error('JSON 格式无效'); }
}
export function makeServer() {
  const sessions = new Map();
  const cleanup = setInterval(() => { for (const [id, s] of sessions) if (Date.now() - s.touched > IDLE_MS) sessions.delete(id); }, 60000).unref();
  const server = createServer(async (req, res) => {
    const send = (status, data) => { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(data)); };
    try {
      const url = new URL(req.url, 'http://localhost');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('X-Frame-Options', 'DENY');
      res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'");
      if (url.pathname.startsWith('/api/')) {
        if (req.method !== 'GET') {
          if (req.headers.origin && req.headers.origin !== `http://${req.headers.host}` && req.headers.origin !== `https://${req.headers.host}`) return send(403, { error: '不允许跨站请求' });
          if (!req.headers['content-type']?.startsWith('application/json')) return send(415, { error: '需要 application/json' });
        }
        if (url.pathname === '/api/config' && req.method === 'GET') return send(200, { defaults: DEFAULT_DECISION, suppliers: SUPPLIERS, coachMode: 'rule-based', sessionPersistence: 'memory' });
        if (url.pathname === '/api/games' && req.method === 'POST') {
          if (sessions.size >= 500) return send(503, { error: '训练会话已满，请稍后重试' });
          const input = await body(req), state = createGame(input.seed ?? 42), id = randomUUID();
          sessions.set(id, { state, touched: Date.now() }); return send(201, { id, state: view(state) });
        }
        const match = new RegExp('^/api/games/([a-f0-9-]+)(?:/(round|preview|export))?$').exec(url.pathname);
        if (!match) return send(404, { error: '接口不存在' });
        const game = sessions.get(match[1]);
        if (!game) return send(404, { error: '训练记录已失效，请重新开局。服务器重启或闲置四小时会清除记录。' });
        game.touched = Date.now();
        if (!match[2] && req.method === 'GET') return send(200, view(game.state));
        if (match[2] === 'export' && req.method === 'GET') {
          res.setHeader('Content-Disposition', 'attachment; filename=orange-game-report.json');
          return send(200, { exportedAt: new Date().toISOString(), model: 'orange-training-v1', state: view(game.state) });
        }
        if (req.method !== 'POST') return send(405, { error: '请求方法不支持' });
        const input = await body(req);
        if (input.expectedRound !== game.state.round) return send(409, { error: '轮次已变化，请刷新训练数据后重试' });
        if (match[2] === 'preview') return send(200, { ...preview(game.state, input.decision), coach: coach(game.state, input.decision) });
        if (match[2] === 'round') { game.state = advance(game.state, input.decision); return send(200, view(game.state)); }
        return send(404, { error: '接口不存在' });
      }
      if (!['GET', 'HEAD'].includes(req.method)) return send(405, { error: '请求方法不支持' });
      const pathname = decodeURIComponent(url.pathname);
      const path = resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
      if (!path.startsWith(root + sep) && path !== resolve(root, 'index.html')) return send(403, { error: '禁止访问' });
      const content = await readFile(path);
      res.writeHead(200, { 'Content-Type': types[extname(path)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      res.end(req.method === 'HEAD' ? undefined : content);
    } catch (error) {
      if (error.code === 'ENOENT' || error.code === 'EISDIR') return send(404, { error: '文件不存在' });
      send(400, { error: error.message || '无法处理请求' });
    }
  });
  server.on('close', () => clearInterval(cleanup));
  server.requestTimeout = 15000;
  return server;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 3000), host = process.env.HOST || '127.0.0.1';
  makeServer().listen(port, host, () => console.log(`Orange supply-chain lab: http://${host}:${port}`));
}
