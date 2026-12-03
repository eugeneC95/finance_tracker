import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { planSinkingFund, rollSinkingFund } from '../shared/core/sinking.js';

const today = new Date(2026, 11, 3); // 3 Dec 2026

describe('planSinkingFund', () => {
  it('spreads the remaining amount over months left, including this one', () => {
    const p = planSinkingFund({ id: 1, name: 'Road tax', target: 1200, saved: 0, dueDate: '2027-11-30' }, today);
    assert.equal(p.monthsLeft, 12);
    assert.equal(p.perMonth, 100);
    assert.equal(p.status, 'ok');
  });

  it('flags funds due within 30 days', () => {
    const p = planSinkingFund({ id: 1, name: 'Insurance', target: 900, saved: 300, dueDate: '2026-12-20' }, today);
    assert.equal(p.status, 'due');
    assert.equal(p.monthsLeft, 1);
    assert.equal(p.perMonth, 600);
  });

  it('flags funds behind a straight-line plan', () => {
    const p = planSinkingFund({ id: 1, name: 'CNY', target: 1200, saved: 0, dueDate: '2027-02-15' }, today);
    assert.equal(p.status, 'behind');
  });

  it('marks fully saved funds as funded', () => {
    const p = planSinkingFund({ id: 1, name: 'x', target: 500, saved: 500, dueDate: '2027-06-01' }, today);
    assert.equal(p.status, 'funded');
    assert.equal(p.pct, 100);
    assert.equal(p.perMonth, 0);
  });
});

describe('rollSinkingFund', () => {
  it('empties the fund and moves the due date a year ahead', () => {
    const f = rollSinkingFund({ id: 1, name: 'x', target: 500, saved: 500, dueDate: '2026-12-20' });
    assert.equal(f.saved, 0);
    assert.equal(f.dueDate, '2027-12-20');
  });
});
