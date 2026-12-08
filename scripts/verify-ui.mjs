import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startHttpBridge } from '../src/http-bridge.mjs';
import { EVENTS_FILE, OfficeStore, SNAPSHOT_FILE } from '../src/store.mjs';
import { LIMEZU_CHARS } from '../src/ui/world-sprites.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function assert(condition, message) {
  if (!condition) {
    throw new Error(`[verify-ui] ASSERTION FAILED: ${message}`);
  }
}

function collectJsFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectJsFiles(full, out);
    } else if (entry.isFile() && /\.(m?js)$/i.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

async function run() {
  console.log('=== [1/4] Syntax check (node --check) across src/, scripts/, and dist/ ===');
  const files = [
    ...collectJsFiles(path.join(ROOT, 'src')),
    ...collectJsFiles(path.join(ROOT, 'scripts')),
  ];
  const distServer = path.join(ROOT, 'dist', 'mcp-server.mjs');
  if (fs.existsSync(distServer)) files.push(distServer);

  for (const file of files) {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe', windowsHide: true });
    console.log(`  OK: ${path.relative(ROOT, file)}`);
  }

  console.log('\n=== [2/4] Sprite key audit (topdown-atlas-map.json & atlas-map.json) ===');
  const topdownMap = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'assets', 'tilesets', 'topdown-atlas-map.json'), 'utf8')
  );
  const atlasMap = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'assets', 'tilesets', 'atlas-map.json'), 'utf8')
  );
  const topdownKeys = new Set(Object.keys(topdownMap.sprites || topdownMap));
  const atlasKeys = new Set(Object.keys(atlasMap.sprites || atlasMap));

  const uiFiles = [
    path.join(ROOT, 'src', 'ui', 'world-sprites.js'),
    path.join(ROOT, 'src', 'ui', 'office-canvas.js'),
  ];
  const referencedTopDown = new Set();
  const referencedAtlas = new Set();

  for (const file of uiFiles) {
    const src = fs.readFileSync(file, 'utf8');
    let m;
    const tdLiteralRe = /drawTopDown(?:Sprite|Frame)\s*\(\s*[^,]+,\s*['"]([^'"]+)['"]/g;
    while ((m = tdLiteralRe.exec(src)) !== null) {
      referencedTopDown.add(m[1]);
    }
    const atlasLiteralRe = /drawAtlasSprite\s*\(\s*[^,]+,\s*['"]([^'"]+)['"]/g;
    while ((m = atlasLiteralRe.exec(src)) !== null) {
      referencedAtlas.add(m[1]);
    }
  }

  // Dynamic keys resolved at runtime
  for (const ch of LIMEZU_CHARS || ['adam', 'alex', 'amelia', 'bob']) {
    referencedTopDown.add(`char_${ch}_idle`);
    referencedTopDown.add(`char_${ch}_walk`);
  }
  for (const k of [
    'chair_up',
    'chair_down',
    'car_red_l',
    'car_red_r',
    'car_orange_l',
    'car_orange_r',
    'car_blue_l',
    'car_blue_r',
    'patio_umbrella_red',
    'patio_umbrella_mint',
    'bed_1',
    'bed_2',
    'bed_3',
  ]) {
    referencedTopDown.add(k);
  }
  for (const k of [
    'deskModern',
    'deskOak',
    'sofaCaramel',
    'sofaNavy',
    'arcadePink',
    'arcadePurple',
    'bistroRed',
    'bistroBlue',
    'wallAcoustic',
    'wallWainscot',
    'wallWindow',
    'wallPainting',
  ]) {
    referencedAtlas.add(k);
  }

  const missingTopDown = [...referencedTopDown].filter((k) => !topdownKeys.has(k));
  const missingAtlas = [...referencedAtlas].filter((k) => !atlasKeys.has(k));

  console.log(
    `  Top-Down keys referenced: ${referencedTopDown.size}/${topdownKeys.size} (missing: ${missingTopDown.length})`
  );
  console.log(
    `  Office Atlas keys referenced: ${referencedAtlas.size}/${atlasKeys.size} (missing: ${missingAtlas.length})`
  );
  assert(missingTopDown.length === 0, `Missing TopDown keys: ${missingTopDown.join(', ')}`);
  assert(missingAtlas.length === 0, `Missing Atlas keys: ${missingAtlas.join(', ')}`);

  console.log('\n=== [3/4] Bundle audit (dist/office-app.html & dist/mcp-server.mjs) ===');
  const htmlPath = path.join(ROOT, 'dist', 'office-app.html');
  assert(fs.existsSync(htmlPath), 'dist/office-app.html does not exist');
  const htmlStat = fs.statSync(htmlPath);
  const html = fs.readFileSync(htmlPath, 'utf8');
  console.log(
    `  dist/office-app.html: ${htmlStat.size} bytes (${(htmlStat.size / 1024).toFixed(2)} KiB)`
  );
  assert(htmlStat.size < 2 * 1024 * 1024, 'dist/office-app.html exceeds 2 MiB limit');

  const requiredHtmlTokens = [
    '__PO_ATLAS_URI__',
    '__PO_TOPDOWN_URI__',
    'btn-standup',
    'btn-pomodoro',
    'btn-sound',
    'mini-control-bar',
    'is-mini-mode',
    'data-filter="claude-code"',
    'drawer-floorplan-block',
    'repo-difftour-block',
    'cfg-sound-profile',
    'cfg-lan-enabled',
    'cfg-lan-pin',
    'cfg-lan-qr-svg',
    'btn-copy-lan-url',
    'btn-open-manual-from-settings',
    'manual-tabs',
    'cfg-push-webhook',
    'cfg-obsidian-vault',
  ];
  for (const token of requiredHtmlTokens) {
    assert(html.includes(token), `dist/office-app.html missing required token: ${token}`);
  }

  const miniHtmlPath = path.join(ROOT, 'dist', 'mini-app.html');
  assert(fs.existsSync(miniHtmlPath), 'dist/mini-app.html does not exist');
  const miniStat = fs.statSync(miniHtmlPath);
  const miniHtmlSrc = fs.readFileSync(miniHtmlPath, 'utf8');
  console.log(
    `  dist/mini-app.html: ${miniStat.size} bytes (${(miniStat.size / 1024).toFixed(2)} KiB)`
  );
  assert(miniStat.size < 150 * 1024, 'dist/mini-app.html exceeds 150 KiB limit');
  assert(miniHtmlSrc.includes('/manifest.webmanifest'), 'dist/mini-app.html missing manifest link');
  assert(miniHtmlSrc.includes('mini-nav'), 'dist/mini-app.html missing mini-nav');
  assert(miniHtmlSrc.includes('mini-guide-card'), 'dist/mini-app.html missing mini-guide-card');

  assert(fs.existsSync(distServer), 'dist/mcp-server.mjs does not exist');
  const mcpStat = fs.statSync(distServer);
  const mcpSrc = fs.readFileSync(distServer, 'utf8');
  console.log(
    `  dist/mcp-server.mjs: ${mcpStat.size} bytes (${(mcpStat.size / 1024).toFixed(2)} KiB)`
  );
  assert(mcpSrc.includes('manage_office_kanban'), 'dist/mcp-server.mjs missing manage_office_kanban');
  assert(mcpSrc.includes('4.2.0'), 'dist/mcp-server.mjs missing version 4.2.0');

  console.log('\n=== [4/4] Live HTTP bridge & OfficeStore smoke test ===');
  const hadEvents = fs.existsSync(EVENTS_FILE);
  const prevEvents = hadEvents ? fs.readFileSync(EVENTS_FILE) : null;
  const hadSnapshot = fs.existsSync(SNAPSHOT_FILE);
  const prevSnapshot = hadSnapshot ? fs.readFileSync(SNAPSHOT_FILE) : null;

  const testPort = 14748 + Math.floor(Math.random() * 1000);
  const store = new OfficeStore();
  const bridge = await startHttpBridge({ store, port: testPort, host: '127.0.0.1' });
  const baseUrl = `http://127.0.0.1:${testPort}`;

  try {
    // 1. GET /health
    const healthRes = await fetch(`${baseUrl}/health`);
    assert(healthRes.status === 200, `/health returned ${healthRes.status}`);
    const health = await healthRes.json();
    assert(health.ok === true && health.version === '4.2.0', 'Invalid /health payload');
    assert(typeof health.lanUrl === 'string' && health.lanUrl.endsWith('/mini'), 'Missing lanUrl in /health');
    assert(typeof health.bindHost === 'string' && typeof health.lanEnabled === 'boolean', 'Missing bindHost/lanEnabled in /health');
    console.log(`  OK: GET /health -> v${health.version} (${health.lanUrl})`);

    // 2. GET /, GET /mini (lightweight PWA), GET /manifest.webmanifest & /mini-icon.svg
    const rootRes = await fetch(`${baseUrl}/`);
    assert(rootRes.status === 200, `GET / returned ${rootRes.status}`);
    const rootHtml = await rootRes.text();
    assert(rootHtml.includes('Pixel Office'), 'GET / did not return UI HTML');

    const miniRes = await fetch(`${baseUrl}/mini`);
    assert(miniRes.status === 200, `GET /mini returned ${miniRes.status}`);
    const miniHtml = await miniRes.text();
    assert(miniHtml.includes('mini-nav') && miniHtml.length < 150 * 1024, 'GET /mini did not return lightweight PWA HTML');

    const manifestRes = await fetch(`${baseUrl}/manifest.webmanifest`);
    assert(manifestRes.status === 200, `GET /manifest.webmanifest returned ${manifestRes.status}`);
    const manifestJson = await manifestRes.json();
    assert(manifestJson.start_url === '/mini', 'Invalid manifest start_url');

    const iconRes = await fetch(`${baseUrl}/mini-icon.svg`);
    assert(iconRes.status === 200, `GET /mini-icon.svg returned ${iconRes.status}`);
    console.log('  OK: GET /, GET /mini (lightweight PWA), /manifest.webmanifest, /mini-icon.svg');

    // 3. GET /api/state
    const stateRes = await fetch(`${baseUrl}/api/state`);
    assert(stateRes.status === 200, `GET /api/state returned ${stateRes.status}`);
    const state = await stateRes.json();
    assert(state.version === '4.2.0', `Expected state.version 4.2.0, got ${state.version}`);
    assert(typeof state.prefs?.soundProfile === 'string', 'Missing prefs.soundProfile');
    assert(typeof state.stats?.claudeCodeCount === 'number', 'Missing stats.claudeCodeCount');
    console.log('  OK: GET /api/state');

    // 4. GET /api/daily-report?format=obsidian
    const obsRes = await fetch(`${baseUrl}/api/daily-report?format=obsidian`);
    assert(obsRes.status === 200, `GET /api/daily-report?format=obsidian returned ${obsRes.status}`);
    const obs = await obsRes.json();
    assert(
      obs.ok === true &&
        obs.format === 'obsidian' &&
        typeof obs.markdown === 'string' &&
        obs.markdown.startsWith('---') &&
        obs.markdown.includes('pixel-office') &&
        obs.markdown.includes('[[') &&
        obs.markdown.includes('tokens_24h:'),
      'Invalid Obsidian daily report'
    );
    console.log(`  OK: GET /api/daily-report?format=obsidian (${obs.filename})`);

    // 5. GET /api/daily-report?format=html
    const htmlRepRes = await fetch(`${baseUrl}/api/daily-report?format=html`);
    assert(htmlRepRes.status === 200, `GET /api/daily-report?format=html returned ${htmlRepRes.status}`);
    const htmlRep = await htmlRepRes.json();
    assert(
      htmlRep.ok === true &&
        htmlRep.format === 'html' &&
        typeof htmlRep.html === 'string' &&
        htmlRep.html.includes('<svg'),
      'Invalid HTML daily report'
    );
    console.log(`  OK: GET /api/daily-report?format=html (${htmlRep.filename})`);

    // 6. POST /api/external-event
    const extRes = await fetch(`${baseUrl}/api/external-event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: 'verify-cc-agent',
        source: 'claude-code',
        room: 'pixel-office',
        title: 'Smoke Test Claude Code',
        model: 'Claude Sonnet 4',
        state: 'coding',
        currentTool: 'Edit',
        toolSummary: 'src/store.mjs',
        touchedFile: 'src/store.mjs',
      }),
    });
    assert(extRes.status === 200, `POST /api/external-event returned ${extRes.status}`);
    const extPayload = await extRes.json();
    assert(extPayload.ok === true, 'external-event response not ok');
    const ccAgent = (extPayload.snapshot?.agents || []).find((a) =>
      String(a.id).includes('verify-cc-agent')
    );
    assert(Boolean(ccAgent), 'Ingested external Claude Code agent not found in snapshot');
    assert(
      Array.isArray(ccAgent.touchedFiles) && ccAgent.touchedFiles.includes('src/store.mjs'),
      'Ingested external agent missing touchedFiles entry'
    );
    console.log('  OK: POST /api/external-event (Claude Code + Floorplan touchedFiles)');
  } finally {
    await bridge.stop();
    if (hadEvents && prevEvents !== null) {
      fs.writeFileSync(EVENTS_FILE, prevEvents);
    }
    if (hadSnapshot && prevSnapshot !== null) {
      fs.writeFileSync(SNAPSHOT_FILE, prevSnapshot);
    }
  }

  console.log('\n[verify-ui] ALL v4.1.0 VERIFICATION CHECKS PASSED!');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
