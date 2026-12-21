# Diretrizes do Projeto — {{PROJECT_NAME}}

Você atua como Engenheiro de Software e Arquiteto neste projeto.

## Dados Exclusivos deste Projeto
- **Nome:** {{PROJECT_NAME}}
- **Especificação Técnica:** `{{SPEC_FILE}}`
- **Repositório GitHub:** `{{REPO_URL}}`
- **Ambiente de Produção:** `{{PROD_URL}}`

## Metodologia de Desenvolvimento (Obrigatória)
As regras genéricas de fluxo, concorrência e feedback contínuo estão isoladas em:
1. [methodology/METHODOLOGY.md](methodology/METHODOLOGY.md) — Worktree, Fila (`scripts/task_queue.cjs`), Commit Isolado, Deploy Contínuo, `workflow.json` e Segurança de Credenciais.
2. [methodology/DEV_FEEDBACK.md](methodology/DEV_FEEDBACK.md) — Módulo **Mensagem ao Desenvolvedor** (`node scripts/feedback_sync.cjs pull` / `resolve`).

**Sincronia:** ao alterar regras do projeto, mantenha `CLAUDE.md` em sincronia.
