"use client";

import React from "react";
import { LabItem, PracticalKit } from "@/types/lab";
import { PRACTICAL_KITS } from "@/data/seedData";
import {
  BookOpenCheck,
  CheckCircle2,
  AlertCircle,
  Filter,
  X,
} from "lucide-react";

interface PracticalKitsSectionProps {
  items: LabItem[];
  activeKitId: string | null;
  onSelectKit: (kit: PracticalKit | null) => void;
}

export function PracticalKitsSection({
  items,
  activeKitId,
  onSelectKit,
}: PracticalKitsSectionProps) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-card p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-unb-green text-white flex items-center justify-center shadow-sm">
            <BookOpenCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                Kits de Aulas Práticas — Planejamento Docente
              </h3>
              <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-unb-blueSoft text-unb-blue">
                Tecnologia de Alimentos
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Selecione um roteiro para localizar todos os reagentes, equipamentos e vidrarias necessários de uma só vez
            </p>
          </div>
        </div>

        {activeKitId && (
          <button
            onClick={() => onSelectKit(null)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700"
          >
            <X className="w-3.5 h-3.5" />
            Mostrar catálogo completo
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {PRACTICAL_KITS.map((kit) => {
          const isSelected = activeKitId === kit.id;
          const kitItems = items.filter((i) => kit.itemCodes.includes(i.code));
          const attentionCount = kitItems.filter(
            (i) =>
              i.status === "low_stock" ||
              i.status === "maintenance" ||
              i.status === "empty"
          ).length;

          return (
            <div
              key={kit.id}
              onClick={() => onSelectKit(isSelected ? null : kit)}
              className={`cursor-pointer rounded-xl p-4 border transition-all flex flex-col justify-between ${
                isSelected
                  ? "bg-unb-greenSoft/60 border-unb-green shadow-md"
                  : "bg-slate-50/70 hover:bg-white border-slate-200 hover:border-unb-greenLight/60"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[11px] font-bold text-unb-blue uppercase tracking-wide">
                    {kit.discipline}
                  </span>
                  {attentionCount === 0 ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      <CheckCircle2 className="w-3 h-3" />
                      100% Pronto ({kitItems.length} itens)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                      <AlertCircle className="w-3 h-3" />
                      {kitItems.length} itens ({attentionCount} c/ atenção)
                    </span>
                  )}
                </div>

                <h4 className="text-sm font-extrabold text-slate-900">
                  {kit.title}
                </h4>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  {kit.description}
                </p>
              </div>

              <div className="mt-3 pt-2.5 border-t border-slate-200/70 flex items-center justify-between text-xs">
                <span className="text-slate-500 font-medium">
                  Mapeia bancadas + armários automaticamente
                </span>
                <span
                  className={`inline-flex items-center gap-1 font-bold ${
                    isSelected ? "text-unb-green" : "text-unb-blue"
                  }`}
                >
                  <Filter className="w-3.5 h-3.5" />
                  {isSelected ? "Filtro Ativo" : "Separar Kit"}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
