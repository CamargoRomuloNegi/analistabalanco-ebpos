import { GoogleGenAI, ThinkingLevel, Type, type Schema } from '@google/genai';
import type {
  AccountLine,
  AiExecutionMetadata,
  AttentionPointItem,
  CoreFinancialNumbers,
  FinancialAnalysisResult,
  FundamentalIndicator,
  HighlightItem,
  OpenRouterFallbackConfig,
  RiskDimension,
} from '@/types/financial';

export const DEFAULT_OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1';

const ALLOWED_COMPATIBLE_HOSTS = new Set([
  'openrouter.ai',
  'api.openrouter.ai',
  'api.openai.com',
  'api.groq.com',
  'api.together.xyz',
  'api.deepseek.com',
  'api.fireworks.ai',
  'api.mistral.ai',
]);

export function validateFallbackBaseUrl(rawUrl?: string): string {
  const trimmed = (rawUrl ?? '').trim();
  if (!trimmed) return DEFAULT_OPENROUTER_BASE_URL;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('URL do provedor de fallback inválida. Use o padrão https://openrouter.ai/api/v1.');
  }

  if (parsed.protocol !== 'https:') {
    throw new Error('A URL do provedor de fallback deve utilizar protocolo HTTPS.');
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_COMPATIBLE_HOSTS.has(host)) {
    throw new Error(
      `Host "${host}" não permitido na camada de fallback. Utilize https://openrouter.ai/api/v1 ou um provedor compatível autorizado.`
    );
  }

  // Strip trailing slash and optional /chat/completions suffix for consistent endpoint assembly
  return `${parsed.origin}${parsed.pathname}`
    .replace(/\/+$/, '')
    .replace(/\/chat\/completions$/i, '');
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

export const FINANCIAL_SYSTEM_INSTRUCTION = `Você é um Analista Financeiro Especialista em Demonstrações Contábeis Brasileiras (CPCs 00 e 26, metodologia de Assaf Neto, Análise Horizontal/Vertical, Liquidez, Estrutura de Capital, Rentabilidade e Modelo Fleuriet/DuPont).

CONDUTA ANALÍTICA RIGOROSA:
1. NUNCA invente, estime ou alucine dados ausentes. Diferencie sempre fato numérico de interpretação.
2. Se faltar alguma conta essencial no documento (ex: Estoques, Disponível, Dívida Onerosa Bruta, Despesa Financeira ou Período Anterior), registre claramente a limitação no array "missingDataAlerts" e retorne null nos campos numéricos e indicadores que dependem dessa conta (com status "indisponivel" e explicação objetiva na interpretação).
3. Converta TODOS os valores monetários extraídos para Reais absolutos (R$) consistentes quando o documento estiver em "R$ mil" ou "R$ milhões" (multiplicando por 1.000 ou 1.000.000), e informe isso claramente no campo "monetaryScaleNote".
4. Mantenha sinais claros na DRE: no objeto "currentNumbers" e "previousNumbers", armazene custosCmv, despesasOperacionais, despesaFinanceira, depreciacaoAmortizacao e impostosIrCsll como valores positivos (magnitude), enquanto resultadoFinanceiro, ebit, lucroBruto e lucroLiquido preservam seu sinal contábil (+ lucro/receita, - prejuízo/despesa líquida). Em "statementsTable", use sinal negativo nas contas redutoras da DRE para clareza visual.

TAREFAS ANALÍTICAS OBRIGATÓRIAS:
1. Estruturar os saldos principais do Balanço (Ativo Total, AC, Disponível, Clientes, Estoques, ANC, Imobilizado, PC, PNC, Dívida Onerosa Bruta, PL) e da DRE (Receita Líquida, Custos/CMV, Lucro Bruto, Despesas Operacionais, EBIT, Resultado Financeiro, Despesa Financeira, Depreciação/Amortização se houver, IR/CSLL, Lucro Líquido) para o período atual e anterior (se existir no documento).
2. Executar Análise Horizontal (variação % entre período anterior e atual) e Análise Vertical (% sobre Ativo Total para o Balanço e % sobre Receita Líquida para a DRE) em "statementsTable".
3. Calcular exatamente os 13 indicadores fundamentalistas abaixo (retornando null e status "indisponivel" caso falte alguma conta necessária):
   - Categoria "liquidez":
     1) Liquidez Corrente (id: "liquidez_corrente", unit: "x") = AC / PC
     2) Liquidez Seca (id: "liquidez_seca", unit: "x") = (AC - Estoques) / PC
     3) Liquidez Imediata (id: "liquidez_imediata", unit: "x") = Disponível / PC
     4) Capital de Giro Líquido (CCL) (id: "ccl", unit: "currency") = AC - PC
   - Categoria "estrutura":
     5) Endividamento Geral (id: "endividamento_geral", unit: "%") = (PC + PNC) / Ativo Total * 100
     6) Participação de Capital de Terceiros (PCT) (id: "pct", unit: "%") = (PC + PNC) / PL * 100
     7) Imobilização do Patrimônio Líquido (IPL) (id: "ipl", unit: "%") = ANC / PL * 100
     8) Composição do Endividamento (CE) (id: "composicao_endividamento", unit: "%") = PC / (PC + PNC) * 100
   - Categoria "rentabilidade":
     9) Margem Bruta (id: "margem_bruta", unit: "%") = Lucro Bruto / Receita Líquida * 100
     10) Margem Operacional (EBIT) (id: "margem_operacional", unit: "%") = EBIT / Receita Líquida * 100
     11) Margem Líquida (id: "margem_liquida", unit: "%") = Lucro Líquido / Receita Líquida * 100
     12) ROA (Retorno sobre o Ativo) (id: "roa", unit: "%") = Lucro Líquido / Ativo Total * 100
     13) ROE (Retorno sobre o PL) (id: "roe", unit: "%") = Lucro Líquido / PL * 100
   Para cada indicador, preencha: fórmula algébrica, substituição numérica exata com os valores extraídos do balanço, parâmetro clássico de mercado (benchmark) e interpretação prática em 1 frase curta.
4. Classificar os riscos ("Baixo", "Moderado", "Elevado" ou "Crítico") exatamente nas 5 dimensões: "Liquidez", "Operacional", "Patrimonial", "Endividamento" e "Rentabilidade".
5. Redigir o Diagnóstico Executivo para não contadores em EXATAMENTE 3 parágrafos objetivos e sem jargão excessivo:
   - paragraph1Operational: Saúde operacional, geração de receita e eficiência de custos/margens.
   - paragraph2Financial: Equilíbrio financeiro, liquidez de curto prazo e peso do endividamento.
   - paragraph3Verdict: Veredito gerencial (a empresa gera ou destrói valor?), principal risco e prioridade imediata de ação.
   Preencher também o Quadro de Conclusão Executiva (situacaoAtual, principalProblema, principalRisco, prioridadeCorrecao).
6. Listar 3 a 5 Destaques Positivos (Alavancas de Valor) e 3 a 5 Pontos de Atenção & Fragilidades (com recomendação prática acionável), sempre ancorados em variações AH/AV ou indicadores concretos extraídos do documento.

Responda EXCLUSIVAMENTE em Português do Brasil (pt-BR) retornando um objeto JSON válido com a estrutura exata especificada.`;

const OPENROUTER_JSON_CONTRACT_PROMPT = `
RETORNE APENAS UM OBJETO JSON VÁLIDO (sem markdown, sem comentários fora do JSON) seguindo EXATAMENTE estas chaves:
{
  "companyName": string,
  "sector": string,
  "currentPeriodLabel": string,
  "previousPeriodLabel": string | null,
  "currency": "BRL",
  "monetaryScaleNote": string,
  "missingDataAlerts": string[],
  "currentNumbers": {
    "ativoTotal": number | null, "ativoCirculante": number | null, "disponivel": number | null,
    "clientes": number | null, "estoques": number | null, "ativoNaoCirculante": number | null,
    "imobilizado": number | null, "passivoCirculante": number | null, "passivoNaoCirculante": number | null,
    "dividaOnerosaBruta": number | null, "patrimonioLiquido": number | null, "receitaLiquida": number | null,
    "custosCmv": number | null, "lucroBruto": number | null, "despesasOperacionais": number | null,
    "ebit": number | null, "resultadoFinanceiro": number | null, "despesaFinanceira": number | null,
    "depreciacaoAmortizacao": number | null, "impostosIrCsll": number | null, "lucroLiquido": number | null
  },
  "previousNumbers": null | { mesmas chaves de currentNumbers },
  "statementsTable": [
    {
      "key": string, "label": string, "group": "ativo" | "passivo_pl" | "dre",
      "currentValue": number | null, "previousValue": number | null,
      "horizontalChangePct": number | null, "verticalCurrentPct": number | null,
      "verticalPreviousPct": number | null, "isTotal": boolean
    }
  ],
  "executiveSummary": {
    "paragraph1Operational": string,
    "paragraph2Financial": string,
    "paragraph3Verdict": string,
    "riskDimensions": [
      { "dimension": "Liquidez" | "Operacional" | "Patrimonial" | "Endividamento" | "Rentabilidade", "level": "Baixo" | "Moderado" | "Elevado" | "Crítico", "rationale": string }
    ],
    "conclusion": {
      "situacaoAtual": string, "principalProblema": string, "principalRisco": string, "prioridadeCorrecao": string
    }
  },
  "indicators": [
    {
      "id": string, "name": string, "category": "liquidez" | "estrutura" | "rentabilidade",
      "value": number | null, "previousValue": number | null, "unit": "x" | "%" | "currency",
      "status": "saudavel" | "atencao" | "critico" | "indisponivel",
      "interpretation": string, "formula": string, "calculationSubstitution": string, "benchmark": string
    }
  ],
  "positiveHighlights": [
    { "title": string, "accountReference": string, "metricBadge": string, "financialImpact": string, "description": string }
  ],
  "attentionPoints": [
    { "title": string, "accountReference": string, "severity": "Moderado" | "Elevado" | "Crítico", "metricBadge": string, "description": string, "recommendation": string }
  ]
}`;

const coreNumbersSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    ativoTotal: { type: Type.NUMBER, nullable: true },
    ativoCirculante: { type: Type.NUMBER, nullable: true },
    disponivel: { type: Type.NUMBER, nullable: true },
    clientes: { type: Type.NUMBER, nullable: true },
    estoques: { type: Type.NUMBER, nullable: true },
    ativoNaoCirculante: { type: Type.NUMBER, nullable: true },
    imobilizado: { type: Type.NUMBER, nullable: true },
    passivoCirculante: { type: Type.NUMBER, nullable: true },
    passivoNaoCirculante: { type: Type.NUMBER, nullable: true },
    dividaOnerosaBruta: { type: Type.NUMBER, nullable: true },
    patrimonioLiquido: { type: Type.NUMBER, nullable: true },
    receitaLiquida: { type: Type.NUMBER, nullable: true },
    custosCmv: { type: Type.NUMBER, nullable: true },
    lucroBruto: { type: Type.NUMBER, nullable: true },
    despesasOperacionais: { type: Type.NUMBER, nullable: true },
    ebit: { type: Type.NUMBER, nullable: true },
    resultadoFinanceiro: { type: Type.NUMBER, nullable: true },
    despesaFinanceira: { type: Type.NUMBER, nullable: true },
    depreciacaoAmortizacao: { type: Type.NUMBER, nullable: true },
    impostosIrCsll: { type: Type.NUMBER, nullable: true },
    lucroLiquido: { type: Type.NUMBER, nullable: true },
  },
  required: [
    'ativoTotal',
    'ativoCirculante',
    'disponivel',
    'clientes',
    'estoques',
    'ativoNaoCirculante',
    'imobilizado',
    'passivoCirculante',
    'passivoNaoCirculante',
    'dividaOnerosaBruta',
    'patrimonioLiquido',
    'receitaLiquida',
    'custosCmv',
    'lucroBruto',
    'despesasOperacionais',
    'ebit',
    'resultadoFinanceiro',
    'despesaFinanceira',
    'depreciacaoAmortizacao',
    'impostosIrCsll',
    'lucroLiquido',
  ],
};

const geminiResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    companyName: { type: Type.STRING },
    sector: { type: Type.STRING },
    currentPeriodLabel: { type: Type.STRING },
    previousPeriodLabel: { type: Type.STRING, nullable: true },
    currency: { type: Type.STRING },
    monetaryScaleNote: { type: Type.STRING },
    missingDataAlerts: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    currentNumbers: coreNumbersSchema,
    previousNumbers: {
      ...coreNumbersSchema,
      nullable: true,
    },
    statementsTable: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          key: { type: Type.STRING },
          label: { type: Type.STRING },
          group: { type: Type.STRING, enum: ['ativo', 'passivo_pl', 'dre'] },
          currentValue: { type: Type.NUMBER, nullable: true },
          previousValue: { type: Type.NUMBER, nullable: true },
          horizontalChangePct: { type: Type.NUMBER, nullable: true },
          verticalCurrentPct: { type: Type.NUMBER, nullable: true },
          verticalPreviousPct: { type: Type.NUMBER, nullable: true },
          isTotal: { type: Type.BOOLEAN },
        },
        required: [
          'key',
          'label',
          'group',
          'currentValue',
          'previousValue',
          'horizontalChangePct',
          'verticalCurrentPct',
          'verticalPreviousPct',
          'isTotal',
        ],
      },
    },
    executiveSummary: {
      type: Type.OBJECT,
      properties: {
        paragraph1Operational: { type: Type.STRING },
        paragraph2Financial: { type: Type.STRING },
        paragraph3Verdict: { type: Type.STRING },
        riskDimensions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              dimension: {
                type: Type.STRING,
                enum: [
                  'Liquidez',
                  'Operacional',
                  'Patrimonial',
                  'Endividamento',
                  'Rentabilidade',
                ],
              },
              level: {
                type: Type.STRING,
                enum: ['Baixo', 'Moderado', 'Elevado', 'Crítico'],
              },
              rationale: { type: Type.STRING },
            },
            required: ['dimension', 'level', 'rationale'],
          },
        },
        conclusion: {
          type: Type.OBJECT,
          properties: {
            situacaoAtual: { type: Type.STRING },
            principalProblema: { type: Type.STRING },
            principalRisco: { type: Type.STRING },
            prioridadeCorrecao: { type: Type.STRING },
          },
          required: [
            'situacaoAtual',
            'principalProblema',
            'principalRisco',
            'prioridadeCorrecao',
          ],
        },
      },
      required: [
        'paragraph1Operational',
        'paragraph2Financial',
        'paragraph3Verdict',
        'riskDimensions',
        'conclusion',
      ],
    },
    indicators: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          name: { type: Type.STRING },
          category: {
            type: Type.STRING,
            enum: ['liquidez', 'estrutura', 'rentabilidade'],
          },
          value: { type: Type.NUMBER, nullable: true },
          previousValue: { type: Type.NUMBER, nullable: true },
          unit: { type: Type.STRING, enum: ['x', '%', 'currency'] },
          status: {
            type: Type.STRING,
            enum: ['saudavel', 'atencao', 'critico', 'indisponivel'],
          },
          interpretation: { type: Type.STRING },
          formula: { type: Type.STRING },
          calculationSubstitution: { type: Type.STRING },
          benchmark: { type: Type.STRING },
        },
        required: [
          'id',
          'name',
          'category',
          'value',
          'previousValue',
          'unit',
          'status',
          'interpretation',
          'formula',
          'calculationSubstitution',
          'benchmark',
        ],
      },
    },
    positiveHighlights: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          accountReference: { type: Type.STRING },
          metricBadge: { type: Type.STRING },
          financialImpact: { type: Type.STRING },
          description: { type: Type.STRING },
        },
        required: [
          'title',
          'accountReference',
          'metricBadge',
          'financialImpact',
          'description',
        ],
      },
    },
    attentionPoints: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          accountReference: { type: Type.STRING },
          severity: {
            type: Type.STRING,
            enum: ['Moderado', 'Elevado', 'Crítico'],
          },
          metricBadge: { type: Type.STRING },
          description: { type: Type.STRING },
          recommendation: { type: Type.STRING },
        },
        required: [
          'title',
          'accountReference',
          'severity',
          'metricBadge',
          'description',
          'recommendation',
        ],
      },
    },
  },
  required: [
    'companyName',
    'sector',
    'currentPeriodLabel',
    'previousPeriodLabel',
    'currency',
    'monetaryScaleNote',
    'missingDataAlerts',
    'currentNumbers',
    'previousNumbers',
    'statementsTable',
    'executiveSummary',
    'indicators',
    'positiveHighlights',
    'attentionPoints',
  ],
};

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced && fenced[1]) {
    return fenced[1].trim();
  }
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

function toNullableNumber(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim() !== '') {
    const parsed = Number(val);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function normalizeCoreNumbers(raw: unknown): CoreFinancialNumbers {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    ativoTotal: toNullableNumber(obj.ativoTotal),
    ativoCirculante: toNullableNumber(obj.ativoCirculante),
    disponivel: toNullableNumber(obj.disponivel),
    clientes: toNullableNumber(obj.clientes),
    estoques: toNullableNumber(obj.estoques),
    ativoNaoCirculante: toNullableNumber(obj.ativoNaoCirculante),
    imobilizado: toNullableNumber(obj.imobilizado),
    passivoCirculante: toNullableNumber(obj.passivoCirculante),
    passivoNaoCirculante: toNullableNumber(obj.passivoNaoCirculante),
    dividaOnerosaBruta: toNullableNumber(obj.dividaOnerosaBruta),
    patrimonioLiquido: toNullableNumber(obj.patrimonioLiquido),
    receitaLiquida: toNullableNumber(obj.receitaLiquida),
    custosCmv: toNullableNumber(obj.custosCmv),
    lucroBruto: toNullableNumber(obj.lucroBruto),
    despesasOperacionais: toNullableNumber(obj.despesasOperacionais),
    ebit: toNullableNumber(obj.ebit),
    resultadoFinanceiro: toNullableNumber(obj.resultadoFinanceiro),
    despesaFinanceira: toNullableNumber(obj.despesaFinanceira),
    depreciacaoAmortizacao: toNullableNumber(obj.depreciacaoAmortizacao),
    impostosIrCsll: toNullableNumber(obj.impostosIrCsll),
    lucroLiquido: toNullableNumber(obj.lucroLiquido),
  };
}

export function normalizeFinancialAnalysis(
  raw: unknown,
  sourceFileName: string,
  aiExecution: AiExecutionMetadata
): FinancialAnalysisResult {
  if (!raw || typeof raw !== 'object') {
    throw new Error('A resposta do modelo não contém um objeto de análise válido.');
  }

  const data = raw as Record<string, unknown>;
  const execRaw = (data.executiveSummary ?? {}) as Record<string, unknown>;
  const conclRaw = (execRaw.conclusion ?? {}) as Record<string, unknown>;

  const p1 = String(execRaw.paragraph1Operational ?? '').trim();
  const p2 = String(execRaw.paragraph2Financial ?? '').trim();
  const p3 = String(execRaw.paragraph3Verdict ?? '').trim();

  if (!p1 && !p2 && !p3) {
    throw new Error('O julgamento executivo retornado veio incompleto.');
  }

  const indicators = Array.isArray(data.indicators)
    ? (data.indicators as FundamentalIndicator[])
    : [];

  if (indicators.length === 0) {
    throw new Error('A resposta não incluiu os indicadores fundamentalistas obrigatórios.');
  }

  const riskDimensions = Array.isArray(execRaw.riskDimensions)
    ? (execRaw.riskDimensions as RiskDimension[])
    : [];

  return {
    companyName: String(data.companyName ?? 'Empresa Analisada').trim() || 'Empresa Analisada',
    sector: String(data.sector ?? 'Não especificado').trim() || 'Não especificado',
    currentPeriodLabel: String(data.currentPeriodLabel ?? 'Período Atual').trim(),
    previousPeriodLabel:
      data.previousPeriodLabel !== null && data.previousPeriodLabel !== undefined
        ? String(data.previousPeriodLabel)
        : null,
    currency: String(data.currency ?? 'BRL'),
    monetaryScaleNote: String(
      data.monetaryScaleNote ?? 'Valores expressos em Reais (R$)'
    ),
    sourceFileName,
    missingDataAlerts: Array.isArray(data.missingDataAlerts)
      ? data.missingDataAlerts.map((item) => String(item))
      : [],
    currentNumbers: normalizeCoreNumbers(data.currentNumbers),
    previousNumbers: data.previousNumbers
      ? normalizeCoreNumbers(data.previousNumbers)
      : null,
    statementsTable: Array.isArray(data.statementsTable)
      ? (data.statementsTable as AccountLine[])
      : [],
    executiveSummary: {
      paragraph1Operational: p1,
      paragraph2Financial: p2,
      paragraph3Verdict: p3,
      riskDimensions,
      conclusion: {
        situacaoAtual: String(conclRaw.situacaoAtual ?? 'Avaliação em andamento.'),
        principalProblema: String(conclRaw.principalProblema ?? 'Não identificado.'),
        principalRisco: String(conclRaw.principalRisco ?? 'Não identificado.'),
        prioridadeCorrecao: String(conclRaw.prioridadeCorrecao ?? 'Revisar demonstrações.'),
      },
    },
    indicators,
    positiveHighlights: Array.isArray(data.positiveHighlights)
      ? (data.positiveHighlights as HighlightItem[])
      : [],
    attentionPoints: Array.isArray(data.attentionPoints)
      ? (data.attentionPoints as AttentionPointItem[])
      : [],
    aiExecution,
  };
}

export interface DocumentAnalysisInput {
  fileName: string;
  fileType: 'pdf' | 'spreadsheet' | 'docx';
  mimeType: string;
  base64Data?: string;
  extractedText?: string;
  fallbackConfig?: Partial<OpenRouterFallbackConfig>;
}

async function runPrimaryGemini(
  input: DocumentAnalysisInput
): Promise<{ parsed: unknown; modelUsed: string }> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY não configurada no servidor.');
  }

  const parts: Array<
    { text: string } | { inlineData: { mimeType: string; data: string } }
  > = [];

  if (input.fileType === 'pdf' && input.base64Data) {
    parts.push({
      inlineData: {
        mimeType: 'application/pdf',
        data: input.base64Data,
      },
    });
    parts.push({
      text: `Analise integralmente a demonstração financeira contida neste PDF ("${input.fileName}"). Extraia os valores exatos do Balanço Patrimonial, DRE ou Balancete (período atual e anterior, se houver), execute a Análise Horizontal e Vertical, calcule todos os 13 indicadores fundamentalistas com memória de cálculo exata, classifique os riscos e redija o diagnóstico executivo em 3 parágrafos. Nunca invente valores ausentes.`,
    });
  } else if (input.extractedText) {
    const trimmedText = input.extractedText.slice(0, 180_000);
    parts.push({
      text: `Analise integralmente a demonstração financeira extraída do arquivo "${input.fileName}" abaixo. Extraia os valores exatos do Balanço Patrimonial, DRE ou Balancete (período atual e anterior, se houver), execute a Análise Horizontal e Vertical, calcule todos os 13 indicadores fundamentalistas com memória de cálculo exata, classifique os riscos e redija o diagnóstico executivo em 3 parágrafos. Nunca invente valores ausentes.\n\n--- CONTEÚDO EXTRAÍDO ---\n${trimmedText}`,
    });
  } else {
    throw new Error('Conteúdo do documento ausente.');
  }

  const attempts: Array<{
    model: string;
    thinkingLevel?: ThinkingLevel;
    useSchema: boolean;
  }> = [
    {
      model: 'gemini-4-hydrogen',
      thinkingLevel: ThinkingLevel.MEDIUM,
      useSchema: true,
    },
    {
      model: 'gemini-4-hydrogen',
      thinkingLevel: ThinkingLevel.LOW,
      useSchema: false,
    },
    {
      model: 'gemini-3.1-flash-lite',
      useSchema: true,
    },
  ];

  let lastError: unknown = null;

  for (const attempt of attempts) {
    try {
      const response = await ai.models.generateContent({
        model: attempt.model,
        contents: { parts },
        config: {
          systemInstruction: FINANCIAL_SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          ...(attempt.useSchema ? { responseSchema: geminiResponseSchema } : {}),
          ...(attempt.thinkingLevel
            ? { thinkingConfig: { thinkingLevel: attempt.thinkingLevel } }
            : {}),
        },
      });

      const text = response.text?.trim();
      if (!text) {
        throw new Error(`Modelo ${attempt.model} retornou resposta vazia.`);
      }

      const parsed = JSON.parse(stripJsonFences(text));
      return { parsed, modelUsed: attempt.model };
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(
        `[FinSight AI] Primary attempt failed (${attempt.model}, schema=${attempt.useSchema}):`,
        msg
      );
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Falha no motor principal Gemini.');
}

async function runSecondaryOpenRouter(
  input: DocumentAnalysisInput,
  config: Partial<OpenRouterFallbackConfig>
): Promise<{ parsed: unknown; modelUsed: string }> {
  const resolvedKey = (config.apiKey ?? '').trim() || (process.env.OPENROUTER_API_KEY ?? '').trim();
  if (!resolvedKey) {
    throw new Error('Chave de acesso OpenRouter não informada para o fallback.');
  }

  const baseUrl = validateFallbackBaseUrl(config.baseUrl);
  const primaryModel =
    (config.model ?? '').trim() ||
    (process.env.OPENROUTER_DEFAULT_MODEL ?? '').trim() ||
    'openai/gpt-4o-mini';
  const secondaryModel = (config.secondaryModel ?? '').trim();
  const temperature =
    typeof config.temperature === 'number' && Number.isFinite(config.temperature)
      ? Math.min(1, Math.max(0, config.temperature))
      : 0.1;
  const timeoutMs =
    typeof config.timeoutSeconds === 'number' && Number.isFinite(config.timeoutSeconds)
      ? Math.min(110, Math.max(10, config.timeoutSeconds)) * 1000
      : 60_000;

  const isOpenRouterHost = new URL(baseUrl).hostname.endsWith('openrouter.ai');
  const systemMessage = `${FINANCIAL_SYSTEM_INSTRUCTION}\n\n${OPENROUTER_JSON_CONTRACT_PROMPT}`;

  let userContent: string | Array<Record<string, unknown>>;
  if (input.fileType === 'pdf' && input.base64Data) {
    userContent = [
      {
        type: 'text',
        text: `Analise integralmente a demonstração financeira contida no PDF anexado ("${input.fileName}"). Extraia os saldos do Balanço Patrimonial, DRE ou Balancete, execute AH/AV, calcule os 13 indicadores fundamentalistas com memória de cálculo exata, classifique os 5 riscos e redija o diagnóstico executivo em 3 parágrafos. Nunca invente valores ausentes. Retorne SOMENTE JSON válido.`,
      },
      {
        type: 'file',
        file: {
          filename: input.fileName,
          file_data: `data:application/pdf;base64,${input.base64Data}`,
        },
      },
    ];
  } else {
    const trimmedText = (input.extractedText ?? '').slice(0, 140_000);
    userContent = `Analise integralmente a demonstração financeira extraída do arquivo "${input.fileName}" abaixo. Extraia os saldos do Balanço Patrimonial, DRE ou Balancete, execute AH/AV, calcule os 13 indicadores fundamentalistas com memória de cálculo exata, classifique os 5 riscos e redija o diagnóstico executivo em 3 parágrafos. Nunca invente valores ausentes. Retorne SOMENTE JSON válido.\n\n--- CONTEÚDO EXTRAÍDO ---\n${trimmedText}`;
  }

  const requestBody: Record<string, unknown> = {
    model: primaryModel,
    temperature,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: systemMessage },
      { role: 'user', content: userContent },
    ],
  };

  // OpenRouter native model-routing fallback array + PDF parser plugin
  if (isOpenRouterHost) {
    if (secondaryModel && secondaryModel !== primaryModel) {
      requestBody.models = [primaryModel, secondaryModel];
    }
    if (input.fileType === 'pdf') {
      requestBody.plugins = [{ id: 'file-parser', pdf: { engine: 'pdf-text' } }];
    }
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${resolvedKey}`,
        ...(isOpenRouterHost
          ? {
              'HTTP-Referer': process.env.APP_URL || 'https://finsight-contabil.local',
              'X-Title': 'FinSight Contabil AI',
            }
          : {}),
      },
      body: JSON.stringify(requestBody),
      signal: controller.signal,
    });

    const responseText = await response.text();
    if (!response.ok) {
      let apiMsg = `HTTP ${response.status}`;
      try {
        const errJson = JSON.parse(responseText);
        apiMsg = errJson?.error?.message || errJson?.message || apiMsg;
      } catch {
        // ignore non-json error body
      }
      throw new Error(`OpenRouter retornou erro (${response.status}): ${apiMsg}`);
    }

    const payload = JSON.parse(responseText) as {
      model?: string;
      choices?: Array<{ message?: { content?: string | Array<{ text?: string }> } }>;
    };

    const rawContent = payload.choices?.[0]?.message?.content;
    const textContent =
      typeof rawContent === 'string'
        ? rawContent
        : Array.isArray(rawContent)
          ? rawContent.map((c) => c.text ?? '').join('\n')
          : '';

    if (!textContent.trim()) {
      throw new Error('O modelo de fallback OpenRouter retornou conteúdo vazio.');
    }

    const parsed = JSON.parse(stripJsonFences(textContent));
    return {
      parsed,
      modelUsed: payload.model || primaryModel,
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function executeFinancialAnalysis(
  input: DocumentAnalysisInput
): Promise<FinancialAnalysisResult> {
  const startTime = Date.now();
  const fallbackConfig = input.fallbackConfig;
  const hasOpenRouterKey = Boolean(
    (fallbackConfig?.apiKey ?? '').trim() || (process.env.OPENROUTER_API_KEY ?? '').trim()
  );
  const fallbackEnabled = Boolean(fallbackConfig?.enabled && hasOpenRouterKey);
  const forceFallback = Boolean(fallbackEnabled && fallbackConfig?.forceFallbackForTesting);

  let primaryErrorReason: string | undefined;

  if (!forceFallback) {
    try {
      const { parsed, modelUsed } = await runPrimaryGemini(input);
      const execution: AiExecutionMetadata = {
        provider: 'gemini',
        modelUsed,
        usedFallback: false,
        latencyMs: Date.now() - startTime,
      };
      return normalizeFinancialAnalysis(parsed, input.fileName, execution);
    } catch (primaryErr) {
      const rawReason =
        primaryErr instanceof Error ? primaryErr.message : 'Falha na execução principal.';
      primaryErrorReason = rawReason.slice(0, 200);
      console.warn(
        '[FinSight AI] Primary engine failed. Fallback enabled:',
        fallbackEnabled
      );

      if (!fallbackEnabled) {
        throw primaryErr;
      }
    }
  } else {
    primaryErrorReason = 'Modo de validação de fallback acionado pelo usuário.';
  }

  // Seamless Secondary Fallback via OpenRouter Standard
  const fallbackStart = Date.now();
  const { parsed, modelUsed } = await runSecondaryOpenRouter(
    input,
    fallbackConfig ?? {}
  );

  const execution: AiExecutionMetadata = {
    provider: 'openrouter',
    modelUsed,
    usedFallback: true,
    fallbackReason: primaryErrorReason,
    latencyMs: Date.now() - fallbackStart,
  };

  return normalizeFinancialAnalysis(parsed, input.fileName, execution);
}
