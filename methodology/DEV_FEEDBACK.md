# Metodologia — Mensagem ao Desenvolvedor (`dev_feedback`)

Guia completo e autocontido para implantar o módulo **Mensagem ao Desenvolvedor** em qualquer projeto Next.js / React + Supabase, permitindo que usuários e testadores enviem relatos (bugs, sugestões, dúvidas) com prints e arquivos diretamente na interface, e que o desenvolvedor/agente sincronize, corrija e marque como resolvido via CLI.

---

## 1. Checklist Rápido de Implantação em um Novo Projeto

1. **Exportar os arquivos** (ou copiar a pasta `methodology/`):
   ```powershell
   .\methodology\export.ps1 -TargetDir "C:\caminho\novo-projeto" -ProjectName "Nome do Projeto" -RepoUrl "https://github.com/usuario/repo.git"
   ```
2. **Instalar dependências** no novo projeto:
   ```bash
   npm install @supabase/supabase-js lucide-react
   ```
3. **Configurar variáveis de ambiente** em `.env.local` (e na Vercel/hospedagem):
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://SEU-PROJETO.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=sua-chave-anon-ou-sb_publishable
   ```
4. **Executar o SQL** (Seção 2 abaixo ou `methodology/supabase/dev_feedback.sql`) no **SQL Editor** do Supabase.
5. **Adicionar os Tipos TypeScript** (Seção 3) e o **Cliente Supabase** (Seção 4).
6. **Copiar o componente** `methodology/templates/DevFeedbackPanel.tsx.template` para `src/components/DevFeedbackPanel.tsx` (ajustando os imports para seus caminhos locais).
7. **Integrar na página principal** (Seção 5) respeitando as **Boas Práticas de UI** (Seção 6).
8. **Usar o fluxo CLI no dia a dia** (Seção 7): `node scripts/feedback_sync.cjs pull` e `resolve`.

---

## 2. Banco de Dados e Storage (Supabase SQL)

Cole e execute integralmente no **SQL Editor** do Supabase (cópia idêntica em `methodology/supabase/dev_feedback.sql`):

```sql
-- 1. Tabela de Mensagens ao Desenvolvedor
CREATE TABLE IF NOT EXISTS public.dev_feedback (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('bug', 'improvement', 'data_correction', 'question')),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'approved', 'wont_fix')),
  description TEXT NOT NULL,
  sender_name TEXT NOT NULL DEFAULT 'Testador Remoto',
  sender_role TEXT NOT NULL DEFAULT 'Equipe / Usuário',
  page_context TEXT,
  attachments JSONB NOT NULL DEFAULT '[]'::jsonb,
  replies JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.dev_feedback ENABLE ROW LEVEL SECURITY;

-- Testadores remotos podem ler, enviar novos relatos e responder/atualizar acompanhamento
CREATE POLICY "Leitura publica de feedback" ON public.dev_feedback FOR SELECT USING (true);
CREATE POLICY "Envio publico de feedback" ON public.dev_feedback FOR INSERT WITH CHECK (true);
CREATE POLICY "Atualizacao publica de feedback" ON public.dev_feedback FOR UPDATE USING (true);

-- 2. Bucket de Storage para Prints e Arquivos do Feedback
INSERT INTO storage.buckets (id, name, public)
VALUES ('dev-feedback-files', 'dev-feedback-files', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Leitura publica de anexos feedback"
ON storage.objects FOR SELECT
USING (bucket_id = 'dev-feedback-files');

CREATE POLICY "Upload publico de anexos feedback"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'dev-feedback-files');

-- 3. Permissões explícitas para roles anon e authenticated
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.dev_feedback TO anon, authenticated;
```

### Estrutura das Colunas
| Coluna | Tipo | Descrição |
| :--- | :--- | :--- |
| `id` | `TEXT (PK)` | Gerado no front-end (ex.: `DEV-794421`). |
| `title` | `TEXT` | Título resumido (primeiros ~65 caracteres da descrição). |
| `category` | `TEXT` | `bug` \| `improvement` \| `data_correction` \| `question`. |
| `priority` | `TEXT` | `low` \| `medium` \| `high` \| `critical` (padrão `medium`). |
| `status` | `TEXT` | `open` \| `in_progress` \| `resolved` \| `approved` \| `wont_fix`. |
| `description` | `TEXT` | Descrição completa do relato. |
| `sender_name` | `TEXT` | Nome do remetente (persistido em `localStorage`). |
| `sender_role` | `TEXT` | Papel do remetente (ex.: `Testador`, `Usuário`). |
| `page_context` | `TEXT` | Contexto automático da tela (ex.: filtros ativos + resolução `411x750`). |
| `attachments` | `JSONB` | Array de `DevFeedbackAttachment` (URL pública do bucket ou data URL). |
| `replies` | `JSONB` | Array de `DevFeedbackReply` (histórico de conversa tester ↔ developer). |

---

## 3. Tipos TypeScript

Adicione ao arquivo de tipos do projeto (ex.: `src/types/feedback.ts`):

```ts
export type DevFeedbackCategory =
  | "bug"
  | "improvement"
  | "data_correction"
  | "question";

export type DevFeedbackPriority = "low" | "medium" | "high" | "critical";

export type DevFeedbackStatus =
  | "open"
  | "in_progress"
  | "resolved"
  | "approved"
  | "wont_fix";

export interface DevFeedbackAttachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  url: string;
  kind: "image" | "file";
}

export interface DevFeedbackReply {
  id: string;
  author: string;
  role: "tester" | "developer";
  message: string;
  createdAt: string;
}

export interface DevFeedbackMessage {
  id: string;
  title: string;
  category: DevFeedbackCategory;
  priority: DevFeedbackPriority;
  status: DevFeedbackStatus;
  description: string;
  senderName: string;
  senderRole: string;
  pageContext?: string;
  attachments: DevFeedbackAttachment[];
  replies: DevFeedbackReply[];
  createdAt: string;
  updatedAt: string;
}
```

---

## 4. Cliente Supabase (`src/lib/supabase.ts`)

```ts
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

export const isSupabaseConfigured =
  Boolean(supabaseUrl) &&
  Boolean(supabaseAnonKey) &&
  !supabaseUrl.includes("seu-projeto.supabase.co");

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;
```

---

## 5. Integração na Página Principal (`page.tsx`)

### 5.1 Estado e Carregamento Inicial (Supabase + fallback `localStorage`)

```tsx
const STORAGE_DEV_FEEDBACK_KEY = "meu_projeto_dev_feedback_v1";
const [devFeedbacks, setDevFeedbacks] = useState<DevFeedbackMessage[]>([]);
const [showDevFeedback, setShowDevFeedback] = useState(false);

// Carregamento inicial do Supabase (quando configurado)
useEffect(() => {
  if (!isSupabaseConfigured || !supabase) return;
  let active = true;
  (async () => {
    const { data, error } = await supabase
      .from("dev_feedback")
      .select("*")
      .order("created_at", { ascending: false });
    if (!active || error || !data) return;
    const mapped: DevFeedbackMessage[] = data.map((row) => ({
      id: row.id,
      title: row.title,
      category: row.category,
      priority: row.priority,
      status: row.status,
      description: row.description,
      senderName: row.sender_name,
      senderRole: row.sender_role,
      pageContext: row.page_context || undefined,
      attachments: Array.isArray(row.attachments) ? row.attachments : [],
      replies: Array.isArray(row.replies) ? row.replies : [],
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
    setDevFeedbacks(mapped);
  })();
  return () => {
    active = false;
  };
}, []);
```

### 5.2 Handlers de Criação, Status e Resposta

```tsx
<DevFeedbackPanel
  messages={devFeedbacks}
  isTechnicianMode={false}
  currentContextSummary="Tela atual / filtros ativos"
  onNotify={(msg) => console.log(msg)}
  onClose={() => setShowDevFeedback(false)}
  onCreateMessage={async (newMsg) => {
    setDevFeedbacks((prev) => [newMsg, ...prev]);
    if (isSupabaseConfigured && supabase) {
      await supabase.from("dev_feedback").insert({
        id: newMsg.id,
        title: newMsg.title,
        category: newMsg.category,
        priority: newMsg.priority,
        status: newMsg.status,
        description: newMsg.description,
        sender_name: newMsg.senderName,
        sender_role: newMsg.senderRole,
        page_context: newMsg.pageContext || null,
        attachments: newMsg.attachments,
        replies: newMsg.replies,
        created_at: newMsg.createdAt,
        updated_at: newMsg.updatedAt,
      });
    }
  }}
  onUpdateStatus={async (id, status) => {
    const now = new Date().toISOString();
    setDevFeedbacks((prev) =>
      prev.map((m) => (m.id === id ? { ...m, status, updatedAt: now } : m))
    );
    if (isSupabaseConfigured && supabase) {
      await supabase
        .from("dev_feedback")
        .update({ status, updated_at: now })
        .eq("id", id);
    }
  }}
  onAddReply={async (id, reply) => {
    const now = new Date().toISOString();
    const newReply = {
      id: `rep-${Date.now()}`,
      author: reply.author,
      role: reply.role,
      message: reply.message,
      createdAt: now,
    };
    let updatedReplies = [newReply];
    setDevFeedbacks((prev) =>
      prev.map((m) => {
        if (m.id !== id) return m;
        updatedReplies = [...m.replies, newReply];
        return { ...m, replies: updatedReplies, updatedAt: now };
      })
    );
    if (isSupabaseConfigured && supabase) {
      await supabase
        .from("dev_feedback")
        .update({ replies: updatedReplies, updated_at: now })
        .eq("id", id);
    }
  }}
/>
```

### 5.3 Template do Componente
- Copie `methodology/templates/DevFeedbackPanel.tsx.template` para `src/components/DevFeedbackPanel.tsx`.
- Ajuste os imports (`@/types/lab` → `@/types/feedback`, `@/lib/supabase`) conforme a estrutura de pastas do novo projeto.

---

## 6. Boas Práticas de UI (Lições Aprendidas)

- **Tela dedicada (não acumular conteúdo):** quando `showDevFeedback` for `true`, oculte as seções principais abaixo do painel (`{!showDevFeedback && (...)}`), para não poluir nem acumular a tela principal abaixo do bloco de mensagens (especialmente em mobile `411x750`). Ao clicar em outros botões de navegação do topo, feche `showDevFeedback(false)` automaticamente.
- **Captura de prints sem `getDisplayMedia`:** não use botão de captura via `navigator.mediaDevices.getDisplayMedia`, pois falha em navegadores mobile. Use o botão **Anexar** (`<input type="file" multiple accept="image/*,..." />`), colagem com `Ctrl+V` e drag-and-drop.
- **Chave `localStorage` isolada:** no componente, use uma chave específica do projeto (ex.: `meu_projeto_feedback_sender_v1`) para salvar o nome do remetente.

---

## 7. Fluxo de Trabalho do Desenvolvedor / Agente (CLI)

O script `scripts/feedback_sync.cjs` (cópia exportável em `methodology/scripts/feedback_sync.cjs`) lê `.env.local` automaticamente e suporta tanto chaves `anon` legadas (`eyJ...`) quanto chaves `sb_publishable_...`.

### Ciclo de Vida dos Status
- `open` (Em aberto) → criado pelo testador/usuário na interface.
- `in_progress` (Em correção) → em análise/correção.
- `resolved` (Corrigido — Testar) → marcado pelo desenvolvedor após build + deploy.
- `approved` (Aprovado) → validado pelo testador na interface.
- `wont_fix` (Arquivado) → descartado/arquivado.

### Comandos Diários
1. **Puxar relatos em aberto e baixar anexos:**
   ```bash
   node scripts/feedback_sync.cjs pull
   ```
   - Gera `.git/feedback_inbox/INDEX.md` (fora do versionamento Git).
   - Baixa imagens e arquivos anexados para `.git/feedback_inbox/<ID>/`.

2. **Corrigir e publicar:**
   - Siga as regras de concorrência (`methodology/METHODOLOGY.md`: worktree/fila, `npm run build`, commit isolado e `git push`).

3. **Marcar cada relato como corrigido:**
   ```bash
   node scripts/feedback_sync.cjs resolve <ID> "Resumo objetivo da correção aplicada."
   ```
   - Atualiza `status = "resolved"` no Supabase e adiciona uma resposta no histórico com `role: "developer"`, deixando pronto para o testador validar na UI.
