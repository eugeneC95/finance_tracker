export interface HealthInput {
  /** Average monthly spending over the lookback window. */
  avgMonthlyExpense: number;
  /** Average monthly income over the lookback window. */
  avgMonthlyIncome: number;
  /** Cash and bank balances (excludes retirement funds like EPF). */
  liquidCash: number;
  /** Total outstanding debt. */
  totalDebt: number;
}

export type HealthTone = 'good' | 'ok' | 'bad' | 'none';

export interface HealthPillar {
  key: 'emergency' | 'savings' | 'debt';
  label: string;
  value: number | null;
  score: number | null;
  tone: HealthTone;
  tip: string;
}

export interface HealthResult {
  score: number | null;
  grade: string;
  pillars: HealthPillar[];
  nextStep: string;
}

const clamp = (n: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, n));
const toneFor = (score: number | null): HealthTone =>
  score == null ? 'none' : score >= 75 ? 'good' : score >= 40 ? 'ok' : 'bad';

export function computeFinancialHealth(input: HealthInput): HealthResult {
  const exp = Math.max(0, Number(input.avgMonthlyExpense) || 0);
  const inc = Math.max(0, Number(input.avgMonthlyIncome) || 0);
  const cash = Math.max(0, Number(input.liquidCash) || 0);
  const debt = Math.max(0, Number(input.totalDebt) || 0);

  const months = exp > 0 ? cash / exp : null;
  const emScore = months == null ? null : Math.round(clamp(months / 6, 0, 1) * 100);

  const savRate = inc > 0 ? ((inc - exp) / inc) * 100 : null;
  const savScore = savRate == null ? null : Math.round(clamp(savRate / 20, 0, 1) * 100);

  const debtRatio = inc > 0 ? debt / (inc * 12) : debt > 0 ? null : 0;
  const debtScore = debtRatio == null ? null : Math.round(clamp(1 - debtRatio, 0, 1) * 100);

  const pillars: HealthPillar[] = [
    {
      key: 'emergency',
      label: 'Emergency fund',
      value: months,
      score: emScore,
      tone: toneFor(emScore),
      tip: months == null
        ? 'Log expenses to measure coverage.'
        : months >= 6
          ? 'Fully covered — extra cash can go to investing.'
          : 'Build toward 6 months of expenses (' + Math.max(0, Math.ceil(exp * 6 - cash)).toLocaleString('en-MY') + ' to go).',
    },
    {
      key: 'savings',
      label: 'Savings rate',
      value: savRate,
      score: savScore,
      tone: toneFor(savScore),
      tip: savRate == null
        ? 'Log income to measure savings rate.'
        : savRate >= 20
          ? 'Great — saving at least 20% of income.'
          : 'Aim for 20% of income; trim your top category first.',
    },
    {
      key: 'debt',
      label: 'Debt vs yearly income',
      value: debtRatio == null ? null : debtRatio * 100,
      score: debtScore,
      tone: toneFor(debtScore),
      tip: debt <= 0
        ? 'Debt-free.'
        : debtRatio == null
          ? 'Log income to compare against debt.'
          : debtRatio <= 0.35
            ? 'Manageable — keep paying it down.'
            : 'High — prioritize the highest-interest debt.',
    },
  ];

  const scored = emScore == null && savScore == null ? [] : pillars.filter((p) => p.score != null);
  const score = scored.length
    ? Math.round(scored.reduce((a, p) => a + (p.score as number), 0) / scored.length)
    : null;
  const grade = score == null ? '—' : score >= 80 ? 'Strong' : score >= 60 ? 'Steady' : score >= 40 ? 'Fragile' : 'At risk';

  const weakest = scored.slice().sort((a, b) => (a.score as number) - (b.score as number))[0];
  const nextStep = !weakest
    ? 'Add a month of income and expenses to get your score.'
    : (weakest.score as number) >= 75
      ? 'All pillars healthy — consider raising your investment contributions.'
      : weakest.tip;

  return { score, grade, pillars, nextStep };
}
