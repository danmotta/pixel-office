# Manual de Instruções — Pixel Office v4.2

> Este manual também está disponível diretamente dentro do app pelo botão **`?`** (ou tecla `?`), dentro de **Configurações → Manual de Instruções** e em versão resumida no PWA mobile **`/mini`**.

---

## 1. Para que serve o Pixel Office?

O **Pixel Office** é um painel visual em pixel art **Top-Down 3/4 (60 FPS)** que transforma suas sessões de IA (**Antigravity**, **Claude Code** e **Gemini Web**) e seus repositórios locais em um escritório vivo. Ele permite acompanhar em tempo real:
- Quem está trabalhando em cada projeto e qual ferramenta está usando;
- Quem precisa da sua aprovação ou resposta (**Atenção** `✋`);
- Consumo de tokens em janelas de `5h`, `24h` e `7d`, economia de cache e previsão de cota (*burn-rate*);
- Status dos seus repositórios Git/GitHub, tarefas do Kanban e histórico das últimas 24h.

### Mapa das Salas
- **Salas Dinâmicas de Projeto:** criadas automaticamente para cada workspace aberto no Antigravity ou Claude Code.
- **Estúdio Gemini Web (`✦`):** exibe suas abas abertas em `gemini.google.com` via extensão Chrome/Edge.
- **GitHub & Projetos:** hub com torres de repositórios, branch, arquivos modificados e **Difftour** (`git status` / `git diff --stat` assíncrono).
- **Sala de Descanso, Copa, Lounge, Banheiros e Recepção:** áreas comuns onde agentes ociosos tiram cochilo (`Zzz`), jogam pingue-pongue/fliperama e interagem entre turnos.

### Estados dos Avatares
- **Codando / Lendo / Terminal / Pensando:** avatar ativo na mesa executando tarefas.
- **Atenção (`✋`):** aguardando sua aprovação ou resposta.
- **Dormindo (`😴`):** sessão ociosa há bastante tempo; o avatar descansa até chegar nova tarefa.
- **Sonhando (`💭`):** reconsolidação de memórias e limpeza de registros antigos (acionado manualmente no botão **Sonhar** ou automaticamente).

---

## 2. Como Operar no Dia a Dia

1. **Navegar pelo mapa:** arraste com o mouse, dê zoom com a rodinha (ou `+` / `-`) e pressione `0` para enquadrar o campus inteiro.
2. **Inspecionar agentes:** clique em qualquer avatar no mapa ou na barra lateral para abrir o Inspetor com histórico, **arquivos tocados (Floorplan)** e botão **Seguir (`F`)**.
3. **Filtrar origens:** alterne entre `Todos`, `AG` (Antigravity), `CC` (Claude Code) e `Gem` (Gemini Web).
4. **Barra superior (HUD):**
   - **Sonhar (`💭`):** dispara limpeza de memória/logs antigos;
   - **Consumo (`📊`):** abre cotas, quebra por modelo, Kanban, Replay 24h e Relatórios;
   - **Pomodoro & Standup:** timer de foco e resumo instantâneo do dia;
   - **Paleta `Ctrl+K`:** acesso rápido a salas, agentes, temas e ações;
   - **Som (`🔊`) & Configurações (`⚙️`):** perfil de áudio 8-bit (`Mudo`, `Sutil`, `Completo`), temas (`Auto`, `Dia`, `Noite`, `Cyber`, `Natal`), mascote e integrações.

---

## 3. Integrações (Passo a Passo)

### 📱 Celular / Tablet — PWA Leve `/mini` + QR Code LAN
1. Abra **Configurações** e marque **Permitir acesso na rede local (LAN + PIN)** (a porta `4748` é reaberta ao vivo em `0.0.0.0`, sem reiniciar).
2. Escolha um **PIN de 4 dígitos** (padrão `4748`). Um **QR Code** aparece automaticamente na tela.
3. No celular conectado ao mesmo Wi-Fi, aponte a câmera para o QR Code: o PWA leve `/mini` (~24 KB) abre já autenticado e remove `?pin=` da barra de endereço.
4. No menu do navegador do celular, toque em **Adicionar à tela inicial** para instalar como app (4 abas: *Agentes*, *Consumo*, *Kanban* e *Ações*).

### ✦ Extensão Gemini Web (Chrome / Edge)
1. Abra `chrome://extensions` (ou `edge://extensions`) e ative o **Modo do desenvolvedor**.
2. Clique em **Carregar sem compactação** e selecione `~/.gemini/config/plugins/pixel-office/chrome-extension`.
3. Recarregue `gemini.google.com` para ver as abas no estúdio **Gemini Web**.

### 🤖 Claude Code, Push Webhooks & Obsidian
- **Claude Code:** detectado automaticamente em `~/.claude/projects` ou via `POST /api/external-event`.
- **Push Webhooks:** configure uma URL do `ntfy.sh` ou Discord nas Configurações para alertas externos.
- **Cofre Obsidian:** informe o caminho do seu vault local nas Configurações para salvar o relatório diário `.md` (com YAML frontmatter e wikilinks) com 1 clique.

---

## 4. Produtividade & Ferramentas MCP

Você pode operar o Pixel Office diretamente pelo chat do Antigravity usando as ferramentas MCP:
- `open_pixel_office`: abre a interface no painel lateral e retorna o snapshot atual.
- `get_office_summary`: resumo rápido dos agentes ativos, alertas e consumo.
- `get_daily_report`: gera o relatório completo do dia em Markdown.
- `manage_office_kanban`: lista, adiciona, move (`todo`/`doing`/`done`) ou remove cartões do Kanban.
- `consolidate_office_memory`: dispara o ciclo **Sonhando**.

---

## 5. Atalhos de Teclado & FAQ

| Atalho | Ação |
| :--- | :--- |
| `Ctrl+K` | Abrir Paleta de Comandos |
| `/` | Buscar agente ou sala |
| `[` | Abrir/fechar painel Escritório |
| `O` | Expandir/recolher feed de Atividade |
| `0` | Enquadrar campus (Fit) |
| `+` / `-` | Zoom do mapa |
| `F` | Seguir avatar selecionado |
| `R` | Atualizar estado agora |
| `Esc` | Fechar inspetor do agente |
| `?` | Abrir este Manual no app |

### Perguntas Frequentes
- **O QR Code funciona fora do Wi-Fi de casa?** Não — o acesso LAN funciona apenas na rede local, protegido por PIN de 4 dígitos.
- **As cotas exibidas são oficiais da Google?** São estimativas locais calculadas a partir dos logs reais das sessões; você pode ajustar ou zerar (`0`) os tetos em Configurações.
- **Por que uma aba antiga do Gemini Web sumiu?** Sessões `gemini-web` que permanecem `offline` por mais de 6 horas são removidas automaticamente.
- **Como aplicar atualizações do plugin?** Recarregue o plugin ou reinicie o Antigravity e atualize o navegador (`F5`).
