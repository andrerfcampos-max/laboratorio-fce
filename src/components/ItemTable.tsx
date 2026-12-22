"use client";

import React from "react";
import { LabItem, LabLocation } from "@/types/lab";
import { STATUS_BADGE, CATEGORY_META } from "@/lib/itemDisplay";
import {
  MapPin,
  QrCode,
  BellRing,
  Pencil,
  ShieldAlert,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
} from "lucide-react";

export type CatalogSortOrder = "default" | "name_asc" | "name_desc" | "code_asc";

interface ItemTableProps {
  items: LabItem[];
  locationMap: Record<string, LabLocation>;
  isTechnicianMode: boolean;
  sortOrder: CatalogSortOrder;
  onToggleNameSort: () => void;
  onOpenDetails: (item: LabItem) => void;
  onLocateOnMap: (item: LabItem) => void;
  onReportAlert: (item: LabItem) => void;
  onEditItem: (item: LabItem) => void;
}

export function ItemTable({
  items,
  locationMap,
  isTechnicianMode,
  sortOrder,
  onToggleNameSort,
  onOpenDetails,
  onLocateOnMap,
  onReportAlert,
  onEditItem,
}: ItemTableProps) {
  const SortIcon =
    sortOrder === "name_asc"
      ? ArrowUp
      : sortOrder === "name_desc"
      ? ArrowDown
      : ArrowUpDown;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-card overflow-hidden">
      {/* Tabela Desktop (md+) */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <th className="py-3 pl-4 pr-3">
                <button
                  type="button"
                  onClick={onToggleNameSort}
                  className="inline-flex items-center gap-1.5 hover:text-unb-green transition-colors"
                  title="Alternar ordenação alfabética (A–Z / Z–A)"
                >
                  <span>Nome do Item</span>
                  <SortIcon className="w-3.5 h-3.5" />
                </button>
              </th>
              <th className="py-3 px-3 whitespace-nowrap">Código / Tipo</th>
              <th className="py-3 px-3">Localização</th>
              <th className="py-3 px-3 whitespace-nowrap">Estoque / Status</th>
              <th className="py-3 pl-3 pr-4 text-right whitespace-nowrap">
                Ações
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {items.map((item) => {
              const location = locationMap[item.locationId];
              const statusInfo = STATUS_BADGE[item.status];
              const {
                Icon: CategoryIcon,
                style: categoryStyle,
                label: categoryLabel,
              } = CATEGORY_META[item.category];

              return (
                <tr
                  key={item.id}
                  className="group hover:bg-slate-50/80 transition-colors"
                >
                  {/* Nome + apresentação */}
                  <td className="py-2.5 pl-4 pr-3 max-w-[340px]">
                    <div className="flex items-start gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenDetails(item)}
                        className="text-left font-bold text-slate-900 group-hover:text-unb-green transition-colors leading-snug"
                      >
                        {item.name}
                      </button>
                      {item.isControlled && (
                        <span
                          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-700 border border-red-200 shrink-0 mt-0.5"
                          title="Item controlado"
                        >
                          <ShieldAlert className="w-2.5 h-2.5" />
                          Ctrl
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-1.5 text-[11px] text-slate-500 mt-0.5">
                      <span className="font-medium text-slate-700">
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
                          <span className="font-mono">CAS {item.casNumber}</span>
                        </>
                      )}
                    </div>
                  </td>

                  {/* Código / Categoria */}
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <div className="flex flex-col items-start gap-1">
                      <span className="font-mono text-[11px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                        {item.code}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${categoryStyle}`}
                      >
                        <CategoryIcon className="w-2.5 h-2.5" />
                        {categoryLabel}
                      </span>
                    </div>
                  </td>

                  {/* Localização */}
                  <td className="py-2.5 px-3 max-w-[230px]">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-mono text-xs font-bold text-unb-blue truncate">
                          {location?.code || "SEM-ENDEREÇO"}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {location?.furniture || "Local não definido"}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onLocateOnMap(item)}
                        className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold bg-slate-50 hover:bg-unb-blue hover:text-white text-unb-blue border border-unb-blue/20 transition-colors"
                        title="Destacar localização na planta baixa"
                      >
                        <MapPin className="w-3 h-3" />
                        Mapa
                      </button>
                    </div>
                  </td>

                  {/* Estoque / Status */}
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <div className="flex flex-col items-start gap-1">
                      <span
                        className={`text-xs font-bold ${
                          item.category === "reagent" && item.quantity === 1
                            ? "text-amber-700"
                            : "text-slate-800"
                        }`}
                      >
                        {item.quantity} {item.unitLabel}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusInfo.classes}`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${statusInfo.dot}`}
                        />
                        {statusInfo.label}
                      </span>
                    </div>
                  </td>

                  {/* Ações */}
                  <td className="py-2.5 pl-3 pr-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onOpenDetails(item)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold text-unb-blue hover:bg-unb-blueSoft/60 border border-slate-200 transition-colors"
                        title="Abrir ficha técnica e QR Code"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        Ficha
                      </button>
                      {isTechnicianMode && (
                        <button
                          type="button"
                          onClick={() => onEditItem(item)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold bg-unb-green text-white hover:bg-unb-greenLight transition-colors"
                          title="Editar item"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onReportAlert(item)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-amber-700 hover:bg-amber-100/80 bg-amber-50 border border-amber-200/80 transition-colors"
                        title="Reportar alerta para a técnica"
                      >
                        <BellRing className="w-3 h-3" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Lista Compacta Mobile (< md) */}
      <div className="md:hidden divide-y divide-slate-100">
        {items.map((item) => {
          const location = locationMap[item.locationId];
          const statusInfo = STATUS_BADGE[item.status];

          return (
            <div key={item.id} className="p-3.5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => onOpenDetails(item)}
                    className="text-left text-sm font-bold text-slate-900 hover:text-unb-green leading-snug"
                  >
                    {item.name}
                  </button>
                  <div className="flex flex-wrap items-center gap-x-1.5 text-[11px] text-slate-500 mt-0.5">
                    <span className="font-mono font-semibold text-slate-600">
                      {item.code}
                    </span>
                    <span>•</span>
                    <span>{item.presentation}</span>
                    {item.purityOrBrand && (
                      <>
                        <span>•</span>
                        <span>{item.purityOrBrand}</span>
                      </>
                    )}
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${statusInfo.classes}`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${statusInfo.dot}`}
                  />
                  {statusInfo.label}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1.5 text-unb-blue font-mono font-bold truncate">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {location?.code || "SEM-ENDEREÇO"}
                  </span>
                </div>
                <span className="font-bold text-slate-700 shrink-0">
                  {item.quantity} {item.unitLabel}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onOpenDetails(item)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-unb-blue"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  Ficha & QR
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onLocateOnMap(item)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold bg-slate-50 text-unb-blue border border-unb-blue/20"
                  >
                    <MapPin className="w-3 h-3" />
                    Mapa
                  </button>
                  {isTechnicianMode && (
                    <button
                      type="button"
                      onClick={() => onEditItem(item)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold bg-unb-green text-white"
                    >
                      <Pencil className="w-3 h-3" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onReportAlert(item)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200/80"
                  >
                    <BellRing className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
