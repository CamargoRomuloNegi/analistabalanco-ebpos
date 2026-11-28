'use client';

import React, { useRef, useState } from 'react';
import {
  Upload,
  FileSpreadsheet,
  FileText,
  ArrowRight,
  AlertCircle,
  Loader2,
  CheckCircle2,
  BookOpen,
} from 'lucide-react';
import { motion } from 'motion/react';

interface UploadWorkspaceProps {
  isProcessing: boolean;
  processingStage: string;
  errorMessage: string | null;
  onFileSelected: (file: File) => void;
  onLoadSample: () => void;
}

const ACCEPTED_EXTENSIONS = '.pdf,.xlsx,.xls,.csv,.docx';

export function UploadWorkspace({
  isProcessing,
  processingStage,
  errorMessage,
  onFileSelected,
  onLoadSample,
}: UploadWorkspaceProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!isProcessing) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (isProcessing) return;
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onFileSelected(file);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelected(file);
    }
    e.target.value = '';
  };

  return (
    <main className="max-w-[1200px] mx-auto px-6 py-12 md:py-16">
      {/* Hero + Primary Smart Upload Split */}
      <section
        id="upload-area"
        className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch"
      >
        {/* Left: Editorial Executive Proposition */}
        <div className="lg:col-span-6 flex flex-col justify-between py-2">
          <div>
            <p className="text-xs font-medium text-slate-500 tracking-normal mb-4">
              Metodologia Assaf Neto · CPC 00 / CPC 26 · Modelos Fleuriet &amp; DuPont
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-bold tracking-tight text-slate-900 leading-[1.14] [text-wrap:balance]">
              Análise fundamentalista executiva para demonstrações contábeis.
            </h1>
            <p className="mt-5 text-base text-slate-600 leading-relaxed max-w-xl">
              Envie um Balanço Patrimonial, DRE ou Balancete em PDF, Excel, CSV ou Word.
              Extraímos as contas sem inventar dados ausentes, calculamos os 13 indicadores
              clássicos com memória de cálculo auditável e liberamos um simulador de
              sensibilidade em tempo real.
            </p>

            {/* Primary & Secondary Action Pair */}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => inputRef.current?.click()}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Upload className="w-4 h-4" aria-hidden="true" />
                <span>Selecionar Demonstração</span>
              </button>
              <button
                type="button"
                disabled={isProcessing}
                onClick={onLoadSample}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-slate-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 hover:border-slate-400 disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-slate-600" aria-hidden="true" />
                <span>Carregar Balanço de Exemplo</span>
                <ArrowRight className="w-4 h-4 text-slate-500" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Quiet Methodological Proof Strip */}
          <div className="mt-10 pt-6 border-t border-slate-200 grid grid-cols-3 gap-4">
            <div>
              <p className="font-mono tabular-nums text-xl font-semibold text-slate-900">
                13
              </p>
              <p className="text-xs text-slate-600 mt-0.5">
                Indicadores com fórmula e substituição
              </p>
            </div>
            <div>
              <p className="font-mono tabular-nums text-xl font-semibold text-slate-900">
                5
              </p>
              <p className="text-xs text-slate-600 mt-0.5">
                Dimensões de risco classificadas
              </p>
            </div>
            <div>
              <p className="font-mono tabular-nums text-xl font-semibold text-slate-900">
                100%
              </p>
              <p className="text-xs text-slate-600 mt-0.5">
                Simulador determinístico instantâneo
              </p>
            </div>
          </div>
        </div>

        {/* Right: Smart Drag-and-Drop Card */}
        <div className="lg:col-span-6 flex">
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`w-full rounded-xl bg-white border transition-colors p-8 flex flex-col justify-between ${
              isDragging
                ? 'border-slate-900 bg-slate-50/70'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPTED_EXTENSIONS}
              onChange={handleFileChange}
              className="hidden"
              aria-label="Enviar demonstração financeira"
            />

            {isProcessing ? (
              <div className="my-auto py-10 flex flex-col items-center text-center">
                <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center mb-5">
                  <Loader2
                    className="w-6 h-6 text-slate-900 animate-spin"
                    aria-hidden="true"
                  />
                </div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Auditando e processando demonstração
                </h2>
                <p className="mt-2 text-sm text-slate-600 max-w-sm">
                  {processingStage}
                </p>
                <div className="mt-6 w-full max-w-xs h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-slate-900 rounded-full"
                    initial={{ x: '-100%' }}
                    animate={{ x: '100%' }}
                    transition={{ repeat: Infinity, duration: 1.4, ease: 'easeInOut' }}
                  />
                </div>
              </div>
            ) : (
              <>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => inputRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      inputRef.current?.click();
                    }
                  }}
                  className={`flex-1 min-h-[240px] rounded-lg border border-dashed transition-colors flex flex-col items-center justify-center text-center p-6 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
                    isDragging
                      ? 'border-slate-900 bg-slate-50'
                      : 'border-slate-300 hover:border-slate-500 hover:bg-slate-50/50'
                  }`}
                >
                  <div className="w-11 h-11 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center mb-4">
                    <Upload className="w-5 h-5 text-slate-800" aria-hidden="true" />
                  </div>
                  <p className="text-base font-semibold text-slate-900">
                    Arraste e solte sua demonstração financeira aqui
                  </p>
                  <p className="mt-1.5 text-sm text-slate-500">
                    ou clique para selecionar um arquivo do computador (até 18 MB)
                  </p>
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs font-mono text-slate-500">
                    <span>.PDF (leitura nativa)</span>
                    <span aria-hidden="true">·</span>
                    <span>.XLSX / .XLS / .CSV</span>
                    <span aria-hidden="true">·</span>
                    <span>.DOCX</span>
                  </div>
                </div>

                {errorMessage && (
                  <div
                    role="alert"
                    className="mt-4 p-3.5 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2.5 text-sm text-red-700"
                  >
                    <AlertCircle
                      className="w-4 h-4 mt-0.5 shrink-0 text-red-600"
                      aria-hidden="true"
                    />
                    <span>{errorMessage}</span>
                  </div>
                )}

                {/* Pipeline transparency strip */}
                <div className="mt-6 pt-5 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-600">
                  <div className="flex items-start gap-2.5">
                    <FileSpreadsheet
                      className="w-4 h-4 text-slate-700 mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-semibold text-slate-900">Planilhas &amp; Word</p>
                      <p className="mt-0.5 leading-relaxed">
                        Conversão estruturada local via SheetJS e Mammoth antes da análise.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <FileText
                      className="w-4 h-4 text-slate-700 mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-semibold text-slate-900">Relatórios em PDF</p>
                      <p className="mt-0.5 leading-relaxed">
                        Leitura multimodal direta preservando notas, tabelas e colunas comparativas.
                      </p>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Analytical Modules Overview (4-column hairline grid) */}
      <section id="modulos" className="mt-16 pt-12 border-t border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              Estrutura da entrega analítica
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Cada demonstração processada é organizada em quatro módulos complementares e
              auditáveis.
            </p>
          </div>
          <button
            type="button"
            onClick={onLoadSample}
            className="text-sm font-medium text-slate-900 hover:text-slate-600 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <span>Explorar com Indústria Metalúrgica Horizonte S.A. (2024 vs. 2025)</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="font-mono text-xs text-slate-500">01</p>
            <h3 className="mt-2 text-base font-semibold text-slate-900">
              Resumo Executivo
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Diagnóstico objetivo em exatamente 3 parágrafos para não contadores, matriz de
              riscos em 5 dimensões e veredito gerencial.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="font-mono text-xs text-slate-500">02</p>
            <h3 className="mt-2 text-base font-semibold text-slate-900">
              Indicadores Fundamentalistas
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Liquidez, Estrutura de Capital e Rentabilidade com status clássico e memória
              de cálculo exibindo fórmula e substituição numérica.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="font-mono text-xs text-slate-500">03</p>
            <h3 className="mt-2 text-base font-semibold text-slate-900">
              Destaques &amp; Fragilidades
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Alavancas de valor e anomalias ancoradas em Análise Horizontal e Vertical, com
              recomendações práticas acionáveis.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="font-mono text-xs text-slate-500">04</p>
            <h3 className="mt-2 text-base font-semibold text-slate-900">
              Simulador de Sensibilidade
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Projeções determinísticas de receita, custos fixos/variáveis, choque de CDI e
              dívida com termômetro de cobertura de juros.
            </p>
          </div>
        </div>
      </section>

      {/* Methodology & Data Audit Commitment */}
      <section id="metodologia" className="mt-12 pt-10 border-t border-slate-200">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="w-4 h-4 text-emerald-600 mt-1 shrink-0"
              aria-hidden="true"
            />
            <div>
              <h3 className="font-semibold text-slate-900">Tolerância zero à alucinação</h3>
              <p className="mt-1 text-slate-600 leading-relaxed">
                Quando uma conta essencial não consta no arquivo (como Estoques ou Despesa
                Financeira), o indicador dependente retorna N/D e o alerta aparece na barra de
                auditoria.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="w-4 h-4 text-emerald-600 mt-1 shrink-0"
              aria-hidden="true"
            />
            <div>
              <h3 className="font-semibold text-slate-900">Padrão Contábil Brasileiro</h3>
              <p className="mt-1 text-slate-600 leading-relaxed">
                Alinhado aos pronunciamentos CPC 00 e CPC 26 e à literatura de finanças
                corporativas de Alexandre Assaf Neto.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="w-4 h-4 text-emerald-600 mt-1 shrink-0"
              aria-hidden="true"
            />
            <div>
              <h3 className="font-semibold text-slate-900">Pronto para sala de aula</h3>
              <p className="mt-1 text-slate-600 leading-relaxed">
                Carregue o balanço comparativo 2024 vs. 2025 da Indústria Metalúrgica
                Horizonte S.A. em um clique para demonstrar análise e estresse financeiro ao
                vivo.
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
