import { describe, expect, it } from 'vitest';
import { formatCents, formatDate, formatPercent, formatWan, sortByTierThenRevenue, summarize } from '@shared/index';

describe('金额与指标格式化', () => {
  it('把分换算成带千分位的元', () => {
    expect(formatCents(123456789)).toBe('1,234,567.89');
    expect(formatCents(0)).toBe('0.00');
    expect(formatCents(5)).toBe('0.05');
    expect(formatCents(-12345)).toBe('-123.45');
  });

  it('万元口径保留一位小数', () => {
    expect(formatWan(123400000)).toBe('123.4 万元');
    expect(formatWan(0)).toBe('0 万元');
  });

  it('百分比与日期按中文口径输出', () => {
    expect(formatPercent(86.14)).toBe('86.1%');
    expect(formatPercent(70, 0)).toBe('70%');
    expect(formatDate('2025-03-07')).toBe('2025 年 3 月 7 日');
  });
});

describe('会员排序与汇总', () => {
  const rows = [
    { tier: 'silver' as const, revenueCents: 900, status: 'active' as const, seats: 3 },
    { tier: 'diamond' as const, revenueCents: 100, status: 'active' as const, seats: 5 },
    { tier: 'diamond' as const, revenueCents: 800, status: 'paused' as const, seats: 2 },
    { tier: 'gold' as const, revenueCents: 500, status: 'active' as const, seats: 4 },
  ];

  it('先按等级再按营收降序', () => {
    const sorted = sortByTierThenRevenue(rows);
    expect(sorted.map((r) => r.revenueCents)).toEqual([800, 100, 500, 900]);
  });

  it('排序不修改入参', () => {
    const copy = [...rows];
    sortByTierThenRevenue(rows);
    expect(rows).toEqual(copy);
  });

  it('汇总营收、工位、续约率与平均营收', () => {
    const stats = summarize(rows);
    expect(stats.totalRevenue).toBe(2300);
    expect(stats.totalSeats).toBe(14);
    expect(stats.active).toBe(3);
    expect(stats.diamond).toBe(2);
    expect(stats.avgRevenue).toBe(575);
    expect(stats.renewRate).toBe(75);
  });
});
