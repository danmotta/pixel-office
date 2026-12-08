// Pixel Office Mini PWA v4.2 (lightweight mobile touch client)

(function stripPinFromUrl() {
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.has('pin')) {
      url.searchParams.delete('pin');
      const clean = `${url.pathname}${url.search}${url.hash}`;
      window.history.replaceState({}, '', clean || '/mini');
    }
  } catch {
    // ignore history errors
  }
})();

const state = {
  snapshot: null,
  activeTab: 'agents',
  sourceFilter: 'all',
  eventSource: null,
  toastTimer: null,
};

const els = {
  connBadge: document.getElementById('mini-conn-badge'),
  activePill: document.getElementById('mini-active-pill'),
  alertsBox: document.getElementById('mini-alerts-box'),
  agentsList: document.getElementById('mini-agents-list'),
  usageKpis: document.getElementById('mini-usage-kpis'),
  usageBars: document.getElementById('mini-usage-bars'),
  burnLine: document.getElementById('mini-burn-line'),
  modelsList: document.getElementById('mini-models-list'),
  kanbanForm: document.getElementById('mini-kanban-form'),
  kanbanInput: document.getElementById('mini-kanban-input'),
  kanbanBoard: document.getElementById('mini-kanban-board'),
  reposCount: document.getElementById('mini-repos-count'),
  reposList: document.getElementById('mini-repos-list'),
  toast: document.getElementById('mini-toast'),
  actDream: document.getElementById('act-dream'),
  actClearOffline: document.getElementById('act-clear-offline'),
  actRefreshRepos: document.getElementById('act-refresh-repos'),
};

const STATE_LABELS = {
  coding: 'Codando',
  reading: 'Lendo',
  terminal: 'Terminal',
  thinking: 'Pensando',
  subagent: 'Subagente',
  waiting: 'Aguardando',
  done: 'Concluído',
  idle: 'Ocioso',
  dreaming: 'Sonhando',
  error: 'Erro',
  offline: 'Offline',
};

const SOURCE_LABELS = {
  antigravity: 'AG',
  'claude-code': 'CC',
  'gemini-web': 'Gem',
};

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtTokens(n) {
  const v = Number(n || 0);
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(2)}M`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(1)}k`;
  return String(Math.round(v));
}

function fmtAgo(ts) {
  if (!ts) return '';
  const sec = Math.max(0, Math.floor((Date.now() - Number(ts)) / 1000));
  if (sec < 60) return `${sec}s`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m`;
  const hr = Math.floor(min / 60);
  return `${hr}h`;
}

function showToast(msg) {
  if (!els.toast) return;
  els.toast.textContent = msg;
  els.toast.hidden = false;
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => {
    els.toast.hidden = true;
  }, 2600);
}

function setConnectionStatus(status) {
  if (!els.connBadge) return;
  els.connBadge.className = `conn-badge is-${status}`;
  els.connBadge.textContent =
    status === 'live' ? 'Ao vivo' : status === 'offline' ? 'Reconectando...' : 'Conectando...';
}

function switchTab(tabName) {
  state.activeTab = tabName;
  document.querySelectorAll('.mini-tab').forEach((sec) => {
    const active = sec.dataset.panel === tabName;
    sec.hidden = !active;
    sec.classList.toggle('is-active', active);
  });
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.tab === tabName);
  });
  renderAll();
}

function renderAgents(snap) {
  const agents = Array.isArray(snap.agents) ? snap.agents : [];
  const filtered = agents.filter((a) => {
    if (state.sourceFilter === 'all') return true;
    return a.source === state.sourceFilter;
  });

  const alerts = Array.isArray(snap.alerts) ? snap.alerts : [];
  if (alerts.length > 0) {
    els.alertsBox.hidden = false;
    els.alertsBox.innerHTML = alerts.map((al) => `<div>⚠️ ${esc(al.message || al)}</div>`).join('');
  } else {
    els.alertsBox.hidden = true;
  }

  if (filtered.length === 0) {
    els.agentsList.innerHTML = '<p class="empty-msg">Nenhum agente nesta categoria.</p>';
    return;
  }

  els.agentsList.innerHTML = filtered
    .map((a) => {
      const st = a.state || 'idle';
      const label = a.sleeping && st === 'idle' ? 'Dormindo 💤' : STATE_LABELS[st] || st;
      const src = SOURCE_LABELS[a.source] || a.source || 'AG';
      const name = a.personaName ? `${a.personaName} · ${a.title || a.room || ''}` : a.title || a.id;
      const detail = a.dreamLabel || a.currentTool || a.lastUserInput || '';
      return `
        <article class="agent-card">
          <div class="agent-top">
            <span class="agent-name">${esc(name)}</span>
            <span class="state-pill st-${esc(st)}">${esc(label)}</span>
          </div>
          <div class="agent-meta">
            <span>${esc(src)}</span>
            <span>${esc(a.room || 'Escritório')}</span>
            ${a.model ? `<span>${esc(a.model)}</span>` : ''}
            ${a.lastActivityAt ? `<span>há ${fmtAgo(a.lastActivityAt)}</span>` : ''}
          </div>
          ${detail ? `<div class="agent-task">${esc(detail)}</div>` : ''}
        </article>
      `;
    })
    .join('');
}

function renderUsage(snap) {
  const an = snap.analytics || {};
  const w5 = an.window5h || {};
  const w24 = an.window24h || {};
  const w7 = an.window7d || {};
  const budgets = snap.prefs?.budgets || {};

  els.usageKpis.innerHTML = `
    <div class="kpi-box"><div class="kpi-label">Tokens 24h</div><div class="kpi-val">${fmtTokens(w24.totalTokens)}</div></div>
    <div class="kpi-box"><div class="kpi-label">Cache salvo</div><div class="kpi-val">${Number(an.cacheSavingsPct || 0)}%</div></div>
    <div class="kpi-box"><div class="kpi-label">Burn-rate</div><div class="kpi-val">${fmtTokens(an.burnRatePerHour)}/h</div></div>
    <div class="kpi-box"><div class="kpi-label">Tools 24h</div><div class="kpi-val">${Number(w24.toolCalls || 0)}</div></div>
  `;

  const bars = [
    { label: 'Janela 5h', val: Number(w5.totalTokens || 0), cap: Number(budgets.tokens5h || 6_000_000) },
    { label: 'Hoje 24h', val: Number(w24.totalTokens || 0), cap: Number(budgets.tokens24h || 15_000_000) },
    { label: 'Semanal 7d', val: Number(w7.totalTokens || 0), cap: Number(budgets.tokens7d || 80_000_000) },
  ];

  els.usageBars.innerHTML = bars
    .map((b) => {
      const pct = b.cap > 0 ? Math.min(100, Math.round((b.val / b.cap) * 100)) : 0;
      const cls = pct >= 90 ? 'is-danger' : pct >= 75 ? 'is-warn' : '';
      return `
        <div class="bar-row">
          <div class="bar-head"><span>${esc(b.label)}</span><span>${fmtTokens(b.val)} / ${fmtTokens(b.cap)} (${pct}%)</span></div>
          <div class="bar-track"><div class="bar-fill ${cls}" style="width:${pct}%"></div></div>
        </div>
      `;
    })
    .join('');

  const ex5h = Number(an.estimatedExhaust5hMs || 0);
  els.burnLine.textContent =
    ex5h > 0
      ? `Previsão 5h no ritmo atual: ~${(ex5h / 3600000).toFixed(1)}h restantes.`
      : 'Sem previsão de estouro de cota no ritmo atual.';

  const models = Array.isArray(an.byModel) ? an.byModel : [];
  els.modelsList.innerHTML =
    models.length === 0
      ? '<p class="empty-msg">Nenhum modelo com uso registrado.</p>'
      : models
          .map(
            (m) => `
          <div class="model-row">
            <span>${esc(m.model)}</span>
            <strong>${fmtTokens(m.totalTokens7d)} <small style="color:var(--muted)">(${fmtTokens(m.totalTokens24h)} 24h)</small></strong>
          </div>`
          )
          .join('');
}

function renderKanban(snap) {
  const items = Array.isArray(snap.kanban) ? snap.kanban : [];
  if (items.length === 0) {
    els.kanbanBoard.innerHTML = '<p class="empty-msg">Nenhuma tarefa no Kanban ainda.</p>';
    return;
  }

  const cols = [
    { key: 'todo', label: 'A Fazer', next: 'doing', nextLabel: 'Iniciar' },
    { key: 'doing', label: 'Fazendo', next: 'done', nextLabel: 'Concluir' },
    { key: 'done', label: 'Feito', next: 'todo', nextLabel: 'Reabrir' },
  ];

  els.kanbanBoard.innerHTML = cols
    .map((col) => {
      const list = items.filter((it) => (it.column || 'todo') === col.key);
      if (list.length === 0) return '';
      return `
        <div class="kanban-col-title">${col.label} (${list.length})</div>
        ${list
          .map(
            (it) => `
          <div class="kanban-card">
            <div class="kanban-card-row">
              <span class="kanban-card-title">${esc(it.title)}</span>
              <div class="kanban-actions">
                <button type="button" class="mini-btn-sm" data-k-move="${esc(it.id)}" data-k-next="${col.next}">${col.nextLabel}</button>
                <button type="button" class="mini-btn-sm is-danger" data-k-del="${esc(it.id)}" aria-label="Remover">✕</button>
              </div>
            </div>
          </div>`
          )
          .join('')}
      `;
    })
    .join('');
}

function renderActions(snap) {
  const repos = Array.isArray(snap.projectsAndRepos) ? snap.projectsAndRepos : [];
  els.reposCount.textContent = String(repos.length);
  els.reposList.innerHTML =
    repos.length === 0
      ? '<p class="empty-msg">Nenhum repositório detectado.</p>'
      : repos
          .slice(0, 12)
          .map(
            (r) => `
          <div class="repo-row">
            <span>${esc(r.name)} ${r.branch ? `<small style="color:var(--muted)">(${esc(r.branch)})</small>` : ''}</span>
            <span class="meta-pill">${r.dirtyCount > 0 ? `${r.dirtyCount} mod` : r.kind}</span>
          </div>`
          )
          .join('');
}

function renderAll() {
  const snap = state.snapshot;
  if (!snap) return;
  const active = Number(snap.stats?.active || 0);
  const total = Number(snap.stats?.total || 0);
  els.activePill.textContent = `${active}/${total} ativos`;

  if (state.activeTab === 'agents') renderAgents(snap);
  if (state.activeTab === 'usage') renderUsage(snap);
  if (state.activeTab === 'kanban') renderKanban(snap);
  if (state.activeTab === 'actions') renderActions(snap);
}

async function postJson(url, body = {}) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (data && data.snapshot) {
    state.snapshot = data.snapshot;
    renderAll();
  }
  return data;
}

async function fetchInitialState() {
  try {
    const res = await fetch('/api/state', { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    state.snapshot = await res.json();
    renderAll();
  } catch {
    setConnectionStatus('offline');
  }
}

function connectSse() {
  if (state.eventSource) {
    try {
      state.eventSource.close();
    } catch {
      // ignore
    }
  }
  const es = new EventSource('/api/events');
  state.eventSource = es;
  es.onopen = () => setConnectionStatus('live');
  es.onmessage = (ev) => {
    try {
      state.snapshot = JSON.parse(ev.data);
      setConnectionStatus('live');
      renderAll();
    } catch {
      // ignore malformed frame
    }
  };
  es.onerror = () => {
    setConnectionStatus('offline');
  };
}

// Navigation & interactions
document.querySelectorAll('.nav-btn').forEach((btn) => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

document.querySelectorAll('.filter-chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    state.sourceFilter = chip.dataset.source;
    document.querySelectorAll('.filter-chip').forEach((c) => c.classList.toggle('is-active', c === chip));
    renderAll();
  });
});

els.kanbanForm?.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const title = (els.kanbanInput?.value || '').trim();
  if (!title) return;
  try {
    await postJson('/api/kanban', { action: 'add', title, column: 'todo' });
    els.kanbanInput.value = '';
    showToast('Tarefa adicionada!');
  } catch {
    showToast('Erro ao adicionar tarefa.');
  }
});

els.kanbanBoard?.addEventListener('click', async (ev) => {
  const moveBtn = ev.target.closest('[data-k-move]');
  if (moveBtn) {
    await postJson('/api/kanban', {
      action: 'move',
      id: moveBtn.dataset.kMove,
      column: moveBtn.dataset.kNext,
    });
    showToast('Tarefa atualizada!');
    return;
  }
  const delBtn = ev.target.closest('[data-k-del]');
  if (delBtn) {
    await postJson('/api/kanban', { action: 'delete', id: delBtn.dataset.kDel });
    showToast('Tarefa removida.');
  }
});

els.actDream?.addEventListener('click', async () => {
  await postJson('/api/consolidate', {});
  showToast('Ciclo Sonhando iniciado! 💭');
});

els.actClearOffline?.addEventListener('click', async () => {
  await postJson('/api/clear-offline', {});
  showToast('Sessões offline limpas.');
});

els.actRefreshRepos?.addEventListener('click', async () => {
  showToast('Atualizando repositórios...');
  await postJson('/api/repos/refresh', {});
  showToast('Repositórios atualizados!');
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    fetchInitialState();
    connectSse();
  }
});

fetchInitialState();
connectSse();
