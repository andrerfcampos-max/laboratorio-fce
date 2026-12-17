"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import { LabItem, LabLocation } from "@/types/lab";
import { GHSDiamond } from "./GHSBadge";
import {
  X,
  MapPin,
  ShieldCheck,
  ShieldAlert,
  Copy,
  Check,
  Printer,
  BellRing,
  Package,
  FileText,
  Sparkles,
} from "lucide-react";

interface ItemDetailModalProps {
  item: LabItem | null;
  location?: LabLocation;
  onClose: () => void;
  onLocateOnMap: (item: LabItem) => void;
  onReportAlert: (item: LabItem) => void;
  onOpenPrintLabel: (item: LabItem) => void;
}

export function ItemDetailModal({
  item,
  location,
  onClose,
  onLocateOnMap,
  onReportAlert,
  onOpenPrintLabel,
}: ItemDetailModalProps) {
  const [copied, setCopied] = useState(false);

  if (!item) return null;

  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}?item=${encodeURIComponent(item.code)}`
      : `https://lab-alimentos-fce.vercel.app?item=${item.code}`;

  const handleCopy = () => {
    if (typeof navigator !== "undefined") {
      navigator.clipboard.writeText(
        `${item.name} (${item.presentation}) — Código: ${item.code} | Endereço: ${
          location?.code || ""
        } (${location?.furniture} - ${location?.subdivision})`
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.98 }}
          transition={{ duration: 0.2 }}
          className="bg-white w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200"
        >
          {/* Header Institucional */}
          <div className="sticky top-0 z-10 unb-hero-mesh text-white px-5 sm:px-6 py-4 flex items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="font-mono text-xs font-bold bg-white/15 backdrop-blur px-2.5 py-0.5 rounded-md">
                  {item.code}
                </span>
                <span className="text-xs font-semibold bg-emerald-400/20 text-emerald-100 border border-emerald-300/30 px-2.5 py-0.5 rounded-full">
                  {item.chemicalNature}
                </span>
                {item.isControlled && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold bg-red-500/90 text-white px-2.5 py-0.5 rounded-full">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    Item Controlado
                  </span>
                )}
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold leading-snug">
                {item.name}
              </h2>
              <p className="text-xs sm:text-sm text-sky-100 mt-0.5">
                Apresentação: <strong>{item.presentation}</strong>
                {item.purityOrBrand ? ` • ${item.purityOrBrand}` : ""}
              </p>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors shrink-0"
              aria-label="Fechar ficha"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            {/* Endereço Físico Completo */}
            <div className="rounded-2xl bg-gradient-to-r from-unb-blueSoft/60 via-slate-50 to-unb-greenSoft/50 border border-unb-blue/15 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-[11px] font-bold uppercase tracking-wider text-unb-blue flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" />
                  Endereço Físico no Laboratório
                </div>
                <div className="font-mono text-lg font-black text-slate-900">
                  {location?.code || "NÃO DEFINIDO"}
                </div>
                <div className="text-xs sm:text-sm text-slate-700">
                  <span className="font-semibold">{location?.sector}</span> →{" "}
                  <span className="font-bold text-unb-green">
                    {location?.furniture}
                  </span>{" "}
                  →{" "}
                  <span className="underline decoration-unb-green/50 font-semibold">
                    {location?.subdivision}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => {
                    onClose();
                    onLocateOnMap(item);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-unb-blue text-white hover:bg-unb-blueLight shadow-sm transition-all"
                >
                  <MapPin className="w-4 h-4" />
                  Destacar na Planta
                </button>
                <button
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 transition-all"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      Copiado
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copiar
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Grade de Informações Técnicas */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                <div className="text-[11px] font-semibold text-slate-500">
                  Estoque Físico Atual
                </div>
                <div className="text-base font-extrabold text-slate-900 mt-0.5 flex items-center gap-1.5">
                  <Package className="w-4 h-4 text-unb-green" />
                  {item.quantity} {item.unitLabel}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                <div className="text-[11px] font-semibold text-slate-500">
                  {item.category === "equipment"
                    ? "Patrimônio UnB"
                    : "Registro CAS"}
                </div>
                <div className="font-mono text-sm font-bold text-slate-900 mt-1">
                  {item.patrimonyUnb || item.casNumber || "Uso geral / Mistura"}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                <div className="text-[11px] font-semibold text-slate-500">
                  Sinônimos / Siglas
                </div>
                <div className="text-xs font-semibold text-slate-800 mt-1 line-clamp-2">
                  {item.synonyms || "—"}
                </div>
              </div>
            </div>

            {/* Armazenamento & Segurança GHS */}
            <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
                <ShieldCheck className="w-4 h-4 text-unb-green" />
                Diretriz de Guarda, Manipulação e Segurança (GHS)
              </div>

              <p className="text-xs sm:text-sm text-slate-700 bg-amber-50/70 border border-amber-200/70 rounded-xl p-3 font-medium">
                {item.storageRule}
              </p>

              {item.ghsHazards.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {item.ghsHazards.map((hazard) => (
                    <div
                      key={hazard}
                      className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70"
                    >
                      <GHSDiamond hazard={hazard} size="lg" showLabel />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg font-medium">
                  <Sparkles className="w-3.5 h-3.5" />
                  Sem pictograma GHS crítico classificado (seguir Boas Práticas de Laboratório).
                </div>
              )}
            </div>

            {/* Observações */}
            <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                <FileText className="w-3.5 h-3.5" />
                Observações & Aplicações na Rotina (FCE/UnB)
              </div>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                {item.observations || "Nenhuma observação complementar cadastrada."}
              </p>
            </div>

            {/* Bloco QR Code Individual para Rastreamento */}
            <div className="rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row items-center justify-between gap-4 bg-white">
              <div className="flex items-center gap-4">
                <div className="p-2.5 bg-white rounded-xl border-2 border-slate-200 shadow-sm shrink-0">
                  <QRCodeSVG
                    value={shareUrl}
                    size={76}
                    level="M"
                    fgColor="#003366"
                  />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900">
                    Etiqueta Inteligente QR Code
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5 max-w-xs">
                    Ao escanear este QR Code colado no frasco ou equipamento, o celular abre diretamente esta ficha e seu endereço.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
                <button
                  onClick={() => {
                    onClose();
                    onOpenPrintLabel(item);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-unb-green text-white hover:bg-unb-greenLight transition-colors shadow-sm"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Imprimir Etiqueta
                </button>
                <button
                  onClick={() => {
                    onClose();
                    onReportAlert(item);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition-colors"
                >
                  <BellRing className="w-3.5 h-3.5" />
                  Avisar Técnica
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
