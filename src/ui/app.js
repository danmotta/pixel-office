import QRCode from 'qrcode';
import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps';
import { openMiniPetWindow } from './mini-pet.js';
import {
  createDemoSnapshot,
  OfficeCanvasRenderer,
  STATE_LABELS_PT,
} from './office-canvas.js';
import { getAgentPersonality, SocialEngine } from './social-engine.js';
import { playSound } from './sound-engine.js';
import { drawAvatarPortrait } from './world-sprites.js';

const BRIDGE_URL = 'http://127.0.0.1:4748';
const DEFAULT_EXT_PATH = '~/.gemini/config/plugins/pixel-office/chrome-extension';

const THEME_LABELS = {
  auto: 'Auto',
  day: 'Dia',
  night: 'Noite',
  cyber: 'Cyber',
  christmas: 'Natal',
};
const THEME_ORDER = ['auto', 'day', 'night', 'cyber', 'christmas'];

const els = {
  viewport: document.getElementById('canvas-viewport'),
  canvas: document.getElementById('office-canvas'),
  emptyState: document.getElementById('canvas-empty'),
  tooltip: document.getElementById('canvas-tooltip'),

  btnToggleSidebar: document.getElementById('btn-toggle-sidebar'),
  connPill: document.getElementById('conn-pill'),
  connPillText: document.getElementById('conn-pill-text'),
  xpPill: document.getElementById('xp-pill'),
  themePill: document.getElementById('theme-pill'),

  statRooms: document.getElementById('stat-rooms'),
  statAgents: document.getElementById('stat-agents'),
  statActive: document.getElementById('stat-active'),
  statSubagents: document.getElementById('stat-subagents'),
  statShells: document.getElementById('stat-shells'),
  statWaiting: document.getElementById('stat-waiting'),
  kpiShellsWrap: document.getElementById('kpi-shells-wrap'),
  kpiWaitingWrap: document.getElementById('kpi-waiting-wrap'),

  meterAgBtn: document.getElementById('meter-ag-btn'),
  meterGemBtn: document.getElementById('meter-gem-btn'),
  meterAg5hFill: document.getElementById('meter-ag-5h-fill'),
  meterAg5hPct: document.getElementById('meter-ag-5h-pct'),
  meterAg5hVal: document.getElementById('meter-ag-5h-val'),
  meterAg7dFill: document.getElementById('meter-ag-7d-fill'),
  meterAg7dPct: document.getElementById('meter-ag-7d-pct'),
  meterAg7dVal: document.getElementById('meter-ag-7d-val'),
  meterGem24hFill: document.getElementById('meter-gem-24h-fill'),
  meterGem24hPct: document.getElementById('meter-gem-24h-pct'),
  meterAg5hReset: document.getElementById('meter-ag-5h-reset'),
  meterAg7dReset: document.getElementById('meter-ag-7d-reset'),
  meterGem24hVal: document.getElementById('meter-gem-24h-val'),
  meterCacheFill: document.getElementById('meter-cache-fill'),
  meterCachePct: document.getElementById('meter-cache-pct'),
  meterGemTabs: document.getElementById('meter-gem-tabs'),

  btnFit: document.getElementById('btn-fit'),
  btnZoomOut: document.getElementById('btn-zoom-out'),
  btnZoomIn: document.getElementById('btn-zoom-in'),
  zoomLabel: document.getElementById('zoom-label'),
  btnAddRoom: document.getElementById('btn-add-room'),
  btnDream: document.getElementById('btn-dream'),
  btnPomodoro: document.getElementById('btn-pomodoro'),
  pomoLabel: document.getElementById('pomo-label'),
  btnStandup: document.getElementById('btn-standup'),
  btnTools: document.getElementById('btn-tools'),
  btnDemo: document.getElementById('btn-demo'),
  btnCmdPalette: document.getElementById('btn-cmd-palette'),
  btnSettings: document.getElementById('btn-settings'),
  btnHelp: document.getElementById('btn-help'),
  btnEmptyDemo: document.getElementById('btn-empty-demo'),
  btnEmptyGemini: document.getElementById('btn-empty-gemini'),

  alertBanner: document.getElementById('alert-banner'),
  alertBannerText: document.getElementById('alert-banner-text'),
  btnDismissAlert: document.getElementById('btn-dismiss-alert'),
  replayBanner: document.getElementById('replay-banner'),
  replayBannerText: document.getElementById('replay-banner-text'),
  btnBannerReplayLive: document.getElementById('btn-banner-replay-live'),

  leftSidebar: document.getElementById('left-sidebar'),
  sidebarSummary: document.getElementById('sidebar-summary'),
  searchInput: document.getElementById('search-input'),
  sidebarRooms: document.getElementById('sidebar-rooms'),
  sidebarRepoCount: document.getElementById('sidebar-repo-count'),
  btnClearOffline: document.getElementById('btn-clear-offline'),
  btnOpenRepos: document.getElementById('btn-open-repos'),

  rightDrawer: document.getElementById('right-drawer'),
  btnCloseDrawer: document.getElementById('btn-close-drawer'),
  drawerPortrait: document.getElementById('drawer-portrait'),
  drawerName: document.getElementById('drawer-name'),
  drawerRolePill: document.getElementById('drawer-role-pill'),
  drawerSourceBadge: document.getElementById('drawer-source-badge'),
  drawerModel: document.getElementById('drawer-model'),
  drawerRoom: document.getElementById('drawer-room'),
  drawerPrompt: document.getElementById('drawer-prompt'),
  drawerStateDot: document.getElementById('drawer-state-dot'),
  drawerStateText: document.getElementById('drawer-state-text'),
  drawerTimeText: document.getElementById('drawer-time-text'),
  btnFollowAgent: document.getElementById('btn-follow-agent'),
  btnCenterAgent: document.getElementById('btn-center-agent'),
  btnDreamAgent: document.getElementById('btn-dream-agent'),
  btnDrawerOpenUrl: document.getElementById('btn-drawer-open-url'),
  drawerNowTool: document.getElementById('drawer-now-tool'),
  drawerNowAge: document.getElementById('drawer-now-age'),
  drawerFloorplanBlock: document.getElementById('drawer-floorplan-block'),
  drawerFloorplanCount: document.getElementById('drawer-floorplan-count'),
  drawerFloorplanList: document.getElementById('drawer-floorplan-list'),
  drawerTechDetails: document.getElementById('drawer-tech-details'),
  drawerTokensGrid: document.getElementById('drawer-tokens-grid'),
  dlgTokIn: document.getElementById('dlg-tok-in'),
  dlgTokCache: document.getElementById('dlg-tok-cache'),
  dlgTokOut: document.getElementById('dlg-tok-out'),
  dlgToolCount: document.getElementById('dlg-tool-count'),
  dlgToolsList: document.getElementById('dlg-tools-list'),

  socialCoinsHeader: document.getElementById('social-coins-header'),
  socialCoinsBig: document.getElementById('social-coins-big'),
  socialCoinsSub: document.getElementById('social-coins-sub'),
  socialRecord: document.getElementById('social-record'),
  socialActivityLine: document.getElementById('social-activity-line'),
  socialTraitsList: document.getElementById('social-traits-list'),
  socialCatchphrase: document.getElementById('social-catchphrase'),
  socialRelations: document.getElementById('social-relations'),
  socialLedgerList: document.getElementById('social-ledger-list'),

  drawerSubagentsSection: document.getElementById('drawer-subagents-section'),
  drawerSubagentsCount: document.getElementById('drawer-subagents-count'),
  drawerSubagentsList: document.getElementById('drawer-subagents-list'),
  agentMessageForm: document.getElementById('agent-message-form'),
  agentMessageInput: document.getElementById('agent-message-input'),
  agentMessageStatus: document.getElementById('agent-message-status'),

  avatarCustomDetails: document.getElementById('avatar-custom-details'),
  avatarCustomForm: document.getElementById('avatar-custom-form'),
  avNickname: document.getElementById('av-nickname'),
  avHairStyle: document.getElementById('av-hair-style'),
  avShirt: document.getElementById('av-shirt'),
  avAccessory: document.getElementById('av-accessory'),
  avRoom: document.getElementById('av-room'),
  btnAvReset: document.getElementById('btn-av-reset'),

  bottomFeed: document.getElementById('bottom-feed'),
  feedHeaderBar: document.getElementById('feed-header-bar'),
  btnToggleFeed: document.getElementById('btn-toggle-feed'),
  feedCountPill: document.getElementById('feed-count-pill'),
  activityFeed: document.getElementById('activity-feed'),

  attentionToast: document.getElementById('attention-toast'),
  attentionToastText: document.getElementById('attention-toast-text'),
  btnToastRespond: document.getElementById('btn-toast-respond'),
  btnToastDismiss: document.getElementById('btn-toast-dismiss'),

  miniControlBar: document.getElementById('mini-control-bar'),
  btnMiniStandup: document.getElementById('btn-mini-standup'),
  btnMiniPomodoro: document.getElementById('btn-mini-pomodoro'),
  btnMiniDream: document.getElementById('btn-mini-dream'),
  btnMiniSound: document.getElementById('btn-mini-sound'),
  btnMiniFull: document.getElementById('btn-mini-full'),

  toolsDialog: document.getElementById('tools-dialog'),
  usageSummary: document.getElementById('usage-summary'),
  tabCountRepos: document.getElementById('tab-count-repos'),
  btnRefreshRepos: document.getElementById('btn-refresh-repos'),
  addRepoForm: document.getElementById('add-repo-form'),
  inputRepoPath: document.getElementById('input-repo-path'),
  reposList: document.getElementById('repos-list'),
  kanbanAddForm: document.getElementById('kanban-add-form'),
  kanbanTitleInput: document.getElementById('kanban-title-input'),
  kanbanRoomInput: document.getElementById('kanban-room-input'),
  kanbanBoard: document.getElementById('kanban-board'),
  btnReplayToggle: document.getElementById('btn-replay-toggle'),
  btnReplayLive: document.getElementById('btn-replay-live'),
  replaySpeed: document.getElementById('replay-speed'),
  replaySlider: document.getElementById('replay-slider'),
  replayStatus: document.getElementById('replay-status'),
  replayMarkers: document.getElementById('replay-markers'),
  replayEventsList: document.getElementById('replay-events-list'),

  roomDialog: document.getElementById('room-dialog'),
  roomDialogTitle: document.getElementById('room-dialog-title'),
  roomForm: document.getElementById('room-form'),
  roomNameInput: document.getElementById('room-name-input'),
  roomKindInput: document.getElementById('room-kind-input'),
  roomColorInput: document.getElementById('room-color-input'),
  btnRoomSave: document.getElementById('btn-room-save'),
  btnRoomReset: document.getElementById('btn-room-reset'),
  btnRoomDelete: document.getElementById('btn-room-delete'),

  cmdDialog: document.getElementById('cmd-dialog'),
  cmdInput: document.getElementById('cmd-input'),
  cmdList: document.getElementById('cmd-list'),

  settingsDialog: document.getElementById('settings-dialog'),
  settingsForm: document.getElementById('settings-form'),
  cfgTheme: document.getElementById('cfg-theme'),
  cfgSocialEnabled: document.getElementById('cfg-social-enabled'),
  cfgBudgetAlerts: document.getElementById('cfg-budget-alerts'),
  btnNotif: document.getElementById('btn-notif'),
  btnSound: document.getElementById('btn-sound'),
  hudSoundIcon: document.getElementById('hud-sound-icon'),
  cfgSoundProfile: document.getElementById('cfg-sound-profile'),
  cfgPetType: document.getElementById('cfg-pet-type'),
  cfgLanEnabled: document.getElementById('cfg-lan-enabled'),
  cfgLanPin: document.getElementById('cfg-lan-pin'),
  cfgLanUrlPreview: document.getElementById('cfg-lan-url-preview'),
  cfgLanQrPanel: document.getElementById('cfg-lan-qr-panel'),
  cfgLanQrSvg: document.getElementById('cfg-lan-qr-svg'),
  btnCopyLanUrl: document.getElementById('btn-copy-lan-url'),
  cfgPushWebhook: document.getElementById('cfg-push-webhook'),
  cfgObsidianVault: document.getElementById('cfg-obsidian-vault'),
  cfgTok5h: document.getElementById('cfg-tok-5h'),
  cfgTok24h: document.getElementById('cfg-tok-24h'),
  cfgTok7d: document.getElementById('cfg-tok-7d'),
  cfgGem24h: document.getElementById('cfg-gem-24h'),
  cfgLongSec: document.getElementById('cfg-long-sec'),

  repoDialog: document.getElementById('repo-dialog'),
  repoDialogBadge: document.getElementById('repo-dialog-badge'),
  repoDialogTitle: document.getElementById('repo-dialog-title'),
  repoDlgKind: document.getElementById('repo-dlg-kind'),
  repoDlgBranch: document.getElementById('repo-dlg-branch'),
  repoDlgDirty: document.getElementById('repo-dlg-dirty'),
  repoDlgSource: document.getElementById('repo-dlg-source'),
  repoDlgPath: document.getElementById('repo-dlg-path'),
  repoCommitBlock: document.getElementById('repo-commit-block'),
  repoDlgCommit: document.getElementById('repo-dlg-commit'),
  repoDifftourBlock: document.getElementById('repo-difftour-block'),
  repoDlgDiffMeta: document.getElementById('repo-dlg-diff-meta'),
  repoDlgDifftour: document.getElementById('repo-dlg-difftour'),
  repoGithubBlock: document.getElementById('repo-github-block'),
  repoDlgSlug: document.getElementById('repo-dlg-slug'),
  btnOpenGithub: document.getElementById('btn-open-github'),

  geminiHelpDialog: document.getElementById('gemini-help-dialog'),
  geminiConnStatus: document.getElementById('gemini-conn-status'),
  extPathCode: document.getElementById('ext-path-code'),
  btnCopyExtPath: document.getElementById('btn-copy-ext-path'),
  copyExtFeedback: document.getElementById('copy-ext-feedback'),

  helpDialog: document.getElementById('help-dialog'),
};

const appState = {
  mode: 'connecting',
  mcpApp: null,
  hostCaps: null,
  demoMode: false,
  demoDreamMap: new Map(),
  soundProfile: 'subtle',
  notifEnabled: false,
  miniMode: false,
  prevLevel: 0,
  lastServerSoundProfile: null,
  filter: 'all',
  searchQuery: '',
  officeTheme: 'auto',
  zoom: 1,
  liveSnapshot: null,
  selectedAgentId: null,
  editingRoom: null,
  selectedRepoUrl: '',
  prevAgentStates: new Map(),
  firedAlertIds: new Set(),
  dismissedWaitingKeys: new Set(),
  dismissedAlertSig: '',
  currentToastAgentId: null,
  currentToastKey: null,
  socialFeedItems: [],
  cmdItems: [],
  cmdIndex: 0,
  lastCmdCloseAt: 0,
  audioCtx: null,
  demoTimer: null,
  pollTimer: null,
  pollInFlight: false,
  sseSource: null,
  replayActive: false,
  replayPlaying: false,
  replayIndex: 0,
  replayTimer: null,
  selectTabFn: null,
  lastSidebarSig: '',
  lastFeedSig: '',
  lastDrawerSig: '',
  lastToolsSig: '',
  lastServerTheme: null,
  lastSseAt: 0,
  forceRefreshFn: null,
  liveTickTimer: null,
  pomoMode: 'off',
  pomoEndsAt: 0,
  pomoBreakToastUntil: 0,
};

const COMMON_FOCUS_ROOMS = [
  { id: 'common:recepcao', name: 'Recepção', sub: 'Hall de entrada e Jokenpô' },
  { id: 'common:copa', name: 'Copa', sub: 'Café, geladeira e pausa social' },
  { id: 'common:descanso', name: 'Descanso', sub: 'Camas e soneca dos agentes' },
  { id: 'common:lounge', name: 'Lounge', sub: 'TV, ping-pong e fliperamas' },
  { id: 'common:banheiros', name: 'Banheiros', sub: 'Espelhos e pias' },
];

const EMPTY_SNAPSHOT = {
  version: '4.1.0',
  updatedAt: 0,
  bridgeUrl: BRIDGE_URL,
  lanUrl: '',
  prefs: {
    petType: 'cyberfox',
    officeTheme: 'auto',
    soundProfile: 'subtle',
    socialEnabled: true,
    budgetAlertsEnabled: true,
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
    kanban: [],
    extraRepoPaths: [],
  },
  stats: {
    total: 0,
    active: 0,
    antigravityCount: 0,
    claudeCodeCount: 0,
    geminiWebCount: 0,
    totalInputTokens: 0,
    totalOutputTokens: 0,
    totalCacheTokens: 0,
    totalToolCalls: 0,
  },
  analytics: {
    window5h: { inputTokens: 0, cacheTokens: 0, outputTokens: 0, totalTokens: 0, toolCalls: 0, estimatedUsd: 0 },
    window24h: { inputTokens: 0, cacheTokens: 0, outputTokens: 0, totalTokens: 0, toolCalls: 0, estimatedUsd: 0 },
    window7d: { inputTokens: 0, cacheTokens: 0, outputTokens: 0, totalTokens: 0, toolCalls: 0, estimatedUsd: 0 },
    reset5hInMs: 0,
    reset7dInMs: 0,
    byModel: [],
    cacheSavingsPct: 0,
    geminiMsgs24h: 0,
    productivity: { activeMinutesToday: 0, idleMinutesToday: 0, categoryCounts: {} },
  },
  alerts: [],
  progression: {
    xp: 0,
    level: 1,
    prevLevelXp: 0,
    nextLevelXp: 120,
    unlockedFurniture: ['coffee', 'plant'],
  },
  projectsAndRepos: [],
  rooms: [],
  agents: [],
  feed: [],
  timeline: [],
};

function el(tag, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== '' && text !== null && text !== undefined) node.textContent = String(text);
  return node;
}

function getExtensionPath() {
  return appState.liveSnapshot?.extensionPath || DEFAULT_EXT_PATH;
}

const socialEngine = new SocialEngine();

const renderer = new OfficeCanvasRenderer(els.canvas, els.viewport, socialEngine, {
  onSocialFeed: (ev) => {
    appState.socialFeedItems.unshift(ev);
    if (appState.socialFeedItems.length > 35) appState.socialFeedItems.length = 35;
    if (!appState.replayActive) {
      const snap = getEffectiveSnapshot();
      renderFeed(snap);
    }
  },
  onSound: (kind) => playBeep(kind),
  onZoomChange: (zoom) => {
    appState.zoom = zoom;
    els.zoomLabel.textContent = `${Math.round(zoom * 100)}%`;
  },
});
renderer.start();

function safeStorageGet(key, fallback) {
  try {
    const val = window.localStorage.getItem(key);
    return val !== null ? val : fallback;
  } catch {
    return fallback;
  }
}

function safeStorageSet(key, val) {
  try {
    window.localStorage.setItem(key, val);
  } catch {
    // Opaque MCP App iframe origin forbids localStorage
  }
}

function formatNumber(n) {
  return Number(n || 0).toLocaleString('pt-BR');
}

function formatCompactTokens(n) {
  const num = Number(n || 0);
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}k`;
  return String(num);
}

function formatRelativeTime(ts) {
  if (!ts) return '-';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 10) return 'agora';
  if (diffSec < 60) return `há ${diffSec}s`;
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `há ${mins}m`;
  const hrs = Math.floor(mins / 60);
  return `há ${hrs}h`;
}

function formatDurationMMSS(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function formatClock(ts) {
  try {
    return new Date(ts).toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return '';
  }
}

function isShellAgent(agent) {
  if (!agent) return false;
  if (agent.state === 'terminal') return true;
  if (['coding', 'reading', 'thinking'].includes(agent.state)) {
    return /run_command|bash|shell|terminal|command/i.test(agent.currentTool || '');
  }
  return false;
}

function getAgentDisplayName(agent) {
  return getAgentPersonality(agent).displayName;
}

function getAgentStatusLabel(agent) {
  if (!agent) return '-';
  if (agent.sleeping) return 'Dormindo (ocioso)';
  if (agent.state === 'dreaming') return 'Sonhando (memória)';
  return STATE_LABELS_PT[agent.state] || agent.state;
}

function getStateDotColor(agent) {
  if (agent.sleeping) return '#64748b';
  if (agent.state === 'dreaming') return '#a855f7';
  if (agent.state === 'waiting') return '#facc15';
  if (agent.state === 'error') return '#f43f5e';
  if (agent.state === 'done') return '#4ade80';
  if (agent.state === 'terminal') return '#2dd4bf';
  if (agent.state === 'idle') return '#94a3b8';
  return '#38bdf8';
}

const SOUND_ORDER = ['subtle', 'full', 'mute'];
const SOUND_ICONS = { subtle: '🔔', full: '🔊', mute: '🔇' };
const SOUND_LABELS = {
  subtle: '🔔 Discreto',
  full: '🔊 Completo',
  mute: '🔇 Mudo',
};

function getSoundProfile() {
  return SOUND_ORDER.includes(appState.soundProfile) ? appState.soundProfile : 'subtle';
}

function playBeep(kind) {
  playSound(kind, getSoundProfile());
}

function renderSoundButton() {
  const prof = getSoundProfile();
  const icon = SOUND_ICONS[prof] || '🔔';
  const label = SOUND_LABELS[prof] || '🔔 Discreto';
  if (els.hudSoundIcon) els.hudSoundIcon.textContent = icon;
  else if (els.btnSound) els.btnSound.textContent = icon;
  if (els.btnSound) {
    els.btnSound.setAttribute('aria-pressed', prof !== 'mute' ? 'true' : 'false');
    els.btnSound.title = `Perfil de som 8-bit: ${label} (clique para alternar 🔔 Discreto / 🔊 Completo / 🔇 Mudo)`;
  }
  if (els.btnMiniSound) {
    els.btnMiniSound.textContent = `${icon} Som`;
  }
  if (els.cfgSoundProfile && document.activeElement !== els.cfgSoundProfile) {
    els.cfgSoundProfile.value = prof;
  }
}

function applySoundProfile(profile, persist = true) {
  const next = SOUND_ORDER.includes(profile) ? profile : 'subtle';
  appState.soundProfile = next;
  safeStorageSet('pixel-office-sound-v4', next);
  renderSoundButton();
  if (persist && !appState.demoMode) {
    appState.lastServerSoundProfile = next;
    void callMutation(
      'update_office_prefs',
      { soundProfile: next },
      '/api/prefs',
      { soundProfile: next }
    );
  }
}

function cycleSoundProfile() {
  const idx = SOUND_ORDER.indexOf(getSoundProfile());
  const next = SOUND_ORDER[(idx + 1) % SOUND_ORDER.length];
  applySoundProfile(next, true);
  if (next !== 'mute') playBeep('coin');
}

function applyMiniMode(enabled) {
  appState.miniMode = Boolean(enabled);
  document.body.classList.toggle('is-mini-mode', appState.miniMode);
  if (els.miniControlBar) els.miniControlBar.hidden = !appState.miniMode;
  renderer.fitToView();
}

function fireDesktopNotification(title, body, tag) {
  if (!appState.notifEnabled || typeof Notification === 'undefined') return;
  if (Notification.permission !== 'granted') return;
  try {
    const n = new Notification(title, { body, tag });
    n.onclick = () => {
      try {
        window.focus();
      } catch {
        // ignore
      }
      n.close();
    };
  } catch {
    // Some embedded webviews disallow Notification constructor
  }
}

function setConnPill(text, statusClass) {
  if (els.connPillText) els.connPillText.textContent = text;
  els.connPill.className = `conn-pill ${statusClass}`;
}

function formatPomoMMSS(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function renderPomodoroButton() {
  if (!els.btnPomodoro) return;
  const labelEl = els.pomoLabel || els.btnPomodoro;
  const remMs = Math.max(0, appState.pomoEndsAt - Date.now());
  els.btnPomodoro.classList.toggle('is-focus', appState.pomoMode === 'focus');
  els.btnPomodoro.classList.toggle('is-break', appState.pomoMode === 'break');
  els.btnPomodoro.setAttribute('aria-pressed', appState.pomoMode !== 'off' ? 'true' : 'false');

  if (appState.pomoMode === 'focus') {
    labelEl.textContent = `⏱️ Foco ${formatPomoMMSS(remMs)}`;
    els.btnPomodoro.title = 'Pomodoro em Foco (25m) — clique para iniciar ☕ Pausa 5m';
  } else if (appState.pomoMode === 'break') {
    labelEl.textContent = `☕ Pausa ${formatPomoMMSS(remMs)}`;
    els.btnPomodoro.title = 'Pomodoro em Pausa (5m) — clique para desligar';
  } else {
    labelEl.textContent = '⏱️ Foco';
    els.btnPomodoro.title = 'Iniciar Pomodoro: ⏱️ Foco 25m → ☕ Pausa 5m → Desligado';
  }
}

function setPomodoroMode(nextMode, autoTriggered = false) {
  const now = Date.now();
  appState.pomoMode = nextMode;
  if (nextMode === 'focus') {
    appState.pomoEndsAt = now + 25 * 60 * 1000;
    appState.pomoBreakToastUntil = 0;
    playBeep('pomodoro');
    appState.socialFeedItems.unshift({
      ts: now,
      source: 'antigravity',
      label: 'Pomodoro · Foco',
      state: 'coding',
      message: '⏱️ Ciclo de Foco 25m iniciado no escritório!',
    });
  } else if (nextMode === 'break') {
    appState.pomoEndsAt = now + 5 * 60 * 1000;
    appState.pomoBreakToastUntil = now + 10000;
    playBeep('coin');
    appState.socialFeedItems.unshift({
      ts: now,
      source: 'antigravity',
      label: 'Copa & Lounge',
      state: 'idle',
      message: autoTriggered
        ? '☕ Foco 25m concluído! Pausa 5m sincronizada no escritório — hora do café!'
        : '☕ Pausa 5m sincronizada no escritório! Hora de tomar um café na Copa.',
    });
    fireDesktopNotification(
      '☕ Pausa 5m no Pixel Office',
      'Hora de esticar as pernas e tomar um café com os avatares!',
      'pomo-break'
    );
  } else {
    appState.pomoEndsAt = 0;
    appState.pomoBreakToastUntil = 0;
    if (autoTriggered) {
      playBeep('done');
      appState.socialFeedItems.unshift({
        ts: now,
        source: 'antigravity',
        label: 'Pomodoro',
        state: 'done',
        message: '⏱️ Pausa de 5m concluída! De volta ao ritmo normal.',
      });
    }
  }
  if (appState.socialFeedItems.length > 35) appState.socialFeedItems.length = 35;
  renderPomodoroButton();
  renderAll();
}

function cyclePomodoro() {
  const next =
    appState.pomoMode === 'off'
      ? 'focus'
      : appState.pomoMode === 'focus'
        ? 'break'
        : 'off';
  setPomodoroMode(next, false);
}

function updateLiveTimers() {
  const now = Date.now();
  for (const node of document.querySelectorAll('[data-shell-since]')) {
    const since = Number(node.dataset.shellSince || 0);
    if (since > 0) node.textContent = formatDurationMMSS(now - since);
  }
  for (const node of document.querySelectorAll('[data-rel-ts]')) {
    const ts = Number(node.dataset.relTs || 0);
    if (ts > 0) node.textContent = formatRelativeTime(ts);
  }
  if (appState.pomoMode !== 'off') {
    const remMs = appState.pomoEndsAt - now;
    if (remMs <= 0) {
      setPomodoroMode(appState.pomoMode === 'focus' ? 'break' : 'off', true);
    } else {
      renderPomodoroButton();
    }
  }
  if (appState.pomoBreakToastUntil > 0 && now >= appState.pomoBreakToastUntil) {
    appState.pomoBreakToastUntil = 0;
    renderAttentionToast(getEffectiveSnapshot());
  }
}

function getBaseUrl() {
  return window.location.protocol.startsWith('http')
    ? window.location.origin
    : BRIDGE_URL;
}

async function callMutation(mcpTool, mcpArgs, httpPath, httpBody) {
  try {
    if (appState.mcpApp && appState.hostCaps?.serverTools) {
      const res = await appState.mcpApp.callServerTool({
        name: mcpTool,
        arguments: mcpArgs || {},
      });
      if (res?.structuredContent) handleIncomingSnapshot(res.structuredContent);
      return res?.structuredContent || null;
    }
    const resp = await fetch(`${getBaseUrl()}${httpPath}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(httpBody || {}),
    });
    const data = await resp.json();
    if (data?.snapshot) handleIncomingSnapshot(data.snapshot);
    return data?.snapshot || null;
  } catch {
    return null;
  }
}

function buildReplaySnapshot(baseSnap, index) {
  const timeline = baseSnap.timeline || [];
  if (timeline.length === 0) return baseSnap;
  const clampedIdx = Math.max(0, Math.min(timeline.length - 1, index));
  const slice = timeline.slice(0, clampedIdx + 1);
  const currentTs = timeline[clampedIdx].ts;

  const lastStateByAgent = new Map();
  for (const ev of slice) {
    lastStateByAgent.set(ev.agentId, ev);
  }

  const agents = (baseSnap.agents || []).map((a) => {
    const ev = lastStateByAgent.get(a.id);
    if (!ev) return { ...a, state: 'idle', sleeping: true, currentTool: '' };
    return {
      ...a,
      state: ev.state || 'idle',
      sleeping: ev.state === 'idle' && currentTs - ev.ts > 120000,
      currentTool: ev.toolName || '',
      toolSummary: ev.summary || '',
      lastActivityAt: ev.ts,
    };
  });

  return {
    ...baseSnap,
    agents,
    feed: slice
      .slice(-24)
      .reverse()
      .map((ev) => ({
        ts: ev.ts,
        source: ev.source,
        agentId: ev.agentId,
        label: ev.agentTitle || ev.room,
        state: ev.state,
        message: `${ev.toolName ? `${ev.toolName}: ` : ''}${ev.summary || ev.state}`,
      })),
  };
}

function getEffectiveSnapshot() {
  let base = appState.demoMode
    ? createDemoSnapshot(Math.floor(Date.now() / 1000))
    : appState.liveSnapshot || EMPTY_SNAPSHOT;

  if (appState.demoMode && appState.demoDreamMap.size > 0) {
    const now = Date.now();
    base = {
      ...base,
      agents: base.agents.map((a) => {
        const until = appState.demoDreamMap.get(a.id) || 0;
        if (until > now) {
          return {
            ...a,
            state: 'dreaming',
            sleeping: false,
            dreamLabel: 'Reconsolidando memórias e limpando logs antigos',
          };
        }
        return a;
      }),
    };
  }

  if (appState.replayActive) {
    return buildReplaySnapshot(base, appState.replayIndex);
  }
  return base;
}

function formatCountdownShort(ms) {
  const totalMin = Math.max(0, Math.ceil((Number(ms) || 0) / 60000));
  if (totalMin <= 0) return '';
  if (totalMin < 60) return `⟳${totalMin}m`;
  const totalH = Math.floor(totalMin / 60);
  const remMin = totalMin % 60;
  if (totalH < 24) return `⟳${totalH}h${remMin > 0 ? String(remMin).padStart(2, '0') : ''}`;
  const days = Math.floor(totalH / 24);
  const remH = totalH % 24;
  return `⟳${days}d${remH}h`;
}

function updateSegMeter(fillEl, pctEl, valEl, used, limit, valText) {
  if (!fillEl || !pctEl) return;
  if (!limit || limit <= 0) {
    fillEl.style.width = used > 0 ? '14%' : '0%';
    fillEl.className = 'seg-fill';
    pctEl.textContent = 'Livre';
    if (valEl) valEl.textContent = valText;
    return;
  }
  const pct = Math.min(100, Math.round((used / limit) * 100));
  fillEl.style.width = `${pct}%`;
  fillEl.className = 'seg-fill';
  if (pct >= 90) fillEl.classList.add('level-high');
  else if (pct >= 70) fillEl.classList.add('level-warn');
  pctEl.textContent = `${pct}%`;
  if (valEl) valEl.textContent = valText;
}

function renderTopHud(snap) {
  const agents = snap.agents || [];
  const activeAgents = agents.filter((a) =>
    ['thinking', 'coding', 'reading', 'terminal', 'subagents', 'waiting', 'typing'].includes(a.state)
  );
  const subCount = agents.reduce(
    (sum, a) => sum + (a.subagentDetails?.length || a.subagents?.length || 0),
    0
  );
  const shellCount = agents.filter(isShellAgent).length;
  const waitingCount = agents.filter((a) => a.state === 'waiting' || a.state === 'error').length;
  const projectRoomsCount = (snap.rooms || []).filter((r) => r.kind !== 'github-hub').length;

  els.statRooms.textContent = String(5 + projectRoomsCount);
  els.statAgents.textContent = String(agents.length);
  els.statActive.textContent = String(activeAgents.length);
  els.statSubagents.textContent = String(subCount);
  els.statShells.textContent = String(shellCount);
  els.statWaiting.textContent = String(waitingCount);
  els.kpiShellsWrap.classList.toggle('has-value', shellCount > 0);
  els.kpiWaitingWrap.classList.toggle('has-value', waitingCount > 0);

  const prog = snap.progression || {};
  els.xpPill.textContent = `Lv ${prog.level || 1}`;
  els.xpPill.title = `${formatNumber(prog.xp || 0)} XP · Próximo nível: ${formatNumber(prog.nextLevelXp || 120)} XP`;

  const budgets = snap.prefs?.budgets || {};
  const w5 = snap.analytics?.window5h || {};
  const w7 = snap.analytics?.window7d || {};
  const gem24h = snap.analytics?.geminiMsgs24h || 0;
  const cachePct = snap.analytics?.cacheSavingsPct || 0;

  updateSegMeter(
    els.meterAg5hFill,
    els.meterAg5hPct,
    els.meterAg5hVal,
    w5.totalTokens || 0,
    budgets.tokens5h ?? 6000000,
    formatCompactTokens(w5.totalTokens || 0)
  );
  updateSegMeter(
    els.meterAg7dFill,
    els.meterAg7dPct,
    els.meterAg7dVal,
    w7.totalTokens || 0,
    budgets.tokens7d ?? 80000000,
    formatCompactTokens(w7.totalTokens || 0)
  );
  if (els.meterAg5hReset) {
    const r5 = snap.analytics?.reset5hInMs || 0;
    els.meterAg5hReset.textContent = r5 > 0 ? formatCountdownShort(r5) : '';
  }
  if (els.meterAg7dReset) {
    const r7 = snap.analytics?.reset7dInMs || 0;
    els.meterAg7dReset.textContent = r7 > 0 ? formatCountdownShort(r7) : '';
  }
  if (els.meterAgBtn) {
    const burnRate =
      snap.analytics?.burnRatePerHour ?? Math.round((w5.totalTokens || 0) / 5);
    const burnSuffix = burnRate > 0 ? ` · 🔥 ~${formatCompactTokens(burnRate)} tok/h` : '';
    els.meterAgBtn.title = `Consumo 5h / 7d do Antigravity — clique para detalhes por modelo${burnSuffix}`;
  }
  updateSegMeter(
    els.meterGem24hFill,
    els.meterGem24hPct,
    els.meterGem24hVal,
    gem24h,
    budgets.geminiMsgs24h ?? 100,
    `${gem24h}t`
  );
  els.meterCacheFill.style.width = `${Math.min(100, cachePct)}%`;
  els.meterCachePct.textContent = `${cachePct}%`;
  els.meterGemTabs.textContent = `${snap.stats?.geminiWebCount || 0} abas`;
}

function renderLeftSidebar(snap, force = false) {
  const agents = snap.agents || [];
  const rooms = snap.rooms || [];
  const q = appState.searchQuery.trim().toLowerCase();
  const isChristmas = appState.officeTheme === 'christmas';

  const filteredAgents = agents.filter((a) => {
    if (appState.filter !== 'all' && a.source !== appState.filter) return false;
    if (!q) return true;
    const p = getAgentPersonality(a);
    const hay = `${p.displayName} ${a.title} ${a.room} ${a.model} ${a.currentTool || ''}`.toLowerCase();
    return hay.includes(q);
  });

  const sig = JSON.stringify([
    appState.demoMode,
    appState.filter,
    q,
    appState.officeTheme,
    appState.selectedAgentId,
    (snap.projectsAndRepos || []).length,
    rooms.map((r) => `${r.id}|${r.name}|${r.isCustom ? 1 : 0}|${(r.agentIds || []).join(',')}`),
    filteredAgents.map((a) => [
      a.id,
      a.personaName,
      a.title,
      a.roomId,
      a.state,
      a.sleeping,
      a.dreamLabel,
      a.currentTool,
      a.toolSummary,
      a.toolStartedAt,
      a.toolCount,
      socialEngine.getAgentSocialProfile(a, agents).currentActivity || '',
      a.subagentDetails?.map((s) => `${s.id}:${s.role}`).join(',') || '',
    ]),
  ]);

  if (!force && sig === appState.lastSidebarSig) return;
  appState.lastSidebarSig = sig;

  const byRoom = new Map();
  for (const r of rooms) {
    if (r.kind === 'github-hub') continue;
    byRoom.set(r.id, { room: r, agents: [] });
  }
  for (const a of filteredAgents) {
    if (!byRoom.has(a.roomId)) {
      byRoom.set(a.roomId, {
        room: { id: a.roomId, name: a.room || 'Geral', kind: a.source },
        agents: [],
      });
    }
    byRoom.get(a.roomId).agents.push(a);
  }

  els.sidebarSummary.textContent = appState.demoMode
    ? 'Demo v4'
    : `${filteredAgents.length} visíveis`;
  els.sidebarRepoCount.textContent = String((snap.projectsAndRepos || []).length);
  els.sidebarRooms.replaceChildren();

  let renderedCount = 0;
  for (const group of byRoom.values()) {
    if (q && group.agents.length === 0) continue;
    if (appState.filter !== 'all' && group.agents.length === 0) continue;
    if (group.agents.length === 0 && !group.room.isCustom) continue;
    renderedCount += 1;

    const card = el('div', 'room-group-card');

    const head = el('div', 'room-group-head');
    head.title = `Clique para centralizar câmera na sala ${group.room.name}`;
    head.addEventListener('click', () => {
      renderer.centerOnRoom?.(group.room.id);
    });

    const nameWrap = el('div', 'room-group-name');
    nameWrap.append(
      el('span', '', group.room.name),
      el('span', 'room-count-pill', group.agents.length)
    );

    const badges = el('div', 'room-badges');
    if (group.agents.some((a) => a.source === 'antigravity')) {
      badges.appendChild(el('span', 'micro-badge micro-ag', 'AG'));
    }
    if (group.agents.some((a) => a.source === 'claude-code')) {
      badges.appendChild(el('span', 'micro-badge micro-cc', 'CC'));
    }
    if (group.agents.some((a) => a.source === 'gemini-web')) {
      badges.appendChild(el('span', 'micro-badge micro-gem', 'G'));
    }
    if (group.room.kind !== 'github-hub') {
      const editBtn = el('button', 'room-edit-btn', '✎');
      editBtn.type = 'button';
      editBtn.title = `Editar ou personalizar sala ${group.room.name}`;
      editBtn.setAttribute('aria-label', `Personalizar sala ${group.room.name}`);
      editBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openRoomDialog(group.room);
      });
      badges.appendChild(editBtn);
    }

    head.append(nameWrap, badges);
    card.appendChild(head);

    const firstWithPath = group.agents.find((a) => a.workspacePath);
    if (firstWithPath) {
      const sub = document.createElement('div');
      sub.className = 'room-subpath';
      sub.textContent = firstWithPath.workspacePath;
      card.appendChild(sub);
    }

    const totalTools = group.agents.reduce((s, a) => s + (a.toolCount || 0), 0);
    const bar = document.createElement('div');
    bar.className = 'room-progress-bar';
    const fill = document.createElement('div');
    fill.className = 'room-progress-fill';
    fill.style.width = `${Math.min(100, Math.max(8, totalTools * 4))}%`;
    bar.appendChild(fill);
    card.appendChild(bar);

    const list = document.createElement('div');
    list.className = 'sidebar-agent-list';

    if (group.agents.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'muted-micro';
      empty.textContent = 'Sala vazia — pronta para receber agentes';
      list.appendChild(empty);
    }

    for (const agent of group.agents) {
      const personality = getAgentPersonality(agent);
      const socialProf = socialEngine.getAgentSocialProfile(agent, agents);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sidebar-agent-btn';
      if (agent.id === appState.selectedAgentId) btn.classList.add('is-selected');

      const miniCanvas = document.createElement('canvas');
      miniCanvas.width = 26;
      miniCanvas.height = 26;
      miniCanvas.className = 'mini-portrait';
      drawAvatarPortrait(miniCanvas, agent, isChristmas);

      const info = document.createElement('div');
      info.className = 'sb-agent-info';

      const top = document.createElement('div');
      top.className = 'sb-agent-top';

      const nWrap = document.createElement('div');
      nWrap.className = 'sb-agent-name-wrap';

      const nSpan = document.createElement('span');
      nSpan.className = 'sb-agent-name';
      nSpan.textContent = personality.displayName;

      const sTag = document.createElement('span');
      const isCC = agent.source === 'claude-code';
      const isGW = agent.source === 'gemini-web';
      sTag.className = `micro-badge ${isGW ? 'micro-gem' : isCC ? 'micro-cc' : 'micro-ag'}`;
      sTag.textContent = isGW ? 'G' : isCC ? 'CC' : 'AG';

      nWrap.append(nSpan, sTag);

      const roleWrap = document.createElement('span');
      roleWrap.className = 'sb-role-lbl';
      roleWrap.textContent = 'Principal';

      top.append(nWrap, roleWrap);

      const stLine = document.createElement('div');
      stLine.className = 'sb-status-line';
      if (agent.sleeping) {
        stLine.textContent = '😴 Dormindo (ocioso)';
      } else if (agent.state === 'dreaming') {
        stLine.textContent = `💭 ${agent.dreamLabel || 'Sonhando (memória)'}`;
      } else if (agent.state === 'waiting' || agent.state === 'error') {
        stLine.textContent = `✋ ${agent.toolSummary || STATE_LABELS_PT[agent.state]}`;
      } else if (isShellAgent(agent)) {
        stLine.textContent = `⏳ ${agent.toolSummary || agent.currentTool || 'Terminal'}`;
        if (agent.toolStartedAt) {
          const sep = document.createTextNode(' · ');
          const tm = document.createElement('span');
          tm.dataset.shellSince = String(agent.toolStartedAt);
          tm.textContent = formatDurationMMSS(Date.now() - agent.toolStartedAt);
          stLine.append(sep, tm);
        }
      } else if (['coding', 'reading', 'thinking', 'subagents', 'typing'].includes(agent.state)) {
        const icon =
          agent.state === 'coding' ? '✏️ ' : agent.state === 'reading' ? '📖 ' : agent.state === 'subagents' ? '👥 ' : '🧠 ';
        stLine.textContent = `${icon}${agent.toolSummary || agent.currentTool || STATE_LABELS_PT[agent.state]}`;
      } else if (socialProf.currentActivity) {
        stLine.textContent = `☕ ${socialProf.currentActivity}`;
      } else {
        stLine.textContent = STATE_LABELS_PT[agent.state] || agent.state;
      }

      info.append(top, stLine);

      const sq = document.createElement('span');
      sq.className = `state-sq st-${agent.sleeping ? 'sleeping' : agent.state}`;

      btn.append(miniCanvas, info, sq);
      btn.addEventListener('click', () => selectAgent(agent.id, { centerCamera: true }));
      list.appendChild(btn);

      const subs = agent.subagentDetails?.length
        ? agent.subagentDetails
        : (agent.subagents || []).map((id, idx) => ({ id, name: `Subagente ${idx + 1}`, role: 'Worker', state: 'working' }));

      if (subs.length > 0) {
        const subTree = document.createElement('div');
        subTree.className = 'subagent-tree';
        for (const sub of subs.slice(0, 4)) {
          const row = document.createElement('div');
          row.className = 'subagent-mini-row';
          const sn = document.createElement('span');
          sn.textContent = sub.name || 'Subagente';
          const sr = document.createElement('span');
          sr.className = 'subagent-role-tag';
          sr.textContent = sub.role || 'Worker';
          row.append(sn, sr);
          subTree.appendChild(row);
        }
        list.appendChild(subTree);
      }
    }

    card.appendChild(list);
    els.sidebarRooms.appendChild(card);
  }

  if (renderedCount === 0) {
    const empty = document.createElement('p');
    empty.className = 'muted-micro';
    empty.style.padding = '8px 4px';
    empty.textContent = q
      ? 'Nenhum agente encontrado para essa busca.'
      : 'Nenhum agente ativo ou recente neste filtro.';
    els.sidebarRooms.appendChild(empty);
  }
}

function renderFeed(snap, force = false) {
  const merged = [...appState.socialFeedItems, ...(snap.feed || [])]
    .sort((a, b) => (b.ts || 0) - (a.ts || 0))
    .slice(0, 32);

  const feedSig = JSON.stringify(
    merged.map((m) => `${m.ts}|${m.agentId || ''}|${m.state || ''}|${m.message || ''}`)
  );
  if (!force && feedSig === appState.lastFeedSig) return;
  appState.lastFeedSig = feedSig;

  els.feedCountPill.textContent = String(merged.length);
  els.activityFeed.replaceChildren();

  if (merged.length === 0) {
    const li = document.createElement('li');
    li.className = 'feed-row';
    li.textContent = 'Aguardando eventos do Antigravity, Gemini Web ou Vida Social…';
    els.activityFeed.appendChild(li);
    return;
  }

  const agentById = new Map((snap.agents || []).map((a) => [a.id, a]));
  for (const item of merged) {
    const li = document.createElement('li');
    li.className = 'feed-row';
    const agent = item.agentId ? agentById.get(item.agentId) : null;
    const whoText = agent
      ? getAgentDisplayName(agent)
      : item.label || (item.source === 'gemini-web' ? 'Gemini Web' : 'Escritório');

    const tsSpan = document.createElement('span');
    tsSpan.className = 'feed-ts';
    tsSpan.textContent = formatClock(item.ts);

    const whoSpan = document.createElement('span');
    whoSpan.className = 'feed-who';
    whoSpan.textContent = whoText;

    const roomSpan = document.createElement('span');
    roomSpan.className = 'feed-room';
    roomSpan.textContent = agent?.room || item.label || item.source || '';

    const msgSpan = document.createElement('span');
    msgSpan.className = 'feed-msg';
    msgSpan.textContent = item.message || item.state || '';

    li.append(tsSpan, whoSpan, roomSpan, msgSpan);
    if (agent) {
      li.addEventListener('click', () => selectAgent(agent.id, { centerCamera: true }));
    }
    els.activityFeed.appendChild(li);
  }
}

function populateRightDrawer(agentId, snap, resetCustomForm = true) {
  const agent = (snap.agents || []).find((a) => a.id === agentId);
  if (!agent) {
    closeRightDrawer();
    return;
  }

  const isGem = agent.source === 'gemini-web';
  const isClaude = agent.source === 'claude-code';
  const isChristmas = appState.officeTheme === 'christmas';
  const socialProf = socialEngine.getAgentSocialProfile(agent, snap.agents || []);
  const touchedFiles = Array.isArray(agent.touchedFiles) ? agent.touchedFiles : [];

  const drawerSig = JSON.stringify([
    agent.id,
    socialProf.personality.displayName,
    agent.room,
    agent.model,
    agent.state,
    agent.sleeping,
    agent.dreamLabel,
    agent.currentTool,
    agent.toolSummary,
    agent.toolStartedAt,
    agent.lastActivityAt,
    agent.lastUserInput,
    agent.inputTokens,
    agent.cacheTokens,
    agent.outputTokens,
    agent.toolCount,
    agent.recentTools?.length || 0,
    agent.recentTools?.[0]?.ts || 0,
    touchedFiles.join('|'),
    socialProf.coins,
    socialProf.wins,
    socialProf.losses,
    socialProf.ledger?.length || 0,
    socialProf.currentActivity || '',
    agent.subagentDetails?.length || 0,
    renderer.followAgentId === agent.id,
    isChristmas,
  ]);

  if (!resetCustomForm && drawerSig === appState.lastDrawerSig) {
    return;
  }
  appState.lastDrawerSig = drawerSig;

  drawAvatarPortrait(els.drawerPortrait, agent, isChristmas);
  els.drawerName.textContent = socialProf.personality.displayName;
  els.drawerRolePill.textContent = 'Agente principal';
  els.drawerSourceBadge.textContent = isGem ? 'Gemini Web' : isClaude ? 'Claude Code' : 'Antigravity';
  els.drawerSourceBadge.className = `source-tag ${isGem ? 'is-gem' : isClaude ? 'is-cc' : ''}`;
  els.drawerModel.textContent = agent.model || (isGem ? 'Gemini Web' : isClaude ? 'Claude Code' : '-');
  els.drawerRoom.textContent = agent.room || '-';
  els.drawerPrompt.textContent =
    agent.lastUserInput || agent.errorMessage || agent.title || 'Sem prompt registrado ainda.';

  els.drawerStateDot.style.background = getStateDotColor(agent);
  els.drawerStateText.textContent = getAgentStatusLabel(agent);
  els.drawerTimeText.dataset.relTs = String(agent.lastActivityAt || '');
  els.drawerTimeText.textContent = formatRelativeTime(agent.lastActivityAt);

  const isFollowing = renderer.followAgentId === agent.id;
  els.btnFollowAgent.setAttribute('aria-pressed', isFollowing ? 'true' : 'false');
  els.btnFollowAgent.classList.toggle('is-active', isFollowing);

  const canOpenLink = !appState.mcpApp || Boolean(appState.hostCaps?.openLinks);
  els.btnDrawerOpenUrl.hidden = !isGem || !agent.url || !canOpenLink;

  // Agora
  if (agent.state === 'dreaming') {
    els.drawerNowTool.textContent = `💭 ${agent.dreamLabel || 'Reconsolidando memórias e limpando logs antigos'}`;
    delete els.drawerNowAge.dataset.shellSince;
    els.drawerNowAge.textContent = '';
  } else if (agent.sleeping) {
    els.drawerNowTool.textContent = '😴 Cochilando (aguardando próximo comando)';
    delete els.drawerNowAge.dataset.shellSince;
    els.drawerNowAge.textContent = formatRelativeTime(agent.lastActivityAt);
  } else if (agent.currentTool) {
    els.drawerNowTool.textContent = `${agent.currentTool}${agent.toolSummary ? `: ${agent.toolSummary}` : ''}`;
    if (agent.toolStartedAt) {
      els.drawerNowAge.dataset.shellSince = String(agent.toolStartedAt);
      els.drawerNowAge.textContent = formatDurationMMSS(Date.now() - agent.toolStartedAt);
    } else {
      delete els.drawerNowAge.dataset.shellSince;
      els.drawerNowAge.textContent = '';
    }
  } else {
    els.drawerNowTool.textContent = socialProf.currentActivity || getAgentStatusLabel(agent);
    delete els.drawerNowAge.dataset.shellSince;
    els.drawerNowAge.textContent = '';
  }

  if (els.drawerFloorplanBlock && els.drawerFloorplanList) {
    if (touchedFiles.length > 0) {
      els.drawerFloorplanBlock.hidden = false;
      if (els.drawerFloorplanCount) els.drawerFloorplanCount.textContent = String(touchedFiles.length);
      els.drawerFloorplanList.replaceChildren();
      for (const fp of touchedFiles.slice(0, 12)) {
        const base = String(fp).split(/[/\\]/).pop() || fp;
        const chip = el('button', 'floorplan-chip', `📄 ${base}`);
        chip.type = 'button';
        chip.title = `${fp} (clique para copiar caminho)`;
        chip.addEventListener('click', () => {
          navigator.clipboard?.writeText(String(fp)).catch(() => {});
          chip.textContent = `✓ ${base}`;
          setTimeout(() => {
            chip.textContent = `📄 ${base}`;
          }, 1200);
        });
        els.drawerFloorplanList.appendChild(chip);
      }
    } else {
      els.drawerFloorplanBlock.hidden = true;
      els.drawerFloorplanList.replaceChildren();
    }
  }

  els.drawerTokensGrid.hidden = isGem;
  els.dlgTokIn.textContent = formatNumber(agent.inputTokens);
  els.dlgTokCache.textContent = formatNumber(agent.cacheTokens);
  els.dlgTokOut.textContent = formatNumber(agent.outputTokens);
  els.dlgToolCount.textContent = formatNumber(agent.toolCount);

  els.dlgToolsList.replaceChildren();
  for (const t of agent.recentTools || []) {
    const li = document.createElement('li');
    li.textContent = t.summary ? `${t.name} — ${t.summary}` : t.name;
    els.dlgToolsList.appendChild(li);
  }
  if (!agent.recentTools?.length) {
    const li = document.createElement('li');
    li.textContent = 'Nenhuma ferramenta recente registrada.';
    els.dlgToolsList.appendChild(li);
  }

  // Vida Social
  els.socialCoinsHeader.textContent = `🪙 ${socialProf.coins}`;
  els.socialCoinsBig.textContent = `${socialProf.coins} moedinhas`;
  const earnedWork = (socialProf.ledger || [])
    .filter((l) => l.delta > 0)
    .reduce((s, l) => s + l.delta, 0);
  els.socialCoinsSub.textContent = `+${earnedWork} ganhos no escritório`;
  els.socialRecord.textContent =
    socialProf.wins || socialProf.losses
      ? `${socialProf.wins}V · ${socialProf.losses}D`
      : 'Sem partidas ainda';

  if (socialProf.currentActivity) {
    els.socialActivityLine.hidden = false;
    els.socialActivityLine.textContent = `Agora: ${socialProf.currentActivity}`;
  } else {
    els.socialActivityLine.hidden = true;
  }

  els.socialTraitsList.replaceChildren();
  for (const tr of socialProf.personality.traits) {
    const chip = document.createElement('span');
    chip.className = 'trait-chip';
    chip.title = tr.desc;
    chip.style.borderColor = tr.color;
    chip.textContent = `${tr.icon} ${tr.label}`;
    els.socialTraitsList.appendChild(chip);
  }

  els.socialCatchphrase.textContent = `Bordão: "${socialProf.personality.catchphrase}"`;

  els.socialRelations.replaceChildren();
  if (socialProf.friends.length > 0) {
    const line = document.createElement('div');
    line.className = 'relation-line';
    const lbl = document.createElement('span');
    lbl.className = 'muted-micro';
    lbl.textContent = '🤝 Amigos';
    line.appendChild(lbl);
    for (const f of socialProf.friends) {
      const chip = document.createElement('span');
      chip.className = 'rel-chip';
      chip.textContent = f.name;
      line.appendChild(chip);
    }
    els.socialRelations.appendChild(line);
  }
  if (socialProf.rivals.length > 0) {
    const line = document.createElement('div');
    line.className = 'relation-line';
    const lbl = document.createElement('span');
    lbl.className = 'muted-micro';
    lbl.textContent = '⚔️ Rivalidades';
    line.appendChild(lbl);
    for (const r of socialProf.rivals) {
      const chip = document.createElement('span');
      chip.className = 'rel-chip';
      const sc = socialProf.rivalScores?.[r.name];
      chip.textContent = sc ? `${r.name} (${sc.wins}×${sc.losses})` : r.name;
      line.appendChild(chip);
    }
    els.socialRelations.appendChild(line);
  }

  els.socialLedgerList.replaceChildren();
  for (const entry of (socialProf.ledger || []).slice(0, 10)) {
    const li = document.createElement('li');
    const signSpan = document.createElement('span');
    signSpan.className = entry.delta >= 0 ? 'ledger-pos' : 'ledger-neg';
    signSpan.textContent = `${entry.delta >= 0 ? '+' : '−'}🪙${Math.abs(entry.delta)} `;
    const textSpan = document.createElement('span');
    textSpan.textContent = entry.reason || 'Movimentação';
    li.append(signSpan, textSpan);
    els.socialLedgerList.appendChild(li);
  }

  // Subagents
  const subs = agent.subagentDetails || [];
  els.drawerSubagentsSection.hidden = subs.length === 0;
  els.drawerSubagentsCount.textContent = String(subs.length);
  els.drawerSubagentsList.replaceChildren();
  for (const sub of subs) {
    const li = document.createElement('li');
    li.textContent = `${sub.name} · ${sub.role || 'Worker'}${sub.prompt ? ` — ${sub.prompt}` : ''}`;
    els.drawerSubagentsList.appendChild(li);
  }

  const canSendMessage =
    Boolean(appState.mcpApp) &&
    Boolean(appState.hostCaps?.message) &&
    !isGem &&
    !appState.demoMode;
  els.agentMessageForm.hidden = !canSendMessage;

  if (resetCustomForm) {
    els.agentMessageStatus.textContent = '';
    const ov = agent.customLook || {};
    els.avNickname.value = ov.nickname || '';
    els.avHairStyle.value = ov.hairStyle || '';
    els.avShirt.value = ov.shirt || '';
    els.avAccessory.value = ov.accessory || '';

    els.avRoom.replaceChildren();
    const autoOpt = document.createElement('option');
    autoOpt.value = '';
    autoOpt.textContent = 'Automático (por projeto)';
    els.avRoom.appendChild(autoOpt);
    for (const r of snap.rooms || []) {
      if (r.kind === 'github-hub') continue;
      const opt = document.createElement('option');
      opt.value = r.id;
      opt.textContent = r.name;
      els.avRoom.appendChild(opt);
    }
    els.avRoom.value = ov.roomId || '';
  }
}

function selectAgent(agentId, { centerCamera = true } = {}) {
  appState.selectedAgentId = agentId;
  renderer.setSelectedAgentId(agentId);
  if (centerCamera) renderer.centerOnAgent(agentId);
  els.rightDrawer.hidden = false;
  document.body.classList.add('drawer-open');
  populateRightDrawer(agentId, getEffectiveSnapshot(), true);
  renderLeftSidebar(getEffectiveSnapshot());
}

function closeRightDrawer() {
  appState.selectedAgentId = null;
  renderer.setSelectedAgentId(null);
  renderer.setFollowAgent(null);
  els.rightDrawer.hidden = true;
  document.body.classList.remove('drawer-open');
  if (appState.liveSnapshot || appState.demoMode) {
    renderLeftSidebar(getEffectiveSnapshot());
  }
}

function renderAttentionToast(snap) {
  const waitingAgent = (snap.agents || []).find((a) => {
    if (a.state !== 'waiting' && a.state !== 'error') return false;
    const key = `${a.id}:${a.toolStartedAt || a.lastActivityAt}`;
    return !appState.dismissedWaitingKeys.has(key);
  });

  if (!waitingAgent) {
    if (appState.pomoBreakToastUntil > Date.now()) {
      appState.currentToastAgentId = '__pomo_break__';
      appState.currentToastKey = '__pomo_break__';
      els.attentionToastText.textContent =
        '☕ Pausa 5m no escritório! Hora de tomar um café na Copa com os avatares.';
      els.btnToastRespond.textContent = 'Ver Copa';
      els.attentionToast.hidden = false;
      return;
    }
    els.attentionToast.hidden = true;
    appState.currentToastAgentId = null;
    appState.currentToastKey = null;
    return;
  }

  const key = `${waitingAgent.id}:${waitingAgent.toolStartedAt || waitingAgent.lastActivityAt}`;
  appState.currentToastAgentId = waitingAgent.id;
  appState.currentToastKey = key;
  const name = getAgentDisplayName(waitingAgent);
  const action =
    waitingAgent.toolSummary ||
    (waitingAgent.state === 'error' ? waitingAgent.errorMessage || 'erro na execução' : 'aprovar uma permissão');
  els.attentionToastText.textContent = `${name} precisa de você em ${waitingAgent.room}: ${action}`;
  els.btnToastRespond.textContent = 'Responder';
  els.attentionToast.hidden = false;
}

function buildDailyMarkdownLocal(snap) {
  const { analytics, progression, projectsAndRepos, agents, prefs } = snap;
  const todayStr = new Date().toLocaleDateString('pt-BR');
  const w24 = analytics.window24h;
  const w5 = analytics.window5h;
  const lines = [
    `# Resumo do Dia — Pixel Office (${todayStr})`,
    `- **Nível:** Lv ${progression.level} (${formatNumber(progression.xp)} XP)`,
    `- **Tempo ativo hoje:** ~${analytics.productivity.activeMinutesToday} min`,
    `- **Tokens 5h / 24h:** ${formatNumber(w5.totalTokens)} / ${formatNumber(w24.totalTokens)} (Cache: ${analytics.cacheSavingsPct}% · ~\$${w24.estimatedUsd.toFixed(4)})`,
    `- **Gemini Web (24h):** ${analytics.geminiMsgs24h} turnos`,
    '',
    `## Sessões (${agents.length})`,
    ...agents.map((a) => `- **${getAgentDisplayName(a)}** (${a.title} · ${a.room} · ${a.source})`),
    '',
    `## GitHub & Projetos (${projectsAndRepos.length})`,
    ...projectsAndRepos.map((r) => `- **${r.name}** (${r.githubSlug || r.kind}${r.branch ? ` · ${r.branch}` : ''})`),
  ];
  if ((prefs.kanban || []).length > 0) {
    lines.push('', '## Kanban');
    for (const k of prefs.kanban) {
      lines.push(`- [${k.status === 'done' ? 'x' : ' '}] (${k.status}) ${k.title}`);
    }
  }
  return lines.join('\n');
}

function getTodayIsoDate() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function buildObsidianMarkdownLocal(snap) {
  const { analytics, progression, projectsAndRepos, agents, prefs } = snap;
  const iso = getTodayIsoDate();
  const w24 = analytics.window24h || {};
  const w5 = analytics.window5h || {};
  const lines = [
    '---',
    `date: "${iso}"`,
    'tags:',
    '  - pixel-office',
    '  - daily',
    `level: ${progression.level || 1}`,
    `xp: ${progression.xp || 0}`,
    `tokens_24h: ${w24.totalTokens || 0}`,
    `cache_savings_pct: ${analytics.cacheSavingsPct || 0}`,
    '---',
    '',
    `# Pixel Office — Diário de Bordo (${iso})`,
    '',
    `- **Nível:** Lv ${progression.level || 1} (${formatNumber(progression.xp)} XP)`,
    `- **Burn Rate:** ~${formatCompactTokens(analytics.burnRatePerHour || Math.round((w5.totalTokens || 0) / 5))} tok/h`,
    `- **Tokens 5h / 24h:** ${formatNumber(w5.totalTokens)} / ${formatNumber(w24.totalTokens)} (Cache: ${analytics.cacheSavingsPct || 0}% · ~$${(w24.estimatedUsd || 0).toFixed(2)})`,
    '',
    `## Sessões & Salas (${(agents || []).length})`,
    ...(agents || []).map((a) => {
      const files = (a.touchedFiles || []).map((f) => `\`${String(f).split(/[/\\]/).pop()}\``).join(', ');
      return `- **${getAgentDisplayName(a)}** em [[${a.room || 'Escritório'}]] (${a.source} · \`${a.model || '-'}\`)${files ? ` — Floorplan: ${files}` : ''}`;
    }),
    '',
    `## Repositórios & Projetos (${(projectsAndRepos || []).length})`,
    ...(projectsAndRepos || []).map(
      (r) => `- [[${r.name}]] (${r.githubSlug || r.kind}${r.branch ? ` · \`${r.branch}\`` : ''}${r.dirtyCount ? ` · ${r.dirtyCount} mod.` : ' · LIMPO'})`
    ),
  ];
  if ((prefs?.kanban || []).length > 0) {
    lines.push('', '## Kanban');
    for (const k of prefs.kanban) {
      lines.push(`- [${k.status === 'done' ? 'x' : ' '}] [[${k.room || 'Geral'}]] — ${k.title} (${k.status})`);
    }
  }
  return lines.join('\n');
}

function buildEffectiveHtmlLocal(snap) {
  const { analytics, progression, projectsAndRepos, agents, prefs } = snap;
  const iso = getTodayIsoDate();
  const w24 = analytics.window24h || {};
  const w5 = analytics.window5h || {};
  const cats = analytics.productivity?.categoryCounts || {};
  const catEntries = [
    ['Coding', cats.coding || 0, '#57c1ff'],
    ['Reading', cats.reading || 0, '#00d992'],
    ['Terminal', cats.terminal || 0, '#a855f7'],
    ['Thinking', cats.thinking || 0, '#5e6ad2'],
    ['Subagents', cats.subagents || 0, '#fb923c'],
  ];
  const maxCat = Math.max(1, ...catEntries.map((c) => c[1]));
  const barsSvg = catEntries
    .map(([lbl, val, col], idx) => {
      const y = 16 + idx * 28;
      const w = Math.max(6, Math.round((val / maxCat) * 320));
      return `<g transform="translate(0,${y})"><text x="0" y="13" fill="#d0d6e0" font-size="12" font-family="sans-serif">${lbl}</text><rect x="85" y="2" width="${w}" height="14" rx="4" fill="${col}"/><text x="${93 + w}" y="13" fill="#f7f8f8" font-size="11" font-family="monospace">${val}</text></g>`;
    })
    .join('');
  const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"/><title>Pixel Office v4.1 · Relatório ${iso}</title><style>body{margin:0;padding:28px;background:#07080a;color:#f7f8f8;font-family:Inter,system-ui,sans-serif}h1{margin:0 0 6px;font-size:22px}h2{font-size:15px;color:#d0d6e0;margin:22px 0 10px}.sub{color:#8a8f98;font-size:13px;margin-bottom:20px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px}.card{background:#141516;border:1px solid rgba(255,255,255,0.12);border-radius:10px;padding:14px}.card span{color:#8a8f98;font-size:12px;display:block}.card strong{font-size:18px;margin-top:4px;display:block;color:#00d992}ul{list-style:none;padding:0;margin:0;display:grid;gap:8px}li{background:#141516;border:1px solid rgba(255,255,255,0.09);border-radius:8px;padding:10px 12px;font-size:13px}</style></head><body><h1>Pixel Office v4.1 — Relatório Interativo</h1><div class="sub">Gerado em ${iso} · Lv ${progression.level || 1} (${formatNumber(progression.xp)} XP)</div><div class="grid"><div class="card"><span>Tokens (5h / 24h)</span><strong>${formatCompactTokens(w5.totalTokens || 0)} / ${formatCompactTokens(w24.totalTokens || 0)}</strong></div><div class="card"><span>Economia de Cache</span><strong>${analytics.cacheSavingsPct || 0}%</strong></div><div class="card"><span>Burn Rate</span><strong>~${formatCompactTokens(analytics.burnRatePerHour || Math.round((w5.totalTokens || 0) / 5))} tok/h</strong></div><div class="card"><span>Custo Estimado 24h</span><strong>~$${(w24.estimatedUsd || 0).toFixed(2)}</strong></div></div><h2>Distribuição de Ferramentas (SVG)</h2><div class="card"><svg width="460" height="156" viewBox="0 0 460 156">${barsSvg}</svg></div><h2>Sessões (${(agents || []).length})</h2><ul>${(agents || []).map((a) => `<li><strong>${esc(getAgentDisplayName(a))}</strong> · ${esc(a.room)} (${esc(a.source)}) — ${esc(a.title)}</li>`).join('')}</ul><h2>Kanban (${(prefs?.kanban || []).length})</h2><ul>${(prefs?.kanban || []).map((k) => `<li>[${k.status === 'done' ? '✓' : '•'}] <strong>${esc(k.title)}</strong> (${esc(k.room || 'Geral')} · ${esc(k.status)})</li>`).join('')}</ul></body></html>`;
}

function downloadTextFile(filename, content, mimeType = 'text/plain;charset=utf-8') {
  try {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  } catch {
    // ignore download errors in restricted webviews
  }
}

function renderUsageTab(snap) {
  els.usageSummary.replaceChildren();
  const { analytics, prefs, alerts, progression } = snap;
  const budgets = prefs?.budgets || {};

  const makeBox = (title) => {
    const box = document.createElement('div');
    box.className = 'metric-box';
    const h3 = document.createElement('h3');
    h3.textContent = title;
    box.appendChild(h3);
    return box;
  };

  const budgetBox = makeBox('Limites & Metas Pessoais (Tokens / Turnos)');
  const r5Label = analytics.reset5hInMs > 0 ? ` · ${formatCountdownShort(analytics.reset5hInMs)}` : '';
  const r7Label = analytics.reset7dInMs > 0 ? ` · ${formatCountdownShort(analytics.reset7dInMs)}` : '';
  const rows = [
    [`Janela 5h${r5Label}`, analytics.window5h?.totalTokens || 0, budgets.tokens5h ?? 6000000],
    ['Hoje / 24h (tokens)', analytics.window24h?.totalTokens || 0, budgets.tokens24h ?? 15000000],
    [`Semanal 7d${r7Label}`, analytics.window7d?.totalTokens || 0, budgets.tokens7d ?? 80000000],
    ['Gemini Web (24h)', analytics.geminiMsgs24h || 0, budgets.geminiMsgs24h ?? 100],
  ];

  for (const [label, used, limit] of rows) {
    const unlimited = !limit || limit <= 0;
    const pct = unlimited ? 0 : Math.min(100, Math.round((used / limit) * 100));
    const row = document.createElement('div');
    row.className = 'budget-row';

    const head = document.createElement('div');
    head.className = 'budget-head';
    const lSpan = document.createElement('span');
    lSpan.textContent = label;
    const vSpan = document.createElement('span');
    vSpan.textContent = unlimited
      ? `${formatCompactTokens(used)} / Sem teto`
      : `${formatCompactTokens(used)} / ${formatCompactTokens(limit)} (${pct}%)`;
    head.append(lSpan, vSpan);

    const track = document.createElement('div');
    track.className = 'progress-track';
    const fill = document.createElement('div');
    fill.className = 'progress-fill';
    if (!unlimited) {
      if (pct >= 90) fill.classList.add('level-high');
      else if (pct >= 70) fill.classList.add('level-warn');
      fill.style.width = `${pct}%`;
    } else {
      fill.style.width = used > 0 ? '14%' : '0%';
    }
    track.appendChild(fill);

    row.append(head, track);
    budgetBox.appendChild(row);
  }

  const note = document.createElement('p');
  note.className = 'helper-note';
  note.textContent = `Economia de Cache (24h): ${analytics.cacheSavingsPct || 0}% · Estimativa 24h: ~\$${(analytics.window24h?.estimatedUsd || 0).toFixed(2)} USD`;
  budgetBox.appendChild(note);

  const burnBox = makeBox('🔥 Ritmo de Consumo (Burn Rate & Previsão)');
  const burnGrid = el('div', 'metric-grid');
  const burnRate =
    analytics.burnRatePerHour ?? Math.round((analytics.window5h?.totalTokens || 0) / 5);
  const ex5h = Number(analytics.estimatedExhaust5hMs || 0);
  const ex24h = Number(analytics.estimatedExhaust24hMs || 0);
  const burnKvs = [
    ['Ritmo Atual (tokens/hora)', `🔥 ~${formatCompactTokens(burnRate)} tok/h`],
    [
      'Previsão Teto 5h',
      ex5h > 0 && ex5h < 5 * 3600000
        ? `Atinge em ${formatCountdownShort(ex5h)}`
        : 'Ritmo seguro — dentro da cota',
    ],
    [
      'Previsão Teto 24h',
      ex24h > 0 && ex24h < 24 * 3600000
        ? `Atinge em ${formatCountdownShort(ex24h)}`
        : 'Ritmo seguro — dentro da cota',
    ],
    ['Custo Estimado (5h / 24h)', `~\$${(analytics.window5h?.estimatedUsd || 0).toFixed(2)} / ~\$${(analytics.window24h?.estimatedUsd || 0).toFixed(2)}`],
  ];
  for (const [k, v] of burnKvs) {
    const kv = el('div', 'metric-kv');
    kv.append(el('span', '', k), el('strong', '', v));
    burnGrid.appendChild(kv);
  }
  burnBox.appendChild(burnGrid);

  const modelBox = makeBox('Consumo por Modelo (24h / 7d)');
  const models = Array.isArray(analytics.byModel) ? analytics.byModel : [];
  if (models.length === 0) {
    const emptyModel = document.createElement('p');
    emptyModel.className = 'helper-note';
    emptyModel.textContent = 'Nenhum uso por modelo registrado nesta janela.';
    modelBox.appendChild(emptyModel);
  } else {
    const list = document.createElement('div');
    list.className = 'model-usage-list';
    const maxTok7d = Math.max(1, ...models.map((m) => m.totalTokens7d || m.totalTokens24h || 0));
    for (const m of models) {
      const mRow = document.createElement('div');
      mRow.className = 'model-row';

      const mHead = document.createElement('div');
      mHead.className = 'model-row-head';
      const mName = document.createElement('strong');
      mName.textContent = m.model || 'Desconhecido';
      const mStats = document.createElement('span');
      const usdTxt = m.estimatedUsd24h > 0 ? ` · ~\$${m.estimatedUsd24h.toFixed(2)}` : '';
      mStats.textContent = `${formatCompactTokens(m.totalTokens24h || 0)} 24h · ${formatCompactTokens(m.totalTokens7d || 0)} 7d${usdTxt}`;
      mHead.append(mName, mStats);

      const mTrack = document.createElement('div');
      mTrack.className = 'model-bar-track';
      const mFill = document.createElement('div');
      mFill.className = 'model-bar-fill';
      const wPct = Math.max(4, Math.round(((m.totalTokens7d || m.totalTokens24h || 0) / maxTok7d) * 100));
      mFill.style.width = `${wPct}%`;
      mTrack.appendChild(mFill);

      mRow.append(mHead, mTrack);
      list.appendChild(mRow);
    }
    modelBox.appendChild(list);
  }

  const prodBox = makeBox('Produtividade & XP');
  const grid = document.createElement('div');
  grid.className = 'metric-grid';
  const cats = analytics.productivity?.categoryCounts || {};
  const kvs = [
    ['Tempo Ativo Hoje', `~${analytics.productivity?.activeMinutesToday || 0} min`],
    ['Nível / XP', `Lv ${progression.level} (${formatNumber(progression.xp)} XP)`],
    ['Editando / Terminal', `${cats.coding || 0} / ${cats.terminal || 0}`],
    ['Lendo / Pensando', `${cats.reading || 0} / ${cats.thinking || 0}`],
  ];
  for (const [k, v] of kvs) {
    const kv = document.createElement('div');
    kv.className = 'metric-kv';
    const sp = document.createElement('span');
    sp.textContent = k;
    const st = document.createElement('strong');
    st.textContent = v;
    kv.append(sp, st);
    grid.appendChild(kv);
  }
  prodBox.appendChild(grid);

  const furnNote = document.createElement('p');
  furnNote.className = 'helper-note';
  furnNote.style.marginTop = '6px';
  furnNote.textContent = `Móveis desbloqueados: ${(progression.unlockedFurniture || []).join(', ')}`;
  prodBox.appendChild(furnNote);

  const alertsBox = makeBox(`Alertas Ativos (${alerts.length})`);
  if (alerts.length === 0) {
    const ok = document.createElement('p');
    ok.className = 'helper-note';
    ok.textContent = 'Nenhum alerta de consumo ou shell travado no momento.';
    alertsBox.appendChild(ok);
  } else {
    for (const al of alerts) {
      const p = document.createElement('p');
      p.className = 'helper-note';
      p.textContent = `• ${al.message}`;
      alertsBox.appendChild(p);
    }
  }

  const actionsRow = document.createElement('div');
  actionsRow.className = 'custom-actions';

  const btnReport = document.createElement('button');
  btnReport.type = 'button';
  btnReport.className = 'pill-btn pill-btn-accent';
  btnReport.textContent = 'Copiar Resumo do Dia (MD)';

  const reportMsg = document.createElement('span');
  reportMsg.className = 'helper-note';

  btnReport.addEventListener('click', async () => {
    let markdown = '';
    if (!appState.demoMode && !appState.mcpApp) {
      try {
        const res = await fetch(`${getBaseUrl()}/api/daily-report`);
        const data = await res.json();
        if (data?.markdown) markdown = data.markdown;
      } catch {
        // fallback
      }
    }
    if (!markdown) markdown = buildDailyMarkdownLocal(snap);
    try {
      await navigator.clipboard.writeText(markdown);
      reportMsg.textContent = 'Resumo copiado!';
    } catch {
      reportMsg.textContent = 'Falha ao acessar área de transferência.';
    }
  });

  const btnObsidian = el('button', 'pill-btn', '📥 Obsidian (.md)');
  btnObsidian.type = 'button';
  btnObsidian.title = 'Baixar e copiar diário em Markdown com YAML frontmatter e [[wikilinks]]';
  btnObsidian.addEventListener('click', async () => {
    let md = '';
    if (!appState.demoMode && !appState.mcpApp) {
      try {
        const res = await fetch(`${getBaseUrl()}/api/daily-report?format=obsidian`);
        const data = await res.json();
        if (data?.markdown) md = data.markdown;
      } catch {
        // fallback local
      }
    }
    if (!md) md = buildObsidianMarkdownLocal(snap);
    downloadTextFile(`Pixel-Office-${getTodayIsoDate()}.md`, md, 'text/markdown;charset=utf-8');
    try {
      await navigator.clipboard.writeText(md);
      reportMsg.textContent = 'Obsidian (.md) baixado e copiado!';
    } catch {
      reportMsg.textContent = 'Obsidian (.md) baixado!';
    }
  });

  const btnHtmlReport = el('button', 'pill-btn', '🌐 Relatório (.html)');
  btnHtmlReport.type = 'button';
  btnHtmlReport.title = 'Baixar relatório HTML interativo standalone com gráfico SVG';
  btnHtmlReport.addEventListener('click', async () => {
    let html = '';
    if (!appState.demoMode && !appState.mcpApp) {
      try {
        const res = await fetch(`${getBaseUrl()}/api/daily-report?format=html`);
        const textOrJson = await res.text();
        if (textOrJson.trim().startsWith('<')) {
          html = textOrJson;
        } else {
          const parsed = JSON.parse(textOrJson);
          if (parsed?.html) html = parsed.html;
        }
      } catch {
        // fallback local
      }
    }
    if (!html) html = buildEffectiveHtmlLocal(snap);
    downloadTextFile(`Pixel-Office-${getTodayIsoDate()}.html`, html, 'text/html;charset=utf-8');
    reportMsg.textContent = 'Relatório (.html) baixado!';
  });

  const btnSaveVault = el('button', 'pill-btn', '📂 Salvar no Cofre');
  btnSaveVault.type = 'button';
  btnSaveVault.title = 'Salvar nota diária diretamente na pasta do Cofre Obsidian configurado';
  btnSaveVault.addEventListener('click', async () => {
    if (!snap.prefs?.obsidianVaultPath && !appState.demoMode) {
      els.toolsDialog.close();
      openSettingsDialog();
      els.cfgObsidianVault?.focus();
      return;
    }
    if (appState.demoMode) {
      reportMsg.textContent = 'Demo: salvo em ~/ObsidianVault/Pixel-Office-' + getTodayIsoDate() + '.md!';
      playBeep('coin');
      return;
    }
    try {
      const res = await fetch(`${getBaseUrl()}/api/export/obsidian`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (data?.ok) {
        reportMsg.textContent = `Salvo no cofre: ${data.filePath}`;
        playBeep('coin');
      } else {
        reportMsg.textContent = data?.error || 'Configure a pasta do Cofre Obsidian em Configurações.';
      }
    } catch {
      reportMsg.textContent = 'Erro ao salvar no Cofre Obsidian.';
    }
  });

  const btnLimits = document.createElement('button');
  btnLimits.type = 'button';
  btnLimits.className = 'pill-btn';
  btnLimits.textContent = 'Editar Limites';
  btnLimits.addEventListener('click', () => {
    els.toolsDialog.close();
    openSettingsDialog();
  });

  actionsRow.append(btnReport, btnObsidian, btnHtmlReport, btnSaveVault, btnLimits, reportMsg);
  els.usageSummary.append(budgetBox, burnBox, modelBox, prodBox, alertsBox, actionsRow);
}

function renderReposTab(snap) {
  const repos = snap.projectsAndRepos || [];
  els.tabCountRepos.textContent = String(repos.length);
  els.reposList.replaceChildren();

  if (repos.length === 0) {
    const li = document.createElement('li');
    li.className = 'muted-micro';
    li.textContent = 'Nenhum repositório ou projeto separado encontrado.';
    els.reposList.appendChild(li);
    return;
  }

  for (const repo of repos) {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'repo-card-btn';

    const top = document.createElement('div');
    top.className = 'sb-agent-top';

    const name = document.createElement('strong');
    name.textContent = repo.name;

    const tag = document.createElement('span');
    tag.className = `micro-badge ${repo.kind === 'github' ? 'micro-gem' : 'micro-ag'}`;
    tag.textContent =
      repo.kind === 'github'
        ? 'GitHub'
        : repo.kind === 'git-local'
          ? 'Git'
          : 'Projeto';

    top.append(name, tag);

    const meta = document.createElement('div');
    meta.className = 'muted-micro';
    meta.style.marginTop = '4px';
    meta.textContent = repo.githubSlug || `${repo.branch || 'local'}${repo.dirtyCount ? ` · ${repo.dirtyCount} mod.` : ''}`;

    btn.append(top, meta);
    btn.addEventListener('click', () => openRepoInspector(repo));
    li.appendChild(btn);
    els.reposList.appendChild(li);
  }
}

function renderKanbanTab(snap) {
  const items = snap.prefs?.kanban || [];
  const cols = [
    { key: 'todo', title: 'A Fazer' },
    { key: 'doing', title: 'Fazendo' },
    { key: 'done', title: 'Feito' },
  ];

  els.kanbanBoard.replaceChildren();
  for (const col of cols) {
    const box = document.createElement('div');
    box.className = 'kanban-col';
    const h4 = document.createElement('h4');
    const colItems = items.filter((i) => i.status === col.key);
    h4.textContent = `${col.title} (${colItems.length})`;
    box.appendChild(h4);

    const list = document.createElement('div');
    list.className = 'kanban-list';

    if (colItems.length === 0) {
      const emp = document.createElement('div');
      emp.className = 'muted-micro';
      emp.textContent = 'Vazio';
      list.appendChild(emp);
    } else {
      for (const item of colItems) {
        const card = document.createElement('div');
        card.className = 'kanban-card';

        const title = document.createElement('div');
        title.textContent = item.title;

        const foot = document.createElement('div');
        foot.className = 'kanban-foot';

        const roomSpan = document.createElement('span');
        roomSpan.className = 'muted-micro';
        roomSpan.textContent = item.room || 'Geral';

        const btns = document.createElement('div');
        btns.style.display = 'flex';
        btns.style.gap = '4px';

        const nextStatus = col.key === 'todo' ? 'doing' : col.key === 'doing' ? 'done' : 'todo';
        const btnMove = document.createElement('button');
        btnMove.type = 'button';
        btnMove.className = 'icon-btn-sm';
        btnMove.title = `Mover para ${nextStatus}`;
        btnMove.textContent = col.key === 'done' ? '↺' : '→';
        btnMove.addEventListener('click', () => {
          void callMutation(
            'manage_office_kanban',
            { action: 'move', id: item.id, status: nextStatus },
            '/api/kanban',
            { action: 'move', id: item.id, status: nextStatus }
          );
        });

        const btnDel = document.createElement('button');
        btnDel.type = 'button';
        btnDel.className = 'icon-btn-sm';
        btnDel.title = 'Excluir tarefa';
        btnDel.textContent = '×';
        btnDel.addEventListener('click', () => {
          void callMutation(
            'manage_office_kanban',
            { action: 'delete', id: item.id },
            '/api/kanban',
            { action: 'delete', id: item.id }
          );
        });

        btns.append(btnMove, btnDel);
        foot.append(roomSpan, btns);
        card.append(title, foot);
        list.appendChild(card);
      }
    }

    box.appendChild(list);
    els.kanbanBoard.appendChild(box);
  }
}

function renderReplayTab(snap) {
  const timeline = snap.timeline || [];
  els.replaySlider.max = String(Math.max(0, timeline.length - 1));
  if (!appState.replayActive) {
    appState.replayIndex = Math.max(0, timeline.length - 1);
    els.replaySlider.value = String(appState.replayIndex);
  }

  els.btnReplayLive.hidden = !appState.replayActive;
  els.btnReplayToggle.textContent = appState.replayPlaying ? 'Pausar' : 'Reproduzir';

  if (timeline.length === 0) {
    els.replayStatus.textContent = 'Ainda não há eventos registrados nas últimas 24h.';
  } else {
    const curr = timeline[Math.min(appState.replayIndex, timeline.length - 1)];
    els.replayStatus.textContent = appState.replayActive
      ? `Replay (${appState.replayIndex + 1}/${timeline.length}) · ${formatClock(curr.ts)} — ${curr.agentTitle}: ${curr.summary}`
      : `${timeline.length} eventos disponíveis nas últimas 24h.`;
  }

  els.replayBanner.hidden = !appState.replayActive;
  if (appState.replayActive && timeline.length > 0) {
    const curr = timeline[Math.min(appState.replayIndex, timeline.length - 1)];
    els.replayBannerText.textContent = `Replay (${appState.replayIndex + 1}/${timeline.length}) · ${formatClock(curr.ts)}`;
  }

  if (els.replayMarkers) {
    els.replayMarkers.replaceChildren();
    const keyMarkers = [];
    timeline.forEach((ev, idx) => {
      const isFileEdit = /write_file|edit_file/i.test(ev.toolName || '');
      const isKeyState = ['waiting', 'error', 'subagents', 'done'].includes(ev.state);
      if (!isFileEdit && !isKeyState) return;
      const icon =
        ev.state === 'waiting' || ev.state === 'error'
          ? '✋'
          : isFileEdit
            ? '📝'
            : ev.state === 'subagents'
              ? '👥'
              : '✅';
      const kindClass =
        ev.state === 'waiting' || ev.state === 'error'
          ? 'mk-waiting'
          : isFileEdit
            ? 'mk-file'
            : ev.state === 'done'
              ? 'mk-done'
              : '';
      const shortTarget = (ev.summary || ev.toolName || ev.state || '').slice(0, 22);
      keyMarkers.push({
        idx,
        ev,
        icon,
        kindClass,
        label: `${icon} ${formatClock(ev.ts)} · ${ev.agentTitle || ev.room}: ${shortTarget}`,
      });
    });

    for (const mk of keyMarkers.slice(-10)) {
      const btn = el(
        'button',
        `replay-marker-pill ${mk.kindClass}${appState.replayActive && appState.replayIndex === mk.idx ? ' is-active' : ''}`,
        mk.label
      );
      btn.type = 'button';
      btn.title = `Pular para marco #${mk.idx + 1} (${formatClock(mk.ev.ts)})`;
      btn.addEventListener('click', () => {
        if (appState.replayTimer) {
          clearInterval(appState.replayTimer);
          appState.replayTimer = null;
          appState.replayPlaying = false;
        }
        appState.replayActive = true;
        appState.replayIndex = mk.idx;
        els.replaySlider.value = String(mk.idx);
        renderAll();
      });
      els.replayMarkers.appendChild(btn);
    }
  }

  els.replayEventsList.replaceChildren();
  const startIdx = Math.max(0, appState.replayIndex - 8);
  const visible = timeline
    .slice(startIdx, appState.replayIndex + 1)
    .map((ev, offset) => ({ ev, idx: startIdx + offset }))
    .reverse();
  for (const { ev, idx } of visible) {
    const li = document.createElement('li');
    li.className = 'replay-item';
    li.style.cursor = 'pointer';
    const isFileTool = /write_file|edit_file/i.test(ev.toolName || '');
    const fileBadge = isFileTool && ev.summary ? ` [📄 ${ev.summary}]` : '';
    li.textContent = `${formatClock(ev.ts)} · ${ev.agentTitle || ev.room} (${ev.state}) — ${ev.summary || ev.toolName || ''}${fileBadge}`;
    li.addEventListener('click', () => {
      appState.replayActive = true;
      appState.replayIndex = idx;
      els.replaySlider.value = String(idx);
      renderAll();
    });
    els.replayEventsList.appendChild(li);
  }
}

function renderAll() {
  const snap = getEffectiveSnapshot();
  const { stats, agents, alerts, rooms, prefs } = snap;

  if (alerts && alerts.length > 0 && prefs?.budgetAlertsEnabled !== false) {
    const alertText = alerts.map((a) => a.message).join('  |  ');
    if (appState.dismissedAlertSig === alertText) {
      els.alertBanner.hidden = true;
    } else {
      els.alertBanner.hidden = false;
      els.alertBanner.title = alertText;
      els.alertBannerText.textContent = alertText;
      els.alertBannerText.title = alertText;
    }
  } else {
    appState.dismissedAlertSig = '';
    els.alertBanner.hidden = true;
  }

  els.emptyState.hidden = (rooms || []).length > 0 || (agents || []).length > 0;

  els.geminiConnStatus.textContent =
    (stats.geminiWebCount || 0) > 0
      ? `${stats.geminiWebCount} aba(s) do Gemini Web conectada(s) agora!`
      : 'Nenhuma aba do Gemini Web conectada ainda.';
  if (els.extPathCode) els.extPathCode.textContent = getExtensionPath();

  renderer.setSnapshot(snap);
  renderTopHud(snap);
  renderLeftSidebar(snap);
  renderFeed(snap);
  renderAttentionToast(snap);

  if (els.toolsDialog.open) {
    const toolsSig = JSON.stringify([
      snap.analytics?.window5h?.totalTokens,
      snap.analytics?.window7d?.totalTokens,
      snap.analytics?.geminiMsgs24h,
      (snap.analytics?.byModel || []).length,
      snap.alerts?.length,
      (snap.projectsAndRepos || []).map((r) => `${r.id}:${r.dirtyCount}:${r.branch}`),
      (snap.prefs?.kanban || []).map((k) => `${k.id}:${k.status}:${k.updatedAt}`),
      (snap.timeline || []).length,
      appState.replayActive,
      appState.replayPlaying,
      appState.replayIndex,
    ]);
    if (toolsSig !== appState.lastToolsSig) {
      appState.lastToolsSig = toolsSig;
      renderUsageTab(snap);
      renderReposTab(snap);
      renderKanbanTab(snap);
      renderReplayTab(snap);
    }
  }

  if (appState.selectedAgentId && !els.rightDrawer.hidden) {
    populateRightDrawer(appState.selectedAgentId, snap, false);
  }
}

function handleIncomingSnapshot(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') return;
  if (!appState.demoMode && Array.isArray(snapshot.agents)) {
    for (const a of snapshot.agents) {
      const prev = appState.prevAgentStates.get(a.id);
      if (prev && prev !== a.state) {
        const who = getAgentDisplayName(a);
        if (a.state === 'waiting') {
          playBeep('waiting');
          fireDesktopNotification(
            `Atenção: ${who}`,
            `${a.room} está aguardando sua resposta/permissão.`,
            `wait-${a.id}`
          );
        } else if (a.state === 'error') {
          playBeep('error');
          fireDesktopNotification(
            `Erro: ${who}`,
            a.errorMessage || `${a.room} encontrou um erro.`,
            `err-${a.id}`
          );
        } else if (a.state === 'done') {
          playBeep('done');
          fireDesktopNotification(
            `Concluído: ${who}`,
            `${a.room} finalizou a tarefa.`,
            `done-${a.id}`
          );
        } else if (a.state === 'dreaming') {
          playBeep('dream');
        }
      }
      appState.prevAgentStates.set(a.id, a.state);
    }

    const newLevel = Number(snapshot.progression?.level || 1);
    if (appState.prevLevel > 0 && newLevel > appState.prevLevel) {
      playBeep('levelup');
    }
    appState.prevLevel = newLevel;

    for (const al of snapshot.alerts || []) {
      if (!appState.firedAlertIds.has(al.id)) {
        appState.firedAlertIds.add(al.id);
        fireDesktopNotification('Pixel Office · Alerta', al.message, al.id);
      }
    }
  }

  const serverTheme = snapshot.prefs?.officeTheme;
  if (serverTheme && serverTheme !== appState.lastServerTheme) {
    appState.lastServerTheme = serverTheme;
    applyOfficeTheme(serverTheme, false);
  }

  const serverSound = snapshot.prefs?.soundProfile;
  if (serverSound && serverSound !== appState.lastServerSoundProfile) {
    appState.lastServerSoundProfile = serverSound;
    applySoundProfile(serverSound, false);
  }

  appState.liveSnapshot = snapshot;
  renderAll();
}

function applyOfficeTheme(theme, persist = true) {
  if (!THEME_ORDER.includes(theme)) return;
  appState.officeTheme = theme;
  safeStorageSet('pixel-office-theme-v3', theme);
  if (els.themePill) els.themePill.textContent = THEME_LABELS[theme] || theme;
  renderer.setTheme(theme);
  if (appState.liveSnapshot || appState.demoMode) {
    renderAll();
  }
  if (persist && !appState.demoMode) {
    appState.lastServerTheme = theme;
    void callMutation(
      'update_office_prefs',
      { officeTheme: theme },
      '/api/prefs',
      { officeTheme: theme }
    );
  }
}

function openToolsDialog(tabKey = 'usage') {
  const snap = getEffectiveSnapshot();
  renderUsageTab(snap);
  renderReposTab(snap);
  renderKanbanTab(snap);
  renderReplayTab(snap);
  if (appState.selectTabFn) {
    const tabBtn = document.querySelector(`[role="tab"][data-tab="${tabKey}"]`);
    if (tabBtn) appState.selectTabFn(tabBtn, false);
  }
  if (!els.toolsDialog.open) els.toolsDialog.showModal();
}

function openRoomDialog(existingRoom = null) {
  appState.editingRoom = existingRoom;
  if (existingRoom) {
    els.roomDialogTitle.textContent = `Personalizar Sala: ${existingRoom.name}`;
    els.roomNameInput.value = existingRoom.name || '';
    els.roomKindInput.value =
      existingRoom.kind === 'gemini-web' ? 'gemini' : existingRoom.kind || 'dev';
    els.roomColorInput.value = existingRoom.accentColor || '#38bdf8';
    els.btnRoomSave.textContent = 'Salvar Sala';
    els.btnRoomReset.hidden = Boolean(existingRoom.isCustom);
    els.btnRoomDelete.hidden = !existingRoom.isCustom;
  } else {
    els.roomDialogTitle.textContent = 'Construir Nova Sala';
    els.roomNameInput.value = '';
    els.roomKindInput.value = 'dev';
    els.roomColorInput.value = '#38bdf8';
    els.btnRoomSave.textContent = 'Construir Sala';
    els.btnRoomReset.hidden = true;
    els.btnRoomDelete.hidden = true;
  }
  if (!els.roomDialog.open) els.roomDialog.showModal();
}

let lastLanQrUrl = '';

function updateLanUrlPreview(snap, lanEnabled, lanPin) {
  if (!els.cfgLanUrlPreview) return;
  if (!lanEnabled) {
    els.cfgLanUrlPreview.textContent = 'URL LAN (/mini): desativado (apenas 127.0.0.1)';
    lastLanQrUrl = '';
    if (els.cfgLanQrPanel) els.cfgLanQrPanel.hidden = true;
    return;
  }
  const baseLan = snap?.lanUrl || `${getBaseUrl()}/mini`;
  const cleanBase = baseLan.replace(/\?.*$/, '');
  const pin = String(lanPin || '4748').trim() || '4748';
  const fullUrl = `${cleanBase}?pin=${pin}`;
  els.cfgLanUrlPreview.textContent = `URL Mobile / LAN (/mini): ${fullUrl}`;

  if (els.cfgLanQrPanel) els.cfgLanQrPanel.hidden = false;
  if (els.cfgLanQrSvg && fullUrl !== lastLanQrUrl) {
    lastLanQrUrl = fullUrl;
    QRCode.toString(fullUrl, { margin: 1, width: 120, color: { dark: '#0b0c10', light: '#ffffff' } })
      .then((svg) => {
        if (els.cfgLanQrSvg && lastLanQrUrl === fullUrl) {
          els.cfgLanQrSvg.innerHTML = svg;
        }
      })
      .catch(() => {
        if (els.cfgLanQrSvg) {
          els.cfgLanQrSvg.textContent = 'QR indisponível';
        }
      });
  }
}

function openSettingsDialog() {
  const snap = getEffectiveSnapshot();
  const prefs = snap.prefs || {};
  const b = prefs.budgets || {};
  els.cfgTheme.value = prefs.officeTheme || appState.officeTheme || 'auto';
  els.cfgSocialEnabled.checked = prefs.socialEnabled !== false;
  if (els.cfgBudgetAlerts) els.cfgBudgetAlerts.checked = prefs.budgetAlertsEnabled !== false;
  if (els.cfgSoundProfile) els.cfgSoundProfile.value = prefs.soundProfile || getSoundProfile();
  els.cfgPetType.value = prefs.petType || 'cyberfox';
  if (els.cfgLanEnabled) els.cfgLanEnabled.checked = Boolean(prefs.lanEnabled);
  if (els.cfgLanPin) els.cfgLanPin.value = String(prefs.lanPin || '4748');
  if (els.cfgPushWebhook) els.cfgPushWebhook.value = String(prefs.pushWebhookUrl || '');
  if (els.cfgObsidianVault) els.cfgObsidianVault.value = String(prefs.obsidianVaultPath || '');
  updateLanUrlPreview(snap, Boolean(prefs.lanEnabled), prefs.lanPin || '4748');
  els.cfgTok5h.value = String(b.tokens5h ?? 6000000);
  els.cfgTok24h.value = String(b.tokens24h ?? 15000000);
  els.cfgTok7d.value = String(b.tokens7d ?? 80000000);
  els.cfgGem24h.value = String(b.geminiMsgs24h ?? 100);
  els.cfgLongSec.value = String(b.longTaskWarnSec ?? 180);
  if (!els.settingsDialog.open) els.settingsDialog.showModal();
}

function buildDemoDiffText(repo) {
  if (!repo.dirtyCount || repo.dirtyCount <= 0) {
    return 'Árvore de trabalho limpa (0 alterações pendentes).';
  }
  return [
    ` M src/ui/app.js`,
    ` M src/ui/office-canvas.js`,
    repo.dirtyCount > 2 ? ` M src/store.mjs` : null,
    '',
    ` ${repo.dirtyCount} file(s) changed, +${repo.dirtyCount * 24} insertions(+), -${repo.dirtyCount * 7} deletions(-)`,
  ]
    .filter((x) => x !== null)
    .join('\n');
}

function openRepoInspector(repo) {
  const isGh = repo.kind === 'github';
  els.repoDialogBadge.textContent = isGh ? 'GitHub' : repo.kind === 'git-local' ? 'Git' : 'Projeto';
  els.repoDialogBadge.className = `platform-badge ${isGh ? 'badge-gem' : ''}`;
  els.repoDialogTitle.textContent = repo.name || 'Repositório';
  els.repoDlgKind.textContent = isGh
    ? 'GitHub conectado'
    : repo.kind === 'git-local'
      ? 'Repositório Git local'
      : 'Projeto Antigravity';
  els.repoDlgBranch.textContent = repo.branch || '-';
  els.repoDlgDirty.textContent =
    repo.dirtyCount > 0 ? `${repo.dirtyCount} arquivo(s) pendente(s)` : 'Limpo';
  els.repoDlgSource.textContent = repo.sourceProjectName || '-';
  els.repoDlgPath.textContent = repo.path || '-';

  if (repo.lastCommitHash || repo.lastCommitMsg) {
    els.repoCommitBlock.hidden = false;
    els.repoDlgCommit.textContent = `${repo.lastCommitHash} — ${repo.lastCommitMsg}`;
  } else {
    els.repoCommitBlock.hidden = true;
  }

  if (els.repoDlgDifftour) {
    if (els.repoDlgDiffMeta) {
      els.repoDlgDiffMeta.textContent =
        repo.dirtyCount > 0 ? `IMPACTO · ${repo.dirtyCount} arq` : 'LIMPO';
    }
    if (appState.demoMode || !repo.path) {
      els.repoDlgDifftour.textContent = buildDemoDiffText(repo);
    } else {
      els.repoDlgDifftour.textContent = 'Carregando git status & diff --stat…';
      fetch(`${getBaseUrl()}/api/repo-diff?path=${encodeURIComponent(repo.path)}`)
        .then((r) => r.json())
        .then((data) => {
          if (!data?.ok) {
            els.repoDlgDifftour.textContent = buildDemoDiffText(repo);
            return;
          }
          const statusBlock = Array.isArray(data.statusLines)
            ? data.statusLines.join('\n')
            : String(data.statusLines || '').trim();
          const statBlock = String(data.diffStat || '').trim();
          const combined = [statusBlock, statBlock].filter(Boolean).join('\n\n');
          els.repoDlgDifftour.textContent =
            combined || 'Árvore de trabalho limpa (0 alterações pendentes).';
        })
        .catch(() => {
          els.repoDlgDifftour.textContent = buildDemoDiffText(repo);
        });
    }
  }

  appState.selectedRepoUrl = repo.githubUrl || '';
  els.repoGithubBlock.hidden = !repo.githubUrl;
  els.repoDlgSlug.textContent = repo.githubSlug || '';
  if (!els.repoDialog.open) els.repoDialog.showModal();
}

async function openExternalUrl(url) {
  if (!url) return;
  if (appState.mcpApp && appState.hostCaps?.openLinks) {
    try {
      await appState.mcpApp.openLink({ url });
      return;
    } catch {
      // Fallback
    }
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}

function triggerDailyStandup() {
  renderer.triggerStandup?.();
  playBeep('standup');
  appState.socialFeedItems.unshift({
    ts: Date.now(),
    source: 'antigravity',
    label: 'Lounge · Standup',
    state: 'subagents',
    message: '📣 Reunião Daily Standup iniciada no Lounge!',
  });
  if (appState.socialFeedItems.length > 35) appState.socialFeedItems.length = 35;
  renderAll();
}

function triggerDreamConsolidation(agentId = null) {
  if (appState.demoMode) {
    const snap = getEffectiveSnapshot();
    const until = Date.now() + 16000;
    const targets = agentId
      ? (snap.agents || []).filter((a) => a.id === agentId)
      : (snap.agents || []).filter((a) => !['thinking', 'coding', 'waiting'].includes(a.state));
    const list = targets.length > 0 ? targets : (snap.agents || []).slice(0, 2);
    for (const a of list) appState.demoDreamMap.set(a.id, until);
    playBeep('dream');
    appState.socialFeedItems.unshift({
      ts: Date.now(),
      source: 'antigravity',
      agentId: list[0]?.id,
      label: 'Memória',
      state: 'dreaming',
      message: '💭 Reconsolidando memórias e limpando caches antigos…',
    });
    renderAll();
    return;
  }

  playBeep('dream');
  const args = agentId ? { agentId } : {};
  void callMutation('consolidate_office_memory', args, '/api/consolidate', args);
}

function setupAccessibleTabs() {
  const tablist = document.querySelector('[role="tablist"]');
  const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
  const panels = Array.from(document.querySelectorAll('[role="tabpanel"]'));

  const selectTab = (targetTab, moveFocus = false) => {
    const key = targetTab.dataset.tab;
    for (const tab of tabs) {
      const active = tab === targetTab;
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
      tab.toggleAttribute('focusgroupstart', active);
    }
    for (const panel of panels) {
      const match = panel.id === `panel-${key}`;
      panel.hidden = match ? false : 'until-found';
      panel.tabIndex = match ? 0 : -1;
    }
    targetTab.scrollIntoView({ block: 'nearest', inline: 'nearest', container: 'nearest' });
    if (moveFocus) targetTab.focus();
  };

  appState.selectTabFn = selectTab;

  for (const tab of tabs) {
    tab.addEventListener('click', () => selectTab(tab, false));
  }

  for (const panel of panels) {
    panel.addEventListener('beforematch', () => {
      const id = panel.getAttribute('aria-labelledby');
      const ownerTab = tabs.find((t) => t.id === id);
      if (ownerTab) selectTab(ownerTab, false);
    });
  }

  if (tablist && !Object.hasOwn(HTMLElement.prototype, 'focusGroup')) {
    tablist.addEventListener('keydown', (e) => {
      const idx = tabs.indexOf(document.activeElement);
      if (idx === -1) return;
      let nextIdx = -1;
      if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = tabs.length - 1;
      if (nextIdx >= 0) {
        e.preventDefault();
        selectTab(tabs[nextIdx], true);
      }
    });
  }
}

function setupModalFallbacks() {
  const dialogs = [
    els.toolsDialog,
    els.roomDialog,
    els.settingsDialog,
    els.repoDialog,
    els.geminiHelpDialog,
    els.helpDialog,
    els.cmdDialog,
  ].filter(Boolean);
  for (const dialog of dialogs) {
    dialog.addEventListener('close', () => {
      dialog.returnValue = '';
      if (dialog === els.roomDialog) appState.editingRoom = null;
    });
  }

  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const outside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = outside(e, dialog);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && outside(e, dialog)) dialog.close();
      });
    }
  }
}

function setupControls() {
  const topHud = document.querySelector('.top-hud');
  const syncHudBottom = () => {
    if (!topHud) return;
    const rect = topHud.getBoundingClientRect();
    document.documentElement.style.setProperty(
      '--hud-bottom',
      `${Math.ceil(rect.bottom + 8)}px`
    );
  };
  syncHudBottom();
  if (topHud && typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(syncHudBottom).observe(topHud);
  }

  const savedTheme = safeStorageGet('pixel-office-theme-v3', 'auto');
  applyOfficeTheme(savedTheme, false);

  const savedSound = safeStorageGet('pixel-office-sound-v4', 'subtle');
  applySoundProfile(savedSound, false);

  const urlParams = new URLSearchParams(window.location.search);
  const initialMini =
    window.location.pathname === '/mini' ||
    window.location.pathname.endsWith('/mini') ||
    urlParams.get('mini') === '1';
  if (initialMini) {
    applyMiniMode(true);
  }

  els.btnMiniStandup?.addEventListener('click', triggerDailyStandup);
  els.btnMiniPomodoro?.addEventListener('click', cyclePomodoro);
  els.btnMiniDream?.addEventListener('click', () => triggerDreamConsolidation(null));
  els.btnMiniSound?.addEventListener('click', cycleSoundProfile);
  els.btnMiniFull?.addEventListener('click', () => {
    if (window.location.pathname.endsWith('/mini')) {
      window.location.href = '/';
      return;
    }
    applyMiniMode(false);
  });

  els.cfgLanEnabled?.addEventListener('change', () => {
    updateLanUrlPreview(getEffectiveSnapshot(), Boolean(els.cfgLanEnabled.checked), els.cfgLanPin?.value);
  });
  els.cfgLanPin?.addEventListener('input', () => {
    updateLanUrlPreview(getEffectiveSnapshot(), Boolean(els.cfgLanEnabled?.checked), els.cfgLanPin.value);
  });
  els.btnCopyLanUrl?.addEventListener('click', async () => {
    if (!lastLanQrUrl) return;
    try {
      await navigator.clipboard.writeText(lastLanQrUrl);
      const prev = els.btnCopyLanUrl.textContent;
      els.btnCopyLanUrl.textContent = 'Link copiado!';
      setTimeout(() => {
        if (els.btnCopyLanUrl) els.btnCopyLanUrl.textContent = prev || 'Copiar link /mini';
      }, 1800);
    } catch {
      // ignore clipboard errors
    }
  });
  els.cfgSoundProfile?.addEventListener('change', () => {
    applySoundProfile(els.cfgSoundProfile.value, true);
    if (els.cfgSoundProfile.value !== 'mute') playBeep('coin');
  });

  if (window.innerWidth < 880) {
    document.body.classList.add('sidebar-collapsed');
    els.btnToggleSidebar.setAttribute('aria-expanded', 'false');
  }

  const toggleSidebar = () => {
    const collapsed = document.body.classList.toggle('sidebar-collapsed');
    els.btnToggleSidebar.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
  };
  els.btnToggleSidebar.addEventListener('click', toggleSidebar);

  const toggleFeed = () => {
    const collapsed = els.bottomFeed.classList.toggle('is-collapsed');
    els.btnToggleFeed.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    els.btnToggleFeed.textContent = collapsed ? '⌃' : '⌄';
  };
  els.btnToggleFeed.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleFeed();
  });
  els.feedHeaderBar.addEventListener('click', toggleFeed);

  els.themePill.addEventListener('click', () => {
    const idx = THEME_ORDER.indexOf(appState.officeTheme);
    const next = THEME_ORDER[(idx + 1) % THEME_ORDER.length];
    applyOfficeTheme(next, true);
  });

  document.querySelectorAll('[data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.filter = btn.dataset.filter || 'all';
      document.querySelectorAll('[data-filter]').forEach((b) => {
        b.classList.toggle('is-active', b === btn);
      });
      renderer.setFilter(appState.filter);
      renderAll();
    });
  });

  els.searchInput.addEventListener('input', () => {
    appState.searchQuery = els.searchInput.value;
    renderLeftSidebar(getEffectiveSnapshot());
  });

  els.btnFit.addEventListener('click', () => renderer.fitToView());
  els.btnZoomOut.addEventListener('click', () => renderer.setZoom(appState.zoom - 0.15));
  els.btnZoomIn.addEventListener('click', () => renderer.setZoom(appState.zoom + 0.15));

  els.btnAddRoom.addEventListener('click', () => openRoomDialog(null));
  els.btnDream.addEventListener('click', () => triggerDreamConsolidation(null));
  els.btnPomodoro?.addEventListener('click', cyclePomodoro);
  els.btnStandup?.addEventListener('click', triggerDailyStandup);
  els.btnTools.addEventListener('click', () => openToolsDialog('usage'));
  els.meterAgBtn.addEventListener('click', () => openToolsDialog('usage'));
  els.meterGemBtn.addEventListener('click', () => openToolsDialog('usage'));
  els.btnOpenRepos.addEventListener('click', () => openToolsDialog('repos'));
  els.btnSettings.addEventListener('click', openSettingsDialog);
  els.btnHelp.addEventListener('click', () => {
    if (!els.helpDialog.open) els.helpDialog.showModal();
  });

  // v4.2 Manual tabs, Settings shortcut & quick action buttons
  const switchManualTab = (tabName) => {
    els.helpDialog?.querySelectorAll('.manual-tab-btn').forEach((btn) => {
      const active = btn.dataset.manualTab === tabName;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    els.helpDialog?.querySelectorAll('.manual-panel').forEach((panel) => {
      const active = panel.dataset.manualPanel === tabName;
      panel.hidden = !active;
      panel.classList.toggle('is-active', active);
    });
  };

  els.helpDialog?.querySelectorAll('.manual-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchManualTab(btn.dataset.manualTab));
  });

  document.getElementById('btn-open-manual-from-settings')?.addEventListener('click', () => {
    if (els.settingsDialog?.open) els.settingsDialog.close();
    switchManualTab('overview');
    if (!els.helpDialog.open) els.helpDialog.showModal();
  });

  els.helpDialog?.querySelectorAll('[data-manual-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.manualAction;
      if (els.helpDialog.open) els.helpDialog.close();
      if (action === 'open-settings') openSettingsDialog();
      else if (action === 'open-usage') openToolsDialog('usage');
      else if (action === 'open-gemini-help' && els.geminiHelpDialog && !els.geminiHelpDialog.open) {
        els.geminiHelpDialog.showModal();
      }
    });
  });

  els.alertBannerText?.addEventListener('click', () => openToolsDialog('usage'));
  els.btnDismissAlert?.addEventListener('click', (e) => {
    e.stopPropagation();
    appState.dismissedAlertSig = els.alertBannerText?.textContent || '';
    if (els.alertBanner) els.alertBanner.hidden = true;
  });

  els.btnCloseDrawer.addEventListener('click', closeRightDrawer);
  els.btnCenterAgent.addEventListener('click', () => {
    if (appState.selectedAgentId) renderer.centerOnAgent(appState.selectedAgentId);
  });
  els.btnFollowAgent.addEventListener('click', () => {
    if (!appState.selectedAgentId) return;
    const next = renderer.followAgentId === appState.selectedAgentId ? null : appState.selectedAgentId;
    renderer.setFollowAgent(next);
    els.btnFollowAgent.setAttribute('aria-pressed', next ? 'true' : 'false');
    els.btnFollowAgent.classList.toggle('is-active', Boolean(next));
  });
  els.btnDreamAgent.addEventListener('click', () => {
    if (appState.selectedAgentId) triggerDreamConsolidation(appState.selectedAgentId);
  });
  els.btnDrawerOpenUrl.addEventListener('click', () => {
    const a = (getEffectiveSnapshot().agents || []).find((x) => x.id === appState.selectedAgentId);
    if (a?.url) void openExternalUrl(a.url);
  });

  const openMiniPet = async () => {
    if (appState.mcpApp) {
      await openExternalUrl(`${appState.liveSnapshot?.bridgeUrl || BRIDGE_URL}/?minipet=1`);
      return;
    }
    await openMiniPetWindow({
      getState: () => getEffectiveSnapshot(),
      onFocusMain: () => renderAll(),
    });
  };

  const toggleNotifications = async () => {
    if (typeof Notification === 'undefined') {
      els.btnNotif.textContent = 'Notif: N/D';
      return;
    }
    if (!appState.notifEnabled) {
      let perm = Notification.permission;
      if (perm === 'default') perm = await Notification.requestPermission();
      if (perm === 'granted') {
        appState.notifEnabled = true;
        els.btnNotif.setAttribute('aria-pressed', 'true');
        els.btnNotif.textContent = 'Notificações Windows: On';
        fireDesktopNotification('Pixel Office', 'Notificações ativadas!', 'notif-on');
      } else {
        els.btnNotif.textContent = 'Notificações Windows: Bloqueadas';
      }
    } else {
      appState.notifEnabled = false;
      els.btnNotif.setAttribute('aria-pressed', 'false');
      els.btnNotif.textContent = 'Notificações Windows: Off';
    }
  };
  els.btnNotif.addEventListener('click', () => void toggleNotifications());

  els.btnSound?.addEventListener('click', cycleSoundProfile);

  const toggleDemo = () => {
    appState.demoMode = !appState.demoMode;
    els.btnDemo.setAttribute('aria-pressed', appState.demoMode ? 'true' : 'false');
    if (appState.demoMode) {
      renderer.hasFittedOnce = false;
      if (!appState.demoTimer) {
        appState.demoTimer = setInterval(() => {
          if (appState.demoMode) renderAll();
        }, 1000);
      }
    } else if (appState.demoTimer) {
      clearInterval(appState.demoTimer);
      appState.demoTimer = null;
      appState.demoDreamMap.clear();
    }
    renderAll();
  };
  els.btnDemo.addEventListener('click', toggleDemo);
  els.btnEmptyDemo.addEventListener('click', () => {
    if (!appState.demoMode) toggleDemo();
  });

  els.btnClearOffline.addEventListener('click', async () => {
    if (appState.demoMode) return;
    await callMutation('clear_offline_agents', {}, '/api/clear-offline', {});
  });

  const openGeminiGuide = () => {
    if (els.extPathCode) els.extPathCode.textContent = getExtensionPath();
    els.copyExtFeedback.textContent = '';
    if (!els.geminiHelpDialog.open) els.geminiHelpDialog.showModal();
  };
  els.btnEmptyGemini.addEventListener('click', openGeminiGuide);

  els.btnCopyExtPath.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(getExtensionPath());
      els.copyExtFeedback.textContent = 'Caminho copiado!';
    } catch {
      els.copyExtFeedback.textContent = 'Copie manualmente o caminho acima.';
    }
  });

  const buildCommandItems = () => {
    const snap = getEffectiveSnapshot();
    const items = [
      { id: 'room-new', title: '+ Construir / editar sala no campus', sub: 'Expandir escritório com nova sala', shortcut: '', run: () => openRoomDialog(null) },
      { id: 'tab-usage', title: 'Consumo, Modelos (5h / 7d) & Cache', sub: 'Abrir analytics detalhados por modelo', shortcut: '', run: () => openToolsDialog('usage') },
      { id: 'tab-repos', title: 'Repositórios GitHub & Projetos', sub: 'Status Git, branch e arquivos pendentes', shortcut: '', run: () => openToolsDialog('repos') },
      { id: 'tab-kanban', title: 'Quadro Kanban do escritório', sub: 'Tarefas A fazer / Fazendo / Concluído', shortcut: '', run: () => openToolsDialog('kanban') },
      { id: 'tab-replay', title: 'Replay Temporal (24h)', sub: 'Reproduzir atividade das últimas 24 horas', shortcut: '', run: () => openToolsDialog('replay') },
      { id: 'dream-now', title: 'Reconsolidar memórias agora (Sonhando)', sub: 'Compactar contexto e arquivar obsoletos', shortcut: '', run: () => triggerDreamConsolidation(null) },
      { id: 'daily-standup', title: '📣 Iniciar Reunião Daily Standup', sub: 'Reunir avatares em semicírculo no Lounge com resumo e +🪙5', shortcut: '', run: triggerDailyStandup },
      { id: 'pomodoro-cycle', title: 'Ciclar Timer Pomodoro (⏱️ Foco 25m / ☕ Pausa 5m)', sub: `Estado atual: ${appState.pomoMode === 'focus' ? 'Foco 25m' : appState.pomoMode === 'break' ? 'Pausa 5m' : 'Desligado'}`, shortcut: '', run: cyclePomodoro },
      { id: 'settings', title: 'Configurações, Limites reais & Mascote', sub: 'Presets de orçamento, alertas e tema', shortcut: '', run: openSettingsDialog },
      { id: 'minipet', title: 'Abrir Mini-Pet flutuante', sub: 'Janela compacta Always-on-Top / PiP', shortcut: '', run: () => void openMiniPet() },
      { id: 'gemini-ext', title: 'Conectar extensão Gemini Web', sub: 'Monitorar abas e turnos do Gemini', shortcut: '', run: openGeminiGuide },
      { id: 'toggle-demo', title: appState.demoMode ? 'Desativar Simulação / Demo v4' : 'Ativar Simulação / Demo v4', sub: 'Alternar entre escritório real e simulação', shortcut: '', run: toggleDemo },
      { id: 'cycle-theme', title: `Ciclar tema visual (${appState.officeTheme})`, sub: 'Auto / Dia / Noite / Cyber / Natal', shortcut: '', run: () => els.themePill?.click() },
      { id: 'toggle-sound', title: `Ciclar Perfil de Som 8-bit (${SOUND_LABELS[getSoundProfile()]})`, sub: 'Earshot: 🔔 Discreto → 🔊 Completo → 🔇 Mudo', shortcut: '', run: cycleSoundProfile },
      { id: 'toggle-mini', title: appState.miniMode ? 'Sair do Modo /mini (Painel Completo)' : 'Ativar Modo /mini (PhonyBox Touch Dashboard)', sub: 'Canvas tela cheia com barra touch rápida', shortcut: '', run: () => applyMiniMode(!appState.miniMode) },
      { id: 'toggle-notif', title: appState.notifEnabled ? 'Desativar Notificações Windows' : 'Ativar Notificações Windows', sub: 'Alertar quando um agente pedir você', shortcut: '', run: () => void toggleNotifications() },
      { id: 'fit-view', title: 'Enquadrar campus inteiro', sub: 'Centralizar mapa e ajustar zoom', shortcut: '0', run: () => renderer.fitToView() },
      { id: 'toggle-sidebar', title: 'Alternar barra lateral do Escritório', sub: 'Mostrar ou recolher lista de agentes', shortcut: '[', run: toggleSidebar },
      { id: 'toggle-feed', title: 'Alternar Feed de Atividade', sub: 'Expandir ou recolher log ao vivo', shortcut: 'O', run: toggleFeed },
      { id: 'refresh-now', title: 'Forçar atualização agora', sub: 'Sincronizar estado com o servidor local', shortcut: 'R', run: () => void appState.forceRefreshFn?.() },
    ];
    if (appState.hostCaps?.openLinks) {
      items.push({
        id: 'open-browser',
        title: 'Abrir Pixel Office em tela cheia no navegador',
        sub: appState.liveSnapshot?.bridgeUrl || BRIDGE_URL,
        shortcut: '',
        run: () => void openExternalUrl(appState.liveSnapshot?.bridgeUrl || BRIDGE_URL),
      });
    }
    if (!appState.demoMode) {
      items.push({
        id: 'clear-offline',
        title: 'Limpar avatares offline e concluídos',
        sub: 'Remover sessões antigas do painel',
        shortcut: '',
        run: () => void callMutation('clear_offline_agents', {}, '/api/clear-offline', {}),
      });
    }
    for (const r of snap.rooms || []) {
      items.push({
        id: `focus-room-${r.id}`,
        title: `Focar sala: ${r.name}`,
        sub: r.kind === 'github-hub' ? 'Centralizar câmera em GitHub & Projetos' : 'Centralizar câmera nesta sala do campus',
        shortcut: '',
        run: () => renderer.centerOnRoom?.(r.id),
      });
    }
    for (const cr of COMMON_FOCUS_ROOMS) {
      items.push({
        id: `focus-room-${cr.id}`,
        title: `Focar sala: ${cr.name}`,
        sub: cr.sub,
        shortcut: '',
        run: () => renderer.centerOnRoom?.(cr.id),
      });
    }
    const seenAgentIds = new Set();
    for (const a of snap.agents || []) {
      seenAgentIds.add(a.id);
      const filesTxt = (a.touchedFiles || [])
        .slice(0, 4)
        .map((f) => String(f).split(/[/\\]/).pop())
        .join(', ');
      items.push({
        id: `agent-${a.id}`,
        title: `Wake / Sessão: ${getAgentDisplayName(a)} (${a.title || a.room || 'Sessão'})`,
        sub: `${a.room || 'Escritório'} · ${a.source} · ${a.model || '-'} · ${getAgentStatusLabel(a)}${filesTxt ? ` · 📄 ${filesTxt}` : ''}`,
        shortcut: '',
        run: () => selectAgent(a.id, { centerCamera: true }),
      });
    }
    const recentTimeline = (snap.timeline || []).slice(-24).reverse();
    const seenTimelineKeys = new Set();
    for (let i = 0; i < recentTimeline.length; i += 1) {
      const ev = recentTimeline[i];
      const key = `${ev.agentId || ev.agentTitle}:${ev.toolName || ev.state}:${ev.summary || ''}`;
      if (seenTimelineKeys.has(key)) continue;
      seenTimelineKeys.add(key);
      items.push({
        id: `wake-ev-${i}-${ev.ts}`,
        title: `Wake Histórico: ${ev.agentTitle || ev.room || 'Sessão'} — ${ev.summary || ev.toolName || ev.state}`,
        sub: `${formatClock(ev.ts)} · Sala: ${ev.room || 'Escritório'} · ${ev.source || 'antigravity'}`,
        shortcut: '',
        run: () => {
          if (ev.agentId && seenAgentIds.has(ev.agentId)) {
            selectAgent(ev.agentId, { centerCamera: true });
          } else {
            openToolsDialog('replay');
          }
        },
      });
    }
    return items;
  };

  const renderCommandPalette = () => {
    if (!els.cmdList) return;
    const q = (els.cmdInput?.value || '').trim().toLowerCase();
    const all = buildCommandItems();
    const filtered = q
      ? all.filter((it) => `${it.title} ${it.sub}`.toLowerCase().includes(q))
      : all;
    appState.cmdItems = filtered;
    appState.cmdIndex = filtered.length > 0 ? Math.max(0, Math.min(appState.cmdIndex, filtered.length - 1)) : 0;

    els.cmdList.replaceChildren();
    if (filtered.length === 0) {
      const emptyLi = document.createElement('li');
      emptyLi.className = 'muted-micro';
      emptyLi.style.padding = '12px';
      emptyLi.textContent = 'Nenhum comando correspondente encontrado.';
      els.cmdList.appendChild(emptyLi);
      return;
    }
    filtered.forEach((item, idx) => {
      const li = document.createElement('li');
      li.className = `cmd-item${idx === appState.cmdIndex ? ' is-active' : ''}`;
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', idx === appState.cmdIndex ? 'true' : 'false');
      li.dataset.cmdIdx = String(idx);

      const main = document.createElement('div');
      main.className = 'cmd-item-main';
      const title = document.createElement('span');
      title.className = 'cmd-item-title';
      title.textContent = item.title;
      const sub = document.createElement('span');
      sub.className = 'cmd-item-sub';
      sub.textContent = item.sub;
      main.append(title, sub);
      li.appendChild(main);

      if (item.shortcut) {
        const kbd = document.createElement('kbd');
        kbd.textContent = item.shortcut;
        li.appendChild(kbd);
      }
      els.cmdList.appendChild(li);
    });
    const activeEl = els.cmdList.querySelector('.cmd-item.is-active');
    activeEl?.scrollIntoView({ block: 'nearest' });
  };

  const executeCommandAt = (idx) => {
    const item = appState.cmdItems[idx];
    if (!item) return;
    appState.lastCmdCloseAt = Date.now();
    els.cmdDialog?.close();
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    setTimeout(() => item.run?.(), 0);
  };

  const openCommandPalette = () => {
    if (!els.cmdDialog) return;
    if (Date.now() - appState.lastCmdCloseAt < 180) return;
    if (els.cmdDialog.open) {
      els.cmdDialog.close();
      return;
    }
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    if (els.cmdInput) els.cmdInput.value = '';
    appState.cmdIndex = 0;
    renderCommandPalette();
    els.cmdDialog.showModal();
    requestAnimationFrame(() => els.cmdInput?.focus());
  };

  els.btnCmdPalette?.addEventListener('click', openCommandPalette);
  els.cmdInput?.addEventListener('input', () => {
    appState.cmdIndex = 0;
    renderCommandPalette();
  });
  els.cmdInput?.addEventListener('keydown', (e) => {
    const total = appState.cmdItems.length;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (total > 0) {
        appState.cmdIndex = (appState.cmdIndex + 1) % total;
        renderCommandPalette();
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (total > 0) {
        appState.cmdIndex = (appState.cmdIndex - 1 + total) % total;
        renderCommandPalette();
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      executeCommandAt(appState.cmdIndex);
    }
  });
  els.cmdList?.addEventListener('click', (e) => {
    const li = e.target.closest('.cmd-item[data-cmd-idx]');
    if (!li) return;
    executeCommandAt(Number(li.dataset.cmdIdx));
  });
  els.btnOpenGithub.addEventListener('click', () => {
    if (appState.selectedRepoUrl) void openExternalUrl(appState.selectedRepoUrl);
  });

  els.btnToastRespond.addEventListener('click', () => {
    if (appState.currentToastAgentId === '__pomo_break__') {
      appState.pomoBreakToastUntil = 0;
      els.attentionToast.hidden = true;
      renderer.centerOnRoom?.('common:copa');
      return;
    }
    if (appState.currentToastAgentId) {
      selectAgent(appState.currentToastAgentId, { centerCamera: true });
    }
  });
  els.btnToastDismiss.addEventListener('click', () => {
    if (appState.currentToastKey === '__pomo_break__') {
      appState.pomoBreakToastUntil = 0;
      els.attentionToast.hidden = true;
      return;
    }
    if (appState.currentToastKey) {
      appState.dismissedWaitingKeys.add(appState.currentToastKey);
      els.attentionToast.hidden = true;
    }
  });

  // Repos refresh & add extra folder
  els.btnRefreshRepos.addEventListener('click', () => {
    void callMutation('refresh_repos', {}, '/api/repos/refresh', {});
  });

  els.addRepoForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const folder = els.inputRepoPath.value.trim();
    if (!folder) return;
    await callMutation(
      'update_office_prefs',
      { addRepoPath: folder },
      '/api/prefs',
      { addRepoPath: folder }
    );
    els.inputRepoPath.value = '';
  });

  // Kanban add
  els.kanbanAddForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = els.kanbanTitleInput.value.trim();
    const room = els.kanbanRoomInput.value.trim() || 'Geral';
    if (!title) return;
    await callMutation(
      'manage_office_kanban',
      { action: 'add', title, room, status: 'todo' },
      '/api/kanban',
      { action: 'create', title, room, status: 'todo' }
    );
    els.kanbanTitleInput.value = '';
  });

  // Replay controls
  const stopReplayTimer = () => {
    if (appState.replayTimer) {
      clearInterval(appState.replayTimer);
      appState.replayTimer = null;
    }
    appState.replayPlaying = false;
  };

  const exitReplay = () => {
    stopReplayTimer();
    appState.replayActive = false;
    renderAll();
  };

  els.btnReplayToggle.addEventListener('click', () => {
    const timeline = getEffectiveSnapshot().timeline || [];
    if (timeline.length === 0) return;
    if (appState.replayPlaying) {
      stopReplayTimer();
      renderAll();
      return;
    }
    if (!appState.replayActive || appState.replayIndex >= timeline.length - 1) {
      appState.replayActive = true;
      appState.replayIndex = 0;
    }
    appState.replayPlaying = true;
    const speed = Number(els.replaySpeed.value || 1);
    const intervalMs = Math.max(180, Math.round(900 / speed));
    appState.replayTimer = setInterval(() => {
      const len = (appState.demoMode ? createDemoSnapshot(1).timeline : appState.liveSnapshot?.timeline || []).length;
      if (appState.replayIndex >= len - 1) {
        stopReplayTimer();
      } else {
        appState.replayIndex += 1;
        els.replaySlider.value = String(appState.replayIndex);
      }
      renderAll();
    }, intervalMs);
    renderAll();
  });

  els.btnReplayLive.addEventListener('click', exitReplay);
  els.btnBannerReplayLive.addEventListener('click', exitReplay);

  els.replaySlider.addEventListener('input', () => {
    stopReplayTimer();
    appState.replayActive = true;
    appState.replayIndex = Number(els.replaySlider.value || 0);
    renderAll();
  });

  // Avatar customization form
  els.avatarCustomForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!appState.selectedAgentId) return;
    const ov = {
      nickname: els.avNickname.value.trim(),
      hairStyle: els.avHairStyle.value,
      shirt: els.avShirt.value,
      accessory: els.avAccessory.value,
      roomId: els.avRoom.value,
    };
    await callMutation(
      'update_office_prefs',
      { avatarOverrides: { [appState.selectedAgentId]: ov } },
      '/api/prefs',
      { avatarOverrides: { [appState.selectedAgentId]: ov } }
    );
  });

  els.btnAvReset.addEventListener('click', async () => {
    if (!appState.selectedAgentId) return;
    await callMutation(
      'update_office_prefs',
      { avatarOverrides: { [appState.selectedAgentId]: null } },
      '/api/prefs',
      { avatarOverrides: { [appState.selectedAgentId]: null } }
    );
    els.avNickname.value = '';
    els.avHairStyle.value = '';
    els.avShirt.value = '';
    els.avAccessory.value = '';
    els.avRoom.value = '';
  });

  // Room form
  els.roomForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = els.roomNameInput.value.trim();
    const kind = els.roomKindInput.value;
    const accentColor = els.roomColorInput.value;
    if (!name) return;

    if (appState.editingRoom) {
      await callMutation(
        'manage_office_room',
        { action: 'rename', id: appState.editingRoom.id, name, kind, accentColor },
        '/api/rooms',
        { action: 'rename', id: appState.editingRoom.id, name, kind, accentColor }
      );
    } else {
      await callMutation(
        'manage_office_room',
        { action: 'create', name, kind, accentColor },
        '/api/rooms',
        { action: 'create', name, kind, accentColor }
      );
    }
    els.roomDialog.close();
  });

  els.btnRoomReset.addEventListener('click', async () => {
    if (!appState.editingRoom) return;
    await callMutation(
      'manage_office_room',
      { action: 'reset', id: appState.editingRoom.id },
      '/api/rooms',
      { action: 'reset', id: appState.editingRoom.id }
    );
    els.roomDialog.close();
  });

  els.btnRoomDelete.addEventListener('click', async () => {
    if (!appState.editingRoom?.isCustom) return;
    await callMutation(
      'manage_office_room',
      { action: 'delete', id: appState.editingRoom.id },
      '/api/rooms',
      { action: 'delete', id: appState.editingRoom.id }
    );
    els.roomDialog.close();
  });

  const BUDGET_PRESETS = {
    real: { tok5h: 6000000, tok24h: 15000000, tok7d: 80000000, gem24h: 100 },
    pro: { tok5h: 5000000, tok24h: 12000000, tok7d: 60000000, gem24h: 100 },
    ultra: { tok5h: 15000000, tok24h: 40000000, tok7d: 200000000, gem24h: 250 },
    free: { tok5h: 0, tok24h: 0, tok7d: 0, gem24h: 0 },
  };
  document.querySelectorAll('[data-budget-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = BUDGET_PRESETS[btn.dataset.budgetPreset];
      if (!preset) return;
      els.cfgTok5h.value = String(preset.tok5h);
      els.cfgTok24h.value = String(preset.tok24h);
      els.cfgTok7d.value = String(preset.tok7d);
      els.cfgGem24h.value = String(preset.gem24h);
    });
  });

  // Settings form
  els.settingsForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const selectedTheme = els.cfgTheme.value || 'auto';
    applyOfficeTheme(selectedTheme, false);
    const selectedSound = els.cfgSoundProfile ? els.cfgSoundProfile.value : getSoundProfile();
    applySoundProfile(selectedSound, false);
    const parseNonNeg = (val, fallback) => {
      const n = Number(val);
      return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
    };
    const rawPin = String(els.cfgLanPin?.value || '4748').replace(/\D/g, '');
    const cleanPin = rawPin.length === 4 ? rawPin : '4748';
    appState.dismissedAlertSig = '';
    const patch = {
      officeTheme: selectedTheme,
      soundProfile: selectedSound,
      socialEnabled: Boolean(els.cfgSocialEnabled.checked),
      budgetAlertsEnabled: Boolean(els.cfgBudgetAlerts ? els.cfgBudgetAlerts.checked : true),
      petType: els.cfgPetType.value,
      lanEnabled: Boolean(els.cfgLanEnabled?.checked),
      lanPin: cleanPin,
      pushWebhookUrl: String(els.cfgPushWebhook?.value || '').trim(),
      obsidianVaultPath: String(els.cfgObsidianVault?.value || '').trim(),
      budgets: {
        tokens5h: parseNonNeg(els.cfgTok5h.value, 6000000),
        tokens24h: parseNonNeg(els.cfgTok24h.value, 15000000),
        tokens7d: parseNonNeg(els.cfgTok7d.value, 80000000),
        geminiMsgs24h: parseNonNeg(els.cfgGem24h.value, 100),
        longTaskWarnSec: Math.max(15, parseNonNeg(els.cfgLongSec.value, 180)),
      },
    };
    await callMutation('update_office_prefs', patch, '/api/prefs', patch);
    els.settingsDialog.close();
  });

  // Direct message in Antigravity MCP App
  els.agentMessageForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = els.agentMessageInput.value.trim();
    if (!msg || !appState.mcpApp) return;
    els.agentMessageStatus.textContent = 'Enviando mensagem…';
    try {
      await appState.mcpApp.sendMessage({
        role: 'user',
        content: [{ type: 'text', text: msg }],
      });
      els.agentMessageInput.value = '';
      els.agentMessageStatus.textContent = 'Mensagem enviada para a conversa!';
    } catch (err) {
      els.agentMessageStatus.textContent = `Não foi possível enviar: ${err.message}`;
    }
  });

  // Canvas hover & click hit-testing
  els.canvas.addEventListener('mousemove', (e) => {
    const rect = els.canvas.getBoundingClientRect();
    const hit = renderer.getHitAt(e.clientX - rect.left, e.clientY - rect.top);
    if (!hit) {
      els.tooltip.hidden = true;
      return;
    }

    if (hit.type === 'agent') {
      const a = hit.agent;
      const who = getAgentDisplayName(a);
      const stateLabel = getAgentStatusLabel(a);
      els.tooltip.textContent = `${who}\n${a.room} · ${stateLabel}${a.currentTool ? ` (${a.currentTool})` : ''}`;
    } else if (hit.type === 'repo') {
      const r = hit.repo;
      els.tooltip.textContent = `${r.name}\n${r.githubSlug || r.branch || 'Projeto'} · Clique para detalhes`;
    } else if (hit.type === 'room') {
      els.tooltip.textContent = `Sala: ${hit.room.name}\nClique para personalizar`;
    } else if (hit.type === 'pet') {
      els.tooltip.textContent = `Mascote (${hit.petType})\nClique para configurar`;
    }

    els.tooltip.hidden = false;
    const vpRect = els.viewport.getBoundingClientRect();
    const left = Math.min(vpRect.width - 250, Math.max(8, e.clientX - vpRect.left + 14));
    const top = Math.min(vpRect.height - 60, Math.max(8, e.clientY - vpRect.top + 14));
    els.tooltip.style.left = `${left}px`;
    els.tooltip.style.top = `${top}px`;
  });

  els.canvas.addEventListener('mouseleave', () => {
    els.tooltip.hidden = true;
  });

  els.canvas.addEventListener('click', (e) => {
    if (renderer.suppressNextClick) return;
    const rect = els.canvas.getBoundingClientRect();
    const hit = renderer.getHitAt(e.clientX - rect.left, e.clientY - rect.top);
    if (!hit) return;
    if (hit.type === 'agent') {
      selectAgent(hit.agent.id, { centerCamera: false });
    } else if (hit.type === 'repo') {
      openRepoInspector(hit.repo);
    } else if (hit.type === 'room' && hit.room.kind !== 'github-hub') {
      openRoomDialog(hit.room);
    } else if (hit.type === 'pet') {
      renderer.triggerPetHappy();
      openSettingsDialog();
    }
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openCommandPalette();
      return;
    }
    const tag = document.activeElement?.tagName;
    const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

    if (e.key === 'Escape') {
      if (!document.querySelector('dialog[open]') && !els.rightDrawer.hidden) {
        closeRightDrawer();
      }
      return;
    }
    if (isTyping || e.ctrlKey || e.metaKey || e.altKey) return;

    if (e.key === '/') {
      e.preventDefault();
      if (document.body.classList.contains('sidebar-collapsed')) toggleSidebar();
      els.searchInput.focus();
      els.searchInput.select();
    } else if (e.key === '[' || e.key === ']') {
      e.preventDefault();
      toggleSidebar();
    } else if (e.key.toLowerCase() === 'o') {
      e.preventDefault();
      toggleFeed();
    } else if (e.key === '0') {
      e.preventDefault();
      renderer.fitToView();
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      renderer.setZoom(appState.zoom + 0.15);
    } else if (e.key === '-') {
      e.preventDefault();
      renderer.setZoom(appState.zoom - 0.15);
    } else if (e.key.toLowerCase() === 'r') {
      e.preventDefault();
      void appState.forceRefreshFn?.();
    } else if (e.key.toLowerCase() === 'f') {
      e.preventDefault();
      if (appState.selectedAgentId) {
        els.btnFollowAgent.click();
      } else {
        const firstActive = (getEffectiveSnapshot().agents || [])[0];
        if (firstActive) {
          selectAgent(firstActive.id, { centerCamera: true });
          renderer.setFollowAgent(firstActive.id);
        }
      }
    } else if (e.key === '?') {
      e.preventDefault();
      if (!els.helpDialog.open) els.helpDialog.showModal();
    }
  });
}

async function startStandaloneSse() {
  appState.mode = 'sse';
  const base = getBaseUrl();

  const fetchStateOnce = async () => {
    try {
      const res = await fetch(`${base}/api/state`, { cache: 'no-store' });
      if (res.ok) {
        appState.lastSseAt = Date.now();
        handleIncomingSnapshot(await res.json());
        setConnPill('Ao Vivo', 'status-live');
      }
    } catch {
      // will retry via SSE or fallback tick
    }
  };

  await fetchStateOnce();

  const connectSse = () => {
    if (appState.sseSource) {
      try {
        appState.sseSource.close();
      } catch {
        // ignore
      }
    }
    const es = new EventSource(`${base}/api/events`);
    appState.sseSource = es;

    es.onopen = () => {
      appState.mode = 'sse';
      appState.lastSseAt = Date.now();
      setConnPill('Ao Vivo', 'status-live');
    };

    es.onmessage = (evt) => {
      try {
        const data = JSON.parse(evt.data);
        appState.lastSseAt = Date.now();
        setConnPill('Ao Vivo', 'status-live');
        handleIncomingSnapshot(data);
      } catch {
        // ignore parse error
      }
    };

    es.onerror = () => {
      appState.mode = 'reconnecting';
      setConnPill('Reconectando…', 'status-reconnecting');
    };
  };

  connectSse();

  appState.forceRefreshFn = async () => {
    await fetchStateOnce();
    if (!appState.sseSource || appState.sseSource.readyState === EventSource.CLOSED) {
      connectSse();
    }
  };

  if (appState.pollTimer) clearInterval(appState.pollTimer);
  appState.pollTimer = setInterval(() => {
    if (document.hidden || appState.demoMode || appState.replayActive) return;
    if (Date.now() - appState.lastSseAt > 5000) {
      void fetchStateOnce();
    }
  }, 5000);
}

async function initTransport() {
  const isEmbedded = window.self !== window.top;
  if (!isEmbedded) {
    await startStandaloneSse();
    if (new URLSearchParams(window.location.search).get('minipet') === '1') {
      els.alertBanner.hidden = false;
      els.alertBannerText.textContent =
        'Clique no botão "Pet" na barra superior para destacar o Mini-Pet flutuante sempre no topo!';
    }
    return;
  }

  const app = new App({ name: 'Pixel Office', version: '4.1.0' }, {});

  app.ontoolinput = (params) => {
    const args = params?.arguments;
    if (args?.filter && ['all', 'antigravity', 'claude-code', 'gemini-web'].includes(args.filter)) {
      appState.filter = args.filter;
      renderer.setFilter(args.filter);
      document.querySelectorAll('[data-filter]').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.filter === args.filter);
      });
    }
    if (args?.theme && THEME_ORDER.includes(args.theme)) {
      applyOfficeTheme(args.theme, false);
    }
  };

  app.ontoolresult = (result) => {
    if (result?.structuredContent) handleIncomingSnapshot(result.structuredContent);
  };

  app.onhostcontextchanged = (ctx) => {
    if (ctx?.theme) applyDocumentTheme(ctx.theme);
    if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
  };

  try {
    await Promise.race([
      app.connect(),
      new Promise((_, reject) => setTimeout(() => reject(new Error('MCP connect timeout')), 2500)),
    ]);
  } catch {
    await startStandaloneSse();
    return;
  }

  appState.mcpApp = app;
  appState.mode = 'mcp';
  appState.hostCaps = app.getHostCapabilities() || {};
  const ctx = app.getHostContext();
  if (ctx?.theme) applyDocumentTheme(ctx.theme);
  if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);

  setConnPill('Ao Vivo', 'status-live');

  const pollOnce = async (force = false) => {
    if (!force && (document.hidden || appState.demoMode || appState.replayActive)) {
      return;
    }
    if (appState.pollInFlight) return;
    if (!appState.hostCaps?.serverTools) return;
    appState.pollInFlight = true;
    try {
      const res = await Promise.race([
        app.callServerTool({
          name: 'get_office_state',
          arguments: {},
        }),
        new Promise((_, reject) => setTimeout(() => reject(new Error('MCP poll timeout')), 4000)),
      ]);
      if (res?.structuredContent) handleIncomingSnapshot(res.structuredContent);
      setConnPill('Ao Vivo', 'status-live');
    } catch {
      setConnPill('Reconectando…', 'status-reconnecting');
    } finally {
      appState.pollInFlight = false;
    }
  };

  appState.forceRefreshFn = () => pollOnce(true);
  void pollOnce(true);
  if (appState.pollTimer) clearInterval(appState.pollTimer);
  appState.pollTimer = setInterval(() => void pollOnce(false), 1200);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) void pollOnce(false);
  });
}

window.addEventListener('error', (ev) => {
  console.error('[pixel-office] runtime error:', ev?.error || ev?.message);
});

try {
  setupAccessibleTabs();
  setupModalFallbacks();
  setupControls();
  renderAll();
} catch (err) {
  console.error('[pixel-office] ui init error:', err);
}

appState.liveTickTimer = setInterval(updateLiveTimers, 1000);
void initTransport();
