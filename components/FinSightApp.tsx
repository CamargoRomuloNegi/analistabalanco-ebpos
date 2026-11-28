'use client';

import React, { useState } from 'react';
import {
  FileText,
  BarChart3,
  Scale,
  SlidersHorizontal,
  Cpu,
  Upload,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type {
  AiExecutionLogEntry,
  FinancialAnalysisResult,
  OpenRouterFallbackConfig,
} from '@/types/financial';
import { SAMPLE_COMPANY_ANALYSIS } from '@/lib/sample-data';
import { parseFinancialFile } from '@/lib/file-parser';
import { TopBar, type ActiveTab } from './TopBar';
import { UploadWorkspace } from './UploadWorkspace';
import { AuditStrip } from './AuditStrip';
import { StatementsDrawer } from './StatementsDrawer';
import { TabExecutiveSummary } from './TabExecutiveSummary';
import { TabIndicators } from './TabIndicators';
import { TabHighlightsRisks } from './TabHighlightsRisks';
import { TabSimulator } from './TabSimulator';
import { TabAiFallback } from './TabAiFallback';

const DEFAULT_FALLBACK_CONFIG: OpenRouterFallbackConfig = {
  enabled: true,
  apiKey: '',
  model: 'openai/gpt-4o-mini',
  secondaryModel: 'google/gemini-2.5-flash',
  baseUrl: 'https://openrouter.ai/api/v1',
  temperature: 0.1,
  timeoutSeconds: 60,
  forceFallbackForTesting: false,
};

const TABS: Array<{
  id: ActiveTab;
  label: string;
  shortLabel: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'resumo',
    label: 'Resumo Técnico Executivo',
    shortLabel: 'Resumo',
    Icon: FileText,
  },
  {
    id: 'indicadores',
    label: 'Indicadores Fundamentalistas',
    shortLabel: 'Indicadores',
    Icon: BarChart3,
  },
  {
    id: 'destaques',
    label: 'Destaques & Pontos de Atenção',
    shortLabel: 'Destaques',
    Icon: Scale,
  },
  {
    id: 'simulador',
    label: 'Simulador de Projeções',
    shortLabel: 'Simulador',
    Icon: SlidersHorizontal,
  },
  {
    id: 'fallback',
    label: 'Fallback IA (OpenRouter)',
    shortLabel: 'Fallback IA',
    Icon: Cpu,
  },
];

export function FinSightApp() {
  const [analysis, setAnalysis] = useState<FinancialAnalysisResult | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('resumo');
  const [preUploadView, setPreUploadView] = useState<'upload' | 'fallback'>('upload');
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStage, setProcessingStage] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isStatementsOpen, setIsStatementsOpen] = useState(false);

  // Kept strictly in React memory for the current session (never persisted in browser storage)
  const [fallbackConfig, setFallbackConfig] = useState<OpenRouterFallbackConfig>(
    DEFAULT_FALLBACK_CONFIG
  );
  const [executionLogs, setExecutionLogs] = useState<AiExecutionLogEntry[]>([]);

  const handleLoadSample = () => {
    setErrorMessage(null);
    setAnalysis({
      ...SAMPLE_COMPANY_ANALYSIS,
      aiExecution: {
        provider: 'sample',
        modelUsed: 'Caso Prático Auditado',
        usedFallback: false,
        latencyMs: 0,
      },
    });
    setActiveTab('resumo');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetToUpload = () => {
    setAnalysis(null);
    setErrorMessage(null);
    setIsStatementsOpen(false);
    setActiveTab('resumo');
    setPreUploadView('upload');
  };

  const handleFileSelected = async (file: File) => {
    setErrorMessage(null);
    setIsProcessing(true);
    const requestStartedAt = Date.now();

    try {
      setProcessingStage(`Lendo e estruturando "${file.name}" no navegador...`);
      const parsedPayload = await parseFinancialFile(file);

      const fallbackNotice =
        fallbackConfig.enabled && fallbackConfig.forceFallbackForTesting
          ? `Executando diretamente via Fallback OpenRouter (${fallbackConfig.model})...`
          : fallbackConfig.enabled && fallbackConfig.apiKey.trim()
            ? 'Executando auditoria contábil (com contingência OpenRouter armada)...'
            : 'Executando auditoria contábil e cálculos fundamentalistas...';

      setProcessingStage(`${parsedPayload.previewSummary}. ${fallbackNotice}`);

      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: parsedPayload.fileName,
          fileType: parsedPayload.fileType,
          mimeType: parsedPayload.mimeType,
          base64Data: parsedPayload.base64Data,
          extractedText: parsedPayload.extractedText,
          fallbackConfig,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data?.analysis) {
        throw new Error(
          data?.error ||
            'Não foi possível concluir a análise da demonstração financeira.'
        );
      }

      const result = data.analysis as FinancialAnalysisResult;
      const exec = result.aiExecution;

      setExecutionLogs((prev) => [
        {
          id: `${Date.now()}`,
          timestamp: new Date().toLocaleTimeString('pt-BR', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }),
          fileName: file.name,
          provider: exec?.provider === 'openrouter' ? 'openrouter' : 'gemini',
          modelUsed: exec?.modelUsed || 'gemini-4-hydrogen',
          usedFallback: Boolean(exec?.usedFallback),
          fallbackReason: exec?.fallbackReason,
          latencyMs: exec?.latencyMs ?? Date.now() - requestStartedAt,
          status: 'sucesso',
        },
        ...prev.slice(0, 9),
      ]);

      setAnalysis(result);
      setActiveTab('resumo');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Erro inesperado ao processar o arquivo enviado.';
      setErrorMessage(msg);
      setExecutionLogs((prev) => [
        {
          id: `${Date.now()}`,
          timestamp: new Date().toLocaleTimeString('pt-BR', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }),
          fileName: file.name,
          provider: fallbackConfig.forceFallbackForTesting ? 'openrouter' : 'gemini',
          modelUsed: fallbackConfig.forceFallbackForTesting
            ? fallbackConfig.model
            : 'gemini-4-hydrogen',
          usedFallback: Boolean(fallbackConfig.forceFallbackForTesting),
          latencyMs: Date.now() - requestStartedAt,
          status: 'erro',
          errorMessage: msg,
        },
        ...prev.slice(0, 9),
      ]);
    } finally {
      setIsProcessing(false);
      setProcessingStage('');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <TopBar
        hasAnalysis={analysis !== null}
        activeTab={activeTab}
        preUploadView={preUploadView}
        onSelectTab={setActiveTab}
        onSelectPreUploadView={setPreUploadView}
        onResetToUpload={handleResetToUpload}
        onLoadSample={handleLoadSample}
      />

      {analysis === null ? (
        <div className="flex-1">
          {/* Pre-upload segmented bar allowing immediate OpenRouter Fallback configuration */}
          <div className="max-w-[1200px] mx-auto px-6 pt-6">
            <div
              role="tablist"
              aria-label="Workspace inicial"
              className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl"
            >
              <button
                type="button"
                role="tab"
                aria-selected={preUploadView === 'upload'}
                onClick={() => setPreUploadView('upload')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  preUploadView === 'upload'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Upload className="w-4 h-4" aria-hidden="true" />
                <span>Enviar Demonstração</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={preUploadView === 'fallback'}
                onClick={() => setPreUploadView('fallback')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  preUploadView === 'fallback'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Cpu className="w-4 h-4" aria-hidden="true" />
                <span>Fallback IA (OpenRouter)</span>
              </button>
            </div>
          </div>

          {preUploadView === 'upload' ? (
            <UploadWorkspace
              isProcessing={isProcessing}
              processingStage={processingStage}
              errorMessage={errorMessage}
              onFileSelected={handleFileSelected}
              onLoadSample={handleLoadSample}
            />
          ) : (
            <main className="max-w-[1200px] mx-auto px-6 py-8 pb-16">
              <TabAiFallback
                config={fallbackConfig}
                onChangeConfig={setFallbackConfig}
                onResetDefaults={() => setFallbackConfig(DEFAULT_FALLBACK_CONFIG)}
                executionLogs={executionLogs}
              />
            </main>
          )}
        </div>
      ) : (
        <div className="flex-1 flex flex-col">
          <AuditStrip
            analysis={analysis}
            onOpenStatements={() => setIsStatementsOpen(true)}
          />

          {/* 5-Tab Segmented Navigation Workspace */}
          <div className="max-w-[1280px] w-full mx-auto px-6 pt-6 pb-16 flex-1">
            <div
              role="tablist"
              aria-label="Módulos de Análise Financeira"
              className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl overflow-x-auto mb-8"
            >
              {TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                const TabIcon = tab.Icon;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    type="button"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex-1 min-w-fit inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <TabIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="hidden xl:inline">{tab.label}</span>
                    <span className="xl:hidden">{tab.shortLabel}</span>
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={`${analysis.sourceFileName}-${activeTab}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              >
                {activeTab === 'resumo' && (
                  <TabExecutiveSummary analysis={analysis} />
                )}
                {activeTab === 'indicadores' && (
                  <TabIndicators analysis={analysis} />
                )}
                {activeTab === 'destaques' && (
                  <TabHighlightsRisks analysis={analysis} />
                )}
                {activeTab === 'simulador' && (
                  <TabSimulator analysis={analysis} />
                )}
                {activeTab === 'fallback' && (
                  <TabAiFallback
                    config={fallbackConfig}
                    onChangeConfig={setFallbackConfig}
                    onResetDefaults={() => setFallbackConfig(DEFAULT_FALLBACK_CONFIG)}
                    executionLogs={executionLogs}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          <StatementsDrawer
            isOpen={isStatementsOpen}
            onClose={() => setIsStatementsOpen(false)}
            analysis={analysis}
          />
        </div>
      )}

      <footer className="border-t border-slate-200 bg-white mt-auto">
        <div className="max-w-[1280px] mx-auto px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            FinSight Contábil AI · Análise Fundamentalista (CPC 00/26 · Assaf Neto)
          </span>
          <span>
            Uso analítico e educacional — confira sempre os saldos originais auditados.
          </span>
        </div>
      </footer>
    </div>
  );
}
