"use client";

import React from "react";
import { motion } from "framer-motion";
import { LabItem, LabLocation, MapZone } from "@/types/lab";
import { MAP_ZONES } from "@/data/seedData";
import {
  Compass,
  MapPin,
  ShieldAlert,
  Droplets,
  Layers,
  X,
  CheckCircle2,
} from "lucide-react";

interface LabFloorPlanProps {
  items: LabItem[];
  locations: LabLocation[];
  selectedZoneId: string | null;
  highlightedItem?: LabItem | null;
  onSelectZone: (zoneId: string | null) => void;
}

export function LabFloorPlan({
  items,
  locations,
  selectedZoneId,
  highlightedItem,
  onSelectZone,
}: LabFloorPlanProps) {
  const highlightedLocation = highlightedItem
    ? locations.find((l) => l.id === highlightedItem.locationId)
    : null;

  const activeZoneId =
    highlightedLocation?.mapZoneId || selectedZoneId || null;

  const activeZone = MAP_ZONES.find((z) => z.id === activeZoneId) || null;

  // Contagem de itens por zona da planta baixa
  const countByZone = React.useMemo(() => {
    const map: Record<string, number> = {};
    for (const z of MAP_ZONES) map[z.id] = 0;
    for (const item of items) {
      const loc = locations.find((l) => l.id === item.locationId);
      if (loc && map[loc.mapZoneId] !== undefined) {
        map[loc.mapZoneId] += 1;
      }
    }
    return map;
  }, [items, locations]);

  const getZoneColors = (zone: MapZone, isActive: boolean) => {
    if (isActive) {
      return {
        fill: "#008940",
        stroke: "#004d26",
        text: "#FFFFFF",
        subtext: "#DCFCE7",
        badgeBg: "#FFFFFF",
        badgeText: "#006633",
      };
    }
    switch (zone.type) {
      case "flammable":
        return {
          fill: "#FEF2F2",
          stroke: "#EF4444",
          text: "#991B1B",
          subtext: "#B91C1C",
          badgeBg: "#FEE2E2",
          badgeText: "#991B1B",
        };
      case "hood":
        return {
          fill: "#FFFBEB",
          stroke: "#F59E0B",
          text: "#92400E",
          subtext: "#B45309",
          badgeBg: "#FEF3C7",
          badgeText: "#92400E",
        };
      case "fridge":
        return {
          fill: "#EFF6FF",
          stroke: "#3B82F6",
          text: "#1E40AF",
          subtext: "#2563EB",
          badgeBg: "#DBEAFE",
          badgeText: "#1E40AF",
        };
      case "bench":
        return {
          fill: "#F0F9FF",
          stroke: "#004A8F",
          text: "#003366",
          subtext: "#0369A1",
          badgeBg: "#E0F2FE",
          badgeText: "#003366",
        };
      default:
        return {
          fill: "#ECFDF5",
          stroke: "#008940",
          text: "#064E3B",
          subtext: "#047857",
          badgeBg: "#D1FAE5",
          badgeText: "#065F46",
        };
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-card overflow-hidden">
      {/* Cabeçalho do Mapa */}
      <div className="px-4 sm:px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 via-white to-unb-greenSoft/40 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-unb-blue text-white flex items-center justify-center shadow-sm">
            <Compass className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                Planta Baixa Interativa — Lab. Tecnologia de Alimentos
              </h3>
              <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-unb-green/10 text-unb-green">
                GPS Interno FCE/UnB
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Toque em qualquer bancada ou armário para filtrar os itens daquele endereço
            </p>
          </div>
        </div>

        {activeZone && (
          <button
            onClick={() => onSelectZone(null)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
            Limpar seleção ({activeZone.code})
          </button>
        )}
      </div>

      {/* Banner de Item Destacado ("Onde está este item?") */}
      {highlightedItem && highlightedLocation && activeZone && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-4 sm:mx-6 mt-4 p-3.5 rounded-xl bg-gradient-to-r from-unb-green to-unb-teal text-white shadow-md flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-white/15 backdrop-blur flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5 text-white animate-bounce" />
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wider text-emerald-100 font-semibold">
                Localizando agora no laboratório
              </div>
              <div className="text-sm sm:text-base font-bold flex flex-wrap items-center gap-2">
                <span>
                  {highlightedItem.name} ({highlightedItem.presentation})
                </span>
                <span className="font-mono text-xs bg-white/20 px-2 py-0.5 rounded">
                  {highlightedLocation.code}
                </span>
              </div>
              <div className="text-xs text-emerald-50 mt-0.5">
                {highlightedLocation.sector} →{" "}
                <strong>{highlightedLocation.furniture}</strong> →{" "}
                <strong className="underline decoration-emerald-200">
                  {highlightedLocation.subdivision}
                </strong>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* SVG Arquitetônico Responsivo */}
      <div className="p-3 sm:p-6">
        <div className="relative w-full overflow-x-auto rounded-xl bg-slate-50/80 border border-slate-200/80 p-2">
          <svg
            viewBox="0 0 840 480"
            className="w-full min-w-[640px] h-auto select-none"
            role="img"
            aria-label="Mapa do Laboratório de Tecnologia de Alimentos FCE UnB"
          >
            <defs>
              <pattern
                id="floorGrid"
                width="24"
                height="24"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 24 0 L 0 0 0 24"
                  fill="none"
                  stroke="#E2E8F0"
                  strokeWidth="0.8"
                />
              </pattern>
              <filter id="zoneShadow" x="-10%" y="-10%" width="120%" height="120%">
                <feDropShadow
                  dx="0"
                  dy="2"
                  stdDeviation="3"
                  floodColor="#0F172A"
                  floodOpacity="0.08"
                />
              </filter>
            </defs>

            {/* Piso Técnico Quadriculado */}
            <rect
              x="12"
              y="12"
              width="816"
              height="456"
              rx="14"
              fill="url(#floorGrid)"
              stroke="#94A3B8"
              strokeWidth="2.5"
            />

            {/* Porta de Entrada Principal (Canto Superior Esquerdo) */}
            <g transform="translate(26, 24)">
              <rect
                x="0"
                y="0"
                width="108"
                height="44"
                rx="8"
                fill="#FFFFFF"
                stroke="#CBD5E1"
                strokeDasharray="4 3"
                strokeWidth="1.5"
              />
              <text
                x="54"
                y="19"
                textAnchor="middle"
                fill="#475569"
                fontSize="10"
                fontWeight="700"
              >
                ENTRADA LAB
              </text>
              <text
                x="54"
                y="33"
                textAnchor="middle"
                fill="#64748B"
                fontSize="9"
              >
                Corredor FCE/UnB
              </text>
            </g>

            {/* Chuveiro de Emergência & Lava-Olhos */}
            <g transform="translate(26, 76)">
              <rect
                x="0"
                y="0"
                width="108"
                height="26"
                rx="6"
                fill="#ECFDF5"
                stroke="#10B981"
                strokeWidth="1.2"
              />
              <circle cx="14" cy="13" r="5" fill="#10B981" />
              <text
                x="60"
                y="16"
                textAnchor="middle"
                fill="#065F46"
                fontSize="8.5"
                fontWeight="700"
              >
                Lava-Olhos / Chuveiro
              </text>
            </g>

            {/* Pias nas extremidades das Bancadas Centrais */}
            <g>
              <rect
                x="624"
                y="165"
                width="34"
                height="75"
                rx="6"
                fill="#E0F2FE"
                stroke="#38BDF8"
                strokeWidth="1.2"
              />
              <text
                x="641"
                y="206"
                textAnchor="middle"
                fill="#0369A1"
                fontSize="8.5"
                fontWeight="700"
                transform="rotate(-90 641 206)"
              >
                PIA 01
              </text>

              <rect
                x="624"
                y="305"
                width="34"
                height="75"
                rx="6"
                fill="#E0F2FE"
                stroke="#38BDF8"
                strokeWidth="1.2"
              />
              <text
                x="641"
                y="346"
                textAnchor="middle"
                fill="#0369A1"
                fontSize="8.5"
                fontWeight="700"
                transform="rotate(-90 641 346)"
              >
                PIA 02
              </text>
            </g>

            {/* Rótulos de Corredores */}
            <text
              x="415"
              y="130"
              textAnchor="middle"
              fill="#94A3B8"
              fontSize="10"
              fontWeight="600"
              letterSpacing="1.5"
            >
              CORREDOR NORTE — ACESSO AOS ARMÁRIOS DE REAGENTES
            </text>
            <text
              x="415"
              y="278"
              textAnchor="middle"
              fill="#94A3B8"
              fontSize="10"
              fontWeight="600"
              letterSpacing="1.5"
            >
              CORREDOR CENTRAL DE CIRCULAÇÃO
            </text>
            <text
              x="415"
              y="435"
              textAnchor="middle"
              fill="#94A3B8"
              fontSize="10"
              fontWeight="600"
              letterSpacing="1.5"
            >
              JANELAS / VENTILAÇÃO NATURAL — CAMPUS CEILÂNDIA
            </text>

            {/* Renderização das 10 Zonas Interativas */}
            {MAP_ZONES.map((zone) => {
              const isActive = activeZoneId === zone.id;
              const colors = getZoneColors(zone, isActive);
              const count = countByZone[zone.id] || 0;
              const cx = zone.x + zone.width / 2;
              const cy = zone.y + zone.height / 2;

              return (
                <g
                  key={zone.id}
                  onClick={() =>
                    onSelectZone(selectedZoneId === zone.id ? null : zone.id)
                  }
                  className="cursor-pointer transition-all"
                  filter="url(#zoneShadow)"
                >
                  {/* Efeito Radar Pulsante quando selecionado */}
                  {isActive && (
                    <rect
                      x={zone.x - 5}
                      y={zone.y - 5}
                      width={zone.width + 10}
                      height={zone.height + 10}
                      rx="14"
                      fill="none"
                      stroke="#008940"
                      strokeWidth="3"
                      strokeOpacity="0.55"
                    >
                      <animate
                        attributeName="stroke-opacity"
                        values="0.8;0.15;0.8"
                        dur="1.8s"
                        repeatCount="indefinite"
                      />
                    </rect>
                  )}

                  <rect
                    x={zone.x}
                    y={zone.y}
                    width={zone.width}
                    height={zone.height}
                    rx="10"
                    fill={colors.fill}
                    stroke={colors.stroke}
                    strokeWidth={isActive ? "2.8" : "1.8"}
                  />

                  {/* Código do Móvel */}
                  <text
                    x={cx}
                    y={cy - 6}
                    textAnchor="middle"
                    fill={colors.text}
                    fontSize="12.5"
                    fontWeight="800"
                    fontFamily="var(--font-mono), monospace"
                  >
                    {zone.code}
                  </text>

                  {/* Nome resumido */}
                  <text
                    x={cx}
                    y={cy + 10}
                    textAnchor="middle"
                    fill={colors.subtext}
                    fontSize="10"
                    fontWeight="600"
                  >
                    {zone.shortLabel.replace(`${zone.code} `, "")}
                  </text>

                  {/* Pill de Quantidade de Itens */}
                  <g transform={`translate(${zone.x + zone.width - 34}, ${zone.y + 6})`}>
                    <rect
                      x="0"
                      y="0"
                      width="28"
                      height="17"
                      rx="8.5"
                      fill={colors.badgeBg}
                    />
                    <text
                      x="14"
                      y="11.5"
                      textAnchor="middle"
                      fill={colors.badgeText}
                      fontSize="9.5"
                      fontWeight="800"
                    >
                      {count}
                    </text>
                  </g>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Legenda Visual Rápida + Resumo da Zona Ativa */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-3 text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-emerald-100 border border-unb-greenLight inline-block" />
              Armários Gerais
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-sky-100 border border-unb-blueLight inline-block" />
              Bancadas & Equipamentos
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-red-100 border border-red-500 inline-block" />
              Inflamáveis / Controlados
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-amber-100 border border-amber-500 inline-block" />
              Capela de Exaustão
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-blue-100 border border-blue-500 inline-block" />
              Estufas & Frio
            </span>
          </div>

          {activeZone ? (
            <div className="inline-flex items-center gap-1.5 text-unb-green font-semibold">
              <CheckCircle2 className="w-4 h-4" />
              Exibindo {countByZone[activeZone.id]} itens em{" "}
              <span className="underline">{activeZone.label}</span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 text-slate-500">
              <Layers className="w-3.5 h-3.5" />
              10 zonas mapeadas • Clique para inspecionar
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
