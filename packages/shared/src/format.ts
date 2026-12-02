import { TIER_LABEL, STATUS_LABEL, type Tier, type MemberStatus } from './data';

/** 把以分为单位的整数金额格式化为带千分位的元，保留两位小数。 */
export function formatCents(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(Math.trunc(cents));
  const yuan = Math.floor(abs / 100);
  const fen = abs % 100;
  return sign + yuan.toLocaleString('zh-CN') + '.' + String(fen).padStart(2, '0');
}

/** 金额换算为「万元」文本，用于看板大数字。 */
export function formatWan(cents: number): string {
  const wan = cents / 1000000;
  return (Math.round(wan * 10) / 10).toLocaleString('zh-CN') + ' 万元';
}

export function formatPercent(value: number, digits = 1): string {
  return value.toFixed(digits) + '%';
}

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return y + ' 年 ' + Number(m) + ' 月 ' + Number(d) + ' 日';
}

export function tierLabel(tier: Tier): string {
  return TIER_LABEL[tier];
}

export function statusLabel(status: MemberStatus): string {
  return STATUS_LABEL[status];
}

/** 按会员等级排序：钻石 > 金卡 > 银卡，同级按营收降序。 */
export function sortByTierThenRevenue<T extends { tier: Tier; revenueCents: number }>(list: T[]): T[] {
  const weight: Record<Tier, number> = { diamond: 3, gold: 2, silver: 1 };
  return [...list].sort((a, b) => {
    const diff = weight[b.tier] - weight[a.tier];
    return diff !== 0 ? diff : b.revenueCents - a.revenueCents;
  });
}

/** 由会员数据汇总工作台与驾驶舱共用的指标。 */
export function summarize<T extends { revenueCents: number; seats: number; status: MemberStatus; tier: Tier }>(list: T[]) {
  const totalRevenue = list.reduce((sum, m) => sum + m.revenueCents, 0);
  const totalSeats = list.reduce((sum, m) => sum + m.seats, 0);
  const active = list.filter((m) => m.status === 'active').length;
  const diamond = list.filter((m) => m.tier === 'diamond').length;
  return {
    totalRevenue,
    totalSeats,
    active,
    diamond,
    avgRevenue: list.length === 0 ? 0 : Math.round(totalRevenue / list.length),
    renewRate: list.length === 0 ? 0 : Math.round((active / list.length) * 1000) / 10,
  };
}
