"use client";

import React from "react";
import { LabAlert, LabItem, LabLocation } from "@/types/lab";
import { isSupabaseConfigured } from "@/lib/supabase";
import {
  Plus,
  QrCode,
  Download,
  CheckCircle2,
  BellRing,
  RotateCcw,
  Database,
  ShieldAlert,
  PackageCheck,
  Layers,
  Pencil,
  RefreshCw,
} from "lucide-react";

interface TechnicianPanelProps {
  items: LabItem[];
  locations: LabLocation[];
  alerts: LabAlert[];
  onAddNewItem: () => void;
  onOpenQRLabelCenter: () => void;
  onResolveAlert: (alertId: string) => void;
  onEditAlertItem: (itemId: string) => void;
  onResetDemoData: () => void;
  onSyncSheets?: () => void;
  isSyncingSheets?: boolean;
}

export function TechnicianPanel({
  items,
  locations,
  alerts,
  onAddNewItem,
  onOpenQRLabelCenter,
  onResolveAlert,
  onEditAlertItem,
  onResetDemoData,
  onSyncSheets,
  isSyncingSheets = false,
}: TechnicianPanelProps) {
  const reagents = items.filter((i) => i.category === "reagent");
  const totalReagentFlasks = reagents.reduce((acc, r) => acc + r.quantity, 0);
  const unitaryReagents = reagents.filter((r) => r.quantity === 1).length;
  const multipleReagents = reagents.filter((r) => r.quantity > 1).length;
  const controlledCount = items.filter((i) => i.isControlled).length;
  const pendingAlerts = alerts.filter((a) => !a.resolved);

  const handleExportCSV = () => {
    const headers = [
      "Codigo",
      "Categoria",
      "Nome",
      "Apresentacao",
      "Pureza_Marca",
      "Quantidade",
      "Unidade",
      "Status",
      "Codigo_Endereco",
      "Setor",
      "Movel",
      "Subdivisao",
      "Natureza_Quimica",
      "Controlado",
      "Observacoes",
    ];

    const rows = items.map((item) => {
      const loc = locations.find((l) => l.id === item.locationId);
      const escape = (val: string | number | boolean | undefined) =>
        `"${String(val ?? "").replace(/"/g, '""')}"`;

      return [
        escape(item.code),
        escape(
          item.category === "reagent"
            ? "Reagente"
            : item.category === "equipment"
            ? "Equipamento"
            : "Vidraria"
        ),
        escape(item.name),
        escape(item.presentation),
        escape(item.purityOrBrand),
        escape(item.quantity),
        escape(item.unitLabel),
        escape(item.status),
        escape(loc?.code),
        escape(loc?.sector),
        escape(loc?.furniture),
        escape(loc?.subdivision),
        escape(item.chemicalNature),
        escape(item.isControlled ? "SIM" : "NAO"),
        escape(item.observations),
      ].join(";");
    });

    const csvContent = "\uFEFF" + [headers.join(";"), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "inventario_lab_tec_alimentos_fce_unb.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white rounded-2xl border-2 border-unb-green/25 shadow-glass overflow-hidden">
      {/* Top Banner Gestão */}
      <div className="px-4 sm:px-6 py-4 bg-gradient-to-r from-unb-green via-unb-teal to-unb-blue text-white flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-white/20">
              Modo Gestão Ativo
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-100">
              <Database className="w-3 h-3" />
              {isSupabaseConfigured
                ? "Conectado ao Supabase Cloud"
                : "Persistência Local Ativa (Pronto p/ chaves Supabase)"}
            </span>
          </div>
          <h3 className="text-base sm:text-lg font-extrabold mt-0.5">
            Central de Controle Técnico & Inventário Físico
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onAddNewItem}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold bg-white text-unb-green hover:bg-emerald-50 shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            Novo Item
          </button>
          <button
            onClick={onOpenQRLabelCenter}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-white/15 hover:bg-white/25 text-white transition-all"
          >
            <QrCode className="w-4 h-4" />
            Etiquetas QR
          </button>
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-white/15 hover:bg-white/25 text-white transition-all"
            title="Baixar planilha compatível com Excel"
          >
            <Download className="w-4 h-4" />
            Exportar Excel (CSV)
          </button>
          {onSyncSheets && (
            <button
              onClick={onSyncSheets}
              disabled={isSyncingSheets}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-300/95 hover:bg-amber-200 text-slate-900 shadow-sm transition-all disabled:opacity-60"
              title="Puxar atualizações em tempo real da planilha oficial do Google Sheets"
            >
              <RefreshCw
                className={`w-4 h-4 ${isSyncingSheets ? "animate-spin" : ""}`}
              />
              {isSyncingSheets ? "Sincronizando..." : "Sincronizar Planilha"}
            </button>
          )}
          <button
            onClick={onResetDemoData}
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-[11px] font-semibold bg-white/10 hover:bg-white/20 text-sky-100 transition-all"
            title="Restaurar dados iniciais do catálogo"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="p-4 sm:p-6 space-y-5">
        {/* Resumo Estatístico Fiel ao Relatório Físico */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/70">
            <div className="text-[11px] font-bold text-emerald-800 uppercase">
              Reagentes Distintos
            </div>
            <div className="text-2xl font-black text-unb-green mt-0.5">
              {reagents.length}
            </div>
            <div className="text-[11px] text-emerald-700">
              {totalReagentFlasks} frascos no total
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/70">
            <div className="text-[11px] font-bold text-amber-800 uppercase">
              Estoque Unitário (1 un)
            </div>
            <div className="text-2xl font-black text-amber-700 mt-0.5">
              {unitaryReagents}
            </div>
            <div className="text-[11px] text-amber-700">
              Prioridade p/ reposição
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-sky-50/70 border border-sky-200/70">
            <div className="text-[11px] font-bold text-unb-blue uppercase">
              Estoque Múltiplo (&gt;1)
            </div>
            <div className="text-2xl font-black text-unb-blue mt-0.5">
              {multipleReagents}
            </div>
            <div className="text-[11px] text-sky-700 flex items-center gap-1">
              <Layers className="w-3 h-3" /> Reserva garantida
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-rose-50/70 border border-rose-200/70">
            <div className="text-[11px] font-bold text-rose-800 uppercase">
              Itens Controlados
            </div>
            <div className="text-2xl font-black text-rose-700 mt-0.5">
              {controlledCount}
            </div>
            <div className="text-[11px] text-rose-700 flex items-center gap-1">
              <ShieldAlert className="w-3 h-3" /> Armário Corta-Fogo
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 col-span-2 sm:col-span-1">
            <div className="text-[11px] font-bold text-slate-600 uppercase">
              Avisos Pendentes
            </div>
            <div className="text-2xl font-black text-slate-900 mt-0.5">
              {pendingAlerts.length}
            </div>
            <div className="text-[11px] text-slate-500 flex items-center gap-1">
              <PackageCheck className="w-3 h-3" /> Reportados no lab
            </div>
          </div>
        </div>

        {/* Fila de Alertas Recebidos dos Alunos / Professores */}
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <BellRing className="w-4 h-4 text-amber-600" />
              Notificações e Chamados de Bancada ({pendingAlerts.length} aberto(s))
            </h4>
          </div>

          {pendingAlerts.length === 0 ? (
            <div className="rounded-xl bg-emerald-50/60 border border-emerald-200/70 p-4 text-xs text-emerald-800 font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              Tudo em dia! Nenhum alerta pendente reportado pelos usuários do laboratório.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {pendingAlerts.map((alert) => (
                <div
                  key={alert.id}
                  className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 flex flex-col justify-between gap-2.5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-amber-200/70 text-amber-900">
                        {alert.itemCode}
                      </span>
                      <span className="text-[10px] text-slate-500">
                        {alert.createdAt}
                      </span>
                    </div>
                    <div className="text-xs font-extrabold text-slate-900">
                      {alert.itemName}
                    </div>
                    <p className="text-xs text-slate-700 mt-1 leading-relaxed">
                      {alert.message}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-amber-200/60 flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold text-slate-500 truncate">
                      Por: {alert.reporterName} ({alert.reporterRole})
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => onEditAlertItem(alert.itemId)}
                        className="p-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200"
                        title="Editar estoque deste item"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => onResolveAlert(alert.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-unb-green text-white hover:bg-unb-greenLight"
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        Resolver
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
