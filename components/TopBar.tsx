'use client';

import React from 'react';
import { FilePlus2, Sparkles } from 'lucide-react';

export type ActiveTab =
  | 'resumo'
  | 'indicadores'
  | 'destaques'
  | 'simulador'
  | 'fallback';

interface TopBarProps {
  hasAnalysis: boolean;
  activeTab: ActiveTab;
  preUploadView: 'upload' | 'fallback';
  onSelectTab: (tab: ActiveTab) => void;
  onSelectPreUploadView: (view: 'upload' | 'fallback') => void;
  onResetToUpload: () => void;
  onLoadSample: () => void;
}

export function TopBar({
  hasAnalysis,
  activeTab,
  preUploadView,
  onSelectTab,
  onSelectPreUploadView,
  onResetToUpload,
  onLoadSample,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-[1280px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line wordmark */}
        <button
          type="button"
          onClick={onResetToUpload}
          className="text-lg font-bold tracking-tight text-slate-900 hover:text-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          FinSight Contábil AI
        </button>

        {/* Zone 2: 4–5 concise single-line navigation links */}
        <nav
          aria-label="Navegação principal"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          {hasAnalysis ? (
            <>
              <button
                type="button"
                onClick={() => onSelectTab('resumo')}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'resumo'
                    ? 'text-slate-900 border-slate-900'
                    : 'border-transparent hover:text-slate-900'
                }`}
              >
                Resumo
              </button>
              <button
                type="button"
                onClick={() => onSelectTab('indicadores')}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'indicadores'
                    ? 'text-slate-900 border-slate-900'
                    : 'border-transparent hover:text-slate-900'
                }`}
              >
                Indicadores
              </button>
              <button
                type="button"
                onClick={() => onSelectTab('destaques')}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'destaques'
                    ? 'text-slate-900 border-slate-900'
                    : 'border-transparent hover:text-slate-900'
                }`}
              >
                Destaques
              </button>
              <button
                type="button"
                onClick={() => onSelectTab('simulador')}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'simulador'
                    ? 'text-slate-900 border-slate-900'
                    : 'border-transparent hover:text-slate-900'
                }`}
              >
                Simulador
              </button>
              <button
                type="button"
                onClick={() => onSelectTab('fallback')}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'fallback'
                    ? 'text-slate-900 border-slate-900'
                    : 'border-transparent hover:text-slate-900'
                }`}
              >
                Fallback IA
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onSelectPreUploadView('upload')}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  preUploadView === 'upload'
                    ? 'text-slate-900 border-slate-900'
                    : 'border-transparent hover:text-slate-900'
                }`}
              >
                Enviar Balanço
              </button>
              <button
                type="button"
                onClick={() => onSelectPreUploadView('fallback')}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  preUploadView === 'fallback'
                    ? 'text-slate-900 border-slate-900'
                    : 'border-transparent hover:text-slate-900'
                }`}
              >
                Fallback IA
              </button>
              <a
                href="#metodologia"
                onClick={() => onSelectPreUploadView('upload')}
                className="py-1 border-b-2 border-transparent hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
              >
                Metodologia
              </a>
              <button
                type="button"
                onClick={onLoadSample}
                className="py-1 border-b-2 border-transparent hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Caso Prático
              </button>
            </>
          )}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          {hasAnalysis ? (
            <button
              type="button"
              onClick={onResetToUpload}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FilePlus2 className="w-4 h-4" aria-hidden="true" />
              <span>Nova Análise</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onLoadSample}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Carregar Exemplo</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
