'use client';

import type { Session } from '@/features/sessions/types';
import { StatusBadge } from '@/features/sessions/components/status-badge';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { EmptyState } from '@/components/ui/empty-state';
import { Spinner } from '@/components/ui/spinner';
import { formatDate, formatTimeRange, formatVnd } from '@/lib/formatters';
import { cn } from '@/lib/utils';
import Link from 'next/link';

export function TeamSessionsTable({
  sessions,
  isLoading,
  isError,
}: {
  sessions: Session[];
  isLoading: boolean;
  isError: boolean;
}) {
  if (isLoading) {
    return (
      <div className="border border-ink p-4">
        <Spinner />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="border border-ink p-4 font-mono text-sm text-ink">
        ✕ Không tải được dữ liệu. Vui lòng thử lại.
      </div>
    );
  }

  if (sessions.length === 0) {
    return <EmptyState>Chưa có phiên nào.</EmptyState>;
  }

  return (
    <Table>
      <THead>
        <TR>
          <TH>Ngày</TH>
          <TH>Giờ</TH>
          <TH>Phòng</TH>
          <TH>Nhân viên</TH>
          <TH>Trạng thái</TH>
          <TH>Kết quả</TH>
        </TR>
      </THead>
      <TBody>
        {sessions.map((session) => {
          const isLive = session.status === 'live';
          return (
            <TR key={session.id} className={cn(isLive && 'bg-ink text-paper')}>
              <TD>{formatDate(session.date)}</TD>
              <TD>{formatTimeRange(session.startTime, session.endTime)}</TD>
              <TD>
                {session.room?.name ?? '—'}
                {session.room?.deleted ? (
                  <span className={cn('ml-1', isLive ? 'text-paper' : 'text-grey')}>(đã xoá)</span>
                ) : null}
              </TD>
              <TD>{session.staff?.displayName ?? '—'}</TD>
              <TD><StatusBadge status={session.status} /></TD>
              <TD>
                {session.status === 'completed'
                  ? `${formatVnd(session.revenue)} · ${session.orders} đơn`
                  : '—'}
              </TD>
            </TR>
          );
        })}
      </TBody>
    </Table>
  );
}

export function DashboardTableFooter() {
  return (
    <p className="font-mono text-xs text-grey">
      Muốn thao tác phiên (bắt đầu / kết quả / huỷ)?{' '}
      <Link href="/sessions" className="text-ink underline">
        Mở trang Phiên live →
      </Link>
    </p>
  );
}
