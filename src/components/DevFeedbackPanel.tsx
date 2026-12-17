"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  DevFeedbackAttachment,
  DevFeedbackCategory,
  DevFeedbackMessage,
  DevFeedbackPriority,
  DevFeedbackStatus,
} from "@/types/lab";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import {
  Bug,
  Camera,
  CheckCircle2,
  ClipboardCopy,
  Clock,
  Cloud,
  Database,
  Download,
  FileText,
  HelpCircle,
  ImagePlus,
  Loader2,
  MessageSquarePlus,
  Paperclip,
  Send,
  Sparkles,
  Trash2,
  Upload,
  Wrench,
  X,
  ZoomIn,
} from "lucide-react";

interface DevFeedbackPanelProps {
  messages: DevFeedbackMessage[];
  isTechnicianMode: boolean;
  currentContextSummary: string;
  onCreateMessage: (msg: DevFeedbackMessage) => Promise<void> | void;
  onUpdateStatus: (id: string, status: DevFeedbackStatus) => Promise<void> | void;
  onAddReply: (
    id: string,
    reply: { author: string; role: "tester" | "developer"; message: string }
  ) => Promise<void> | void;
  onNotify: (msg: string) => void;
  onClose?: () => void;
}

const SENDER_PROFILE_KEY = "fce_unb_feedback_sender_v1";
const MAX_LOCAL_FILE_BYTES = 1.5 * 1024 * 1024; // 1.5 MB por arquivo no modo localStorage
const MAX_CLOUD_FILE_BYTES = 10 * 1024 * 1024; // 10 MB por arquivo no modo Supabase

const CATEGORY_META: Record<
  DevFeedbackCategory,
  { label: string; icon: React.ComponentType<{ className?: string }>; badge: string }
> = {
  bug: {
    label: "Bug / Erro",
    icon: Bug,
    badge: "bg-rose-100 text-rose-800 border-rose-200",
  },
  improvement: {
    label: "Melhoria / Sugestão",
    icon: Sparkles,
    badge: "bg-sky-100 text-sky-800 border-sky-200",
  },
  data_correction: {
    label: "Correção de Dados",
    icon: Wrench,
    badge: "bg-amber-100 text-amber-800 border-amber-200",
  },
  question: {
    label: "Dúvida / Outro",
    icon: HelpCircle,
    badge: "bg-slate-100 text-slate-700 border-slate-200",
  },
};

const PRIORITY_META: Record<
  DevFeedbackPriority,
  { label: string; badge: string }
> = {
  low: { label: "Baixa", badge: "bg-slate-100 text-slate-600" },
  medium: { label: "Média", badge: "bg-sky-100 text-sky-700" },
  high: { label: "Alta", badge: "bg-amber-100 text-amber-800" },
  critical: { label: "Crítica", badge: "bg-rose-600 text-white" },
};

const STATUS_META: Record<
  DevFeedbackStatus,
  { label: string; badge: string }
> = {
  open: {
    label: "Aberto / Em Análise",
    badge: "bg-amber-100 text-amber-800 border-amber-200",
  },
  in_progress: {
    label: "Em Correção",
    badge: "bg-sky-100 text-sky-800 border-sky-200",
  },
  resolved: {
    label: "Corrigido — Pronto p/ Teste",
    badge: "bg-emerald-100 text-emerald-800 border-emerald-300",
  },
  approved: {
    label: "Testado e Aprovado",
    badge: "bg-emerald-600 text-white border-emerald-600",
  },
  wont_fix: {
    label: "Arquivado",
    badge: "bg-slate-100 text-slate-600 border-slate-200",
  },
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Falha ao ler arquivo."));
    reader.readAsDataURL(file);
  });
}

async function uploadAttachment(file: File): Promise<DevFeedbackAttachment> {
  const isImage = file.type.startsWith("image/");
  const id = `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  if (isSupabaseConfigured && supabase) {
    if (file.size > MAX_CLOUD_FILE_BYTES) {
      throw new Error(`Arquivo "${file.name}" excede o limite de 10 MB.`);
    }
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storagePath = `reports/${Date.now()}-${safeName}`;
    const { error } = await supabase.storage
      .from("dev-feedback-files")
      .upload(storagePath, file, { contentType: file.type || "application/octet-stream" });

    if (!error) {
      const { data } = supabase.storage
        .from("dev-feedback-files")
        .getPublicUrl(storagePath);
      return {
        id,
        name: file.name,
        mimeType: file.type || "application/octet-stream",
        size: file.size,
        url: data.publicUrl,
        kind: isImage ? "image" : "file",
      };
    }
    // Se o bucket ainda não existir no Supabase, cai para Data URL se couber
    if (file.size > MAX_LOCAL_FILE_BYTES) {
      throw new Error(
        `Bucket 'dev-feedback-files' indisponível e "${file.name}" excede 1.5 MB.`
      );
    }
  } else if (file.size > MAX_LOCAL_FILE_BYTES) {
    throw new Error(
      `No modo local, "${file.name}" deve ter no máximo 1.5 MB (conecte o Supabase para até 10 MB).`
    );
  }

  const dataUrl = await readFileAsDataUrl(file);
  return {
    id,
    name: file.name,
    mimeType: file.type || "application/octet-stream",
    size: file.size,
    url: dataUrl,
    kind: isImage ? "image" : "file",
  };
}

export function DevFeedbackPanel({
  messages,
  isTechnicianMode,
  currentContextSummary,
  onCreateMessage,
  onUpdateStatus,
  onAddReply,
  onNotify,
  onClose,
}: DevFeedbackPanelProps) {
  const [senderName, setSenderName] = useState("");
  const [senderRole, setSenderRole] = useState("Testador(a) Remoto(a)");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<DevFeedbackCategory>("bug");
  const [priority, setPriority] = useState<DevFeedbackPriority>("medium");
  const [description, setDescription] = useState("");
  const [includeContext, setIncludeContext] = useState(true);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<Record<number, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const [statusFilter, setStatusFilter] = useState<"all" | DevFeedbackStatus>("all");
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [resolveNote, setResolveNote] = useState("");
  const [reopeningId, setReopeningId] = useState<string | null>(null);
  const [reopenNote, setReopenNote] = useState("");
  const [lightboxImage, setLightboxImage] = useState<{ url: string; name: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Carrega identificação salva do testador
  useEffect(() => {
    try {
      const saved = localStorage.getItem(SENDER_PROFILE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.name) setSenderName(parsed.name);
        if (parsed.role) setSenderRole(parsed.role);
      }
    } catch {
      // ignora
    }
  }, []);

  // Gera objectURLs temporários para pré-visualização de imagens
  useEffect(() => {
    const urls: Record<number, string> = {};
    pendingFiles.forEach((f, idx) => {
      if (f.type.startsWith("image/")) {
        urls[idx] = URL.createObjectURL(f);
      }
    });
    setPreviewUrls(urls);
    return () => {
      Object.values(urls).forEach((u) => URL.revokeObjectURL(u));
    };
  }, [pendingFiles]);

  const addFiles = (incoming: FileList | File[]) => {
    const list = Array.from(incoming);
    if (list.length === 0) return;
    setPendingFiles((prev) => [...prev, ...list].slice(0, 8));
  };

  const handleCaptureScreen = async () => {
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getDisplayMedia
    ) {
      onNotify(
        "Captura direta indisponível neste navegador. Tire um print e cole com Ctrl+V ou anexe o arquivo."
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { displaySurface: "browser" } as MediaTrackConstraints,
        audio: false,
      });
      const video = document.createElement("video");
      video.srcObject = stream;
      await video.play();

      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth || window.innerWidth;
      canvas.height = video.videoHeight || window.innerHeight;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      }
      stream.getTracks().forEach((t) => t.stop());

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/png")
      );
      if (blob) {
        const file = new File([blob], `captura-${Date.now()}.png`, {
          type: "image/png",
        });
        addFiles([file]);
        onNotify("Print da tela capturado e anexado!");
      }
    } catch {
      onNotify("Captura cancelada ou não autorizada.");
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const pastedImages: File[] = [];
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.type.startsWith("image/")) {
        const blob = item.getAsFile();
        if (blob) {
          const ext = item.type.split("/")[1] || "png";
          const file = new File([blob], `print-${Date.now()}.${ext}`, {
            type: item.type,
          });
          pastedImages.push(file);
        }
      }
    }
    if (pastedImages.length > 0) {
      addFiles(pastedImages);
      onNotify(`${pastedImages.length} print(s) colado(s) da área de transferência!`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      onNotify("Preencha o título e a descrição antes de enviar.");
      return;
    }

    setIsSubmitting(true);
    try {
      const finalName = senderName.trim() || "Testador Remoto";
      const finalRole = senderRole.trim() || "Equipe / Usuário";
      try {
        localStorage.setItem(
          SENDER_PROFILE_KEY,
          JSON.stringify({ name: finalName, role: finalRole })
        );
      } catch {
        // ignore
      }

      const uploadedAttachments: DevFeedbackAttachment[] = [];
      for (const file of pendingFiles) {
        const att = await uploadAttachment(file);
        uploadedAttachments.push(att);
      }

      const now = new Date().toISOString();
      const contextInfo = includeContext
        ? `${currentContextSummary} | Tela: ${window.innerWidth}x${window.innerHeight} | URL: ${window.location.pathname}${window.location.search}`
        : undefined;

      const newMsg: DevFeedbackMessage = {
        id: `DEV-${Date.now().toString().slice(-6)}`,
        title: title.trim(),
        category,
        priority,
        status: "open",
        description: description.trim(),
        senderName: finalName,
        senderRole: finalRole,
        pageContext: contextInfo,
        attachments: uploadedAttachments,
        replies: [],
        createdAt: now,
        updatedAt: now,
      };

      await onCreateMessage(newMsg);
      setTitle("");
      setDescription("");
      setPendingFiles([]);
      setCategory("bug");
      setPriority("medium");
      onNotify("Mensagem enviada ao desenvolvedor com sucesso!");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Erro ao processar anexos.";
      onNotify(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyForAI = async (msg: DevFeedbackMessage) => {
    const attachmentsText =
      msg.attachments.length > 0
        ? msg.attachments
            .map(
              (a) =>
                `- [${a.kind === "image" ? "Print" : "Arquivo"}] ${a.name} (${formatBytes(a.size)})${a.url.startsWith("http") ? `: ${a.url}` : ""}`
            )
            .join("\n")
        : "Nenhum anexo.";

    const repliesText =
      msg.replies.length > 0
        ? msg.replies
            .map(
              (r) =>
                `- **${r.author}** (${r.role === "developer" ? "Dev" : "Testador"}): ${r.message}`
            )
            .join("\n")
        : "Sem respostas ainda.";

    const markdown = [
      `### Relato ${msg.id} — ${msg.title}`,
      `- **Categoria:** ${CATEGORY_META[msg.category].label} | **Prioridade:** ${PRIORITY_META[msg.priority].label} | **Status:** ${STATUS_META[msg.status].label}`,
      `- **Enviado por:** ${msg.senderName} (${msg.senderRole}) em ${new Date(msg.createdAt).toLocaleString("pt-BR")}`,
      msg.pageContext ? `- **Contexto:** ${msg.pageContext}` : "",
      "",
      "**Descrição:**",
      msg.description,
      "",
      "**Anexos:**",
      attachmentsText,
      "",
      "**Histórico de Conversa:**",
      repliesText,
    ]
      .filter(Boolean)
      .join("\n");

    try {
      await navigator.clipboard.writeText(markdown);
      onNotify("Relato copiado! Cole direto no chat com a IA para implementar.");
    } catch {
      onNotify("Não foi possível acessar a área de transferência.");
    }
  };

  const handleExportJSON = () => {
    const blob = new Blob([JSON.stringify(messages, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `labmap-feedback-dev-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify("Histórico de mensagens exportado em JSON.");
  };

  const filteredMessages = messages.filter((m) =>
    statusFilter === "all" ? true : m.status === statusFilter
  );

  const openCount = messages.filter(
    (m) => m.status === "open" || m.status === "in_progress"
  ).length;
  const readyForRetestCount = messages.filter(
    (m) => m.status === "resolved"
  ).length;

  return (
    <section className="rounded-3xl bg-white border border-slate-200 shadow-sm overflow-hidden">
      {/* Cabeçalho da Aba */}
      <div className="bg-gradient-to-r from-slate-900 via-unb-blue to-slate-900 text-white px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center">
            <MessageSquarePlus className="w-5 h-5 text-emerald-300" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-extrabold tracking-tight">
                Mensagem ao Desenvolvedor
              </h2>
              {openCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-black bg-amber-400 text-slate-950">
                  {openCount} em aberto
                </span>
              )}
            </div>
            <p className="text-xs text-sky-100/85">
              Reporte ajustes, cole prints (<kbd className="px-1 py-0.5 rounded bg-white/15 font-mono text-[10px]">Ctrl+V</kbd>) e anexe arquivos para melhoria contínua até a versão final.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
              isSupabaseConfigured
                ? "bg-emerald-500/20 text-emerald-200 border-emerald-400/30"
                : "bg-amber-500/20 text-amber-200 border-amber-400/30"
            }`}
          >
            {isSupabaseConfigured ? (
              <>
                <Cloud className="w-3.5 h-3.5" />
                Nuvem Sincronizada
              </>
            ) : (
              <>
                <Database className="w-3.5 h-3.5" />
                Modo Local (sem Supabase)
              </>
            )}
          </span>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleExportJSON}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold transition-all"
              title="Baixar todas as mensagens em JSON"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Exportar</span>
            </button>
          )}

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-all"
              aria-label="Fechar aba de mensagem ao desenvolvedor"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {!isSupabaseConfigured && (
        <div className="px-5 py-2.5 bg-amber-50 border-b border-amber-200 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong>Atenção (Modo Local):</strong> As mensagens estão sendo salvas apenas neste navegador. Para receber relatos de usuários à distância em tempo real, configure <code className="font-mono bg-amber-100 px-1 rounded">NEXT_PUBLIC_SUPABASE_URL</code> e <code className="font-mono bg-amber-100 px-1 rounded">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> na Vercel e execute o <code className="font-mono bg-amber-100 px-1 rounded">supabase/schema.sql</code> atualizado.
          </span>
        </div>
      )}

      <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Coluna Esquerda: Formulário de Novo Relato */}
        <form
          onSubmit={handleSubmit}
          onPaste={handlePaste}
          className="lg:col-span-5 space-y-3.5 bg-slate-50/80 border border-slate-200 rounded-2xl p-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900">
              Novo Relato / Solicitação
            </h3>
            <span className="text-[11px] font-semibold text-slate-500">
              Aceita Ctrl+V de prints
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Seu Nome
              </label>
              <input
                type="text"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="Ex: Sarah Steffany"
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:border-unb-blue"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Função / Papel
              </label>
              <input
                type="text"
                value={senderRole}
                onChange={(e) => setSenderRole(e.target.value)}
                placeholder="Ex: Técnica / Docente"
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:border-unb-blue"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Tipo
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as DevFeedbackCategory)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-unb-blue"
              >
                <option value="bug">Bug / Erro</option>
                <option value="improvement">Melhoria / Sugestão</option>
                <option value="data_correction">Correção de Dados</option>
                <option value="question">Dúvida / Outro</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Prioridade
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as DevFeedbackPriority)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-unb-blue"
              >
                <option value="low">Baixa</option>
                <option value="medium">Média</option>
                <option value="high">Alta</option>
                <option value="critical">Crítica (bloqueia uso)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              Assunto / Título *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Botão de filtro não abre no celular"
              className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:border-unb-blue"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              Descrição detalhada (cole prints aqui com Ctrl+V) *
            </label>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descreva o que aconteceu, o que deveria acontecer ou a mudança desejada..."
              className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:border-unb-blue resize-y"
            />
          </div>

          {/* Área de Upload / Drag-and-Drop de Prints e Arquivos */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              addFiles(e.dataTransfer.files);
            }}
            className={`rounded-xl border-2 border-dashed p-3 text-center transition-all ${
              isDragging
                ? "border-unb-blue bg-sky-50"
                : "border-slate-300 bg-white hover:border-slate-400"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.json,.zip"
              className="hidden"
              onChange={(e) => {
                if (e.target.files) addFiles(e.target.files);
                e.target.value = "";
              }}
            />
            <div className="flex flex-col items-center gap-1.5">
              <div className="flex items-center gap-2 text-slate-600">
                <ImagePlus className="w-4 h-4 text-unb-blue" />
                <Paperclip className="w-4 h-4 text-unb-green" />
              </div>
              <p className="text-[11px] font-semibold text-slate-600">
                Arraste prints/arquivos, cole com <kbd className="px-1 bg-slate-100 rounded border border-slate-200 font-mono">Ctrl+V</kbd> ou{" "}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-unb-blue font-extrabold underline hover:text-unb-green"
                >
                  clique para anexar
                </button>
              </p>
              <button
                type="button"
                onClick={handleCaptureScreen}
                className="mt-1 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold transition-all"
              >
                <Camera className="w-3.5 h-3.5 text-unb-blue" />
                Capturar Tela Agora
              </button>
              <p className="text-[10px] text-slate-400">
                PNG, JPG, PDF, Planilhas (XLSX/CSV), TXT/JSON (até 8 anexos)
              </p>
            </div>
          </div>

          {/* Pré-visualização de Anexos Pendentes */}
          {pendingFiles.length > 0 && (
            <div className="grid grid-cols-2 gap-2">
              {pendingFiles.map((file, idx) => {
                const isImg = Boolean(previewUrls[idx]);
                return (
                  <div
                    key={`${file.name}-${idx}`}
                    className="relative group rounded-xl border border-slate-200 bg-white p-2 flex items-center gap-2"
                  >
                    {isImg ? (
                      <img
                        src={previewUrls[idx]}
                        alt={file.name}
                        className="w-10 h-10 rounded-lg object-cover shrink-0 border border-slate-100"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5 text-slate-500" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-bold text-slate-800 truncate">
                        {file.name}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {formatBytes(file.size)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setPendingFiles((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      title="Remover anexo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <label className="flex items-center gap-2 text-[11px] text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeContext}
              onChange={(e) => setIncludeContext(e.target.checked)}
              className="rounded border-slate-300 text-unb-blue focus:ring-unb-blue"
            />
            Incluir contexto automático da tela (filtros, busca e resolução)
          </label>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-unb-blue hover:bg-slate-900 disabled:opacity-60 text-white text-xs font-extrabold shadow-sm transition-all"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Enviando...
              </>
            ) : (
              <>
                <Upload className="w-4 h-4" />
                Enviar ao Desenvolvedor
              </>
            )}
          </button>
        </form>

        {/* Coluna Direita: Histórico e Comunicação Contínua */}
        <div className="lg:col-span-7 space-y-3">
          {readyForRetestCount > 0 && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-emerald-950">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  <strong>{readyForRetestCount} demanda(s) corrigida(s)</strong> aguardando seu teste! Teste novamente e confirme se ficou tudo certo.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setStatusFilter("resolved")}
                className="px-3 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold transition-all"
              >
                Ver Pronto p/ Teste
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-slate-900">
              Acompanhamento de Relatos ({filteredMessages.length})
            </h3>
            <div className="flex items-center gap-1 flex-wrap">
              {(
                [
                  { id: "all", label: "Todos" },
                  { id: "open", label: "Abertos" },
                  { id: "in_progress", label: "Em Correção" },
                  { id: "resolved", label: "Pronto p/ Teste" },
                  { id: "approved", label: "Aprovados" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                    statusFilter === f.id
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {filteredMessages.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 p-10 text-center space-y-2">
              <MessageSquarePlus className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-700">
                Nenhuma mensagem nesta visualização
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Use o formulário ao lado para enviar bugs, prints de tela, planilhas ou sugestões de melhoria. Tudo fica registrado aqui para corrigirmos juntos.
              </p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[640px] overflow-y-auto pr-1">
              {filteredMessages.map((msg) => {
                const cat = CATEGORY_META[msg.category];
                const pri = PRIORITY_META[msg.priority];
                const st = STATUS_META[msg.status];
                const CatIcon = cat.icon;
                const draft = replyDrafts[msg.id] || "";

                return (
                  <div
                    key={msg.id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[10px] font-bold text-slate-400">
                            {msg.id}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${cat.badge}`}
                          >
                            <CatIcon className="w-3 h-3" />
                            {cat.label}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${pri.badge}`}
                          >
                            {pri.label}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${st.badge}`}
                          >
                            {st.label}
                          </span>
                        </div>
                        <h4 className="text-sm font-extrabold text-slate-900">
                          {msg.title}
                        </h4>
                        <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                          <Clock className="w-3 h-3" />
                          <span>
                            <strong>{msg.senderName}</strong> ({msg.senderRole}) •{" "}
                            {new Date(msg.createdAt).toLocaleString("pt-BR")}
                          </span>
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleCopyForAI(msg)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold transition-all"
                          title="Copiar relato formatado para colar no chat com a IA"
                        >
                          <ClipboardCopy className="w-3 h-3" />
                          Copiar p/ IA
                        </button>

                        {isTechnicianMode && (
                          <>
                            {(msg.status === "open" ||
                              msg.status === "in_progress") && (
                              <button
                                type="button"
                                onClick={() => {
                                  setResolvingId(
                                    resolvingId === msg.id ? null : msg.id
                                  );
                                  setResolveNote("");
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition-all"
                                title="Marcar como corrigido para o usuário testar"
                              >
                                <CheckCircle2 className="w-3 h-3" />
                                Marcar Corrigido
                              </button>
                            )}
                            <select
                              value={msg.status}
                              onChange={(e) =>
                                onUpdateStatus(
                                  msg.id,
                                  e.target.value as DevFeedbackStatus
                                )
                              }
                              className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-bold text-slate-700 focus:outline-none focus:border-unb-blue"
                              aria-label="Alterar status do relato"
                            >
                              <option value="open">Aberto / Em Análise</option>
                              <option value="in_progress">Em Correção</option>
                              <option value="resolved">
                                Corrigido — Pronto p/ Teste
                              </option>
                              <option value="approved">
                                Testado e Aprovado
                              </option>
                              <option value="wont_fix">Arquivado</option>
                            </select>
                          </>
                        )}
                      </div>
                    </div>

                    <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed bg-slate-50 rounded-xl p-3 border border-slate-100">
                      {msg.description}
                    </p>

                    {msg.pageContext && (
                      <p className="text-[10px] font-mono text-slate-400 truncate">
                        Contexto: {msg.pageContext}
                      </p>
                    )}

                    {/* Painel Rápido do Desenvolvedor: Publicar Correção */}
                    {isTechnicianMode && resolvingId === msg.id && (
                      <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 space-y-2">
                        <p className="text-[11px] font-extrabold text-emerald-900">
                          Publicar correção para o usuário testar:
                        </p>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={resolveNote}
                            onChange={(e) => setResolveNote(e.target.value)}
                            placeholder="O que foi corrigido/implementado? (opcional)"
                            className="flex-1 px-3 py-1.5 rounded-lg bg-white border border-emerald-200 text-xs text-slate-800 focus:outline-none focus:border-emerald-500"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              await onUpdateStatus(msg.id, "resolved");
                              await onAddReply(msg.id, {
                                author: "Equipe Dev / Técnica",
                                role: "developer",
                                message: resolveNote.trim()
                                  ? `🔧 Corrigido e publicado: ${resolveNote.trim()}`
                                  : "🔧 Demanda corrigida e publicada! Por favor, teste novamente e confirme se ficou tudo certo.",
                              });
                              setResolvingId(null);
                              setResolveNote("");
                            }}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold"
                          >
                            Confirmar Correção
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Caixa de Reteste para o Usuário Remoto quando status === 'resolved' */}
                    {msg.status === "resolved" && (
                      <div className="rounded-xl bg-emerald-50/90 border border-emerald-300 p-3 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-900">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span>
                              Demanda corrigida! Teste novamente e nos dê seu retorno:
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={async () => {
                                await onUpdateStatus(msg.id, "approved");
                                await onAddReply(msg.id, {
                                  author: senderName.trim() || "Testador Remoto",
                                  role: "tester",
                                  message: "✅ Testei novamente e está aprovado!",
                                });
                                onNotify("Que ótimo! Demanda marcada como Testada e Aprovada.");
                              }}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold transition-all"
                            >
                              Testei, está aprovado!
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setReopeningId(
                                  reopeningId === msg.id ? null : msg.id
                                );
                                setReopenNote("");
                              }}
                              className="px-3 py-1.5 rounded-lg bg-white hover:bg-amber-50 border border-amber-300 text-amber-900 text-[11px] font-extrabold transition-all"
                            >
                              Ainda precisa de ajuste
                            </button>
                          </div>
                        </div>

                        {reopeningId === msg.id && (
                          <div className="flex flex-col sm:flex-row gap-2 pt-1">
                            <input
                              type="text"
                              value={reopenNote}
                              onChange={(e) => setReopenNote(e.target.value)}
                              placeholder="Descreva o que ainda precisa ajustar..."
                              className="flex-1 px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-xs text-slate-800 focus:outline-none focus:border-amber-500"
                            />
                            <button
                              type="button"
                              disabled={!reopenNote.trim()}
                              onClick={async () => {
                                if (!reopenNote.trim()) return;
                                await onAddReply(msg.id, {
                                  author: senderName.trim() || "Testador Remoto",
                                  role: "tester",
                                  message: `🔄 Reteste — precisa de novo ajuste: ${reopenNote.trim()}`,
                                });
                                await onUpdateStatus(msg.id, "open");
                                setReopeningId(null);
                                setReopenNote("");
                                onNotify("Demanda reaberta para novo ajuste da equipe!");
                              }}
                              className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-xs font-extrabold"
                            >
                              Reabrir p/ Ajuste
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Anexos (Prints e Arquivos) */}
                    {msg.attachments.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {msg.attachments.map((att) =>
                          att.kind === "image" ? (
                            <button
                              key={att.id}
                              type="button"
                              onClick={() =>
                                setLightboxImage({ url: att.url, name: att.name })
                              }
                              className="group relative rounded-xl overflow-hidden border border-slate-200 w-24 h-20 bg-slate-100"
                              title={`Ampliar ${att.name}`}
                            >
                              <img
                                src={att.url}
                                alt={att.name}
                                className="w-full h-full object-cover"
                              />
                              <span className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                                <ZoomIn className="w-4 h-4" />
                              </span>
                            </button>
                          ) : (
                            <a
                              key={att.id}
                              href={att.url}
                              download={att.name}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700"
                            >
                              <FileText className="w-4 h-4 text-unb-blue shrink-0" />
                              <span className="max-w-[160px] truncate">
                                {att.name}
                              </span>
                              <span className="text-[10px] text-slate-400">
                                {formatBytes(att.size)}
                              </span>
                            </a>
                          )
                        )}
                      </div>
                    )}

                    {/* Thread de Respostas */}
                    <div className="pt-2 border-t border-slate-100 space-y-2">
                      {msg.replies.map((rep) => (
                        <div
                          key={rep.id}
                          className={`rounded-xl px-3 py-2 text-xs ${
                            rep.role === "developer"
                              ? "bg-emerald-50 border border-emerald-200 text-emerald-950"
                              : "bg-slate-100 text-slate-800"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-0.5">
                            <span className="font-extrabold text-[11px] flex items-center gap-1">
                              {rep.role === "developer" && (
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              )}
                              {rep.author}
                              <span className="font-semibold opacity-70">
                                ({rep.role === "developer" ? "Desenvolvedor" : "Testador"})
                              </span>
                            </span>
                            <span className="text-[10px] opacity-60">
                              {new Date(rep.createdAt).toLocaleString("pt-BR")}
                            </span>
                          </div>
                          <p className="whitespace-pre-wrap">{rep.message}</p>
                        </div>
                      ))}

                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={draft}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({
                              ...prev,
                              [msg.id]: e.target.value,
                            }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && draft.trim()) {
                              e.preventDefault();
                              onAddReply(msg.id, {
                                author: isTechnicianMode
                                  ? "Equipe Dev / Técnica"
                                  : senderName.trim() || "Testador Remoto",
                                role: isTechnicianMode ? "developer" : "tester",
                                message: draft.trim(),
                              });
                              setReplyDrafts((prev) => ({ ...prev, [msg.id]: "" }));
                            }
                          }}
                          placeholder={
                            isTechnicianMode
                              ? "Responder como Desenvolvedor / Técnica..."
                              : "Adicionar comentário ou retorno do teste..."
                          }
                          className="flex-1 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:outline-none focus:bg-white focus:border-unb-blue"
                        />
                        <button
                          type="button"
                          disabled={!draft.trim()}
                          onClick={() => {
                            if (!draft.trim()) return;
                            onAddReply(msg.id, {
                              author: isTechnicianMode
                                ? "Equipe Dev / Técnica"
                                : senderName.trim() || "Testador Remoto",
                              role: isTechnicianMode ? "developer" : "tester",
                              message: draft.trim(),
                            });
                            setReplyDrafts((prev) => ({ ...prev, [msg.id]: "" }));
                          }}
                          className="p-2 rounded-xl bg-slate-900 hover:bg-unb-blue disabled:opacity-40 text-white transition-all"
                          title="Enviar resposta"
                        >
                          <Send className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Lightbox para Ampliar Prints */}
      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-[70] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl max-h-[90vh] bg-white rounded-2xl overflow-hidden shadow-2xl"
          >
            <div className="flex items-center justify-between px-4 py-2.5 bg-slate-900 text-white text-xs font-bold">
              <span className="truncate">{lightboxImage.name}</span>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                className="p-1 rounded-lg hover:bg-white/15"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={lightboxImage.url}
              alt={lightboxImage.name}
              className="max-h-[80vh] w-auto mx-auto object-contain bg-slate-100"
            />
          </div>
        </div>
      )}
    </section>
  );
}
