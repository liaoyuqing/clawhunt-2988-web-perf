import { Route, Routes } from 'react-router-dom';
import Layout from './Layout';
import Workbench from './pages/Workbench';
import Members from './pages/Members';
import Cockpit from './pages/Cockpit';
import Site from './pages/Site';

/**
 * 优化前版本：四个页面在入口同步 import，路由与图表库全部打进同一个首屏包。
 */
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Workbench />} />
        <Route path="/members" element={<Members />} />
        <Route path="/cockpit" element={<Cockpit />} />
        <Route path="/site" element={<Site />} />
      </Route>
    </Routes>
  );
}
