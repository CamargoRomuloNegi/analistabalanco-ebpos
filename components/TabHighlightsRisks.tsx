'use client';

import React from 'react';
import {
  TrendingUp,
  AlertTriangle,
  AlertOctagon,
  ArrowRight,
  Info,
} from 'lucide-react';
import type { FinancialAnalysisResult } from '@/types/financial';

interface TabHighlightsRisksProps {
  analysis: FinancialAnalysisResult;
}

export function TabHighlightsRisks({ analysis }: TabHighlightsRisksProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
      {/* Left Column: Positive Highlights (Value Levers) */}
      <section aria-label="Destaques Positivos" className="space-y-4">
        <div className="pb-3 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Destaques Positivos — Alavancas de Valor
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Linhas do Balanço e DRE com desempenho superior e impacto financeiro favorável
            </p>
          </div>
          <TrendingUp className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
        </div>

        <div className="space-y-4">
          {analysis.positiveHighlights.map((item, idx) => (
            <article
              key={idx}
              className="bg-white border border-slate-200 border-l-[3px] border-l-emerald-600 rounded-xl p-5"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs text-slate-500">
                <span>{item.accountReference}</span>
                <span className="font-mono tabular-nums font-medium text-emerald-700">
                  {item.metricBadge}
                </span>
              </div>

              <h3 className="mt-1.5 text-base font-semibold text-slate-900">
                {item.title}
              </h3>

              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                {item.description}
              </p>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-500">Impacto financeiro</span>
                <span className="font-mono tabular-nums font-semibold text-emerald-700">
                  {item.financialImpact}
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Right Column: Attention Points & Fragilities */}
      <section aria-label="Pontos de Atenção e Fragilidades" className="space-y-4">
        <div className="pb-3 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Pontos de Atenção &amp; Fragilidades
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Anomalias, descasamentos e pressões financeiras acompanhados de ação corretiva
            </p>
          </div>
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" aria-hidden="true" />
        </div>

        <div className="space-y-4">
          {analysis.attentionPoints.map((item, idx) => {
            const isCritical = item.severity === 'Crítico';
            const isHigh = item.severity === 'Elevado';

            const leftBorderClass = isCritical
              ? 'border-l-red-600'
              : isHigh
                ? 'border-l-red-500'
                : 'border-l-amber-500';

            const severityStyle = isCritical
              ? 'text-red-700 bg-red-50 border-red-200'
              : isHigh
                ? 'text-orange-700 bg-orange-50 border-orange-200'
                : 'text-amber-700 bg-amber-50 border-amber-200';

            const SeverityIcon = isCritical
              ? AlertOctagon
              : isHigh
                ? AlertTriangle
                : Info;

            return (
              <article
                key={idx}
                className={`bg-white border border-slate-200 border-l-[3px] ${leftBorderClass} rounded-xl p-5`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-slate-500">{item.accountReference}</span>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-medium ${severityStyle}`}
                  >
                    <SeverityIcon className="w-3 h-3" aria-hidden="true" />
                    <span>{item.severity}</span>
                  </span>
                </div>

                <h3 className="mt-1.5 text-base font-semibold text-slate-900">
                  {item.title}
                </h3>

                <p className="mt-1 font-mono tabular-nums text-xs font-medium text-slate-700">
                  {item.metricBadge}
                </p>

                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  {item.description}
                </p>

                <div className="mt-4 pt-3 border-t border-slate-100">
                  <div className="flex items-start gap-2 text-xs text-slate-700 leading-relaxed">
                    <ArrowRight
                      className="w-3.5 h-3.5 text-slate-900 mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <div>
                      <span className="font-semibold text-slate-900">
                        Recomendação prática:{' '}
                      </span>
                      <span>{item.recommendation}</span>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
