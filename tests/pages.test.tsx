import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Workbench from '../apps/optimized/src/pages/Workbench';
import Members from '../apps/optimized/src/pages/Members';
import Site from '../apps/optimized/src/pages/Site';
import { members } from '@shared/index';

describe('页面渲染', () => {
  it('工作台首页渲染标题与待办', () => {
    render(<Workbench />);
    expect(screen.getByRole('heading', { level: 1, name: /早上好/ })).toBeInTheDocument();
    expect(screen.getByText(/今日待办/)).toBeInTheDocument();
    expect(screen.getByText('核对本季度会员续约清单')).toBeInTheDocument();
  });

  it('会员列表默认展示 12 行', () => {
    render(<Members />);
    expect(screen.getAllByRole('row')).toHaveLength(13);
    expect(screen.getByText(/共 120 家会员企业/)).toBeInTheDocument();
  });

  it('会员列表按等级筛选后行数下降', async () => {
    const user = userEvent.setup();
    render(<Members />);
    const diamondCount = members.filter((m) => m.tier === 'diamond').length;
    await user.click(screen.getByRole('button', { name: '钻石会员' }));
    expect(screen.getAllByRole('row')).toHaveLength(Math.min(12, diamondCount) + 1);
    expect(screen.getByText(/当前筛选结果/)).toHaveTextContent(diamondCount + ' 家');
  });

  it('官网首页渲染主标题与三张卡片', () => {
    render(<Site />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/空间、资源与成长服务/);
    expect(screen.getAllByRole('img')).toHaveLength(4);
    expect(screen.getByText('产业资源对接')).toBeInTheDocument();
  });
});
