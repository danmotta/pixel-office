import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BRIDGE_PORT, OfficeStore, getLocalLanIp } from './store.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_HTML_PATH = path.resolve(__dirname, '..', 'dist', 'office-app.html');
const DEFAULT_MINI_HTML_PATH = path.resolve(__dirname, '..', 'dist', 'mini-app.html');
const DEFAULT_LOGO_PATH = path.resolve(__dirname, '..', 'assets', 'logo.svg');
const MAX_BODY_BYTES = 512 * 1024;

function resolveAllowedOrigin(originHeader) {
  if (!originHeader || typeof originHeader !== 'string') return null;
  if (
    /^(chrome|edge|moz)-extension:\/\/[a-z0-9-]+$/i.test(originHeader) ||
    /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(originHeader)
  ) {
    return originHeader;
  }
  return null;
}

function setCorsHeaders(req, res) {
  const allowed = resolveAllowedOrigin(req.headers.origin);
  if (allowed) {
    res.setHeader('Access-Control-Allow-Origin', allowed);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Pixel-Office-Pin');
}

function isLoopbackAddress(addr) {
  if (!addr || typeof addr !== 'string') return true;
  return (
    addr === '127.0.0.1' ||
    addr === '::1' ||
    addr === '::ffff:127.0.0.1' ||
    addr.startsWith('127.')
  );
}

function parsePinCookie(cookieHeader) {
  if (!cookieHeader || typeof cookieHeader !== 'string') return '';
  const match = cookieHeader.match(/(?:^|;\s*)po_pin=(\d{4})(?:;|$)/);
  return match ? match[1] : '';
}

function renderPinPromptHtml(pathname) {
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>Pixel Office v4.1 — Acesso LAN Protegido</title>
<style>
  body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0b0c10;color:#f7f8f8;font-family:Inter,"Segoe UI",system-ui,sans-serif}
  form{background:#12141a;border:1px solid #262934;border-radius:12px;padding:24px;width:280px;text-align:center;box-shadow:0 12px 32px rgba(0,0,0,.45)}
  h1{font-size:16px;margin:0 0 6px}
  p{font-size:12.5px;color:#8a8f98;margin:0 0 16px}
  input{width:120px;text-align:center;font-size:22px;letter-spacing:.25em;padding:8px;border-radius:8px;border:1px solid #323644;background:#0b0c10;color:#f7f8f8;margin-bottom:14px}
  button{width:100%;padding:9px;border-radius:8px;border:0;background:#5e6ad2;color:#fff;font-weight:600;cursor:pointer}
</style>
</head>
<body>
  <form method="GET" action="${pathname}">
    <h1>🔒 Pixel Office LAN</h1>
    <p>Digite o PIN de 4 dígitos configurado no escritório:</p>
    <input type="password" name="pin" maxlength="4" pattern="[0-9]{4}" inputmode="numeric" placeholder="••••" autofocus required/>
    <button type="submit">Entrar</button>
  </form>
</body>
</html>`;
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function probeExistingHealth(port) {
  return new Promise((resolve) => {
    const req = http.get(
      `http://127.0.0.1:${port}/health`,
      { timeout: 600 },
      (res) => {
        let data = '';
        res.setEncoding('utf8');
        res.on('data', (c) => {
          data += c;
        });
        res.on('end', () => {
          try {
            const parsed = JSON.parse(data);
            resolve(Boolean(parsed && parsed.ok && parsed.service === 'pixel-office'));
          } catch {
            resolve(false);
          }
        });
      }
    );
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
    req.on('error', () => resolve(false));
  });
}

function snapshotSignature(snapshot) {
  return JSON.stringify({
    stats: snapshot.stats,
    agents: snapshot.agents,
    prefs: snapshot.prefs,
    reposLen: snapshot.projectsAndRepos?.length || 0,
    w5: snapshot.analytics?.window5h?.totalTokens || 0,
    alertsLen: snapshot.alerts?.length || 0,
    xp: snapshot.progression?.xp || 0,
    feedHead: snapshot.feed[0]?.ts || 0,
    feedLen: snapshot.feed.length,
  });
}

export async function startHttpBridge(options = {}) {
  const store = options.store || new OfficeStore();
  const htmlPath = options.htmlPath || DEFAULT_HTML_PATH;
  const miniHtmlPath = options.miniHtmlPath || DEFAULT_MINI_HTML_PATH;
  const port = Number(options.port || BRIDGE_PORT);
  const sseClients = new Set();
  let lastBroadcastSig = '';

  const broadcastSnapshot = (force = false) => {
    if (sseClients.size === 0) return;
    const snapshot = store.getSnapshot();
    const sig = snapshotSignature(snapshot);
    if (!force && sig === lastBroadcastSig) return;
    lastBroadcastSig = sig;
    const payload = `data: ${JSON.stringify(snapshot)}\n\n`;
    for (const res of sseClients) {
      if (res.writableEnded || res.destroyed) {
        sseClients.delete(res);
        continue;
      }
      try {
        res.write(payload);
      } catch {
        sseClients.delete(res);
      }
    }
  };

  const handleJsonPost = async (req, res, fn) => {
    try {
      const body = await readJsonBody(req);
      const snapshot = fn(body);
      broadcastSnapshot(true);
      sendJson(res, 200, { ok: true, snapshot });
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err.message });
    }
  };

  const initPrefs = store.prefsStore?.get?.() || {};
  let currentHost =
    options.host ||
    (initPrefs.lanEnabled || process.env.PIXEL_OFFICE_LAN === '1' ? '0.0.0.0' : '127.0.0.1');
  let currentServer = null;
  let rebinding = false;

  const handleRequest = async (req, res) => {
    setCorsHeaders(req, res);

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    const url = new URL(req.url || '/', `http://127.0.0.1:${port}`);
    const pathname = url.pathname;
    const lanIp = getLocalLanIp();
    const lanUrl = `http://${lanIp}:${port}/mini`;

    if (req.method === 'GET' && pathname === '/health') {
      sendJson(res, 200, {
        ok: true,
        service: 'pixel-office',
        version: '4.2.0',
        port,
        bindHost: currentHost,
        lanEnabled: currentHost === '0.0.0.0',
        lanUrl,
      });
      return;
    }

    if (req.method === 'GET' && pathname === '/manifest.webmanifest') {
      const manifest = {
        name: 'Pixel Office Mini',
        short_name: 'Pixel Office',
        description: 'Painel mobile leve v4.2 para acompanhar agentes, consumo e Kanban na LAN.',
        start_url: '/mini',
        scope: '/',
        display: 'standalone',
        background_color: '#0b0c10',
        theme_color: '#0b0c10',
        icons: [
          {
            src: '/mini-icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      };
      res.writeHead(200, {
        'Content-Type': 'application/manifest+json; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(JSON.stringify(manifest));
      return;
    }

    if (req.method === 'GET' && pathname === '/mini-icon.svg') {
      try {
        const svg = fs.readFileSync(DEFAULT_LOGO_PATH, 'utf8');
        res.writeHead(200, {
          'Content-Type': 'image/svg+xml; charset=utf-8',
          'Cache-Control': 'public, max-age=3600',
        });
        res.end(svg);
      } catch {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not found');
      }
      return;
    }

    // Require 4-digit PIN for non-loopback LAN clients
    if (!isLoopbackAddress(req.socket?.remoteAddress)) {
      const prefs = store.prefsStore?.get?.() || {};
      const expectedPin = String(prefs.lanPin || '4748');
      const queryPin = url.searchParams.get('pin') || '';
      const headerPin = String(req.headers['x-pixel-office-pin'] || '');
      const cookiePin = parsePinCookie(req.headers.cookie);
      const providedPin = queryPin || headerPin || cookiePin;

      if (providedPin !== expectedPin) {
        if (pathname.startsWith('/api/')) {
          sendJson(res, 401, { ok: false, error: 'PIN de 4 dígitos inválido ou ausente para acesso LAN.' });
        } else {
          res.writeHead(401, {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store',
          });
          res.end(renderPinPromptHtml(pathname));
        }
        return;
      }

      if (queryPin === expectedPin) {
        res.setHeader('Set-Cookie', `po_pin=${expectedPin}; Path=/; SameSite=Lax`);
      }
    }

    if (
      req.method === 'GET' &&
      (pathname === '/' || pathname === '/index.html' || pathname === '/mini')
    ) {
      const targetHtmlPath =
        pathname === '/mini' && fs.existsSync(miniHtmlPath) ? miniHtmlPath : htmlPath;
      try {
        const html = fs.readFileSync(targetHtmlPath, 'utf8');
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
        });
        res.end(html);
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end(`Pixel Office UI not built yet (${err.message}). Run npm.cmd run build.`);
      }
      return;
    }

    if (req.method === 'GET' && pathname === '/api/state') {
      sendJson(res, 200, store.getSnapshot());
      return;
    }

    if (req.method === 'GET' && pathname === '/api/repo-diff') {
      const targetPath = url.searchParams.get('path') || '';
      const diffResult = await store.getRepoDiff(targetPath);
      sendJson(res, diffResult.ok ? 200 : 400, diffResult);
      return;
    }

    if (req.method === 'GET' && pathname === '/api/daily-report') {
      const format = (url.searchParams.get('format') || 'md').toLowerCase();
      const isoDate = new Date().toISOString().slice(0, 10);
      if (format === 'obsidian') {
        const markdown = store.generateObsidianReport();
        sendJson(res, 200, {
          ok: true,
          format: 'obsidian',
          filename: `Pixel-Office-${isoDate}.md`,
          markdown,
        });
        return;
      }
      if (format === 'html') {
        const html = store.generateHtmlReport();
        if (url.searchParams.get('raw') === '1') {
          res.writeHead(200, {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store',
          });
          res.end(html);
          return;
        }
        sendJson(res, 200, {
          ok: true,
          format: 'html',
          filename: `Pixel-Office-${isoDate}.html`,
          html,
        });
        return;
      }
      sendJson(res, 200, {
        ok: true,
        format: 'md',
        filename: `Pixel-Office-${isoDate}.md`,
        markdown: store.generateDailyReport(),
      });
      return;
    }

    if (req.method === 'POST' && pathname === '/api/export/obsidian') {
      try {
        const body = await readJsonBody(req);
        const result = store.exportObsidianToVault(body.vaultPath);
        sendJson(res, 200, result);
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err.message });
      }
      return;
    }

    if (req.method === 'GET' && pathname === '/api/events') {
      res.socket?.setNoDelay?.(true);
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      });
      const initial = store.getSnapshot();
      lastBroadcastSig = snapshotSignature(initial);
      res.write(`data: ${JSON.stringify(initial)}\n\n`);
      sseClients.add(res);
      const cleanup = () => sseClients.delete(res);
      req.once('close', cleanup);
      res.once('close', cleanup);
      res.once('error', cleanup);
      return;
    }

    if (req.method === 'POST' && pathname === '/api/hook-event') {
      try {
        const body = await readJsonBody(req);
        store.ingestHookEvent(body);
        broadcastSnapshot(true);
        sendJson(res, 200, { ok: true });
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err.message });
      }
      return;
    }

    if (req.method === 'POST' && pathname === '/api/gemini-event') {
      try {
        const body = await readJsonBody(req);
        store.ingestGeminiEvent(body);
        broadcastSnapshot(true);
        sendJson(res, 200, { ok: true });
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err.message });
      }
      return;
    }

    if (req.method === 'POST' && pathname === '/api/external-event') {
      try {
        const body = await readJsonBody(req);
        const snapshot = store.ingestExternalEvent(body);
        broadcastSnapshot(true);
        sendJson(res, 200, { ok: true, snapshot });
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err.message });
      }
      return;
    }

    if (req.method === 'POST' && pathname === '/api/clear-offline') {
      const snapshot = store.clearOffline();
      broadcastSnapshot(true);
      sendJson(res, 200, { ok: true, snapshot });
      return;
    }

    if (req.method === 'POST' && pathname === '/api/prefs') {
      try {
        const prevLan = Boolean(store.prefsStore?.get?.()?.lanEnabled);
        const body = await readJsonBody(req);
        const snapshot = store.updatePrefs(body);
        const nextLan = Boolean(snapshot?.prefs?.lanEnabled);
        broadcastSnapshot(true);
        sendJson(res, 200, { ok: true, snapshot });
        if (!options.host && prevLan !== nextLan) {
          const targetHost = nextLan || process.env.PIXEL_OFFICE_LAN === '1' ? '0.0.0.0' : '127.0.0.1';
          setImmediate(() => {
            rebindServer(targetHost).catch((err) => {
              console.error(`[pixel-office] LAN hot-rebind failed: ${err.message}`);
            });
          });
        }
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err.message });
      }
      return;
    }

    if (req.method === 'POST' && pathname === '/api/rooms') {
      await handleJsonPost(req, res, (body) => store.manageRoom(body));
      return;
    }

    if (req.method === 'POST' && pathname === '/api/kanban') {
      await handleJsonPost(req, res, (body) => store.manageKanban(body));
      return;
    }

    if (req.method === 'POST' && pathname === '/api/repos/refresh') {
      const snapshot = await store.refreshReposAsync();
      broadcastSnapshot(true);
      sendJson(res, 200, { ok: true, snapshot });
      return;
    }

    if (req.method === 'POST' && pathname === '/api/consolidate') {
      try {
        const body = await readJsonBody(req);
        const result = store.consolidateMemory(body);
        broadcastSnapshot(true);
        sendJson(res, 200, result);
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err.message });
      }
      return;
    }

    sendJson(res, 404, { ok: false, error: 'Not found' });
  };

  async function rebindServer(nextHost) {
    if (rebinding || !currentServer || nextHost === currentHost) return;
    rebinding = true;
    const oldServer = currentServer;
    try {
      for (const res of sseClients) {
        try {
          res.end();
        } catch {
          // ignore
        }
      }
      sseClients.clear();
      if (typeof oldServer.closeIdleConnections === 'function') {
        oldServer.closeIdleConnections();
      }
      await new Promise((done) => oldServer.close(() => done()));

      const nextServer = http.createServer(handleRequest);
      await new Promise((resolveListen, rejectListen) => {
        nextServer.once('error', rejectListen);
        nextServer.listen(port, nextHost, () => {
          nextServer.removeListener('error', rejectListen);
          resolveListen();
        });
      });
      currentServer = nextServer;
      currentHost = nextHost;
      console.error(
        `[pixel-office] Hot-rebound HTTP/SSE bridge to http://${nextHost}:${port} (LAN: ${nextHost === '0.0.0.0' ? 'ON' : 'OFF'})`
      );
    } catch (err) {
      console.error(`[pixel-office] Rebind to ${nextHost}:${port} failed (${err.message}); restoring ${currentHost}`);
      const fallbackServer = http.createServer(handleRequest);
      await new Promise((done) => {
        fallbackServer.once('error', done);
        fallbackServer.listen(port, currentHost, done);
      });
      currentServer = fallbackServer;
    } finally {
      rebinding = false;
    }
  }

  currentServer = http.createServer(handleRequest);

  const pollTimer = setInterval(() => {
    try {
      broadcastSnapshot(false);
    } catch {
      // ignore background tick errors
    }
  }, 1500);
  pollTimer.unref();

  const keepaliveTimer = setInterval(() => {
    for (const res of sseClients) {
      if (res.writableEnded || res.destroyed) {
        sseClients.delete(res);
        continue;
      }
      try {
        res.write(': keepalive\n\n');
      } catch {
        sseClients.delete(res);
      }
    }
  }, 15000);
  keepaliveTimer.unref();

  return await new Promise((resolve) => {
    currentServer.once('error', async (err) => {
      clearInterval(pollTimer);
      clearInterval(keepaliveTimer);
      if (err && err.code === 'EADDRINUSE') {
        const healthy = await probeExistingHealth(port);
        if (healthy) {
          console.error(
            `[pixel-office] Port ${port} already served by an active Pixel Office bridge; reusing existing instance.`
          );
          resolve({ reusedExisting: true, port, stop: async () => {} });
          return;
        }
        console.error(
          `[pixel-office] Port ${port} is occupied by another service; running in MCP-only mode.`
        );
        resolve({ reusedExisting: false, portOccupied: true, port, stop: async () => {} });
        return;
      }
      console.error(`[pixel-office] HTTP bridge failed to start: ${err.message}`);
      resolve({ reusedExisting: false, error: err.message, port, stop: async () => {} });
    });

    currentServer.listen(port, currentHost, () => {
      console.error(
        `[pixel-office] HTTP/SSE bridge v4.1 listening at http://${currentHost}:${port} (LAN: http://${getLocalLanIp()}:${port}/mini)`
      );
      const stop = async () => {
        clearInterval(pollTimer);
        clearInterval(keepaliveTimer);
        for (const res of sseClients) {
          try {
            res.end();
          } catch {
            // ignore
          }
        }
        sseClients.clear();
        if (currentServer) {
          if (typeof currentServer.closeIdleConnections === 'function') {
            currentServer.closeIdleConnections();
          }
          await new Promise((done) => currentServer.close(() => done()));
        }
      };
      resolve({ reusedExisting: false, port, server: currentServer, stop });
    });
  });
}

const isDirectEntry =
  process.argv[1] &&
  path.basename(process.argv[1]) === 'http-bridge.mjs' &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectEntry) {
  startHttpBridge().catch((err) => {
    console.error('[pixel-office] Fatal bridge error:', err);
    process.exit(1);
  });
}
