"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  GHSHazard,
  ItemCategory,
  ItemStatus,
  LabItem,
  LabLocation,
} from "@/types/lab";
import { GHSDiamond, GHS_META } from "./GHSBadge";
import { X, Save, Trash2 } from "lucide-react";

interface ItemFormModalProps {
  isOpen: boolean;
  editingItem: LabItem | null;
  locations: LabLocation[];
  existingItems: LabItem[];
  onClose: () => void;
  onSave: (item: LabItem) => void;
  onDelete?: (itemId: string) => void;
}

const ALL_HAZARDS: GHSHazard[] = [
  "flammable",
  "corrosive",
  "toxic",
  "irritant",
  "oxidizer",
  "health",
  "environment",
];

export function ItemFormModal({
  isOpen,
  editingItem,
  locations,
  existingItems,
  onClose,
  onSave,
  onDelete,
}: ItemFormModalProps) {
  const generateNextCode = (cat: ItemCategory) => {
    const prefix =
      cat === "reagent" ? "FCE-R-" : cat === "equipment" ? "FCE-E-" : "FCE-V-";
    const nums = existingItems
      .filter((i) => i.code.startsWith(prefix))
      .map((i) => parseInt(i.code.replace(prefix, ""), 10))
      .filter((n) => !isNaN(n));
    const nextNum = (nums.length > 0 ? Math.max(...nums) : 0) + 1;
    return `${prefix}${String(nextNum).padStart(4, "0")}`;
  };

  const [category, setCategory] = useState<ItemCategory>("reagent");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [presentation, setPresentation] = useState("");
  const [purityOrBrand, setPurityOrBrand] = useState("");
  const [synonyms, setSynonyms] = useState("");
  const [casNumber, setCasNumber] = useState("");
  const [patrimonyUnb, setPatrimonyUnb] = useState("");
  const [chemicalNature, setChemicalNature] = useState("Sal Inorgânico");
  const [ghsHazards, setGhsHazards] = useState<GHSHazard[]>([]);
  const [isControlled, setIsControlled] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [unitLabel, setUnitLabel] = useState("frasco(s)");
  const [status, setStatus] = useState<ItemStatus>("available");
  const [locationId, setLocationId] = useState(locations[0]?.id || "");
  const [storageRule, setStorageRule] = useState(
    "Manter bem fechado em local seco e ventilado."
  );
  const [observations, setObservations] = useState("");

  useEffect(() => {
    if (editingItem) {
      setCategory(editingItem.category);
      setCode(editingItem.code);
      setName(editingItem.name);
      setPresentation(editingItem.presentation);
      setPurityOrBrand(editingItem.purityOrBrand || "");
      setSynonyms(editingItem.synonyms || "");
      setCasNumber(editingItem.casNumber || "");
      setPatrimonyUnb(editingItem.patrimonyUnb || "");
      setChemicalNature(editingItem.chemicalNature);
      setGhsHazards(editingItem.ghsHazards);
      setIsControlled(Boolean(editingItem.isControlled));
      setQuantity(editingItem.quantity);
      setUnitLabel(editingItem.unitLabel);
      setStatus(editingItem.status);
      setLocationId(editingItem.locationId);
      setStorageRule(editingItem.storageRule);
      setObservations(editingItem.observations);
    } else {
      setCategory("reagent");
      setCode(generateNextCode("reagent"));
      setName("");
      setPresentation("500 g");
      setPurityOrBrand("P.A.");
      setSynonyms("");
      setCasNumber("");
      setPatrimonyUnb("");
      setChemicalNature("Sal Inorgânico");
      setGhsHazards([]);
      setIsControlled(false);
      setQuantity(1);
      setUnitLabel("frasco(s)");
      setStatus("available");
      setLocationId(locations[0]?.id || "");
      setStorageRule("Manter bem fechado em local seco e ventilado.");
      setObservations("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingItem, isOpen]);

  if (!isOpen) return null;

  const handleCategoryChange = (newCat: ItemCategory) => {
    setCategory(newCat);
    if (!editingItem) {
      setCode(generateNextCode(newCat));
      setUnitLabel(newCat === "reagent" ? "frasco(s)" : "unid.");
      if (newCat === "equipment") setChemicalNature("Equipamento Analítico");
      if (newCat === "glassware") setChemicalNature("Vidraria Volumétrica");
      if (newCat === "reagent") setChemicalNature("Sal Inorgânico");
    }
  };

  const toggleHazard = (h: GHSHazard) => {
    setGhsHazards((prev) =>
      prev.includes(h) ? prev.filter((x) => x !== h) : [...prev, h]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    onSave({
      id: editingItem ? editingItem.id : `custom-${Date.now()}`,
      code: code.trim(),
      category,
      name: name.trim(),
      presentation: presentation.trim() || "Unidade",
      purityOrBrand: purityOrBrand.trim() || undefined,
      synonyms: synonyms.trim() || undefined,
      casNumber: casNumber.trim() || undefined,
      patrimonyUnb: patrimonyUnb.trim() || undefined,
      chemicalNature: chemicalNature.trim() || "Geral",
      ghsHazards,
      isControlled,
      quantity: Math.max(0, Number(quantity)),
      unitLabel,
      status,
      locationId,
      storageRule: storageRule.trim(),
      observations: observations.trim(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="bg-white w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl shadow-2xl border border-slate-200"
      >
        <div className="sticky top-0 z-10 px-5 py-4 unb-hero-mesh text-white flex items-center justify-between">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold">
              {editingItem
                ? `Editar Item • ${editingItem.code}`
                : "Cadastrar Novo Item no Laboratório"}
            </h2>
            <p className="text-xs text-sky-100">
              Gestão Técnica — Laboratório de Tecnologia de Alimentos (FCE/UnB)
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
          {/* Tipo + Código + Status */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Categoria
              </label>
              <select
                value={category}
                onChange={(e) =>
                  handleCategoryChange(e.target.value as ItemCategory)
                }
                className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-slate-50"
              >
                <option value="reagent">Reagente Químico / Meio</option>
                <option value="equipment">Equipamento</option>
                <option value="glassware">Vidraria / Utensílio</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Código Identificador
              </label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono font-bold rounded-xl border border-slate-200"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Status Atual
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ItemStatus)}
                className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-slate-50"
              >
                <option value="available">Disponível</option>
                <option value="in_use">Em uso na bancada</option>
                <option value="low_stock">Estoque Baixo</option>
                <option value="maintenance">Em Manutenção</option>
                <option value="empty">Esgotado</option>
              </select>
            </div>
          </div>

          {/* Nome + Apresentação + Pureza/Marca */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-6">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Nome do Item *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Ácido Cítrico Anidro"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Apresentação
              </label>
              <input
                type="text"
                value={presentation}
                onChange={(e) => setPresentation(e.target.value)}
                placeholder="500 g, 1 L, 220V..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Grau / Marca
              </label>
              <input
                type="text"
                value={purityOrBrand}
                onChange={(e) => setPurityOrBrand(e.target.value)}
                placeholder="P.A., Shimadzu..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>
          </div>

          {/* Endereço Físico + Quantidade */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-3.5 rounded-xl bg-unb-blueSoft/40 border border-unb-blue/15">
            <div className="sm:col-span-8">
              <label className="block text-xs font-bold text-unb-blue mb-1">
                Endereço no Laboratório (Setor • Móvel • Prateleira) *
              </label>
              <select
                value={locationId}
                onChange={(e) => setLocationId(e.target.value)}
                className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-slate-300 bg-white"
              >
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    [{loc.code}] {loc.furniture} — {loc.subdivision} ({loc.sector})
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-4">
              <label className="block text-xs font-bold text-unb-blue mb-1">
                Quantidade ({unitLabel})
              </label>
              <input
                type="number"
                min={0}
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs font-bold rounded-xl border border-slate-300 bg-white"
              />
            </div>
          </div>

          {/* Natureza Química + CAS/Patrimônio + Sinônimos */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Natureza Química / Classe
              </label>
              <input
                type="text"
                value={chemicalNature}
                onChange={(e) => setChemicalNature(e.target.value)}
                placeholder="Ex: Meio de Cultura, Solvente..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>

            {category === "equipment" ? (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nº Patrimônio UnB
                </label>
                <input
                  type="text"
                  value={patrimonyUnb}
                  onChange={(e) => setPatrimonyUnb(e.target.value)}
                  placeholder="UnB-FCE-084..."
                  className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Número CAS (opcional)
                </label>
                <input
                  type="text"
                  value={casNumber}
                  onChange={(e) => setCasNumber(e.target.value)}
                  placeholder="Ex: 7647-14-5"
                  className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Sinônimos / Fórmula
              </label>
              <input
                type="text"
                value={synonyms}
                onChange={(e) => setSynonyms(e.target.value)}
                placeholder="Ex: KOH, Potassa..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>
          </div>

          {/* Pictogramas GHS & Controlado */}
          <div className="rounded-xl border border-slate-200 p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-700">
                Pictogramas de Risco GHS (clique para marcar)
              </span>
              <label className="inline-flex items-center gap-2 text-xs font-bold text-red-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isControlled}
                  onChange={(e) => setIsControlled(e.target.checked)}
                  className="rounded border-red-300 text-red-600"
                />
                Reagente Controlado (PF / Exército)
              </label>
            </div>

            <div className="flex flex-wrap gap-2">
              {ALL_HAZARDS.map((h) => {
                const active = ghsHazards.includes(h);
                return (
                  <button
                    key={h}
                    type="button"
                    onClick={() => toggleHazard(h)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                      active
                        ? "bg-red-50 border-red-400 text-red-900 shadow-sm"
                        : "bg-slate-50 border-slate-200 text-slate-600 opacity-70 hover:opacity-100"
                    }`}
                  >
                    <GHSDiamond hazard={h} size="sm" />
                    {GHS_META[h].short}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Regra de Guarda e Observações */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Regra de Armazenamento / Segurança
              </label>
              <textarea
                rows={2}
                value={storageRule}
                onChange={(e) => setStorageRule(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 resize-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Observações Adicionais
              </label>
              <textarea
                rows={2}
                value={observations}
                onChange={(e) => setObservations(e.target.value)}
                placeholder="Aplicações práticas, lote, data de abertura..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 resize-none"
              />
            </div>
          </div>

          {/* Rodapé do Modal */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            {editingItem && onDelete ? (
              <button
                type="button"
                onClick={() => {
                  onDelete(editingItem.id);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Excluir Item
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold bg-unb-green hover:bg-unb-greenLight text-white shadow-sm transition-colors"
              >
                <Save className="w-3.5 h-3.5" />
                Salvar no Inventário
              </button>
            </div>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
