"use client";

import React from "react";
import { GHSHazard } from "@/types/lab";
import {
  Flame,
  Skull,
  AlertTriangle,
  FlaskConical,
  HeartPulse,
  Trees,
  Sparkles,
} from "lucide-react";

export const GHS_META: Record<
  GHSHazard,
  {
    label: string;
    short: string;
    description: string;
    bgClass: string;
    textClass: string;
    borderClass: string;
  }
> = {
  flammable: {
    label: "Inflamável (GHS02)",
    short: "Inflamável",
    description: "Líquido/vapor inflamável. Manter longe de chamas, faíscas e calor.",
    bgClass: "bg-red-50",
    textClass: "text-red-700",
    borderClass: "border-red-200",
  },
  corrosive: {
    label: "Corrosivo (GHS05)",
    short: "Corrosivo",
    description: "Provoca queimaduras graves à pele/olhos e pode corroer metais.",
    bgClass: "bg-orange-50",
    textClass: "text-orange-800",
    borderClass: "border-orange-200",
  },
  toxic: {
    label: "Tóxico Agudo (GHS06)",
    short: "Tóxico",
    description: "Toxicidade aguda oral, dérmica ou inalatória. Uso obrigatório de EPI.",
    bgClass: "bg-rose-50",
    textClass: "text-rose-800",
    borderClass: "border-rose-200",
  },
  irritant: {
    label: "Irritante / Nocivo (GHS07)",
    short: "Irritante",
    description: "Pode causar irritação ocular, cutânea ou respiratória.",
    bgClass: "bg-amber-50",
    textClass: "text-amber-800",
    borderClass: "border-amber-200",
  },
  oxidizer: {
    label: "Oxidante / Comburente (GHS03)",
    short: "Oxidante",
    description: "Pode agravar incêndios; manter isolado de inflamáveis.",
    bgClass: "bg-yellow-50",
    textClass: "text-yellow-800",
    borderClass: "border-yellow-300",
  },
  health: {
    label: "Perigo à Saúde (GHS08)",
    short: "Risco Saúde",
    description: "Atenção à exposição prolongada ou toxicidade específica.",
    bgClass: "bg-purple-50",
    textClass: "text-purple-800",
    borderClass: "border-purple-200",
  },
  environment: {
    label: "Perigoso ao Meio Ambiente (GHS09)",
    short: "Risco Ambiental",
    description: "Não descartar na pia comum; segregar em resíduo químico.",
    bgClass: "bg-teal-50",
    textClass: "text-teal-800",
    borderClass: "border-teal-200",
  },
};

function HazardIcon({ hazard, className }: { hazard: GHSHazard; className?: string }) {
  switch (hazard) {
    case "flammable":
      return <Flame className={className} />;
    case "corrosive":
      return <FlaskConical className={className} />;
    case "toxic":
      return <Skull className={className} />;
    case "irritant":
      return <AlertTriangle className={className} />;
    case "oxidizer":
      return <Sparkles className={className} />;
    case "health":
      return <HeartPulse className={className} />;
    case "environment":
      return <Trees className={className} />;
  }
}

export function GHSDiamond({
  hazard,
  size = "sm",
  showLabel = false,
}: {
  hazard: GHSHazard;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
}) {
  const meta = GHS_META[hazard];

  const diamondSize =
    size === "lg"
      ? "w-10 h-10 border-[2.5px]"
      : size === "md"
      ? "w-7 h-7 border-2"
      : "w-5 h-5 border-[1.75px]";

  const iconSize =
    size === "lg" ? "w-5 h-5" : size === "md" ? "w-3.5 h-3.5" : "w-2.5 h-2.5";

  return (
    <div
      title={`${meta.label}: ${meta.description}`}
      className="inline-flex items-center gap-2 group"
    >
      <div className="p-0.5 flex items-center justify-center">
        <div
          className={`${diamondSize} rotate-45 bg-white border-red-600 rounded-[2px] flex items-center justify-center shadow-sm transition-transform group-hover:scale-110`}
        >
          <div className="-rotate-45 text-slate-900 flex items-center justify-center">
            <HazardIcon hazard={hazard} className={iconSize} />
          </div>
        </div>
      </div>
      {showLabel && (
        <div className="flex flex-col">
          <span className="text-xs font-semibold text-slate-800 leading-tight">
            {meta.label}
          </span>
          {size === "lg" && (
            <span className="text-[11px] text-slate-500 leading-snug">
              {meta.description}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
