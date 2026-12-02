import { lazy, Suspense, useEffect, useState } from 'react';
// 优化后：驾驶舱页面主体（标题与指标）立即渲染；图表与 echarts 直到首屏绘制完成后的空闲时段才下载，
// 避免图表库与首屏文字抢带宽，也避免首屏为图表库付费。
import { formatWan, members, summarize } from '@shared/index';

const ChartPanel = lazy(() => import('../charts/ChartPanel'));

const stats = summarize(members);

function ChartSkeleton() {
  return (
    <div className="chart-grid" aria-hidden="true">
      <section className="card">
        <div className="chart-skeleton" />
      </section>
      <section className="card">
        <div className="chart-skeleton" />
      </section>
      <section className="card chart-wide">
        <div className="chart-skeleton tall" />
      </section>
    </div>
  );
}

export default function Cockpit() {
  const [chartsReady, setChartsReady] = useState(false);

  useEffect(() => {
    // 首屏绘制完成后再挂载图表：空闲回调优先，退化为一个宏任务。
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number };
    if (typeof w.requestIdleCallback === 'function') {
      const id = w.requestIdleCallback(() => setChartsReady(true));
      return () => {
        const cancel = (window as Window & { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback;
        if (cancel) cancel(id);
      };
    }
    const timer = window.setTimeout(() => setChartsReady(true), 0);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Cockpit</div>
          <h1 className="page-title">管理驾驶舱</h1>
          <p className="page-sub">
            累计会员营收 {formatWan(stats.totalRevenue)} · 钻石会员 {stats.diamond} 家 · 平均单会员营收{' '}
            {formatWan(stats.avgRevenue)}
          </p>
        </div>
        <div className="tag">数据口径：月度</div>
      </div>

      <Suspense fallback={<ChartSkeleton />}>{chartsReady ? <ChartPanel /> : <ChartSkeleton />}</Suspense>
    </>
  );
}
