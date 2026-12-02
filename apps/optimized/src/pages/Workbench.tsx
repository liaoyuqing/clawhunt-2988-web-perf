import { formatCents, formatWan, members, summarize, workbenchTasks, activities } from '@shared/index';

const stats = summarize(members);

export default function Workbench() {
  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Workbench</div>
          <h1 className="page-title">早上好，运营团队</h1>
          <p className="page-sub">今天是 2025 年 12 月 5 日 星期五 · 会员空间平台一期试运行</p>
        </div>
        <div className="tag">数据口径 T+1 · 09:20 已同步</div>
      </div>

      {/* 优化后：同一张横幅改为 WebP，并声明宽高以避免布局偏移 */}
      <img
        className="banner"
        src={import.meta.env.BASE_URL + 'assets/banner.webp'}
        width={960}
        height={288}
        alt="会员空间运营看板横幅"
        decoding="async"
      />

      <section className="kpi-grid">
        <div className="card">
          <div className="kpi-label">会员企业</div>
          <div className="kpi-value">{members.length} 家</div>
          <div className="kpi-delta">较上月 +6 家</div>
        </div>
        <div className="card">
          <div className="kpi-label">本月会员营收</div>
          <div className="kpi-value">{formatWan(stats.totalRevenue)}</div>
          <div className="kpi-delta">较上月 +3.8%</div>
        </div>
        <div className="card">
          <div className="kpi-label">续约率</div>
          <div className="kpi-value">{stats.renewRate}%</div>
          <div className="kpi-delta down">较上月 -1.2%</div>
        </div>
        <div className="card">
          <div className="kpi-label">工位使用</div>
          <div className="kpi-value">{stats.totalSeats} 个</div>
          <div className="kpi-delta">空置率 13.9%</div>
        </div>
      </section>

      <div className="split">
        <section className="card">
          <h2 className="card-title">今日待办（{workbenchTasks.length}）</h2>
          {workbenchTasks.map((task) => (
            <div className="task" key={task.id}>
              <div className="task-main">
                <div className="task-title">{task.title}</div>
                <div className="task-meta">
                  {task.id} · {task.owner} · 截止 {task.due}
                </div>
              </div>
              <span className={task.priority === 'high' ? 'tag high' : 'tag'}>
                {task.priority === 'high' ? '优先' : '常规'}
              </span>
            </div>
          ))}
        </section>

        <section className="card">
          <h2 className="card-title">最近动态</h2>
          {activities.map((item) => (
            <div className="activity" key={item.id}>
              <span className="dot" />
              <div>
                <div className="activity-text">{item.text}</div>
                <div className="activity-meta">
                  {item.actor} · {item.time}
                </div>
              </div>
            </div>
          ))}
          <div className="activity-meta" style={{ marginTop: 12 }}>
            当前会员营收合计 {formatCents(stats.totalRevenue)} 元
          </div>
        </section>
      </div>
    </>
  );
}