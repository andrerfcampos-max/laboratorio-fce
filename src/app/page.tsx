"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  INITIAL_ALERTS,
  INITIAL_ITEMS,
  INITIAL_LOCATIONS,
  MAP_ZONES,
} from "@/data/seedData";
import {
  DevFeedbackMessage,
  DevFeedbackStatus,
  ItemCategory,
  LabAlert,
  LabItem,
  LabLocation,
  PracticalKit,
} from "@/types/lab";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { normalizeText } from "@/lib/utils";
import { LabFloorPlan } from "@/components/LabFloorPlan";
import { ItemCard } from "@/components/ItemCard";
import { ItemTable, CatalogSortOrder } from "@/components/ItemTable";
import { ItemDetailModal } from "@/components/ItemDetailModal";
import { QRLabelCenterModal } from "@/components/QRLabelCenterModal";
import { QuickAlertModal } from "@/components/QuickAlertModal";
import { ItemFormModal } from "@/components/ItemFormModal";
import { PracticalKitsSection } from "@/components/PracticalKitsSection";
import { TechnicianPanel } from "@/components/TechnicianPanel";
import { DevFeedbackPanel } from "@/components/DevFeedbackPanel";
import {
  Search,
  FlaskConical,
  Cpu,
  Beaker,
  Compass,
  QrCode,
  ShieldCheck,
  BookOpenCheck,
  Sparkles,
  X,
  Lock,
  Unlock,
  Bell,
  CheckCircle2,
  SlidersHorizontal,
  Award,
  MessageSquarePlus,
  LayoutGrid,
  List,
  ArrowUpDown,
} from "lucide-react";

const STORAGE_ITEMS_KEY = "fce_unb_lab_items_v2";
const STORAGE_LOCATIONS_KEY = "fce_unb_lab_locations_v2";
const STORAGE_ALERTS_KEY = "fce_unb_lab_alerts_v1";
const STORAGE_DEV_FEEDBACK_KEY = "fce_unb_lab_dev_feedback_v1";
const STORAGE_VIEW_MODE_KEY = "fce_unb_catalog_view_mode_v1";

type CatalogViewMode = "cards" | "list";

type QuickFilter =
  | "all"
  | "unitary"
  | "hazards"
  | "culture_media"
  | "controlled"
  | "attention";

export default function LabSystemPage() {
  const [items, setItems] = useState<LabItem[]>(INITIAL_ITEMS);
  const [locations, setLocations] = useState<LabLocation[]>(INITIAL_LOCATIONS);
  const [alerts, setAlerts] = useState<LabAlert[]>(INITIAL_ALERTS);
  const [isSyncingSheets, setIsSyncingSheets] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  // Busca e Filtros
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<"all" | ItemCategory>(
    "all"
  );
  const [quickFilter, setQuickFilter] = useState<QuickFilter>("all");
  const [selectedSector, setSelectedSector] = useState<string>("all");
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [activeKit, setActiveKit] = useState<PracticalKit | null>(null);

  // Painéis Visuais
  const [showFloorPlan, setShowFloorPlan] = useState(true);
  const [showPracticalKits, setShowPracticalKits] = useState(false);
  const [showDevFeedback, setShowDevFeedback] = useState(false);
  const [isTechnicianMode, setIsTechnicianMode] = useState(false);
  const [devFeedbacks, setDevFeedbacks] = useState<DevFeedbackMessage[]>([]);
  const [viewMode, setViewMode] = useState<CatalogViewMode>("cards");
  const [sortOrder, setSortOrder] = useState<CatalogSortOrder>("default");

  // Modais e Destaques
  const [detailItem, setDetailItem] = useState<LabItem | null>(null);
  const [highlightedMapItem, setHighlightedMapItem] = useState<LabItem | null>(
    null
  );
  const [alertTargetItem, setAlertTargetItem] = useState<LabItem | null>(null);
  const [isQRModalOpen, setIsQRModalOpen] = useState(false);
  const [qrPreselectedItem, setQrPreselectedItem] = useState<LabItem | null>(
    null
  );
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<LabItem | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const mapSectionRef = useRef<HTMLDivElement>(null);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Hidratação do localStorage + suporte a deep-link via QR Code (?item=FCE-R-0001)
  useEffect(() => {
    try {
      const savedItems = localStorage.getItem(STORAGE_ITEMS_KEY);
      if (savedItems) {
        const parsed = JSON.parse(savedItems);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setItems(parsed);
        }
      }
      const savedLocations = localStorage.getItem(STORAGE_LOCATIONS_KEY);
      if (savedLocations) {
        const parsedLocs = JSON.parse(savedLocations);
        if (Array.isArray(parsedLocs) && parsedLocs.length > 0) {
          setLocations(parsedLocs);
        }
      }
      const savedAlerts = localStorage.getItem(STORAGE_ALERTS_KEY);
      if (savedAlerts) {
        const parsedAlerts = JSON.parse(savedAlerts);
        if (Array.isArray(parsedAlerts)) {
          setAlerts(parsedAlerts);
        }
      }
      const savedFeedbacks = localStorage.getItem(STORAGE_DEV_FEEDBACK_KEY);
      if (savedFeedbacks) {
        const parsedFeedbacks = JSON.parse(savedFeedbacks);
        if (Array.isArray(parsedFeedbacks)) {
          setDevFeedbacks(parsedFeedbacks);
        }
      }
      const savedViewMode = localStorage.getItem(STORAGE_VIEW_MODE_KEY);
      if (savedViewMode === "list" || savedViewMode === "cards") {
        setViewMode(savedViewMode);
        if (savedViewMode === "list") {
          setSortOrder("name_asc");
        }
      }
    } catch {
      // ignora erro de storage privado
    }
    setHydrated(true);
  }, []);

  // Sincronização inicial das mensagens ao desenvolvedor via Supabase (quando configurado)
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

  useEffect(() => {
    if (!hydrated || isSupabaseConfigured) return;
    try {
      localStorage.setItem(STORAGE_DEV_FEEDBACK_KEY, JSON.stringify(devFeedbacks));
    } catch {
      // ignore
    }
  }, [devFeedbacks, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_ITEMS_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_LOCATIONS_KEY, JSON.stringify(locations));
    } catch {
      // ignore
    }
  }, [locations, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_ALERTS_KEY, JSON.stringify(alerts));
    } catch {
      // ignore
    }
  }, [alerts, hydrated]);

  // Deep-link de leitura de QR Code (?item=FCE-R-0035) e atalho Ctrl+K
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const itemCode = params.get("item");
      if (itemCode) {
        const found = items.find(
          (i) => i.code.toLowerCase() === itemCode.toLowerCase()
        );
        if (found) {
          setDetailItem(found);
        }
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  const locationMap = useMemo(() => {
    const map: Record<string, LabLocation> = {};
    for (const loc of locations) map[loc.id] = loc;
    return map;
  }, [locations]);

  const sectors = useMemo(() => {
    return Array.from(new Set(locations.map((l) => l.sector)));
  }, [locations]);

  // Métricas Globais Ao Vivo
  const stats = useMemo(() => {
    const reagents = items.filter((i) => i.category === "reagent");
    const equipments = items.filter((i) => i.category === "equipment");
    const glassware = items.filter((i) => i.category === "glassware");
    const totalFlasks = reagents.reduce((sum, r) => sum + r.quantity, 0);
    const pendingAlerts = alerts.filter((a) => !a.resolved).length;
    return {
      totalItems: items.length,
      reagentCount: reagents.length,
      totalFlasks,
      equipmentCount: equipments.length,
      glasswareCount: glassware.length,
      pendingAlerts,
    };
  }, [items, alerts]);

  // Filtragem Inteligente Tolerante a Acentos, Fórmulas e Códigos
  const filteredItems = useMemo(() => {
    const q = normalizeText(searchQuery);

    return items.filter((item) => {
      const loc = locationMap[item.locationId];

      if (activeCategory !== "all" && item.category !== activeCategory) {
        return false;
      }

      if (activeKit && !activeKit.itemCodes.includes(item.code)) {
        return false;
      }

      if (selectedZoneId && loc?.mapZoneId !== selectedZoneId) {
        return false;
      }

      if (selectedSector !== "all" && loc?.sector !== selectedSector) {
        return false;
      }

      if (quickFilter === "unitary") {
        if (!(item.category === "reagent" && item.quantity === 1)) return false;
      } else if (quickFilter === "hazards") {
        if (item.ghsHazards.length === 0) return false;
      } else if (quickFilter === "culture_media") {
        if (!normalizeText(item.chemicalNature).includes("meio de cultura"))
          return false;
      } else if (quickFilter === "controlled") {
        if (!item.isControlled) return false;
      } else if (quickFilter === "attention") {
        if (
          item.status !== "low_stock" &&
          item.status !== "maintenance" &&
          item.status !== "empty"
        ) {
          return false;
        }
      }

      if (!q) return true;

      const searchable = normalizeText(
        [
          item.name,
          item.code,
          item.presentation,
          item.purityOrBrand,
          item.synonyms,
          item.casNumber,
          item.patrimonyUnb,
          item.chemicalNature,
          item.observations,
          loc?.code,
          loc?.furniture,
          loc?.subdivision,
          loc?.sector,
        ]
          .filter(Boolean)
          .join(" ")
      );

      return q.split(/\s+/).every((token) => searchable.includes(token));
    });
  }, [
    items,
    locationMap,
    activeCategory,
    activeKit,
    selectedZoneId,
    selectedSector,
    quickFilter,
    searchQuery,
  ]);

  const displayedItems = useMemo(() => {
    if (sortOrder === "default") return filteredItems;
    const copy = [...filteredItems];
    if (sortOrder === "name_asc") {
      copy.sort((a, b) =>
        a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" })
      );
    } else if (sortOrder === "name_desc") {
      copy.sort((a, b) =>
        b.name.localeCompare(a.name, "pt-BR", { sensitivity: "base" })
      );
    } else if (sortOrder === "code_asc") {
      copy.sort((a, b) =>
        a.code.localeCompare(b.code, "pt-BR", {
          numeric: true,
          sensitivity: "base",
        })
      );
    }
    return copy;
  }, [filteredItems, sortOrder]);

  const handleChangeViewMode = (mode: CatalogViewMode) => {
    setViewMode(mode);
    if (mode === "list" && sortOrder === "default") {
      setSortOrder("name_asc");
    }
    try {
      localStorage.setItem(STORAGE_VIEW_MODE_KEY, mode);
    } catch {
      // ignora erro de storage privado
    }
  };

  const handleToggleNameSort = () => {
    setSortOrder((prev) => (prev === "name_asc" ? "name_desc" : "name_asc"));
  };

  // Ações Principais
  const handleLocateOnMap = (item: LabItem) => {
    const loc = locationMap[item.locationId];
    setShowFloorPlan(true);
    setHighlightedMapItem(item);
    if (loc) {
      setSelectedZoneId(loc.mapZoneId);
    }
    setTimeout(() => {
      mapSectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 80);
  };

  const handleSaveItem = (saved: LabItem) => {
    setItems((prev) => {
      const exists = prev.some((i) => i.id === saved.id);
      if (exists) {
        triggerToast(`Item ${saved.code} (${saved.name}) atualizado com sucesso!`);
        return prev.map((i) => (i.id === saved.id ? saved : i));
      }
      triggerToast(`Novo item ${saved.code} (${saved.name}) cadastrado!`);
      return [saved, ...prev];
    });
  };

  const handleDeleteItem = (itemId: string) => {
    setItems((prev) => prev.filter((i) => i.id !== itemId));
    triggerToast("Item removido do inventário.");
  };

  const handleCreateAlert = (
    data: Omit<LabAlert, "id" | "resolved" | "createdAt">
  ) => {
    const newAlert: LabAlert = {
      ...data,
      id: `alert-${Date.now()}`,
      resolved: false,
      createdAt: "Agora mesmo",
    };
    setAlerts((prev) => [newAlert, ...prev]);
    triggerToast("Aviso registrado para a técnica do laboratório!");
  };

  const handleResolveAlert = (alertId: string) => {
    setAlerts((prev) =>
      prev.map((a) => (a.id === alertId ? { ...a, resolved: true } : a))
    );
    triggerToast("Chamado marcado como resolvido!");
  };

  const handleResetDemoData = () => {
    setItems(INITIAL_ITEMS);
    setLocations(INITIAL_LOCATIONS);
    setAlerts(INITIAL_ALERTS);
    localStorage.removeItem(STORAGE_ITEMS_KEY);
    localStorage.removeItem(STORAGE_LOCATIONS_KEY);
    localStorage.removeItem(STORAGE_ALERTS_KEY);
    triggerToast("Catálogo restaurado para a base oficial da FCE/UnB.");
  };

  const handleSyncSheets = async () => {
    if (isSyncingSheets) return;
    setIsSyncingSheets(true);
    try {
      const res = await fetch("/api/sync-sheets", { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        triggerToast(
          `Erro ao sincronizar planilha: ${data.error || "verifique as credenciais."}`
        );
        return;
      }
      if (Array.isArray(data.items) && data.items.length > 0) {
        setItems(data.items);
      }
      if (Array.isArray(data.locations) && data.locations.length > 0) {
        setLocations(data.locations);
      }
      triggerToast(
        `Planilha sincronizada: ${data.stats?.reagentsCount ?? 0} reagentes (${data.stats?.reagentsFlasks ?? 0} frascos) e ${data.stats?.cabinetsCount ?? 0} armários!`
      );
    } catch {
      triggerToast("Falha de rede ao sincronizar com a planilha oficial.");
    } finally {
      setIsSyncingSheets(false);
    }
  };

  const clearAllFilters = () => {
    setSearchQuery("");
    setActiveCategory("all");
    setQuickFilter("all");
    setSelectedSector("all");
    setSelectedZoneId(null);
    setActiveKit(null);
    setHighlightedMapItem(null);
  };

  const hasActiveFilters =
    Boolean(searchQuery) ||
    activeCategory !== "all" ||
    quickFilter !== "all" ||
    selectedSector !== "all" ||
    Boolean(selectedZoneId) ||
    Boolean(activeKit);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Toast de Feedback Fluido */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -24 }}
            className="fixed top-4 right-4 z-[60] bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-2xl border border-white/10 flex items-center gap-2.5 text-xs font-bold"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* =====================================================================
          HERO INSTITUCIONAL UnB / FCE
      ===================================================================== */}
      <header className="unb-hero-mesh text-white relative overflow-hidden">
        <div className="lab-grid-overlay absolute inset-0 pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-8 sm:pb-10">
          {/* Barra Superior Institucional */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-6 border-b border-white/10">
            <div className="flex items-center gap-3">
              {/* Emblema Estilizado UnB / Lab */}
              <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center shadow-lg">
                <FlaskConical className="w-6 h-6 text-emerald-300" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-widest text-emerald-300">
                    Universidade de Brasília • FCE
                  </span>
                  <span className="hidden sm:inline-block w-1 h-1 rounded-full bg-white/40" />
                  <span className="hidden sm:inline-block text-[11px] text-sky-100 font-medium">
                    Faculdade de Ceilândia
                  </span>
                </div>
                <h1 className="text-lg sm:text-2xl font-black tracking-tight leading-tight">
                  Laboratório de Tecnologia de Alimentos
                </h1>
              </div>
            </div>

            {/* Botões de Modo & Ferramentas Rápidas */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setQrPreselectedItem(null);
                  setIsQRModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/20 border border-white/15 backdrop-blur transition-all"
                title="Abrir gerador de etiquetas QR Code"
              >
                <QrCode className="w-4 h-4 text-emerald-300" />
                <span className="hidden sm:inline">Etiquetas QR</span>
              </button>

              <button
                onClick={() => {
                  const next = !isTechnicianMode;
                  setIsTechnicianMode(next);
                  triggerToast(
                    next
                      ? "Modo Gestão Técnica ativado (edição e controle liberados)."
                      : "Modo Consulta Aberta ativado (visão do aluno/usuário)."
                  );
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all shadow-sm ${
                  isTechnicianMode
                    ? "bg-emerald-400 text-slate-950 hover:bg-emerald-300"
                    : "bg-white text-unb-blue hover:bg-sky-50"
                }`}
              >
                {isTechnicianMode ? (
                  <>
                    <Unlock className="w-3.5 h-3.5" />
                    Gestão Técnica Ativa
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    Acesso Técnica
                  </>
                )}
                {stats.pendingAlerts > 0 && (
                  <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-black bg-amber-500 text-white">
                    {stats.pendingAlerts}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Sub-hero: Proposta de Valor + KPIs ao vivo */}
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-emerald-200">
                <Sparkles className="w-3.5 h-3.5" />
                Mapeamento Inteligente de Bancadas, Armários e Segurança GHS
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-snug">
                Encontre qualquer reagente, equipamento ou vidraria em segundos.
              </h2>
              <p className="text-xs sm:text-sm text-sky-100/90 max-w-2xl leading-relaxed">
                Consulte o endereço exato por código, visualize na planta baixa interativa do laboratório, confira riscos químicos e apoie a rotina acadêmica da FCE/UnB.
              </p>
            </div>

            {/* Mini-cards de indicadores em vidro */}
            <div className="lg:col-span-5 grid grid-cols-3 gap-2.5">
              <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-3.5">
                <div className="text-[11px] text-sky-100 font-semibold">
                  Reagentes
                </div>
                <div className="text-2xl font-black mt-0.5">
                  {stats.reagentCount}
                </div>
                <div className="text-[11px] text-emerald-300 font-semibold">
                  {stats.totalFlasks} frascos
                </div>
              </div>

              <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-3.5">
                <div className="text-[11px] text-sky-100 font-semibold">
                  Equipamentos
                </div>
                <div className="text-2xl font-black mt-0.5">
                  {stats.equipmentCount}
                </div>
                <div className="text-[11px] text-sky-200 font-semibold">
                  Mapeados
                </div>
              </div>

              <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-3.5">
                <div className="text-[11px] text-sky-100 font-semibold">
                  Vidrarias
                </div>
                <div className="text-2xl font-black mt-0.5">
                  {stats.glasswareCount}
                </div>
                <div className="text-[11px] text-emerald-200 font-semibold">
                  Padronizadas
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* =====================================================================
          BARRA DE BUSCA SPOTLIGHT FIXA (MOBILE-FIRST)
      ===================================================================== */}
      <div className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 space-y-2.5">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            {/* Input de Busca Instantânea */}
            <div className="relative flex-1">
              <Search className="w-5 h-5 text-unb-blue absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar reagente, sigla (KOH, NaCl), código (FCE-R-0035), armário ou equipamento..."
                className="w-full pl-11 pr-20 py-3 rounded-xl bg-slate-100/90 focus:bg-white border border-slate-200 focus:border-unb-green focus:outline-none focus:ring-4 focus:ring-unb-green/15 text-sm font-medium text-slate-900 placeholder:text-slate-400 transition-all"
              />
              {searchQuery ? (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg bg-slate-200/80 hover:bg-slate-300 text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              ) : (
                <span className="hidden md:inline-block absolute right-3.5 top-1/2 -translate-y-1/2 font-mono text-[11px] font-semibold text-slate-400 bg-white px-2 py-0.5 rounded border border-slate-200">
                  Ctrl K
                </span>
              )}
            </div>

            {/* Botões de Alternância da Planta Baixa, Kits de Aula e Mensagem ao Dev */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => {
                  if (showDevFeedback) {
                    setShowDevFeedback(false);
                    setShowFloorPlan(true);
                  } else {
                    setShowFloorPlan((v) => !v);
                  }
                }}
                className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-all ${
                  !showDevFeedback && showFloorPlan
                    ? "bg-unb-blue text-white border-unb-blue shadow-sm"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
              >
                <Compass className="w-4 h-4" />
                Planta do Lab
              </button>

              <button
                onClick={() => {
                  if (showDevFeedback) {
                    setShowDevFeedback(false);
                    setShowPracticalKits(true);
                  } else {
                    setShowPracticalKits((v) => !v);
                  }
                }}
                className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-all ${
                  !showDevFeedback && (showPracticalKits || activeKit)
                    ? "bg-unb-green text-white border-unb-green shadow-sm"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
              >
                <BookOpenCheck className="w-4 h-4" />
                Kits de Aula
              </button>

              <button
                onClick={() => setShowDevFeedback((v) => !v)}
                className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-all ${
                  showDevFeedback
                    ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
                title="Abrir aba de Mensagem ao Desenvolvedor"
              >
                <MessageSquarePlus className="w-4 h-4 text-emerald-500" />
                <span>Msg. ao Dev</span>
                {devFeedbacks.filter(
                  (m) => m.status === "open" || m.status === "in_progress"
                ).length > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] font-black bg-amber-500 text-white">
                    {
                      devFeedbacks.filter(
                        (m) => m.status === "open" || m.status === "in_progress"
                      ).length
                    }
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Abas de Categoria + Filtros Rápidos */}
          <div className="flex items-center justify-between gap-3 overflow-x-auto pb-0.5 no-scrollbar">
            <div className="flex items-center gap-1.5 shrink-0">
              {(
                [
                  { id: "all", label: `Todos (${stats.totalItems})`, icon: null },
                  {
                    id: "reagent",
                    label: `Reagentes (${stats.reagentCount})`,
                    icon: FlaskConical,
                  },
                  {
                    id: "equipment",
                    label: `Equipamentos (${stats.equipmentCount})`,
                    icon: Cpu,
                  },
                  {
                    id: "glassware",
                    label: `Vidrarias (${stats.glasswareCount})`,
                    icon: Beaker,
                  },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = activeCategory === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveCategory(tab.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      active
                        ? "bg-slate-900 text-white shadow-sm"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                    }`}
                  >
                    {Icon && <Icon className="w-3.5 h-3.5" />}
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Chips de Filtro Rápido Químico/Operacional */}
            <div className="flex items-center gap-1.5 shrink-0">
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400 mr-0.5 hidden sm:block" />
              {(
                [
                  { id: "culture_media", label: "Meios de Cultura" },
                  { id: "hazards", label: "Com Risco GHS" },
                  { id: "controlled", label: "Controlados" },
                  { id: "unitary", label: "Frasco Único (1 un)" },
                  { id: "attention", label: "Estoque Baixo / Manut." },
                ] as const
              ).map((chip) => {
                const active = quickFilter === chip.id;
                return (
                  <button
                    key={chip.id}
                    onClick={() =>
                      setQuickFilter(active ? "all" : chip.id)
                    }
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all ${
                      active
                        ? "bg-unb-greenSoft border-unb-green text-unb-green font-bold"
                        : "bg-white border-slate-200 text-slate-600 hover:border-slate-300"
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}

              <select
                value={selectedSector}
                onChange={(e) => setSelectedSector(e.target.value)}
                className="px-2.5 py-1 rounded-full text-[11px] font-semibold border border-slate-200 bg-white text-slate-700 focus:outline-none"
              >
                <option value="all">Todos os Setores</option>
                {sectors.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================================
          CONTEÚDO PRINCIPAL
      ===================================================================== */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Painel Exclusivo da Técnica (quando ativado) */}
        <AnimatePresence>
          {!showDevFeedback && isTechnicianMode && (
            <motion.section
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
            >
              <TechnicianPanel
                items={items}
                locations={locations}
                alerts={alerts}
                onAddNewItem={() => {
                  setEditingItem(null);
                  setIsFormModalOpen(true);
                }}
                onOpenQRLabelCenter={() => {
                  setQrPreselectedItem(null);
                  setIsQRModalOpen(true);
                }}
                onResolveAlert={handleResolveAlert}
                onEditAlertItem={(itemId) => {
                  const target = items.find((i) => i.id === itemId);
                  if (target) {
                    setEditingItem(target);
                    setIsFormModalOpen(true);
                  }
                }}
                onResetDemoData={handleResetDemoData}
                onSyncSheets={handleSyncSheets}
                isSyncingSheets={isSyncingSheets}
              />
            </motion.section>
          )}
        </AnimatePresence>

        {/* Aba de Mensagem ao Desenvolvedor (Feedback Contínuo) */}
        <AnimatePresence>
          {showDevFeedback && (
            <motion.section
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
            >
              <DevFeedbackPanel
                messages={devFeedbacks}
                isTechnicianMode={isTechnicianMode}
                currentContextSummary={`Categoria: ${activeCategory} | Filtro: ${quickFilter} | Setor: ${selectedSector}${searchQuery ? ` | Busca: "${searchQuery}"` : ""}`}
                onNotify={triggerToast}
                onClose={() => setShowDevFeedback(false)}
                onCreateMessage={async (newMsg) => {
                  setDevFeedbacks((prev) => [newMsg, ...prev]);
                  if (isSupabaseConfigured && supabase) {
                    const { error } = await supabase.from("dev_feedback").insert({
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
                    if (error) {
                      triggerToast(
                        "Salvo localmente, mas houve erro ao sincronizar com o Supabase."
                      );
                    }
                  }
                }}
                onUpdateStatus={async (id, status: DevFeedbackStatus) => {
                  const now = new Date().toISOString();
                  setDevFeedbacks((prev) =>
                    prev.map((m) =>
                      m.id === id ? { ...m, status, updatedAt: now } : m
                    )
                  );
                  if (isSupabaseConfigured && supabase) {
                    await supabase
                      .from("dev_feedback")
                      .update({ status, updated_at: now })
                      .eq("id", id);
                  }
                  triggerToast("Status do relato atualizado.");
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
            </motion.section>
          )}
        </AnimatePresence>

        {/* Seção de Kits de Aulas Práticas (Docentes) */}
        <AnimatePresence>
          {!showDevFeedback && (showPracticalKits || activeKit) && (
            <motion.section
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
            >
              <PracticalKitsSection
                items={items}
                activeKitId={activeKit?.id || null}
                onSelectKit={(kit) => setActiveKit(kit)}
              />
            </motion.section>
          )}
        </AnimatePresence>

        {/* Seção Planta Baixa Interativa do Laboratório */}
        <AnimatePresence>
          {!showDevFeedback && showFloorPlan && (
            <motion.section
              ref={mapSectionRef}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
            >
              <LabFloorPlan
                items={items}
                locations={locations}
                selectedZoneId={selectedZoneId}
                highlightedItem={highlightedMapItem}
                onSelectZone={(zoneId) => {
                  setSelectedZoneId(zoneId);
                  if (!zoneId) setHighlightedMapItem(null);
                }}
              />
            </motion.section>
          )}
        </AnimatePresence>

        {/* Cabeçalho de Resultados e Filtros Ativos */}
        {!showDevFeedback && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                Catálogo Mapeado ({filteredItems.length}{" "}
                {filteredItems.length === 1 ? "item encontrado" : "itens encontrados"})
              </h2>

              {selectedZoneId && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-unb-blue text-white">
                  Zona:{" "}
                  {MAP_ZONES.find((z) => z.id === selectedZoneId)?.shortLabel}
                  <button
                    onClick={() => {
                      setSelectedZoneId(null);
                      setHighlightedMapItem(null);
                    }}
                    className="ml-1 hover:text-sky-200"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              )}

              {activeKit && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-unb-green text-white">
                  {activeKit.title}
                  <button
                    onClick={() => setActiveKit(null)}
                    className="ml-1 hover:text-emerald-200"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {hasActiveFilters && (
                <button
                  onClick={clearAllFilters}
                  className="text-xs font-bold text-unb-blue hover:underline flex items-center gap-1 mr-1"
                >
                  <X className="w-3.5 h-3.5" />
                  Limpar todos os filtros
                </button>
              )}

              {/* Ordenação */}
              <div className="inline-flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 shadow-sm">
                <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                <select
                  aria-label="Ordenar catálogo"
                  value={sortOrder}
                  onChange={(e) =>
                    setSortOrder(e.target.value as CatalogSortOrder)
                  }
                  className="text-xs font-semibold text-slate-700 bg-transparent focus:outline-none cursor-pointer"
                >
                  <option value="default">Ordem padrão</option>
                  <option value="name_asc">Nome (A–Z)</option>
                  <option value="name_desc">Nome (Z–A)</option>
                  <option value="code_asc">Código</option>
                </select>
              </div>

              {/* Alternador Cards / Lista */}
              <div
                className="inline-flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/80"
                role="group"
                aria-label="Modo de visualização do catálogo"
              >
                <button
                  type="button"
                  onClick={() => handleChangeViewMode("cards")}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                    viewMode === "cards"
                      ? "bg-white text-unb-green shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  Cards
                </button>
                <button
                  type="button"
                  onClick={() => handleChangeViewMode("list")}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                    viewMode === "list"
                      ? "bg-white text-unb-green shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                  Lista
                </button>
              </div>
            </div>
          </div>

          {/* Grid Responsiva de Cartões ou Lista em Tabela */}
          {displayedItems.length > 0 ? (
            viewMode === "list" ? (
              <ItemTable
                items={displayedItems}
                locationMap={locationMap}
                isTechnicianMode={isTechnicianMode}
                sortOrder={sortOrder}
                onToggleNameSort={handleToggleNameSort}
                onOpenDetails={(it) => setDetailItem(it)}
                onLocateOnMap={handleLocateOnMap}
                onReportAlert={(it) => setAlertTargetItem(it)}
                onEditItem={(it) => {
                  setEditingItem(it);
                  setIsFormModalOpen(true);
                }}
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {displayedItems.map((item) => (
                  <ItemCard
                    key={item.id}
                    item={item}
                    location={locationMap[item.locationId]}
                    isTechnicianMode={isTechnicianMode}
                    onOpenDetails={(it) => setDetailItem(it)}
                    onLocateOnMap={handleLocateOnMap}
                    onReportAlert={(it) => setAlertTargetItem(it)}
                    onEditItem={(it) => {
                      setEditingItem(it);
                      setIsFormModalOpen(true);
                    }}
                  />
                ))}
              </div>
            )
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <Search className="w-6 h-6" />
              </div>
              <h3 className="text-base font-extrabold text-slate-800">
                Nenhum item encontrado para esta combinação de busca
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Tente buscar por parte do nome (ex.: &quot;Agar&quot;, &quot;Sulfato&quot;, &quot;Balança&quot;), pela fórmula ou limpe os filtros ativos.
              </p>
              <button
                onClick={clearAllFilters}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-unb-green text-white hover:bg-unb-greenLight"
              >
                Ver todos os {items.length} itens do laboratório
              </button>
            </div>
          )}
        </section>
        )}
      </main>

      {/* =====================================================================
          RODAPÉ INSTITUCIONAL FCE / UnB & CRÉDITOS TÉCNICOS
      ===================================================================== */}
      <footer className="mt-12 bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-center sm:text-left">
            <div className="hidden sm:flex w-10 h-10 rounded-xl bg-unb-blueSoft text-unb-blue items-center justify-center font-black text-xs">
              UnB
            </div>
            <div>
              <div className="text-xs font-extrabold text-slate-900">
                Laboratório de Tecnologia de Alimentos — Faculdade de Ceilândia (FCE/UnB)
              </div>
              <div className="text-[11px] text-slate-500">
                Sistema Web de Mapeamento Físico, Rastreabilidade por QR Code e Segurança Química (GHS)
              </div>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gradient-to-r from-unb-greenSoft/80 to-unb-blueSoft/80 border border-unb-green/20">
            <Award className="w-4 h-4 text-unb-green shrink-0" />
            <div className="text-xs">
              <span className="text-slate-600">Desenvolvido por </span>
              <strong className="font-extrabold text-unb-blue">
                Sarah Steffany
              </strong>
              <span className="text-slate-600"> • Farmacêutica</span>
            </div>
          </div>
        </div>
      </footer>

      {/* =====================================================================
          MODAIS INTERATIVOS
      ===================================================================== */}
      <ItemDetailModal
        item={detailItem}
        location={detailItem ? locationMap[detailItem.locationId] : undefined}
        onClose={() => setDetailItem(null)}
        onLocateOnMap={handleLocateOnMap}
        onReportAlert={(it) => setAlertTargetItem(it)}
        onOpenPrintLabel={(it) => {
          setQrPreselectedItem(it);
          setIsQRModalOpen(true);
        }}
      />

      <QRLabelCenterModal
        isOpen={isQRModalOpen}
        items={items}
        locations={locations}
        preselectedItem={qrPreselectedItem}
        onClose={() => setIsQRModalOpen(false)}
      />

      <QuickAlertModal
        item={alertTargetItem}
        onClose={() => setAlertTargetItem(null)}
        onSubmitAlert={handleCreateAlert}
      />

      <ItemFormModal
        isOpen={isFormModalOpen}
        editingItem={editingItem}
        locations={locations}
        existingItems={items}
        onClose={() => setIsFormModalOpen(false)}
        onSave={handleSaveItem}
        onDelete={handleDeleteItem}
      />
    </div>
  );
}
