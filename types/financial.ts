export type RiskLevel = 'Baixo' | 'Moderado' | 'Elevado' | 'Crítico';

export type IndicatorStatus = 'saudavel' | 'atencao' | 'critico' | 'indisponivel';

export type IndicatorCategory = 'liquidez' | 'estrutura' | 'rentabilidade';

export type IndicatorUnit = 'x' | '%' | 'currency';

export interface OpenRouterFallbackConfig {
  enabled: boolean;
  apiKey: string;
  model: string;
  secondaryModel: string;
  baseUrl: string;
  temperature: number;
  timeoutSeconds: number;
  forceFallbackForTesting: boolean;
}

export interface AiExecutionMetadata {
  provider: 'gemini' | 'openrouter' | 'sample';
  modelUsed: string;
  usedFallback: boolean;
  fallbackReason?: string;
  latencyMs: number;
}

export interface AiExecutionLogEntry {
  id: string;
  timestamp: string;
  fileName: string;
  provider: 'gemini' | 'openrouter';
  modelUsed: string;
  usedFallback: boolean;
  fallbackReason?: string;
  latencyMs: number;
  status: 'sucesso' | 'erro';
  errorMessage?: string;
}

export interface AccountLine {
  key: string;
  label: string;
  group: 'ativo' | 'passivo_pl' | 'dre';
  currentValue: number | null;
  previousValue: number | null;
  horizontalChangePct: number | null;
  verticalCurrentPct: number | null;
  verticalPreviousPct: number | null;
  isTotal?: boolean;
}

export interface CoreFinancialNumbers {
  ativoTotal: number | null;
  ativoCirculante: number | null;
  disponivel: number | null;
  clientes: number | null;
  estoques: number | null;
  ativoNaoCirculante: number | null;
  imobilizado: number | null;
  passivoCirculante: number | null;
  passivoNaoCirculante: number | null;
  dividaOnerosaBruta: number | null;
  patrimonioLiquido: number | null;
  receitaLiquida: number | null;
  custosCmv: number | null;
  lucroBruto: number | null;
  despesasOperacionais: number | null;
  ebit: number | null;
  resultadoFinanceiro: number | null;
  despesaFinanceira: number | null;
  depreciacaoAmortizacao: number | null;
  impostosIrCsll: number | null;
  lucroLiquido: number | null;
}

export interface FundamentalIndicator {
  id: string;
  name: string;
  category: IndicatorCategory;
  value: number | null;
  previousValue: number | null;
  unit: IndicatorUnit;
  status: IndicatorStatus;
  interpretation: string;
  formula: string;
  calculationSubstitution: string;
  benchmark: string;
}

export interface RiskDimension {
  dimension: 'Liquidez' | 'Operacional' | 'Patrimonial' | 'Endividamento' | 'Rentabilidade';
  level: RiskLevel;
  rationale: string;
}

export interface ExecutiveConclusion {
  situacaoAtual: string;
  principalProblema: string;
  principalRisco: string;
  prioridadeCorrecao: string;
}

export interface ExecutiveSummary {
  paragraph1Operational: string;
  paragraph2Financial: string;
  paragraph3Verdict: string;
  riskDimensions: RiskDimension[];
  conclusion: ExecutiveConclusion;
}

export interface HighlightItem {
  title: string;
  accountReference: string;
  metricBadge: string;
  financialImpact: string;
  description: string;
}

export interface AttentionPointItem {
  title: string;
  accountReference: string;
  severity: 'Moderado' | 'Elevado' | 'Crítico';
  metricBadge: string;
  description: string;
  recommendation: string;
}

export interface FinancialAnalysisResult {
  companyName: string;
  sector: string;
  currentPeriodLabel: string;
  previousPeriodLabel: string | null;
  currency: string;
  monetaryScaleNote: string;
  sourceFileName: string;
  missingDataAlerts: string[];
  currentNumbers: CoreFinancialNumbers;
  previousNumbers: CoreFinancialNumbers | null;
  statementsTable: AccountLine[];
  executiveSummary: ExecutiveSummary;
  indicators: FundamentalIndicator[];
  positiveHighlights: HighlightItem[];
  attentionPoints: AttentionPointItem[];
  aiExecution?: AiExecutionMetadata;
}

export interface SimulatorInputs {
  revenueGrowthPct: number;
  variableCostSharePct: number;
  fixedCostInflationPct: number;
  interestRateShockPp: number;
  debtDeltaAmount: number;
}

export interface SimulatorMetrics {
  baseRevenue: number;
  projectedRevenue: number;
  baseCostsAndExpenses: number;
  projectedCostsAndExpenses: number;
  baseEbit: number;
  projectedEbit: number;
  baseEbitda: number | null;
  projectedEbitda: number | null;
  baseFinancialExpense: number;
  projectedFinancialExpense: number;
  baseNetIncome: number;
  projectedNetIncome: number;
  baseNetMarginPct: number;
  projectedNetMarginPct: number;
  baseGrossDebt: number;
  projectedGrossDebt: number;
  baseNetDebt: number;
  projectedNetDebt: number;
  baseInterestCoverage: number | null;
  projectedInterestCoverage: number | null;
  baseNetDebtToEbit: number | null;
  projectedNetDebtToEbit: number | null;
  impliedBaseDebtRatePct: number;
  projectedDebtRatePct: number;
  effectiveTaxRatePct: number;
  usedFallbackDebtRate: boolean;
  alerts: {
    negativeNetIncome: boolean;
    lowInterestCoverage: boolean;
    highLeverage: boolean;
  };
  bridge: {
    baseNetIncome: number;
    revenueContributionImpact: number;
    fixedCostInflationImpact: number;
    interestAndDebtImpact: number;
    taxEffectImpact: number;
    projectedNetIncome: number;
  };
}
