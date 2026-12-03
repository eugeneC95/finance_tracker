import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { computeFinancialHealth } from '../shared/core/health.js';

describe('computeFinancialHealth', () => {
  it('returns no score without data', () => {
    const r = computeFinancialHealth({ avgMonthlyExpense: 0, avgMonthlyIncome: 0, liquidCash: 0, totalDebt: 0 });
    // debt pillar is 0% with no debt and no income, so it still scores
    assert.equal(r.pillars[0].score, null);
    assert.equal(r.pillars[1].score, null);
  });

  it('scores a healthy profile as Strong', () => {
    const r = computeFinancialHealth({ avgMonthlyExpense: 3000, avgMonthlyIncome: 5000, liquidCash: 20000, totalDebt: 0 });
    assert.equal(r.score, 100);
    assert.equal(r.grade, 'Strong');
    assert.match(r.nextStep, /investment/);
  });

  it('points the next step at the weakest pillar', () => {
    const r = computeFinancialHealth({ avgMonthlyExpense: 4000, avgMonthlyIncome: 5000, liquidCash: 4000, totalDebt: 0 });
    assert.equal(r.pillars[0].value, 1);
    assert.match(r.nextStep, /6 months/);
  });

  it('treats debt with no income as unknown', () => {
    const r = computeFinancialHealth({ avgMonthlyExpense: 1000, avgMonthlyIncome: 0, liquidCash: 0, totalDebt: 5000 });
    assert.equal(r.pillars[2].score, null);
  });
});
