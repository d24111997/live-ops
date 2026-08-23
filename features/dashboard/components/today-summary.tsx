'use client';

import { formatVnd } from '@/lib/formatters';
import type { TodaySummary } from '@/features/dashboard/types';

interface SummaryBoxProps {
  summary: TodaySummary;
  rangeType: 'all' | 'today' | 'week';
}

function summaryTitle(rangeType: 'all' | 'today' | 'week'): string {
  if (rangeType === 'all') return 'KẾT QUẢ TẤT CẢ';
  if (rangeType === 'week') return 'KẾT QUẢ TUẦN NÀY';
  return 'KẾT QUẢ HÔM NAY';
}

export function SummaryBox({ summary, rangeType }: SummaryBoxProps) {
  return (
    <div className="border border-ink bg-paper font-mono text-sm text-ink">
      <div className="border-b border-ink bg-ash px-4 py-1.5 font-semibold">{summaryTitle(rangeType)}</div>
      <div className="grid grid-cols-2 gap-px bg-ink sm:grid-cols-4">
        <div className="bg-paper px-4 py-3">
          <div className="text-xs text-grey">Doanh thu</div>
          <div className="font-bold">{formatVnd(summary.completedRevenue)}</div>
        </div>
        <div className="bg-paper px-4 py-3">
          <div className="text-xs text-grey">Số đơn</div>
          <div className="font-bold">{summary.completedOrders}</div>
        </div>
        <div className="bg-paper px-4 py-3">
          <div className="text-xs text-grey">Đã hoàn thành</div>
          <div className="font-bold">{summary.completedCount} phiên</div>
        </div>
        <div className="bg-paper px-4 py-3">
          <div className="text-xs text-grey">Đang LIVE</div>
          <div className="font-bold">{summary.liveCount} phiên</div>
        </div>
      </div>
    </div>
  );
}
