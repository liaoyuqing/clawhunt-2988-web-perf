import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import Layout from './Layout';

/**
 * 优化后版本：每个页面通过动态 import 拆成独立 chunk，首屏只下载当前路由与公共依赖。
 * 图表库仅在进入驾驶舱时随该页 chunk 一并按需加载。
 */
const Workbench = lazy(() => import('./pages/Workbench'));
const Members = lazy(() => import('./pages/Members'));
const Cockpit = lazy(() => import('./pages/Cockpit'));
const Site = lazy(() => import('./pages/Site'));

function PageFallback() {
  return (
    <div className="card" style={{ minHeight: 240, display: 'grid', placeItems: 'center', color: '#5b6b7d' }}>
      页面加载中…
    </div>
  );
}

export default function App() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Workbench />} />
          <Route path="/members" element={<Members />} />
          <Route path="/cockpit" element={<Cockpit />} />
          <Route path="/site" element={<Site />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
