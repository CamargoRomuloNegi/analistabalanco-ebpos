'use client';

import React from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  AlertOctagon,
  Info,
  Target,
  Activity,
  Compass,
  Flag,
} from 'lucide-react';
import type { FinancialAnalysisResult, RiskLevel } from '@/types/financial';

interface TabExecutiveSummaryProps {
  analysis: FinancialAnalysisResult;
}

function getRiskVisuals(level: RiskLevel) {
  switch (level) {
    case 'Baixo':
      return {
        textColor: 'text-emerald-700',
        bgColor: 'bg-emerald-50',
        borderColor: 'border-emerald-200',
        barColor: 'bg-emerald-600',
        barWidth: 'w-1/4',
        Icon: ShieldCheck,
      };
    case 'Moderado':
      return {
        textColor: 'text-amber-700',
        bgColor: 'bg-amber-50',
        borderColor: 'border-amber-200',
        barColor: 'bg-amber-500',
        barWidth: 'w-2/4',
        Icon: Info,
      };
    case 'Elevado':
      return {
        textColor: 'text-orange-700',
        bgColor: 'bg-orange-50',
        borderColor: 'border-orange-200',
        barColor: 'bg-orange-600',
        barWidth: 'w-3/4',
        Icon: AlertTriangle,
      };
    case 'Crítico':
      return {
        textColor: 'text-red-700',
        bgColor: 'bg-red-50',
        borderColor: 'border-red-200',
        barColor: 'bg-red-600',
        barWidth: 'w-full',
        Icon: AlertOctagon,
      };
  }
}

export function TabExecutiveSummary({ analysis }: TabExecutiveSummaryProps) {
  const { executiveSummary } = analysis;

  const paragraphs = [
    {
      index: '01',
      label: 'Saúde Operacional, Receita e Eficiência de Margens',
      content: executiveSummary.paragraph1Operational,
    },
    {
      index: '02',
      label: 'Equilíbrio Financeiro, Liquidez de Curto Prazo e Endividamento',
      content: executiveSummary.paragraph2Financial,
    },
    {
      index: '03',
      label: 'Veredito Gerencial, Principal Risco e Prioridade Imediata',
      content: executiveSummary.paragraph3Verdict,
    },
  ];

  const conclusionItems = [
    {
      label: 'Situação Atual',
      text: executiveSummary.conclusion.situacaoAtual,
      Icon: Activity,
      tone: 'text-slate-800',
    },
    {
      label: 'Principal Problema',
      text: executiveSummary.conclusion.principalProblema,
      Icon: AlertTriangle,
      tone: 'text-amber-700',
    },
    {
      label: 'Principal Risco',
      text: executiveSummary.conclusion.principalRisco,
      Icon: Flag,
      tone: 'text-red-700',
    },
    {
      label: 'Prioridade de Correção',
      text: executiveSummary.conclusion.prioridadeCorrecao,
      Icon: Target,
      tone: 'text-emerald-700',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Main Split: 3-Paragraph Diagnosis (Left 7 cols) + 5-Dimension Risk Panel (Right 5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* 3-Paragraph Executive Diagnosis */}
        <article className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <div className="pb-5 border-b border-slate-100">
            <h2 className="text-lg font-semibold text-slate-900">
              Diagnóstico Executivo para Tomada de Decisão
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Síntese técnica em 3 parágrafos objetivos — leitura direta para diretoria e
              não contadores
            </p>
          </div>

          <div className="divide-y divide-slate-100">
            {paragraphs.map((item) => (
              <div key={item.index} className="py-5 first:pt-6 last:pb-0">
                <div className="flex items-baseline gap-2.5 mb-2">
                  <span className="font-mono text-xs font-semibold text-slate-400">
                    {item.index}.
                  </span>
                  <h3 className="text-sm font-semibold text-slate-900">{item.label}</h3>
                </div>
                <p className="text-[15px] text-slate-700 leading-[1.68] pl-6">
                  {item.content}
                </p>
              </div>
            ))}
          </div>
        </article>

        {/* 5-Dimension Risk Classification Panel */}
        <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <div className="pb-4 border-b border-slate-100 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Classificação de Riscos
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Avaliação fundamentalista em 5 dimensões
              </p>
            </div>
            <Compass className="w-5 h-5 text-slate-400 shrink-0" aria-hidden="true" />
          </div>

          <div className="divide-y divide-slate-100 mt-2">
            {executiveSummary.riskDimensions.map((item) => {
              const visuals = getRiskVisuals(item.level);
              const StatusIcon = visuals.Icon;

              return (
                <div key={item.dimension} className="py-4 first:pt-3 last:pb-1">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-slate-900">
                      {item.dimension}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-xs font-medium whitespace-nowrap ${visuals.bgColor} ${visuals.textColor} ${visuals.borderColor}`}
                    >
                      <StatusIcon className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{item.level}</span>
                    </span>
                  </div>

                  {/* Subtle severity bar */}
                  <div className="mt-2.5 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${visuals.barColor} ${visuals.barWidth}`}
                    />
                  </div>

                  <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                    {item.rationale}
                  </p>
                </div>
              );
            })}
          </div>
        </aside>
      </div>

      {/* Executive Conclusion Matrix */}
      <section
        aria-label="Quadro de Conclusão Executiva"
        className="bg-white border border-slate-200 rounded-xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/70">
          <h2 className="text-base font-semibold text-slate-900">
            Quadro de Conclusão Executiva
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-slate-200">
          {conclusionItems.map((block) => {
            const BlockIcon = block.Icon;
            return (
              <div key={block.label} className="p-6 flex flex-col">
                <div className={`flex items-center gap-2 text-xs font-semibold ${block.tone}`}>
                  <BlockIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{block.label}</span>
                </div>
                <p className="mt-2.5 text-sm text-slate-700 leading-relaxed">
                  {block.text}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
