'use client';

import React from 'react';
import { AlertTriangle, Table2, TrendingUp, TrendingDown } from 'lucide-react';
import type { FinancialAnalysisResult } from '@/types/financial';
import { formatBRL, formatPercent } from '@/lib/formatters';

interface AuditStripProps {
  analysis: FinancialAnalysisResult;
  onOpenStatements: () => void;
}

function calcDeltaPct(current: number | null, previous: number | null): number | null {
  if (current === null || previous === null || previous === 0) return null;
  return ((current - previous) / Math.abs(previous)) * 100;
}

export function AuditStrip({ analysis, onOpenStatements }: AuditStripProps) {
  const { currentNumbers, previousNumbers, missingDataAlerts } = analysis;

  const ativoDelta = calcDeltaPct(
    currentNumbers.ativoTotal,
    previousNumbers?.ativoTotal ?? null
  );
  const receitaDelta = calcDeltaPct(
    currentNumbers.receitaLiquida,
    previousNumbers?.receitaLiquida ?? null
  );
  const lucroDelta = calcDeltaPct(
    currentNumbers.lucroLiquido,
    previousNumbers?.lucroLiquido ?? null
  );

  const periodRange = analysis.previousPeriodLabel
    ? `${analysis.previousPeriodLabel} vs. ${analysis.currentPeriodLabel}`
    : analysis.currentPeriodLabel;

  return (
    <section
      aria-label="Faixa de Conferência de Dados Extraídos"
      className="bg-white border-b border-slate-200"
    >
      <div className="max-w-[1280px] mx-auto px-6 py-5">
        {/* Top Row: Company identity + Audit statements action */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
              <span>Conferência de Dados Extraídos</span>
              <span aria-hidden="true">·</span>
              <span>Período: {periodRange}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate max-w-[300px]">{analysis.sourceFileName}</span>
              {analysis.aiExecution && analysis.aiExecution.provider !== 'sample' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      analysis.aiExecution.usedFallback
                        ? 'text-amber-700 font-medium'
                        : 'text-slate-600'
                    }
                  >
                    {analysis.aiExecution.usedFallback
                      ? `Respondido via Fallback OpenRouter (${analysis.aiExecution.modelUsed})`
                      : `Motor: Gemini (${analysis.aiExecution.modelUsed})`}
                  </span>
                </>
              )}
            </div>
            <h1 className="mt-1 text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              {analysis.companyName}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {analysis.sector} · {analysis.monetaryScaleNote}
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenStatements}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 self-start md:self-center cursor-pointer"
          >
            <Table2 className="w-4 h-4 text-slate-600" aria-hidden="true" />
            <span>Conferir Balanço &amp; DRE (AH/AV)</span>
          </button>
        </div>

        {/* Core Extracted Metrics Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-5">
          {/* Ativo Total */}
          <div className="flex flex-col">
            <span className="text-xs font-medium text-slate-500">
              Ativo Total ({analysis.currentPeriodLabel})
            </span>
            <div className="mt-1 flex items-baseline gap-2.5">
              <span className="font-mono tabular-nums text-xl sm:text-2xl font-semibold text-slate-900">
                {formatBRL(currentNumbers.ativoTotal, true)}
              </span>
              {ativoDelta !== null && (
                <span
                  className={`inline-flex items-center gap-0.5 font-mono tabular-nums text-xs font-medium ${
                    ativoDelta >= 0 ? 'text-emerald-600' : 'text-red-600'
                  }`}
                >
                  {ativoDelta >= 0 ? (
                    <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  {formatPercent(ativoDelta, { showSign: true, decimals: 1 })} AH
                </span>
              )}
            </div>
            <span className="mt-0.5 font-mono tabular-nums text-xs text-slate-500">
              Exato: {formatBRL(currentNumbers.ativoTotal)}
            </span>
          </div>

          {/* Receita Líquida */}
          <div className="flex flex-col sm:border-l sm:border-slate-200 sm:pl-6">
            <span className="text-xs font-medium text-slate-500">
              Receita Líquida ({analysis.currentPeriodLabel})
            </span>
            <div className="mt-1 flex items-baseline gap-2.5">
              <span className="font-mono tabular-nums text-xl sm:text-2xl font-semibold text-slate-900">
                {formatBRL(currentNumbers.receitaLiquida, true)}
              </span>
              {receitaDelta !== null && (
                <span
                  className={`inline-flex items-center gap-0.5 font-mono tabular-nums text-xs font-medium ${
                    receitaDelta >= 0 ? 'text-emerald-600' : 'text-red-600'
                  }`}
                >
                  {receitaDelta >= 0 ? (
                    <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  {formatPercent(receitaDelta, { showSign: true, decimals: 1 })} AH
                </span>
              )}
            </div>
            <span className="mt-0.5 font-mono tabular-nums text-xs text-slate-500">
              Exato: {formatBRL(currentNumbers.receitaLiquida)}
            </span>
          </div>

          {/* Lucro Líquido */}
          <div className="flex flex-col sm:border-l sm:border-slate-200 sm:pl-6">
            <span className="text-xs font-medium text-slate-500">
              Lucro Líquido ({analysis.currentPeriodLabel})
            </span>
            <div className="mt-1 flex items-baseline gap-2.5">
              <span
                className={`font-mono tabular-nums text-xl sm:text-2xl font-semibold ${
                  (currentNumbers.lucroLiquido ?? 0) < 0
                    ? 'text-red-600'
                    : 'text-slate-900'
                }`}
              >
                {formatBRL(currentNumbers.lucroLiquido, true)}
              </span>
              {lucroDelta !== null && (
                <span
                  className={`inline-flex items-center gap-0.5 font-mono tabular-nums text-xs font-medium ${
                    lucroDelta >= 0 ? 'text-emerald-600' : 'text-red-600'
                  }`}
                >
                  {lucroDelta >= 0 ? (
                    <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  {formatPercent(lucroDelta, { showSign: true, decimals: 1 })} AH
                </span>
              )}
            </div>
            <span className="mt-0.5 font-mono tabular-nums text-xs text-slate-500">
              Exato: {formatBRL(currentNumbers.lucroLiquido)}
            </span>
          </div>
        </div>

        {/* Missing Data Audit Alert Banner (shown strictly when accounts are missing) */}
        {missingDataAlerts.length > 0 && (
          <div
            role="status"
            className="mt-5 p-3.5 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-3"
          >
            <AlertTriangle
              className="w-4 h-4 text-amber-600 mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <div className="text-xs text-amber-900 leading-relaxed">
              <p className="font-semibold">
                Auditoria de Dados: limitações identificadas no documento original
              </p>
              <ul className="mt-1 space-y-0.5 list-disc list-inside text-amber-800">
                {missingDataAlerts.map((alert, idx) => (
                  <li key={idx}>{alert}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
