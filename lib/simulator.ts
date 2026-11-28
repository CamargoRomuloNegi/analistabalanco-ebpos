import type {
  CoreFinancialNumbers,
  SimulatorInputs,
  SimulatorMetrics,
} from '@/types/financial';

export const DEFAULT_CDI_REFERENCE_PCT = 11.75;

export function deriveDefaultSimulatorInputs(
  numbers: CoreFinancialNumbers
): SimulatorInputs {
  const cmv = Math.abs(numbers.custosCmv ?? 0);
  const opex = Math.abs(numbers.despesasOperacionais ?? 0);
  const totalCost = cmv + opex;

  // Estimate variable cost share from CMV / (CMV + Despesas Operacionais), bounded sensibly
  const estimatedVariableShare =
    totalCost > 0
      ? Math.min(90, Math.max(25, Math.round((cmv / totalCost) * 100)))
      : 65;

  return {
    revenueGrowthPct: 0,
    variableCostSharePct: estimatedVariableShare,
    fixedCostInflationPct: 0,
    interestRateShockPp: 0,
    debtDeltaAmount: 0,
  };
}

export function runFinancialSimulation(
  numbers: CoreFinancialNumbers,
  inputs: SimulatorInputs
): SimulatorMetrics {
  const baseRevenue = Math.max(0, numbers.receitaLiquida ?? 0);

  // Derive base total operating costs & expenses (positive magnitudes)
  const rawCmv = numbers.custosCmv !== null ? Math.abs(numbers.custosCmv) : null;
  const rawOpex =
    numbers.despesasOperacionais !== null
      ? Math.abs(numbers.despesasOperacionais)
      : null;

  let baseEbit: number;
  let baseCostsAndExpenses: number;

  if (numbers.ebit !== null) {
    baseEbit = numbers.ebit;
    baseCostsAndExpenses = Math.max(0, baseRevenue - baseEbit);
  } else if (rawCmv !== null || rawOpex !== null) {
    baseCostsAndExpenses = (rawCmv ?? 0) + (rawOpex ?? 0);
    baseEbit = baseRevenue - baseCostsAndExpenses;
  } else {
    baseCostsAndExpenses = 0;
    baseEbit = baseRevenue;
  }

  const baseDepreciation =
    numbers.depreciacaoAmortizacao !== null
      ? Math.abs(numbers.depreciacaoAmortizacao)
      : null;
  const baseEbitda = baseDepreciation !== null ? baseEbit + baseDepreciation : null;

  const baseGrossDebt = Math.max(0, numbers.dividaOnerosaBruta ?? 0);
  const baseCash = Math.max(0, numbers.disponivel ?? 0);
  const baseNetDebt = baseGrossDebt - baseCash;

  // Base Financial Expense (positive magnitude representing interest burden)
  let baseFinancialExpense = 0;
  if (numbers.despesaFinanceira !== null) {
    baseFinancialExpense = Math.abs(numbers.despesaFinanceira);
  } else if (numbers.resultadoFinanceiro !== null && numbers.resultadoFinanceiro < 0) {
    baseFinancialExpense = Math.abs(numbers.resultadoFinanceiro);
  }

  // Non-debt financial income (if both resultadoFinanceiro and despesaFinanceira exist)
  const baseFinancialIncome =
    numbers.resultadoFinanceiro !== null && numbers.despesaFinanceira !== null
      ? Math.max(0, numbers.resultadoFinanceiro + Math.abs(numbers.despesaFinanceira))
      : 0;

  // Implied Base Annual Cost of Debt (%)
  let impliedBaseDebtRatePct = DEFAULT_CDI_REFERENCE_PCT;
  let usedFallbackDebtRate = true;
  if (baseGrossDebt > 0 && baseFinancialExpense > 0) {
    const rawRate = (baseFinancialExpense / baseGrossDebt) * 100;
    // Clamp absurd ratios from partial-year statements while staying faithful
    impliedBaseDebtRatePct = Math.min(45, Math.max(4, rawRate));
    usedFallbackDebtRate = false;
  }

  // Effective Tax Rate (IR + CSLL)
  const baseEbt = baseEbit - baseFinancialExpense + baseFinancialIncome;
  const baseNetIncomeReported =
    numbers.lucroLiquido !== null ? numbers.lucroLiquido : baseEbt * 0.7;

  let effectiveTaxRatePct = 30.0;
  if (baseEbt > 0) {
    if (numbers.impostosIrCsll !== null) {
      const rate = (Math.abs(numbers.impostosIrCsll) / baseEbt) * 100;
      effectiveTaxRatePct = Math.min(40, Math.max(0, rate));
    } else if (numbers.lucroLiquido !== null && numbers.lucroLiquido < baseEbt) {
      const rate = ((baseEbt - numbers.lucroLiquido) / baseEbt) * 100;
      effectiveTaxRatePct = Math.min(40, Math.max(0, rate));
    }
  }

  // --- PROJECTION CALCULATIONS ---
  const revFactor = 1 + inputs.revenueGrowthPct / 100;
  const projectedRevenue = baseRevenue * revFactor;

  const variableShare = inputs.variableCostSharePct / 100;
  const baseVariableCosts = baseCostsAndExpenses * variableShare;
  const baseFixedCosts = baseCostsAndExpenses * (1 - variableShare);

  const projectedVariableCosts = baseVariableCosts * revFactor;
  const projectedFixedCosts =
    baseFixedCosts * (1 + inputs.fixedCostInflationPct / 100);
  const projectedCostsAndExpenses = projectedVariableCosts + projectedFixedCosts;

  const projectedEbit = projectedRevenue - projectedCostsAndExpenses;
  const projectedEbitda =
    baseDepreciation !== null ? projectedEbit + baseDepreciation : null;

  // Debt & Interest Shock Projection
  const projectedGrossDebt = Math.max(0, baseGrossDebt + inputs.debtDeltaAmount);
  const projectedNetDebt = projectedGrossDebt - baseCash;
  const projectedDebtRatePct = Math.max(
    1,
    impliedBaseDebtRatePct + inputs.interestRateShockPp
  );

  let projectedFinancialExpense: number;
  if (baseGrossDebt > 0 || inputs.debtDeltaAmount > 0) {
    projectedFinancialExpense = projectedGrossDebt * (projectedDebtRatePct / 100);
  } else if (baseFinancialExpense > 0) {
    // Fallback if debt was missing but financial expense existed: scale expense proportionally with rate shock
    const rateMultiplier = projectedDebtRatePct / impliedBaseDebtRatePct;
    projectedFinancialExpense = Math.max(0, baseFinancialExpense * rateMultiplier);
  } else {
    projectedFinancialExpense = 0;
  }

  const projectedEbt = projectedEbit - projectedFinancialExpense + baseFinancialIncome;

  // Taxes apply on positive EBT; if negative EBT, tax is 0 (conservative: no immediate cash tax refund assumed)
  const baseTax = baseEbt > 0 ? baseEbt * (effectiveTaxRatePct / 100) : 0;
  const projectedTax =
    projectedEbt > 0 ? projectedEbt * (effectiveTaxRatePct / 100) : 0;

  // Anchor Base Net Income to reported value for clean reconciliation
  const deltaEbtFromRevenue =
    projectedRevenue - baseRevenue - (projectedVariableCosts - baseVariableCosts);
  const deltaEbtFromFixedCosts = -(projectedFixedCosts - baseFixedCosts);
  const deltaEbtFromInterest = -(projectedFinancialExpense - baseFinancialExpense);
  const deltaTax = -(projectedTax - baseTax);

  const isUnchanged =
    inputs.revenueGrowthPct === 0 &&
    inputs.fixedCostInflationPct === 0 &&
    inputs.interestRateShockPp === 0 &&
    inputs.debtDeltaAmount === 0;

  const projectedNetIncome = isUnchanged
    ? baseNetIncomeReported
    : baseNetIncomeReported +
      deltaEbtFromRevenue +
      deltaEbtFromFixedCosts +
      deltaEbtFromInterest +
      deltaTax;

  const baseNetMarginPct =
    baseRevenue > 0 ? (baseNetIncomeReported / baseRevenue) * 100 : 0;
  const projectedNetMarginPct =
    projectedRevenue > 0 ? (projectedNetIncome / projectedRevenue) * 100 : 0;

  const baseInterestCoverage =
    baseFinancialExpense > 0 ? baseEbit / baseFinancialExpense : null;
  const projectedInterestCoverage =
    projectedFinancialExpense > 0
      ? projectedEbit / projectedFinancialExpense
      : null;

  const baseNetDebtToEbit =
    baseEbit > 0 && (baseGrossDebt > 0 || baseCash > 0)
      ? baseNetDebt / baseEbit
      : null;
  const projectedNetDebtToEbit =
    projectedEbit > 0 && (projectedGrossDebt > 0 || baseCash > 0)
      ? projectedNetDebt / projectedEbit
      : projectedNetDebt > 0 && projectedEbit <= 0
        ? 99.9
        : null;

  const negativeNetIncome = projectedNetIncome < 0;
  const lowInterestCoverage =
    projectedInterestCoverage !== null && projectedInterestCoverage < 1.5;
  const highLeverage =
    projectedNetDebtToEbit !== null && projectedNetDebtToEbit > 3.5;

  return {
    baseRevenue,
    projectedRevenue,
    baseCostsAndExpenses,
    projectedCostsAndExpenses,
    baseEbit,
    projectedEbit,
    baseEbitda,
    projectedEbitda,
    baseFinancialExpense,
    projectedFinancialExpense,
    baseNetIncome: baseNetIncomeReported,
    projectedNetIncome,
    baseNetMarginPct,
    projectedNetMarginPct,
    baseGrossDebt,
    projectedGrossDebt,
    baseNetDebt,
    projectedNetDebt,
    baseInterestCoverage,
    projectedInterestCoverage,
    baseNetDebtToEbit,
    projectedNetDebtToEbit,
    impliedBaseDebtRatePct,
    projectedDebtRatePct,
    effectiveTaxRatePct,
    usedFallbackDebtRate,
    alerts: {
      negativeNetIncome,
      lowInterestCoverage,
      highLeverage,
    },
    bridge: {
      baseNetIncome: baseNetIncomeReported,
      revenueContributionImpact: isUnchanged ? 0 : deltaEbtFromRevenue,
      fixedCostInflationImpact: isUnchanged ? 0 : deltaEbtFromFixedCosts,
      interestAndDebtImpact: isUnchanged ? 0 : deltaEbtFromInterest,
      taxEffectImpact: isUnchanged ? 0 : deltaTax,
      projectedNetIncome,
    },
  };
}
