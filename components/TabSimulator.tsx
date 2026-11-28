'use client';

import React, { useMemo, useState } from 'react';
import {
  RotateCcw,
  AlertOctagon,
  AlertTriangle,
  ShieldCheck,
  Sliders,
  Gauge,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Cell,
  Legend,
} from 'recharts';
import type { FinancialAnalysisResult, SimulatorInputs } from '@/types/financial';
import {
  deriveDefaultSimulatorInputs,
  runFinancialSimulation,
} from '@/lib/simulator';
import {
  formatBRL,
  formatMultiple,
  formatPercent,
  formatPpDelta,
} from '@/lib/formatters';

interface TabSimulatorProps {
  analysis: FinancialAnalysisResult;
}

function formatAxisCompact(val: number): string {
  const abs = Math.abs(val);
  const sign = val < 0 ? '-' : '';
  if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(1)}bi`;
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1)}mi`;
  if (abs >= 1_000) return `${sign}${(abs / 1_000).toFixed(0)}k`;
  return `${sign}${abs.toFixed(0)}`;
}

export function TabSimulator({ analysis }: TabSimulatorProps) {
  const defaultInputs = useMemo(
    () => deriveDefaultSimulatorInputs(analysis.currentNumbers),
    [analysis.currentNumbers]
  );

  const [inputs, setInputs] = useState<SimulatorInputs>(defaultInputs);

  const metrics = useMemo(
    () => runFinancialSimulation(analysis.currentNumbers, inputs),
    [analysis.currentNumbers, inputs]
  );

  const handleReset = () => setInputs(defaultInputs);

  const applyStressPreset = () => {
    setInputs({
      ...defaultInputs,
      revenueGrowthPct: -15,
      fixedCostInflationPct: 8,
      interestRateShockPp: 3.0,
      debtDeltaAmount: 0,
    });
  };

  const applyGrowthPreset = () => {
    const amortize =
      metrics.baseGrossDebt > 0
        ? -Math.round((metrics.baseGrossDebt * 0.2) / 100_000) * 100_000
        : 0;
    setInputs({
      ...defaultInputs,
      revenueGrowthPct: 18,
      fixedCostInflationPct: 4,
      interestRateShockPp: -1.5,
      debtDeltaAmount: amortize,
    });
  };

  // Comparative Base vs Projected Bar Chart Data
  const comparisonChartData = [
    {
      name: 'Receita Líq.',
      Base: Math.round(metrics.baseRevenue),
      Projetado: Math.round(metrics.projectedRevenue),
    },
    {
      name: 'EBIT',
      Base: Math.round(metrics.baseEbit),
      Projetado: Math.round(metrics.projectedEbit),
    },
    {
      name: 'Desp. Fin.',
      Base: Math.round(metrics.baseFinancialExpense),
      Projetado: Math.round(metrics.projectedFinancialExpense),
    },
    {
      name: 'Lucro Líq.',
      Base: Math.round(metrics.baseNetIncome),
      Projetado: Math.round(metrics.projectedNetIncome),
    },
  ];

  // Net Income Sensitivity Bridge Data
  const bridgeChartData = [
    {
      name: 'LL Base',
      value: Math.round(metrics.bridge.baseNetIncome),
      fill: '#475569',
    },
    {
      name: 'Efeito Receita',
      value: Math.round(metrics.bridge.revenueContributionImpact),
      fill: metrics.bridge.revenueContributionImpact >= 0 ? '#059669' : '#DC2626',
    },
    {
      name: 'Inflação Fixa',
      value: Math.round(metrics.bridge.fixedCostInflationImpact),
      fill: metrics.bridge.fixedCostInflationImpact >= 0 ? '#059669' : '#D97706',
    },
    {
      name: 'Juros & Dívida',
      value: Math.round(metrics.bridge.interestAndDebtImpact),
      fill: metrics.bridge.interestAndDebtImpact >= 0 ? '#059669' : '#DC2626',
    },
    {
      name: 'Efeito IR/CSLL',
      value: Math.round(metrics.bridge.taxEffectImpact),
      fill: '#64748B',
    },
    {
      name: 'LL Projetado',
      value: Math.round(metrics.bridge.projectedNetIncome),
      fill: metrics.bridge.projectedNetIncome >= 0 ? '#0F172A' : '#DC2626',
    },
  ];

  // Thermometer classification
  const coverageStatus =
    metrics.projectedInterestCoverage === null
      ? 'sem_divida'
      : metrics.projectedInterestCoverage < 1.5 || metrics.alerts.negativeNetIncome
        ? 'critico'
        : metrics.projectedInterestCoverage < 2.5
          ? 'atencao'
          : 'saudavel';

  const coverageMeterPct =
    metrics.projectedInterestCoverage === null
      ? 100
      : Math.min(100, Math.max(4, (metrics.projectedInterestCoverage / 5) * 100));

  const kpiCards = [
    {
      label: 'Receita Líquida',
      base: formatBRL(metrics.baseRevenue, true),
      projected: formatBRL(metrics.projectedRevenue, true),
      deltaText: formatPercent(
        metrics.baseRevenue > 0
          ? ((metrics.projectedRevenue - metrics.baseRevenue) / metrics.baseRevenue) * 100
          : 0,
        { showSign: true, decimals: 1 }
      ),
      isPositive: metrics.projectedRevenue >= metrics.baseRevenue,
      isNegative: metrics.projectedRevenue < metrics.baseRevenue,
    },
    {
      label: metrics.projectedEbitda !== null ? 'EBIT / EBITDA' : 'EBIT Operacional',
      base:
        metrics.baseEbitda !== null
          ? `${formatBRL(metrics.baseEbit, true)} / ${formatBRL(metrics.baseEbitda, true)}`
          : formatBRL(metrics.baseEbit, true),
      projected: formatBRL(metrics.projectedEbit, true),
      subProjected:
        metrics.projectedEbitda !== null
          ? `EBITDA: ${formatBRL(metrics.projectedEbitda, true)}`
          : undefined,
      deltaText: formatBRL(metrics.projectedEbit - metrics.baseEbit, true),
      isPositive: metrics.projectedEbit >= metrics.baseEbit,
      isNegative: metrics.projectedEbit < metrics.baseEbit,
    },
    {
      label: 'Despesa Financeira',
      base: formatBRL(metrics.baseFinancialExpense, true),
      projected: formatBRL(metrics.projectedFinancialExpense, true),
      deltaText: formatBRL(
        metrics.projectedFinancialExpense - metrics.baseFinancialExpense,
        true
      ),
      // Lower financial expense is positive
      isPositive: metrics.projectedFinancialExpense <= metrics.baseFinancialExpense,
      isNegative: metrics.projectedFinancialExpense > metrics.baseFinancialExpense,
    },
    {
      label: 'Lucro Líquido',
      base: formatBRL(metrics.baseNetIncome, true),
      projected: formatBRL(metrics.projectedNetIncome, true),
      deltaText: formatBRL(metrics.projectedNetIncome - metrics.baseNetIncome, true),
      isPositive: metrics.projectedNetIncome >= metrics.baseNetIncome && metrics.projectedNetIncome >= 0,
      isNegative: metrics.projectedNetIncome < metrics.baseNetIncome || metrics.projectedNetIncome < 0,
    },
    {
      label: 'Margem Líquida',
      base: formatPercent(metrics.baseNetMarginPct, { decimals: 2 }),
      projected: formatPercent(metrics.projectedNetMarginPct, { decimals: 2 }),
      deltaText: formatPpDelta(metrics.projectedNetMarginPct - metrics.baseNetMarginPct),
      isPositive: metrics.projectedNetMarginPct >= metrics.baseNetMarginPct && metrics.projectedNetMarginPct >= 0,
      isNegative: metrics.projectedNetMarginPct < metrics.baseNetMarginPct || metrics.projectedNetMarginPct < 0,
    },
  ];

  const fixedSharePct = 100 - inputs.variableCostSharePct;
  const quickDebtStep =
    metrics.baseGrossDebt > 0
      ? Math.round((metrics.baseGrossDebt * 0.25) / 100_000) * 100_000
      : 5_000_000;

  return (
    <div className="space-y-6">
      {/* Header + Presets Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Simulador de Projeções &amp; Sensibilidade (Ano Base: {analysis.currentPeriodLabel})
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Cálculo determinístico instantâneo em tempo real sobre os saldos auditados da
            empresa.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={applyStressPreset}
            className="px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-colors whitespace-nowrap cursor-pointer"
          >
            Estresse Macro (-15% Rec · +3 p.p. CDI)
          </button>
          <button
            type="button"
            onClick={applyGrowthPreset}
            className="px-3 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors whitespace-nowrap cursor-pointer"
          >
            Expansão (+18% Rec · -20% Dívida)
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Restaurar Base</span>
          </button>
        </div>
      </div>

      {/* Critical Alert Banner when Net Income < 0 or Coverage < 1.5x */}
      {(metrics.alerts.negativeNetIncome || metrics.alerts.lowInterestCoverage) && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-start gap-3"
        >
          <AlertOctagon
            className="w-5 h-5 text-red-600 mt-0.5 shrink-0"
            aria-hidden="true"
          />
          <div className="text-sm text-red-900">
            <p className="font-semibold">
              Alerta de Insolvência / Estresse Financeiro no Cenário Projetado
            </p>
            <p className="mt-0.5 text-red-800 leading-relaxed">
              {metrics.alerts.negativeNetIncome &&
                `O Lucro Líquido projetado tornou-se negativo (${formatBRL(metrics.projectedNetIncome, true)}). `}
              {metrics.alerts.lowInterestCoverage &&
                `O Índice de Cobertura de Juros caiu para ${formatMultiple(metrics.projectedInterestCoverage)} (abaixo do limite crítico de 1,50x), indicando risco elevado no serviço da dívida.`}
            </p>
          </div>
        </div>
      )}

      {/* Comparative KPI Strip: Base vs Projected */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {kpiCards.map((card) => (
          <div
            key={card.label}
            className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between"
          >
            <span className="text-xs font-medium text-slate-500">{card.label}</span>
            <div className="mt-2">
              <p
                className={`font-mono tabular-nums text-xl font-semibold tracking-tight ${
                  card.label === 'Lucro Líquido' && metrics.projectedNetIncome < 0
                    ? 'text-red-600'
                    : 'text-slate-900'
                }`}
              >
                {card.projected}
              </p>
              {card.subProjected && (
                <p className="font-mono tabular-nums text-[11px] text-slate-500 mt-0.5">
                  {card.subProjected}
                </p>
              )}
            </div>
            <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 text-xs font-mono tabular-nums">
              <span className="text-slate-500 truncate">Base: {card.base}</span>
              <span
                className={`font-medium shrink-0 ${
                  card.isNegative
                    ? 'text-red-600'
                    : card.isPositive
                      ? 'text-emerald-700'
                      : 'text-slate-600'
                }`}
              >
                {card.deltaText}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Main Simulator Workspace: Controls (Left 5 cols) + Thermometer & Charts (Right 7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive Parameters Panel */}
        <section
          aria-label="Parâmetros da Simulação"
          className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-6"
        >
          <div className="pb-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Premissas de Sensibilidade
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Ajuste as variáveis operacionais e financeiras
              </p>
            </div>
            <Sliders className="w-4 h-4 text-slate-400" aria-hidden="true" />
          </div>

          {/* 1. Revenue Growth Slider */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <label
                htmlFor="sim-revenue"
                className="text-sm font-medium text-slate-900"
              >
                1. Variação na Receita Líquida
              </label>
              <span
                className={`font-mono tabular-nums text-sm font-semibold ${
                  inputs.revenueGrowthPct > 0
                    ? 'text-emerald-700'
                    : inputs.revenueGrowthPct < 0
                      ? 'text-red-600'
                      : 'text-slate-700'
                }`}
              >
                {formatPercent(inputs.revenueGrowthPct, { showSign: true, decimals: 0 })}
              </span>
            </div>
            <input
              id="sim-revenue"
              type="range"
              min={-30}
              max={50}
              step={1}
              value={inputs.revenueGrowthPct}
              onChange={(e) =>
                setInputs((prev) => ({
                  ...prev,
                  revenueGrowthPct: Number(e.target.value),
                }))
              }
              className="w-full finsight-slider"
            />
            <div className="mt-1 flex justify-between font-mono text-[11px] text-slate-400">
              <span>-30%</span>
              <span>0%</span>
              <span>+50%</span>
            </div>
          </div>

          {/* 2. Cost Elasticity: Variable vs Fixed + Fixed Cost Inflation */}
          <div className="pt-5 border-t border-slate-100 space-y-4">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <label
                  htmlFor="sim-var-share"
                  className="text-sm font-medium text-slate-900"
                >
                  2. Estrutura de Custos (Variável vs. Fixo)
                </label>
                <span className="font-mono tabular-nums text-xs font-semibold text-slate-800">
                  {inputs.variableCostSharePct}% var · {fixedSharePct}% fixo
                </span>
              </div>
              <input
                id="sim-var-share"
                type="range"
                min={0}
                max={100}
                step={5}
                value={inputs.variableCostSharePct}
                onChange={(e) =>
                  setInputs((prev) => ({
                    ...prev,
                    variableCostSharePct: Number(e.target.value),
                  }))
                }
                className="w-full finsight-slider"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Custos variáveis acompanham proporcionalmente a receita; custos fixos sofrem
                reajuste inflacionário abaixo.
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <label
                  htmlFor="sim-fixed-inflation"
                  className="text-xs font-medium text-slate-700"
                >
                  Inflação / Reajuste nos Custos e Despesas Fixas
                </label>
                <span className="font-mono tabular-nums text-xs font-semibold text-amber-700">
                  +{inputs.fixedCostInflationPct.toFixed(1)}%
                </span>
              </div>
              <input
                id="sim-fixed-inflation"
                type="range"
                min={0}
                max={20}
                step={0.5}
                value={inputs.fixedCostInflationPct}
                onChange={(e) =>
                  setInputs((prev) => ({
                    ...prev,
                    fixedCostInflationPct: Number(e.target.value),
                  }))
                }
                className="w-full finsight-slider"
              />
              <div className="mt-1 flex justify-between font-mono text-[11px] text-slate-400">
                <span>0%</span>
                <span>+10%</span>
                <span>+20%</span>
              </div>
            </div>
          </div>

          {/* 3. Interest Rate Shock (CDI) */}
          <div className="pt-5 border-t border-slate-100">
            <div className="flex items-center justify-between gap-2 mb-2">
              <label
                htmlFor="sim-interest-shock"
                className="text-sm font-medium text-slate-900"
              >
                3. Choque na Taxa de Juros / CDI
              </label>
              <span
                className={`font-mono tabular-nums text-sm font-semibold ${
                  inputs.interestRateShockPp > 0
                    ? 'text-red-600'
                    : inputs.interestRateShockPp < 0
                      ? 'text-emerald-700'
                      : 'text-slate-700'
                }`}
              >
                {formatPpDelta(inputs.interestRateShockPp)}
              </span>
            </div>
            <input
              id="sim-interest-shock"
              type="range"
              min={-4}
              max={6}
              step={0.25}
              value={inputs.interestRateShockPp}
              onChange={(e) =>
                setInputs((prev) => ({
                  ...prev,
                  interestRateShockPp: Number(e.target.value),
                }))
              }
              className="w-full finsight-slider"
            />
            <div className="mt-1 flex justify-between font-mono text-[11px] text-slate-400">
              <span>-4,0 p.p.</span>
              <span>
                Custo dívida: {metrics.impliedBaseDebtRatePct.toFixed(1)}% →{' '}
                {metrics.projectedDebtRatePct.toFixed(1)}% a.a.
              </span>
              <span>+6,0 p.p.</span>
            </div>
          </div>

          {/* 4. Debt Amortization or New Debt Issuance */}
          <div className="pt-5 border-t border-slate-100">
            <div className="flex items-center justify-between gap-2 mb-2">
              <label
                htmlFor="sim-debt-delta"
                className="text-sm font-medium text-slate-900"
              >
                4. Amortização (-) ou Nova Dívida (+)
              </label>
              <span className="font-mono tabular-nums text-xs text-slate-500">
                Dívida proj.: {formatBRL(metrics.projectedGrossDebt, true)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-slate-500 shrink-0">R$</span>
              <input
                id="sim-debt-delta"
                type="number"
                step={100000}
                value={inputs.debtDeltaAmount}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setInputs((prev) => ({
                    ...prev,
                    debtDeltaAmount: Number.isNaN(val) ? 0 : val,
                  }));
                }}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
              />
            </div>

            <div className="mt-2.5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  setInputs((prev) => ({ ...prev, debtDeltaAmount: -quickDebtStep }))
                }
                className="px-2.5 py-1 text-xs font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100 transition-colors cursor-pointer"
              >
                Amortizar {formatBRL(quickDebtStep, true)}
              </button>
              <button
                type="button"
                onClick={() => setInputs((prev) => ({ ...prev, debtDeltaAmount: 0 }))}
                className="px-2.5 py-1 text-xs font-mono text-slate-600 bg-slate-100 border border-slate-200 rounded-md hover:bg-slate-200 transition-colors cursor-pointer"
              >
                Zero
              </button>
              <button
                type="button"
                onClick={() =>
                  setInputs((prev) => ({ ...prev, debtDeltaAmount: quickDebtStep }))
                }
                className="px-2.5 py-1 text-xs font-mono text-amber-800 bg-amber-50 border border-amber-200 rounded-md hover:bg-amber-100 transition-colors cursor-pointer"
              >
                Captar +{formatBRL(quickDebtStep, true)}
              </button>
            </div>
            <p className="mt-2 text-[11px] text-slate-500">
              Alíquota efetiva de IR/CSLL calibrada no ano base:{' '}
              <span className="font-mono tabular-nums font-medium text-slate-700">
                {metrics.effectiveTaxRatePct.toFixed(1)}%
              </span>
              {metrics.usedFallbackDebtRate
                ? ' · Taxa de juros base estimada pelo CDI de referência (11,75% a.a.) por ausência de dívida onerosa detalhada.'
                : ''}
            </p>
          </div>
        </section>

        {/* Right: Debt Risk Thermometer + Comparative Charts */}
        <div className="lg:col-span-7 space-y-6">
          {/* Debt Risk Thermometer */}
          <section
            aria-label="Termômetro de Risco de Endividamento"
            className="bg-white border border-slate-200 rounded-xl p-6"
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Termômetro de Risco de Endividamento
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Monitoramento automático da capacidade de pagamento de juros e alavancagem
                </p>
              </div>
              <div className="shrink-0">
                {coverageStatus === 'critico' ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                    <AlertOctagon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Risco Crítico</span>
                  </span>
                ) : coverageStatus === 'atencao' ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-700">
                    <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Atenção Moderada</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700">
                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Cobertura Saudável</span>
                  </span>
                )}
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-6">
              {/* Interest Coverage Ratio */}
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Índice de Cobertura de Juros (EBIT / Desp. Fin.)</span>
                  <Gauge className="w-4 h-4 text-slate-400" aria-hidden="true" />
                </div>
                <div className="mt-1.5 flex items-baseline gap-3">
                  <span
                    className={`font-mono tabular-nums text-2xl font-bold ${
                      metrics.alerts.lowInterestCoverage
                        ? 'text-red-600'
                        : coverageStatus === 'atencao'
                          ? 'text-amber-600'
                          : 'text-emerald-700'
                    }`}
                  >
                    {formatMultiple(metrics.projectedInterestCoverage)}
                  </span>
                  <span className="font-mono tabular-nums text-xs text-slate-500">
                    Base: {formatMultiple(metrics.baseInterestCoverage)}
                  </span>
                </div>

                {/* Thermometer Gauge Bar with 1.5x threshold marker */}
                <div className="mt-3 relative">
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-200 ${
                        coverageStatus === 'critico'
                          ? 'bg-red-600'
                          : coverageStatus === 'atencao'
                            ? 'bg-amber-500'
                            : 'bg-emerald-600'
                      }`}
                      style={{ width: `${coverageMeterPct}%` }}
                    />
                  </div>
                  <div className="mt-1.5 flex justify-between font-mono text-[10px] text-slate-400">
                    <span>0x</span>
                    <span className="text-red-600 font-medium">Limite 1,5x</span>
                    <span>3,0x</span>
                    <span>5,0x+</span>
                  </div>
                </div>
              </div>

              {/* Net Debt / EBIT */}
              <div className="sm:border-l sm:border-slate-200 sm:pl-6">
                <span className="text-xs text-slate-500 block">
                  Alavancagem (Dívida Líquida / EBIT)
                </span>
                <div className="mt-1.5 flex items-baseline gap-3">
                  <span
                    className={`font-mono tabular-nums text-2xl font-bold ${
                      metrics.alerts.highLeverage
                        ? 'text-red-600'
                        : (metrics.projectedNetDebtToEbit ?? 0) > 2.5
                          ? 'text-amber-600'
                          : 'text-slate-900'
                    }`}
                  >
                    {metrics.projectedNetDebtToEbit !== null &&
                    metrics.projectedNetDebtToEbit >= 99
                      ? 'EBIT ≤ 0'
                      : formatMultiple(metrics.projectedNetDebtToEbit)}
                  </span>
                  <span className="font-mono tabular-nums text-xs text-slate-500">
                    Base: {formatMultiple(metrics.baseNetDebtToEbit)}
                  </span>
                </div>
                <p className="mt-3 text-xs text-slate-600 leading-relaxed">
                  Dívida Líquida projetada de{' '}
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {formatBRL(metrics.projectedNetDebt, true)}
                  </span>{' '}
                  (Dívida Bruta {formatBRL(metrics.projectedGrossDebt, true)} menos Caixa).
                </p>
              </div>
            </div>
          </section>

          {/* Chart 1: Sensitivity Impact on Bottom Line (Net Income Bridge) */}
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="mb-4">
              <h3 className="text-sm font-semibold text-slate-900">
                Impacto de Receita, Custos e Juros na Última Linha (Lucro Líquido)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Decomposição em Reais da variação entre o Lucro Líquido Base e o Projetado
              </p>
            </div>
            <div className="h-[230px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={bridgeChartData}
                  margin={{ top: 10, right: 12, left: 4, bottom: 4 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#E2E8F0"
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: '#475569' }}
                    axisLine={{ stroke: '#CBD5E1' }}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={formatAxisCompact}
                    tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'var(--font-mono)' }}
                    axisLine={false}
                    tickLine={false}
                    width={58}
                  />
                  <Tooltip
                    cursor={{ fill: '#F1F5F9' }}
                    formatter={(value: unknown) => [formatBRL(Number(value)), 'Impacto']}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E2E8F0',
                      borderRadius: '8px',
                      fontSize: '12px',
                      fontFamily: 'var(--font-mono)',
                    }}
                  />
                  <ReferenceLine y={0} stroke="#94A3B8" />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={44}>
                    {bridgeChartData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Chart 2: Base vs Projected DRE Comparison */}
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="mb-4">
              <h3 className="text-sm font-semibold text-slate-900">
                Comparativo DRE — Cenário Base vs. Cenário Projetado
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Evolução simultânea de Receita Líquida, EBIT, Despesa Financeira e Lucro
                Líquido
              </p>
            </div>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={comparisonChartData}
                  margin={{ top: 10, right: 12, left: 4, bottom: 4 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#E2E8F0"
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: '#475569' }}
                    axisLine={{ stroke: '#CBD5E1' }}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={formatAxisCompact}
                    tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'var(--font-mono)' }}
                    axisLine={false}
                    tickLine={false}
                    width={58}
                  />
                  <Tooltip
                    cursor={{ fill: '#F1F5F9' }}
                    formatter={(value: unknown, name: unknown) => [
                      formatBRL(Number(value)),
                      String(name),
                    ]}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E2E8F0',
                      borderRadius: '8px',
                      fontSize: '12px',
                      fontFamily: 'var(--font-mono)',
                    }}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: '12px', paddingTop: '6px' }}
                    iconType="square"
                  />
                  <ReferenceLine y={0} stroke="#94A3B8" />
                  <Bar
                    dataKey="Base"
                    fill="#94A3B8"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={32}
                  />
                  <Bar
                    dataKey="Projetado"
                    fill="#0F172A"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={32}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
