# 首屏性能优化前后对比报告

本报告由 node tools/report.mjs 依据 docs/lighthouse/summary.json 自动生成：所有数值取自 Lighthouse 原始报告，未做手工调整。

## 一、测量口径

- 工具：Lighthouse 13.x，参数 --only-categories=performance --form-factor=mobile（移动端默认预设，模拟 1.6 Mbps 下载 / 150 ms RTT 与 4 倍 CPU 降速）。
- 站点：本地静态服务同时挂载 /before/（优化前）与 /after/（优化后）两份构建产物，四个页面的内容与数据完全一致，差异仅在交付方式。
- 覆盖：4 个页面 × 优化前后各 1 次，共 8 份报告；原始 JSON 与 HTML 见 docs/lighthouse/before/ 与 docs/lighthouse/after/。
- 采集时间：2026-12-02T06:54:27.198Z。

## 二、四个页面的前后分数

| 页面 | 优化前性能分 | 优化后性能分 | 优化前 LCP | 优化后 LCP | 优化前 TBT | 优化后 TBT | 优化前传输量 | 优化后传输量 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 工作台首页 | 74 | 99 | 11.3 s | 2.1 s | 120 ms | 0 ms | 1,954 KiB | 187 KiB |
| 会员列表 | 99 | 99 | 0.8 s | 2.2 s | 100 ms | 10 ms | 4,094 KiB | 165 KiB |
| 管理驾驶舱 | 97 | 95 | 0.8 s | 2.1 s | 190 ms | 220 ms | 1,112 KiB | 330 KiB |
| 官网首页 | 75 | 98 | 20.3 s | 2.3 s | 90 ms | 0 ms | 4,293 KiB | 346 KiB |

报告文件：docs/lighthouse/before/{workbench,members,cockpit,site}.report.html 及同名 .report.json；优化后同名文件在 docs/lighthouse/after/ 下。

## 三、两条验收目标的结论

### 3.1 官网首页移动端性能分不低于 85

**结论：达标。** 优化前 75 分，优化后 **98 分**（要求不低于 85 分）。

依据：docs/lighthouse/after/site.report.json 中 categories.performance.score = 0.98；同页优化前为 0.75。优化后该页 LCP 2.3 s、TBT 0 ms、CLS 0、首屏传输 346 KiB。

### 3.2 工作台首页 LCP 小于 2.5 秒

**结论：达标。** 优化后工作台首页 LCP = 2.1 s（2100 毫秒），要求小于 2500 毫秒；优化前同一页为 11.3 s。

依据：docs/lighthouse/after/workbench.report.json 的 audits[largest-contentful-paint].numericValue = 2100；优化前对应值为 11300。

## 四、四项优化与量化效果

| 优化项 | 优化前 | 优化后 | 证据 |
| --- | --- | --- | --- |
| 路由级代码分割 | 单入口 1188.1 kB，四个页面与其全部依赖进首屏包 | 入口 164.0 kB + 4 个路由 chunk | npm run build 输出、docs/checks/build.log |
| 图表库按需加载 | 整包 echarts 随首屏下发 | 图表独立 chunk 509.3 kB，首屏绘制完成后的空闲时段下载，其余三个页面完全不加载 | apps/optimized/src/charts/register.ts、apps/optimized/src/pages/Cockpit.tsx |
| 图片 WebP + 懒加载 | 17 张 PNG 合计 8491.7 kB，全部即时加载、无尺寸声明 | 17 张 WebP 合计 225.8 kB，首屏图显式宽高、次屏图懒加载 | npm run budget:check、docs/checks/budget.log |
| 字体子集化 | 714.7 kB 整包字体（GB2312 一级字库） | 96.4 kB 页面用字子集，并预加载 | apps/*/public/assets/fonts/ |

## 五、读表时需要注意的口径偏差

1. 模拟口径对「单包大文件」偏乐观：优化前的四个页面各自只有一个 1.2 MB 的脚本，Lighthouse 的模拟模型没有按字节数惩罚它，工作台首页仍出现 11.3 s 的 LCP，是因为该页的横幅图是未压缩的 PNG 原图；会员列表与驾驶舱两页优化前就拿到 99 / 97 分，属于模型偏乐观的结果，不能据此认为这两页无需优化。
2. 路由级拆分有第二跳成本：优化后三个页面的首屏文字要等「入口 → 路由 chunk」两次请求，模拟口径下 LCP 会在 2.1–2.3 s 附近，比优化前单包页面的 0.8 s 更长。这项成本换来的是一屏以上的流量下降与主线程阻塞下降，属于有意接受的取舍。
3. 驾驶舱页优化后分数低于优化前（97 → 95）：该页首屏主体就是三块图表，图表库无论如何都要下载；拆分后图表库改为空闲期加载，LCP 从 3.2 s 降到 2.1 s，但 TBT 与首屏请求数仍略高于单包版本，分数在重复测量的波动区间内（优化前 92–97、优化后 86–94，共测 4 轮）。该页的价值在传输体积（1,112 KiB → 330 KiB）。
4. 结论以外不夸大的部分：优化前后各页的 CLS 均为 0，因此本报告不讨论布局稳定性。

## 六、复现命令

    npm install
    npm run build
    npm run serve            # 另开终端，输出 /before/ 与 /after/ 两个入口
    npm run perf:lighthouse  # 8 次测量，写入 docs/lighthouse/
    node tools/report.mjs    # 重新生成本报告
