"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { LabAlert, LabItem } from "@/types/lab";
import { X, BellRing, Send } from "lucide-react";

interface QuickAlertModalProps {
  item: LabItem | null;
  onClose: () => void;
  onSubmitAlert: (
    alertData: Omit<LabAlert, "id" | "resolved" | "createdAt">
  ) => void;
}

export function QuickAlertModal({
  item,
  onClose,
  onSubmitAlert,
}: QuickAlertModalProps) {
  const [alertType, setAlertType] =
    useState<LabAlert["alertType"]>("low_stock");
  const [reporterName, setReporterName] = useState("");
  const [reporterRole, setReporterRole] = useState("Aluno / Pesquisador");
  const [message, setMessage] = useState("");

  if (!item) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const defaultMessages: Record<LabAlert["alertType"], string> = {
      low_stock: `O frasco/estoque de ${item.name} (${item.presentation}) está chegando ao fim.`,
      empty: `O item ${item.name} (${item.presentation}) esgotou na bancada/armário.`,
      damaged_label: `O rótulo ou etiqueta de endereço está manchado/ilegível.`,
      defect: `Equipamento ou utensílio apresentou falha operacional / necessita revisão.`,
      other: `Solicitação de verificação técnica no item.`,
    };

    onSubmitAlert({
      itemId: item.id,
      itemName: `${item.name} (${item.presentation})`,
      itemCode: item.code,
      alertType,
      message: message.trim() || defaultMessages[alertType],
      reporterName: reporterName.trim() || "Usuário do Laboratório",
      reporterRole,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
      >
        <div className="px-5 py-4 bg-gradient-to-r from-amber-500 to-orange-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BellRing className="w-5 h-5" />
            <div>
              <h3 className="text-base font-extrabold">
                Avisar Técnica do Laboratório
              </h3>
              <p className="text-[11px] text-amber-100">
                {item.code} • {item.name} ({item.presentation})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              O que você identificou?
            </label>
            <select
              value={alertType}
              onChange={(e) =>
                setAlertType(e.target.value as LabAlert["alertType"])
              }
              className="w-full px-3 py-2.5 text-xs font-semibold rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/30"
            >
              <option value="low_stock">Frasco / estoque está no fim</option>
              <option value="empty">Acabou completamente (frasco vazio)</option>
              <option value="damaged_label">
                Rótulo ou etiqueta QR danificada
              </option>
              <option value="defect">
                Equipamento descalibrado / com falha
              </option>
              <option value="other">Outra observação para a técnica</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Seu nome / turma (opcional)
              </label>
              <input
                type="text"
                value={reporterName}
                onChange={(e) => setReporterName(e.target.value)}
                placeholder="Ex: Ana (TCC)"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-unb-green/30"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Vínculo
              </label>
              <select
                value={reporterRole}
                onChange={(e) => setReporterRole(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-unb-green/30"
              >
                <option>Aluno / Graduação</option>
                <option>Pesquisador / Pós</option>
                <option>Docente / Professor</option>
                <option>Monitoria</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Detalhes rápidos (opcional)
            </label>
            <textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Ex: Resta apenas cerca de 20 g para a aula de quinta-feira..."
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-unb-green/30 resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-unb-green hover:bg-unb-greenLight text-white shadow-sm transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              Enviar Aviso
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
