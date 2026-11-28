'use client';

import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  RotateCcw,
  Shield,
  Sliders,
  Trash2,
  Zap,
  Server,
} from 'lucide-react';
import type {
  AiExecutionLogEntry,
  OpenRouterFallbackConfig,
} from '@/types/financial';

interface TabAiFallbackProps {
  config: OpenRouterFallbackConfig;
  onChangeConfig: (next: OpenRouterFallbackConfig) => void;
  onResetDefaults: () => void;
  executionLogs: AiExecutionLogEntry[];
}

const OPENROUTER_MODEL_PRESETS = [
  { id: 'openai/gpt-4o-mini', label: 'GPT-4o Mini', hint: 'Rápido e econômico' },
  { id: 'openai/gpt-4o', label: 'GPT-4o', hint: 'Alta precisão JSON' },
  { id: 'anthropic/claude-3.5-sonnet', label: 'Claude 3.5 Sonnet', hint: 'Análise executiva' },
  { id: 'google/gemini-2.5-flash', label: 'Gemini 2.5 Flash', hint: 'Multimodal PDF' },
  { id: 'deepseek/deepseek-chat-v3-0324', label: 'DeepSeek V3', hint: 'Raciocínio numérico' },
  { id: 'meta-llama/llama-3.3-70b-instruct', label: 'Llama 3.3 70B', hint: 'Modelo aberto' },
];

interface ConnectionTestResult {
  ok: boolean;
  modelUsed?: string;
  latencyMs?: number;
  error?: string;
}

export function TabAiFallback({
  config,
  onChangeConfig,
  onResetDefaults,
  executionLogs,
}: TabAiFallbackProps) {
  const [showKey, setShowKey] = useState(false);
  const [serverKeyConfigured, setServerKeyConfigured] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<ConnectionTestResult | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/ai-fallback/test')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && typeof data.serverKeyConfigured === 'boolean') {
          setServerKeyConfigured(data.serverKeyConfigured);
        }
      })
      .catch(() => {
        // Silent status check
      });
    return () => {
      active = false;
    };
  }, []);

  const hasAvailableKey = Boolean(config.apiKey.trim() || serverKeyConfigured);
  const isFallbackReady = config.enabled && hasAvailableKey;

  const updateField = <K extends keyof OpenRouterFallbackConfig>(
    key: K,
    value: OpenRouterFallbackConfig[K]
  ) => {
    setTestResult(null);
    onChangeConfig({ ...config, [key]: value });
  };

  const handleTestConnection = async () => {
    setIsTesting(true);
    setTestResult(null);
    try {
      const response = await fetch('/api/ai-fallback/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          apiKey: config.apiKey,
          model: config.model,
          baseUrl: config.baseUrl,
        }),
      });
      const data = (await response.json()) as ConnectionTestResult;
      setTestResult(data);
    } catch {
      setTestResult({
        ok: false,
        error: 'Erro de rede ao testar a conexão com o servidor.',
      });
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Master Switch */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Camada de IA Configurável &amp; Fallback OpenRouter
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Configure uma IA secundária compatível com OpenRouter para assumir
            automaticamente caso ocorra erro de execução ou falha no julgamento principal.
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={config.enabled}
          onClick={() => updateField('enabled', !config.enabled)}
          className={`inline-flex items-center gap-2.5 px-4 py-2 rounded-lg border text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            config.enabled
              ? 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800'
              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
          }`}
        >
          <Zap className="w-4 h-4" aria-hidden="true" />
          <span>{config.enabled ? 'Fallback Automático Ativo' : 'Ativar Fallback Automático'}</span>
        </button>
      </div>

      {/* 2-Stage Orchestration Pipeline Overview */}
      <section
        aria-label="Arquitetura de Execução da Camada de IA"
        className="bg-white border border-slate-200 rounded-xl p-5"
      >
        <div className="grid grid-cols-1 md:grid-cols-11 gap-4 items-center">
          {/* Stage 1: Primary Engine */}
          <div className="md:col-span-5 p-4 rounded-lg bg-slate-50 border border-slate-200">
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
              <span>01. Motor Principal (Servidor)</span>
              <span className="font-medium text-emerald-700">
                {config.enabled && config.forceFallbackForTesting
                  ? 'Pulado (modo teste)'
                  : 'Ativo'}
              </span>
            </div>
            <p className="mt-1.5 text-sm font-semibold text-slate-900">
              Gemini · <span className="font-mono font-normal">gemini-4-hydrogen</span>
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Raciocínio contábil com schema JSON estrito e leitura multimodal nativa de PDF.
            </p>
          </div>

          {/* Failover Arrow */}
          <div className="md:col-span-1 flex flex-col items-center justify-center text-slate-400 py-1">
            <ArrowRight className="w-5 h-5 rotate-90 md:rotate-0" aria-hidden="true" />
            <span className="text-[10px] font-medium text-slate-500 mt-0.5 text-center">
              Se falhar
            </span>
          </div>

          {/* Stage 2: Secondary OpenRouter Engine */}
          <div
            className={`md:col-span-5 p-4 rounded-lg border transition-colors ${
              isFallbackReady
                ? 'bg-emerald-50/40 border-emerald-200'
                : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
              <span>02. Motor Secundário (OpenRouter)</span>
              <span
                className={`font-medium ${
                  isFallbackReady
                    ? 'text-emerald-700'
                    : config.enabled
                      ? 'text-amber-700'
                      : 'text-slate-500'
                }`}
              >
                {isFallbackReady
                  ? 'Pronto para contingência'
                  : config.enabled
                    ? 'Informe uma chave'
                    : 'Desativado'}
              </span>
            </div>
            <p className="mt-1.5 text-sm font-semibold text-slate-900 truncate">
              OpenRouter ·{' '}
              <span className="font-mono font-normal">
                {config.model.trim() || 'openai/gpt-4o-mini'}
              </span>
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Assume o julgamento de forma transparente mantendo o mesmo formato de 4 abas.
            </p>
          </div>
        </div>
      </section>

      {/* Main Split: Configuration Form (Left 7 cols) + Execution History & Notes (Right 5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: OpenRouter Configuration Form */}
        <section
          aria-label="Configurações do Provedor OpenRouter"
          className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-6"
        >
          <div className="pb-4 border-b border-slate-100 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Credenciais e Modelo OpenRouter
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Padrão OpenRouter Chat Completions (<code className="font-mono">/chat/completions</code>)
              </p>
            </div>
            <Sliders className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
          </div>

          {/* OpenRouter API Key Input */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label
                htmlFor="openrouter-api-key"
                className="text-sm font-medium text-slate-900"
              >
                Chave de Acesso OpenRouter
              </label>
              {serverKeyConfigured && !config.apiKey.trim() && (
                <span className="text-xs font-medium text-emerald-700">
                  Chave do servidor configurada (opcional sobrescrever)
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <input
                  id="openrouter-api-key"
                  type={showKey ? 'text' : 'password'}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder={
                    serverKeyConfigured
                      ? 'Usando OPENROUTER_API_KEY do servidor (ou informe outra chave)'
                      : 'sk-or-v1-...'
                  }
                  value={config.apiKey}
                  onChange={(e) => updateField('apiKey', e.target.value)}
                  className="w-full pl-3.5 pr-10 py-2.5 text-sm font-mono text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((prev) => !prev)}
                  aria-label={showKey ? 'Ocultar chave' : 'Mostrar chave'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {config.apiKey && (
                <button
                  type="button"
                  onClick={() => updateField('apiKey', '')}
                  aria-label="Limpar chave da sessão"
                  className="p-2.5 text-slate-500 hover:text-red-600 bg-white border border-slate-200 rounded-lg hover:border-red-200 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            <p className="mt-1.5 text-xs text-slate-500 flex items-start gap-1.5 leading-relaxed">
              <Shield className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" aria-hidden="true" />
              <span>
                A chave informada permanece apenas na memória desta sessão (nunca é gravada
                em armazenamento local do navegador) e trafega via servidor por HTTPS.
              </span>
            </p>
          </div>

          {/* Primary Fallback Model Selection */}
          <div className="pt-4 border-t border-slate-100">
            <label
              htmlFor="openrouter-model"
              className="text-sm font-medium text-slate-900 block mb-1.5"
            >
              Modelo de IA Secundário (Slug OpenRouter)
            </label>
            <input
              id="openrouter-model"
              type="text"
              placeholder="ex: openai/gpt-4o-mini ou anthropic/claude-3.5-sonnet"
              value={config.model}
              onChange={(e) => updateField('model', e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm font-mono text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
            />

            {/* Quick Presets Grid */}
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2">
              {OPENROUTER_MODEL_PRESETS.map((preset) => {
                const isSelected = config.model.trim() === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => updateField('model', preset.id)}
                    className={`text-left px-3 py-2 rounded-lg border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <span className="block text-xs font-semibold truncate">
                      {preset.label}
                    </span>
                    <span
                      className={`block text-[11px] truncate mt-0.5 ${
                        isSelected ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {preset.hint}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Secondary Model Chain + Endpoint */}
          <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="openrouter-secondary-model"
                className="text-xs font-medium text-slate-700 block mb-1.5"
              >
                Modelo Reserva no OpenRouter (opcional)
              </label>
              <input
                id="openrouter-secondary-model"
                type="text"
                placeholder="ex: google/gemini-2.5-flash"
                value={config.secondaryModel}
                onChange={(e) => updateField('secondaryModel', e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Enviado via roteamento nativo <code className="font-mono">models[]</code>.
              </p>
            </div>

            <div>
              <label
                htmlFor="openrouter-base-url"
                className="text-xs font-medium text-slate-700 block mb-1.5"
              >
                Endpoint Base (Padrão OpenRouter)
              </label>
              <input
                id="openrouter-base-url"
                type="url"
                value={config.baseUrl}
                onChange={(e) => updateField('baseUrl', e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Padrão: <code className="font-mono">https://openrouter.ai/api/v1</code>
              </p>
            </div>
          </div>

          {/* Temperature & Timeout */}
          <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label htmlFor="openrouter-temp" className="font-medium text-slate-700">
                  Temperatura de Julgamento
                </label>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {config.temperature.toFixed(2)}
                </span>
              </div>
              <input
                id="openrouter-temp"
                type="range"
                min={0}
                max={0.5}
                step={0.05}
                value={config.temperature}
                onChange={(e) => updateField('temperature', Number(e.target.value))}
                className="w-full finsight-slider"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Recomendado 0,05 a 0,15 para máxima precisão contábil.
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label htmlFor="openrouter-timeout" className="font-medium text-slate-700">
                  Timeout Máximo
                </label>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {config.timeoutSeconds}s
                </span>
              </div>
              <input
                id="openrouter-timeout"
                type="range"
                min={15}
                max={110}
                step={5}
                value={config.timeoutSeconds}
                onChange={(e) => updateField('timeoutSeconds', Number(e.target.value))}
                className="w-full finsight-slider"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Tempo limite antes de interromper a chamada secundária.
              </p>
            </div>
          </div>

          {/* Validation Mode Toggle */}
          <div className="pt-4 border-t border-slate-100">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={config.forceFallbackForTesting}
                disabled={!config.enabled}
                onChange={(e) =>
                  updateField('forceFallbackForTesting', e.target.checked)
                }
                className="mt-1 h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
              />
              <div className="text-xs">
                <span className="font-semibold text-slate-900 block">
                  Simular erro no motor principal (forçar resposta via OpenRouter)
                </span>
                <span className="text-slate-500 leading-relaxed block mt-0.5">
                  Útil para testar em sala de aula ou validar o modelo secundário sem
                  precisar aguardar uma falha real na API principal.
                </span>
              </div>
            </label>
          </div>

          {/* Connection Test Feedback */}
          {testResult && (
            <div
              role="status"
              className={`p-3.5 rounded-lg border flex items-start gap-2.5 text-xs ${
                testResult.ok
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-900'
              }`}
            >
              {testResult.ok ? (
                <CheckCircle2
                  className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <AlertCircle
                  className="w-4 h-4 text-red-600 mt-0.5 shrink-0"
                  aria-hidden="true"
                />
              )}
              <div>
                {testResult.ok ? (
                  <>
                    <p className="font-semibold">
                      Conexão OpenRouter validada com sucesso
                    </p>
                    <p className="mt-0.5 font-mono tabular-nums text-emerald-800">
                      Modelo: {testResult.modelUsed} · Latência: {testResult.latencyMs} ms
                    </p>
                  </>
                ) : (
                  <>
                    <p className="font-semibold">Não foi possível conectar ao fallback</p>
                    <p className="mt-0.5 text-red-800">{testResult.error}</p>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={isTesting}
              onClick={handleTestConnection}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {isTesting ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Server className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{isTesting ? 'Validando modelo...' : 'Testar Conexão OpenRouter'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setTestResult(null);
                onResetDefaults();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Restaurar Padrões</span>
            </button>
          </div>
        </section>

        {/* Right: Session Execution History + Technical Notes */}
        <div className="lg:col-span-5 space-y-6">
          {/* Session History */}
          <section
            aria-label="Histórico de Execuções da Sessão"
            className="bg-white border border-slate-200 rounded-xl p-6"
          >
            <div className="pb-3 border-b border-slate-100">
              <h3 className="text-base font-semibold text-slate-900">
                Histórico de Execuções na Sessão
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Rastreabilidade em tempo real de qual motor respondeu cada demonstração
              </p>
            </div>

            {executionLogs.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-sm font-medium text-slate-700">
                  Nenhuma análise executada via IA nesta sessão
                </p>
                <p className="mt-1 text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
                  Envie um arquivo PDF, Excel, CSV ou DOCX para acompanhar aqui o motor
                  utilizado, o tempo de resposta e eventuais acionamentos de fallback.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 mt-2">
                {executionLogs.map((entry) => (
                  <div key={entry.id} className="py-3.5 first:pt-2 last:pb-0">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-900 truncate">
                        {entry.fileName}
                      </span>
                      <span className="font-mono tabular-nums text-slate-400 shrink-0">
                        {entry.timestamp}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                      <span
                        className={`font-medium ${
                          entry.status === 'erro'
                            ? 'text-red-600'
                            : entry.usedFallback
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                        }`}
                      >
                        {entry.status === 'erro'
                          ? 'Falha'
                          : entry.usedFallback
                            ? 'Fallback OpenRouter'
                            : 'Motor Principal Gemini'}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono text-slate-600 truncate max-w-[180px]">
                        {entry.modelUsed}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono tabular-nums text-slate-500">
                        {(entry.latencyMs / 1000).toFixed(1)}s
                      </span>
                    </div>
                    {entry.fallbackReason && (
                      <p className="mt-1 text-[11px] text-slate-500 leading-relaxed">
                        Motivo do acionamento: {entry.fallbackReason}
                      </p>
                    )}
                    {entry.errorMessage && (
                      <p className="mt-1 text-[11px] text-red-600 leading-relaxed">
                        {entry.errorMessage}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Operational Guide */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3.5">
            <h3 className="text-sm font-semibold text-slate-900">
              Padrões de Integração OpenRouter
            </h3>
            <ul className="space-y-2.5 text-xs text-slate-600 leading-relaxed">
              <li>
                <span className="font-semibold text-slate-900">Failover transparente:</span>{' '}
                Erros de cota, instabilidade ou JSON malformado no julgamento principal
                acionam automaticamente a IA secundária sem perder o arquivo enviado.
              </li>
              <li>
                <span className="font-semibold text-slate-900">Contrato contábil idêntico:</span>{' '}
                O modelo secundário recebe as mesmas instruções CPC 00/26 e Assaf Neto,
                passando por normalização estrutural para alimentar todas as 4 abas.
              </li>
              <li>
                <span className="font-semibold text-slate-900">Suporte a PDF e Planilhas:</span>{' '}
                Planilhas Excel/CSV e Word são enviadas em Markdown estruturado; PDFs usam
                o plugin <code className="font-mono text-slate-800">file-parser</code> do
                OpenRouter.
              </li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
