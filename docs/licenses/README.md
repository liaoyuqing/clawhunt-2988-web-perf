# 第三方资源与授权说明

## 字体：Noto Sans SC（子集）

- 文件：`apps/baseline/public/assets/fonts/noto-sans-sc-full.woff2`（覆盖 GB2312 一级常用字的整包）、`apps/optimized/public/assets/fonts/noto-sans-sc-subset.woff2`（按页面实际用字裁剪的子集，423 字）。
- 来源：本机系统已安装的 Noto Sans SC（Noto Sans CJK 简体中文字族），版权归 Google / Adobe 所有。
- 授权：SIL Open Font License 1.1（OFL-1.1）。允许使用、修改与再分发（含子集化与网页嵌入），要求保留版权与授权声明、不得单独售卖字体本身、修改后的字体不得使用保留字体名。
- 许可证全文：<https://openfontlicense.org> 或 <https://scripts.sil.org/OFL>。
- 说明：本仓库只包含上述两个 woff2 子集文件，用于演示字体子集化前后的首屏开销差异；如需商用，请以官方发布页的许可证文本为准并自行核对保留字体名条款。

## 程序依赖

全部为 npm 公共包，许可证随包分发，主要条目：

| 包 | 版本 | 许可证 |
| --- | --- | --- |
| react / react-dom | 18.3.1 | MIT |
| vite | 5.4.x | MIT |
| typescript | 5.6.x | Apache-2.0 |
| echarts | 5.5.x | Apache-2.0 |
| vitest | 2.1.x | MIT |
| lighthouse（仅开发期测量用） | 13.6.0 | Apache-2.0 |

## 图像与数据

- 图片（`hero`、`banner`、三张功能卡片、十二个商标）：由 `tools/build-assets.py` 以 Pillow 程序化生成渐变、几何图形与胶片颗粒，不包含任何真实企业的商标或摄影作品。
- 数据：`packages/shared/src/data.ts` 以固定随机种子（20261205）生成 120 条虚构会员与月度指标，会员名称、编号、金额均为虚构。
