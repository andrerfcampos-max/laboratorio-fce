"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import { LabItem, LabLocation } from "@/types/lab";
import { X, Printer, QrCode, CheckSquare, Square, Search } from "lucide-react";
import { normalizeText } from "@/lib/utils";

interface QRLabelCenterModalProps {
  isOpen: boolean;
  items: LabItem[];
  locations: LabLocation[];
  preselectedItem?: LabItem | null;
  onClose: () => void;
}

export function QRLabelCenterModal({
  isOpen,
  items,
  locations,
  preselectedItem,
  onClose,
}: QRLabelCenterModalProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    preselectedItem ? [preselectedItem.id] : items.slice(0, 6).map((i) => i.id)
  );
  const [filterText, setFilterText] = useState("");

  React.useEffect(() => {
    if (preselectedItem) {
      setSelectedIds([preselectedItem.id]);
    } else if (selectedIds.length === 0) {
      setSelectedIds(items.slice(0, 6).map((i) => i.id));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preselectedItem, isOpen]);

  if (!isOpen) return null;

  const filteredList = items.filter((item) => {
    if (!filterText) return true;
    const q = normalizeText(filterText);
    return (
      normalizeText(item.name).includes(q) ||
      normalizeText(item.code).includes(q)
    );
  });

  const toggleItem = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const selectedItems = items.filter((i) => selectedIds.includes(i.id));
  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : "https://lab-alimentos-fce.vercel.app";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white w-full max-w-4xl max-h-[92vh] rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden"
      >
        {/* Top Bar */}
        <div className="px-5 py-4 unb-hero-mesh text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold">
                Central de Etiquetas QR Code — FCE/UnB
              </h2>
              <p className="text-xs text-sky-100">
                Selecione os frascos ou equipamentos para gerar a folha padronizada de impressão
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              disabled={selectedItems.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-white shadow-md transition-all"
            >
              <Printer className="w-4 h-4" />
              Imprimir ({selectedItems.length})
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-slate-200">
          {/* Coluna Esquerda: Seletor de Itens */}
          <div className="md:col-span-5 p-4 flex flex-col max-h-[340px] md:max-h-[72vh]">
            <div className="relative mb-3">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Filtrar item ou código..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-unb-green/30"
              />
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500 mb-2 px-1">
              <span>{selectedIds.length} selecionado(s)</span>
              <div className="space-x-2">
                <button
                  onClick={() =>
                    setSelectedIds(filteredList.slice(0, 12).map((i) => i.id))
                  }
                  className="text-unb-blue font-semibold hover:underline"
                >
                  Selecionar 12
                </button>
                <button
                  onClick={() => setSelectedIds([])}
                  className="text-slate-500 hover:underline"
                >
                  Limpar
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-1 pr-1">
              {filteredList.map((item) => {
                const checked = selectedIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    onClick={() => toggleItem(item.id)}
                    className={`w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center gap-2 transition-colors ${
                      checked
                        ? "bg-unb-greenSoft/70 text-unb-green font-semibold"
                        : "hover:bg-slate-50 text-slate-700"
                    }`}
                  >
                    {checked ? (
                      <CheckSquare className="w-4 h-4 text-unb-green shrink-0" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-300 shrink-0" />
                    )}
                    <span className="font-mono text-[10px] text-slate-500 shrink-0">
                      {item.code}
                    </span>
                    <span className="truncate">
                      {item.name} ({item.presentation})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Coluna Direita: Pré-visualização da Folha A4 Imprimível */}
          <div className="md:col-span-7 p-4 sm:p-5 bg-slate-50 overflow-y-auto max-h-[72vh]">
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
              Pré-visualização de Etiquetas Padronizadas (UnB / FCE)
            </div>

            <div
              id="printable-qr-sheet"
              className="grid grid-cols-1 sm:grid-cols-2 gap-3"
            >
              {selectedItems.map((item) => {
                const loc = locations.find((l) => l.id === item.locationId);
                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-xl border-2 border-slate-800 p-3 flex items-center gap-3 shadow-sm"
                  >
                    <div className="shrink-0 p-1 bg-white border border-slate-200 rounded">
                      <QRCodeSVG
                        value={`${origin}?item=${encodeURIComponent(item.code)}`}
                        size={64}
                        level="M"
                        fgColor="#003366"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1 border-b border-slate-200 pb-0.5 mb-1">
                        <span className="text-[9px] font-extrabold uppercase tracking-wider text-unb-green">
                          FCE/UnB • Tec. Alimentos
                        </span>
                        <span className="font-mono text-[10px] font-black text-unb-blue">
                          {item.code}
                        </span>
                      </div>
                      <div className="text-xs font-extrabold text-slate-900 truncate">
                        {item.name}
                      </div>
                      <div className="text-[10px] text-slate-600 truncate">
                        {item.presentation} • {item.chemicalNature}
                      </div>
                      <div className="mt-1 inline-block font-mono text-[10px] font-black bg-slate-900 text-white px-1.5 py-0.5 rounded">
                        END: {loc?.code || "N/D"}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {selectedItems.length === 0 && (
              <div className="text-center py-12 text-xs text-slate-400">
                Selecione ao menos um item à esquerda para gerar etiquetas.
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
