"use client";

import React from "react";
import { motion } from "framer-motion";
import { LabItem, LabLocation } from "@/types/lab";
import { GHSDiamond } from "./GHSBadge";
import {
  MapPin,
  FlaskConical,
  Cpu,
  Beaker,
  QrCode,
  BellRing,
  Pencil,
  ShieldAlert,
  Package,
} from "lucide-react";

interface ItemCardProps {
  item: LabItem;
  location?: LabLocation;
  isTechnicianMode: boolean;
  onOpenDetails: (item: LabItem) => void;
  onLocateOnMap: (item: LabItem) => void;
  onReportAlert: (item: LabItem) => void;
  onEditItem: (item: LabItem) => void;
}

const STATUS_BADGE: Record<
  LabItem["status"],
  { label: string; classes: string; dot: string }
> = {
  available: {
    label: "Disponível",
    classes: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dot: "bg-emerald-500",
  },
  in_use: {
    label: "Em uso",
    classes: "bg-sky-50 text-sky-700 border-sky-200",
    dot: "bg-sky-500",
  },
  low_stock: {
    label: "Estoque Baixo",
    classes: "bg-amber-50 text-amber-800 border-amber-200",
    dot: "bg-amber-500",
  },
  maintenance: {
    label: "Manutenção",
    classes: "bg-rose-50 text-rose-700 border-rose-200",
    dot: "bg-rose-500",
  },
  empty: {
    label: "Esgotado",
    classes: "bg-slate-100 text-slate-600 border-slate-300",
    dot: "bg-slate-400",
  },
};

export function ItemCard({
  item,
  location,
  isTechnicianMode,
  onOpenDetails,
  onLocateOnMap,
  onReportAlert,
  onEditItem,
}: ItemCardProps) {
  const statusInfo = STATUS_BADGE[item.status];

  const CategoryIcon =
    item.category === "reagent"
      ? FlaskConical
      : item.category === "equipment"
      ? Cpu
      : Beaker;

  const categoryStyle =
    item.category === "reagent"
      ? "bg-unb-greenSoft text-unb-green"
      : item.category === "equipment"
      ? "bg-unb-blueSoft text-unb-blue"
      : "bg-teal-50 text-teal-700";

  const categoryLabel =
    item.category === "reagent"
      ? "Reagente"
      : item.category === "equipment"
      ? "Equipamento"
      : "Vidraria";

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.18 }}
      className="group bg-white rounded-2xl border border-slate-200/90 hover:border-unb-greenLight/60 shadow-card hover:shadow-xl transition-all duration-200 flex flex-col justify-between overflow-hidden"
    >
      {/* Faixa superior sutil de categoria */}
      <div
        className={`h-1 w-full ${
          item.isControlled
            ? "bg-gradient-to-r from-red-600 via-amber-500 to-red-600"
            : item.category === "reagent"
            ? "bg-gradient-to-r from-unb-green to-unb-greenLight"
            : item.category === "equipment"
            ? "bg-gradient-to-r from-unb-blue to-unb-blueLight"
            : "bg-gradient-to-r from-teal-600 to-emerald-500"
        }`}
      />

      <div className="p-4 sm:p-5 flex-1 flex flex-col">
        {/* Top Row: Categoria + Código + Status */}
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold ${categoryStyle}`}
            >
              <CategoryIcon className="w-3 h-3" />
              {categoryLabel}
            </span>
            <span className="font-mono text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
              {item.code}
            </span>
            {item.isControlled && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-red-100 text-red-700 border border-red-200">
                <ShieldAlert className="w-2.5 h-2.5" />
                Controlado
              </span>
            )}
          </div>

          <span
            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold border shrink-0 ${statusInfo.classes}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dot}`} />
            {statusInfo.label}
          </span>
        </div>

        {/* Título e Apresentação */}
        <div className="mb-3">
          <h3
            onClick={() => onOpenDetails(item)}
            className="text-base font-bold text-slate-900 group-hover:text-unb-green transition-colors cursor-pointer leading-snug"
          >
            {item.name}
          </h3>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1 text-xs text-slate-500">
            <span className="font-semibold text-slate-700">
              {item.presentation}
            </span>
            {item.purityOrBrand && (
              <>
                <span>•</span>
                <span>{item.purityOrBrand}</span>
              </>
            )}
            {item.casNumber && (
              <>
                <span>•</span>
                <span className="font-mono text-[11px]">CAS {item.casNumber}</span>
              </>
            )}
            {item.patrimonyUnb && (
              <>
                <span>•</span>
                <span className="font-mono text-[11px] text-unb-blue font-medium">
                  Patr. {item.patrimonyUnb}
                </span>
              </>
            )}
          </div>
        </div>

        {/* BLOCO DE ENDEREÇO EM DESTAQUE (O coração da busca no celular) */}
        <div className="rounded-xl bg-gradient-to-br from-slate-50 to-unb-blueSoft/35 border border-slate-200/80 p-3 mb-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-unb-blue shrink-0" />
                <span className="font-mono text-xs font-extrabold text-unb-blue tracking-tight">
                  {location?.code || "SEM-ENDEREÇO"}
                </span>
              </div>
              <div className="text-xs font-semibold text-slate-800 mt-1 truncate">
                {location?.furniture || "Local não definido"}
              </div>
              <div className="text-[11px] text-slate-500 truncate">
                {location?.subdivision} • {location?.sector}
              </div>
            </div>

            <button
              onClick={() => onLocateOnMap(item)}
              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-white hover:bg-unb-blue hover:text-white text-unb-blue border border-unb-blue/20 shadow-sm transition-all"
              title="Destacar localização na planta baixa do laboratório"
            >
              <MapPin className="w-3 h-3" />
              Mapa
            </button>
          </div>
        </div>

        {/* Natureza Química + Pictogramas GHS + Quantidade */}
        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-2 flex-wrap min-w-0">
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 truncate max-w-[170px]">
              {item.chemicalNature}
            </span>
            {item.ghsHazards.length > 0 && (
              <div className="flex items-center gap-1">
                {item.ghsHazards.map((h) => (
                  <GHSDiamond key={h} hazard={h} size="sm" />
                ))}
              </div>
            )}
          </div>

          <div
            className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-md shrink-0 ${
              item.category === "reagent" && item.quantity === 1
                ? "bg-amber-50 text-amber-800 border border-amber-200/70"
                : "bg-emerald-50 text-unb-green"
            }`}
            title={
              item.category === "reagent" && item.quantity === 1
                ? "Estoque unitário (1 frasco)"
                : "Quantidade total disponível"
            }
          >
            <Package className="w-3.5 h-3.5" />
            {item.quantity} {item.unitLabel}
          </div>
        </div>

        {/* Observação rápida se houver */}
        {item.observations && (
          <p className="mt-2.5 text-[11.5px] text-slate-500 line-clamp-2 leading-relaxed border-t border-slate-100 pt-2">
            {item.observations}
          </p>
        )}
      </div>

      {/* Barra de Ações Inferior */}
      <div className="px-4 py-2.5 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between gap-2">
        <button
          onClick={() => onOpenDetails(item)}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-unb-blue hover:text-unb-green transition-colors"
        >
          <QrCode className="w-3.5 h-3.5" />
          Ficha & QR Code
        </button>

        <div className="flex items-center gap-1.5">
          {isTechnicianMode && (
            <button
              onClick={() => onEditItem(item)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-unb-green text-white hover:bg-unb-greenLight transition-colors shadow-sm"
            >
              <Pencil className="w-3 h-3" />
              Editar
            </button>
          )}
          <button
            onClick={() => onReportAlert(item)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-amber-700 hover:bg-amber-100/80 bg-amber-50 border border-amber-200/80 transition-colors"
            title="Reportar frasco acabando, rótulo danificado ou defeito para a técnica"
          >
            <BellRing className="w-3 h-3" />
            Avisar
          </button>
        </div>
      </div>
    </motion.div>
  );
}
