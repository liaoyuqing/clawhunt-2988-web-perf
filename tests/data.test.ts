import { describe, expect, it } from 'vitest';
import { cockpitMonths, members, seededRandom, siteFeatures, siteStats } from '@shared/index';

describe('虚构数据集', () => {
  it('会员数量为 120 且编号唯一', () => {
    expect(members).toHaveLength(120);
    expect(new Set(members.map((m) => m.id)).size).toBe(120);
  });

  it('金额字段是整数分', () => {
    for (const m of members) {
      expect(Number.isInteger(m.revenueCents)).toBe(true);
      expect(m.revenueCents).toBeGreaterThan(0);
    }
  });

  it('等级与状态取值在枚举范围内', () => {
    for (const m of members) {
      expect(['diamond', 'gold', 'silver']).toContain(m.tier);
      expect(['active', 'paused', 'pending']).toContain(m.status);
    }
  });

  it('固定种子可复现', () => {
    const a = seededRandom(20261205);
    const b = seededRandom(20261205);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it('驾驶舱月度数据为 12 个月且使用率单调上行', () => {
    expect(cockpitMonths).toHaveLength(12);
    expect(cockpitMonths[11].occupancy).toBeGreaterThan(cockpitMonths[0].occupancy);
  });

  it('官网卡片与统计项数量固定', () => {
    expect(siteFeatures).toHaveLength(3);
    expect(siteStats).toHaveLength(4);
  });
});
