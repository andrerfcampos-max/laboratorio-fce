# CLAUDE.md — {{PROJECT_NAME}}

## Regra 0 — Diretrizes e Metodologia
Antes de qualquer tarefa, leia e siga:
- `GEMINI.md` (dados e especificações exclusivas deste projeto)
- `methodology/METHODOLOGY.md` (concorrência via worktree/fila, commit isolado, deploy contínuo e segurança)
- `methodology/DEV_FEEDBACK.md` (fluxo de Mensagem ao Desenvolvedor)

Responda ao usuário sempre em português.

## Resumo Rápido da Fila (`scripts/task_queue.cjs`)
- Prefira **Modo A (Worktree)**: `git worktree add ../{{WORKTREE_PREFIX}}-<tarefa> -b <tarefa> origin/main`, rode `npm install` e copie `.env` / `.env.local`.
- Na integração (`main`): `enqueue` → `wait` → `git fetch origin && git rebase origin/main` → `npm run build` → `git add <arquivos explícitos>` → `git commit` → `git push origin HEAD:main` → `complete` → `git worktree remove`.
- Nunca use `git add .`, `git add -A`, `git commit -a`, nem grave tokens em `.git/config` ou arquivos versionados.
