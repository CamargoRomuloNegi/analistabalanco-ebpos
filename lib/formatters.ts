export function formatBRL(value: number | null | undefined, compact = false): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return 'N/D';
  }
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';

  if (compact) {
    if (abs >= 1_000_000_000) {
      return `${sign}R$ ${(abs / 1_000_000_000).toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })} bi`;
    }
    if (abs >= 1_000_000) {
      return `${sign}R$ ${(abs / 1_000_000).toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })} mi`;
    }
    if (abs >= 1_000) {
      return `${sign}R$ ${(abs / 1_000).toLocaleString('pt-BR', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      })} mil`;
    }
  }

  return `${sign}R$ ${abs.toLocaleString('pt-BR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}

export function formatPercent(
  value: number | null | undefined,
  options?: { showSign?: boolean; decimals?: number }
): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return 'N/D';
  }
  const decimals = options?.decimals ?? 1;
  const sign = options?.showSign && value > 0 ? '+' : '';
  return `${sign}${value.toLocaleString('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}%`;
}

export function formatMultiple(value: number | null | undefined, decimals = 2): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return 'N/D';
  }
  return `${value.toLocaleString('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}x`;
}

export function formatIndicatorValue(
  value: number | null | undefined,
  unit: 'x' | '%' | 'currency'
): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return 'N/D';
  }
  if (unit === 'x') return formatMultiple(value, 2);
  if (unit === '%') return formatPercent(value, { decimals: 2 });
  return formatBRL(value, Math.abs(value) >= 1_000_000);
}

export function formatPpDelta(delta: number): string {
  const sign = delta > 0 ? '+' : '';
  return `${sign}${delta.toLocaleString('pt-BR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })} p.p.`;
}
