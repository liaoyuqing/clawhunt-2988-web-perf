import { useMemo, useState } from 'react';
import {
  members,
  sortByTierThenRevenue,
  formatCents,
  formatDate,
  statusLabel,
  tierLabel,
  type Tier,
} from '@shared/index';

const PAGE_SIZE = 12;
const FILTERS: { key: Tier | 'all'; label: string }[] = [
  { key: 'all', label: '全部会员' },
  { key: 'diamond', label: '钻石会员' },
  { key: 'gold', label: '金卡会员' },
  { key: 'silver', label: '银卡会员' },
];

export default function Members() {
  const [tier, setTier] = useState<Tier | 'all'>('all');
  const [page, setPage] = useState(0);

  const rows = useMemo(() => {
    const filtered = tier === 'all' ? members : members.filter((m) => m.tier === tier);
    return sortByTierThenRevenue(filtered);
  }, [tier]);

  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = rows.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Members</div>
          <h1 className="page-title">会员列表</h1>
          <p className="page-sub">共 {members.length} 家会员企业，按等级与营收排序</p>
        </div>
      </div>

      <div className="toolbar">
        {FILTERS.map((item) => (
          <button
            key={item.key}
            type="button"
            className={item.key === tier ? 'chip on' : 'chip'}
            onClick={() => {
              setTier(item.key);
              setPage(0);
            }}
          >
            {item.label}
          </button>
        ))}
        <span className="toolbar-note">当前筛选结果 {rows.length} 家</span>
      </div>

      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>商标</th>
              <th>会员编号</th>
              <th>企业名称</th>
              <th>行业</th>
              <th>等级</th>
              <th>城市</th>
              <th>入会日期</th>
              <th>年营收（元）</th>
              <th>工位</th>
              <th>状态</th>
            </tr>
          </thead>
          <tbody>
            {current.map((m) => (
              <tr key={m.id}>
                <td>
                  {/* 优化后：96 见方的 WebP 展示图，声明宽高并懒加载 */}
                  <img
                    className="logo"
                    src={import.meta.env.BASE_URL + 'assets/logos/' + m.logo + '.webp'}
                    width={32}
                    height={32}
                    alt={m.name}
                    loading="lazy"
                    decoding="async"
                  />
                </td>
                <td>{m.id}</td>
                <td>{m.name}</td>
                <td>{m.industry}</td>
                <td>
                  <span className={'tier ' + m.tier}>{tierLabel(m.tier)}</span>
                </td>
                <td>{m.city}</td>
                <td>{formatDate(m.joinedAt)}</td>
                <td>{formatCents(m.revenueCents)}</td>
                <td>{m.seats}</td>
                <td>{statusLabel(m.status)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="pager">
          <span>
            第 {page + 1} / {pageCount} 页 · 每页 {PAGE_SIZE} 条
          </span>
          <span>
            <button type="button" onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0}>
              上一页
            </button>{' '}
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
              disabled={page >= pageCount - 1}
            >
              下一页
            </button>
          </span>
        </div>
      </div>
    </>
  );
}