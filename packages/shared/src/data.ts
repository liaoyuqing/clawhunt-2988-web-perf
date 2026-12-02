/**
 * 会员空间平台演示数据（全部为虚构数据，由固定种子生成，每次运行结果一致）。
 * 金额字段一律以「分」为单位的整数保存。
 */

export type Tier = 'diamond' | 'gold' | 'silver';
export type MemberStatus = 'active' | 'paused' | 'pending';

export interface Member {
  id: string;
  name: string;
  industry: string;
  tier: Tier;
  city: string;
  joinedAt: string;
  revenueCents: number;
  seats: number;
  status: MemberStatus;
  /** 虚构商标图的文件名前缀（logo-01 ... logo-12） */
  logo: string;
}

export interface CockpitMonth {
  month: string;
  occupancy: number;
  revenueCents: number;
  leads: number;
}

export const TIER_LABEL: Record<Tier, string> = {
  diamond: '钻石会员',
  gold: '金卡会员',
  silver: '银卡会员',
};

export const STATUS_LABEL: Record<MemberStatus, string> = {
  active: '服务中',
  paused: '暂停中',
  pending: '待签约',
};

const NAME_HEAD = [
  '星澜', '合序', '北衡', '云巢', '青屿', '澄远', '恒樟', '知野',
  '澜川', '季风', '禾序', '拓界', '南麓', '锐思', '衡拓', '沐和',
];
const NAME_BODY = [
  '智能装备', '数据科技', '供应链管理', '新能源', '文化传播',
  '医疗科技', '精密制造', '物流科技', '空间设计', '食品科技',
];
const INDUSTRIES = [
  '智能制造', '数字服务', '现代物流', '新能源', '文化创意',
  '医疗器械', '企业服务', '食品加工', '建筑设计', '信息服务',
];
const CITIES = ['杭州', '苏州', '宁波', '合肥', '南京', '无锡', '绍兴', '常州'];
const TIERS: Tier[] = ['diamond', 'gold', 'silver'];
const STATUSES: MemberStatus[] = ['active', 'active', 'active', 'active', 'paused', 'pending'];

/** 固定种子伪随机数：用于生成可复现的虚构数据。 */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), 1 | t);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rand: () => number, list: readonly T[]): T {
  return list[Math.floor(rand() * list.length)];
}

function buildMembers(count: number): Member[] {
  const rand = seededRandom(20261205);
  const list: Member[] = [];
  for (let i = 0; i < count; i += 1) {
    const head = NAME_HEAD[i % NAME_HEAD.length];
    const body = NAME_BODY[(i * 3 + Math.floor(i / NAME_HEAD.length)) % NAME_BODY.length];
    const month = 1 + Math.floor(rand() * 12);
    const day = 1 + Math.floor(rand() * 27);
    list.push({
      id: 'M' + String(1001 + i),
      name: head + body + '（虚构）',
      industry: pick(rand, INDUSTRIES),
      tier: TIERS[Math.floor(rand() * TIERS.length)],
      city: pick(rand, CITIES),
      joinedAt: '2025-' + String(month).padStart(2, '0') + '-' + String(day).padStart(2, '0'),
      revenueCents: (40 + Math.floor(rand() * 900)) * 100000,
      seats: 2 + Math.floor(rand() * 46),
      status: pick(rand, STATUSES),
      logo: 'logo-' + String((i % 12) + 1).padStart(2, '0'),
    });
  }
  return list;
}

export const members: Member[] = buildMembers(120);

export const cockpitMonths: CockpitMonth[] = [
  { month: '1月', occupancy: 71.2, revenueCents: 128400000, leads: 42 },
  { month: '2月', occupancy: 69.8, revenueCents: 118600000, leads: 38 },
  { month: '3月', occupancy: 73.4, revenueCents: 136200000, leads: 51 },
  { month: '4月', occupancy: 75.1, revenueCents: 142800000, leads: 57 },
  { month: '5月', occupancy: 76.6, revenueCents: 149300000, leads: 61 },
  { month: '6月', occupancy: 78.2, revenueCents: 153700000, leads: 66 },
  { month: '7月', occupancy: 77.5, revenueCents: 151200000, leads: 63 },
  { month: '8月', occupancy: 79.9, revenueCents: 158400000, leads: 72 },
  { month: '9月', occupancy: 81.3, revenueCents: 164900000, leads: 78 },
  { month: '10月', occupancy: 82.7, revenueCents: 169800000, leads: 74 },
  { month: '11月', occupancy: 84.4, revenueCents: 175600000, leads: 81 },
  { month: '12月', occupancy: 86.1, revenueCents: 182300000, leads: 88 },
];

export const industryLeads: { name: string; value: number }[] = [
  { name: '智能制造', value: 268 },
  { name: '数字服务', value: 214 },
  { name: '现代物流', value: 176 },
  { name: '新能源', value: 152 },
  { name: '文化创意', value: 118 },
  { name: '医疗器械', value: 96 },
];

export interface WorkbenchTask {
  id: string;
  title: string;
  owner: string;
  due: string;
  priority: 'high' | 'normal';
}

export const workbenchTasks: WorkbenchTask[] = [
  { id: 'T-2041', title: '核对本季度会员续约清单', owner: '招商一组', due: '今天 18:00', priority: 'high' },
  { id: 'T-2042', title: '补充 12 月空间使用率周报', owner: '运营组', due: '明天 10:00', priority: 'normal' },
  { id: 'T-2043', title: '跟进 3 家待签约企业的资料补充', owner: '招商二组', due: '明天 16:00', priority: 'high' },
  { id: 'T-2044', title: '整理产业对接会报名名单', owner: '活动组', due: '12-08', priority: 'normal' },
  { id: 'T-2045', title: '复核驾驶舱口径与财务台账差异', owner: '数据组', due: '12-09', priority: 'normal' },
  { id: 'T-2046', title: '更新会员服务 SOP 第二版', owner: '服务组', due: '12-11', priority: 'normal' },
];

export interface ActivityItem {
  id: string;
  text: string;
  actor: string;
  time: string;
}

export const activities: ActivityItem[] = [
  { id: 'A1', text: '新增会员「星澜智能装备（虚构）」，签订 36 个工位', actor: '招商一组', time: '10:12' },
  { id: 'A2', text: '「合序数据科技（虚构）」续约 12 个月，金额 4,180,000.00 元', actor: '客户成功', time: '09:48' },
  { id: 'A3', text: '3 楼共享会议区 12 月排期已确认', actor: '运营组', time: '09:20' },
  { id: 'A4', text: '产业对接会报名企业达到 46 家', actor: '活动组', time: '昨天 17:32' },
  { id: 'A5', text: '驾驶舱数据完成 T+1 同步', actor: '数据组', time: '昨天 08:05' },
];

export interface SiteFeature {
  title: string;
  desc: string;
  image: string;
}

export const siteFeatures: SiteFeature[] = [
  {
    title: '产业资源对接',
    desc: '按行业与需求标签撮合会员企业，累计促成 1,240 次资源对接。',
    image: 'feature-meeting.png',
  },
  {
    title: '弹性空间服务',
    desc: '工位、独立办公室与会议空间按需组合，支持按季度调整。',
    image: 'feature-space.png',
  },
  {
    title: '企业成长服务',
    desc: '政策申报、财税与人才服务统一入口，平均办理周期缩短 42%。',
    image: 'feature-growth.png',
  },
];

export const siteStats: { label: string; value: string }[] = [
  { label: '会员企业', value: '100+' },
  { label: '在营空间', value: '6' },
  { label: '年度对接', value: '1,240' },
  { label: '服务团队', value: '38' },
];