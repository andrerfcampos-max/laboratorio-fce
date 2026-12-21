# Metodologia — Mensagem ao Desenvolvedor (`dev_feedback`)

Módulo genérico de feedback contínuo dentro da aplicação web, permitindo que usuários/testadores enviem relatos (bugs, sugestões, dúvidas) com prints e anexos diretamente para o Supabase, e que o desenvolvedor/agente sincronize, corrija e marque como resolvido via CLI.

---

## 1. Arquitetura do Módulo

1. **Banco & Storage (Supabase):**
   - Script SQL isolado: `methodology/supabase/dev_feedback.sql`
   - Template de componente React/Next.js: `methodology/templates/DevFeedbackPanel.tsx.template`
   - Tabela: `public.dev_feedback`
   - Bucket público de anexos: `dev-feedback-files`
   - Variáveis necessárias em `.env.local`:
     - `NEXT_PUBLIC_SUPABASE_URL`
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY`

2. **Sincronizador Local (CLI):**
   - Script: `scripts/feedback_sync.cjs` (cópia exportável em `methodology/scripts/feedback_sync.cjs`)
   - Salva localmente em `.git/feedback_inbox/INDEX.md` (fora do versionamento Git) e baixa imagens/arquivos anexados para `.git/feedback_inbox/<ID>/`.

3. **Ciclo de Vida dos Status:**
   - `open` (Em aberto) → criado pelo testador/usuário na interface.
   - `in_progress` (Em correção) → em análise/correção.
   - `resolved` (Corrigido — Testar) → marcado pelo desenvolvedor após build + deploy.
   - `approved` (Aprovado) → validado pelo testador na interface.
   - `wont_fix` (Arquivado) → descartado/arquivado.

---

## 2. Fluxo de Trabalho do Desenvolvedor / Agente

1. **Puxar relatos em aberto:**
   ```bash
   node scripts/feedback_sync.cjs pull
   ```
   - Leia `.git/feedback_inbox/INDEX.md` e inspecione os anexos baixados em `.git/feedback_inbox/<ID>/`.

2. **Corrigir e publicar:**
   - Siga as regras de concorrência (`METHODOLOGY.md`: worktree/fila, `npm run build`, commit isolado e `git push`).

3. **Marcar cada relato como corrigido:**
   ```bash
   node scripts/feedback_sync.cjs resolve <ID> "Resumo objetivo da correção aplicada."
   ```
   - Isso altera o `status` para `resolved` no Supabase e adiciona uma resposta no histórico com `role: "developer"`, deixando pronto para o testador validar na UI.

---

## 3. Boas Práticas de UI para o Painel

- Ao abrir a aba/tela de **Mensagem ao Desenvolvedor**, ocultar as seções principais abaixo dela para não acumular conteúdo da tela principal na visão do usuário (especialmente em mobile).
- Priorizar o botão **Anexar** (`<input type="file">`) + colagem via `Ctrl+V` e drag-and-drop para prints e arquivos, evitando depender de `getDisplayMedia` (que não funciona de forma confiável em navegadores mobile).
- Armazenar o nome do remetente em `localStorage` com uma chave própria do projeto (ex.: `<projeto>_feedback_sender_v1`).
