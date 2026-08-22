'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { Session } from '@/features/sessions/types';
import { cancelSession, startSession } from '@/features/sessions/actions';
import { canCancel, canComplete, canEditInfo, canEditResult, canStart } from '@/features/sessions/lib/state-machine';
import { StatusBadge } from '@/features/sessions/components/status-badge';
import { ResultPopover } from '@/features/sessions/components/result-popover';
import { SessionForm } from '@/features/sessions/components/session-form';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Spinner } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/toast';
import { queryKeys } from '@/lib/query-keys';
import { formatDate, formatTimeRange, formatVnd } from '@/lib/formatters';
import { cn } from '@/lib/utils';
import type { Room } from '@/features/rooms/types';

interface SessionsTableProps {
  sessions: Session[];
  isLoading: boolean;
  isError: boolean;
  rooms: Room[];
  /** Manager xem toàn team — hiện cột Staff. */
  showStaff?: boolean;
  onOpenCreate?: () => void;
}

type RowAction = 'result' | 'edit' | null;

export function SessionsTable({
  sessions,
  isLoading,
  isError,
  rooms,
  showStaff = false,
}: SessionsTableProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [actionFor, setActionFor] = useState<{ id: string; action: RowAction } | null>(null);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: queryKeys.sessions() });

  const startMutation = useMutation({
    mutationFn: (id: string) => startSession(id),
    onSuccess: (result) => {
      if (!result.ok) {
        toast(result.error, 'error');
        return;
      }
      toast('Đã bắt đầu phiên.');
      invalidate();
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => cancelSession(id),
    onSuccess: (result) => {
      if (!result.ok) {
        toast(result.error, 'error');
        return;
      }
      toast('Đã huỷ phiên.');
      invalidate();
    },
  });

  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);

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
    <div className="relative">
      <Table>
        <THead>
          <TR>
            <TH>Ngày</TH>
            <TH>Giờ</TH>
            <TH>Phòng</TH>
            {showStaff ? <TH>Nhân viên</TH> : null}
            <TH>Trạng thái</TH>
            <TH>Kết quả</TH>
            <TH className="text-right">Thao tác</TH>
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
                  {session.room?.deleted ? <span className={cn('ml-1', isLive ? 'text-paper' : 'text-grey')}>(đã xoá)</span> : null}
                </TD>
                {showStaff ? <TD>{session.staff?.displayName ?? '—'}</TD> : null}
                <TD><StatusBadge status={session.status} /></TD>
                <TD>
                  {session.status === 'completed'
                    ? `${formatVnd(session.revenue)} · ${session.orders} đơn`
                    : session.revenue > 0
                      ? `${formatVnd(session.revenue)} · ${session.orders} đơn`
                      : '—'}
                </TD>
                <TD className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    {canStart(session.status) ? (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={startMutation.isPending}
                        onClick={() => startMutation.mutate(session.id)}
                      >
                        Bắt đầu
                      </Button>
                    ) : null}
                    {canEditInfo(session.status) ? (
                      <Button size="sm" variant="ghost" onClick={() => setActionFor({ id: session.id, action: 'edit' })}>
                        Sửa
                      </Button>
                    ) : null}
                    {canComplete(session.status) ? (
                      <Button size="sm" onClick={() => setActionFor({ id: session.id, action: 'result' })}>
                        Nhập kết quả
                      </Button>
                    ) : null}
                    {canEditResult(session.status) ? (
                      <Button size="sm" variant="outline" onClick={() => setActionFor({ id: session.id, action: 'result' })}>
                        Sửa kết quả
                      </Button>
                    ) : null}
                    {canCancel(session.status) ? (
                      confirmCancelId === session.id ? (
                        <span className="flex items-center gap-1">
                          <span className="font-mono text-xs text-grey">Chắc chắn?</span>
                          <Button
                            size="sm"
                            variant="danger"
                            disabled={cancelMutation.isPending}
                            onClick={() => {
                              setConfirmCancelId(null);
                              cancelMutation.mutate(session.id);
                            }}
                          >
                            Huỷ ✕
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setConfirmCancelId(null)}>
                            Thôi
                          </Button>
                        </span>
                      ) : (
                        <Button size="sm" variant="danger" onClick={() => setConfirmCancelId(session.id)}>
                          Huỷ ✕
                        </Button>
                      )
                    ) : null}
                  </div>
                </TD>
              </TR>
            );
          })}
        </TBody>
      </Table>

      {/* Popup nhập kết quả / sửa kết quả */}
      {actionFor?.action === 'result' ? (
        <div className="absolute right-4 top-0 z-10">
          {(() => {
            const session = sessions.find((s) => s.id === actionFor.id);
            if (!session) return null;
            return (
              <ResultPopover
                session={session}
                mode={canComplete(session.status) ? 'complete' : 'edit'}
                onClose={() => setActionFor(null)}
              />
            );
          })()}
        </div>
      ) : null}

      {/* Popup sửa thông tin */}
      {actionFor?.action === 'edit' ? (
        <div className="absolute right-4 top-0 z-10">
          {(() => {
            const session = sessions.find((s) => s.id === actionFor.id);
            if (!session) return null;
            return (
              <div className="border border-ink bg-paper p-4 shadow-[4px_4px_0_0_#0a0a0a]">
                <div className="mb-2 font-mono text-xs font-bold text-ink">SỬA THÔNG TIN PHIÊN</div>
                <SessionForm rooms={rooms} session={session} onDone={() => setActionFor(null)} />
              </div>
            );
          })()}
        </div>
      ) : null}
    </div>
  );
}
