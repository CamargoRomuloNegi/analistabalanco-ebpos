'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  AlertOctagon,
  HelpCircle,
  Calculator,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import type {
  FinancialAnalysisResult,
  FundamentalIndicator,
  IndicatorCategory,
  IndicatorStatus,
} from '@/types/financial';
import { formatIndicatorValue } from '@/lib/formatters';

interface TabIndicatorsProps {
  analysis: FinancialAnalysisResult;
}

const SECTIONS: Array<{
  category: IndicatorCategory;
  title: string;
  subtitle: string;
}> = [
  {
    category: 'liquidez',
    title: 'Liquidez & Capital de Giro',
    subtitle:
      'Capacidade de honrar compromissos de curto prazo e folga financeira do ciclo operacional.',
  },
  {
    category: 'estrutura',
    title: 'Estrutura de Capital & Endividamento',
    subtitle:
      'Proporção entre recursos próprios e de terceiros, perfil de vencimento e imobilização patrimonial.',
  },
  {
    category: 'rentabilidade',
    title: 'Rentabilidade & Retorno',
    subtitle:
      'Eficiência operacional, conversão de vendas em lucro e remuneração dos ativos e do capital próprio.',
  },
];

function getStatusBadge(status: IndicatorStatus) {
  switch (status) {
    case 'saudavel':
      return {
        label: 'Saudável',
        className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        Icon: CheckCircle2,
      };
    case 'atencao':
      return {
        label: 'Atenção',
        className: 'bg-amber-50 text-amber-700 border-amber-200',
        Icon: AlertTriangle,
      };
    case 'critico':
      return {
        label: 'Crítico',
        className: 'bg-red-50 text-red-700 border-red-200',
        Icon: AlertOctagon,
      };
    case 'indisponivel':
      return {
        label: 'Dado ausente',
        className: 'bg-slate-100 text-slate-600 border-slate-200',
        Icon: HelpCircle,
      };
  }
}

export function TabIndicators({ analysis }: TabIndicatorsProps) {
  const [expandAllMemory, setExpandAllMemory] = useState(false);

  return (
    <div className="space-y-10">
      {/* Summary Header & Audit Notice */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Painel de Indicadores Fundamentalistas
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Clique em &ldquo;Ver memória de cálculo&rdquo; em qualquer indicador para auditar
            a fórmula e os valores exatos extraídos da demonstração.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setExpandAllMemory((prev) => !prev)}
          className="text-xs font-medium text-slate-700 hover:text-slate-900 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors whitespace-nowrap self-start sm:self-center cursor-pointer"
        >
          {expandAllMemory ? 'Ocultar memórias' : 'Expandir todas as memórias'}
        </button>
      </div>

      {SECTIONS.map((section) => {
        const sectionIndicators = analysis.indicators.filter(
          (ind) => ind.category === section.category
        );

        return (
          <section key={section.category} className="space-y-4">
            <div className="pb-2 border-b border-slate-200">
              <h3 className="text-base font-semibold text-slate-900">{section.title}</h3>
              <p className="text-xs text-slate-500 mt-0.5">{section.subtitle}</p>
            </div>

            {sectionIndicators.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">
                Nenhum indicador disponível nesta categoria para o documento enviado.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {sectionIndicators.map((indicator) => (
                  <IndicatorCardWithOverride
                    key={indicator.id}
                    indicator={indicator}
                    previousPeriodLabel={analysis.previousPeriodLabel}
                    forceExpanded={expandAllMemory}
                  />
                ))}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

function IndicatorCardWithOverride({
  indicator,
  previousPeriodLabel,
  forceExpanded,
}: {
  indicator: FundamentalIndicator;
  previousPeriodLabel: string | null;
  forceExpanded: boolean;
}) {
  const [localExpanded, setLocalExpanded] = useState(false);
  const isExpanded = forceExpanded || localExpanded;
  const badge = getStatusBadge(indicator.status);
  const StatusIcon = badge.Icon;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between transition-colors hover:border-slate-300">
      <div>
        <div className="flex items-start justify-between gap-3">
          <h4 className="text-sm font-semibold text-slate-900 leading-snug">
            {indicator.name}
          </h4>
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-medium whitespace-nowrap shrink-0 ${badge.className}`}
          >
            <StatusIcon className="w-3 h-3" aria-hidden="true" />
            <span>{badge.label}</span>
          </span>
        </div>

        <div className="mt-3 flex items-baseline gap-3">
          <span
            className={`font-mono tabular-nums text-2xl font-semibold tracking-tight ${
              indicator.value === null ? 'text-slate-400' : 'text-slate-900'
            }`}
          >
            {formatIndicatorValue(indicator.value, indicator.unit)}
          </span>
          {previousPeriodLabel && indicator.previousValue !== null && (
            <span className="font-mono tabular-nums text-xs text-slate-500">
              {previousPeriodLabel}:{' '}
              {formatIndicatorValue(indicator.previousValue, indicator.unit)}
            </span>
          )}
        </div>

        <p className="mt-3 text-sm text-slate-600 leading-relaxed">
          {indicator.interpretation}
        </p>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100">
        <button
          type="button"
          onClick={() => setLocalExpanded((prev) => !prev)}
          aria-expanded={isExpanded}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
        >
          <Calculator className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
          <span>Ver memória de cálculo</span>
          {isExpanded ? (
            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </button>

        {isExpanded && (
          <div className="mt-3 pt-3 border-t border-slate-100 space-y-2 text-xs bg-slate-50/80 -mx-5 -mb-5 px-5 py-3.5 rounded-b-xl">
            <div>
              <span className="text-slate-500 block">Fórmula</span>
              <code className="font-mono text-slate-800 block mt-0.5">
                {indicator.formula}
              </code>
            </div>
            <div>
              <span className="text-slate-500 block">Substituição Numérica</span>
              <code className="font-mono tabular-nums text-slate-900 font-medium block mt-0.5 break-words">
                {indicator.calculationSubstitution}
              </code>
            </div>
            <div>
              <span className="text-slate-500 block">Parâmetro de Referência</span>
              <span className="text-slate-700 block mt-0.5">{indicator.benchmark}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
