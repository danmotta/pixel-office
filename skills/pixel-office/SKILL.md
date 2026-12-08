---
name: pixel-office
description: >-
  Abre e consulta o escritório virtual em pixel art (Pixel Office v4.2) para
  monitorar sessões do Antigravity, Claude Code, abas do Gemini Web
  (gemini.google.com), repositórios GitHub/Projetos, consumo real 5h/24h/7d com
  burn-rate e previsão de cota, Vida Social e Sala de Descanso, Dormindo vs.
  Sonhando (reconsolidação de memória), PWA mobile leve /mini com QR Code e PIN
  na LAN (hot-rebind ao vivo), Pomodoro/Standup, áudio 8-bit/webhooks, relatórios
  Obsidian/HTML, Kanban e Replay. Use quando o usuário pedir para abrir o Pixel Office, ver o status
  visual dos agentes, consolidar memórias, gerenciar o Kanban, gerar relatório
  do dia ou conectar o Gemini Web / Claude Code.
---

# Pixel Office v4.2

O **Pixel Office v4.2** exibe um campus completo em pixel art **Top-Down 3/4** a 60 FPS com HUD flutuante em 1 linha, ícones SVG, vidro fosco leve, Paleta de Comandos (`Ctrl+K`) e **PWA mobile leve `/mini`** (~20–60 KiB) pareável por **QR Code LAN** nas Configurações:
- **Campus & Salas:** Recepção, Copa, **Sala de Descanso** (camas/almofadas zen para agentes ociosos), Banheiros, Lounge (TV, pingue-pongue e fliperamas), corredor central, salas dinâmicas do **Antigravity** e **Claude Code** (`~/.claude/projects` + `POST /api/external-event` com linhas animadas de `/swarm` e painel de arquivos tocados), estúdio **Gemini Web** (`gemini.google.com`) e hub **GitHub & Projetos** (torres GitCity + badges de risco Farol + Difftour);
- **Limites Reais, Burn-Rate & Previsão:** calibrado por padrão em `6M/5h · 15M/24h · 80M/7d · 100t Gemini Web` (presets `Meu ritmo`, `AI Pro`, `Ultra` e `Sem teto`), countdown de reset, taxa de queima (burn-rate), previsão de cota e quebra por modelo LLM;
- **Dormindo vs. Sonhando:** `Dormindo` indica avatares ociosos (`Zzz`); `Sonhando` (`💭`) representa a reconsolidação de memórias e limpeza de registros antigos (botão **Sonhar** ou `consolidate_office_memory`);
- **Vida Social & Produtividade:** nomes brasileiros determinísticos, 14 traços de personalidade, autonomia social para agentes `idle`/`done`, economia de *moedinhas*, timer **Pomodoro** (`#btn-pomodoro`), **Daily Standup** (`#btn-standup`), partículas (faíscas/confete), áudio procedural 8-bit (*Earshot*: `mute` / `subtle` / `full`) e webhooks (*ntfy*/Discord);
- **Relatórios & Busca (`Ctrl+K`):** busca rápida de sessões, Replay 24h com marcadores de salto, Kanban integrado, exportação de relatório diário em **Obsidian** (`.md` com frontmatter/wikilinks e salvamento opcional no vault) e **HTML** interativo standalone (`GET /api/daily-report?format=obsidian|html`);
- **Manual de Instruções Integrado:** acessível pelo botão `?` (ou tecla `?`) na barra superior (5 abas interativas com botões de ação direta), pelo botão `📖 Manual de Instruções` nas Configurações, pelo guia rápido recolhível no `/mini` e pelo documento completo `MANUAL.md`.

## Ferramentas disponíveis

- `open_pixel_office`: Abre a interface interativa do Pixel Office diretamente no painel lateral ou barra lateral do Antigravity e retorna o snapshot completo.
- `manage_office_kanban`: Lista, adiciona (`add`), move (`move` entre `todo`, `doing` e `done`) ou remove (`delete`) cartões de tarefas no quadro Kanban do escritório (suporta busca por `id` ou substring de `title`).
- `consolidate_office_memory`: Dispara o ciclo **Sonhando** (reconsolidação de memórias e limpeza de sessões/eventos antigos) para todos os agentes ou um `agentId` específico.
- `get_office_summary`: Retorna um resumo em texto das sessões ativas (Antigravity, Claude Code e Gemini Web), consumo de tokens, alertas e repositórios.
- `get_daily_report`: Gera o relatório completo do dia em Markdown (consumo, economia de cache, sessões, GitHub/Projetos e Kanban).

## Onde o usuário pode visualizar

1. **Dentro do Antigravity:** Pelo botão `+` no painel lateral ou pela barra lateral esquerda em **Pixel Office**, ou chamando `open_pixel_office`.
2. **No navegador (Desktop):** Em `http://127.0.0.1:4748` (com suporte a **Mini-Pet** flutuante sempre no topo e notificações nativas do Windows).
3. **No celular / tablet (PWA leve Touch & LAN):** Em `http://127.0.0.1:4748/mini` ou escaneando o **QR Code** nas Configurações quando o Acesso LAN estiver ativado (com hot-rebind instantâneo, PIN de 4 dígitos e instalação na tela inicial via `manifest.webmanifest`).
4. **Conectar o Gemini Web (`gemini.google.com`):**
   - Abra `chrome://extensions` (Chrome) ou `edge://extensions` (Edge).
   - Ative **Modo do desenvolvedor** e clique em **Carregar sem compactação**.
   - Selecione `~/.gemini/config/plugins/pixel-office/chrome-extension` (no Windows: `%USERPROFILE%\.gemini\config\plugins\pixel-office\chrome-extension`).

## Desenvolvimento & Verificação

Ao modificar código, sprites ou layout do plugin em `~/.gemini/config/plugins/pixel-office`:
1. Se atualizar sprites Top-Down 3/4, reempacote o atlas com `powershell -ExecutionPolicy Bypass -File scripts/pack-topdown-atlas.ps1`.
2. Compile o bundle com `npm.cmd run build`.
3. Execute a suíte de verificação com `node scripts/verify-ui.mjs` (valida sintaxe, paridade de chaves do atlas, limites `< 2 MiB` de `dist/office-app.html` e `< 150 KiB` de `dist/mini-app.html`, e smoke tests dos endpoints HTTP).
