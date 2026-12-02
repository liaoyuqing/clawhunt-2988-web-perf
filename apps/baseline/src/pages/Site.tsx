import { siteFeatures, siteStats } from '@shared/index';

const asset = (name: string) => import.meta.env.BASE_URL + 'assets/' + name;

export default function Site() {
  return (
    <>
      <section className="site-hero">
        <div>
          <div className="eyebrow">Member Space Platform</div>
          <h1 className="site-title">把空间、资源与成长服务，连接成一张网络</h1>
          <p className="site-lead">
            面向商务会员空间的产业资源连接平台：100 家会员企业的空间服务、商机流转与成长服务统一入口。
          </p>
          <div className="site-cta">
            <span className="btn btn-primary">立即入驻</span>
            <span className="btn btn-ghost">了解空间服务</span>
          </div>
        </div>
        {/* 优化前：直接使用未压缩的 PNG 大图，未设置尺寸属性，也未做懒加载 */}
        <img className="hero-img" src={asset('hero.png')} alt="会员空间大厅实景示意" />
      </section>

      <section className="stats">
        {siteStats.map((item) => (
          <div key={item.label}>
            <div className="stat-value">{item.value}</div>
            <div className="stat-label">{item.label}</div>
          </div>
        ))}
      </section>

      <section className="feature-grid">
        {siteFeatures.map((item) => (
          <article className="feature" key={item.title}>
            <img src={asset(item.image)} alt={item.title} />
            <div className="feature-body">
              <div className="feature-title">{item.title}</div>
              <div className="feature-desc">{item.desc}</div>
            </div>
          </article>
        ))}
      </section>

      <footer className="site-footer">
        <span>会员空间平台（演示站点，数据均为虚构）</span>
        <span>产业资源连接 · 空间服务 · 成长服务</span>
      </footer>
    </>
  );
}
