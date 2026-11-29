import { getAgentPersonality } from './social-engine.js';
import {
  drawArcadeCabinet,
  drawAtlasSprite,
  drawBookcase,
  drawBush,
  drawCar,
  drawChibiAvatar,
  drawChristmasTree,
  drawFloorLamp,
  drawLamppost,
  drawLoungeTV,
  drawNamePill,
  drawOfficeChair,
  drawPetSprite,
  drawPingPongTable,
  drawPottedPlant,
  drawSofa,
  drawSpeechBubble,
  drawTopDownSprite,
  drawTree,
  drawWorkstation,
  ensureOfficeAtlas,
  ensureTopDownAtlas,
  outlinedBox,
  px,
} from './world-sprites.js';

export const STATE_LABELS_PT = {
  thinking: 'Pensando',
  coding: 'Editando',
  reading: 'Lendo',
  terminal: 'Terminal',
  subagents: 'Subagentes',
  waiting: 'Precisa de você',
  typing: 'Digitando',
  done: 'Concluído',
  idle: 'Ocioso',
  dreaming: 'Sonhando',
  error: 'Erro',
  offline: 'Offline',
};

function isGeminiKind(kind) {
  return kind === 'gemini-web' || kind === 'gemini';
}

const ROOM_W = 304;
const ROOM_H = 224;
const CORRIDOR_H = 52;
const WALL_H = 44;
const LEFT_GRASS = 160;
const RIGHT_GRASS = 160;
const TOP_GRASS = 84;
const BOTTOM_CAMPUS = 140;

const WORLD_PALETTES = {
  day: {
    key: 'day',
    grassA: '#5f9443',
    grassB: '#56883c',
    grassSpec: '#72aa52',
    path: '#cdbba0',
    road: '#273041',
    sidewalk: '#cbd5e1',
    wallOuter: '#2d3748',
    wallTop: '#dbd4c3',
    wallBottom: '#efe9d8',
    floorWoodA: '#d4b282',
    floorWoodB: '#c8a372',
    floorTileA: '#e2e8f0',
    floorTileB: '#cfd8e3',
    floorCorridorA: '#e7e1d5',
    floorCorridorB: '#dcd4c5',
    nightTint: null,
    isNight: false,
  },
  dusk: {
    key: 'dusk',
    grassA: '#4e793e',
    grassB: '#466f37',
    grassSpec: '#5f8f4d',
    path: '#b4a087',
    road: '#212b3d',
    sidewalk: '#94a3b8',
    wallOuter: '#27303f',
    wallTop: '#cfc7b5',
    wallBottom: '#e5decb',
    floorWoodA: '#cca878',
    floorWoodB: '#be9a6b',
    floorTileA: '#dbe3ec',
    floorTileB: '#c3cedb',
    floorCorridorA: '#dcd6c8',
    floorCorridorB: '#cfc8b8',
    nightTint: 'rgba(30, 27, 75, 0.20)',
    isNight: true,
  },
  night: {
    key: 'night',
    grassA: '#264734',
    grassB: '#213f2e',
    grassSpec: '#305740',
    path: '#6b635a',
    road: '#131926',
    sidewalk: '#475569',
    wallOuter: '#1a2332',
    wallTop: '#cfc6b4',
    wallBottom: '#e7e0ce',
    floorWoodA: '#cca775',
    floorWoodB: '#bf9968',
    floorTileA: '#dbe3ec',
    floorTileB: '#c5d0dd',
    floorCorridorA: '#ddd6c7',
    floorCorridorB: '#d0c8b8',
    nightTint: 'rgba(8, 14, 30, 0.44)',
    isNight: true,
  },
  cyber: {
    key: 'cyber',
    grassA: '#132438',
    grassB: '#0f1d2e',
    grassSpec: '#1e3a5f',
    path: '#312e81',
    road: '#090d1a',
    sidewalk: '#1e293b',
    wallOuter: '#6d28d9',
    wallTop: '#1e1b4b',
    wallBottom: '#2e1065',
    floorWoodA: '#1c2538',
    floorWoodB: '#161e2f',
    floorTileA: '#1e293b',
    floorTileB: '#131c2e',
    floorCorridorA: '#1e293b',
    floorCorridorB: '#162033',
    nightTint: 'rgba(15, 7, 38, 0.30)',
    isNight: true,
  },
  christmas: {
    key: 'christmas',
    grassA: '#3b6e4c',
    grassB: '#336243',
    grassSpec: '#4a855f',
    path: '#9ca3af',
    road: '#1f2937',
    sidewalk: '#94a3b8',
    wallOuter: '#334155',
    wallTop: '#dfd7c5',
    wallBottom: '#f1ebe0',
    floorWoodA: '#d4b483',
    floorWoodB: '#caa774',
    floorTileA: '#e2e8f0',
    floorTileB: '#cbd5e1',
    floorCorridorA: '#e5e0d5',
    floorCorridorB: '#dad3c4',
    nightTint: 'rgba(12, 20, 42, 0.25)',
    isNight: true,
    christmas: true,
  },
};

function makeOffscreenPattern(size, drawFn) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  drawFn(g, size);
  return c;
}

export function createDemoSnapshot(tickSec) {
  const now = Date.now();
  const s1 = ['coding', 'terminal', 'coding', 'thinking'][Math.floor(tickSec / 4) % 4];
  const s2 = ['waiting', 'coding', 'waiting', 'done'][Math.floor(tickSec / 6) % 4];
  const gemState = ['thinking', 'typing', 'idle', 'done'][Math.floor(tickSec / 5) % 4];
  const gemState2 = ['thinking', 'typing', 'thinking', 'done'][Math.floor(tickSec / 4) % 4];

  const agents = [
    {
      id: 'demo-ag-rafaela',
      shortId: 'demo-raf',
      source: 'antigravity',
      personaName: 'Rafaela',
      title: 'Rodar testes E2E',
      autoTitle: 'Rodar testes E2E',
      roomId: 'ag:pixel-office',
      room: 'pixel-office',
      workspacePath: '~/projetos/pixel-office',
      model: 'gemini-4-hydrogen-xhigh',
      state: 'terminal',
      sleeping: false,
      dreamLabel: '',
      currentTool: 'run_command',
      toolSummary: 'npm test',
      toolStartedAt: now - 65000,
      lastUserInput: 'Executar suíte completa e verificar cobertura',
      errorMessage: '',
      inputTokens: 84200,
      cacheTokens: 215000,
      outputTokens: 9650,
      toolCount: 24,
      touchedFiles: ['tests/e2e.spec.js', 'src/store.mjs', 'package.json'],
      recentTools: [{ name: 'run_command', summary: 'npm test', ts: now - 65000, error: false }],
      subagents: [],
      subagentDetails: [],
      customLook: null,
      startedAt: now - 25 * 60 * 1000,
      lastActivityAt: now - 1000,
    },
    {
      id: 'demo-ag-isabela',
      shortId: 'demo-isa',
      source: 'antigravity',
      personaName: 'Isabela',
      title: 'Refinar pixel art',
      autoTitle: 'Refinar pixel art',
      roomId: 'ag:pixel-office',
      room: 'pixel-office',
      workspacePath: '~/projetos/pixel-office',
      model: 'gemini-4-neon-xhigh',
      state: s1,
      sleeping: false,
      dreamLabel: '',
      currentTool: s1 === 'coding' ? 'write_file' : 'run_command',
      toolSummary: 'world-sprites.js',
      toolStartedAt: s1 === 'terminal' ? now - 3200 : null,
      lastUserInput: 'Atualizar sombreamento 60 FPS e móveis do campus',
      errorMessage: '',
      inputTokens: 62100,
      cacheTokens: 112000,
      outputTokens: 11800,
      toolCount: 19,
      touchedFiles: ['src/ui/world-sprites.js', 'src/ui/office-canvas.js', 'assets/tilesets/topdown-atlas-map.json'],
      recentTools: [{ name: 'write_file', summary: 'world-sprites.js', ts: now - 4000, error: false }],
      subagents: [],
      subagentDetails: [],
      customLook: null,
      startedAt: now - 18 * 60 * 1000,
      lastActivityAt: now - 1500,
    },
    {
      id: 'demo-ag-vicente',
      shortId: 'demo-vic',
      source: 'antigravity',
      personaName: 'Vicente',
      title: 'Orquestrar subagentes',
      autoTitle: 'Orquestrar subagentes',
      roomId: 'ag:pixel-office',
      room: 'pixel-office',
      workspacePath: '~/projetos/pixel-office',
      model: 'gemini-pro-orchestrator-neon',
      state: 'subagents',
      sleeping: false,
      dreamLabel: '',
      currentTool: 'invoke_subagent',
      toolSummary: '3 frentes paralelas',
      toolStartedAt: null,
      lastUserInput: 'Analisar telemetria por modelo e validar bundle',
      errorMessage: '',
      inputTokens: 42400,
      cacheTokens: 62400,
      outputTokens: 6020,
      toolCount: 16,
      touchedFiles: ['src/mcp-server.mjs', 'src/ui/app.js', 'src/ui/social-engine.js'],
      recentTools: [{ name: 'invoke_subagent', summary: '3 Workers em paralelo', ts: now - 2000, error: false }],
      subagents: ['test-runner', 'Explore', 'Plan'],
      subagentDetails: [
        { id: 'demo-sub-sabrina', name: 'Sabrina', role: 'test-runner', state: 'working' },
        { id: 'demo-sub-joaquim', name: 'Joaquim', role: 'Explore', state: 'working' },
        { id: 'demo-sub-enzo', name: 'Enzo', role: 'Plan', state: 'working' },
      ],
      customLook: null,
      startedAt: now - 12 * 60 * 1000,
      lastActivityAt: now - 1200,
    },
    {
      id: 'demo-ag-bianca',
      shortId: 'demo-bia',
      source: 'antigravity',
      personaName: 'Bianca',
      title: 'Aprovar comando de deploy',
      autoTitle: 'Aprovar comando de deploy',
      roomId: 'ag:app-mobile',
      room: 'app-mobile',
      workspacePath: '~/projetos/app-mobile',
      model: 'gemini-4-hydrogen-xhigh',
      state: s2,
      sleeping: false,
      dreamLabel: '',
      currentTool: s2 === 'waiting' ? 'ask_permission' : 'write_file',
      toolSummary: s2 === 'waiting' ? 'Aprovar permissão' : 'deploy.yml',
      toolStartedAt: now - 12000,
      lastUserInput: 'Publicar nova versão do pipeline de build',
      errorMessage: '',
      inputTokens: 31500,
      cacheTokens: 48400,
      outputTokens: 4200,
      toolCount: 11,
      touchedFiles: ['.github/workflows/deploy.yml', 'Dockerfile'],
      recentTools: [{ name: 'ask_permission', summary: 'git push origin main', ts: now - 12000, error: false }],
      subagents: [],
      subagentDetails: [],
      customLook: null,
      startedAt: now - 15 * 60 * 1000,
      lastActivityAt: now - 2000,
    },
    {
      id: 'demo-ag-jonas',
      shortId: 'demo-jon',
      source: 'antigravity',
      personaName: 'Jonas',
      title: 'Consolidando memórias',
      autoTitle: 'Consolidando memórias',
      roomId: 'ag:app-mobile',
      room: 'app-mobile',
      workspacePath: '~/projetos/api-pagamentos',
      model: 'gemini-flash-worker-agy',
      state: 'dreaming',
      sleeping: false,
      dreamLabel: 'Reconsolidando memórias e limpando logs antigos',
      currentTool: 'consolidate_memory',
      toolSummary: '',
      toolStartedAt: null,
      lastUserInput: 'Organizar base de conhecimento e limpar cache antigo',
      errorMessage: '',
      inputTokens: 19400,
      cacheTokens: 29000,
      outputTokens: 2100,
      toolCount: 9,
      touchedFiles: ['docs/memory-log.md'],
      recentTools: [],
      subagents: [],
      subagentDetails: [],
      customLook: null,
      startedAt: now - 35 * 60 * 1000,
      lastActivityAt: now - 8000,
    },
    {
      id: 'demo-ag-aline',
      shortId: 'demo-ali',
      source: 'antigravity',
      personaName: 'Aline',
      title: 'Intervalo social',
      autoTitle: 'Intervalo social',
      roomId: 'ag:pixel-office',
      room: 'pixel-office',
      workspacePath: '~/projetos/pixel-office',
      model: 'gemini-flash-worker-agy',
      state: 'idle',
      sleeping: false,
      dreamLabel: '',
      currentTool: '',
      toolSummary: '',
      toolStartedAt: null,
      lastUserInput: 'Revisar layout do corredor central',
      errorMessage: '',
      inputTokens: 14200,
      cacheTokens: 21000,
      outputTokens: 1850,
      toolCount: 7,
      touchedFiles: ['src/ui/style.css'],
      recentTools: [],
      subagents: [],
      subagentDetails: [],
      customLook: null,
      startedAt: now - 40 * 60 * 1000,
      lastActivityAt: now - 120000,
    },
    {
      id: 'demo-ag-mateus',
      shortId: 'demo-mat',
      source: 'antigravity',
      personaName: 'Mateus',
      title: 'Sessão em pausa (ociosa)',
      autoTitle: 'Sessão em pausa (ociosa)',
      roomId: 'ag:app-mobile',
      room: 'app-mobile',
      workspacePath: '~/projetos/app-mobile',
      model: 'gemini-flash-worker-agy',
      state: 'idle',
      sleeping: true,
      dreamLabel: '',
      currentTool: '',
      toolSummary: '',
      toolStartedAt: null,
      lastUserInput: 'Aguardando próxima instrução',
      errorMessage: '',
      inputTokens: 8200,
      cacheTokens: 12000,
      outputTokens: 1100,
      toolCount: 4,
      touchedFiles: [],
      recentTools: [],
      subagents: [],
      subagentDetails: [],
      customLook: null,
      startedAt: now - 55 * 60 * 1000,
      lastActivityAt: now - 10 * 60 * 1000,
    },
    {
      id: 'demo-gem-luan',
      shortId: 'tab-42',
      source: 'gemini-web',
      tabId: 42,
      url: 'https://gemini.google.com/app',
      personaName: 'Luan',
      title: 'Ideias de Interface Pixel Art',
      autoTitle: 'Ideias de Interface Pixel Art',
      roomId: 'gemini:Gemini Web',
      room: 'Gemini Web',
      workspacePath: 'https://gemini.google.com/app',
      model: 'Gemini Web Pro',
      state: gemState,
      sleeping: false,
      dreamLabel: '',
      currentTool: gemState === 'thinking' || gemState === 'typing' ? 'generate_response' : '',
      toolSummary: '',
      toolStartedAt: null,
      lastUserInput: 'Sugira ideias de vida social para avatares no escritório',
      errorMessage: '',
      inputTokens: 0,
      cacheTokens: 0,
      outputTokens: 0,
      toolCount: 8,
      touchedFiles: [],
      recentTools: [],
      subagents: [],
      subagentDetails: [],
      customLook: null,
      startedAt: now - 22 * 60 * 1000,
      lastActivityAt: now - 90000,
    },
    {
      id: 'demo-gem-marina',
      shortId: 'tab-84',
      source: 'gemini-web',
      tabId: 84,
      url: 'https://gemini.google.com/app',
      personaName: 'Marina',
      title: 'Revisão Arquitetura Top-Down',
      autoTitle: 'Revisão Arquitetura Top-Down',
      roomId: 'gemini:Gemini Web',
      room: 'Gemini Web',
      workspacePath: 'https://gemini.google.com/app',
      model: 'Gemini Web Pro',
      state: gemState2,
      sleeping: false,
      dreamLabel: '',
      currentTool: gemState2 === 'thinking' || gemState2 === 'typing' ? 'generate_response' : '',
      toolSummary: '',
      toolStartedAt: null,
      lastUserInput: 'Revisar layout das salas e descanso dos agentes',
      errorMessage: '',
      inputTokens: 0,
      cacheTokens: 0,
      outputTokens: 0,
      toolCount: 14,
      touchedFiles: [],
      recentTools: [],
      subagents: [],
      subagentDetails: [],
      customLook: null,
      startedAt: now - 16 * 60 * 1000,
      lastActivityAt: now - 3000,
    },
    {
      id: 'demo-cc-henrique',
      shortId: 'cc-hen',
      source: 'claude-code',
      personaName: 'Henrique',
      title: 'Refatorar API & Webhooks',
      autoTitle: 'Refatorar API & Webhooks',
      roomId: 'cc:claude-code',
      room: 'Claude Code',
      workspacePath: '~/projetos/api-pagamentos',
      model: 'Claude Sonnet 4',
      state: s1 === 'terminal' ? 'coding' : 'terminal',
      sleeping: false,
      dreamLabel: '',
      currentTool: 'edit_file',
      toolSummary: 'src/http-bridge.mjs',
      toolStartedAt: now - 4500,
      lastUserInput: 'Adicionar endpoint /api/external-event e suporte LAN PIN',
      errorMessage: '',
      inputTokens: 54800,
      cacheTokens: 142000,
      outputTokens: 7300,
      toolCount: 15,
      touchedFiles: ['src/store.mjs', 'src/http-bridge.mjs', 'src/ui/app.js'],
      recentTools: [{ name: 'edit_file', summary: 'src/http-bridge.mjs', ts: now - 4500, error: false }],
      subagents: [],
      subagentDetails: [],
      customLook: null,
      startedAt: now - 20 * 60 * 1000,
      lastActivityAt: now - 1800,
    },
  ];

  const demoRepos = [
    {
      id: 'demo-repo-1',
      name: 'app-mobile',
      path: '~/projetos/app-mobile',
      kind: 'github',
      githubSlug: 'exemplo/app-mobile',
      githubUrl: 'https://github.com/exemplo/app-mobile',
      branch: 'main',
      dirtyCount: 0,
      lastCommitHash: 'a4f9c21',
      lastCommitAt: now - 3600000,
      lastCommitMsg: 'feat: improve onboarding flow',
      exists: true,
      sourceProjectName: 'app-mobile',
    },
    {
      id: 'demo-repo-2',
      name: 'api-pagamentos',
      path: '~/projetos/api-pagamentos',
      kind: 'git-local',
      githubSlug: '',
      githubUrl: '',
      branch: 'main',
      dirtyCount: 2,
      lastCommitHash: '1e09ef6',
      lastCommitAt: now - 3100000,
      lastCommitMsg: 'fix(checkout): refine webhook retry',
      exists: true,
      sourceProjectName: 'api-pagamentos',
    },
    {
      id: 'demo-repo-3',
      name: 'docs-portal',
      path: '~/projetos/docs-portal',
      kind: 'project',
      githubSlug: '',
      githubUrl: '',
      branch: '',
      dirtyCount: 0,
      lastCommitHash: '',
      lastCommitAt: null,
      lastCommitMsg: '',
      exists: true,
      sourceProjectName: 'docs-portal',
    },
  ];

  return {
    version: '4.1.0',
    updatedAt: now,
    bridgeUrl: 'http://127.0.0.1:4748',
    lanUrl: 'http://192.168.1.42:4748/mini',
    extensionPath: '~/.gemini/config/plugins/pixel-office/chrome-extension',
    prefs: {
      petType: 'cyberfox',
      officeTheme: 'auto',
      socialEnabled: true,
      budgetAlertsEnabled: true,
      soundProfile: 'subtle',
      lanEnabled: false,
      lanPin: '4748',
      pushWebhookUrl: '',
      obsidianVaultPath: '',
      customRooms: [],
      roomOverrides: {},
      avatarOverrides: {},
      budgets: {
        tokens5h: 6000000,
        tokens24h: 15000000,
        tokens7d: 80000000,
        geminiMsgs24h: 100,
        longTaskWarnSec: 180,
      },
      kanban: [
        { id: 'kb-d1', title: 'Testar Vida Social e Sonhando', room: 'pixel-office', status: 'doing', createdAt: now - 600000, updatedAt: now },
        { id: 'kb-d2', title: 'Conectar repo api-pagamentos no GitHub', room: 'api-pagamentos', status: 'todo', createdAt: now - 900000, updatedAt: now },
        { id: 'kb-d3', title: 'Atualizar campus gráfico v4.1', room: 'pixel-office', status: 'done', createdAt: now - 1200000, updatedAt: now },
      ],
      extraRepoPaths: [],
    },
    stats: {
      total: agents.length,
      active: 6,
      antigravityCount: 7,
      geminiWebCount: 2,
      claudeCodeCount: 1,
      totalInputTokens: 316800,
      totalOutputTokens: 43970,
      totalCacheTokens: 580800,
      totalToolCalls: 115,
    },
    analytics: {
      window5h: { inputTokens: 3780000, cacheTokens: 28120000, outputTokens: 282000, totalTokens: 4062000, toolCalls: 345, estimatedUsd: 16.26 },
      window24h: { inputTokens: 9840000, cacheTokens: 66590000, outputTokens: 899000, totalTokens: 10739000, toolCalls: 884, estimatedUsd: 41.93 },
      window7d: { inputTokens: 53250000, cacheTokens: 263060000, outputTokens: 2740000, totalTokens: 55990000, toolCalls: 2577, estimatedUsd: 138.92 },
      reset5hInMs: 92 * 60000,
      reset7dInMs: 4 * 86400000 + 11 * 3600000,
      byModel: [
        { model: 'gemini-4-hydrogen-xhigh', steps24h: 120, totalTokens24h: 4120000, cacheTokens24h: 28400000, totalTokens7d: 21500000, estimatedUsd24h: 18.4 },
        { model: 'gemini-flash-worker-agy', steps24h: 180, totalTokens24h: 3140000, cacheTokens24h: 18200000, totalTokens7d: 16800000, estimatedUsd24h: 6.12 },
        { model: 'gemini-4-neon-xhigh', steps24h: 88, totalTokens24h: 2180000, cacheTokens24h: 12900000, totalTokens7d: 10900000, estimatedUsd24h: 11.3 },
      ],
      cacheSavingsPct: 87,
      geminiMsgs24h: 36,
      burnRatePerHour: 945000,
      estimatedExhaust5hMs: 2 * 3600000 + 4 * 60000,
      estimatedExhaust24hMs: 4 * 3600000 + 30 * 60000,
      productivity: {
        activeMinutesToday: 58,
        idleMinutesToday: 42,
        categoryCounts: { coding: 130, reading: 157, terminal: 52, subagents: 6, thinking: 16 },
      },
    },
    alerts: [],
    progression: {
      xp: 3650,
      level: 6,
      prevLevelXp: 3000,
      nextLevelXp: 4320,
      unlockedFurniture: ['coffee', 'plant', 'whiteboard', 'server', 'aquarium', 'espresso', 'arcade', 'trophies'],
    },
    projectsAndRepos: demoRepos,
    rooms: [
      { id: 'ag:pixel-office', name: 'pixel-office', autoName: 'pixel-office', kind: 'antigravity', accentColor: '', isCustom: false, agentIds: ['demo-ag-rafaela', 'demo-ag-isabela', 'demo-ag-vicente', 'demo-ag-aline'], constructingUntil: 0 },
      { id: 'ag:app-mobile', name: 'app-mobile', autoName: 'app-mobile', kind: 'antigravity', accentColor: '', isCustom: false, agentIds: ['demo-ag-bianca', 'demo-ag-jonas', 'demo-ag-mateus'], constructingUntil: 0 },
      { id: 'cc:claude-code', name: 'Claude Code', autoName: 'Claude Code', kind: 'claude-code', accentColor: '#fb923c', isCustom: false, agentIds: ['demo-cc-henrique'], constructingUntil: 0 },
      { id: 'gemini:Gemini Web', name: 'Gemini Web', autoName: 'Gemini Web', kind: 'gemini-web', accentColor: '', isCustom: false, agentIds: ['demo-gem-luan', 'demo-gem-marina'], constructingUntil: 0 },
      { id: 'github:repos', name: 'GitHub & Projetos', autoName: 'GitHub & Projetos', kind: 'github-hub', accentColor: '#00d992', isCustom: false, agentIds: [], repos: demoRepos, constructingUntil: 0 },
    ],
    agents,
    feed: [
      { ts: now - 1000, source: 'antigravity', agentId: 'demo-ag-isabela', label: 'pixel-office', state: 'coding', message: 'write_file: world-sprites.js' },
      { ts: now - 3000, source: 'antigravity', agentId: 'demo-ag-bianca', label: 'app-mobile', state: 'waiting', message: 'Precisa de você: aprovar uma permissão' },
      { ts: now - 6000, source: 'antigravity', agentId: 'demo-ag-jonas', label: 'Memória', state: 'dreaming', message: '💭 Reconsolidando memórias e limpando logs antigos…' },
      { ts: now - 10000, source: 'gemini-web', agentId: 'demo-gem-luan', label: 'Gemini Web', state: gemState, message: 'Aba ativa no Chrome/Edge' },
    ],
    timeline: [
      { ts: now - 1200000, source: 'antigravity', agentId: 'demo-ag-isabela', agentTitle: 'Isabela', room: 'pixel-office', state: 'thinking', toolName: '', summary: 'Planejando v4.0' },
      { ts: now - 600000, source: 'antigravity', agentId: 'demo-ag-isabela', agentTitle: 'Isabela', room: 'pixel-office', state: 'coding', toolName: 'write_file', summary: 'world-sprites.js' },
      { ts: now - 300000, source: 'antigravity', agentId: 'demo-ag-jonas', agentTitle: 'Jonas', room: 'app-mobile', state: 'dreaming', toolName: 'consolidate_memory', summary: 'Sonhando' },
      { ts: now - 60000, source: 'antigravity', agentId: 'demo-ag-bianca', agentTitle: 'Bianca', room: 'app-mobile', state: 'waiting', toolName: 'ask_permission', summary: 'Aprovar permissão' },
    ],
  };
}

export class OfficeCanvasRenderer {
  constructor(canvas, viewport, socialEngine, options = {}) {
    this.canvas = canvas;
    this.viewport = viewport;
    this.social = socialEngine;
    this.onSocialFeed = options.onSocialFeed || null;
    this.onSound = options.onSound || null;
    this.onZoomChange = options.onZoomChange || null;
    this.ctx = canvas.getContext('2d');

    this.theme = 'auto';
    this.zoom = 1;
    this.panX = 0;
    this.panY = 0;
    this.targetPan = null;
    this.hasFittedOnce = false;
    this.userMovedCamera = false;
    this.followAgentId = null;
    this.selectedAgentId = null;
    this.filter = 'all';
    this.snapshot = null;

    this.hitboxes = [];
    this.patternCache = new Map();
    this.agentMotion = new Map();
    this.confettiParticles = [];
    this.seenCoinKeys = new Set();
    this.petMotion = {
      x: LEFT_GRASS + 180,
      y: TOP_GRASS + ROOM_H + 26,
      targetX: LEFT_GRASS + 320,
      targetY: TOP_GRASS + ROOM_H + 26,
      dir: 1,
      nextRoamAt: 0,
      reactionUntil: 0,
    };
    this.lastWorldSize = { w: 1232, h: 724, buildingW: 912, buildingH: 500 };

    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.onMotionChange = (e) => {
      this.reducedMotion = e.matches;
      this.draw();
    };
    this.motionQuery.addEventListener('change', this.onMotionChange);

    this.resizeObserver =
      typeof ResizeObserver !== 'undefined' && this.viewport
        ? new ResizeObserver(() => {
            if (!this.userMovedCamera && this.hasFittedOnce) {
              this.fitToView();
            } else {
              this.draw();
            }
          })
        : null;
    this.resizeObserver?.observe(this.viewport);

    this.rafId = null;
    this.lastFrameAt = performance.now();
    this.dt = 0.016;
    ensureOfficeAtlas(() => this.draw());
    ensureTopDownAtlas(() => this.draw());
    this.setupPointerCamera();
  }

  getPatterns(ctx, pal) {
    if (this.patternCache.has(pal.key)) {
      return this.patternCache.get(pal.key);
    }

    const grassCanvas = makeOffscreenPattern(64, (g) => {
      px(g, 0, 0, 64, 64, pal.grassA);
      px(g, 0, 0, 32, 32, pal.grassB);
      px(g, 32, 32, 32, 32, pal.grassB);
      const tufts = [[6, 8], [22, 18], [40, 10], [52, 26], [14, 42], [44, 52], [28, 56]];
      for (const [tx, ty] of tufts) {
        px(g, tx, ty, 2, 2, pal.grassSpec);
        px(g, tx + 3, ty + 1, 2, 1, pal.grassSpec);
      }
      px(g, 18, 48, 2, 2, pal.isNight ? '#a7f3d0' : '#fef08a');
      px(g, 50, 14, 2, 2, pal.isNight ? '#bae6fd' : '#f8fafc');
    });

    const woodCanvas = makeOffscreenPattern(32, (g) => {
      px(g, 0, 0, 32, 32, pal.floorWoodA);
      px(g, 0, 8, 32, 8, pal.floorWoodB);
      px(g, 0, 24, 32, 8, pal.floorWoodB);
      for (const py of [7, 15, 23, 31]) {
        px(g, 0, py, 32, 1, 'rgba(69, 26, 3, 0.24)');
        px(g, 0, py - 6, 32, 1, 'rgba(255, 255, 255, 0.09)');
      }
      px(g, 10, 0, 1, 8, 'rgba(69, 26, 3, 0.26)');
      px(g, 24, 8, 1, 8, 'rgba(69, 26, 3, 0.26)');
      px(g, 6, 16, 1, 8, 'rgba(69, 26, 3, 0.26)');
      px(g, 20, 24, 1, 8, 'rgba(69, 26, 3, 0.26)');
    });

    const tileCanvas = makeOffscreenPattern(32, (g) => {
      px(g, 0, 0, 32, 32, pal.floorTileA);
      px(g, 0, 0, 16, 16, pal.floorTileB);
      px(g, 16, 16, 16, 16, pal.floorTileB);
      px(g, 0, 15, 32, 1, 'rgba(15, 23, 42, 0.12)');
      px(g, 15, 0, 1, 32, 'rgba(15, 23, 42, 0.12)');
      px(g, 1, 1, 14, 1, 'rgba(255, 255, 255, 0.22)');
      px(g, 17, 17, 14, 1, 'rgba(255, 255, 255, 0.22)');
    });

    const corridorCanvas = makeOffscreenPattern(32, (g) => {
      px(g, 0, 0, 32, 32, pal.floorCorridorA);
      for (let y = 0; y < 32; y += 2) {
        for (let x = 0; x < 32; x += 2) {
          const zig = (((x >> 1) + (y >> 1)) % 8 < 4) ^ ((((x >> 1) - (y >> 1) + 64) % 8) < 4);
          if (zig) px(g, x, y, 2, 2, pal.floorCorridorB);
          if (((x >> 1) + (y >> 1)) % 4 === 0) px(g, x, y, 2, 1, 'rgba(15, 23, 42, 0.07)');
        }
      }
    });

    const entry = {
      grass: ctx.createPattern(grassCanvas, 'repeat'),
      wood: ctx.createPattern(woodCanvas, 'repeat'),
      tile: ctx.createPattern(tileCanvas, 'repeat'),
      corridor: ctx.createPattern(corridorCanvas, 'repeat'),
    };
    this.patternCache.set(pal.key, entry);
    return entry;
  }

  setupPointerCamera() {
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let startPanX = 0;
    let startPanY = 0;
    this.suppressNextClick = false;

    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      dragging = true;
      startX = e.clientX;
      startY = e.clientY;
      startPanX = this.panX;
      startPanY = this.panY;
      this.suppressNextClick = false;
      this.canvas.setPointerCapture?.(e.pointerId);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (Math.hypot(dx, dy) > 4) {
        this.suppressNextClick = true;
        this.userMovedCamera = true;
        this.followAgentId = null;
        this.targetPan = null;
        this.panX = startPanX + dx;
        this.panY = startPanY + dy;
        this.draw();
      }
    });

    const endDrag = () => {
      dragging = false;
    };
    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', endDrag);

    this.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const rect = this.canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        const worldX = (mx - this.panX) / this.zoom;
        const worldY = (my - this.panY) / this.zoom;

        const factor = e.deltaY < 0 ? 1.12 : 0.89;
        const nextZoom = Math.max(0.42, Math.min(2.4, Number((this.zoom * factor).toFixed(2))));
        this.userMovedCamera = true;
        this.targetPan = null;
        this.zoom = nextZoom;
        this.panX = mx - worldX * nextZoom;
        this.panY = my - worldY * nextZoom;
        this.onZoomChange?.(this.zoom);
        this.draw();
      },
      { passive: false }
    );
  }

  resolveVisualTheme() {
    if (this.theme !== 'auto') {
      return WORLD_PALETTES[this.theme] || WORLD_PALETTES.night;
    }
    const hour = new Date().getHours();
    if (hour >= 19 || hour <= 5) return WORLD_PALETTES.night;
    if (hour === 6 || hour === 17 || hour === 18) return WORLD_PALETTES.dusk;
    return WORLD_PALETTES.day;
  }

  setTheme(theme) {
    if (theme === 'auto' || WORLD_PALETTES[theme]) {
      this.theme = theme;
      this.draw();
    }
  }

  setZoom(zoom, { markManual = true } = {}) {
    if (markManual) this.userMovedCamera = true;
    this.targetPan = null;
    const cx = (this.viewport?.clientWidth || 800) / 2;
    const cy = (this.viewport?.clientHeight || 500) / 2;
    const worldX = (cx - this.panX) / this.zoom;
    const worldY = (cy - this.panY) / this.zoom;
    this.zoom = Math.max(0.42, Math.min(2.4, Number(zoom.toFixed(2))));
    this.panX = cx - worldX * this.zoom;
    this.panY = cy - worldY * this.zoom;
    this.onZoomChange?.(this.zoom);
    this.draw();
  }

  fitToView() {
    const vw = Math.max(300, this.viewport?.clientWidth || 800);
    const vh = Math.max(240, this.viewport?.clientHeight || 500);
    const bw = (this.lastWorldSize.buildingW || 912) + 120;
    const bh = (this.lastWorldSize.buildingH || 500) + 120;
    const zoom = Math.max(0.44, Math.min(1.4, Math.min(vw / bw, vh / bh)));
    this.userMovedCamera = false;
    this.targetPan = null;
    this.zoom = Number(zoom.toFixed(2));
    this.panX = Math.round((vw - this.lastWorldSize.w * this.zoom) / 2);
    this.panY = Math.round((vh - this.lastWorldSize.h * this.zoom) / 2);
    this.followAgentId = null;
    this.onZoomChange?.(this.zoom);
    this.draw();
  }

  centerOnAgent(agentId) {
    const m = this.agentMotion.get(agentId);
    if (!m) return;
    this.userMovedCamera = true;
    this.targetPan = null;
    const vw = this.viewport?.clientWidth || 800;
    const vh = this.viewport?.clientHeight || 500;
    this.panX = Math.round(vw / 2 - m.x * this.zoom);
    this.panY = Math.round(vh / 2 - m.y * this.zoom);
    this.draw();
  }

  centerOnRoom(roomId) {
    if (!roomId) return false;
    const layout = this.computeLayout();
    const room = layout.allRooms.find(
      (r) => r.id === roomId || r.name === roomId || r.autoName === roomId
    );
    if (!room) return false;
    this.userMovedCamera = true;
    this.followAgentId = null;
    const vw = this.viewport?.clientWidth || 800;
    const vh = this.viewport?.clientHeight || 500;
    const cx = room.x + room.w / 2;
    const cy = room.y + room.h / 2;
    const targetPanX = Math.round(vw / 2 - cx * this.zoom);
    const targetPanY = Math.round(vh / 2 - cy * this.zoom);
    if (this.reducedMotion || this.rafId === null) {
      this.targetPan = null;
      this.panX = targetPanX;
      this.panY = targetPanY;
    } else {
      this.targetPan = { x: targetPanX, y: targetPanY };
    }
    this.draw();
    return true;
  }

  setFollowAgent(agentId) {
    this.followAgentId = agentId || null;
    this.targetPan = null;
    if (agentId) {
      this.userMovedCamera = true;
      this.centerOnAgent(agentId);
    }
    this.draw();
  }

  setFilter(filter) {
    this.filter = filter || 'all';
    this.draw();
  }

  setSelectedAgentId(id) {
    this.selectedAgentId = id || null;
    this.draw();
  }

  setSnapshot(snapshot) {
    const prevBuildingW = this.lastWorldSize.buildingW || 0;
    this.snapshot = snapshot;
    const layout = this.computeLayout();
    this.lastWorldSize = {
      w: layout.worldW,
      h: layout.worldH,
      buildingW: layout.buildingW,
      buildingH: layout.buildingH,
    };
    const hasContent = Boolean(snapshot?.rooms?.length || snapshot?.agents?.length);
    if (!this.hasFittedOnce || (hasContent && !this.userMovedCamera && layout.buildingW > prevBuildingW)) {
      if (hasContent) this.hasFittedOnce = true;
      this.fitToView();
      return;
    }
    this.draw();
  }

  triggerPetHappy() {
    this.petMotion.reactionUntil = Date.now() + 2600;
    this.draw();
  }

  spawnConfetti(wx, wy, count = 28) {
    const colors = ['#00d992', '#38bdf8', '#c084fc', '#facc15', '#f43f5e', '#fb923c'];
    const now = Date.now();
    for (let i = 0; i < count; i += 1) {
      const angle = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
      const speed = 28 + Math.random() * 58;
      this.confettiParticles.push({
        x: wx + (Math.random() - 0.5) * 20,
        y: wy + (Math.random() - 0.5) * 10,
        vx: Math.cos(angle) * speed + (Math.random() - 0.5) * 24,
        vy: Math.sin(angle) * speed - 12,
        size: i % 3 === 0 ? 3 : 2,
        color: colors[i % colors.length],
        bornAt: now,
        ttl: 1300 + Math.random() * 700,
      });
    }
    if (this.confettiParticles.length > 160) {
      this.confettiParticles.splice(0, this.confettiParticles.length - 160);
    }
  }

  triggerStandup() {
    const now = Date.now();
    const layout = this.computeLayout();
    this.social?.triggerStandup(
      layout.filteredAgents,
      layout.commonAnchors,
      now,
      this.onSocialFeed,
      this.onSound
    );
    this.centerOnRoom('common:lounge');
    const tv = layout.commonAnchors?.tv;
    this.spawnConfetti((tv?.x || 480) + 24, (tv?.y || 452) - 10, 36);
    this.draw();
  }

  start() {
    if (this.rafId !== null) return;
    this.lastFrameAt = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - this.lastFrameAt) / 1000));
      this.lastFrameAt = now;
      this.dt = dt;
      if (!this.reducedMotion) {
        this.draw();
      }
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.motionQuery.removeEventListener('change', this.onMotionChange);
    this.resizeObserver?.disconnect();
  }

  getHitAt(cssX, cssY) {
    if (this.suppressNextClick) return null;
    const wx = (cssX - this.panX) / this.zoom;
    const wy = (cssY - this.panY) / this.zoom;
    for (let i = this.hitboxes.length - 1; i >= 0; i -= 1) {
      const box = this.hitboxes[i];
      if (wx >= box.x && wx <= box.x + box.w && wy >= box.y && wy <= box.y + box.h) {
        return box;
      }
    }
    return null;
  }

  computeLayout() {
    const allAgents = this.snapshot?.agents || [];
    const filteredAgents =
      this.filter === 'all'
        ? allAgents
        : allAgents.filter((a) => a.source === this.filter);
    const agentById = new Map(filteredAgents.map((a) => [a.id, a]));

    const sourceRooms = this.snapshot?.rooms || [];
    const dynamicRooms = [];
    for (const r of sourceRooms) {
      if (r.kind === 'github-hub') {
        if (this.filter !== 'gemini-web') dynamicRooms.push({ ...r, members: [] });
        continue;
      }
      const members = (r.agentIds || []).map((id) => agentById.get(id)).filter(Boolean);
      if (members.length > 0 || (r.isCustom && this.filter === 'all')) {
        dynamicRooms.push({ ...r, members });
      }
    }

    const bx = LEFT_GRASS;
    const by = TOP_GRASS;
    const corridorY = by + ROOM_H;
    const corridorMidY = corridorY + CORRIDOR_H / 2;

    const commonRooms = [
      { id: 'common:recepcao', name: 'Recepção', kind: 'common-reception', x: bx, y: by, w: ROOM_W, h: ROOM_H, isTop: true },
      { id: 'common:copa', name: 'Copa', kind: 'common-copa', x: bx + ROOM_W, y: by, w: ROOM_W, h: ROOM_H, isTop: true },
      { id: 'common:banheiros', name: 'Banheiros', kind: 'common-bath', x: bx, y: corridorY + CORRIDOR_H, w: ROOM_W, h: ROOM_H, isTop: false },
      { id: 'common:lounge', name: 'Lounge', kind: 'common-lounge', x: bx + ROOM_W, y: corridorY + CORRIDOR_H, w: ROOM_W, h: ROOM_H, isTop: false },
    ];

    const restRoom = {
      id: 'common:descanso',
      name: 'Descanso',
      kind: 'common-rest',
      accentColor: '#818cf8',
      members: [],
    };
    const wingRooms = [restRoom, ...dynamicRooms];
    const wingCols = Math.max(1, Math.ceil(wingRooms.length / 2));
    const placedWing = [];

    for (let idx = 0; idx < wingCols * 2; idx += 1) {
      const col = Math.floor(idx / 2) + 2;
      const isTop = idx % 2 === 0;
      const rx = bx + col * ROOM_W;
      const ry = isTop ? by : corridorY + CORRIDOR_H;
      const r = wingRooms[idx];

      if (r) {
        placedWing.push({ ...r, x: rx, y: ry, w: ROOM_W, h: ROOM_H, isTop });
      } else {
        placedWing.push({
          id: `patio-${idx}`,
          name: 'Jardim',
          kind: 'patio-deck',
          x: rx,
          y: ry,
          w: ROOM_W,
          h: ROOM_H,
          isTop,
          members: [],
        });
      }
    }

    const allRooms = [...commonRooms, ...placedWing].map((r) => ({
      ...r,
      door: {
        x: r.x + r.w / 2,
        y: r.isTop ? corridorY + 6 : corridorY + CORRIDOR_H - 6,
      },
    }));

    const placedRest = allRooms.find((r) => r.id === 'common:descanso') || {
      x: bx + 2 * ROOM_W,
      y: by,
    };
    const visitSpots = allRooms
      .filter((r) => !r.kind.startsWith('common-') && r.kind !== 'github-hub')
      .map((r) => ({
        roomId: r.id,
        roomName: r.name,
        x: r.x + (r.kind === 'patio-deck' ? 148 : 146),
        y: r.y + (r.kind === 'patio-deck' ? 146 : 132),
      }));

    const buildingW = (2 + wingCols) * ROOM_W;
    const buildingH = ROOM_H * 2 + CORRIDOR_H;
    const worldW = LEFT_GRASS + buildingW + RIGHT_GRASS;
    const worldH = TOP_GRASS + buildingH + BOTTOM_CAMPUS;

    const commonAnchors = {
      copa: { roomId: 'common:copa', x: bx + ROOM_W + 150, y: by + 132 },
      mirror: { roomId: 'common:banheiros', x: bx + 84, y: corridorY + CORRIDOR_H + 86 },
      tv: { roomId: 'common:lounge', x: bx + ROOM_W + 86, y: corridorY + CORRIDOR_H + 132 },
      arcade: { roomId: 'common:lounge', x: bx + ROOM_W + 250, y: corridorY + CORRIDOR_H + 88 },
      pingpong: { roomId: 'common:lounge', x: bx + ROOM_W + 220, y: corridorY + CORRIDOR_H + 154 },
      jokenpo: { roomId: 'common:recepcao', x: bx + 138, y: by + 168 },
      chat: { roomId: 'common:recepcao', x: bx + 216, y: by + 158 },
      restBeds: [
        { roomId: 'common:descanso', x: placedRest.x + 44, y: placedRest.y + 98 },
        { roomId: 'common:descanso', x: placedRest.x + 112, y: placedRest.y + 98 },
        { roomId: 'common:descanso', x: placedRest.x + 180, y: placedRest.y + 98 },
      ],
      restChill: [
        { roomId: 'common:descanso', x: placedRest.x + 66, y: placedRest.y + 166 },
        { roomId: 'common:descanso', x: placedRest.x + 104, y: placedRest.y + 166 },
        { roomId: 'common:descanso', x: placedRest.x + 216, y: placedRest.y + 184 },
      ],
      visitSpots,
    };

    return {
      bx,
      by,
      corridorY,
      corridorMidY,
      buildingW,
      buildingH,
      worldW,
      worldH,
      allRooms,
      filteredAgents,
      commonAnchors,
    };
  }

  moveAlongCorridor(motion, targetRoom, targetX, targetY, corridorMidY, roomsById) {
    if (this.reducedMotion) {
      return { roomId: targetRoom.id, x: targetX, y: targetY, moving: false, dir: 1 };
    }

    const currRoom = roomsById.get(motion.roomId) || targetRoom;
    let wpX = targetX;
    let wpY = targetY;
    let nextRoomId = motion.roomId || targetRoom.id;

    if (currRoom.id !== targetRoom.id) {
      if (Math.abs(motion.y - corridorMidY) > 6 && Math.abs(motion.x - currRoom.door.x) > 8) {
        wpX = currRoom.door.x;
        wpY = currRoom.door.y;
      } else if (Math.abs(motion.y - corridorMidY) > 6 && Math.abs(motion.x - targetRoom.door.x) > 12) {
        wpX = currRoom.door.x;
        wpY = corridorMidY;
      } else if (Math.abs(motion.x - targetRoom.door.x) > 8) {
        wpX = targetRoom.door.x;
        wpY = corridorMidY;
      } else {
        wpX = targetRoom.door.x;
        wpY = targetRoom.door.y;
        nextRoomId = targetRoom.id;
      }
    }

    const dx = wpX - motion.x;
    const dy = wpY - motion.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= 2.0) {
      if (nextRoomId !== targetRoom.id) {
        return { roomId: nextRoomId, x: wpX, y: wpY, moving: true, dir: motion.dir };
      }
      return { roomId: targetRoom.id, x: wpX, y: wpY, moving: wpX !== targetX || wpY !== targetY, dir: motion.dir };
    }

    const speed = 104 * (this.dt || 0.016);
    const step = Math.min(dist, speed);
    return {
      roomId: nextRoomId,
      x: motion.x + (dx / dist) * step,
      y: motion.y + (dy / dist) * step,
      moving: true,
      dir: Math.abs(dx) > 0.6 ? (dx >= 0 ? 1 : -1) : motion.dir || 1,
    };
  }

  draw() {
    if (!this.ctx || !this.canvas || !this.viewport) return;
    try {
      this.drawFrame();
    } catch (err) {
      console.error('[pixel-office] canvas draw error:', err);
    }
  }

  drawFrame() {
    const ctx = this.ctx;
    const pal = this.resolveVisualTheme();
    const patterns = this.getPatterns(ctx, pal);
    const now = Date.now();
    const tick = this.reducedMotion ? 0 : Math.floor(now / 180);

    const layout = this.computeLayout();
    this.lastWorldSize = {
      w: layout.worldW,
      h: layout.worldH,
      buildingW: layout.buildingW,
      buildingH: layout.buildingH,
    };

    if (this.social) {
      this.social.update(layout.filteredAgents, layout.commonAnchors, now, {
        socialEnabled: this.snapshot?.prefs?.socialEnabled !== false,
        onSocialFeed: this.onSocialFeed,
        onSound: this.onSound,
      });
    }

    const vw = Math.max(300, this.viewport.clientWidth || 800);
    const vh = Math.max(240, this.viewport.clientHeight || 500);
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    if (this.canvas.width !== Math.floor(vw * dpr) || this.canvas.height !== Math.floor(vh * dpr)) {
      this.canvas.width = Math.floor(vw * dpr);
      this.canvas.height = Math.floor(vh * dpr);
      this.canvas.style.width = `${vw}px`;
      this.canvas.style.height = `${vh}px`;
    }

    const roomsById = new Map(layout.allRooms.map((r) => [r.id, r]));
    const renderQueue = this.stepAgentMotions(layout, roomsById);

    if (this.followAgentId) {
      const m = this.agentMotion.get(this.followAgentId);
      if (m) {
        const targetPanX = vw / 2 - m.x * this.zoom;
        const targetPanY = vh / 2 - m.y * this.zoom;
        const alpha = 1 - Math.exp(-9 * (this.dt || 0.016));
        this.panX += (targetPanX - this.panX) * alpha;
        this.panY += (targetPanY - this.panY) * alpha;
      }
    } else if (this.targetPan) {
      const dx = this.targetPan.x - this.panX;
      const dy = this.targetPan.y - this.panY;
      if (Math.hypot(dx, dy) < 0.75) {
        this.panX = this.targetPan.x;
        this.panY = this.targetPan.y;
        this.targetPan = null;
      } else {
        const alpha = 1 - Math.exp(-12 * (this.dt || 0.016));
        this.panX += dx * alpha;
        this.panY += dy * alpha;
      }
    }

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    px(ctx, 0, 0, vw, vh, pal.grassB);

    ctx.translate(this.panX, this.panY);
    ctx.scale(this.zoom, this.zoom);
    ctx.imageSmoothingEnabled = false;

    this.hitboxes = [];

    // 1. Outdoor Campus (textured grass, trees, road, walkway)
    this.drawOutdoorCampus(ctx, layout, pal, patterns, tick);

    // 2. Building shell + Central Corridor
    this.drawBuildingCore(ctx, layout, pal, patterns);

    // 3. Rooms & Layered Interiors
    const unlocked = new Set(this.snapshot?.progression?.unlockedFurniture || ['coffee', 'plant']);
    const activeCircles = this.social ? this.social.getActiveCircles() : [];

    for (const room of layout.allRooms) {
      const liveCount =
        this.agentMotion.size > 0
          ? layout.filteredAgents.filter((a) => this.agentMotion.get(a.id)?.roomId === room.id).length
          : room.members?.length || 0;
      this.drawRoom(ctx, room, pal, patterns, tick, unlocked, activeCircles, liveCount);
    }

    // 4. Night ambient tint strictly outside building
    if (pal.nightTint) {
      ctx.fillStyle = pal.nightTint;
      ctx.fillRect(0, 0, layout.worldW, layout.by);
      ctx.fillRect(0, layout.by, layout.bx, layout.buildingH);
      ctx.fillRect(layout.bx + layout.buildingW, layout.by, RIGHT_GRASS, layout.buildingH);
      ctx.fillRect(0, layout.by + layout.buildingH, layout.worldW, BOTTOM_CAMPUS);
    }

    // 5. Outdoor lamps & gliding cars (drawn over night tint so headlights glow)
    this.drawStreetLightsAndCars(ctx, layout, pal, now);

    // 6. Agents & Subagents smoothly traversing corridor + rooms
    this.drawAllAgents(ctx, renderQueue, pal, tick, now);

    // 7. Roaming Pixel Mascot
    this.drawRoamingPet(ctx, layout, pal, tick, now);

    // 8. Floating coins & Pixel Effects confetti bursts from social victories / completed work
    if (this.social) {
      for (const coin of this.social.getFloatingCoins(now)) {
        const age = (now - coin.bornAt) / 1800;
        const m = this.agentMotion.get(coin.agentId);
        const cx = m ? m.x : coin.x;
        const cy = (m ? m.y : coin.y) - 26 - age * 24;
        const coinKey = `${coin.agentId}:${coin.bornAt}`;
        if (!this.seenCoinKeys.has(coinKey)) {
          this.seenCoinKeys.add(coinKey);
          if (this.seenCoinKeys.size > 80) {
            const firstKey = this.seenCoinKeys.values().next().value;
            this.seenCoinKeys.delete(firstKey);
          }
          if (String(coin.text).startsWith('+') && cx > 0) {
            this.spawnConfetti(cx, (m ? m.y : coin.y) - 18, 14);
          }
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - age);
        ctx.fillStyle = coin.color;
        ctx.font = '700 11px Inter, "Segoe UI", sans-serif';
        ctx.fillText(coin.text, cx - 14, cy);
        ctx.restore();
      }
    }

    if (this.confettiParticles.length > 0) {
      const dt = this.reducedMotion ? 0.016 : this.dt || 0.016;
      const alive = [];
      for (const p of this.confettiParticles) {
        const elapsed = now - p.bornAt;
        if (elapsed >= p.ttl) continue;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 110 * dt;
        p.vx *= 0.98;
        const alpha = Math.max(0, 1 - elapsed / p.ttl);
        ctx.save();
        ctx.globalAlpha = alpha;
        px(ctx, p.x, p.y, p.size, p.size, p.color);
        ctx.restore();
        alive.push(p);
      }
      this.confettiParticles = alive;
    }

    ctx.restore();
  }

  drawOutdoorCampus(ctx, layout, pal, patterns, tick) {
    const { worldW, worldH, bx, by, buildingW, buildingH, corridorY } = layout;

    ctx.fillStyle = patterns.grass;
    ctx.fillRect(0, 0, worldW, worldH - BOTTOM_CAMPUS + 26);

    // Stone walkway leading up to main entrance
    const walkX = bx - 58;
    px(ctx, walkX, corridorY, 58, CORRIDOR_H, pal.path);
    px(ctx, walkX, corridorY, 36, buildingH - ROOM_H + 34, pal.path);
    for (let py = corridorY + 12; py < by + buildingH + 20; py += 18) {
      px(ctx, walkX + 4, py, 28, 2, 'rgba(0,0,0,0.08)');
    }

    // Entrance "PO" illuminated totem
    outlinedBox(ctx, bx - 18, corridorY - 14, 14, 26, '#0f1011', '#23252a');
    px(ctx, bx - 17, corridorY - 13, 12, 2, '#5e6ad2');
    ctx.fillStyle = '#f7f8f8';
    ctx.font = 'bold 8px Inter, Consolas, sans-serif';
    ctx.fillText('PO', bx - 16.5, corridorY - 2);

    // Lush trees & bushes framing the grounds
    const treeSpots = [
      [48, 52, true],
      [250, 44, false],
      [510, 46, true],
      [790, 44, false],
      [worldW - 64, 52, true],
      [62, 195, false],
      [48, 385, true],
      [worldW - 62, 200, false],
      [worldW - 68, 380, true],
    ];
    for (const [tx, ty, pine] of treeSpots) {
      if (tx < worldW - 22) drawTree(ctx, tx, ty, pine);
    }

    const bushSpots = [
      [bx + 54, by - 11],
      [bx + 320, by - 11],
      [bx + buildingW - 68, by - 11],
      [bx + 54, by + buildingH + 11],
      [bx + 330, by + buildingH + 11],
    ];
    for (const [bxx, byy] of bushSpots) {
      drawBush(ctx, bxx, byy);
    }

    // Sidewalk & dark avenue
    const sideY = by + buildingH + 22;
    px(ctx, 0, sideY, worldW, 22, pal.sidewalk);
    px(ctx, 0, sideY + 20, worldW, 2, 'rgba(0,0,0,0.22)');
    px(ctx, 0, sideY + 22, worldW, 96, pal.road);
    for (let rx = 14; rx < worldW; rx += 46) {
      px(ctx, rx, sideY + 68, 24, 4, '#eab308');
    }

    if (pal.isNight) {
      for (let i = 0; i < 6; i += 1) {
        const fx = 42 + ((i * 197 + tick * 2) % (worldW - 84));
        const fy = 40 + ((i * 89 + (tick % 12)) % (by + buildingH));
        if (fx < bx || fx > bx + buildingW || fy < by) {
          px(ctx, fx, fy, 3, 3, tick % 8 < 4 ? '#fde047' : 'rgba(253,224,71,0.35)');
        }
      }
    }
  }

  drawStreetLightsAndCars(ctx, layout, pal, now) {
    const sideY = layout.by + layout.buildingH + 22;
    for (let lx = 96; lx < layout.worldW - 60; lx += 196) {
      drawLamppost(ctx, lx, sideY + 15, pal.isNight);
    }

    const span = layout.worldW + 140;
    const carX1 = ((now * 0.055) % span) - 70;
    const carX2 = ((now * 0.038 + 460) % span) - 70;
    const carX3 = layout.worldW + 70 - ((now * 0.044) % span);
    drawCar(ctx, carX1, sideY + 42, '#ef4444', 1, pal.isNight, 'car_red');
    drawCar(ctx, carX2, sideY + 62, '#facc15', 1, pal.isNight, 'car_orange');
    drawCar(ctx, carX3, sideY + 90, '#38bdf8', -1, pal.isNight, 'car_blue');
  }

  drawBuildingCore(ctx, layout, pal, patterns) {
    const { bx, by, buildingW, buildingH, corridorY } = layout;

    px(ctx, bx + 8, by + 8, buildingW, buildingH, 'rgba(0,0,0,0.38)');
    px(ctx, bx - 4, by - 4, buildingW + 8, buildingH + 8, pal.wallOuter);

    ctx.fillStyle = patterns.corridor;
    ctx.fillRect(bx, corridorY, buildingW, CORRIDOR_H);
    // Soft corridor wall edge AO shadow
    px(ctx, bx, corridorY, buildingW, 4, 'rgba(0,0,0,0.12)');

    // Glass entrance
    px(ctx, bx - 4, corridorY + 7, 8, CORRIDOR_H - 14, '#57c1ff');
    px(ctx, bx - 3, corridorY + 10, 3, CORRIDOR_H - 20, 'rgba(255,255,255,0.45)');

    // Corridor benches, vending machine & plants anchored at partition seams (never blocking any doorway at col * ROOM_W + 152)
    if (!drawTopDownSprite(ctx, 'monstera', bx + 14, corridorY + 4, 18, 28)) {
      drawPottedPlant(ctx, bx + 22, corridorY + 18, true);
    }
    if (!drawTopDownSprite(ctx, 'bench', bx + ROOM_W - 22, corridorY + 7, 44, 18)) {
      outlinedBox(ctx, bx + ROOM_W - 18, corridorY + 9, 36, 12, '#92400e', '#2b1b0e');
      px(ctx, bx + ROOM_W - 16, corridorY + 10, 32, 3, '#b45309');
    }
    if (!drawTopDownSprite(ctx, 'vending', bx + ROOM_W * 2 - 16, corridorY + 2, 32, 28)) {
      drawPottedPlant(ctx, bx + ROOM_W * 2, corridorY + 18, true);
    }
    if (buildingW >= ROOM_W * 4) {
      if (!drawTopDownSprite(ctx, 'bench_cushioned', bx + ROOM_W * 3 - 20, corridorY + 4, 40, 24)) {
        drawTopDownSprite(ctx, 'bench', bx + ROOM_W * 3 - 22, corridorY + 7, 44, 18);
      }
    }
    if (!drawTopDownSprite(ctx, 'monstera', bx + buildingW - 32, corridorY + 4, 18, 28)) {
      drawPottedPlant(ctx, bx + buildingW - 22, corridorY + 18, true);
    }
  }

  drawRoomNameplate(ctx, room, liveCount = 0) {
    const { x, y, w, kind } = room;
    const isGem = isGeminiKind(kind);
    const isCc = kind === 'claude-code';
    const isGh = kind === 'github-hub';
    const isRest = kind === 'common-rest' || kind === 'rest';
    const isPatio = kind === 'patio-deck';
    const accent =
      room.accentColor ||
      (isCc
        ? '#fb923c'
        : isGem
          ? '#a855f7'
          : isGh
            ? '#00d992'
            : isRest
              ? '#818cf8'
              : isPatio
                ? '#10b981'
                : '#5e6ad2');

    const countSuffix = liveCount > 0 ? ` · ${liveCount}` : '';
    const rawLabel = `${room.name}${countSuffix}`;
    const label = rawLabel.length > 22 ? `${rawLabel.slice(0, 21)}…` : rawLabel;

    ctx.save();
    ctx.font = '600 10px Inter, "Segoe UI", sans-serif';
    const tw = Math.ceil(ctx.measureText(label).width);
    const pillW = Math.max(72, Math.min(168, tw + 20));
    const pillH = 16;
    const pillX = x + Math.round((w - pillW) / 2);
    const pillY = y - 7;

    ctx.fillStyle = 'rgba(13, 14, 17, 0.96)';
    ctx.strokeStyle = '#272a30';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, 5);
    ctx.fill();
    ctx.stroke();
    px(ctx, pillX + 2, pillY + 1, pillW - 4, 1, 'rgba(255,255,255,0.12)');
    px(ctx, pillX + 4, pillY + 3, 3, 10, accent);

    ctx.fillStyle = '#f7f8f8';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, pillX + 11, pillY + 8.5);
    ctx.restore();

    if (!kind.startsWith('common-') && !isGh && !isPatio) {
      this.hitboxes.push({
        type: 'room',
        x: pillX,
        y: pillY,
        w: pillW,
        h: pillH,
        room,
      });
    }
  }

  drawRoom(ctx, room, pal, patterns, tick, unlocked, activeCircles, liveCount = 0) {
    const { x, y, w, h, isTop, kind } = room;

    if (kind === 'patio-deck') {
      ctx.fillStyle = patterns.grass;
      ctx.fillRect(x, y, w, h);
      // Cedar wood terrace deck with shadow & plank seams
      px(ctx, x + 22, y + 22, w - 40, h - 38, 'rgba(0,0,0,0.28)');
      outlinedBox(ctx, x + 18, y + 18, w - 36, h - 36, '#9a4406', '#451a03');
      px(ctx, x + 20, y + 20, w - 40, h - 40, '#b45309');
      for (let py = y + 28; py < y + h - 22; py += 8) {
        px(ctx, x + 20, py, w - 40, 1, 'rgba(69,26,3,0.42)');
        px(ctx, x + 20, py + 1, w - 40, 1, 'rgba(255,255,255,0.08)');
      }
      // String lights across patio top
      px(ctx, x + 22, y + 26, w - 44, 1, '#1e293b');
      for (let lx = x + 32; lx < x + w - 28; lx += 24) {
        px(ctx, lx - 2, y + 25, 6, 6, 'rgba(250, 204, 21, 0.25)');
        px(ctx, lx, y + 27, 2, 3, '#fef08a');
      }
      // Flower planter boxes & centerpiece fountain in Jardim patio
      drawTopDownSprite(ctx, 'planter_pink', x + 28, y + 32, 40, 20);
      drawTopDownSprite(ctx, 'planter_pink', x + w - 68, y + 32, 40, 20);
      if (!pal.christmas) {
        drawTopDownSprite(ctx, 'fountain', x + Math.round(w / 2 - 26), y + Math.round(h / 2 - 24), 52, 52);
      }
      // Striped bistro umbrellas & patio tables
      for (const [ux, tdKey, atlasKey] of [
        [x + 76, 'patio_umbrella_red', 'bistroRed'],
        [x + w - 76, 'patio_umbrella_mint', 'bistroBlue'],
      ]) {
        px(ctx, ux - 20, y + h / 2 + 16, 40, 7, 'rgba(0,0,0,0.25)');
        drawTopDownSprite(ctx, 'patio_table', ux - 12, y + h / 2 + 2, 24, 24);
        if (
          !drawTopDownSprite(ctx, tdKey, ux - 24, y + h / 2 - 22, 48, 44) &&
          !drawAtlasSprite(ctx, atlasKey, ux - 24, y + h / 2 - 22, 48, 44)
        ) {
          outlinedBox(ctx, ux - 16, y + h / 2 - 16, 32, 32, '#f8fafc', '#334155');
          px(ctx, ux - 16, y + h / 2 - 6, 32, 8, '#ef4444');
        }
      }
      drawPottedPlant(ctx, x + 32, y + h - 34);
      drawPottedPlant(ctx, x + w - 32, y + h - 34);
      if (pal.christmas) drawChristmasTree(ctx, x + w / 2, y + 58, tick);
      this.drawRoomNameplate(ctx, room, liveCount);
      return;
    }

    // Room wall & frame
    px(ctx, x, y, w, h, pal.wallOuter);
    const isTileFloor = kind === 'common-copa' || kind === 'common-bath';

    // Pattern floor fill first
    const floorY = y + WALL_H;
    const floorH = h - WALL_H - 2;
    ctx.save();
    ctx.translate(x + 2, floorY);
    ctx.fillStyle = isTileFloor ? patterns.tile : patterns.wood;
    ctx.fillRect(0, 0, w - 4, floorH);
    ctx.restore();

    // 3/4 Architectural Wall rendered from 16x16 PNG Tileset Atlas
    const isModernWall =
      kind === 'common-lounge' ||
      kind === 'common-rest' ||
      kind === 'rest' ||
      isGeminiKind(kind) ||
      kind === 'github-hub';
    const baseWallKey = isModernWall ? 'wallAcoustic' : 'wallWainscot';
    const tileW = 20;
    let drewAtlasWall = false;
    for (let tx = x + 2; tx < x + w - 4; tx += tileW) {
      const colIdx = Math.round((tx - x) / tileW);
      let tileKey = baseWallKey;
      if (!isModernWall && kind !== 'common-copa' && (colIdx === 2 || colIdx === 12)) {
        tileKey = 'wallWindow';
      } else if (kind === 'common-bath' && colIdx === 5) {
        tileKey = 'wallPainting';
      }
      const dw = Math.min(tileW, x + w - 2 - tx);
      if (drawAtlasSprite(ctx, tileKey, tx, y + 2, dw, WALL_H - 2)) {
        drewAtlasWall = true;
        if (tileKey === 'wallWindow' && !pal.isNight) {
          px(ctx, tx + 2, floorY + 1, dw - 4, 16, 'rgba(254, 240, 138, 0.16)');
        }
      }
    }
    if (!drewAtlasWall) {
      px(ctx, x + 2, y + 2, w - 4, WALL_H - 2, pal.wallTop);
      px(ctx, x + 2, y + 18, w - 4, WALL_H - 18, pal.wallBottom);
      px(ctx, x + 2, y + WALL_H - 3, w - 4, 3, pal.wallOuter);
    }

    // Top wall ambient occlusion shadow on floor
    px(ctx, x + 2, floorY, w - 4, 6, 'rgba(0,0,0,0.16)');

    // Glass partition wall accents with diagonal cyan/white reflections on corridor side
    const glassY = isTop ? y + h - 4 : y;
    px(ctx, x + 12, glassY, w / 2 - 38, 4, '#0f172a');
    px(ctx, x + 14, glassY + 1, w / 2 - 42, 2, 'rgba(103, 232, 249, 0.45)');
    px(ctx, x + w / 2 + 26, glassY, w / 2 - 38, 4, '#0f172a');
    px(ctx, x + w / 2 + 28, glassY + 1, w / 2 - 42, 2, 'rgba(103, 232, 249, 0.45)');
    for (let gx = x + 24; gx < x + w - 28; gx += 36) {
      if (Math.abs(gx - (x + w / 2)) > 28) {
        px(ctx, gx, glassY + 1, 10, 1, 'rgba(255, 255, 255, 0.78)');
      }
    }

    // Open doorway into corridor
    const doorW = 44;
    const doorX = x + w / 2 - doorW / 2;
    const doorY = isTop ? y + h - 4 : y - 2;
    ctx.save();
    ctx.fillStyle = patterns.corridor;
    ctx.fillRect(doorX, doorY, doorW, 6);
    ctx.restore();

    // Christmas festive red carpet & tree
    if (pal.christmas) {
      px(ctx, x + 32, y + 74, w - 64, h - 102, '#991b1b');
      px(ctx, x + 36, y + 78, w - 72, h - 110, '#b91c1c');
      drawChristmasTree(ctx, x + w - 28, y + 56, tick);
    }

    const isGh = kind === 'github-hub';
    const isRest = kind === 'common-rest' || kind === 'rest';

    if (kind === 'common-reception') {
      this.drawReceptionInterior(ctx, x, y, w, h, pal);
    } else if (kind === 'common-copa') {
      this.drawCopaInterior(ctx, x, y, tick);
    } else if (kind === 'common-bath') {
      this.drawBathroomInterior(ctx, x, y, activeCircles);
    } else if (kind === 'common-lounge' || kind === 'lounge') {
      this.drawLoungeInterior(ctx, x, y, pal, tick, unlocked, activeCircles);
    } else if (isRest) {
      this.drawRestRoomInterior(ctx, x, y, w, h, pal, tick);
    } else if (isGh) {
      this.drawGitHubPods(ctx, room);
    } else {
      this.drawProjectRoomInterior(ctx, room, pal, tick, unlocked);
    }

    // Draw room header nameplate straddling top border above all wall props
    this.drawRoomNameplate(ctx, room, liveCount);

    if (room.constructingUntil && room.constructingUntil > Date.now()) {
      this.drawBuilderOverlay(ctx, room, tick);
    }
  }

  drawReceptionInterior(ctx, x, y, w, h, pal) {
    // Glowing wall sign & clock on unobstructed wall band (between windows at x+42..62 and x+242..262)
    outlinedBox(ctx, x + 98, y + 20, 108, 15, '#0f1011', '#451a03');
    ctx.fillStyle = '#00d992';
    ctx.font = 'bold 9px Inter, Consolas, sans-serif';
    ctx.fillText('PIXEL OFFICE', x + 120, y + 28);
    drawTopDownSprite(ctx, 'clock', x + 216, y + 18, 18, 18);

    // Water cooler anchored at y + 26 so base sits on floor below WALL_H = 44
    if (!drawTopDownSprite(ctx, 'water_dispenser', x + 66, y + 26, 22, 42)) {
      drawAtlasSprite(ctx, 'waterCooler', x + 66, y + 26, 22, 42);
    }
    if (!drawTopDownSprite(ctx, 'plant_palm', x + 12, y + 28, 28, 44)) {
      drawPottedPlant(ctx, x + 24, y + 66);
    }
    if (!pal.christmas) drawPottedPlant(ctx, x + w - 24, y + 66);

    // Woven crimson Persian rug with golden border in waiting lounge
    if (!drawTopDownSprite(ctx, 'rug_crimson', x + 24, y + 114, 134, 72)) {
      outlinedBox(ctx, x + 24, y + 114, 134, 72, '#991b1b', '#d97706');
      outlinedBox(ctx, x + 28, y + 118, 126, 64, '#b91c1c', '#fde047');
      px(ctx, x + 36, y + 126, 110, 48, '#7f1d1d');
    }

    // Waiting lounge sofa + top-down coffee table with mug
    drawSofa(ctx, x + 46, y + 124, 86, 26, '#d97706');
    if (!drawTopDownSprite(ctx, 'coffee_table', x + 66, y + 160, 44, 22)) {
      outlinedBox(ctx, x + 64, y + 162, 50, 16, '#c88a51', '#451a03');
      px(ctx, x + 72, y + 165, 12, 8, '#38bdf8');
      px(ctx, x + 94, y + 166, 8, 6, '#fef08a');
    }
    drawTopDownSprite(ctx, 'mug', x + 82, y + 156, 16, 16);

    // Reception counter + world globe + open laptop + trash bin
    drawTopDownSprite(ctx, 'globe', x + 154, y + 68, 18, 34);
    px(ctx, x + 178, y + 112, 92, 6, 'rgba(0,0,0,0.24)');
    if (!drawAtlasSprite(ctx, 'receptionDesk', x + 176, y + 66, 96, 52)) {
      outlinedBox(ctx, x + 176, y + 76, 92, 26, '#d97706', '#451a03');
    }
    drawTopDownSprite(ctx, 'laptop_open', x + 214, y + 64, 20, 20);
    drawTopDownSprite(ctx, 'trash_bin', x + 274, y + 86, 18, 18);
  }

  drawCopaInterior(ctx, x, y, tick) {
    // Woven kitchen runner mat + wall clock placed on open right wall
    outlinedBox(ctx, x + 20, y + 78, 148, 16, '#0f766e', '#5eead4');
    drawTopDownSprite(ctx, 'clock', x + 272, y + 18, 18, 18);

    // Kitchen sink counter + Espresso Bar + Pastry Case + Double Stainless Fridge + Water dispenser anchored at y + 24..28
    if (!drawAtlasSprite(ctx, 'kitchenSink', x + 16, y + 28, 88, 48)) {
      outlinedBox(ctx, x + 16, y + 38, 88, 22, '#e2e8f0', '#475569');
    }
    if (!drawAtlasSprite(ctx, 'espressoBar', x + 108, y + 28, 58, 48)) {
      outlinedBox(ctx, x + 108, y + 32, 26, 30, '#ef4444', '#7f1d1d');
    }
    // Animated espresso steam
    px(ctx, x + 126, y + 26 - (tick % 3), 3, 3, 'rgba(248, 250, 252, 0.75)');
    drawTopDownSprite(ctx, 'pastry_case', x + 170, y + 32, 20, 40);
    drawAtlasSprite(ctx, 'fridge', x + 194, y + 24, 50, 52);
    if (!drawTopDownSprite(ctx, 'water_dispenser', x + 248, y + 28, 20, 42)) {
      drawAtlasSprite(ctx, 'waterCooler', x + 248, y + 28, 20, 42);
    }
    drawTopDownSprite(ctx, 'trash_bin', x + 272, y + 52, 18, 18);
    drawPottedPlant(ctx, x + 280, y + 98, true);

    // Communal oak dining table with chairs + Top-Down pixel dishes + coffee mug
    for (let sx = x + 78; sx < x + 224; sx += 34) {
      outlinedBox(ctx, sx, y + 106, 18, 10, '#b45309', '#451a03');
      px(ctx, sx + 2, y + 107, 14, 3, '#f59e0b');
      outlinedBox(ctx, sx, y + 164, 18, 10, '#b45309', '#451a03');
      px(ctx, sx + 2, y + 165, 14, 3, '#f59e0b');
    }
    px(ctx, x + 64, y + 160, 176, 6, 'rgba(0,0,0,0.24)');
    if (!drawAtlasSprite(ctx, 'diningTable', x + 62, y + 112, 180, 54)) {
      outlinedBox(ctx, x + 64, y + 118, 176, 32, '#c88a51', '#451a03');
    }
    drawTopDownSprite(ctx, 'mug', x + 68, y + 123, 16, 16);
    drawTopDownSprite(ctx, 'food_donut', x + 90, y + 119, 24, 24);
    drawTopDownSprite(ctx, 'food_burger', x + 120, y + 119, 24, 24);
    drawTopDownSprite(ctx, 'food_cake', x + 150, y + 119, 24, 24);
    drawTopDownSprite(ctx, 'food_cookies', x + 180, y + 119, 24, 24);
    drawTopDownSprite(ctx, 'food_pie', x + 208, y + 120, 22, 22);
  }

  drawBathroomInterior(ctx, x, y, activeCircles) {
    const mirrorCircle = activeCircles.find((c) => c.kind === 'mirror');
    // Teal vanity runner mat
    outlinedBox(ctx, x + 74, y + 66, 22, 92, '#0f766e', '#2dd4bf');

    for (let sy = y + 52; sy <= y + 108; sy += 54) {
      if (!drawAtlasSprite(ctx, 'bathVanity', x + 16, sy - 10, 52, 48)) {
        outlinedBox(ctx, x + 24, sy, 26, 20, '#f8fafc', '#64748b');
        outlinedBox(ctx, x + 16, sy - 12, 30, 11, '#57c1ff', '#0284c7');
      }
      if (mirrorCircle) {
        px(ctx, x + 38, sy - 3, 8, 8, '#f4c7a1');
        px(ctx, x + 40, sy - 1, 2, 2, '#0f172a');
        px(ctx, x + 44, sy - 1, 2, 2, '#0f172a');
      }
    }
    for (let sx = x + 138; sx < x + 276; sx += 46) {
      px(ctx, sx + 2, y + 106, 40, 5, 'rgba(0,0,0,0.2)');
      if (!drawAtlasSprite(ctx, 'bathStall', sx, y + 48, 42, 60)) {
        outlinedBox(ctx, sx, y + 54, 36, 52, '#cbd5e1', '#475569');
      }
    }
    drawPottedPlant(ctx, x + 34, y + 188);
    drawPottedPlant(ctx, x + 268, y + 188);
  }

  drawLoungeInterior(ctx, x, y, pal, tick, unlocked, activeCircles) {
    // Panoramic glowing Coral-Reef Aquarium built into Lounge left wall (x+16..76)
    drawAtlasSprite(ctx, 'aquarium', x + 16, y + 16, 60, 34);
    px(ctx, x + 18, y + 46, 56, 8, 'rgba(56, 189, 248, 0.22)');

    // Wall-mounted Lounge TV on north wall (x+92..140, y+18..42)
    const tvCircle = activeCircles.find((c) => c.kind === 'tv');
    drawLoungeTV(ctx, x + 116, y + 18, tick, tvCircle?.show || 'futebol', true);

    // Tall bookshelf & 3 arcade cabinets anchored along right north wall at y + 24..28
    drawBookcase(ctx, x + 150, y + 24);
    drawArcadeCabinet(ctx, x + 198, y + 28, tick, '#5b21b6', 'arcade_main');
    drawArcadeCabinet(ctx, x + 228, y + 28, tick + 3, '#7c3aed', 'arcade_pinball');
    drawArcadeCabinet(ctx, x + 258, y + 28, tick + 5, '#0284c7', 'arcade_main');

    // Geometric teal & gold bordered Lounge rug
    if (!drawTopDownSprite(ctx, 'rug_green', x + 18, y + 88, 134, 100)) {
      outlinedBox(ctx, x + 18, y + 88, 134, 100, '#0f766e', '#14b8a6');
      outlinedBox(ctx, x + 22, y + 92, 126, 92, '#115e59', '#5eead4');
      px(ctx, x + 30, y + 100, 110, 76, '#134e4a');
    }

    drawSofa(ctx, x + 42, y + 132, 84, 26, '#3b82f6');
    // Top-Down coffee table + colorful poufs
    if (!drawTopDownSprite(ctx, 'coffee_table', x + 58, y + 102, 48, 22)) {
      outlinedBox(ctx, x + 56, y + 104, 54, 18, '#bae6fd', '#0284c7');
      px(ctx, x + 60, y + 107, 16, 4, 'rgba(255,255,255,0.65)');
    }
    outlinedBox(ctx, x + 46, y + 170, 16, 14, '#ef4444', '#7f1d1d');
    outlinedBox(ctx, x + 76, y + 170, 16, 14, '#3b82f6', '#1e3a8a');
    outlinedBox(ctx, x + 106, y + 170, 16, 14, '#eab308', '#713f12');

    drawTopDownSprite(ctx, 'coffee_table', x + 162, y + 108, 42, 22);
    drawTopDownSprite(ctx, 'mug', x + 175, y + 104, 16, 16);
    drawPottedPlant(ctx, x + 176, y + 148, true);

    const ppActive = activeCircles.some((c) => c.kind === 'pingpong');
    drawPingPongTable(ctx, x + 232, y + 162, tick, ppActive);
    drawFloorLamp(ctx, x + 24, y + 72, pal.isNight);
  }

  drawRestRoomInterior(ctx, x, y, w, h, pal, tick) {
    // Cozy warm-indigo ambient wash for quiet rest zone
    px(ctx, x + 2, y + WALL_H, w - 4, h - WALL_H - 2, 'rgba(30, 27, 75, 0.24)');

    // Calming lavender/indigo rug across sleeping & meditation area
    outlinedBox(ctx, x + 16, y + 60, 198, 138, '#1e1b4b', '#6366f1');
    outlinedBox(ctx, x + 20, y + 64, 190, 130, '#312e81', '#818cf8');
    px(ctx, x + 26, y + 70, 178, 118, '#1e1b4b');

    // Wall clock, bookshelf anchored at y + 24, mini cactus/plant & warm floor lamp
    drawTopDownSprite(ctx, 'clock', x + 114, y + 18, 18, 18);
    drawBookcase(ctx, x + w - 54, y + 24);
    drawFloorLamp(ctx, x + 22, y + 152, true);
    drawPottedPlant(ctx, x + 236, y + 96, true);
    drawPottedPlant(ctx, x + w - 26, y + h - 30);

    // 3 Top-Down 3/4 Nap Daybeds (using real pixel-art bed_1, bed_2, bed_3 sprites, with procedural fallback)
    const bedConfigs = [
      { key: 'bed_1', blanket: '#0d9488', fold: '#5eead4', edge: '#115e59' },
      { key: 'bed_2', blanket: '#4f46e5', fold: '#a5b4fc', edge: '#312e81' },
      { key: 'bed_3', blanket: '#059669', fold: '#6ee7b7', edge: '#065f46' },
    ];
    bedConfigs.forEach((bc, idx) => {
      const bx0 = x + 22 + idx * 68;
      const by0 = y + 66;
      px(ctx, bx0 + 2, by0 + 58, 40, 5, 'rgba(0,0,0,0.28)');
      if (!drawTopDownSprite(ctx, bc.key, bx0, by0, 44, 60)) {
        outlinedBox(ctx, bx0, by0, 44, 58, '#78350f', '#2b1b0e');
        outlinedBox(ctx, bx0 + 3, by0 + 4, 38, 50, '#f1f5f9', '#334155');
        outlinedBox(ctx, bx0 + 7, by0 + 7, 30, 11, '#ffffff', '#94a3b8');
        outlinedBox(ctx, bx0 + 3, by0 + 21, 38, 33, bc.blanket, bc.edge);
        px(ctx, bx0 + 4, by0 + 22, 36, 4, bc.fold);
      }
    });

    // Meditation / reading zen mat, throw cushions & sleeping office cat
    outlinedBox(ctx, x + 42, y + 142, 82, 50, '#0f766e', '#5eead4');
    px(ctx, x + 46, y + 146, 74, 42, '#134e4a');
    if (!drawTopDownSprite(ctx, 'cushions_triple', x + 56, y + 154, 54, 26)) {
      for (const [cx0, cy0, fill, edge] of [
        [x + 66, y + 168, '#818cf8', '#312e81'],
        [x + 104, y + 168, '#f472b6', '#831843'],
      ]) {
        px(ctx, cx0 - 11, cy0 + 8, 22, 4, 'rgba(0,0,0,0.22)');
        outlinedBox(ctx, cx0 - 12, cy0 - 10, 24, 20, fill, edge);
        px(ctx, cx0 - 8, cy0 - 6, 16, 6, 'rgba(255,255,255,0.25)');
      }
    }
    drawTopDownSprite(ctx, 'cat_sleeping', x + 154, y + 168, 20, 20);

    // Cozy oval teal rug + coffee table + tea mug + 3rd cushion on right chill corner
    drawTopDownSprite(ctx, 'rug_round_teal', x + 188, y + 168, 56, 28);
    if (!drawTopDownSprite(ctx, 'coffee_table', x + 194, y + 148, 44, 22)) {
      outlinedBox(ctx, x + 194, y + 148, 44, 22, '#c88a51', '#451a03');
    }
    drawTopDownSprite(ctx, 'mug', x + 208, y + 144, 16, 16);
    if (tick % 4 < 2) {
      px(ctx, x + 215, y + 140 - (tick % 3), 2, 2, 'rgba(248, 250, 252, 0.7)');
    }
    outlinedBox(ctx, x + 204, y + 174, 24, 20, '#a855f7', '#581c87');
    px(ctx, x + 208, y + 178, 16, 6, 'rgba(255,255,255,0.22)');
  }

  drawProjectRoomInterior(ctx, room, pal, tick, unlocked) {
    const { x, y, w, h, members = [], kind } = room;
    const isModern = isGeminiKind(kind);
    const isCc = kind === 'claude-code';
    const hasWallPlaque = isModern || isCc;

    // Warm bordered studio carpet
    if (pal.christmas) {
      outlinedBox(ctx, x + 44, y + 70, w - 88, h - 94, '#991b1b', '#f59e0b');
    } else if (isModern) {
      outlinedBox(ctx, x + 44, y + 70, w - 88, h - 94, 'rgba(30, 41, 59, 0.55)', 'rgba(139, 92, 246, 0.45)');
      px(ctx, x + 48, y + 74, w - 96, h - 102, 'rgba(15, 23, 42, 0.35)');
    } else if (isCc) {
      outlinedBox(ctx, x + 44, y + 70, w - 88, h - 94, 'rgba(67, 20, 7, 0.38)', 'rgba(251, 146, 60, 0.52)');
      px(ctx, x + 48, y + 74, w - 96, h - 102, 'rgba(124, 45, 18, 0.22)');
    } else {
      outlinedBox(ctx, x + 44, y + 70, w - 88, h - 94, 'rgba(120, 53, 15, 0.24)', 'rgba(217, 119, 6, 0.45)');
      px(ctx, x + 48, y + 74, w - 96, h - 102, 'rgba(180, 83, 9, 0.16)');
    }

    // North wall & tall furniture with non-overlapping X coordinates across w = 304:
    // whiteboard (x+16..58), optional ✦ GEMINI / ◆ CLAUDE (x+68..134), clock (x+146..164 or x+96..114),
    // filing_cabinet (x+182..202, y+24), serverRack (x+214..236, y+24), bookshelf (x+250..290, y+24)
    if (!drawTopDownSprite(ctx, 'whiteboard', x + 16, y + 16, 42, 38)) {
      drawAtlasSprite(ctx, 'whiteboard', x + 16, y + 20, 52, 22);
    }
    if (isModern) {
      outlinedBox(ctx, x + 68, y + 21, 66, 15, '#170f2e', '#7c3aed');
      ctx.fillStyle = '#e9d5ff';
      ctx.font = 'bold 8.5px Inter, Consolas, sans-serif';
      ctx.fillText('✦ GEMINI', x + 78, y + 29);
    } else if (isCc) {
      outlinedBox(ctx, x + 68, y + 21, 66, 15, '#291509', '#fb923c');
      ctx.fillStyle = '#fed7aa';
      ctx.font = 'bold 8.5px Inter, Consolas, sans-serif';
      ctx.fillText('◆ CLAUDE', x + 78, y + 29);
    }
    drawTopDownSprite(ctx, 'clock', x + (hasWallPlaque ? 146 : 96), y + 18, 18, 18);
    drawTopDownSprite(ctx, 'filing_cabinet', x + 182, y + 24, 20, 40);
    if (drawAtlasSprite(ctx, 'serverRack', x + 214, y + 24, 22, 42)) {
      const ledColor = isModern
        ? tick % 2 === 0
          ? '#c084fc'
          : '#38bdf8'
        : isCc
          ? tick % 2 === 0
            ? '#fb923c'
            : '#facc15'
          : tick % 2 === 0
            ? '#00d992'
            : '#38bdf8';
      px(ctx, x + 218, y + 32 + (tick % 4) * 5, 3, 2, ledColor);
    }
    drawBookcase(ctx, x + w - 54, y + 24);
    drawFloorLamp(ctx, x + 18, y + 76, pal.isNight);
    drawTopDownSprite(ctx, 'printer', x + 14, y + 120, 20, 20);
    drawTopDownSprite(ctx, 'trash_bin', x + w - 26, y + 120, 16, 16);
    drawPottedPlant(ctx, x + w - 24, y + h - 28);

    if (unlocked.has('aquarium')) {
      drawAtlasSprite(ctx, 'aquarium', x + 8, y + h - 42, 40, 26);
    }

    const deskSlots = this.getProjectDeskSlots(room);
    for (let i = 0; i < deskSlots.length; i += 1) {
      const slot = deskSlots[i];
      const occupant = members[i];
      const scrColor =
        !occupant || occupant.sleeping || occupant.state === 'idle' || occupant.state === 'dreaming'
          ? '#0f172a'
          : occupant.state === 'done'
            ? '#00d992'
            : occupant.state === 'waiting'
              ? '#ffc533'
              : occupant.state === 'terminal'
                ? '#00d992'
                : isModern
                  ? '#c084fc'
                  : '#57c1ff';
      const isWorking = Boolean(
        occupant &&
          !occupant.sleeping &&
          !['idle', 'done', 'dreaming', 'offline'].includes(occupant.state)
      );
      drawWorkstation(ctx, slot.deskX, slot.deskY, scrColor, tick, Boolean(occupant && !occupant.sleeping), isModern);
      if (isWorking) {
        const sparkColors = ['#38bdf8', '#c084fc', '#00d992'];
        for (let s = 0; s < 3; s += 1) {
          const phase = (tick + i * 3 + s * 2) % 8;
          const sx = slot.deskX + 23 + s * 7 + ((phase % 2) === 0 ? 1 : -1);
          const sy = slot.deskY - 21 - phase * 1.6;
          const sz = s === 1 && phase < 4 ? 3 : 2;
          px(ctx, sx, sy, sz, sz, sparkColors[(s + i) % sparkColors.length]);
        }
      }
      drawOfficeChair(ctx, slot.seatX, slot.seatY, slot.seatY < slot.deskY);
    }
  }

  getProjectDeskSlots(room) {
    const { x, y } = room;
    return [
      { deskX: x + 52, deskY: y + 92, seatX: x + 84, seatY: y + 80 },
      { deskX: x + 178, deskY: y + 92, seatX: x + 210, seatY: y + 80 },
      { deskX: x + 52, deskY: y + 156, seatX: x + 84, seatY: y + 174 },
      { deskX: x + 178, deskY: y + 156, seatX: x + 210, seatY: y + 174 },
    ];
  }

  drawGitHubPods(ctx, room) {
    const repos = (room.repos || []).slice(0, 6);
    const podW = 132;
    const podH = 48;
    repos.forEach((repo, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const px0 = room.x + 14 + col * (podW + 12);
      const py0 = room.y + WALL_H + 10 + row * 54;

      outlinedBox(ctx, px0, py0, podW, podH, '#0f1011', '#23252a');
      const kindColor =
        repo.kind === 'github'
          ? '#00d992'
          : repo.kind === 'git-local'
            ? '#57c1ff'
            : '#a855f7';
      px(ctx, px0 + 1, py0 + 1, podW - 2, 1, 'rgba(255,255,255,0.08)');
      px(ctx, px0, py0, 4, podH, kindColor);

      const dirty = Number(repo.dirtyCount || 0);
      const led = !repo.exists ? '#62666d' : dirty > 3 ? '#f43f5e' : dirty > 0 ? '#ffc533' : '#00d992';

      // GitCity-inspired mini pixel server tower on right side of pod (3 to 6 lit floors)
      const seedStr = String(repo.lastCommitHash || repo.name || idx);
      let seed = 0;
      for (let k = 0; k < seedStr.length; k += 1) {
        seed = (seed * 31 + seedStr.charCodeAt(k)) >>> 0;
      }
      const floors = 3 + (seed % 4);
      const towerW = 16;
      const towerH = floors * 5 + 4;
      const tx0 = px0 + podW - towerW - 6;
      const ty0 = py0 + podH - towerH - 4;
      outlinedBox(ctx, tx0, ty0, towerW, towerH, '#161922', '#2d3342');
      px(ctx, tx0 + 6, ty0 - 4, 4, 3, '#2d3342');
      px(ctx, tx0 + 7, ty0 - 6, 2, 2, led);
      for (let f = 0; f < floors; f += 1) {
        const fy = ty0 + 3 + f * 5;
        const winColorA = (seed + f) % 3 === 0 ? '#fde047' : kindColor;
        const winColorB = (seed + f) % 2 === 0 ? '#38bdf8' : kindColor;
        px(ctx, tx0 + 3, fy, 4, 2, winColorA);
        px(ctx, tx0 + 9, fy, 4, 2, winColorB);
      }

      ctx.fillStyle = kindColor;
      ctx.font = 'bold 8.5px Inter, Consolas, sans-serif';
      ctx.fillText(repo.kind === 'github' ? 'GH' : repo.kind === 'git-local' ? 'GIT' : 'PRJ', px0 + 8, py0 + 13);

      ctx.fillStyle = '#f7f8f8';
      ctx.font = '600 9.5px Inter, "Segoe UI", sans-serif';
      ctx.fillText(repo.name.slice(0, 12), px0 + 30, py0 + 13);

      ctx.fillStyle = '#8a8f98';
      ctx.font = '8.5px Inter, Consolas, sans-serif';
      ctx.fillText((repo.branch || repo.sourceProjectName || 'main').slice(0, 14), px0 + 8, py0 + 25);

      // Farol-inspired status & impact badge
      const badgeText = dirty === 0 ? 'LIMPO' : `IMPACTO · ${dirty} arq`;
      const badgeColor = dirty === 0 ? '#00d992' : dirty > 3 ? '#f43f5e' : '#ffc533';
      const badgeBg =
        dirty === 0
          ? 'rgba(6, 95, 70, 0.55)'
          : dirty > 3
            ? 'rgba(127, 29, 29, 0.65)'
            : 'rgba(120, 53, 15, 0.65)';
      const badgeW = dirty === 0 ? 40 : 76;
      px(ctx, px0 + 8, py0 + 32, badgeW, 11, badgeBg);
      px(ctx, px0 + 8, py0 + 32, 2, 11, badgeColor);
      ctx.fillStyle = badgeColor;
      ctx.font = 'bold 7.5px Inter, Consolas, sans-serif';
      ctx.fillText(badgeText, px0 + 13, py0 + 40);

      this.hitboxes.push({ type: 'repo', x: px0, y: py0, w: podW, h: podH, repo });
    });
  }

  drawBuilderOverlay(ctx, room, tick) {
    const cx = room.x + room.w / 2;
    const cy = room.y + room.h / 2;
    px(ctx, room.x + 12, room.y + WALL_H + 4, room.w - 24, 4, '#ffc533');
    const swing = tick % 4 < 2 ? -5 : 2;
    outlinedBox(ctx, cx - 7, cy - 12, 14, 12, '#f1c29b');
    outlinedBox(ctx, cx - 9, cy - 17, 18, 6, '#facc15');
    outlinedBox(ctx, cx - 8, cy, 16, 12, '#f97316');
    px(ctx, cx + 8, cy - 2 + swing, 4, 8, '#94a3b8');
    px(ctx, cx + 6, cy - 6 + swing, 8, 4, '#cbd5e1');
    drawSpeechBubble(ctx, cx, cy - 22, 'Construindo sala!', 'waiting');
  }

  stepAgentMotions(layout, roomsById) {
    const { allRooms, corridorMidY, commonAnchors } = layout;
    const restBeds = commonAnchors?.restBeds || [];
    const restChill = commonAnchors?.restChill || [];
    let sleepIdx = 0;
    const renderQueue = [];

    for (const room of allRooms) {
      if (!room.members || room.members.length === 0) continue;
      const slots = this.getProjectDeskSlots(room);

      room.members.forEach((agent, idx) => {
        const slot = slots[idx % slots.length];
        const extraOffset = Math.floor(idx / slots.length) * 18;
        const canSocialize = (agent.state === 'idle' || agent.state === 'done') && !agent.sleeping;
        const rawSocialTarget = this.social ? this.social.getTargetForAgent(agent.id) : null;
        const socialTarget =
          rawSocialTarget?.circleKind === 'standup' || canSocialize ? rawSocialTarget : null;

        let targetRoom = room;
        let targetX = slot.seatX + extraOffset;
        let targetY = slot.seatY;
        let seated = true;

        if (socialTarget?.circleKind === 'standup' && roomsById.has(socialTarget.roomId)) {
          targetRoom = roomsById.get(socialTarget.roomId);
          targetX = socialTarget.x;
          targetY = socialTarget.y;
          seated = false;
        } else if (agent.sleeping) {
          if (restBeds.length > 0 && roomsById.has('common:descanso')) {
            const bed = restBeds[sleepIdx % restBeds.length];
            sleepIdx += 1;
            targetRoom = roomsById.get(bed.roomId);
            targetX = bed.x;
            targetY = bed.y;
            seated = true;
          }
        } else if (socialTarget && roomsById.has(socialTarget.roomId)) {
          targetRoom = roomsById.get(socialTarget.roomId);
          targetX = socialTarget.x;
          targetY = socialTarget.y;
          seated = Boolean(socialTarget.seated);
        } else if (agent.state === 'dreaming') {
          if (restChill.length > 0 && roomsById.has('common:descanso')) {
            const c = restChill[idx % restChill.length];
            targetRoom = roomsById.get(c.roomId);
            targetX = c.x;
            targetY = c.y;
            seated = true;
          } else {
            targetRoom = roomsById.get('common:lounge') || room;
            targetX = targetRoom.x + 70 + (idx % 3) * 28;
            targetY = targetRoom.y + 148;
            seated = false;
          }
        } else if (agent.state === 'reading') {
          targetX = room.x + room.w - 60;
          targetY = room.y + WALL_H + 46;
          seated = false;
        } else if (agent.state === 'idle' || agent.state === 'done') {
          let h = 0;
          for (let k = 0; k < agent.id.length; k += 1) {
            h = (h * 31 + agent.id.charCodeAt(k)) >>> 0;
          }
          const spots = [
            ...restChill.map((c) => ({ ...c, seated: true })),
            { roomId: 'common:copa', x: (roomsById.get('common:copa')?.x || room.x) + 110 + (idx % 3) * 34, y: (roomsById.get('common:copa')?.y || room.y) + 140, seated: false },
            { roomId: 'common:lounge', x: (roomsById.get('common:lounge')?.x || room.x) + 84 + (idx % 2) * 30, y: (roomsById.get('common:lounge')?.y || room.y) + 136, seated: true },
            { roomId: 'common:recepcao', x: (roomsById.get('common:recepcao')?.x || room.x) + 86 + (idx % 2) * 32, y: (roomsById.get('common:recepcao')?.y || room.y) + 144, seated: true },
          ].filter((s) => roomsById.has(s.roomId));
          if (spots.length > 0) {
            const pickSpot = spots[h % spots.length];
            targetRoom = roomsById.get(pickSpot.roomId);
            targetX = pickSpot.x;
            targetY = pickSpot.y;
            seated = Boolean(pickSpot.seated);
          }
        }

        const prev = this.agentMotion.get(agent.id) || {
          roomId: targetRoom.id,
          x: targetX,
          y: targetY,
          dir: 1,
        };
        const next = this.moveAlongCorridor(
          prev,
          targetRoom,
          targetX,
          targetY,
          corridorMidY,
          roomsById
        );
        this.agentMotion.set(agent.id, next);

        renderQueue.push({
          y: next.y,
          agent,
          next,
          seated,
          socialTarget,
        });
      });
    }

    renderQueue.sort((a, b) => a.y - b.y);
    return renderQueue;
  }

  drawAllAgents(ctx, renderQueue, pal, tick, now) {
    for (const item of renderQueue) {
      const { agent, next, seated, socialTarget } = item;
      const personality = getAgentPersonality(agent);
      const shellElapsedSec =
        agent.toolStartedAt && !['idle', 'done', 'dreaming'].includes(agent.state)
          ? Math.floor((now - agent.toolStartedAt) / 1000)
          : 0;

      if (this.selectedAgentId === agent.id) {
        ctx.save();
        ctx.strokeStyle = '#5e6ad2';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(Math.round(next.x - 16), Math.round(next.y - 26), 32, 43, 6);
        ctx.stroke();
        ctx.restore();
      }

      drawChibiAvatar(ctx, next.x, next.y, agent, {
        tick,
        walking: next.moving,
        dir: socialTarget?.facingDir || next.dir,
        christmas: Boolean(pal.christmas),
        seated: seated && !next.moving,
        shellElapsedSec,
      });

      if ((agent.state === 'subagents' || agent.subagentDetails?.length) && agent.subagentDetails?.length) {
        const subOffsets = [
          [-32, 8],
          [32, 8],
          [0, -32],
        ];
        agent.subagentDetails.slice(0, 3).forEach((sub, sIdx) => {
          const [ox, oy] = subOffsets[sIdx] || [32, 8];
          const sx = next.x + ox;
          const sy = next.y + oy;

          // Zoetrope-inspired animated dashed glowing /swarm connection link + traveling data pulse
          ctx.save();
          ctx.strokeStyle = 'rgba(192, 132, 252, 0.28)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(next.x, next.y - 4);
          ctx.lineTo(sx, sy - 4);
          ctx.stroke();

          ctx.strokeStyle = sIdx % 2 === 0 ? '#c084fc' : '#38bdf8';
          ctx.lineWidth = 1.4;
          ctx.setLineDash([3, 3]);
          ctx.lineDashOffset = -((now * 0.024 + sIdx * 4) % 12);
          ctx.beginPath();
          ctx.moveTo(next.x, next.y - 4);
          ctx.lineTo(sx, sy - 4);
          ctx.stroke();
          ctx.restore();

          const pulseT = (now * 0.0016 + sIdx * 0.33) % 1;
          const dotX = next.x + (sx - next.x) * pulseT;
          const dotY = next.y - 4 + (sy - next.y) * pulseT;
          px(ctx, dotX - 2, dotY - 2, 4, 4, 'rgba(56, 189, 248, 0.38)');
          px(ctx, dotX - 1, dotY - 1, 2, 2, '#f8fafc');

          drawChibiAvatar(
            ctx,
            sx,
            sy,
            { id: sub.id, personaName: sub.name, source: 'antigravity', state: 'coding', isSubagent: true },
            { tick: tick + sIdx, scale: 0.78, seated: true, christmas: Boolean(pal.christmas) }
          );
          drawNamePill(ctx, sx, sy + 13, sub.name, 'S', '#c084fc');
        });
      }

      const badgeChar =
        agent.source === 'gemini-web' ? '✦' : agent.source === 'claude-code' ? 'C' : 'A';
      const badgeColor =
        agent.source === 'gemini-web'
          ? '#c084fc'
          : agent.source === 'claude-code'
            ? '#fb923c'
            : '#57c1ff';
      drawNamePill(ctx, next.x, next.y + 15, personality.displayName, badgeChar, badgeColor);

      const socialBubble = this.social?.getAgentBubble(agent.id, now);
      if (socialTarget?.circleKind === 'standup' && socialBubble) {
        drawSpeechBubble(ctx, next.x, next.y - 24, socialBubble.text, socialBubble.kind);
      } else if (agent.state === 'waiting') {
        drawSpeechBubble(ctx, next.x, next.y - 24, agent.toolSummary || 'Precisa de você!', 'waiting');
      } else if (agent.state === 'dreaming') {
        drawSpeechBubble(ctx, next.x, next.y - 45, 'Consolidando memórias', 'dreaming');
      } else if (agent.state === 'error') {
        drawSpeechBubble(ctx, next.x, next.y - 24, 'Erro na execução!', 'error');
      } else if (socialBubble) {
        drawSpeechBubble(ctx, next.x, next.y - 24, socialBubble.text, socialBubble.kind);
      } else if (!next.moving && !['idle', 'done'].includes(agent.state)) {
        const text = agent.toolSummary
          ? `${STATE_LABELS_PT[agent.state]} ${agent.toolSummary}`
          : STATE_LABELS_PT[agent.state] || agent.state;
        drawSpeechBubble(ctx, next.x, next.y - 24, text, 'work');
      }

      this.hitboxes.push({
        type: 'agent',
        x: next.x - 18,
        y: next.y - 28,
        w: 36,
        h: 56,
        agent,
      });
    }
  }

  drawRoamingPet(ctx, layout, pal, tick, now) {
    const petType = this.snapshot?.prefs?.petType || 'cyberfox';
    if (petType === 'none') return;

    const agents = layout.filteredAgents;
    const waiting = agents.find((a) => a.state === 'waiting' || a.state === 'error');
    const dreaming = agents.find((a) => a.state === 'dreaming');
    const done = agents.find((a) => a.state === 'done');
    const active = agents.filter((a) => !['idle', 'offline'].includes(a.state)).length;

    let mood = 'walk';
    if (now < this.petMotion.reactionUntil || done) mood = 'happy';
    else if (waiting) {
      mood = 'alert';
      const m = this.agentMotion.get(waiting.id);
      if (m) {
        this.petMotion.targetX = m.x - 24;
        this.petMotion.targetY = m.y + 8;
      }
    } else if (dreaming) {
      mood = 'dream';
      const m = this.agentMotion.get(dreaming.id);
      if (m) {
        this.petMotion.targetX = m.x + 24;
        this.petMotion.targetY = m.y + 8;
      }
    } else if (active === 0 && agents.length > 0) {
      mood = 'sleep';
    } else if (now >= this.petMotion.nextRoamAt) {
      this.petMotion.targetX =
        layout.bx + 44 + (Math.random() * Math.max(120, layout.buildingW - 88));
      this.petMotion.targetY = layout.corridorMidY + 4;
      this.petMotion.nextRoamAt = now + 5000;
    }

    if (!this.reducedMotion) {
      const dx = this.petMotion.targetX - this.petMotion.x;
      const dy = this.petMotion.targetY - this.petMotion.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 2) {
        const step = Math.min(dist, 58 * (this.dt || 0.016));
        this.petMotion.x += (dx / dist) * step;
        this.petMotion.y += (dy / dist) * step;
        if (Math.abs(dx) > 0.6) this.petMotion.dir = dx >= 0 ? 1 : -1;
      } else if (mood === 'walk') {
        mood = active > 0 ? 'happy' : 'sleep';
      }
    }

    drawPetSprite(
      ctx,
      this.petMotion.x,
      this.petMotion.y,
      petType,
      mood,
      tick,
      this.petMotion.dir,
      1.18
    );

    this.hitboxes.push({
      type: 'pet',
      x: this.petMotion.x - 16,
      y: this.petMotion.y - 20,
      w: 32,
      h: 30,
      petType,
    });
  }
}
