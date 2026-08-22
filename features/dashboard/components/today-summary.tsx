'use client';

import { formatVnd } from '@/lib/formatters';
import type { TodaySummary } from '@/features/dashboard/types';

export function TodaySummary({ today }: { today: TodaySummary }) {
  return (
    <div className="border border-ink bg-paper font-mono text-sm text-ink">
      <div className="border-b border-ink bg-ash px-4 py-1.5 font-semibold">KẾT QUẢ HÔM NAY</div>
      <div className="grid grid-cols-2 gap-px bg-ink sm:grid-cols-4">
        <div className="bg-paper px-4 py-3">
          <div className="text-xs text-grey">Doanh thu</div>
          <div className="font-bold">{formatVnd(today.completedRevenue)}</div>
        </div>
        <div className="bg-paper px-4 py-3">
          <div className="text-xs text-grey">Số đơn</div>
          <div className="font-bold">{today.completedOrders}</div>
        </div>
        <div className="bg-paper px-4 py-3">
          <div className="text-xs text-grey">Đã hoàn thành</div>
          <div className="font-bold">{today.completedCount} phiên</div>
        </div>
        <div className="bg-paper px-4 py-3">
          <div className="text-xs text-grey">Đang LIVE</div>
          <div className="font-bold">{today.liveCount} phiên</div>
        </div>
      </div>
    </div>
  );
}
