# LabMap FCE/UnB — Laboratório de Tecnologia de Alimentos

Sistema web *mobile-first* para mapeamento físico, localização rápida por código/endereço, segurança química (GHS) e gestão de inventário do **Laboratório de Tecnologia de Alimentos da Faculdade de Ceilândia (FCE/UnB)**.

**Desenvolvimento / Autoria:** Sarah Steffany (Farmacêutica)

---

## Como executar localmente

```bash
npm install
npm run dev
```

Acesse `http://localhost:3000` no computador ou celular.

---

## Como conectar ao Supabase + Vercel (Fase 2)

1. Crie um projeto no **Supabase** e abra o **SQL Editor**.
2. Execute o script completo disponível em `supabase/schema.sql`.
3. Copie `.env.example` para `.env.local` e preencha:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Na **Vercel**, importe o repositório e adicione as mesmas duas variáveis de ambiente.
