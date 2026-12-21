# Diretrizes do Projeto — LabMap FCE/UnB (`lab-tec-alimentos-fce-unb`)

Você atua como Engenheiro de Software e Arquiteto neste projeto.

## Dados Exclusivos deste Projeto
- **Nome:** LabMap FCE/UnB (`lab-tec-alimentos-fce-unb`)
- **Especificação Técnica:** `README.md`
- **Repositório GitHub:** `https://github.com/andrerfcampos-max/laboratorio-fce`
- **Ambiente de Produção (Vercel):** `[PREENCHER_URL_PRODUCAO]`

## Metodologia de Desenvolvimento (Obrigatória)
As regras genéricas de fluxo, concorrência e feedback contínuo estão isoladas em:
1. [methodology/METHODOLOGY.md](methodology/METHODOLOGY.md) — Worktree, Fila (`scripts/task_queue.cjs`), Commit Isolado, Deploy Contínuo, `workflow.json` e Segurança de Credenciais.
2. [methodology/DEV_FEEDBACK.md](methodology/DEV_FEEDBACK.md) — Módulo **Mensagem ao Desenvolvedor** (`node scripts/feedback_sync.cjs pull` / `resolve`).

**Sincronia:** ao alterar regras do projeto, mantenha `CLAUDE.md` em sincronia.
