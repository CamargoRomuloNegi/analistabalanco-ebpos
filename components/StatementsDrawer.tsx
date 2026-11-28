'use client';

import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type { AccountLine, FinancialAnalysisResult } from '@/types/financial';
import { formatBRL, formatPercent } from '@/lib/formatters';

interface StatementsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  analysis: FinancialAnalysisResult;
}

function StatementSection({
  title,
  lines,
  currentLabel,
  previousLabel,
}: {
  title: string;
  lines: AccountLine[];
  currentLabel: string;
  previousLabel: string | null;
}) {
  if (lines.length === 0) return null;

  return (
    <div className="mb-8 last:mb-0">
      <h3 className="text-sm font-semibold text-slate-900 mb-3">{title}</h3>
      <div className="overflow-x-auto border border-slate-200 rounded-lg">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
              <th className="text-left font-medium py-2.5 px-4">Conta Contábil</th>
              {previousLabel && (
                <th className="text-right font-medium py-2.5 px-3 whitespace-nowrap">
                  {previousLabel}
                </th>
              )}
              <th className="text-right font-medium py-2.5 px-3 whitespace-nowrap">
                {currentLabel}
              </th>
              {previousLabel && (
                <th className="text-right font-medium py-2.5 px-3 whitespace-nowrap">
                  AH (%)
                </th>
              )}
              <th className="text-right font-medium py-2.5 px-4 whitespace-nowrap">
                AV {currentLabel} (%)
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {lines.map((line) => (
              <tr
                key={line.key}
                className={`transition-colors hover:bg-slate-50/80 ${
                  line.isTotal ? 'bg-slate-50/50 font-semibold text-slate-900' : 'text-slate-700'
                }`}
              >
                <td className={`py-2.5 px-4 ${line.isTotal ? '' : 'pl-6'}`}>
                  {line.label}
                </td>
                {previousLabel && (
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap text-slate-600">
                    {formatBRL(line.previousValue)}
                  </td>
                )}
                <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                  {formatBRL(line.currentValue)}
                </td>
                {previousLabel && (
                  <td
                    className={`py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap ${
                      line.horizontalChangePct === null
                        ? 'text-slate-400'
                        : line.horizontalChangePct > 0
                          ? 'text-emerald-700'
                          : line.horizontalChangePct < 0
                            ? 'text-red-600'
                            : 'text-slate-600'
                    }`}
                  >
                    {formatPercent(line.horizontalChangePct, {
                      showSign: true,
                      decimals: 1,
                    })}
                  </td>
                )}
                <td className="py-2.5 px-4 text-right font-mono tabular-nums whitespace-nowrap text-slate-600">
                  {formatPercent(line.verticalCurrentPct, { decimals: 1 })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function StatementsDrawer({
  isOpen,
  onClose,
  analysis,
}: StatementsDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const ativos = analysis.statementsTable.filter((l) => l.group === 'ativo');
  const passivos = analysis.statementsTable.filter((l) => l.group === 'passivo_pl');
  const dre = analysis.statementsTable.filter((l) => l.group === 'dre');

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Demonstrações Contábeis Extraídas — Análise Horizontal e Vertical"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px]"
          />

          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-4xl bg-white h-full border-l border-slate-200 flex flex-col shadow-xl"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Balanço Patrimonial &amp; DRE Estruturados (AH / AV)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {analysis.companyName} · {analysis.monetaryScaleNote}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                aria-label="Fechar painel de demonstrações"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              <StatementSection
                title="Balanço Patrimonial — Ativo"
                lines={ativos}
                currentLabel={analysis.currentPeriodLabel}
                previousLabel={analysis.previousPeriodLabel}
              />
              <StatementSection
                title="Balanço Patrimonial — Passivo e Patrimônio Líquido"
                lines={passivos}
                currentLabel={analysis.currentPeriodLabel}
                previousLabel={analysis.previousPeriodLabel}
              />
              <StatementSection
                title="Demonstração do Resultado do Exercício (DRE)"
                lines={dre}
                currentLabel={analysis.currentPeriodLabel}
                previousLabel={analysis.previousPeriodLabel}
              />
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
