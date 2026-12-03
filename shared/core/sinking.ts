export interface SinkingFund {
  id: number;
  name: string;
  target: number;
  /** YYYY-MM-DD */
  dueDate: string;
  saved: number;
}

export type FundStatus = 'funded' | 'due' | 'behind' | 'ok';

export interface FundPlan {
  remaining: number;
  monthsLeft: number;
  perMonth: number;
  pct: number;
  daysLeft: number;
  status: FundStatus;
}

const DAY = 86400000;

function parseYmd(s: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ''));
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}

/** Months left counts the current month, so a fund due this month still needs one contribution. */
export function planSinkingFund(fund: SinkingFund, today: Date = new Date()): FundPlan {
  const target = Math.max(0, Number(fund.target) || 0);
  const saved = Math.max(0, Number(fund.saved) || 0);
  const remaining = Math.max(0, target - saved);
  const due = parseYmd(fund.dueDate);
  const t0 = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const daysLeft = due ? Math.round((due.getTime() - t0.getTime()) / DAY) : 0;
  const monthsLeft = due
    ? Math.max(1, (due.getFullYear() - t0.getFullYear()) * 12 + (due.getMonth() - t0.getMonth()) + (due.getDate() >= t0.getDate() ? 1 : 0))
    : 1;
  const perMonth = remaining / monthsLeft;
  const pct = target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0;

  let status: FundStatus = 'ok';
  if (remaining <= 0) status = 'funded';
  else if (daysLeft <= 30) status = 'due';
  else if (perMonth > (target / 12) * 1.25) status = 'behind';
  return { remaining, monthsLeft, perMonth, pct, daysLeft, status };
}

/** Rolls a paid fund forward one year and empties it. */
export function rollSinkingFund(fund: SinkingFund): SinkingFund {
  const due = parseYmd(fund.dueDate) || new Date();
  const next = new Date(due.getFullYear() + 1, due.getMonth(), due.getDate());
  const ymd = next.getFullYear() + '-' + String(next.getMonth() + 1).padStart(2, '0') + '-' + String(next.getDate()).padStart(2, '0');
  return { ...fund, saved: 0, dueDate: ymd };
}
