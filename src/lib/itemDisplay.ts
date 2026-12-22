import { LabItem } from "@/types/lab";
import { FlaskConical, Cpu, Beaker, LucideIcon } from "lucide-react";

export const STATUS_BADGE: Record<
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

export const CATEGORY_META: Record<
  LabItem["category"],
  { label: string; style: string; Icon: LucideIcon }
> = {
  reagent: {
    label: "Reagente",
    style: "bg-unb-greenSoft text-unb-green",
    Icon: FlaskConical,
  },
  equipment: {
    label: "Equipamento",
    style: "bg-unb-blueSoft text-unb-blue",
    Icon: Cpu,
  },
  glassware: {
    label: "Vidraria",
    style: "bg-teal-50 text-teal-700",
    Icon: Beaker,
  },
};
