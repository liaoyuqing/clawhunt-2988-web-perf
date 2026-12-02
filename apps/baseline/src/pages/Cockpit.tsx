import { useEffect, useRef } from 'react';
// 优化前：整包引入图表库，未做按需注册，全部图表与组件都进入首屏 bundle
import * as echarts from 'echarts';
import { cockpitMonths, formatWan, industryLeads, members, summarize } from '@shared/index';

const stats = summarize(members);

export default function Cockpit() {
  const trendRef = useRef<HTMLDivElement>(null);
  const revenueRef = useRef<HTMLDivElement>(null);
  const pieRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const charts = [
      trendRef.current ? echarts.init(trendRef.current) : null,
      revenueRef.current ? echarts.init(revenueRef.current) : null,
      pieRef.current ? echarts.init(pieRef.current) : null,
    ];
    const [trend, revenue, pie] = charts;

    trend?.setOption({
      grid: { left: 40, right: 16, top: 28, bottom: 28 },
      xAxis: { type: 'category', data: cockpitMonths.map((m) => m.month) },
      yAxis: { type: 'value', name: '%', min: 60 },
      series: [
        {
          type: 'line',
          smooth: true,
          data: cockpitMonths.map((m) => m.occupancy),
          areaStyle: { opacity: 0.15 },
          itemStyle: { color: '#1f6feb' },
        },
      ],
      tooltip: { trigger: 'axis' },
    });

    revenue?.setOption({
      grid: { left: 60, right: 16, top: 28, bottom: 28 },
      xAxis: { type: 'category', data: cockpitMonths.map((m) => m.month) },
      yAxis: { type: 'value', name: '万元' },
      series: [
        {
          type: 'bar',
          data: cockpitMonths.map((m) => Math.round(m.revenueCents / 1000000)),
          itemStyle: { color: '#3b82f6', borderRadius: [4, 4, 0, 0] },
        },
      ],
      tooltip: { trigger: 'axis' },
    });

    pie?.setOption({
      tooltip: { trigger: 'item' },
      legend: { bottom: 0 },
      series: [
        {
          type: 'pie',
          radius: ['42%', '68%'],
          data: industryLeads,
          label: { formatter: '{b}\n{d}%' },
        },
      ],
    });

    const onResize = () => charts.forEach((c) => c?.resize());
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      charts.forEach((c) => c?.dispose());
    };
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

      <div className="chart-grid">
        <section className="card">
          <h2 className="card-title">空间使用率趋势</h2>
          <div className="chart" ref={trendRef} />
        </section>
        <section className="card">
          <h2 className="card-title">月度营收分布</h2>
          <div className="chart" ref={revenueRef} />
        </section>
        <section className="card chart-wide">
          <h2 className="card-title">行业商机分布</h2>
          <div className="chart-wide" ref={pieRef} style={{ height: 340 }} />
        </section>
      </div>
    </>
  );
}
